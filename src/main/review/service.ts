import { randomUUID } from 'crypto'
import { promises as fs } from 'fs'
import { join } from 'path'
import { AIError, callProfile, migrateAI, type ChatMessage, validateProfile } from '../aiClient'
import type { VizService } from '../viz/service'
import { presetById } from '../../shared/aiProviders'
import type { AIProfile, AISettings } from '../../shared/types'
import { REVIEW_CLIS, reviewSourceKey, type ReviewCliId, type ReviewInputPackage, type ReviewPack, type ReviewPackSettings,
  type ReviewRun, type ReviewSession, type ReviewSessionSummary, type ReviewSource, type ReviewTarget, type StartReview } from '../../shared/review'
import { createFinding, digest, evidenceValidator, InvalidReviewOutput, mergeFindings, parseReviewOutput, patchLineRanges, type ReviewPatch } from './findings'
import { CliFailure, NativeReview } from './native'
import { parseImport, REVIEW_INSTRUCTION, type ReviewAdapter } from './adapters'
import { reviewPackage, writeReviewPackage, type SnapshotText } from './package'
import { availablePacks, cliPack, packSource } from './packs'

interface ArchivedReview {
  session: Omit<ReviewSession, 'findings'>
  patches: ReviewPatch[]
  rules: string
  routes: Record<string, string>
  packs?: Record<string, ReviewPack>
  tree?: SnapshotText[]
}

interface Route {
  source: ReviewSource
  adapter: ReviewAdapter<ReviewInputPackage>
  signature: string
  cli?: ReviewRun['cli']
  pack?: ReviewPack
}

const DIFF_BUDGET = 72_000
const RULE_BUDGET = 6_000

function sourceOf(p: AIProfile): ReviewSource {
  return { profileId: p.id, profileName: p.name, vendor: presetById(p.preset).name, model: p.protocol === 'azure' ? p.azureDeployment || p.model : p.model }
}

function routeOf(p: AIProfile): string {
  return digest([p.preset, p.protocol, p.baseUrl, sourceOf(p).model, p.azureApiVersion])
}

