// 变更可视化 orchestration: resolve the scope to two trees, list + read source blobs without checkout
// (`git ls-tree` / `git cat-file --batch`), parse in the worker (cached by blob sha), build both models, diff them.
import { delimiter, join, posix } from 'path'
import { promises as fsp, rmSync } from 'fs'
import { tmpdir } from 'os'
import { createHash, randomUUID } from 'crypto'
import type { ChangedFile, VizRequest, VizResult, VizScope } from '../../shared/viz'
import { scopeLabel } from '../../shared/viz'
import type { FileFacts } from './facts'
import { langOf } from './langs'
import { SideModel, type RepoHints } from './model'
import { buildViews } from './diff'
import { buildCodeMap, buildTour } from './codemap'
import { buildVizPrompt, convertAI, validateAI } from './ai'
import type { VizAIResult, Tour } from '../../shared/viz'
import { tourCandidates, buildTourPrompt, validateTour, convertTour } from './tourAi'

export type VizChat = (messages: { role: 'system' | 'user' | 'assistant'; content: string }[], signal?: AbortSignal, onDelta?: (d: string) => void) => Promise<string>

const MAX_FILES = 4000
const scratchDirs = new Set<string>()
process.once('exit', () => {
  for (const dir of scratchDirs) {
    try { rmSync(dir, { recursive: true, force: true }) } catch { /* pending filesystem handles */ }
  }
})

async function removeScratch(dir: string): Promise<void> {
  await fsp.rm(dir, { recursive: true, force: true }).then(() => scratchDirs.delete(dir), () => undefined)
}

export interface ParseItem { path: string; lang: string; src: string; key: string }
export interface VizDeps {
  git: (cwd: string, args: string[], opts?: { input?: string; allowFail?: boolean; env?: NodeJS.ProcessEnv }) => Promise<{ stdout: string; ok: boolean }>
  gitBuf: (cwd: string, args: string[], input: string, env?: NodeJS.ProcessEnv) => Promise<Buffer>
  parseMany: (items: ParseItem[], onProgress?: (done: number) => void) => Promise<FileFacts[]>
}
export interface VizProgress { phase: 'git' | 'parse' | 'model' | 'done'; done: number; total: number; text: string }

interface Entry { path: string; sha: string }
interface Snapshot { dir: string; tree: string; env: NodeJS.ProcessEnv; capturedAt: number; users: number }
interface SnapshotPair { current: Snapshot; previous?: Snapshot; env: NodeJS.ProcessEnv }
interface ResolvedRange { before: string; after: string; beforeLabel: string; afterLabel: string }
interface Stored { result: VizResult; before: SideModel; after: SideModel; snapshots?: SnapshotPair }

function release(snapshot?: Snapshot): Promise<void> | undefined {
  if (snapshot && --snapshot.users === 0) return removeScratch(snapshot.dir)
}

async function readSnapshot<T>(pair: SnapshotPair | undefined, read: (env?: NodeJS.ProcessEnv) => Promise<T>): Promise<T> {
  if (!pair) return read()
  pair.current.users++
  if (pair.previous) pair.previous.users++
  try { return await read(pair.env) }
  finally { await Promise.all([release(pair.current), release(pair.previous)]) }
}

export class VizService {
  private facts = new Map<string, FileFacts>()
  private stored = new Map<string, Stored>()
  private aiCache = new Map<string, VizAIResult>()
  private aiInflight = new Map<string, Promise<VizAIResult>>()
  private tourCache = new Map<string, Tour>()
  private tourInflight = new Map<string, Promise<Tour & { cached?: boolean; attempts?: number }>>()
  constructor(private deps: VizDeps, private maxFacts = 40000) {}

  get(id: string): Stored | undefined {
    const hit = this.stored.get(id)
    if (hit) {
      this.stored.delete(id)
      this.stored.set(id, hit)
    }
    return hit
  }

  private requireResult(id: string): Stored {
    const hit = this.get(id)
    if (!hit) throw new Error('审阅快照已过期，请重新分析')
    return hit
  }

  resume(id: string, repo: string): VizResult {
    const { result } = this.requireResult(id)
    if (result.repo !== repo) throw new Error('该审阅快照属于其他仓库，请重新分析')
    return result
  }

