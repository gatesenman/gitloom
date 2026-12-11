import type { VizScope } from './viz'

export interface ReviewSource {
  profileId: string
  profileName: string
  vendor: string
  model: string
}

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
  status: 'running' | 'completed' | 'failed' | 'timed-out' | 'cancelled'
  attempts: number
  findings: ReviewFinding[]
  coveredFiles: string[]
  reusedFiles: number
  skippedFindings: number
  error?: string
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
}

export interface ReviewSession extends ReviewSessionSummary {
  totalFiles: number
  files: { path: string; oldPath?: string }[]
  includedFiles: string[]
  rulesIncluded: boolean
  runs: ReviewRun[]
  findings: MergedReviewFinding[]
}

export interface StartReview {
  repo: string
  snapshotId: string
  profileIds: string[]
  includeRules: boolean
}
