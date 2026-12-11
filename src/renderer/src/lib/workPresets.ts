import type { AppSettings, Project } from '@shared/types'
import type { VizScope, VizViewId } from '@shared/viz'
import type { View } from './nav'

type Density = NonNullable<AppSettings['density']>
interface Preset {
  label: string
  description: string
  view: View
  scope: VizScope['kind']
  graph: VizViewId
  density: Density
  onlyUnread: boolean
}

export const WORK_PRESETS = {
  review: { label: '快速审阅', description: '从改动摘要和工作区 Diff 开始，默认筛选未读文件。', view: 'summary', scope: 'working', graph: 'tour', density: 'compact', onlyUnread: true },
  architecture: { label: '架构走查', description: '从模块依赖图开始查看改动。', view: 'viz', scope: 'working', graph: 'modules', density: 'comfortable', onlyUnread: false },
  git: { label: 'Git 操作', description: '打开日常 Git，优先查看已暂存的改动。', view: 'changes', scope: 'staged', graph: 'impact', density: 'compact', onlyUnread: false }
} as const satisfies Record<string, Preset>

export type WorkPresetId = keyof typeof WORK_PRESETS
export interface ProjectPreset { id: WorkPresetId; density?: Density }

function prefix(projectId: string): string {
  return `gitloom.workPreset.${encodeURIComponent(projectId)}.`
}

export function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : JSON.parse(raw) as T
  } catch { return fallback }
}

export function writeLocal(key: string, value: unknown): boolean {
  try { localStorage.setItem(key, JSON.stringify(value)); return true }
  catch { return false }
}

export function loadProjectPreset(projectId: string): ProjectPreset | null {
  const v = readLocal<Partial<ProjectPreset> | null>(prefix(projectId) + 'choice', null)
  if (!v?.id || !Object.hasOwn(WORK_PRESETS, v.id)) return null
  return { id: v.id, density: v.density === 'compact' || v.density === 'comfortable' ? v.density : undefined }
}

export function saveProjectPreset(projectId: string, preset: ProjectPreset | null): boolean {
  return writeLocal(prefix(projectId) + 'choice', preset)
}

export function presetStateKey(projectId: string, id: WorkPresetId | 'default', repo: string, field: string): string {
  return `${prefix(projectId)}state.${id}.${encodeURIComponent(repo)}.${field}`
}

export function resetProjectPreset(projectId: string, id: WorkPresetId): boolean {
  try {
    const statePrefix = `${prefix(projectId)}state.${id}.`
    const stores = typeof sessionStorage === 'undefined' ? [localStorage] : [localStorage, sessionStorage]
    for (const store of stores) {
      for (let i = store.length - 1; i >= 0; i--) {
        const key = store.key(i)
        if (key?.startsWith(statePrefix)) store.removeItem(key)
      }
    }
    return saveProjectPreset(projectId, { id })
  } catch { return false }
}

export function rememberProjectRepo(projectId: string, repo: string | null): void {
  writeLocal(prefix(projectId) + 'repo', repo)
}

export function projectRepo(project: Project | undefined, legacy?: string | null): string | null {
  if (!project) return null
  const repos = project.repos.filter((r) => r.initialized && !project.hidden.includes(r.path))
  const saved = readLocal<string | null>(prefix(project.id) + 'repo', null) ?? legacy
  return repos.find((r) => r.path === saved)?.path ?? repos.find((r) => r.kind !== 'bare')?.path ?? repos[0]?.path ?? null
}
