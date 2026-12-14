import type { WikiHit, WikiPageMeta } from '../shared/wiki'

interface Excerpt extends WikiHit {
  context: string
  score: number
}

export function wikiTerms(question: string): string[] {
  const segmenter = new Intl.Segmenter('zh', { granularity: 'word' })
  return [...new Set([...segmenter.segment(question.toLowerCase())]
    .filter(({ isWordLike, segment }) => isWordLike && segment.length >= 2)
    .map(({ segment }) => segment))]
}

export function wikiExcerpt(meta: WikiPageMeta, text: string, terms: string[]): Omit<Excerpt, 'id'> | undefined {
  const score = (value: string) => {
    const lower = value.toLowerCase()
    return terms.filter((term) => lower.includes(term)).length
  }
  const lines = text.split(/\r?\n/)
  const matched = lines.reduce<{ index: number; score: number } | undefined>((best, line, index) => {
    const count = score(line)
    if (count && (!best || count > best.score)) return { index, score: count }
    return best
  }, undefined)
  if (!matched) return
  const excerpt = lines.slice(Math.max(0, matched.index - 3), matched.index + 4)
  const line = lines[matched.index].trim()
  const lower = line.toLowerCase()
  const match = Math.min(...terms.map((term) => lower.indexOf(term)).filter((n) => n >= 0))
  const start = Math.max(0, match - 50)
  excerpt[Math.min(3, matched.index)] = line.slice(start, start + 450)
  return {
    path: meta.path, title: meta.title, line: matched.index + 1, snippet: line.slice(start, start + 160),
    context: excerpt.map((row) => row.slice(0, 450)).join('\n'),
    score: score(text) + 2 * score(meta.title)
  }
}

export function citedWikiHits(answer: string, hits: WikiHit[]): WikiHit[] {
  const ids = [...new Set([...answer.matchAll(/\[S(\d+)\]/g)].map((match) => Number(match[1])))]
  const lookup = new Map(hits.map((hit) => [hit.id, hit]))
  if (ids.some((id) => !lookup.has(id))) return []
  return ids.map((id) => lookup.get(id)!)
}
