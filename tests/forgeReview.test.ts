import { afterEach, describe, expect, it, vi } from 'vitest'
import { compareGitHubReview, detectForge, previewGitHubComment, publishGitHubComment } from '../src/main/forge'
import { deliveryReviews, type ReviewFinding, type ReviewSession, type ReviewSessionSummary } from '../src/shared/review'

const base = 'a'.repeat(40)
const head = 'b'.repeat(40)
const ancestor = 'c'.repeat(40)
const forge = detectForge([{ name: 'origin', fetchUrl: 'https://github.com/team/project.git' }])!
const remote = { title: 'Add change', base: { sha: base }, head: { sha: head } }
const review = { scope: { kind: 'range', from: ancestor, to: head }, beforeRef: ancestor, afterRef: head } satisfies
  Pick<ReviewSessionSummary, 'scope' | 'beforeRef' | 'afterRef'>
const repoURL = 'https://api.github.com/repos/team/project'

afterEach(() => vi.unstubAllGlobals())

function mockGithub(comparison = Response.json({ merge_base_commit: { sha: ancestor } }), checks = Response.json({
  total_count: 2,
  check_runs: [{ id: 1, name: 'build', status: 'completed', conclusion: 'success' },
    { id: 2, name: 'tests', status: 'in_progress', conclusion: null }]
}), pull = Response.json(remote)) {
  const fetchMock = vi.fn(async (url: string) => {
    if (url === `${repoURL}/pulls/42`) return pull
    if (url === `${repoURL}/compare/${base}...${head}?per_page=1`) return comparison
    if (url === `${repoURL}/commits/${head}/check-runs?per_page=100&filter=latest`) return checks
    throw new Error(`Unexpected endpoint ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('GitHub delivery check', () => {
  it('looks up committed local sessions by both remote objects without fetching checks', async () => {
    const request = mockGithub()
    const result = await compareGitHubReview(forge, 'test-only', 42)
    const exact = { ...review, id: 'exact', snapshotKey: 'snapshot', createdAt: 1 }
    const otherBase = { ...exact, id: 'other', beforeRef: base }
    const local = { ...exact, id: 'local', scope: { kind: 'working' } as const }
    expect(deliveryReviews([exact, otherBase, local], result.headSha, result.mergeBaseSha)).toEqual([exact])
    expect(deliveryReviews([exact, otherBase, local], result.headSha)).toEqual([exact, otherBase])
    expect(deliveryReviews([exact], base)).toEqual([])
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('matches the PR diff merge base, not the base branch tip, and reads check runs at the exact head', async () => {
    const request = mockGithub()
    const result = await compareGitHubReview(forge, 'test-only', 42, review)
    expect(result).toMatchObject({ version: 'match', headSha: head, baseSha: base, mergeBaseSha: ancestor,
      url: 'https://github.com/team/project/pull/42', checks: { total: 2, items: [
        { name: 'build', conclusion: 'success' }, { name: 'tests', status: 'in_progress', conclusion: null }
      ] } })
    expect(request).toHaveBeenCalledTimes(3)
  })

  it('flags changes to PR head or merge base as stale', async () => {
    const request = mockGithub()
    expect((await compareGitHubReview(forge, 'test-only', 42, { ...review, afterRef: 'd'.repeat(40) })).version).toBe('stale')
    expect(request).toHaveBeenCalledTimes(2)
    mockGithub()
    expect((await compareGitHubReview(forge, 'test-only', 42, { ...review, beforeRef: base })).version).toBe('stale')
  })

  it('does not match staged snapshots or missing comparison results; missing checks stay unknown', async () => {
    const request = mockGithub(undefined, new Response('', { status: 403 }))
    const staged = await compareGitHubReview(forge, 'test-only', 42, { ...review, scope: { kind: 'staged' } })
    expect(staged.version).toBe('unverified')
    expect(staged.checks).toBeUndefined()
    expect(request).toHaveBeenCalledTimes(2)
    mockGithub(new Response('', { status: 404 }), Response.json({ total_count: 0, check_runs: [] }))
    expect(await compareGitHubReview(forge, 'test-only', 42, review)).toMatchObject({
      version: 'unverified', checks: { total: 0, items: [] }
    })
  })

  it('rejects invalid identifiers, unsupported remotes, and missing commit SHAs', async () => {
    const request = mockGithub(undefined, undefined, Response.json({ ...remote, head: { sha: 'main' } }))
    await expect(compareGitHubReview(forge, 'test-only', -1, review)).rejects.toThrow('编号')
    await expect(compareGitHubReview({ ...forge, host: 'git.example.com' }, 'test-only', 42, review)).rejects.toThrow('github.com')
    expect(request).not.toHaveBeenCalled()
    await expect(compareGitHubReview(forge, 'test-only', 42, review)).rejects.toThrow('提交 SHA')
    expect(request).toHaveBeenCalledTimes(1)
  })
})

describe('GitHub line comments', () => {
  const primary: ReviewFinding = { id: 'finding', source: { profileId: 'p', profileName: 'P', model: 'm', vendor: 'v' },
    originalSeverity: 'low', severity: 'low', rule: 'example', title: 'Example', description: '', suggestion: '',
    evidence: { file: 'file.ts', side: 'after', startLine: 4, endLine: 4, status: 'verified', version: { object: head } } }
  const session: ReviewSession = { ...review, id: 'session', snapshotKey: 'snapshot', createdAt: 1, totalFiles: 1,
    files: [{ path: 'file.ts' }], includedFiles: ['file.ts'], rulesIncluded: false, runs: [],
    findings: [{ id: 'group', primary, findings: [primary], category: 'single' }] }
  const req = { sessionId: session.id, number: 42, findingId: primary.id, body: 'Confirmed by reviewer' }

  it('publishes the previewed line at the confirmed head and reuses the remote comment on retry', async () => {
    let posted: Record<string, unknown> | undefined
    const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
      if (options?.method === 'POST') {
        posted = JSON.parse(String(options.body)) as Record<string, unknown>
        return Response.json({ id: 123 })
      }
      if (url === repoURL + '/pulls/42') return Response.json({ ...remote, state: 'open' })
      if (url.includes('/compare/')) return Response.json({ merge_base_commit: { sha: ancestor } })
      if (url.includes('/files?')) return Response.json([{ filename: 'file.ts', patch: '@@ -3,1 +3,2 @@\n context\n+new' }])
      if (url.includes('/comments?')) return Response.json(posted ? [{ id: 123, body: posted.body }] : [])
      return new Response('', { status: 404 })
    })
    vi.stubGlobal('fetch', fetchMock)
    const preview = await previewGitHubComment(forge, 'test-only', session, req)
    expect(posted).toBeUndefined()
    expect(preview).toMatchObject({ path: 'file.ts', line: 4, side: 'RIGHT', body: req.body })
    await expect(publishGitHubComment(forge, 'test-only', session, { ...req, body: 'Edited' }, preview.key)).rejects.toThrow('预览已变化')
    expect(posted).toBeUndefined()
    const first = await publishGitHubComment(forge, 'test-only', session, req, preview.key)
    expect(posted).toMatchObject({ commit_id: head, path: 'file.ts', line: 4, side: 'RIGHT' })
    expect(await publishGitHubComment(forge, 'test-only', session, req, preview.key)).toEqual(first)
    expect(fetchMock.mock.calls.filter(([, opts]) => opts?.method === 'POST')).toHaveLength(1)
  })

  it('rejects a truncated Diff and refuses publishing after the PR head changes', async () => {
    let current = head
    let patch = '@@ -3,1 +3,2 @@\n context'
    const fetchMock = vi.fn(async (url: string) => {
      if (url === repoURL + '/pulls/42') return Response.json({ ...remote, head: { sha: current }, state: 'open' })
      if (url.includes('/compare/')) return Response.json({ merge_base_commit: { sha: ancestor } })
      if (url.includes('/files?')) return Response.json([{ filename: 'file.ts', patch }])
      if (url.includes('/comments?')) return Response.json([])
      throw new Error('Unexpected endpoint: ' + url)
    })
    vi.stubGlobal('fetch', fetchMock)
    await expect(previewGitHubComment(forge, 'test-only', session, req)).rejects.toThrow('无法定位')
    patch += '\n+new'
    const preview = await previewGitHubComment(forge, 'test-only', session, req)
    current = 'e'.repeat(40)
    await expect(publishGitHubComment(forge, 'test-only', session, req, preview.key)).rejects.toThrow('版本已变化')
  })
})