  private async git(repo: string, args: string[], allowFail = false, env?: NodeJS.ProcessEnv): Promise<string> {
    const r = await this.deps.git(repo, args, { allowFail, env })
    return r.ok ? r.stdout : ''
  }
  private async verify(repo: string, ref: string): Promise<string | null> {
    const out = (await this.git(repo, ['rev-parse', '--verify', '--quiet', '--end-of-options', `${ref}^{commit}`], true)).trim()
    return out || null
  }

  private async emptyTree(repo: string): Promise<string> {
    const { stdout } = await this.deps.git(repo, ['hash-object', '-t', 'tree', '--stdin'], { input: '' })
    return stdout.trim()
  }

  private async capture(repo: string, kind: 'working' | 'staged'): Promise<Snapshot> {
    const pathOf = async (name: string) => (await this.git(repo, ['rev-parse', '--path-format=absolute', '--git-path', name])).replace(/\r?\n$/, '')
    const [index, objects] = await Promise.all([pathOf('index'), pathOf('objects')])
    const dir = await fsp.mkdtemp(join(tmpdir(), 'gitloom-review-'))
    scratchDirs.add(dir)
    try {
      const env: NodeJS.ProcessEnv = {
        GIT_INDEX_FILE: join(dir, 'index'),
        GIT_OBJECT_DIRECTORY: join(dir, 'objects'),
        GIT_ALTERNATE_OBJECT_DIRECTORIES: [JSON.stringify(objects), process.env.GIT_ALTERNATE_OBJECT_DIRECTORIES].filter(Boolean).join(delimiter)
      }
      await fsp.mkdir(env.GIT_OBJECT_DIRECTORY!)
      try { await fsp.copyFile(index, env.GIT_INDEX_FILE!) }
      catch (e) { if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e }
      const config = ['-c', 'core.splitIndex=false', '-c', 'core.fsmonitor=false', '-c', `core.hooksPath=${join(dir, 'hooks')}`]
      if (kind === 'working') await this.git(repo, [...config, 'add', '-A', '--', ':/'], false, env)
      else if (await this.git(repo, ['ls-files', '--unmerged', '-z'], false, env)) {
        throw new Error('暂存区还有未解决的冲突。请先解决冲突，或切到工作区查看当前内容。')
      }
      const tree = (await this.git(repo, [...config, 'write-tree'], false, env)).trim()
      env.GIT_ATTR_SOURCE = tree
      return { dir, tree, env, capturedAt: Date.now(), users: 1 }
    } catch (e) {
      await removeScratch(dir)
      throw e
    }
  }

  private async resolve(repo: string, scope: VizScope): Promise<ResolvedRange> {
    const short = (s: string) => s.slice(0, 7)
    if (scope.kind === 'working' || scope.kind === 'staged') {
      const head = await this.verify(repo, 'HEAD')
      const name = scope.kind === 'working' ? '工作区' : '暂存区'
      return { before: head ?? await this.emptyTree(repo), after: '', beforeLabel: head ? `HEAD · ${short(head)}` : '空仓库', afterLabel: `${name}快照` }
    }
    if (scope.kind === 'commit') {
      const sha = await this.verify(repo, scope.sha)
      if (!sha) throw new Error(`找不到提交 ${scope.sha}`)
      const parent = await this.verify(repo, `${sha}^`)
      return { before: parent ?? await this.emptyTree(repo), after: sha, beforeLabel: parent ? `父提交 ${short(parent)}` : '（无父提交）', afterLabel: `提交 ${short(sha)}` }
    }
    if (scope.kind === 'range') {
      const a = await this.verify(repo, scope.from); const b = await this.verify(repo, scope.to)
      if (!a || !b) throw new Error(`找不到 ${!a ? scope.from : scope.to}`)
      return { before: a, after: b, beforeLabel: `${scope.from} · ${short(a)}`, afterLabel: `${scope.to} · ${short(b)}` }
    }
    const base = await this.verify(repo, scope.base); const head = await this.verify(repo, scope.head)
    if (!base || !head) throw new Error(`找不到分支 ${!base ? scope.base : scope.head}`)
    const mb = (await this.git(repo, ['merge-base', base, head], true)).trim()
    return { before: mb || base, after: head, beforeLabel: mb ? `${scope.base}（分叉点 ${short(mb)}）` : `${scope.base} · ${short(base)}（无共同祖先）`, afterLabel: `${scope.head} · ${short(head)}` }
  }

