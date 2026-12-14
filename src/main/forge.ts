// GitHub + GitLab REST helpers. Tokens come from settings (encrypted at rest).
import type { ForgeIssue, ForgeKind, ForgePR, ForgeRemote, ForgeSettings } from '../shared/types'
import { createHash } from 'node:crypto'
import { gitlabProject } from './gitlabReview'
import type { ReviewCommentPreview, ReviewCommentRequest, GitHubReviewComparison, ReviewSession, ReviewSessionSummary } from '../shared/review'

function parseRemoteUrl(url: string): ForgeRemote | null {
  // git@github.com:owner/repo.git  |  https://github.com/owner/repo.git
  // git@gitlab.com:group/repo.git  |  https://gitlab.com/group/subgroup/repo.git
  let host = '', path = ''
  const ssh = /^git@([^:]+):(.+?)(?:\.git)?$/.exec(url.trim())
  const https = /^https?:\/\/([^/]+)\/(.+?)(?:\.git)?\/?$/.exec(url.trim())
  if (ssh) { host = ssh[1]; path = ssh[2] }
  else if (https) { host = https[1]; path = https[2] }
  else return null
  const parts = path.split('/').filter(Boolean)
  if (parts.length < 2) return null
  const repo = parts.pop()!
  const owner = parts.join('/')
  const kind: ForgeKind = /gitlab/i.test(host) ? 'gitlab' : /github/i.test(host) ? 'github' : host.includes('gitlab') ? 'gitlab' : 'github'
  // default: github-like for github.com / gist; gitlab for gitlab*
  const k: ForgeKind = /gitlab/i.test(host) ? 'gitlab' : 'github'
  return { kind: k, owner, repo, host, url }
}

export function detectForge(remotes: { name: string; fetchUrl: string }[], gitlabBaseUrl?: string): ForgeRemote | null {
  const origin = remotes.find((r) => r.name === 'origin') ?? remotes[0]
  const forge = origin ? parseRemoteUrl(origin.fetchUrl) : null
  if (forge && gitlabBaseUrl) {
    try {
      const url = new URL(gitlabBaseUrl)
      if (url.protocol === 'https:' && url.host.toLowerCase() === forge.host.toLowerCase()) forge.kind = 'gitlab'
    } catch { /* Ignore invalid settings until calling GitLab. */ }
  }
  return forge
}

async function gh(token: string, path: string, init: RequestInit = {}, host = 'api.github.com'): Promise<unknown> {
  if (!token) throw new Error('未配置 GitHub Token（设置 → Forge）')
  const r = await fetch(`https://${host}${path}`, {
    signal: AbortSignal.timeout(15_000),
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'GitLoom',
      ...(init.headers ?? {})
    }
  })
  if (!r.ok) {
    const t = await r.text().catch(() => '')
    throw new Error(`GitHub ${r.status}: ${t.slice(0, 200)}`)
  }
  if (r.status === 204) return null
  return r.json()
}

async function gl(token: string, path: string, init: RequestInit = {}, base = 'https://gitlab.com'): Promise<unknown> {
  if (!token) throw new Error('未配置 GitLab Token（设置 → Forge）')
  const r = await fetch(`${base.replace(/\/$/, '')}/api/v4${path}`, {
    redirect: 'error',
    signal: AbortSignal.timeout(15_000),
    ...init,
    headers: {
      'PRIVATE-TOKEN': token,
      'Content-Type': 'application/json',
      ...(init.headers ?? {})
    }
  })
  if (!r.ok) {
    const t = await r.text().catch(() => '')
    throw new Error(`GitLab ${r.status}: ${t.slice(0, 200)}`)
  }
  if (r.status === 204) return null
  return r.json()
}

function mapGhCi(status: string | null | undefined): ForgePR['ci'] {
  if (!status) return 'neutral'
  if (status === 'success') return 'success'
  if (status === 'pending' || status === 'expected') return 'pending'
  if (status === 'failure' || status === 'error') return 'failure'
  return 'neutral'
}

