import type { VizScope } from './viz'

export const REVIEW_CLIS = {
  claude: 'Claude Code', codex: 'Codex CLI', qodercli: 'Qoder CLI', zcode: 'ZCode CLI'
} as const
export type ReviewCliId = keyof typeof REVIEW_CLIS
export type ReviewExecution = 'model' | 'native-cli' | 'import'
export type ReviewCliSettings = Partial<Record<ReviewCliId, { path?: string; template?: string; enabled?: boolean }>>
export interface ReviewCliProbe {
  id: ReviewCliId
  name: string
  version?: string
  available: boolean
  reason?: string
}

export interface ReviewSource {
  laneId?: string
  profileId: string
  profileName: string
  vendor: string
  model: string
  pack?: Pick<ReviewPack, 'id' | 'name' | 'revision' | 'references'>
}

export const reviewSourceKey = (source: ReviewSource): string => source.laneId ?? source.profileId

export interface ReviewPack {
  id: string
  name: string
  vendor: string
  revision: string
  references: { url: string; license: string }[]
  dimensions: string[]
  severity: Record<string, ReviewSeverity>
  instructions: string
  output: string
  custom?: boolean
}
export interface ReviewPackSettings { disabled?: string[]; custom?: ReviewPack[] }

export type ReviewSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info' | 'unknown'

export interface EvidenceAnchor {
  file: string
  side: 'before' | 'after'
  startLine: number
  endLine: number
  version: { object: string; fileRevision?: string }
  status: 'verified' | 'unverified'
}

export interface ReviewFinding {
  id: string
  source: ReviewSource
  originalSeverity: string
  severity: ReviewSeverity
  rule: string
  title: string
  description: string
  suggestion: string
  evidence: EvidenceAnchor
}

export interface ReviewRun {
  source: ReviewSource
  execution: ReviewExecution
  cli?: { id: ReviewCliId; name: string; version?: string }
  binding?: 'reported' | 'confirmed'
  status: 'running' | 'completed' | 'failed' | 'timed-out' | 'cancelled'
  attempts: number
  findings: ReviewFinding[]
  coveredFiles: string[]
  reusedFiles: number
  skippedFindings: number
  error?: string
  rawOutput?: string
}

export interface MergedReviewFinding {
  id: string
  primary: ReviewFinding
  findings: ReviewFinding[]
  category: 'shared' | 'single' | 'disputed'
}

export interface ReviewSessionSummary {
  id: string
  snapshotKey: string
  scope: VizScope
  createdAt: number
  beforeRef: string
  afterRef: string
  origin?: 'commit-rule'
}

/** Only full, committed Git objects can identify a delivery review. */
export function deliveryReviews(sessions: ReviewSessionSummary[], head: string, before?: string): ReviewSessionSummary[] {
  const sha = /^[0-9a-f]{40}$/
  if (!sha.test(head) || (before !== undefined && !sha.test(before))) return []
  return sessions.filter((session) => session.scope.kind !== 'working' && session.scope.kind !== 'staged' &&
    sha.test(session.beforeRef) && session.afterRef === head && (before === undefined || session.beforeRef === before))
}

export interface GitHubReviewComparison {
  number: number
  title: string
  url: string
  headSha: string
  baseSha: string
  mergeBaseSha?: string
  version: 'match' | 'stale' | 'unverified'
  open?: boolean
  checks?: { items: { id: number; name: string; status: string; conclusion: string | null }[]; total: number }
}

export interface ForgeReviewComparison extends GitHubReviewComparison {
  kind: 'github' | 'gitlab'
  pipeline?: { id: number; status: string; url: string } | null
  mergeResultPipeline?: { id: number; sha: string; status: string; url: string }
}

export interface ForgeReviewLookup {
  headSha: string
  mergeBaseSha?: string
  sessions: ReviewSessionSummary[]
}

export interface ReviewCommentRequest {
  sessionId: string
  number: number
  findingId: string
  body: string
}

export interface ReviewCommentPreview {
  key: string
  number: number
  title: string
  commit: string
  path: string
  side: 'LEFT' | 'RIGHT'
  startLine: number
  line: number
  body: string
}

export interface ReviewSession extends ReviewSessionSummary {
  totalFiles: number
  files: { path: string; oldPath?: string }[]
  includedFiles: string[]
  rulesIncluded: boolean
  runs: ReviewRun[]
  findings: MergedReviewFinding[]
}

export type StartReview = ReviewTarget & {
  profileIds: string[]
  nativeIds?: ReviewCliId[]
  models?: { profileId: string; packId?: string }[]
}

export type ReviewTarget = { repo: string } & (
  { sessionId: string; snapshotId?: never; includeRules?: never } |
  { sessionId?: never; snapshotId: string; includeRules: boolean }
)

export interface ReviewInputPackage {
  schema: 'gitloom.review-input'
  version: 1
  snapshot: { beforeRef: string; afterRef: string; key: string; scope: VizScope }
  rules: string
  pack?: ReviewPack
  totalFiles: number
  files: { path: string; oldPath?: string; diff: string }[]
}

export interface PortableFinding {
  severity: string
  rule: string
  title: string
  description: string
  suggestion: string
  file: string
  side: 'before' | 'after'
  startLine: number
  endLine: number
}

export interface PortableReviewReport {
  schema: 'gitloom.review-report'
  version: 1
  snapshot: { beforeRef: string; afterRef: string; key?: string }
  source?: { cli?: ReviewCliId; version?: string; model?: string }
  coveredFiles?: string[]
  findings: PortableFinding[]
}
