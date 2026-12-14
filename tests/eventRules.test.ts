import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mkdtemp, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { EventRuns } from '../src/main/eventRuns'
import type { EventRunRecord, EventRunRequest, RuleLastRun } from '../src/shared/eventRules'
import {
  shouldRun, normalizeState, makeRule, fromPreset, RULE_PRESETS,
  eventFromRunLabel, hasSameCombo, upsertRule, toggleRule, emptyState, rulesForEvent
} from '../src/shared/eventRules'

describe('eventRules shared', () => {
  it('maps run labels to trigger events', () => {
    expect(eventFromRunLabel('拉取')).toBe('pull')
    expect(eventFromRunLabel('变基拉取')).toBe('pull')
    expect(eventFromRunLabel('推送')).toBe('push')
    expect(eventFromRunLabel('抓取')).toBe('fetch')
    expect(eventFromRunLabel('提交')).toBe('commit')
    expect(eventFromRunLabel('储藏')).toBeNull()
  })
  it('shouldRun respects enabled + event', () => {
    expect(shouldRun({ enabled: true, event: 'pull' }, 'pull')).toBe(true)
    expect(shouldRun({ enabled: false, event: 'pull' }, 'pull')).toBe(false)
    expect(shouldRun({ enabled: true, event: 'push' }, 'pull')).toBe(false)
  })
  it('normalizeState drops bad rows', () => {
    const st = normalizeState({ rules: [{ id: 'a', event: 'pull', action: 'health', enabled: true }, { id: 'b', event: 'nope', action: 'health' }, null] })
    expect(st.rules).toHaveLength(1)
    expect(st.rules[0].id).toBe('a')
  })
  it('presets and combo dedupe', () => {
    expect(RULE_PRESETS.length).toBeGreaterThanOrEqual(4)
    let st = emptyState()
    const r = fromPreset(RULE_PRESETS[0])
    st = upsertRule(st, r)
    expect(hasSameCombo(st, r.event, r.action)).toBe(true)
    st = toggleRule(st, r.id, false)
    expect(rulesForEvent(st.rules, r.event)).toHaveLength(0)
  })
  it('makeRule fills defaults', () => {
    const r = makeRule({ event: 'fetch', action: 'wiki' })
    expect(r.enabled).toBe(true)
    expect(r.name).toContain('抓取')
  })
})

describe('eventRulesStore localStorage (mocked)', () => {
  const mem = new Map<string, string>()
  beforeEach(() => {
    mem.clear()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => { mem.set(k, v) },
      removeItem: (k: string) => { mem.delete(k) }
    })
  })
  afterEach(() => vi.unstubAllGlobals())
  it('persists per project', async () => {
    const { loadRules, saveRule, setRuleEnabled, deleteRule, clearAllRules } = await import('../src/renderer/src/lib/eventRulesStore')
    clearAllRules()
    const r = makeRule({ event: 'push', action: 'health', name: '推送后体检' })
    saveRule('proj-1', r)
    expect(loadRules('proj-1').rules).toHaveLength(1)
    expect(loadRules('proj-2').rules).toHaveLength(0)
    setRuleEnabled('proj-1', r.id, false)
    expect(loadRules('proj-1').rules[0].enabled).toBe(false)
    deleteRule('proj-1', r.id)
    expect(loadRules('proj-1').rules).toHaveLength(0)
  })

  it('queues only enabled matching rules through IPC', async () => {
    const { saveRule } = await import('../src/renderer/src/lib/eventRulesStore')
    const { fireEventRules } = await import('../src/renderer/src/lib/eventRulesRunner')
    const rule = makeRule({ event: 'commit', action: 'wiki' })
    saveRule('project', rule)
    saveRule('project', makeRule({ event: 'commit', action: 'health', enabled: false }))
    saveRule('project', makeRule({ event: 'pull', action: 'wiki' }))
    const eventRunsEnqueue = vi.fn()
    vi.stubGlobal('window', { api: { eventRunsEnqueue } })
    const ctx = { projectId: 'project', projectRoot: '/project', repo: '/project/repo', event: 'commit' as const }
    await fireEventRules(ctx)
    expect(eventRunsEnqueue).toHaveBeenCalledTimes(1)
    expect(eventRunsEnqueue).toHaveBeenCalledWith({ ...ctx, rules: [rule], eventId: expect.any(String) })
  })
})