export async function listPRs(forge: ForgeRemote, settings: ForgeSettings): Promise<ForgePR[]> {
  if (forge.kind === 'github') {
    const data = await gh(settings.githubToken, `/repos/${forge.owner}/${forge.repo}/pulls?state=open&per_page=30`) as Array<Record<string, unknown>>
    const prs: ForgePR[] = []
    for (const p of data) {
      let ci: ForgePR['ci'] = 'neutral'
      try {
        const sha = (p.head as { sha: string }).sha
        const checks = await gh(settings.githubToken, `/repos/${forge.owner}/${forge.repo}/commits/${sha}/status`) as { state?: string }
        ci = mapGhCi(checks.state)
      } catch { /* no permission */ }
      prs.push({
        id: p.id as number, number: p.number as number, title: p.title as string, state: p.state as string,
        url: p.html_url as string, author: (p.user as { login: string })?.login ?? '',
        head: (p.head as { ref: string }).ref, base: (p.base as { ref: string }).ref,
        draft: !!p.draft, updatedAt: p.updated_at as string, ci
      })
    }
    return prs
  }
  const { project, root } = gitlabProject(forge, settings.gitlabBaseUrl)
  const data = await gl(settings.gitlabToken, `/projects/${encodeURIComponent(project)}/merge_requests?state=opened&per_page=30`, {}, root) as Array<Record<string, unknown>>
  return data.map((p) => ({
    id: p.id as number, number: p.iid as number, title: p.title as string, state: p.state as string,
    url: p.web_url as string, author: (p.author as { username: string })?.username ?? '',
    head: p.source_branch as string, base: p.target_branch as string,
    draft: !!p.draft, updatedAt: p.updated_at as string, ci: 'neutral'
  }))
}

export async function createPR(forge: ForgeRemote, settings: ForgeSettings, input: { title: string; body?: string; head: string; base: string; draft?: boolean }): Promise<ForgePR> {
  if (forge.kind === 'github') {
    const p = await gh(settings.githubToken, `/repos/${forge.owner}/${forge.repo}/pulls`, {
      method: 'POST', body: JSON.stringify({ title: input.title, body: input.body ?? '', head: input.head, base: input.base, draft: !!input.draft })
    }) as Record<string, unknown>
    return {
      id: p.id as number, number: p.number as number, title: p.title as string, state: p.state as string,
      url: p.html_url as string, author: (p.user as { login: string })?.login ?? '',
      head: (p.head as { ref: string }).ref, base: (p.base as { ref: string }).ref,
      draft: !!p.draft, updatedAt: p.updated_at as string
    }
  }
  const { project, root } = gitlabProject(forge, settings.gitlabBaseUrl)
  const p = await gl(settings.gitlabToken, `/projects/${encodeURIComponent(project)}/merge_requests`, {
    method: 'POST', body: JSON.stringify({ title: input.title, description: input.body ?? '', source_branch: input.head, target_branch: input.base, draft: !!input.draft })
  }, root) as Record<string, unknown>
  return {
    id: p.id as number, number: p.iid as number, title: p.title as string, state: p.state as string,
    url: p.web_url as string, author: (p.author as { username: string })?.username ?? '',
    head: p.source_branch as string, base: p.target_branch as string, draft: !!p.draft, updatedAt: p.updated_at as string
  }
}

export async function listIssues(forge: ForgeRemote, settings: ForgeSettings): Promise<ForgeIssue[]> {
  if (forge.kind === 'github') {
    const data = await gh(settings.githubToken, `/repos/${forge.owner}/${forge.repo}/issues?state=open&per_page=30`) as Array<Record<string, unknown>>
    return data.filter((i) => !i.pull_request).map((i) => ({
      id: i.id as number, number: i.number as number, title: i.title as string, state: i.state as string,
      url: i.html_url as string, author: (i.user as { login: string })?.login ?? '',
      labels: ((i.labels as Array<{ name: string }>) ?? []).map((l) => l.name), updatedAt: i.updated_at as string
    }))
  }
  const { project, root } = gitlabProject(forge, settings.gitlabBaseUrl)
  const data = await gl(settings.gitlabToken, `/projects/${encodeURIComponent(project)}/issues?state=opened&per_page=30`, {}, root) as Array<Record<string, unknown>>
  return data.map((i) => ({
    id: i.id as number, number: i.iid as number, title: i.title as string, state: i.state as string,
    url: i.web_url as string, author: (i.author as { username: string })?.username ?? '',
    labels: ((i.labels as string[]) ?? []), updatedAt: i.updated_at as string
  }))
}

