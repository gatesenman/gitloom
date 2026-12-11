/** Fire matching event rules after a successful git op — never throws into the git path. */
import { SAFE_DEFAULT_CHECKS } from '@shared/health'
import type { HealthReport } from '@shared/health'
import type { WikiIngestResult } from '@shared/wiki'
import {
  type TriggerEvent, type EventRule, type RuleRunStatus,
  eventFromRunLabel, rulesForEvent, ACTION_LABELS
} from '@shared/eventRules'
import { loadRules, patchLastRun, type EventRunRecord } from './eventRulesStore'

export type ToastFn = (kind: 'ok' | 'err' | 'info', text: string) => void

export interface FireCtx {
  projectId: string
  projectRoot?: string | null
  repo: string | null
  event: TriggerEvent
  toast?: ToastFn
}

export function notifyGitSuccess(event: TriggerEvent, ctx: Omit<FireCtx, 'event' | 'projectId'> & { projectId?: string | null }): void {
  if (ctx.projectId && ctx.repo) void fireEventRules({ ...ctx, projectId: ctx.projectId, event })
}

function errMsg(e: unknown): string {
  if (e instanceof Error) return e.message
  if (typeof e === 'string') return e
  return String(e)
}

/** Map run() label → event and fire (no-op if label is not a trigger). */
export function fireAfterRunSuccess(opts: {
  label: string
  projectId: string | null | undefined
  projectRoot?: string | null
  repo: string | null
  toast?: ToastFn
}): void {
  const event = eventFromRunLabel(opts.label)
  if (event) notifyGitSuccess(event, opts)
}

let chain: Promise<void> = Promise.resolve()

/** Queue rule runs so overlapping pull/push don't stampede health. */
export function fireEventRules(ctx: FireCtx): Promise<void> {
  return enqueue(() => runMatching(ctx))
}

function enqueue(run: () => Promise<void>): Promise<void> {
  const job = async () => {
    try {
      await run()
    } catch {
      /* never surface to git UI */
    }
  }
  chain = chain.then(job, job)
  return chain
}

export function retryEventRule(ctx: Omit<FireCtx, 'event' | 'repo'>, record: EventRunRecord): Promise<void> {
  return enqueue(async () => {
    const rule = loadRules(ctx.projectId).rules.find((r) => r.id === record.ruleId)
    if (!rule?.enabled || rule.event !== record.event || rule.action !== record.action) return
    await runAndRecord(rule, { ...ctx, repo: record.repo }, record.id)
  })
}

async function runMatching(ctx: FireCtx): Promise<void> {
  const { projectId, repo, event } = ctx
  if (!repo) return
  const state = loadRules(projectId)
  const matched = rulesForEvent(state.rules, event)
  for (const rule of matched) {
    await runAndRecord(rule, { ...ctx, repo })
  }
}

async function runAndRecord(rule: EventRule, ctx: Omit<FireCtx, 'repo' | 'event'> & { repo: string }, retryOf?: string) {
  const { projectId, repo, toast } = ctx
  const result = await runOne(rule, ctx)
  const lastRun = { at: Date.now(), status: result.status, message: result.message }
  patchLastRun(projectId, rule.id, lastRun, { repo, rule, retryOf })
  try { window.dispatchEvent(new CustomEvent('gitloom:event-rules-changed', { detail: { projectId } })) } catch { /* */ }
  if (result.status === 'err') {
    toast?.('err', `事件规则「${rule.name || ACTION_LABELS[rule.action]}」失败：${result.message || '未知错误'}`)
  }
}

async function runOne(
  rule: EventRule,
  ctx: { projectId: string; projectRoot?: string | null; repo: string }
): Promise<{ status: RuleRunStatus; message?: string }> {
  try {
    if (rule.action === 'health') return await runHealth(ctx.repo, ctx.projectRoot)
    if (rule.action === 'wiki') return await runWiki(ctx.projectRoot, ctx.repo)
    if (rule.action === 'log') return runLog(rule, ctx.repo)
    return { status: 'skip', message: '未知动作' }
  } catch (e) {
    return { status: 'err', message: errMsg(e) }
  }
}

type Api = {
  healthRun?: (opts: unknown) => Promise<HealthReport>
  wikiIngest?: (root: string, repo: string, n: number, automatic: boolean) => Promise<WikiIngestResult>
}

function api(): Api {
  return (window as unknown as { api?: Api }).api ?? {}
}

async function runHealth(repo: string, projectRoot?: string | null): Promise<{ status: RuleRunStatus; message?: string }> {
  const a = api()
  if (!a.healthRun) return { status: 'skip', message: '当前版本无体检 API' }
  const report = await a.healthRun({
    repo,
    projectRoot: projectRoot || undefined,
    scope: 'working',
    checks: [...SAFE_DEFAULT_CHECKS]
  })
  const open = report.summary?.open ?? report.findings?.filter((f) => f.status === 'open').length ?? 0
  return { status: 'ok', message: open ? `体检完成，未关闭 ${open} 项` : '体检完成，暂无未关闭项' }
}

async function runWiki(projectRoot: string | null | undefined, repo: string): Promise<{ status: RuleRunStatus; message?: string }> {
  if (!projectRoot) return { status: 'skip', message: '无项目根目录' }
  const a = api()
  if (!a.wikiIngest) return { status: 'skip', message: '当前版本无 Wiki API' }
  const r = await a.wikiIngest(projectRoot, repo, 8, true)
  return { status: r.added ? 'ok' : 'skip', message: r.message }
}

function runLog(_rule: EventRule, repo: string): { status: RuleRunStatus; message?: string } {
  const base = repo.replace(/[\\/]+$/, '').split(/[\\/]/).pop() || repo
  return { status: 'ok', message: `已记录：${base}` }
}
