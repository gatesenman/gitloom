import { afterEach, describe, expect, it, vi } from 'vitest'
import { compareGitHubReview, detectForge } from '../src/main/forge'
import type { ReviewSessionSummary } from '../src/shared/review'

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
