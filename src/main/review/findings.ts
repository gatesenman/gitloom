import { createHash } from 'crypto'
import { z } from 'zod'
import { reviewSourceKey, type EvidenceAnchor, type MergedReviewFinding, type ReviewFinding, type ReviewSeverity, type ReviewSource } from '../../shared/review'
import type { ChangedFile } from '../../shared/viz'

export interface ReviewPatch { file: ChangedFile; patch: string }

const field = (max: number) => z.string().trim().min(1).max(max)
export const rawFinding = z.object({
  severity: field(40), rule: field(120), title: field(240), description: field(3000), suggestion: field(3000),
  file: z.string().min(1).max(4096), side: z.enum(['before', 'after']), startLine: z.number(), endLine: z.number()
})
type RawFinding = z.infer<typeof rawFinding>
type Refs = { beforeRef: string; afterRef: string }
type Range = { start: number; end: number }

const envelope = z.object({ findings: z.array(z.unknown()).max(100) })

export class InvalidReviewOutput extends Error {}

export function parseReviewOutput(text: string): { findings: RawFinding[]; skipped: number } {
  if (text.length > 500_000) throw new InvalidReviewOutput()
  const trimmed = text.trim()
  const fenced = trimmed.match(/```(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n```/gi) ?? []
  const candidates = [trimmed, ...fenced.map((block) => block.replace(/^```(?:json)?[ \t]*\r?\n|\r?\n```$/gi, ''))]
  const start = trimmed.indexOf('{')
  if (start !== -1) candidates.push(trimmed.slice(start, trimmed.lastIndexOf('}') + 1))
  for (const candidate of candidates) {
    let value: unknown
    try { value = JSON.parse(candidate) } catch { continue }
    const parsed = envelope.safeParse(value)
    if (!parsed.success) continue
    const findings = parsed.data.findings.flatMap((item) => {
      const finding = rawFinding.safeParse(item)
      return finding.success ? [finding.data] : []
    })
    const skipped = parsed.data.findings.length - findings.length
    if (skipped && !findings.length) throw new InvalidReviewOutput()
    return { findings, skipped }
  }
  throw new InvalidReviewOutput()
}

export function patchLineRanges(patch: string): Record<EvidenceAnchor['side'], Range[]> {
  const ranges: Record<EvidenceAnchor['side'], Range[]> = { before: [], after: [] }
  for (const match of patch.matchAll(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)) {
    for (const [side, i] of [['before', 1], ['after', 3]] as const) {
      const start = Number(match[i])
      const count = Number(match[i + 1] ?? 1)
      if (start > 0 && count > 0) ranges[side].push({ start, end: start + count - 1 })
    }
  }
  return ranges
}

function sidePath(file: ChangedFile, side: EvidenceAnchor['side']): string | undefined {
  return side === 'before' ? file.status === 'A' ? undefined : file.oldPath ?? file.path
    : file.status === 'D' ? undefined : file.path
}

export function evidenceValidator(patches: ReviewPatch[], refs: Refs) {
  const bySide = { before: new Map<string, ReviewPatch>(), after: new Map<string, ReviewPatch>() }
  for (const patch of patches) for (const side of ['before', 'after'] as const) {
    const path = sidePath(patch.file, side)
    if (path !== undefined) bySide[side].set(path, patch)
  }
  const cache = new Map<ReviewPatch, ReturnType<typeof patchLineRanges>>()
  return ({ file, side, startLine, endLine }: Pick<EvidenceAnchor, 'file' | 'side' | 'startLine' | 'endLine'>): EvidenceAnchor => {
    const patch = bySide[side].get(file)
    if (patch && !cache.has(patch)) cache.set(patch, patchLineRanges(patch.patch))
    const ranges = patch && cache.get(patch)?.[side]
    const verified = Number.isSafeInteger(startLine) && Number.isSafeInteger(endLine) && startLine <= endLine
      && ranges?.some((range) => range.start <= startLine && range.end >= endLine)
    return {
      file, side, startLine, endLine, status: verified ? 'verified' : 'unverified',
      version: { object: side === 'before' ? refs.beforeRef : refs.afterRef, fileRevision: patch?.file.revision }
    }
  }
}

export function normalizeSeverity(value: string): ReviewSeverity {
  const s = value.toLowerCase().replace(/[\s_-]+/g, '')
  if (/^(critical|blocker|p0|致命)$/.test(s)) return 'critical'
  if (/^(high|major|error|p1|高)$/.test(s)) return 'high'
  if (/^(medium|moderate|warning|warn|p2|中)$/.test(s)) return 'medium'
  if (/^(low|minor|p3|低)$/.test(s)) return 'low'
  if (/^(info|informational|nit|p4|提示)$/.test(s)) return 'info'
  return 'unknown'
}

export function digest(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex')
}

export function createFinding(raw: RawFinding, source: ReviewSource, validate: ReturnType<typeof evidenceValidator>, aliases?: Record<string, ReviewSeverity>): ReviewFinding {
  return {
    id: digest([reviewSourceKey(source), raw]), source,
    originalSeverity: raw.severity, severity: aliases && Object.hasOwn(aliases, raw.severity.toLowerCase()) ? aliases[raw.severity.toLowerCase()] : normalizeSeverity(raw.severity), rule: raw.rule,
    title: raw.title, description: raw.description, suggestion: raw.suggestion, evidence: validate(raw)
  }
}

function terms(value: string): Set<string> {
  const words = value.toLowerCase().normalize('NFKC').match(/\p{Script=Han}+|[a-z\d]{2,}/gu) ?? []
  return new Set(words.flatMap((word) => /\p{Script=Han}/u.test(word)
    ? [...word].slice(0, -1).map((c, i) => c + [...word][i + 1]) : [word]))
}

function similar(a: ReviewFinding, b: ReviewFinding): boolean {
  const x = a.evidence, y = b.evidence
  if (x.status !== 'verified' || y.status !== 'verified' || x.file !== y.file || x.side !== y.side || x.version.object !== y.version.object
    || Math.max(x.startLine, y.startLine) - Math.min(x.endLine, y.endLine) > 3) return false
  const t = terms(a.title), u = terms(b.title)
  const shared = [...t].filter((v) => u.has(v)).length
  const overlap = shared / Math.max(1, t.size + u.size - shared)
  const key = (s: string) => s.trim().toLowerCase().replace(/[\s_]+/g, '-')
  return key(a.title) === key(b.title) || overlap >= 0.6 || (key(a.rule) === key(b.rule) && overlap >= 0.25)
}

const severityOrder: ReviewSeverity[] = ['critical', 'high', 'medium', 'low', 'info', 'unknown']

export function mergeFindings(findings: ReviewFinding[]): MergedReviewFinding[] {
  const groups: ReviewFinding[][] = []
  for (const finding of new Map(findings.map((f) => [f.id, f])).values()) {
    const group = groups.find((g) => g.every((prior) => reviewSourceKey(prior.source) !== reviewSourceKey(finding.source) && similar(prior, finding)))
    if (group) group.push(finding)
    else groups.push([finding])
  }
  return groups.map((findings): MergedReviewFinding => {
    const primary = [...findings].sort((a, b) => severityOrder.indexOf(a.severity) - severityOrder.indexOf(b.severity))[0]
    const severities = new Set(findings.map((f) => f.severity).filter((s) => s !== 'unknown'))
    return { id: findings[0].id, primary, findings, category: severities.size > 1 ? 'disputed' : findings.length > 1 ? 'shared' : 'single' }
  }).sort((a, b) => severityOrder.indexOf(a.primary.severity) - severityOrder.indexOf(b.primary.severity))
}
