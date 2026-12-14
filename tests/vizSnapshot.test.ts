import { spawnSync } from 'child_process'
import { readFileSync, rmSync, writeFileSync } from 'fs'
import { join } from 'path'
import { afterEach, describe, expect, it } from 'vitest'
import { localDeps } from '../src/main/viz/local'
import { VizService } from '../src/main/viz/service'
import { parsePatch } from '../src/renderer/src/lib/patchLines'
import { fileReviewKey, isViewed, resolveReviewNote, saveReviewNote, setViewed } from '../src/renderer/src/lib/fileReview'
import { sideOf } from '../src/renderer/src/lib/vizGraph'
import { traceImpact } from '../src/shared/impact'
import type { DiffGraph, GNode } from '../src/shared/viz'
import { commitAll, sh, tmpRepo, write } from './helpers'

const dirs: string[] = []
const repoFixture = () => {
  const repo = tmpRepo('gitloom-review-fixture-')
  dirs.push(repo)
  sh(repo, 'config', 'core.autocrlf', 'false')
  return repo
}
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

const newService = () => new VizService(localDeps('node_modules/tree-sitter-wasms/out', 'node_modules/web-tree-sitter/tree-sitter.wasm'))

describe('review snapshots', () => {
  it('freezes staged and working evidence without changing the real index or object database', async () => {
    const viz = newService()
    const repo = repoFixture()
    const indexPath = join(repo, '.git', 'index')
    const newFile = '[草稿]{1}.md'
    const previous = Array.from({ length: 16 }, (_, i) => `A long unchanged line ${i}\n`).join('')
    write(repo, 'helper.ts', 'export const n = "original"\n')
    write(repo, 'caller.ts', 'import { n } from "./helper"\nexport const m = n\n')
    write(repo, 'start.txt', previous)
    write(repo, '.gitignore', 'ignored.txt\n')
    commitAll(repo, 'initial')
    sh(repo, 'mv', 'start.txt', 'end.txt')
    write(repo, 'end.txt', previous + 'one extra line\n')
    write(repo, 'helper.ts', 'export const n = "staged"\n')
    sh(repo, 'add', 'helper.ts')
    write(repo, 'helper.ts', 'export const n = "working"\n')
    write(repo, newFile, 'untracked at analysis time\n')
    write(repo, 'ignored.txt', 'ignored\n')
    writeFileSync(join(repo, 'binary.dat'), Buffer.from([0, 255, 2, 0]))
    const index = readFileSync(indexPath)

    const staged = await viz.analyze({ repo, scope: { kind: 'staged' } })
    const working = await viz.analyze({ repo, scope: { kind: 'working' } })
    expect(readFileSync(indexPath)).toEqual(index)
    expect(spawnSync('git', ['cat-file', '-t', working.afterRef], { cwd: repo }).status).not.toBe(0)
    expect(staged.files.map((f) => f.path)).toEqual(['end.txt', 'helper.ts'])
    expect(working.files.map((f) => f.path)).toEqual([newFile, 'binary.dat', 'end.txt', 'helper.ts'])
    expect(working.files.find((f) => f.path === 'end.txt')).toMatchObject({ oldPath: 'start.txt', status: 'R', add: 1, del: 0 })
    expect(working.files.find((f) => f.path === newFile)).toMatchObject({ status: 'A', add: 1, del: 0 })
    expect(working.impact.edges).toContainEqual(expect.objectContaining({
      source: 'p:helper.ts', target: 'p:caller.ts', site: { file: 'caller.ts', line: 1, side: 'after' }
    }))
    expect(viz.resume(working.id, repo)).toBe(working)
    expect(() => viz.resume(working.id, 'another-repo')).toThrow('其他仓库')

    write(repo, 'helper.ts', 'export const n = "later"\n')
    sh(repo, 'add', 'helper.ts')
    rmSync(join(repo, newFile))
    expect(await viz.contents(staged.id, 'helper.ts', 'helper.ts')).toEqual({
      original: 'export const n = "original"\n', modified: 'export const n = "staged"\n'
    })
    expect(await viz.patch(working.id, newFile)).toContain('+untracked at analysis time')
    expect(await viz.patch(working.id, 'binary.dat')).toContain('Binary files')
    await expect(viz.contents(working.id, undefined, 'binary.dat')).rejects.toThrow('二进制')
    expect((await viz.snippet(working.id, { after: { file: 'helper.ts', line: 1 } })).lines[0]).toMatchObject({
      a: 1, text: 'export const n = "working"'
    })
    expect((await viz.analyze({ repo, scope: { kind: 'working' } })).key).not.toBe(working.key)
  }, 20_000)

  it('handles an unborn repository and an unmerged index without changing Git state', async () => {
    const viz = newService()
    const repo = repoFixture()
    write(repo, 'doc.md', 'initial text\n')
    const empty = await viz.analyze({ repo, scope: { kind: 'working' } })
    expect(await viz.patch(empty.id, 'doc.md')).toContain('+initial text')
    commitAll(repo, 'initial')
    sh(repo, 'checkout', '-b', 'other')
    write(repo, 'doc.md', 'other branch\n')
    commitAll(repo, 'other change')
    sh(repo, 'checkout', 'main')
    write(repo, 'doc.md', 'main branch\n')
    commitAll(repo, 'main change')
    const merge = spawnSync('git', ['merge', 'other'], { cwd: repo })
    expect(merge.status).toBe(1)
    const before = sh(repo, 'ls-files', '--unmerged')
    expect(before).not.toBe('')
    await expect(viz.analyze({ repo, scope: { kind: 'staged' } })).rejects.toThrow('未解决的冲突')
    const work = await viz.analyze({ repo, scope: { kind: 'working' } })
    expect(await viz.patch(work.id, 'doc.md')).toContain('+<<<<<<< HEAD')
    expect(sh(repo, 'ls-files', '--unmerged')).toBe(before)
  }, 20_000)

  it('keeps viewed marks for identical file changes and retains notes from older versions', async () => {
    const viz = newService()
    const repo = repoFixture()
    const scope = { kind: 'working' } as const
    const analyze = () => viz.analyze({ repo, scope })
    write(repo, 'first.txt', 'original\n')
    write(repo, 'second.txt', 'original\n')
    commitAll(repo, 'original')
    write(repo, 'first.txt', 'reviewed\n')
    write(repo, 'second.txt', 'reviewed\n')
    const baseline = await analyze()
    const [first, second] = baseline.files
    expect(first.revision).toMatch(/^[0-9a-f]{64}$/)
    const initial = { viewed: {}, notes: [] }
    const review = setViewed(setViewed(initial, first.revision!, true), second.revision!, true)
    const noted = saveReviewNote(review, {
      revision: second.revision!, path: second.path, beforeRef: baseline.beforeRef, afterRef: baseline.afterRef,
      line: 1, side: 'after', text: 'Confirm error handling.'
    })

    write(repo, 'second.txt', 'changed again\n')
    const delta = await viz.analyze({ repo, scope, since: baseline.id })
    const refreshed = await analyze()
    expect(delta.files.map((f) => f.path)).toEqual(['second.txt'])
    expect(isViewed(noted, delta.files[0])).toBe(false)
    expect(refreshed.files.map((f) => isViewed(noted, f))).toEqual([true, false])
    expect(noted.notes[0]).toMatchObject({ afterRef: baseline.afterRef, line: 1 })
    expect(resolveReviewNote(noted, second.revision!).notes).toEqual([])
    expect(fileReviewKey(repo, scope)).not.toBe(fileReviewKey(repo, { kind: 'staged' }))
    expect(fileReviewKey(repo, scope)).not.toBe(fileReviewKey('another-repo', scope))
  }, 20_000)

  it('distinguishes mode changes and makes the end of a long review patch available', async () => {
    const viz = newService()
    const repo = repoFixture()
    const scope = { kind: 'staged' } as const
    write(repo, 'script.txt', 'original\n')
    commitAll(repo, 'original')
    write(repo, 'script.txt', 'x'.repeat(400).concat('\n').repeat(660) + 'last changed line\n')
    sh(repo, 'add', 'script.txt')
    const beforeMode = await viz.analyze({ repo, scope })
    expect(await viz.patch(beforeMode.id, 'script.txt')).not.toContain('+last changed line')
    const diff = await viz.patch(beforeMode.id, 'script.txt', undefined, true)
    expect(parsePatch(diff).at(-1)).toMatchObject({ a: 661, text: 'last changed line' })
    sh(repo, 'update-index', '--chmod=+x', 'script.txt')
    const afterMode = await viz.analyze({ repo, scope })
    expect(afterMode.files[0].revision).not.toBe(beforeMode.files[0].revision)
  }, 20_000)

  it('shows only edits since the last working snapshot and retains both versions through cache eviction', async () => {
    const viz = newService()
    const repo = repoFixture()
    const scope = { kind: 'working' } as const
    write(repo, 'first.ts', 'export const first = "head"\n')
    write(repo, 'second.ts', 'export const second = "head"\n')
    commitAll(repo, 'initial')
    write(repo, 'first.ts', 'export const first = "already reviewed"\n')
    write(repo, 'second.ts', 'export const second = "reviewed baseline"\n')
    const baseline = await viz.analyze({ repo, scope })

    write(repo, 'second.ts', 'export const second = "new edit"\n')
    const delta = await viz.analyze({ repo, scope, since: baseline.id })
    expect(delta.beforeRef).toBe(baseline.afterRef)
    expect(delta.since).toEqual({ capturedAt: baseline.capturedAt, headRef: baseline.beforeRef })
    expect(delta.files.map((f) => f.path)).toEqual(['second.ts'])
    await expect(viz.analyze({ repo, scope: { kind: 'staged' }, since: delta.id })).rejects.toThrow('同一范围')
    await expect(viz.analyze({ repo: 'another-repo', scope, since: delta.id })).rejects.toThrow('同一仓库')

    const noChange = await viz.analyze({ repo, scope, since: delta.id })
    expect(noChange.files).toEqual([])
    expect(noChange.warnings).toContain('自上次快照起没有新改动')
    write(repo, 'second.ts', 'export const second = "later on disk"\n')
    for (let i = 0; i < 8; i++) await viz.analyze({ repo, scope: { kind: 'commit', sha: 'HEAD' } })
    expect(() => viz.resume(baseline.id, repo)).toThrow('已过期')
    await expect(viz.analyze({ repo, scope, since: baseline.id })).rejects.toThrow('已过期')
    expect(await viz.contents(delta.id, 'second.ts', 'second.ts')).toEqual({
      original: 'export const second = "reviewed baseline"\n', modified: 'export const second = "new edit"\n'
    })
    const patch = await viz.patch(delta.id, 'second.ts')
    expect(patch).toContain('-export const second = "reviewed baseline"')
    expect(patch).toContain('+export const second = "new edit"')
    const next = await viz.analyze({ repo, scope, since: noChange.id })
    expect(next.beforeRef).toBe(delta.afterRef)
    expect(await viz.patch(next.id, 'second.ts')).toContain('+export const second = "later on disk"')
  }, 25_000)

  it('compares staged snapshots even when the working file has moved on', async () => {
    const viz = newService()
    const repo = repoFixture()
    const scope = { kind: 'staged' } as const
    write(repo, 'doc.md', 'initial\n')
    commitAll(repo, 'initial')
    write(repo, 'doc.md', 'staged baseline\n')
    sh(repo, 'add', 'doc.md')
    const baseline = await viz.analyze({ repo, scope })

    write(repo, 'doc.md', 'next staged edit\n')
    sh(repo, 'add', 'doc.md')
    write(repo, 'doc.md', 'unstaged edit\n')
    const index = readFileSync(join(repo, '.git', 'index'))
    const delta = await viz.analyze({ repo, scope, since: baseline.id })
    expect(readFileSync(join(repo, '.git', 'index'))).toEqual(index)
    expect(await viz.contents(delta.id, 'doc.md', 'doc.md')).toEqual({ original: 'staged baseline\n', modified: 'next staged edit\n' })
  }, 20_000)
})