  private async changedFiles(repo: string, before: string, after: string, env?: NodeJS.ProcessEnv): Promise<ChangedFile[]> {
    const entries = this.git(repo, ['diff', '--raw', '--no-abbrev', '--ignore-submodules=none', '-M', '-z', before, after, '--'], false, env)
    const numstat = this.git(repo, ['diff', '--numstat', '--no-textconv', '--ignore-submodules=none', '-M', '-z', before, after, '--'], false, env)
    const [out, num] = await Promise.all([entries, numstat])
    const parts = out.split('\0').filter(Boolean)
    const files: ChangedFile[] = []
    for (let i = 0; i < parts.length;) {
      const [beforeMode, afterMode, beforeObject, afterObject, change] = parts[i++].slice(1).split(' ')
      const kind = change[0]
      const oldPath = kind === 'R' || kind === 'C' ? parts[i++] : undefined
      const path = parts[i++]
      const status = kind === 'R' || kind === 'D' ? kind : kind === 'A' || kind === 'C' ? 'A' : 'M'
      const revision = createHash('sha256').update(JSON.stringify([path, oldPath, beforeMode, afterMode, beforeObject, afterObject, kind])).digest('hex')
      files.push({ path, oldPath, status, revision })
    }
    const stats = new Map<string, [number, number]>()
    const records = num.split('\0')
    for (let i = 0; i < records.length; i++) {
      const m = /^(\d+|-)\t(\d+|-)\t(.*)$/s.exec(records[i])
      if (!m) continue
      const path = m[3] || records[i += 2] // renames use an empty path, then separate old and new paths
      stats.set(path, [Number(m[1]) || 0, Number(m[2]) || 0])
    }
    for (const f of files) { const s = stats.get(f.path); if (s) { f.add = s[0]; f.del = s[1] }; f.lang = langOf(f.path) }
    return files.sort((a, b) => (a.path < b.path ? -1 : 1))
  }

  /** path → blob sha; `sizes` (if given) receives path → bytes (`ls-tree -l`, for the code map) */
  private async listTree(repo: string, ref: string, sizes: Map<string, number>, env?: NodeJS.ProcessEnv): Promise<Map<string, string>> {
    const out = new Map<string, string>()
    const raw = await this.git(repo, ['ls-tree', '-r', '-z', '-l', '--full-tree', ref], false, env)
    for (const e of raw.split('\0')) {
      const m = /^\d+ blob ([0-9a-f]+)\s+(\d+|-)\t(.+)$/s.exec(e)
      if (m) { out.set(m[3], m[1]); sizes.set(m[3], Number(m[2]) || 0) }
    }
    return out
  }

  private async readBlobs(repo: string, shas: string[], env?: NodeJS.ProcessEnv): Promise<Map<string, string>> {
    const out = new Map<string, string>()
    for (let i = 0; i < shas.length; i += 800) {
      const chunk = shas.slice(i, i + 800)
      const buf = await this.deps.gitBuf(repo, ['cat-file', '--batch'], chunk.join('\n') + '\n', env)
      let pos = 0
      while (pos < buf.length) {
        const nl = buf.indexOf(10, pos)
        if (nl < 0) break
        const head = buf.toString('utf8', pos, nl)
        const m = /^([0-9a-f]+) blob (\d+)$/.exec(head)
        if (!m) { pos = nl + 1; continue }
        const size = Number(m[2])
        const body = buf.subarray(nl + 1, nl + 1 + size)
        if (!body.includes(0)) out.set(m[1], body.toString('utf8'))
        pos = nl + 1 + size + 1
      }
    }
    return out
  }

