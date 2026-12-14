/** Queue matching actions after a successful Git operation. */
import { eventFromRunLabel, rulesForEvent, type EventRunRecord, type TriggerEvent } from '@shared/eventRules'
import { loadRules } from './eventRulesStore'

export type ToastFn = (kind: 'ok' | 'err' | 'info', text: string) => void

export interface FireCtx {
  projectId: string
  projectRoot?: string | null
  repo: string | null
  event: TriggerEvent
  commitSha?: string
  toast?: ToastFn
}

type GitSuccessCtx = Omit<FireCtx, 'event' | 'projectId'> & { projectId?: string | null }

export function notifyGitSuccess(event: TriggerEvent, ctx: GitSuccessCtx): void {
  if (ctx.projectId && ctx.repo) void fireEventRules({ ...ctx, projectId: ctx.projectId, event })
}

export function fireAfterRunSuccess(opts: GitSuccessCtx & { label: string }): void {
  const event = eventFromRunLabel(opts.label)
  if (event) notifyGitSuccess(event, opts)
}

export async function fireEventRules({ projectId, projectRoot, repo, event, commitSha, toast }: FireCtx): Promise<void> {
  if (!repo) return
  const rules = rulesForEvent(loadRules(projectId).rules, event)
  if (!rules.length) return
  try {
    await window.api.eventRunsEnqueue({ projectId, projectRoot, repo, event, commitSha, rules, eventId: crypto.randomUUID() })
  } catch (error) {
    toast?.('err', '无法将事件动作加入队列：' + (error instanceof Error ? error.message : String(error)))
  }
}

export async function retryEventRule(
  { projectId, projectRoot }: Pick<FireCtx, 'projectId' | 'projectRoot'>,
  record: EventRunRecord
): Promise<void> {
  if (record.status !== 'err') return
  const rule = rulesForEvent(loadRules(projectId).rules, record.event)
    .find((item) => item.id === record.ruleId && item.action === record.action)
  if (!rule) return
  await window.api.eventRunsEnqueue({ projectId, projectRoot, repo: record.repo, event: record.event,
    rules: [rule], eventId: record.id, retryOf: record.id })
}