it('traces callers on each side without constructing a path from mixed revisions', () => {
  const node = (id: string, status: GNode['status'] = 'unchanged'): GNode => ({ id, label: id, status, kind: 'file' })
  const target = node('target', 'modified')
  const graph: DiffGraph = {
    nodes: [target, node('beforeOnly'), node('afterOnly'), node('unreachable')],
    edges: [
      { id: '1', source: 'target', target: 'beforeOnly', kind: 'depends', status: 'removed' },
      { id: '2', source: 'beforeOnly', target: 'unreachable', kind: 'depends', status: 'added' },
      { id: '3', source: 'target', target: 'afterOnly', kind: 'depends', status: 'added' }
    ]
  }
  const result = traceImpact(graph, [target], 2)
  expect(result.edges.map((e) => e.id)).toEqual(['1', '3'])
  expect(sideOf(result, 'before').nodes.map((n) => n.id)).toEqual(['target', 'beforeOnly'])
  expect(sideOf(result, 'after').nodes.map((n) => n.id)).toEqual(['target', 'afterOnly'])
  expect(traceImpact(result, [target], 0).nodes.map((n) => n.id)).toEqual(['target'])
})

it('numbers lines that resemble diff headers on the correct side', () => {
  const rows = parsePatch(['--- a/file', '+++ b/file', '@@ -3 +3 @@', '--- old text', '+++ new text', '\\ No newline at end of file'].join('\n'))
  expect(rows).toEqual([
    { t: '@', text: '@@ -3 +3 @@' },
    { t: '-', b: 3, text: '-- old text' },
    { t: '+', a: 3, text: '++ new text' },
    { t: '@', text: '文件末尾没有换行符' }
  ])
})
