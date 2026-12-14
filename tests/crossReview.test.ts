import { mkdtempSync, readFileSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AIError, type callProfile } from '../src/main/aiClient'
import { createFinding, evidenceValidator, mergeFindings, parseReviewOutput } from '../src/main/review/findings'
import { ReviewService } from '../src/main/review/service'
import { localDeps } from '../src/main/viz/local'
import { VizService } from '../src/main/viz/service'
import { parsePatch } from '../src/renderer/src/lib/patchLines'
import { resolveReviewNote, saveReviewNote } from '../src/renderer/src/lib/fileReview'
import { reviewSourceKey, type ReviewSource } from '../src/shared/review'
import type { AIProfile, AISettings } from '../src/shared/types'
import { commitAll, sh, tmpRepo, write } from './helpers'

const dirs: string[] = []
afterEach(() => dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })))

const row = {
  severity: 'P1', rule: 'null-guard', title: 'Missing project null guard',
  description: 'The project may be absent.', suggestion: 'Return early when the project is absent.',
  file: 'now.ts', side: 'after' as const, startLine: 2, endLine: 2
}
const source = (id: string): ReviewSource => ({ profileId: id, profileName: id, vendor: id, model: id })
const output = (...findings: unknown[]) => JSON.stringify({ findings })

describe('cross-vendor finding contracts', () => {
  it('accepts fenced JSON, preserves valid rows, and rejects invalid envelopes', () => {
    const input = output(row, { title: 'incomplete' })
    expect(parseReviewOutput('Result:\n```json\n' + input + '\n```')).toEqual({ findings: [row], skipped: 1 })
    expect(parseReviewOutput('Result: ' + output() + '.')).toEqual({ findings: [], skipped: 0 })
    expect(() => parseReviewOutput('{"noFindings":true}')).toThrow()
    expect(() => parseReviewOutput(output({ title: 'incomplete' }))).toThrow()
  })

  it('checks exact paths, side-specific ranges, zero-width hunks and gaps', () => {
    const validate = evidenceValidator([{
      file: { path: 'now.ts', oldPath: 'was.ts', status: 'R', revision: 'file-rev' },
      patch: '@@ -0,0 +1,3 @@\n+a\n+b\n+c\n@@ -10,2 +13 @@\n x\n-y\n'
    }], { beforeRef: 'before-object', afterRef: 'after-object' })
    expect(validate(row)).toMatchObject({ status: 'verified', version: { object: 'after-object', fileRevision: 'file-rev' } })
    expect(validate({ ...row, file: 'was.ts', side: 'before', startLine: 10, endLine: 11 }))
      .toMatchObject({ status: 'verified', version: { object: 'before-object' } })
    for (const evidence of [
      { ...row, file: 'was.ts' }, { ...row, side: 'before' as const }, { ...row, file: 'was.ts', side: 'before' as const },
      { ...row, endLine: 13 }, { ...row, startLine: 2.5, endLine: 3 }, { ...row, endLine: 1 }, { ...row, file: './now.ts' }
    ]) expect(validate(evidence).status).toBe('unverified')
  })

  it('retains sources, marks a disagreement, and does not merge unrelated or unverified claims', () => {
    const validate = evidenceValidator([{
      file: { path: 'now.ts', status: 'M' }, patch: '@@ -1,8 +1,8 @@\n'
    }], { beforeRef: 'before', afterRef: 'after' })
    const a = createFinding(row, source('a'), validate)
    const b = createFinding({ ...row, severity: 'minor', startLine: 3, endLine: 3 }, source('b'), validate)
    const single = createFinding({ ...row, title: 'Unbounded retry loop', rule: 'retries' }, source('b'), validate)
    const unknown = createFinding({ ...row, startLine: 20, endLine: 20 }, source('c'), validate)
    expect(a).toMatchObject({ originalSeverity: 'P1', severity: 'high' })
    expect(mergeFindings([a, b, single, unknown])).toEqual(expect.arrayContaining([
      expect.objectContaining({ category: 'disputed', primary: a, findings: [a, b] }),
      expect.objectContaining({ category: 'single', primary: single }),
      expect.objectContaining({ category: 'single', primary: unknown })
    ]))
    expect(mergeFindings([a, { ...b, severity: 'high' }])[0].category).toBe('shared')
  })

  it('keeps cross-review notes separate from each other and from the existing file note', () => {
    const note = { revision: 'rev', beforeRef: 'before', afterRef: 'after', path: 'file', text: 'existing' }
    const a = { ...note, id: 'a', text: 'issue A' }, b = { ...note, id: 'b', text: 'issue B' }
    const result = [note, a, b].reduce(saveReviewNote, { viewed: {}, notes: [] })
    expect(result.notes).toEqual([note, a, b])
    expect(resolveReviewNote(result, 'b').notes).toEqual([note, a])
  })
})

