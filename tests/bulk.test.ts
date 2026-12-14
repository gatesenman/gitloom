import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { runBulk } from '../src/renderer/src/ops/bulk'
import { failedBulkRepos } from '../src/renderer/src/lib/bulkLogic'
import { saveRule } from '../src/renderer/src/lib/eventRulesStore'
import { retryEventRule } from '../src/renderer/src/lib/eventRulesRunner'
import { makeRule, type EventRunRecord, type EventRunRequest } from '../src/shared/eventRules'

const ctx = { projectId: 'p', projectRoot: '/p' }
const opts = () => ({ concurrency: 1, signal: { cancelled: false }, onUpdate: vi.fn(), events: ctx })
const st = { operation: null, branch: 'main', upstream: 'origin/main', ahead: 1, staged: [], unstaged: [], conflicted: [] }

beforeEach(() => {
  const storage = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v) })
})
afterEach(() => vi.unstubAllGlobals())

describe('bulk Git events', () => {
  it.each(['fetch', 'pull', 'push'] as const)('records only successful %s, then retries the failed repo', async (op) => {
    let fail = true
    const git = vi.fn(async (method, repo) => {
      if (method === 'status') return st
      if (repo === '/p/b' && fail) throw new Error('remote unavailable')
      return 'done'
    })
    const eventRunsEnqueue = vi.fn<(req: EventRunRequest) => Promise<void>>()
    vi.stubGlobal('window', { api: { git, eventRunsEnqueue } })
    saveRule(ctx.projectId, makeRule({ event: op, action: 'log' }))
    const repos = ['/p/a', '/p/b']
    const first = await runBulk(op, repos, {}, opts())
    expect(first['/p/a'].state).toBe('ok')
    expect(first['/p/b']).toMatchObject({ state: 'err', detail: 'remote unavailable' })
    fail = false
    const retry = await runBulk(op, failedBulkRepos(repos, first), {}, opts())
    expect(Object.keys(retry)).toEqual(['/p/b'])
    expect(eventRunsEnqueue.mock.calls.map(([r]) => [r.repo, r.event, r.rules[0].action])).toEqual([
      ['/p/a', op, 'log'], ['/p/b', op, 'log']
    ])
    expect(git.mock.calls.filter(([method]) => method === op).map(([, repo]) => repo)).toEqual(['/p/a', '/p/b', '/p/b'])
  })

  it('does not start queued work after cancellation or pull during a rebase', async () => {
    const git = vi.fn(async () => ({ ...st, operation: 'REBASING' }))
    vi.stubGlobal('window', { api: { git } })
    const runOpts = opts()
    runOpts.onUpdate.mockImplementation((_repo, result) => { if (result.state === 'skip') runOpts.signal.cancelled = true })
    const result = await runBulk('pull', ['/p/a', '/p/b'], {}, runOpts)
    expect(result['/p/a'].message).toContain('REBASING')
    expect(result['/p/b']).toMatchObject({ state: 'skip', message: '已取消' })
    expect(git).toHaveBeenCalledTimes(1)
  })

  it.each([
    [['upstream', 'origin'], 'origin'],
    [['upstream'], 'upstream'],
    [['upstream', 'mirror'], undefined]
  ] as const)('sets upstream safely with remote names %j', async (names, remote) => {
    const git = vi.fn(async (method: string, _repo: string, _params?: unknown) => {
      if (method === 'status') return { ...st, upstream: null }
      if (method === 'remotes') return names.map((name) => ({ name }))
      return 'done'
    })
    vi.stubGlobal('window', { api: { git } })
    const repo = '/p/a'
    const result = await runBulk('push', [repo], { setUpstream: true }, opts())
    if (remote) {
      expect(result[repo].state).toBe('ok')
      expect(git).toHaveBeenCalledWith('push', repo, { remote, branch: 'main', setUpstream: true })
    } else {
      expect(result[repo].state).toBe('err')
      expect(git.mock.calls.map(([method]) => method)).toEqual(['status', 'remotes'])
    }
  })

  it('retries only the failed automation action and links the new record to its error', async () => {
    const eventRunsEnqueue = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('window', { api: { eventRunsEnqueue } })
    const rule = makeRule({ event: 'commit', action: 'wiki' })
    saveRule(ctx.projectId, rule)
    saveRule(ctx.projectId, makeRule({ event: 'commit', action: 'log' }))
    const failed: EventRunRecord = { id: 'failed', ruleId: rule.id, ruleName: rule.name, repo: '/p/a',
      event: 'commit', action: 'wiki', at: 1, status: 'err' }
    await retryEventRule(ctx, failed)
    expect(eventRunsEnqueue).toHaveBeenCalledTimes(1)
    expect(eventRunsEnqueue).toHaveBeenCalledWith({ ...ctx, repo: '/p/a', event: 'commit',
      eventId: failed.id, retryOf: failed.id, rules: [rule] })
  })
})