const githubSha = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value)

function githubPullPath(forge: ForgeRemote, number: number) {
  if (forge.kind !== 'github' || forge.host.toLowerCase() !== 'github.com' ||
    !/^[\w-]+$/.test(forge.owner) || !/^[\w.-]+$/.test(forge.repo) || forge.repo === '.' || forge.repo === '..') {
    throw new Error('版本核对仅支持 github.com 仓库')
  }
  if (!Number.isSafeInteger(number) || number < 1) throw new Error('请输入有效的 GitHub PR 编号')
  const repoPath = `/repos/${forge.owner}/${forge.repo}`
  return { repoPath, pullPath: `${repoPath}/pulls/${number}` }
}

async function githubPull(token: string, pullPath: string) {
  const pr = await gh(token, pullPath) as { title?: string; state?: string; base?: { sha?: string }; head?: { sha?: string } } | null
  const baseSha = pr?.base?.sha
  const headSha = pr?.head?.sha
  if (!githubSha(baseSha) || !githubSha(headSha)) throw new Error('GitHub 未返回可核对的提交 SHA')
  return { baseSha, headSha, title: pr?.title ?? '', state: pr?.state }
}

async function githubMergeBase(token: string, repoPath: string, baseSha: string, headSha: string) {
  const data = await gh(token, `${repoPath}/compare/${baseSha}...${headSha}?per_page=1`) as { merge_base_commit?: { sha?: string } } | null
  const sha = data?.merge_base_commit?.sha
  return githubSha(sha) ? sha : undefined
}

export async function compareGitHubReview(
  forge: ForgeRemote, token: string, number: number,
  review?: Pick<ReviewSessionSummary, 'scope' | 'beforeRef' | 'afterRef'>
): Promise<GitHubReviewComparison> {
  const { repoPath, pullPath } = githubPullPath(forge, number)
  const { baseSha, headSha, title, state } = await githubPull(token, pullPath)

  const committed = review && review.scope.kind !== 'working' && review.scope.kind !== 'staged' &&
    githubSha(review.beforeRef) && githubSha(review.afterRef)
  const comparison = (!review || (committed && review.afterRef === headSha))
    ? githubMergeBase(token, repoPath, baseSha, headSha).catch(() => undefined)
    : Promise.resolve(undefined)
  const [mergeBaseSha, checks] = await Promise.all([
    comparison,
    review && gh(token, `${repoPath}/commits/${headSha}/check-runs?per_page=100&filter=latest`).then((data) => {
      const result = data as { total_count: number; check_runs: NonNullable<GitHubReviewComparison['checks']>['items'] } | null
      if (!result || !Array.isArray(result.check_runs) || !Number.isSafeInteger(result.total_count)) return undefined
      return { total: result.total_count, items: result.check_runs.map(({ id, name, status, conclusion }) => ({ id, name, status, conclusion })) }
    }).catch(() => undefined)
  ])
  const version = !review || !committed ? 'unverified' : review.afterRef !== headSha ? 'stale'
    : !mergeBaseSha ? 'unverified' : review.beforeRef === mergeBaseSha ? 'match' : 'stale'
  return { number, title, url: `https://github.com/${forge.owner}/${forge.repo}/pull/${number}`,
    headSha, baseSha, mergeBaseSha, version, checks, open: state === undefined ? undefined : state === 'open' }
}

async function findGitHubItem<T>(token: string, endpoint: string, matches: (item: T) => boolean, maxPages: number) {
  for (let page = 1; page <= maxPages; page++) {
    const items = await gh(token, `${endpoint}?per_page=100&page=${page}`) as T[]
    const match = items.find(matches)
    if (match) return match
    if (items.length < 100) return undefined
  }
  throw new Error('GitHub 返回的条目超过核对范围')
}

