/** Per-project event-trigger rules (localStorage; mirrors commitHistory / wiki settings pattern). */
import {
  type EventRulesState, type EventRule, type RuleLastRun,
  emptyState, normalizeState, upsertRule, toggleRule, removeRule, recordRun
} from '@shared/eventRules'

export const STORAGE_KEY = 'gitloom.eventRules'

export interface EventRunRecord extends RuleLastRun {
  id: string
  ruleId: string
  ruleName: string
  repo: string
  event: EventRule['event']
  action: EventRule['action']
  retryOf?: string
}

const historyKey = (projectId: string) => `${STORAGE_KEY}.history.${projectId}`

export function loadEventRuns(projectId: string): EventRunRecord[] {
  try {
    const value = JSON.parse(localStorage.getItem(historyKey(projectId)) || '[]') as unknown
    return Array.isArray(value) ? value.filter((run): run is EventRunRecord => typeof run?.id === 'string' && typeof run.repo === 'string') : []
  } catch { return [] }
}

type All = Record<string, EventRulesState>

function readAll(): All {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    if (!v) return {}
    const parsed = JSON.parse(v) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const out: All = {}
    for (const [k, raw] of Object.entries(parsed as Record<string, unknown>)) {
      out[k] = normalizeState(raw)
    }
    return out
  } catch {
    return {}
  }
}

function writeAll(all: All): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(all)) } catch { /* quota / disabled */ }
}

export function loadRules(projectId: string): EventRulesState {
  if (!projectId) return emptyState()
  return readAll()[projectId] ?? emptyState()
}

export function saveRules(projectId: string, state: EventRulesState): EventRulesState {
  if (!projectId) return state
  const all = readAll()
  all[projectId] = normalizeState(state)
  writeAll(all)
  return all[projectId]
}

export function saveRule(projectId: string, rule: EventRule): EventRulesState {
  return saveRules(projectId, upsertRule(loadRules(projectId), rule))
}

export function setRuleEnabled(projectId: string, id: string, enabled?: boolean): EventRulesState {
  return saveRules(projectId, toggleRule(loadRules(projectId), id, enabled))
}

export function deleteRule(projectId: string, id: string): EventRulesState {
  return saveRules(projectId, removeRule(loadRules(projectId), id))
}

export function patchLastRun(projectId: string, id: string, lastRun: RuleLastRun, context?: {
  repo: string; rule: EventRule; retryOf?: string
}): EventRulesState {
  if (context) {
    const { repo, rule, retryOf } = context
    const runs = loadEventRuns(projectId)
    const run: EventRunRecord = {
      ...lastRun, id: `${lastRun.at}:${(Number(runs[0]?.id.split(':')[1]) || 0) + 1}`,
      ruleId: id, ruleName: rule.name, repo, event: rule.event, action: rule.action, retryOf
    }
    try { localStorage.setItem(historyKey(projectId), JSON.stringify([run, ...runs].slice(0, 100))) } catch { /* quota / disabled */ }
  }
  return saveRules(projectId, recordRun(loadRules(projectId), id, lastRun))
}

/** Test helper: wipe all stored rules. */
export function clearAllRules(): void {
  try { localStorage.removeItem(STORAGE_KEY) } catch { /* */ }
}
