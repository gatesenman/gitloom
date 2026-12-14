import { createHash } from 'crypto'
import { promises as fsp } from 'fs'
import { dirname, join, normalize, resolve, basename } from 'path'
import type { WikiCommit, WikiDraft, WikiDraftMeta, WikiReviewSource } from '../shared/wiki'
import { isMissing, readJSON, writeAtomic } from './wikiStorage'

export interface WikiBatch extends WikiDraft {
  state: 'pending' | 'published' | 'dismissed'
  commits: WikiCommit[]
  coveredHead?: string
  publishedPath?: string
  review?: WikiReviewSource
}

export function repoKey(repo: string): string {
  const key = normalize(resolve(repo))
  return process.platform === 'win32' ? key.toLowerCase() : key
}

export function batchId(repo: string, commits: WikiCommit[]): string {
  return createHash('sha256').update(JSON.stringify([repoKey(repo), commits.map((c) => c.hash).sort()])).digest('hex').slice(0, 24)
}

const batchPath = (root: string, id: string) => join(root, 'batches', id + '.json')

export async function readBatch(root: string, id: string): Promise<WikiBatch | undefined> {
  if (!/^[a-f0-9]{24}$/.test(id)) throw new Error('无效的 Wiki 草稿 ID')
  return readJSON<WikiBatch>(batchPath(root, id))
}

export async function listBatches(root: string): Promise<WikiBatch[]> {
  const files = await fsp.readdir(join(root, 'batches')).catch((e) => {
    if (isMissing(e)) return []
    throw e
  })
  const batches = await Promise.all(files.filter((f) => /^[a-f0-9]{24}\.json$/.test(f)).map((f) => readBatch(root, f.slice(0, -5))))
  return batches.filter((b): b is WikiBatch => !!b).sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id))
}

export async function saveBatch(root: string, batch: WikiBatch): Promise<void> {
  const file = batchPath(root, batch.id)
  await fsp.mkdir(dirname(file), { recursive: true })
  await writeAtomic(file, JSON.stringify(batch))
}

export function draftMeta(batch: WikiBatch): WikiDraftMeta {
  const { id, title, sourcePath, repo, commitCount, createdAt, usedAi } = batch
  return { id, title, sourcePath, repo, commitCount, createdAt, usedAi, kind: batch.review ? 'review' : undefined }
}

export function factSheet(batch: WikiBatch): string {
  if (batch.review) {
    const { sessionId, findingId, beforeRef, afterRef, evidence, patch } = batch.review
    return [
      '# 审阅来源', '', '仓库：' + batch.repo, '审阅编号：' + sessionId, '发现编号：' + findingId,
      '固定版本：' + beforeRef + ' → ' + afterRef, '证据：' + evidence.file + ':' + evidence.startLine + '–' + evidence.endLine +
        (evidence.side === 'before' ? '（改动前）' : '（改动后）'), '', ...patch.split('\n').map((line) => '    ' + line)
    ].join('\n')
  }
  return [
    `# Git 来源 · ${basename(batch.repo)}`, '', `仓库：${batch.repo}`,
    `入库时间：${new Date(batch.createdAt).toISOString()}`, '',
    ...batch.commits.flatMap((c) => [
      `## ${c.short} ${c.subject}`, '', `完整 SHA：${c.hash}`, '',
      ...(c.body?.trim() ? [c.body.trim(), ''] : []),
      ...((c.files?.length ? c.files.map((file) => `- ${file}`) : ['（没有文件差异）'])), '',
      ...(c.patch?.includes('diff --git') ? ['Git 差异摘录：', '', ...c.patch.split('\n').map((line) => '    ' + line), ''] : [])
    ])
  ].join('\n')
}

/** Group facts by directory when a model is unavailable. */
export function ruleDraft(commits: WikiCommit[]): string {
  const topics = new Map<string, Set<WikiCommit>>()
  for (const commit of commits) {
    const folders = new Set((commit.files ?? []).map((file) => file.includes('/') ? file.split('/')[0] : '根目录'))
    if (!folders.size) folders.add('其他提交')
    for (const folder of folders) {
      const entries = topics.get(folder) ?? new Set<WikiCommit>()
      entries.add(commit)
      topics.set(folder, entries)
    }
  }
  return [...topics].map(([folder, entries]) =>
    [`## ${folder}`, '', ...[...entries].map((commit) => `- ${commit.subject}（${commit.short}）`)].join('\n')
  ).join('\n\n')
}