function hasCommentLines(patch: string, side: 'before' | 'after', start: number, end: number): boolean {
  let before = 0
  let after = 0
  let matched = 0
  for (const line of patch.split('\n')) {
    const hunk = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line)
    if (hunk) { before = Number(hunk[1]); after = Number(hunk[2]); matched = 0; continue }
    const kind = line[0]
    const number = side === 'before' && kind === '-' ? before : side === 'after' && (kind === '+' || kind === ' ') ? after : 0
    if (number > 0 && number === start + matched && ++matched === end - start + 1) return true
    if (kind === ' ' || kind === '-') before++
    if (kind === ' ' || kind === '+') after++
  }
  return false
}

export async function previewGitHubComment(forge: ForgeRemote, token: string, session: ReviewSession, req: ReviewCommentRequest): Promise<ReviewCommentPreview> {
  const { repoPath, pullPath } = githubPullPath(forge, req.number)
  const finding = session.findings.find((entry) => entry.primary.id === req.findingId)?.primary
  const evidence = finding?.evidence
  const body = typeof req.body === 'string' ? req.body.trim() : ''
  if (!body || body.length > 8000) throw new Error('请填写审阅意见（最多 8000 字符）')
  if (!evidence || evidence.status !== 'verified') throw new Error('只能发布有已验证代码证据的意见')
  if (session.scope.kind === 'working' || session.scope.kind === 'staged' || !githubSha(session.beforeRef) || !githubSha(session.afterRef)) {
    throw new Error('请先使用已提交的 PR 范围审阅')
  }
  const pr = await githubPull(token, pullPath)
  if (pr.state !== 'open' || pr.headSha !== session.afterRef ||
    await githubMergeBase(token, repoPath, pr.baseSha, pr.headSha) !== session.beforeRef) throw new Error('PR 已关闭或版本已变化，请重新核对')
  const file = await findGitHubItem<{ filename: string; previous_filename?: string; patch?: string }>(token, pullPath + '/files',
    (item) => (evidence.side === 'before' ? item.previous_filename ?? item.filename : item.filename) === evidence.file, 30)
  if (!file?.patch || !hasCommentLines(file.patch, evidence.side, evidence.startLine, evidence.endLine)) {
    throw new Error('远端 PR Diff 无法定位这段代码')
  }
  const latest = await githubPull(token, pullPath)
  if (latest.state !== 'open' || latest.headSha !== pr.headSha || latest.baseSha !== pr.baseSha) throw new Error('PR 版本已变化，请重新预览')
  const comment: Omit<ReviewCommentPreview, 'key'> = { number: req.number, title: latest.title, commit: pr.headSha, path: file.filename,
    side: evidence.side === 'before' ? 'LEFT' : 'RIGHT', startLine: evidence.startLine, line: evidence.endLine, body }
  const key = createHash('sha256').update(JSON.stringify([pullPath.toLowerCase(), session.id, req.findingId, pr.baseSha, comment])).digest('hex')
  return { ...comment, key }
}

const publishing = new Set<string>()

export async function publishGitHubComment(forge: ForgeRemote, token: string, session: ReviewSession, req: ReviewCommentRequest, key: string): Promise<{ url: string }> {
  const { pullPath } = githubPullPath(forge, req.number)
  const marker = '<!-- gitloom-review:' + createHash('sha256').update(JSON.stringify([pullPath.toLowerCase(), session.id, req.findingId])).digest('hex') + ' -->'
  if (publishing.has(marker)) throw new Error('该意见正在发布')
  publishing.add(marker)
  try {
    const existing = await findGitHubItem<{ body?: string; id: number }>(token, pullPath + '/comments', (item) => item.body?.endsWith(marker) === true, 30)
    if (existing) return { url: `https://github.com/${forge.owner}/${forge.repo}/pull/${req.number}#discussion_r${existing.id}` }
    const draft = await previewGitHubComment(forge, token, session, req)
    if (draft.key !== key) throw new Error('预览已变化，请重新预览后发布')
    const created = await gh(token, pullPath + '/comments', { method: 'POST', body: JSON.stringify({
      body: draft.body + '\n\n' + marker, commit_id: draft.commit, path: draft.path, side: draft.side, line: draft.line,
      ...(draft.startLine === draft.line ? {} : { start_line: draft.startLine, start_side: draft.side })
    }) }) as { id: number }
    return { url: `https://github.com/${forge.owner}/${forge.repo}/pull/${req.number}#discussion_r${created.id}` }
  } finally { publishing.delete(marker) }
}

export { parseRemoteUrl }
