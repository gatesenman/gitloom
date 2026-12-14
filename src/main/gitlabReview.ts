import { createHash } from 'node:crypto'
import type { ForgeRemote, ForgeSettings, DiffLine } from '../shared/types'
import type { ForgeReviewComparison, ReviewCommentPreview, ReviewCommentRequest, ReviewSession, ReviewSessionSummary } from '../shared/review'
import { parseDiff } from './git/parse'

type SessionVersion = Pick<ReviewSessionSummary, 'scope' | 'beforeRef' | 'afterRef'>
type Settings = Pick<ForgeSettings, 'gitlabBaseUrl' | 'gitlabToken'>
type Pipeline = { id: number; sha: string; status: string; ref?: string }
type MergeRequest = {
  title: string
  sha?: string
  state: string
  head_pipeline?: Pipeline | null
  diff_refs?: { base_sha?: string; start_sha?: string; head_sha?: string } | null
}
type Diff = { old_path: string; new_path: string; diff: string; collapsed?: boolean; too_large?: boolean }
type Discussion = { notes: { id: number; body: string }[] }
type PositionLine = { old_line?: number; new_line?: number }
const sha = (value?: string): value is string => typeof value === 'string' && /^[a-f0-9]{40}$/i.test(value)
const confirmedVersion = (review: SessionVersion) =>
  review.scope.kind !== 'working' && review.scope.kind !== 'staged' && sha(review.beforeRef) && sha(review.afterRef)
const publishing = new Set<string>()

export function gitlabProject(forge: ForgeRemote, baseUrl: string) {
  const base = new URL(baseUrl || 'https://gitlab.com')
  if (base.protocol !== 'https:' || base.host.toLowerCase() !== forge.host.toLowerCase() || base.username || base.password || base.search || base.hash) {
    throw new Error('设置中的 GitLab HTTPS 地址必须与仓库远端匹配')
  }
  const root = base.href.replace(/\/$/, '')
  const prefix = base.pathname.replace(/^\/|\/$/g, '')
  const path = forge.owner + '/' + forge.repo
  if (prefix && !path.startsWith(prefix + '/')) throw new Error('仓库远端与 GitLab 安装路径不匹配')
  return { root, project: path.slice(prefix ? prefix.length + 1 : 0) }
}

function context(forge: ForgeRemote, settings: Settings, number: number) {
  if (forge.kind !== 'gitlab' || !Number.isSafeInteger(number) || number < 1) throw new Error('请输入有效的 GitLab MR 编号')
  const { root, project } = gitlabProject(forge, settings.gitlabBaseUrl)
  const url = root + '/' + project.split('/').map(encodeURIComponent).join('/') + '/-/merge_requests/' + number
  const api = root + '/api/v4/projects/' + encodeURIComponent(project) + '/merge_requests/' + number
  const token = settings.gitlabToken
  return { url, api, token }
}

async function request<T>(url: string, token: string, payload?: unknown): Promise<T> {
  if (payload !== undefined && !token) throw new Error('请在设置中配置有写权限的 GitLab Token')
  const response = await fetch(url, {
    redirect: 'error', signal: AbortSignal.timeout(15_000),
    headers: { Accept: 'application/json', ...(token ? { 'PRIVATE-TOKEN': token } : {}),
      ...(payload === undefined ? {} : { 'Content-Type': 'application/json' }) },
    ...(payload === undefined ? {} : { method: 'POST', body: JSON.stringify(payload) })
  })
  if (!response.ok) throw new Error('GitLab HTTP ' + response.status)
  return response.json()
}

async function findItem<T>(endpoint: string, token: string, matches: (item: T) => boolean): Promise<T | undefined> {
  for (let page = 1; page <= 30; page++) {
    const items = await request<T[]>(endpoint + '?per_page=100&page=' + page, token)
    const found = items.find(matches)
    if (found || items.length < 100) return found
  }
  throw new Error('GitLab 返回的条目超过核对范围')
}

export async function compareGitLabReview(forge: ForgeRemote, settings: Settings, number: number, review?: SessionVersion): Promise<ForgeReviewComparison> {
  const { api, url, token } = context(forge, settings, number)
  const mr = await request<MergeRequest>(api, token)
  const refs = mr.diff_refs
  const headSha = sha(mr.sha) ? mr.sha : sha(refs?.head_sha) ? refs.head_sha : ''
  const baseSha = sha(refs?.start_sha) ? refs.start_sha : ''
  const mergeBaseSha = headSha && baseSha && refs?.head_sha === headSha && sha(refs.base_sha) ? refs.base_sha : undefined
  let version: ForgeReviewComparison['version'] = 'unverified'
  if (review && confirmedVersion(review) && headSha) {
    if (headSha !== review.afterRef) version = 'stale'
    else if (mergeBaseSha) version = mergeBaseSha === review.beforeRef ? 'match' : 'stale'
  }
  const result: ForgeReviewComparison = { kind: 'gitlab', number, title: mr.title, url, version, headSha, baseSha, mergeBaseSha, open: mr.state === 'opened' }
  if (!review) return result
  const latest = mr.head_pipeline
  const pipelineUrl = url + '/pipelines'
  if (latest?.ref === 'refs/merge-requests/' + number + '/merge' && sha(latest.sha)) {
    result.mergeResultPipeline = { id: latest.id, sha: latest.sha, status: latest.status, url: pipelineUrl }
  }
  if (!headSha) return result
  try {
    const pipeline = latest?.sha === headSha ? latest :
      await findItem<Pipeline>(api + '/pipelines', token, (item) => item.sha === headSha)
    result.pipeline = pipeline ? { id: pipeline.id, status: pipeline.status, url: pipelineUrl } : null
  } catch { /* Pipeline visibility varies by project and token. */ }
  return result
}