it('reopens a local commit draft after restart and reviews its archived patch after HEAD changes', async () => {
  const repo = tmpRepo('gitloom-commit-draft-')
  const dir = mkdtempSync(join(tmpdir(), 'gitloom-review-archive-'))
  dirs.push(repo, dir)
  write(repo, 'now.ts', 'export const value = 1;\n')
  commitAll(repo, 'initial')
  write(repo, 'now.ts', 'export const value = 2;\n')
  commitAll(repo, 'review this')
  const sha = sh(repo, 'rev-parse', 'HEAD').trim()
  write(repo, 'now.ts', 'export const value = 3;\n')
  commitAll(repo, 'next commit')

  const profiles: AIProfile[] = ['first', 'second'].map((id) => ({
    id, name: id, preset: 'openai', protocol: 'openai', baseUrl: 'https://example.test', apiKey: 'test', model: 'gpt'
  }))
  const ai: AISettings = { baseUrl: '', apiKey: '', model: '', temperature: 0, language: 'zh', commitStyle: 'simple', profiles }
  const call = vi.fn<typeof callProfile>(async (_p, messages) => {
    const input = JSON.parse(messages[1].content)
    expect(input.after).toBe(sha)
    expect(input.files[0].patch).toContain('+export const value = 2;')
    expect(input.files[0].patch).not.toContain('+export const value = 3;')
    return output({ ...row, startLine: 1, endLine: 1 })
  })
  const viz = new VizService(localDeps('node_modules/tree-sitter-wasms/out', 'node_modules/web-tree-sitter/tree-sitter.wasm'))
  const review = new ReviewService(dir, viz, () => ai, call)
  const capture = vi.fn(async () => (await viz.analyze({ repo, scope: { kind: 'commit', sha } })).id)
  const draft = await review.createCommitDraft(repo, sha, capture)
  expect(draft).toMatchObject({ afterRef: sha, origin: 'commit-rule' })
  expect(call).not.toHaveBeenCalled()
  const restored = new ReviewService(dir, { withReviewSnapshot: vi.fn() }, () => ai, call)
  expect(await restored.createCommitDraft(repo, sha, capture)).toEqual(draft)
  expect(capture).toHaveBeenCalledTimes(1)

  const started = await restored.start({ repo, sessionId: draft.id, profileIds: ['first', 'second'] })
  await vi.waitFor(async () => expect((await restored.get(repo, started.id)).runs.map((run) => run.status)).toEqual(['completed', 'completed']))
  expect((await restored.get(repo, started.id)).findings[0].primary.evidence).toMatchObject({
    status: 'verified', version: { object: sha }
  })
  expect((await restored.get(repo, draft.id)).runs).toEqual([])
})

