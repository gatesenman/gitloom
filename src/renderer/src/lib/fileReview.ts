import type { ChangedFile, VizScope } from '@shared/viz'

export interface ReviewNote {
  path: string
  revision: string
  beforeRef: string
  afterRef: string
  side?: 'before' | 'after'
  line?: number
  text: string
}

export interface FileReview {
  viewed: Record<string, true>
  notes: ReviewNote[]
}

export function fileReviewKey(repo: string, scope: VizScope): string {
  return `gitloom.file-review.v1:${JSON.stringify([repo, scope])}`
}

export function readFileReview(key: string | null): FileReview {
  try {
    const saved = key && localStorage.getItem(key)
    if (saved) return JSON.parse(saved) as FileReview
  } catch { /* Use an empty review if local storage is unavailable. */ }
  return { viewed: {}, notes: [] }
}

export function isViewed(review: FileReview, file?: ChangedFile): boolean {
  return !!file?.revision && review.viewed[file.revision] === true
}

export function setViewed(review: FileReview, revision: string, viewed: boolean): FileReview {
  const next = { ...review.viewed }
  if (viewed) next[revision] = true
  else delete next[revision]
  return { ...review, viewed: next }
}

export function saveReviewNote(review: FileReview, note: ReviewNote): FileReview {
  const notes = review.notes.some((n) => n.revision === note.revision)
    ? review.notes.map((n) => n.revision === note.revision ? note : n)
    : [...review.notes, note]
  return { ...review, notes }
}

export function resolveReviewNote(review: FileReview, revision: string): FileReview {
  return { ...review, notes: review.notes.filter((n) => n.revision !== revision) }
}