function coordinates(line: DiffLine): PositionLine {
  return { ...(line.oldNo !== undefined && { old_line: line.oldNo }), ...(line.newNo !== undefined && { new_line: line.newNo }) }
}

function locate(diff: Diff, side: 'before' | 'after', start: number, end: number) {
  const hunks = parseDiff('diff --git a/file b/file\n' + diff.diff.replace(/\r\n/g, '\n'))[0]?.hunks ?? []
  for (const hunk of hunks) {
    if (hunk.lines.filter((line) => line.oldNo !== undefined).length !== hunk.oldLines ||
      hunk.lines.filter((line) => line.newNo !== undefined).length !== hunk.newLines) continue
    const lines = hunk.lines.filter((line) => (side === 'before' ? line.oldNo : line.newNo) !== undefined)
    const index = lines.findIndex((line) => (side === 'before' ? line.oldNo : line.newNo) === start)
    if (index < 0) continue
    const last = lines[index + end - start]
    if (!last || (side === 'before' ? last.oldNo : last.newNo) !== end) continue
    return { first: lines[index], last }
  }
}

function rangeLine(line: DiffLine, nameHash: string) {
  return { ...coordinates(line), line_code: nameHash + '_' + (line.oldNo ?? 0) + '_' + (line.newNo ?? 0),
    ...(line.type === 'add' ? { type: 'new' } : line.type === 'del' ? { type: 'old' } : {}) }
}

async function preview(target: ReturnType<typeof context>, session: ReviewSession, req: ReviewCommentRequest) {
  const evidence = session.findings.find(({ primary }) => primary.id === req.findingId)?.primary.evidence
  const body = typeof req.body === 'string' ? req.body.trim() : ''
  if (!body || body.length > 8000) throw new Error('请填写审阅意见（最多 8000 字符）')
  if (!evidence || evidence.status !== 'verified') throw new Error('只能发布有已验证代码证据的意见')
  if (!confirmedVersion(session)) throw new Error('请先使用已提交的 MR 范围审阅')
  if (evidence.version.object !== (evidence.side === 'before' ? session.beforeRef : session.afterRef)) {
    throw new Error('代码证据与审阅版本不一致')
  }
  const { api, token } = target
  const current = async () => {
    const mr = await request<MergeRequest>(api, token)
    const refs = mr.diff_refs
    if (mr.state !== 'opened' || (mr.sha && mr.sha !== session.afterRef) || !sha(refs?.start_sha) ||
      refs.head_sha !== session.afterRef || refs.base_sha !== session.beforeRef) throw new Error('MR 已关闭或版本已变化，请重新核对')
    return { start: refs.start_sha, title: mr.title }
  }
  const mr = await current()
  const file = await findItem<Diff>(api + '/diffs', token,
    (item) => (evidence.side === 'before' ? item.old_path : item.new_path) === evidence.file)
  const lines = file?.diff && !file.collapsed && !file.too_large ? locate(file, evidence.side, evidence.startLine, evidence.endLine) : undefined
  if (!file || !lines) throw new Error('远端 MR Diff 无法定位这段代码')
  const latest = await current()
  if (latest.start !== mr.start) throw new Error('MR 版本已变化，请重新预览')
  const nameHash = createHash('sha1').update(file.new_path || file.old_path).digest('hex')
  const position = { position_type: 'text', base_sha: session.beforeRef, start_sha: mr.start, head_sha: session.afterRef,
    old_path: file.old_path, new_path: file.new_path, ...coordinates(lines.last),
    ...(lines.first !== lines.last && { line_range: { start: rangeLine(lines.first, nameHash), end: rangeLine(lines.last, nameHash) } }) }
  const info: Omit<ReviewCommentPreview, 'key'> = { number: req.number, title: latest.title, commit: session.afterRef,
    path: evidence.file, side: evidence.side === 'before' ? 'LEFT' : 'RIGHT', startLine: evidence.startLine, line: evidence.endLine, body }
  const key = createHash('sha256').update(JSON.stringify([api, session.id, req.findingId, position, info])).digest('hex')
  return { position, draft: { ...info, key } }
}

export async function previewGitLabComment(forge: ForgeRemote, settings: Settings, session: ReviewSession, req: ReviewCommentRequest): Promise<ReviewCommentPreview> {
  return (await preview(context(forge, settings, req.number), session, req)).draft
}

export async function publishGitLabComment(forge: ForgeRemote, settings: Settings, session: ReviewSession, req: ReviewCommentRequest, key: string): Promise<{ url: string }> {
  const target = context(forge, settings, req.number)
  const { api, token, url } = target
  if (!token) throw new Error('请在设置中配置有写权限的 GitLab Token')
  const marker = '<!-- gitloom-review:' + createHash('sha256').update(JSON.stringify([api, session.id, req.findingId])).digest('hex') + ' -->'
  if (publishing.has(marker)) throw new Error('该意见正在发布')
  publishing.add(marker)
  try {
    const discussions = api + '/discussions'
    const hasMarker = (note: Discussion['notes'][number]) => note.body.endsWith(marker)
    const existing = await findItem<Discussion>(discussions, token, (item) => item.notes.some(hasMarker))
    const note = existing?.notes.find(hasMarker)
    if (note) return { url: url + '#note_' + note.id }
    const { position, draft } = await preview(target, session, req)
    if (draft.key !== key) throw new Error('预览已变化，请重新预览后发布')
    const posted = await request<Discussion>(discussions, token, { position, body: draft.body + '\n\n' + marker })
    return { url: posted.notes[0] ? url + '#note_' + posted.notes[0].id : url }
  } finally { publishing.delete(marker) }
}