it('reviews a fixed snapshot independently, cancels and retries only failed lanes, and restores evidence and incremental results', async () => {
  const repo = tmpRepo('gitloom-cross-review-')
  const dir = mkdtempSync(join(tmpdir(), 'gitloom-review-archive-'))
  dirs.push(repo, dir)
  sh(repo, 'config', 'core.autocrlf', 'false')
  write(repo, 'a.ts', 'export const a = 1;\n')
  write(repo, 'b.ts', 'export const b = 1;\n')
  write(repo, 'REVIEW.md', 'Check new assignments.\n')
  write(repo, 'AGENTS.md', '# Code Review Rules\nPrefer defensive checks.\n\n# Other\nDo not include this.\n')
  commitAll(repo, 'initial')
  write(repo, 'a.ts', 'export const a = 2;\n')
  write(repo, 'b.ts', 'export const b = 2;\n')
  const scope = { kind: 'working' } as const
  const viz = () => new VizService(localDeps('node_modules/tree-sitter-wasms/out', 'node_modules/web-tree-sitter/tree-sitter.wasm'))
  const firstViz = viz()
  const snapshot = await firstViz.analyze({ repo, scope })
  write(repo, 'a.ts', 'export const a = 3;\n')
  const profiles: AIProfile[] = [
    { id: 'claude', name: 'Claude', preset: 'anthropic', protocol: 'anthropic', baseUrl: 'https://example.test', apiKey: 'test', model: 'claude' },
    { id: 'openai', name: 'OpenAI', preset: 'openai', protocol: 'openai', baseUrl: 'https://example.test', apiKey: 'test', model: 'gpt' },
    { id: 'other', name: 'Other', preset: 'openai', protocol: 'openai', baseUrl: 'https://example.test', apiKey: 'test', model: 'gpt' }
  ]
  const ai: AISettings = { baseUrl: '', apiKey: '', model: '', temperature: 0, language: 'zh', commitStyle: 'simple', profiles }
  const attempts = new Map<string, number>()
  let cancelled = false
  const a = { ...row, file: 'a.ts', startLine: 1, endLine: 1 }
  const b = { ...a, file: 'b.ts', title: 'Unexpected default', rule: 'default-changed' }
  const call = vi.fn<typeof callProfile>(async (p, messages, opts) => {
    const attempt = (attempts.get(p.id) ?? 0) + 1
    attempts.set(p.id, attempt)
    const input = JSON.parse(messages[1].content)
    expect(input.rules).toContain('Prefer defensive checks.')
    expect(input.rules).not.toContain('Do not include this.')
    if (input.pack) {
      expect(input.files[0].patch).toContain('+export const a = 3;')
      return output(a)
    }
    if (attempt > 1 && input.files.length === 1) {
      expect(input.files.map((file: { file: string }) => file.file)).toEqual(['a.ts'])
      expect(input.files[0].patch).toContain('+export const a = 3;')
      return output(a)
    }
    expect(input.files[0].patch).toContain('+export const a = 2;')
    if (p.id === 'openai' && attempt === 1) throw new AIError('timed out', 'timeout', true)
    if (p.id === 'other' && attempt === 1) {
      return new Promise((_resolve, reject) => opts?.signal?.addEventListener('abort', () => {
        cancelled = true
        reject(new AIError('cancelled', 'cancelled', false))
      }, { once: true }))
    }
    return p.id === 'claude' ? output(a, b) : output(a)
  })
  const review = new ReviewService(dir, firstViz, () => ai, call)
  await expect(review.start({ repo, snapshotId: snapshot.id, profileIds: ['claude', 'claude'], includeRules: true })).rejects.toThrow('两个')
  const session = await review.start({ repo, snapshotId: snapshot.id, profileIds: profiles.map((p) => p.id), includeRules: true })
  await vi.waitFor(() => expect(call).toHaveBeenCalledTimes(3))
  await review.cancel(repo, session.id, 'other')
  await vi.waitFor(async () => expect((await review.get(repo, session.id)).runs.map((r) => r.status)).toEqual(['completed', 'timed-out', 'cancelled']))
  expect(cancelled).toBe(true)
  const beforeRetry = await review.get(repo, session.id)
  expect(beforeRetry.findings).toHaveLength(2)
  await review.retry(repo, session.id, 'openai')
  await vi.waitFor(async () => expect((await review.get(repo, session.id)).runs[1].status).toBe('completed'))
  const done = await review.get(repo, session.id)
  expect(done.runs[0]).toEqual(beforeRetry.runs[0])
  expect(attempts.get('claude')).toBe(1)
  expect(done.findings.map((f) => f.category)).toEqual(['shared', 'single'])

  const nextViz = viz()
  const restored = new ReviewService(dir, nextViz, () => ai, call)
  expect((await restored.list(repo))[0].id).toBe(session.id)
  const reopened = await restored.get(repo, session.id)
  expect(reopened.findings).toEqual(done.findings)
  const evidence = await restored.evidence(repo, session.id, done.findings[0].primary.id)
  expect(parsePatch(evidence)).toContainEqual({ a: 1, t: '+', text: 'export const a = 2;' })
  await expect(restored.get(repo + '-other', session.id)).rejects.toThrow('找不到')

  const next = await nextViz.analyze({ repo, scope })
  const incremental = await restored.start({ repo, snapshotId: next.id, profileIds: ['claude', 'openai'], includeRules: true })
  await vi.waitFor(async () => expect((await restored.get(repo, incremental.id)).runs.map((r) => r.status)).toEqual(['completed', 'completed']))
  const rolled = await restored.get(repo, incremental.id)
  expect(rolled.runs.map((r) => r.reusedFiles)).toEqual([1, 1])
  expect(rolled.findings.find((f) => f.primary.evidence.file === 'b.ts')?.primary.evidence.version.object).toBe(next.afterRef)

  const contrast = await restored.start({ repo, snapshotId: next.id, profileIds: [],
    models: [{ profileId: 'claude', packId: 'claude-review' }, { profileId: 'claude', packId: 'codex-review' }], includeRules: true })
  await vi.waitFor(async () => expect((await restored.get(repo, contrast.id)).runs.map((r) => r.status)).toEqual(['completed', 'completed']))
  const doneContrast = await restored.get(repo, contrast.id)
  expect(new Set(doneContrast.runs.map((r) => reviewSourceKey(r.source))).size).toBe(2)
  expect(doneContrast.findings[0].findings.map((f) => f.source.pack?.id)).toEqual(['claude-review', 'codex-review'])
  expect(call.mock.calls.slice(-2).map(([, messages]) => JSON.parse(messages[1].content).pack.id).sort())
    .toEqual(['claude-review', 'codex-review'])

  const target = { repo, sessionId: contrast.id }
  const exported = await restored.exportPackage(target, dir)
  const report = JSON.parse(readFileSync(join(exported.path, 'report-template.json'), 'utf8'))
  report.findings = [a, { ...a, startLine: 900, endLine: 900 }]
  const imported = await restored.importReport(target, JSON.stringify(report), 'qodercli', false)
  expect(imported.runs.at(-1)).toMatchObject({ execution: 'import', binding: 'reported', findings: [
    { evidence: { status: 'verified' } }, { evidence: { status: 'unverified' } }
  ] })
  expect(imported.findings.some((f) => f.category === 'shared' && f.findings.length === 3)).toBe(true)
}, 20_000)
