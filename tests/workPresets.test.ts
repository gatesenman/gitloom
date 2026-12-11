import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Project } from '../src/shared/types'
import {
  WORK_PRESETS, loadProjectPreset, presetStateKey, projectRepo, readLocal,
  rememberProjectRepo, resetProjectPreset, saveProjectPreset, writeLocal
} from '../src/renderer/src/lib/workPresets'

beforeEach(() => {
  const values = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
    key: (index: number) => [...values.keys()][index] ?? null,
    get length() { return values.size }
  })
})
afterEach(() => vi.unstubAllGlobals())

describe('project work presets', () => {
  it('keeps preset choice and review state isolated by project, repo and preset', () => {
    saveProjectPreset('project-a', { id: 'review', density: 'comfortable' })
    saveProjectPreset('project-b', { id: 'git' })
    const fields = ['summary.filter', 'summary.scope', 'summary.position']
    const keys = fields.map((field) => presetStateKey('project-a', 'review', '/same', field))
    for (const key of keys) writeLocal(key, 'saved')
    saveProjectPreset('project-a', { id: 'architecture' })
    expect(loadProjectPreset('project-a')?.id).toBe('architecture')
    expect(loadProjectPreset('project-b')?.id).toBe('git')
    for (const field of fields) {
      expect(readLocal(presetStateKey('project-a', 'review', '/different', field), null)).toBeNull()
      expect(readLocal(presetStateKey('project-b', 'review', '/same', field), null)).toBeNull()
      expect(readLocal(presetStateKey('project-a', 'architecture', '/same', field), null)).toBeNull()
    }
    saveProjectPreset('project-a', { id: 'review' })
    for (const key of keys) expect(readLocal(key, null)).toBe('saved')
  })

  it('resets the selected preset while retaining other presets and legacy settings', () => {
    const review = presetStateKey('project', 'review', '/repo', 'summary.scope')
    const git = presetStateKey('project', 'git', '/repo', 'summary.scope')
    writeLocal(review, 'refs')
    writeLocal(git, 'commit')
    writeLocal('gitloom.summary.scope', 'range')
    saveProjectPreset('project', { id: 'review', density: 'comfortable' })
    expect(resetProjectPreset('project', 'review')).toBe(true)
    expect(loadProjectPreset('project')).toEqual({ id: 'review' })
    expect(readLocal(review, WORK_PRESETS.review.scope)).toBe('working')
    expect(readLocal(git, null)).toBe('commit')
    expect(readLocal('gitloom.summary.scope', null)).toBe('range')
  })

  it('restores only repositories still available and visible in the current project', () => {
    const project: Project = {
      id: 'project', name: 'test', root: '/project', hidden: [],
      repos: [
        { path: '/project/a', rel: 'a', initialized: true, kind: 'normal' },
        { path: '/project/b', rel: 'b', initialized: true, kind: 'normal' }
      ]
    }
    expect(projectRepo(project, '/project/b')).toBe('/project/b')
    rememberProjectRepo(project.id, '/project/b')
    expect(projectRepo(project)).toBe('/project/b')
    expect(projectRepo({ ...project, hidden: ['/project/b'] })).toBe('/project/a')
    expect(projectRepo({ ...project, id: 'other' })).toBe('/project/a')
  })
})
