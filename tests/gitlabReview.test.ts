import { afterEach, expect, it, vi } from 'vitest'
import { detectForge, listPRs } from '../src/main/forge'
import { compareGitLabReview, previewGitLabComment, publishGitLabComment } from '../src/main/gitlabReview'
import type { ReviewFinding, ReviewSession } from '../src/shared/review'

const before = 'a'.repeat(40)
const head = 'b'.repeat(40)
const start = 'c'.repeat(40)
const settings = { gitlabBaseUrl: 'https://git.example.com/team-git', gitlabToken: 'test-only' }
const forge = detectForge([{ name: 'origin', fetchUrl: 'git@git.example.com:team-git/group/sub/repo.git' }], settings.gitlabBaseUrl)!
const mrPath = 'https://git.example.com/team-git/api/v4/projects/group%2Fsub%2Frepo/merge_requests/42'
const finding: ReviewFinding = {
  id: 'finding', source: { profileId: 'p', profileName: 'P', model: 'm', vendor: 'v' },
  originalSeverity: 'low', severity: 'low', rule: 'test', title: 'Example', description: '', suggestion: '',
  evidence: { file: 'file.ts', side: 'after', startLine: 2, endLine: 3, status: 'verified', version: { object: head } }
}
const session: ReviewSession = {
  id: 'session', scope: { kind: 'range', from: before, to: head }, beforeRef: before, afterRef: head,
  snapshotKey: 'snapshot', createdAt: 1, totalFiles: 1, files: [{ path: 'file.ts', oldPath: 'old.ts' }],
  includedFiles: ['file.ts'], rulesIncluded: false, runs: [],
  findings: [{ id: 'group', primary: finding, findings: [finding], category: 'single' }]
}
const req = { sessionId: session.id, number: 42, findingId: finding.id, body: 'Confirmed by reviewer' }

function mockGitLab() {
  const mr = { title: 'Change', state: 'opened', sha: head, diff_refs: { start_sha: start, base_sha: before, head_sha: head },
    head_pipeline: { id: 10, sha: 'd'.repeat(40), ref: 'refs/merge-requests/42/merge', status: 'success' } }
  const diff = { old_path: 'old.ts', new_path: 'file.ts', diff: '@@ -1,2 +1,3 @@\n context\n+added\n unchanged', too_large: false }
  const writes: Record<string, unknown>[] = []
  const fetch = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === mrPath) return Response.json(mr)
    if (url === mrPath + '/diffs?per_page=100&page=1') return Response.json([diff])
    if (url === mrPath + '/pipelines?per_page=100&page=1') {
      return Response.json([{ id: 9, status: 'success', sha: before }, { id: 7, status: 'running', sha: head }])
    }
    if (url === mrPath + '/discussions?per_page=100&page=1') {
      return Response.json(writes.length ? [{ notes: [{ id: 51, body: writes[0].body }] }] : [])
    }
    if (url === mrPath + '/discussions' && options?.method === 'POST') {
      const post = JSON.parse(String(options.body))
      writes.push(post)
      return Response.json({ notes: [{ id: 51, body: post.body }] })
    }
    throw new Error('Unexpected endpoint ' + url)
  })
  vi.stubGlobal('fetch', fetch)
  return { mr, diff, writes, fetch }
}

afterEach(() => vi.unstubAllGlobals())

it('compares the GitLab diff refs and selects a pipeline for the reviewed head', async () => {
  const { mr } = mockGitLab()
  expect(await compareGitLabReview(forge, settings, 42, session)).toMatchObject({
    kind: 'gitlab', version: 'match', open: true, headSha: head, baseSha: start, mergeBaseSha: before,
    pipeline: { id: 7, status: 'running' },
    mergeResultPipeline: { id: 10, sha: 'd'.repeat(40), status: 'success' }
  })
  mr.diff_refs.head_sha = before
  expect((await compareGitLabReview(forge, settings, 42, session)).version).toBe('unverified')
  expect((await compareGitLabReview(forge, settings, 42)).mergeBaseSha).toBeUndefined()
  mr.sha = before
  expect((await compareGitLabReview(forge, settings, 42, session)).version).toBe('stale')
})

it('previews a renamed file and delivers the exact range once, even after retry', async () => {
  const { writes } = mockGitLab()
  const draft = await previewGitLabComment(forge, settings, session, req)
  expect(draft).toMatchObject({ path: 'file.ts', startLine: 2, line: 3, side: 'RIGHT' })
  expect(writes).toHaveLength(0)
  await expect(publishGitLabComment(forge, settings, session, { ...req, body: 'Edited' }, draft.key)).rejects.toThrow('预览已变化')
  const sent = await publishGitLabComment(forge, settings, session, req, draft.key)
  expect(sent.url).toMatch(/#note_51$/)
  expect(await publishGitLabComment(forge, settings, session, req, draft.key)).toEqual(sent)
  expect(writes).toHaveLength(1)
  expect(writes[0]).toMatchObject({ position: {
    base_sha: before, start_sha: start, head_sha: head, old_path: 'old.ts', new_path: 'file.ts', old_line: 2, new_line: 3,
    line_range: { start: { type: 'new', new_line: 2, line_code: expect.stringMatching(/_0_2$/) }, end: { old_line: 2, new_line: 3 } }
  } })
})

it('rejects collapsed diffs, updated target snapshots and closed MRs', async () => {
  const { mr, diff, writes } = mockGitLab()
  diff.too_large = true
  await expect(previewGitLabComment(forge, settings, session, req)).rejects.toThrow('无法定位')
  diff.too_large = false
  const draft = await previewGitLabComment(forge, settings, session, req)
  mr.diff_refs.start_sha = 'd'.repeat(40)
  await expect(publishGitLabComment(forge, settings, session, req, draft.key)).rejects.toThrow('预览已变化')
  mr.diff_refs.base_sha = 'e'.repeat(40)
  expect((await compareGitLabReview(forge, settings, 42, session)).version).toBe('stale')
  mr.state = 'merged'
  await expect(publishGitLabComment(forge, settings, session, req, draft.key)).rejects.toThrow('MR 已关闭')
  expect(writes).toHaveLength(0)
})

it('refuses to send a GitLab token to another host', async () => {
  const { fetch } = mockGitLab()
  await expect(compareGitLabReview(forge, { ...settings, gitlabBaseUrl: 'https://other.example.com' }, 42, session)).rejects.toThrow('匹配')
  expect(fetch).not.toHaveBeenCalled()
})

it('uses the same self-hosted project path in the MR list and review lookup', async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json([{ id: 1, iid: 42, title: 'Change' }]))
  vi.stubGlobal('fetch', fetch)
  expect(await listPRs(forge, { ...settings, githubToken: '' })).toMatchObject([{ number: 42, title: 'Change' }])
  const path = mrPath.slice(0, mrPath.lastIndexOf('/'))
  expect(fetch).toHaveBeenCalledWith(path + '?state=opened&per_page=30', expect.objectContaining({ redirect: 'error' }))
})