describe('durable event actions', () => {
  let dir: string
  let file: string
  const rule = makeRule({ event: 'commit', action: 'wiki' })
  const req: EventRunRequest = { projectId: 'project', projectRoot: '/project', repo: '/project/repo',
    event: 'commit', rules: [rule], eventId: 'commit-1' }
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'gitloom-event-runs-'))
    file = join(dir, 'event-runs.json')
  })
  afterEach(async () => { await rm(dir, { recursive: true, force: true }) })

  it('retries a commit review for the original persisted SHA and saves the draft link', async () => {
    const reviewRule = makeRule({ event: 'commit', action: 'review' })
    const commitSha = 'a'.repeat(40)
    const request = { ...req, rules: [reviewRule], commitSha }
    const interrupted = new EventRuns(file, async () => ({ status: 'err' }), () => {})
    await interrupted.enqueue(request)
    await vi.waitFor(async () => expect((await interrupted.list(req.projectId))[0]).toMatchObject({ status: 'err', commitSha }))
    const [first] = await interrupted.list(req.projectId)
    const execute = vi.fn().mockResolvedValue({ status: 'ok', reviewSessionId: 'draft' })
    const restored = new EventRuns(file, execute, () => {})
    await restored.enqueue({ ...request, commitSha: 'b'.repeat(40), retryOf: first.id })
    await vi.waitFor(async () => expect((await restored.list(req.projectId))[0]).toMatchObject({
      status: 'ok', reviewSessionId: 'draft', commitSha
    }))
    expect(execute).toHaveBeenCalledTimes(1)
    expect(execute).toHaveBeenCalledWith(expect.objectContaining({ commitSha, retryOf: first.id }))
  })

  it('deduplicates an event and persists cancellation, failure and explicit retry', async () => {
    let release!: (result: Omit<RuleLastRun, 'at'>) => void
    const blocked = new Promise<Omit<RuleLastRun, 'at'>>((resolve) => { release = resolve })
    const execute = vi.fn().mockReturnValueOnce(blocked).mockResolvedValue({ status: 'ok' })
    const service = new EventRuns(file, execute, () => {})
    await Promise.all([service.enqueue(req), service.enqueue(req)])
    await vi.waitFor(() => expect(execute).toHaveBeenCalledTimes(1))
    await service.enqueue({ ...req, eventId: 'commit-2' })
    const [queued, active] = await service.list(req.projectId)
    await service.cancel(req.projectId, queued.id)
    release({ status: 'err', message: 'failed' })
    await vi.waitFor(async () => expect((await service.list(req.projectId)).map((item) => item.status)).toEqual(['cancelled', 'err']))
    await Promise.all([service.enqueue({ ...req, retryOf: active.id }), service.enqueue({ ...req, retryOf: active.id })])
    await vi.waitFor(async () => expect((await service.list(req.projectId))[0]).toMatchObject({ status: 'ok', retryOf: active.id }))
    expect(execute).toHaveBeenCalledTimes(2)
    expect(await service.list('other-project')).toEqual([])
  })

  it('restores pending records and leaves an interrupted action for manual retry', async () => {
    const job: EventRunRecord & { projectId: string; projectRoot: string } = {
      id: 'interrupted', projectId: 'project', projectRoot: '/project', ruleId: rule.id, ruleName: rule.name,
      event: rule.event, action: rule.action, repo: req.repo, at: 1, status: 'running'
    }
    await writeFile(file, JSON.stringify([job, { ...job, id: 'pending', at: 2, status: 'queued' }]))
    const execute = vi.fn().mockResolvedValue({ status: 'skip', message: 'Wiki automation disabled' })
    const service = new EventRuns(file, execute, () => {})
    await service.start()
    await vi.waitFor(async () => expect((await service.list(req.projectId)).map(({ status }) => status)).toEqual(['skip', 'err']))
    expect(execute).toHaveBeenCalledTimes(1)
    expect(execute).toHaveBeenCalledWith(expect.objectContaining({ id: 'pending', status: 'running' }))
  })
})