  private async hints(repo: string, tree: Map<string, string>, env?: NodeJS.ProcessEnv): Promise<RepoHints> {
    const read = async (p: string): Promise<string | null> => {
      const sha = tree.get(p); if (!sha) return null
      return (await this.readBlobs(repo, [sha], env)).get(sha) ?? null
    }
    const h: RepoHints = { tsPaths: [] }
    const cfgs = [...tree.keys()].filter((p) => /^([^/]+\/)?(tsconfig|jsconfig)[\w.-]*\.json$/.test(p)).slice(0, 8)
    for (const c of cfgs) {
      const txt = await read(c)
      if (!txt) continue
      try {
        const j = JSON.parse(txt.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:"'])\/\/.*$/gm, '$1').replace(/,(\s*[}\]])/g, '$1'))
        const baseUrl = posix.join(posix.dirname(c), j.compilerOptions?.baseUrl ?? '.')
        for (const [k, v] of Object.entries<string[]>(j.compilerOptions?.paths ?? {})) {
          h.tsPaths!.push({ prefix: k.replace(/\*$/, ''), targets: v.map((t) => posix.normalize(posix.join(baseUrl, t.replace(/\*$/, ''))) + (t.endsWith('/*') ? '/' : '')) })
        }
      } catch { /* ignore broken tsconfig */ }
    }
    const gomod = tree.has('go.mod') ? await read('go.mod') : null
    if (gomod) h.goModule = /^module\s+(\S+)/m.exec(gomod)?.[1]
    return h
  }

  async analyze(req: VizRequest, onProgress?: (p: VizProgress) => void, signal?: AbortSignal): Promise<VizResult> {
    const t0 = Date.now()
    signal?.throwIfAborted()
    onProgress?.({ phase: 'git', done: 0, total: 1, text: '解析范围…' })
    const kind = req.scope.kind
    let previous: Snapshot | undefined
    if (req.since !== undefined) {
      const baseline = this.requireResult(req.since)
      if (baseline.result.repo !== req.repo || baseline.result.scope.kind !== kind || !baseline.snapshots) {
        throw new Error('只能对比同一仓库、同一范围的工作区或暂存区快照')
      }
      // Retain just the previous after-side tree. Consecutive re-reviews never extend a chain.
      previous = baseline.snapshots.current
      previous.users++
    }
    let current: Snapshot | undefined
    try {
      const r = await this.resolve(req.repo, req.scope)
      const since = previous && { capturedAt: previous.capturedAt, headRef: r.before }
      if (kind === 'working' || kind === 'staged') {
        current = await this.capture(req.repo, kind)
        r.after = current.tree
        r.afterLabel += ` · ${current.tree.slice(0, 7)}`
      }
      if (previous) {
        r.before = previous.tree
        r.beforeLabel = `上次快照 ${new Date(previous.capturedAt).toLocaleString()} · ${previous.tree.slice(0, 7)}`
      }
      const snapshots = current && this.pair(current, previous)
      const stored = await this.analyzeTrees(req, r, t0, snapshots, since, onProgress, signal)
      signal?.throwIfAborted()
      onProgress?.({ phase: 'done', done: 1, total: 1, text: '完成' })
      this.stored.set(stored.result.id, stored)
      if (this.stored.size > 10) {
        const [id, evicted] = this.stored.entries().next().value!
        this.stored.delete(id)
        await Promise.all([release(evicted.snapshots?.current), release(evicted.snapshots?.previous)])
      }
      return stored.result
    } catch (e) {
      await Promise.all([release(current), release(previous)])
      throw e
    }
  }

  private pair(current: Snapshot, previous?: Snapshot): SnapshotPair {
    if (!previous) return { current, env: current.env }
    const alternates = [JSON.stringify(join(previous.dir, 'objects')), current.env.GIT_ALTERNATE_OBJECT_DIRECTORIES]
    const env = { ...current.env, GIT_ALTERNATE_OBJECT_DIRECTORIES: alternates.filter(Boolean).join(delimiter) }
    return { current, previous, env }
  }

  private async analyzeTrees(req: VizRequest, r: ResolvedRange, t0: number, snapshots: SnapshotPair | undefined, since: VizResult['since'], onProgress?: (p: VizProgress) => void, signal?: AbortSignal): Promise<Stored> {
    const repo = req.repo
    const env = snapshots?.env
    const filter = (req.filter ?? '').replace(/\\/g, '/').replace(/^\.?\/+|\/+$/g, '')
    const inFilter = (p: string) => !filter || p === filter || p.startsWith(filter + '/')
    signal?.throwIfAborted()
    const sizesBAll = new Map<string, number>()
    const sizesAAll = new Map<string, number>()
    const [changedAll, beforeTree, afterTree] = await Promise.all([
      this.changedFiles(repo, r.before, r.after, env),
      this.listTree(repo, r.before, sizesBAll, env),
      this.listTree(repo, r.after, sizesAAll, env)
    ])
    const changed = changedAll.filter((f) => inFilter(f.path) || (f.oldPath && inFilter(f.oldPath)))
    const gitMs = Date.now() - t0
    signal?.throwIfAborted()

    // source files in scope (both sides), capped for huge monorepos: keep the changed top-level folders
    const pick = (tree: Map<string, string>): Entry[] => [...tree].filter(([p]) => inFilter(p) && langOf(p)).map(([path, sha]) => ({ path, sha }))
    let bEntries = pick(beforeTree); let aEntries = pick(afterTree)
    let truncatedFiles = 0
    const total = new Set([...bEntries, ...aEntries].map((e) => e.path)).size
    if (total > MAX_FILES) {
      const tops = new Set(changed.map((f) => f.path.split('/').slice(0, 2).join('/')))
      const keep = (e: Entry) => tops.has(e.path.split('/').slice(0, 2).join('/'))
      bEntries = bEntries.filter(keep); aEntries = aEntries.filter(keep)
      if (new Set([...bEntries, ...aEntries].map((e) => e.path)).size > MAX_FILES) {
        const dirs = new Set(changed.map((f) => posix.dirname(f.path)))
        const keep2 = (e: Entry) => dirs.has(posix.dirname(e.path))
        bEntries = bEntries.filter(keep2); aEntries = aEntries.filter(keep2)
      }
      truncatedFiles = total - new Set([...bEntries, ...aEntries].map((e) => e.path)).size
    }

    // read + parse what is not cached
    const need = new Map<string, Entry>()
    for (const e of [...bEntries, ...aEntries]) if (!this.facts.has(this.factKey(e))) need.set(this.factKey(e), e)
    const shas = [...new Set([...need.values()].map((e) => e.sha))]
    onProgress?.({ phase: 'git', done: 0, total: shas.length, text: `读取 ${shas.length} 个文件…` })
    const blobs = await this.readBlobs(repo, shas, env)
    signal?.throwIfAborted()
    const items: ParseItem[] = []
    for (const [k, e] of need) {
      const src = blobs.get(e.sha)
      if (src === undefined) continue
      items.push({ path: e.path, lang: langOf(e.path)!, src, key: k })
    }
    const tp = Date.now()
    onProgress?.({ phase: 'parse', done: 0, total: items.length, text: `解析 ${items.length} 个源文件…` })
    const parsed = items.length ? await this.deps.parseMany(items, (d) => { onProgress?.({ phase: 'parse', done: d, total: items.length, text: `解析源文件 ${d}/${items.length}` }) }) : []
    parsed.forEach((f, i) => this.remember(items[i].key, f))
    const parseMs = Date.now() - tp
    signal?.throwIfAborted()

    onProgress?.({ phase: 'model', done: 0, total: 1, text: '构建依赖与调用关系…' })
    const renamed = new Map<string, string>() // old → new
    for (const f of changed) if (f.status === 'R' && f.oldPath) renamed.set(f.oldPath, f.path)
    const beforeOrig = new Map<string, string>()
    const bFacts: FileFacts[] = []
    for (const e of bEntries) {
      const f = this.facts.get(this.factKey(e)); if (!f) continue
      const canon = renamed.get(e.path) ?? e.path
      if (canon !== e.path) beforeOrig.set(canon, e.path)
      bFacts.push({ ...f, path: canon })
    }
    const aFacts: FileFacts[] = []
    for (const e of aEntries) { const f = this.facts.get(this.factKey(e)); if (f) aFacts.push({ ...f, path: e.path }) }
    const [beforeHints, afterHints] = await Promise.all([this.hints(repo, beforeTree, env), this.hints(repo, afterTree, env)])
    signal?.throwIfAborted()
    const before = new SideModel(bFacts, beforeHints)
    const after = new SideModel(aFacts, afterHints)
    const views = buildViews({ before, after, changed, beforeOrig, hops: req.hops })
    const inScope = (m: Map<string, number>) => new Map([...m].filter(([p]) => inFilter(p)))
    const map = buildCodeMap({ before, after, changed, beforeOrig, sizesB: inScope(sizesBAll), sizesA: inScope(sizesAAll), truncatedFiles })
    const tour = buildTour({ before, after, changed, beforeOrig, map })
    // 热点 flag on module / impact nodes (same rule as the code map)
    const hubSet = new Set(map.files.filter((f) => f.hub).map((f) => f.path))
    if (hubSet.size) for (const g of [views.modules, views.impact]) for (const n of g.nodes) if (!n.group && hubSet.has(n.id.slice(2))) n.hub = true
    const langs: Record<string, number> = {}
    for (const f of aFacts.length ? aFacts : bFacts) langs[f.lang] = (langs[f.lang] ?? 0) + 1
    const result: VizResult = {
      id: randomUUID(), repo, scope: req.scope, filter: filter || undefined, capturedAt: snapshots?.current.capturedAt, since,
      beforeRef: r.before, afterRef: r.after, beforeLabel: r.beforeLabel, afterLabel: r.afterLabel,
      key: createHash('sha256').update(JSON.stringify([repo, r.before, r.after, filter, req.hops])).digest('hex'),
      files: changed, ...views, map, tour,
      stats: { files: new Set([...bEntries, ...aEntries].map((e) => e.path)).size, parsed: items.length, cached: need.size ? bEntries.length + aEntries.length - items.length : bEntries.length + aEntries.length, ms: Date.now() - t0, parseMs, gitMs,
        langs, unsupported: changed.filter((f) => !f.lang).length, ...(truncatedFiles ? { truncatedFiles } : {}) },
      warnings: [
        ...(truncatedFiles ? [`仓库较大：只分析了改动所在的目录（跳过 ${truncatedFiles} 个文件）`] : []),
        ...(changed.length && !changed.some((f) => f.lang) ? ['这次改动里没有可分析的源代码文件（只改了文档、配置或二进制）'] : []),
        ...(!changed.length ? [`${since ? '自上次快照起没有新改动' : `${scopeLabel(req.scope)}没有改动`}${filter ? `（过滤：${filter}）` : ''}`] : [])
      ]
    }
    return { result, before, after, snapshots }
  }

  private factKey(e: Entry): string { return `${e.sha}|${langOf(e.path)}` }
  private remember(k: string, f: FileFacts) {
    this.facts.set(k, f)
    if (this.facts.size > this.maxFacts) { let n = this.facts.size - this.maxFacts; for (const key of this.facts.keys()) { if (n-- <= 0) break; this.facts.delete(key) } }
  }
  get cacheSize(): number { return this.facts.size }

  // ------------------------------------------------------------------ AI enrichment (cache per before|after|scope|model)
  aiCached(id: string, model: string): VizAIResult | undefined {
    const s = this.get(id)
    return s ? this.aiCache.get(`${s.result.key}|${model}`) : undefined
  }
  async ai(id: string, model: string, chat: VizChat, signal?: AbortSignal, onProgress?: (chars: number, attempt: number) => void): Promise<VizAIResult & { cached?: boolean; attempts?: number; repaired?: boolean }> {
    signal?.throwIfAborted()
    const s = this.requireResult(id)
    const ck = `${s.result.key}|${model}`
    const hit = this.aiCache.get(ck)
    if (hit) return { ...hit, cached: true }
    const fly = this.aiInflight.get(ck)
    if (fly) return fly   // single-flight: a second click joins the running request
    const run = (async () => {
      const r = s.result
      const files = r.files.filter((f) => f.lang).slice(0, 30).flatMap((f) => (f.oldPath ? [f.oldPath, f.path] : [f.path]))
      const hunks = files.length ? (await this.diff(s, files, 2)).slice(0, 14000) : ''
      signal?.throwIfAborted()
      const { system, user } = buildVizPrompt(r, s.before, s.after, hunks)
      const messages: { role: 'system' | 'user' | 'assistant'; content: string }[] = [{ role: 'system', content: system }, { role: 'user', content: user }]
      let chars = 0
      let text = await chat(messages, signal, (d) => { chars += d.length; onProgress?.(chars, 1) })
      let v = validateAI(text)
      let attempts = 1
      if (!v.ok) {
        if (signal?.aborted) throw Object.assign(new Error('已取消'), { name: 'AbortError' })
        attempts = 2; chars = 0
        messages.push({ role: 'assistant', content: text.slice(0, 12000) }, { role: 'user', content: `你的输出没有通过 JSON schema 校验：\n${v.errors.map((e) => '- ' + e).join('\n')}\n请修正这些问题，只输出完整的 JSON 对象。` })
        text = await chat(messages, signal, (d) => { chars += d.length; onProgress?.(chars, 2) })
        v = validateAI(text)
        if (!v.ok) throw new Error(`AI 返回的结构两次都不合法：${v.errors.slice(0, 3).join('；')}`)
      }
      const out = convertAI(v.data, r, model)
      this.aiCache.set(ck, out)
      while (this.aiCache.size > 30) this.aiCache.delete(this.aiCache.keys().next().value!)
      return { ...out, attempts, repaired: v.repaired }
    })()
    this.aiInflight.set(ck, run)
    try { return await run } finally { this.aiInflight.delete(ck) }
  }

  // ------------------------------------------------------------------ AI 路径导览 (Codemaps-style, grounded on static candidates)
  tourCached(id: string, question: string, model: string): Tour | undefined {
    const s = this.get(id)
    return s ? this.tourCache.get(`${s.result.key}|${question.trim()}|${model}`) : undefined
  }
  async tour(id: string, question: string, model: string, chat: VizChat, signal?: AbortSignal, onProgress?: (chars: number, attempt: number) => void): Promise<Tour & { cached?: boolean; attempts?: number }> {
    signal?.throwIfAborted()
    const s = this.requireResult(id)
    const q = question.trim().slice(0, 200)
    const ck = `${s.result.key}|${q}|${model}`
    const hit = this.tourCache.get(ck)
    if (hit) return { ...hit, cached: true }
    const fly = this.tourInflight.get(ck)
    if (fly) return fly
    const run = (async () => {
      const r = s.result
      const cands = tourCandidates(r, s.before, s.after)
      if (!cands.length) throw new Error('这次改动没有可导览的源代码位置')
      const files = [...new Set(cands.filter((c) => c.status !== 'unchanged').flatMap((c) => [c.before?.file, c.after?.file]).filter((x): x is string => !!x))].slice(0, 30)
      const hunks = files.length ? (await this.diff(s, files, 2)).slice(0, 10000) : ''
      signal?.throwIfAborted()
      const { system, user } = buildTourPrompt(r, cands, q, hunks)
      const ids = new Set(cands.map((c) => c.id))
      const messages: { role: 'system' | 'user' | 'assistant'; content: string }[] = [{ role: 'system', content: system }, { role: 'user', content: user }]
      let chars = 0
      let text = await chat(messages, signal, (d) => { chars += d.length; onProgress?.(chars, 1) })
      let v = validateTour(text, ids)
      let attempts = 1
      if (!v.ok) {
        if (signal?.aborted) throw Object.assign(new Error('已取消'), { name: 'AbortError' })
        attempts = 2; chars = 0
        messages.push({ role: 'assistant', content: text.slice(0, 12000) }, { role: 'user', content: `你的输出没有通过校验：\n${v.errors.map((e) => '- ' + e).join('\n')}\n请修正，只输出完整的 JSON 对象。` })
        text = await chat(messages, signal, (d) => { chars += d.length; onProgress?.(chars, 2) })
        v = validateTour(text, ids)
        if (!v.ok) throw new Error(`AI 返回的导览两次都不合法：${v.errors.slice(0, 3).join('；')}`)
      }
      const out = convertTour(v.data, cands, q, model)
      this.tourCache.set(ck, out)
      while (this.tourCache.size > 30) this.tourCache.delete(this.tourCache.keys().next().value!)
      return { ...out, attempts }
    })()
    this.tourInflight.set(ck, run)
    try { return await run } finally { this.tourInflight.delete(ck) }
  }

  // ------------------------------------------------------------------ snippets / full contents for the side panel
  private async content(s: Stored, ref: string, path?: string): Promise<string> {
    if (!path) return ''
    const text = await readSnapshot(s.snapshots, (env) => this.git(s.result.repo, ['cat-file', 'blob', `${ref}:${path}`], true, env))
    if (text.includes('\0')) throw new Error('这个文件是二进制，无法显示文本内容')
    return text
  }
  async contents(id: string, before?: string, after?: string): Promise<{ original: string; modified: string }> {
    const s = this.requireResult(id)
    const [original, modified] = await Promise.all([this.content(s, s.result.beforeRef, before), this.content(s, s.result.afterRef, after)])
    return { original, modified }
  }
  private diff(s: Stored, paths: string[], context: number): Promise<string> {
    const { repo, beforeRef, afterRef } = s.result
    return readSnapshot(s.snapshots, (env) => this.git(repo, ['--literal-pathspecs', 'diff', `-U${context}`, '-M', '--no-ext-diff', '--no-textconv', '--no-color', '--ignore-submodules=none', '--submodule=short', beforeRef, afterRef, '--', ...paths], false, env))
  }
  /** unified git patch of one file between the two sides (file / module / cluster nodes) */
  async patch(id: string, file: string, oldFile?: string, complete = false): Promise<string> {
    const s = this.requireResult(id)
    const paths = oldFile && oldFile !== file ? [oldFile, file] : [file]
    const patch = await this.diff(s, paths, 3)
    if (!complete) return patch.slice(0, 200_000)
    if (patch.length > 5_000_000) throw new Error('单文件差异超过预览上限，请用 Git 查看完整差异。')
    return patch
  }

  async withReviewSnapshot<T>(id: string, repo: string, read: (snapshot: VizResult, patch: (file: ChangedFile) => Promise<string>, content: (path: string, maxBytes?: number) => Promise<string>) => Promise<T>): Promise<T> {
    const s = this.requireResult(id)
    if (s.result.repo !== repo) throw new Error('该审阅快照属于其他仓库，请重新分析')
    return readSnapshot(s.snapshots, (env) => read(s.result,
      (file) => this.diff(s, file.oldPath ? [file.oldPath, file.path] : [file.path], 3),
      async (path, maxBytes) => {
        if (maxBytes !== undefined) {
          const size = await this.git(repo, ['cat-file', '-s', `${s.result.afterRef}:${path}`], true, env)
          if (!size.trim() || Number(size) > maxBytes) throw new Error('快照文件超出审阅输入限制')
        }
        return this.content(s, s.result.afterRef, path)
      }))
  }
  /** unified diff lines of one file restricted to the line ranges of a node (or a plain excerpt if unchanged) */
  async snippet(id: string, o: { before?: { file: string; line: number; endLine?: number }; after?: { file: string; line: number; endLine?: number } }): Promise<{ lines: { t: ' ' | '+' | '-' | '@'; text: string; b?: number; a?: number }[]; changed: boolean }> {
    const { original, modified } = await this.contents(id, o.before?.file, o.after?.file)
    const linesOf = (text: string) => text ? text.replace(/\r?\n$/, '').split(/\r?\n/) : []
    const bl = linesOf(original); const al = linesOf(modified)
    const bR = o.before ? [o.before.line, o.before.endLine ?? o.before.line + 30] : null
    const aR = o.after ? [o.after.line, o.after.endLine ?? o.after.line + 30] : null
    const bs = bR ? bl.slice(bR[0] - 1, Math.min(bR[1], bR[0] + 199)) : []
    const as = aR ? al.slice(aR[0] - 1, Math.min(aR[1], aR[0] + 199)) : []
    const lines = lineDiff(bs, as, bR?.[0] ?? 0, aR?.[0] ?? 0)
    return { lines: lines.slice(0, 400), changed: lines.some((l) => l.t !== ' ') }
  }
}

/** Myers-ish LCS line diff for small excerpts (≤200 lines each) */
export function lineDiff(b: string[], a: string[], b0: number, a0: number): { t: ' ' | '+' | '-'; text: string; b?: number; a?: number }[] {
  const n = b.length; const m = a.length
  const dp: Uint16Array[] = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = b[i] === a[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const out: { t: ' ' | '+' | '-'; text: string; b?: number; a?: number }[] = []
  let i = 0; let j = 0
  while (i < n || j < m) {
    if (i < n && j < m && b[i] === a[j]) { out.push({ t: ' ', text: a[j], b: b0 + i, a: a0 + j }); i++; j++ }
    else if (j < m && (i >= n || dp[i][j + 1] >= dp[i + 1][j])) { out.push({ t: '+', text: a[j], a: a0 + j }); j++ }
    else { out.push({ t: '-', text: b[i], b: b0 + i }); i++ }
  }
  return out
}