function extractRules(text: string, onlySection: boolean): string {
  if (!onlySection) return text.slice(0, RULE_BUDGET).trim()
  const lines = text.split(/\r?\n/)
  const i = lines.findIndex((l) => /^#{1,6}\s+Code Review Rules\s*#*\s*$/i.test(l))
  if (i === -1) return ''
  const level = lines[i].match(/^#+/)![0].length
  const end = lines.findIndex((l, j) => j > i && /^#{1,6}\s/.test(l) && l.match(/^#+/)![0].length <= level)
  return lines.slice(i + 1, end < 0 ? undefined : end).join('\n').slice(0, RULE_BUDGET).trim()
}

function messages(input: ReviewInputPackage): ChatMessage[] {
  return [
    { role: 'system', content: REVIEW_INSTRUCTION },
    { role: 'user', content: JSON.stringify({
      before: input.snapshot.beforeRef, after: input.snapshot.afterRef, rules: input.rules, pack: input.pack,
      files: input.files.map(({ path, oldPath, diff }) => ({ file: path, oldFile: oldPath, patch: diff }))
    }) }
  ]
}

function summary({ id, snapshotKey, scope, createdAt, beforeRef, afterRef, origin }: ReviewSessionSummary): ReviewSessionSummary {
  return { id, snapshotKey, scope, createdAt, beforeRef, afterRef, origin }
}

const errors: Partial<Record<AIError['kind'], string>> = {
  auth: '认证失败，请检查 API Key。', region: '认证或地域配置有误，请检查 API Key 和接口地址。',
  balance: '额度不足，请检查账户。', model: '模型或部署不可用，请检查 AI 设置。',
  rate: '请求被限流，请稍后重试。', network: '无法连接模型服务，请检查网络和接口地址。',
  server: '模型服务暂不可用，请稍后重试。', config: '方案配置不完整，请检查 AI 设置。'
}

export class ReviewService {
  private archives = new Map<string, Promise<Map<string, ArchivedReview>>>()
  private pendingWrites = new Map<string, Promise<void>>()
  private controllers = new Map<ReviewRun, AbortController>()

  constructor(
    private dir: string,
    private viz: Pick<VizService, 'withReviewSnapshot'>,
    private settings: () => AISettings,
    private call: typeof callProfile = callProfile,
    private native = new NativeReview(),
    private packSettings: () => ReviewPackSettings = () => ({})
  ) {}

  private directory(repo: string): string { return join(this.dir, digest(repo)) }

  private archive(repo: string): Promise<Map<string, ArchivedReview>> {
    const hit = this.archives.get(repo)
    if (hit) return hit
    const dir = this.directory(repo)
    const load = (async () => {
      const records = new Map<string, ArchivedReview>()
      const names = await fs.readdir(dir).catch((e: NodeJS.ErrnoException) => {
        if (e.code !== 'ENOENT') throw e
        return []
      })
      for (const name of names.filter((n) => /^[0-9a-f-]{36}\.json$/.test(n))) {
        const entry: ArchivedReview = JSON.parse(await fs.readFile(join(dir, name), 'utf8'))
        for (const run of entry.session.runs) {
          run.execution ??= 'model'
          if (run.status === 'running') {
            run.status = 'failed'
            run.error = '应用已关闭，本路审阅未完成。'
          }
        }
        records.set(entry.session.id, entry)
      }
      return records
    })()
    this.archives.set(repo, load)
    void load.catch(() => this.archives.delete(repo))
    return load
  }

  private persist(repo: string, record: ArchivedReview): Promise<void> {
    const id = record.session.id
    const dir = this.directory(repo)
    const file = join(dir, id + '.json')
    const json = JSON.stringify(record)
    const saved = (this.pendingWrites.get(id) ?? Promise.resolve()).catch(() => {}).then(async () => {
      await fs.mkdir(dir, { recursive: true })
      await fs.writeFile(file + '.tmp', json, { mode: 0o600 })
      await fs.rename(file + '.tmp', file)
    })
    this.pendingWrites.set(id, saved)
    void saved.finally(() => { if (this.pendingWrites.get(id) === saved) this.pendingWrites.delete(id) }).catch(() => {})
    return saved
  }

  private profiles(): AIProfile[] { return migrateAI(this.settings()).profiles ?? [] }

  sources(): ReviewSource[] { return this.profiles().map(sourceOf) }
  clis() { return this.native.list() }
  packs() { return availablePacks(this.packSettings()) }

  private pack(id?: string): ReviewPack | undefined {
    return id ? this.packs().find((pack) => pack.id === id && pack.enabled) : undefined
  }

  private modelRoute(profile: AIProfile, pack?: ReviewPack): Route {
    const source = sourceOf(profile)
    if (pack) { source.laneId = JSON.stringify(['model', profile.id, pack.id]); source.pack = packSource(pack) }
    return {
      source, pack, signature: pack ? digest([routeOf(profile), pack]) : routeOf(profile),
      adapter: { execution: 'model', run: async (input, signal) => {
        validateProfile(profile)
        return parseReviewOutput(await this.call(profile, messages(input), { signal, timeoutMs: 120_000, temperature: 0, maxTokens: 8192 }))
      } }
    }
  }

  private async nativeRoute(id: ReviewCliId, pack?: ReviewPack): Promise<Route> {
    const { adapter, cli, route } = await this.native.adapter(id)
    return {
      source: { profileId: 'cli:' + id, laneId: JSON.stringify(['native-cli', id]), profileName: cli.name, vendor: cli.name,
        model: 'CLI 默认模型', pack: pack && packSource(pack) },
      adapter, cli, pack, signature: digest([route, pack])
    }
  }

  private result(record: ArchivedReview): ReviewSession {
    return structuredClone({ ...record.session, findings: mergeFindings(record.session.runs.flatMap((run) => run.findings)) })
  }

  private async record(repo: string, id: string): Promise<ArchivedReview> {
    const record = (await this.archive(repo)).get(id)
    if (!record) throw new Error('找不到此仓库的审阅会话')
    return record
  }

  async list(repo: string): Promise<ReviewSessionSummary[]> {
    return [...(await this.archive(repo)).values()].map((r) => summary(r.session)).sort((a, b) => b.createdAt - a.createdAt)
  }

  async get(repo: string, id: string): Promise<ReviewSession> {
    const record = await this.record(repo, id)
    await this.pendingWrites.get(id)?.catch(() => {})
    return this.result(record)
  }

  async evidence(repo: string, id: string, findingId: string): Promise<string> {
    const record = await this.record(repo, id)
    const evidence = record.session.runs.flatMap((run) => run.findings).find((f) => f.id === findingId)?.evidence
    if (evidence?.status !== 'verified') throw new Error('该发现没有已验证的快照证据')
    const match = record.patches.find(({ file }) => evidence.side === 'before'
      ? file.status !== 'A' && (file.oldPath ?? file.path) === evidence.file
      : file.status !== 'D' && file.path === evidence.file)
    if (!match) throw new Error('快照证据不可用')
    return match.patch
  }

  private async prepare(req: Extract<ReviewTarget, { snapshotId: string }>, captureTree = false): Promise<ArchivedReview> {
    return this.viz.withReviewSnapshot(req.snapshotId, req.repo, async (snapshot, patchOf, content) => {
      const patches: ReviewPatch[] = []
      let remaining = DIFF_BUDGET
      for (const file of snapshot.files.slice(0, 250)) {
        const patch = await patchOf(file)
        const cost = JSON.stringify({ file: file.path, oldFile: file.oldPath, patch }).length
        if (cost > remaining || !patch.startsWith('diff --git ') || patch.indexOf('\ndiff --git ') >= 0) continue
        const ranges = patchLineRanges(patch)
        if (!ranges.before.length && !ranges.after.length) continue
        patches.push({ file, patch })
        remaining -= cost
        if (remaining < 128) break
      }
      if (!patches.length) throw new Error('没有可提交审阅的文本差异（文件可能是二进制或超过输入上限）')
      const rules = req.includeRules ? [
        extractRules(await content('REVIEW.md', 64_000).catch(() => ''), false),
        extractRules(await content('AGENTS.md', 64_000).catch(() => ''), true)
      ].filter(Boolean).join('\n\n').slice(0, RULE_BUDGET) : ''
      const session: ArchivedReview['session'] = {
        id: randomUUID(), snapshotKey: snapshot.key, scope: snapshot.scope, createdAt: Date.now(),
        beforeRef: snapshot.beforeRef, afterRef: snapshot.afterRef,
        totalFiles: snapshot.files.length, files: snapshot.files.map(({ path, oldPath }) => ({ path, oldPath })),
        includedFiles: patches.map(({ file }) => file.path), rulesIncluded: !!rules,
        runs: []
      }
      const tree: SnapshotText[] = []
      let contextBudget = 256_000
      if (captureTree) for (const { file } of patches) {
        if (file.status === 'D' || !contextBudget) continue
        const text = await content(file.path, Math.min(contextBudget, 64_000)).catch(() => undefined)
        if (text === undefined) continue
        const bytes = Buffer.byteLength(text)
        if (bytes > contextBudget) continue
        contextBudget -= bytes
        tree.push({ path: file.path, text })
      }
      return { session, patches, rules, routes: {}, packs: {}, ...(captureTree ? { tree } : {}) }
    })
  }

  private async target(req: ReviewTarget): Promise<ArchivedReview> {
    return req.snapshotId !== undefined ? this.prepare(req) : this.record(req.repo, req.sessionId)
  }

  async createCommitDraft(repo: string, sha: string, snapshotId: () => Promise<string>): Promise<ReviewSessionSummary> {
    const records = await this.archive(repo)
    const existing = [...records.values()].find(({ session }) => session.origin === 'commit-rule' && session.afterRef === sha)
    if (existing) return summary(existing.session)
    const record = await this.prepare({ repo, snapshotId: await snapshotId(), includeRules: false }, true)
    if (record.session.scope.kind !== 'commit' || record.session.afterRef !== sha) throw new Error('审阅草稿与触发提交不一致')
    record.session.origin = 'commit-rule'
    await this.persist(repo, record)
    records.set(record.session.id, record)
    return summary(record.session)
  }

  async exportPackage(req: ReviewTarget, parent: string): Promise<{ path: string; session: ReviewSession }> {
    const record = await this.target(req)
    const dir = await fs.mkdtemp(join(parent, 'GitLoom-review-'))
    try {
      await writeReviewPackage(dir, reviewPackage(record.session, record.patches, record.rules), false)
      if (!req.sessionId) {
        await this.persist(req.repo, record)
        const records = await this.archive(req.repo)
        records.set(record.session.id, record)
      }
      return { path: dir, session: this.result(record) }
    } catch (e) {
      await fs.rm(dir, { recursive: true, force: true }).catch(() => {})
      throw e
    }
  }

  async importReport(req: ReviewTarget, text: string, vendor: ReviewCliId, confirmed: boolean): Promise<ReviewSession> {
    if (!Object.hasOwn(REVIEW_CLIS, vendor)) throw new Error('请选择已知厂商')
    const record = await this.target(req)
    const input = reviewPackage(record.session, record.patches, record.rules)
    const importer: ReviewAdapter<string, ReturnType<typeof parseImport>> = {
      execution: 'import', run: async (raw) => parseImport(raw, input, vendor, confirmed)
    }
    const imported = await importer.run(text, new AbortController().signal)
    const id = imported.source?.cli ?? vendor
    const label = REVIEW_CLIS[id]
    const cli = { id, name: label, version: imported.source?.version }
    const source: ReviewSource = { laneId: JSON.stringify(['import', id, randomUUID()]), profileId: 'import:' + id,
      profileName: label, vendor: label, model: imported.source?.model ?? '未知模型' }
    const validate = evidenceValidator(record.patches, record.session)
    const included = new Set(record.session.includedFiles)
    const run: ReviewRun = {
      source, cli, execution: importer.execution, binding: imported.binding, attempts: 1, reusedFiles: 0, status: 'completed',
      coveredFiles: [...new Set(imported.coveredFiles)].filter((file) => included.has(file)),
      skippedFindings: imported.skipped, findings: imported.findings.map((finding) => createFinding(finding, source, validate))
    }
    record.session.runs.push(run)
    try { await this.persist(req.repo, record) }
    catch (e) {
      const index = record.session.runs.indexOf(run)
      if (index >= 0) record.session.runs.splice(index, 1)
      throw e
    }
    const records = await this.archive(req.repo)
    records.set(record.session.id, record)
    return this.result(record)
  }

  async start(req: StartReview): Promise<ReviewSession> {
    if (!Array.isArray(req.profileIds)) throw new Error('请选择有效的 AI 方案')
    const models = req.models ?? req.profileIds.map((profileId) => ({ profileId, packId: undefined }))
    const nativeIds = req.nativeIds ?? []
    if (!Array.isArray(models) || !Array.isArray(nativeIds) || (!nativeIds.length && models.length < 2)
      || models.length + nativeIds.length > 12
      || new Set(models.map((p) => JSON.stringify([p.profileId, p.packId]))).size !== models.length
      || new Set(nativeIds).size !== nativeIds.length || nativeIds.some((id) => !Object.hasOwn(REVIEW_CLIS, id))) {
      throw new Error('请选择至少两个不同的 AI 方案，或一个已启用的原生 CLI（合计最多 12 路）')
    }
    const profiles = this.profiles()
    const modelRoutes = models.map(({ profileId, packId }) => {
      const profile = profiles.find((p) => p.id === profileId)
      const pack = this.pack(packId)
      if (!profile || (packId && !pack)) throw new Error('所选模型或方案包不可用，请刷新列表')
      return this.modelRoute(profile, pack)
    })
    const selected = [...modelRoutes, ...await Promise.all(nativeIds.map((id) => this.nativeRoute(id, this.pack(cliPack[id]))))]
    const records = await this.archive(req.repo)
    let record: ArchivedReview
    if (req.snapshotId !== undefined) {
      record = await this.prepare(req, nativeIds.length > 0)
    } else {
      const draft = await this.record(req.repo, req.sessionId)
      if (draft.session.origin !== 'commit-rule') throw new Error('所选会话并非提交规则创建的草稿')
      const { session, patches, tree, rules } = draft
      record = {
        session: { ...session, id: randomUUID(), createdAt: Date.now(), origin: undefined },
        patches, tree, rules, routes: {}, packs: {}
      }
    }
    record.session.runs = selected.map(({ source, adapter, cli }) => ({
      source, execution: adapter.execution, cli, status: 'running', attempts: 1, findings: [], coveredFiles: [], reusedFiles: 0, skippedFindings: 0
    }))
    for (const route of selected) {
      const key = reviewSourceKey(route.source)
      record.routes[key] = route.signature
      if (route.pack) record.packs![key] = route.pack
    }
    await this.persist(req.repo, record)
    records.set(record.session.id, record)
    for (const [i, route] of selected.entries()) this.launch(req.repo, records, record, record.session.runs[i], route)
    return this.result(record)
  }

  async retry(repo: string, id: string, laneId: string): Promise<ReviewSession> {
    const record = await this.record(repo, id)
    const run = record.session.runs.find((run) => reviewSourceKey(run.source) === laneId)
    if (!run || run.status === 'running' || run.status === 'completed' || run.execution === 'import') throw new Error('只能重试未完成的审阅')
    const profile = this.profiles().find((p) => p.id === run.source.profileId)
    const pack = record.packs?.[laneId]
    const route = run.cli ? await this.nativeRoute(run.cli.id, pack) : profile ? this.modelRoute(profile, pack) : undefined
    if (!route || route.signature !== record.routes[laneId]) throw new Error('原审阅方案、路径或版本已变更，请创建新会话')
    const records = await this.archive(repo)
    if (this.controllers.has(run)) throw new Error('审阅正在运行')
    run.status = 'running'
    run.attempts++
    delete run.error
    delete run.rawOutput
    this.launch(repo, records, record, run, route)
    return this.result(record)
  }

  async cancel(repo: string, id: string, laneId: string): Promise<void> {
    const record = await this.record(repo, id)
    const run = record.session.runs.find((r) => reviewSourceKey(r.source) === laneId)
    if (run) this.controllers.get(run)?.abort()
  }

  private launch(repo: string, records: Map<string, ArchivedReview>, record: ArchivedReview, run: ReviewRun, route: Route): void {
    const controller = new AbortController()
    this.controllers.set(run, controller)
    void this.execute(repo, records, record, run, route, controller.signal).finally(() => {
      this.controllers.delete(run)
    })
  }

  private async execute(repo: string, records: Map<string, ArchivedReview>, record: ArchivedReview, run: ReviewRun, route: Route, signal: AbortSignal): Promise<void> {
    try {
      await this.persist(repo, record)
      const key = reviewSourceKey(run.source)
      const validate = evidenceValidator(record.patches, record.session)
      const previous = run.execution === 'model' ? [...records.values()].sort((a, b) => b.session.createdAt - a.session.createdAt).find((prior) => prior !== record
        && prior.session.createdAt <= record.session.createdAt && prior.session.snapshotKey !== record.session.snapshotKey
        && JSON.stringify(prior.session.scope) === JSON.stringify(record.session.scope) && prior.rules === record.rules
        && prior.routes[key] === route.signature
        && prior.session.runs.some((r) => reviewSourceKey(r.source) === key && r.status === 'completed')) : undefined
      const previousRun = previous?.session.runs.find((r) => reviewSourceKey(r.source) === key)
      const canReuse = previousRun && !previousRun.skippedFindings && previousRun.findings.every((f) => f.evidence.status === 'verified')
      const oldByPath = new Map(previous?.patches.map((p) => [p.file.path, p]))
      const unchanged = new Set(canReuse ? record.patches.filter(({ file, patch }) => file.revision
        && oldByPath.get(file.path)?.file.revision === file.revision && oldByPath.get(file.path)?.patch === patch
        && previousRun.coveredFiles.includes(file.path)).map(({ file }) => file.revision) : [])
      const toSend = record.patches.filter(({ file }) => !unchanged.has(file.revision))
      signal.throwIfAborted()
      const parsed = toSend.length
        ? await route.adapter.run({ ...reviewPackage(record.session, toSend, record.rules), pack: route.pack }, signal, record.tree)
        : { findings: [], skipped: 0 }
      signal.throwIfAborted()
      const fresh = evidenceValidator(toSend, record.session)
      const reused = previousRun?.findings.filter((f) => unchanged.has(f.evidence.version.fileRevision))
        .map((f) => ({ ...f, source: run.source, evidence: validate(f.evidence) })) ?? []
      run.findings = [...reused, ...parsed.findings.map((f) => createFinding(f, run.source, fresh, route.pack?.severity))]
      run.skippedFindings = parsed.skipped
      run.coveredFiles = 'coveredFiles' in parsed && parsed.coveredFiles
        ? [...new Set(parsed.coveredFiles)].filter((file) => record.session.includedFiles.includes(file))
        : record.session.includedFiles
      run.reusedFiles = unchanged.size
      run.status = 'completed'
    } catch (error) {
      const kind = error instanceof AIError || error instanceof CliFailure ? error.kind : undefined
      run.status = signal.aborted || kind === 'cancelled' ? 'cancelled' : kind === 'timeout' ? 'timed-out' : 'failed'
      run.error = error instanceof CliFailure ? error.message : error instanceof InvalidReviewOutput ? '模型没有返回可用的结构化审阅结果。'
        : kind === 'timeout' ? '模型响应超时。' : kind && errors[kind] || '本路审阅未完成，请重试。'
      if (run.status === 'cancelled') delete run.error
      if (error instanceof CliFailure) run.rawOutput = error.rawOutput
    }
    await this.persist(repo, record).catch(() => {
      run.error = '无法保存本路审阅结果；重启后可能丢失。'
    })
  }
}
