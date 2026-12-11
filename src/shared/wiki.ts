export interface WikiSettings {
  enabledAuto: boolean
  dailyTokenCap: number
}

export interface WikiUsage {
  day: string
  reserved: number
}

export interface WikiPageMeta {
  path: string
  title: string
  summary?: string
  kind?: 'source'
}

export interface WikiCommit {
  hash: string
  short: string
  subject: string
  body?: string
  files?: string[]
  patch?: string
}

export interface WikiSource {
  repo: string
  commits: WikiCommit[]
}

export interface WikiPage {
  path: string
  content: string
  source?: WikiSource
  sourcePath?: string
}

export interface WikiDraftMeta {
  id: string
  title: string
  sourcePath: string
  repo: string
  commitCount: number
  createdAt: number
  usedAi: boolean
}

export interface WikiDraft extends WikiDraftMeta {
  body: string
}

export interface WikiStatus {
  projectId: string
  root: string
  exists: boolean
  pages: WikiPageMeta[]
  drafts: WikiDraftMeta[]
  settings: WikiSettings
  usage: WikiUsage
  legacyDir?: string
}

export interface WikiIngestResult {
  page: string
  draftId?: string
  added: number
  remaining: number
  usedAi: boolean
  message: string
}

export interface WikiHit {
  id: number
  path: string
  title: string
  snippet: string
  line: number
}

export interface WikiAnswer {
  answer: string
  usedAi: boolean
  hits: WikiHit[]
  message?: string
}
