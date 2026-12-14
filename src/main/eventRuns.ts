import { createHash } from 'crypto'
import { mkdir } from 'fs/promises'
import { dirname } from 'path'
import { normalizeState, rulesForEvent, type EventRunRecord, type EventRunRequest, type RuleLastRun } from '../shared/eventRules'
import { readJSON, wikiQueue, writeAtomic } from './wikiStorage'

interface Job extends EventRunRecord {
  projectId: string
  projectRoot?: string | null
}

type ActionResult = Omit<RuleLastRun, 'at'> & Pick<Job, 'reviewSessionId'>

const pending = (run: EventRunRecord) => run.status === 'queued' || run.status === 'running'
const LIMIT = 100

export class EventRuns {
  private jobs: Job[] = []
  private worker?: Promise<void>
  private readonly ready: Promise<void>

  constructor(
    private readonly file: string,
    private readonly execute: (job: Job) => Promise<ActionResult>,
    private readonly changed: (projectId: string, run?: EventRunRecord) => void
  ) {
    this.ready = this.load()
  }

  private async load(): Promise<void> {
    const saved = await readJSON<Job[]>(this.file) ?? []
    // A running action may already have persisted its result. Require an explicit retry after interruption.
    const recovered = saved.map((job): Job => job.status === 'running'
      ? { ...job, status: 'err', message: '应用退出时动作仍在运行，请核对结果后重试' }
      : job)
    if (saved.some((job) => job.status === 'running')) await this.save(recovered)
    else this.jobs = recovered
  }

  async start(): Promise<void> {
    await this.ready
    this.kick()
  }

  async list(projectId: string): Promise<EventRunRecord[]> {
    await this.ready
    return this.jobs.filter((job) => job.projectId === projectId).slice().reverse()
  }

  private async save(jobs: Job[]): Promise<void> {
    const counts = new Map<string, number>()
    const kept = jobs.slice().reverse().filter((job) => {
      if (pending(job)) return true
      const count = (counts.get(job.projectId) ?? 0) + 1
      counts.set(job.projectId, count)
      return count <= LIMIT
    }).reverse()
    await mkdir(dirname(this.file), { recursive: true })
    await writeAtomic(this.file, JSON.stringify(kept))
    this.jobs = kept
  }

  async enqueue(req: EventRunRequest): Promise<void> {
    await this.ready
    await wikiQueue(this.file, async () => {
      if (!req.projectId || !req.repo || !req.eventId || req.eventId.length > 180) return
      const rules = rulesForEvent(normalizeState({ rules: req.rules }).rules, req.event)
      const original = req.retryOf ? this.jobs.find((job) => job.id === req.retryOf) : undefined
      const commitSha = req.retryOf ? original?.commitSha : req.commitSha
      const staged = new Map<string, Job>()
      for (const rule of rules) {
        const id = createHash('sha256').update(JSON.stringify([req.projectId, req.repo, req.event, req.retryOf ?? req.eventId, rule.id, rule.action])).digest('hex')
        if (this.jobs.some((job) => job.id === id)) continue
        if (req.retryOf) {
          if (original && (original.status !== 'err' || original.projectId !== req.projectId || original.repo !== req.repo ||
            original.ruleId !== rule.id || original.event !== req.event || original.action !== rule.action)) continue
          if (!original && rule.action === 'review') continue
        }
        staged.set(id, { id, projectId: req.projectId, projectRoot: req.projectRoot, repo: req.repo,
          event: req.event, action: rule.action, ruleId: rule.id, ruleName: rule.name, retryOf: req.retryOf,
          commitSha: typeof commitSha === 'string' && /^[a-f0-9]{40}$/.test(commitSha) ? commitSha : undefined,
          status: 'queued', at: Date.now() })
      }
      if (!staged.size) return
      if (this.jobs.filter(pending).length + staged.size > LIMIT) throw new Error('等待运行的事件动作已达上限')
      await this.save([...this.jobs, ...staged.values()])
      this.changed(req.projectId)
    })
    this.kick()
  }

  async cancel(projectId: string, id: string): Promise<void> {
    await this.ready
    await wikiQueue(this.file, async () => {
      const job = this.jobs.find((item) => item.id === id && item.projectId === projectId)
      if (!job || job.status !== 'queued') throw new Error('只能取消尚未开始的动作')
      await this.update(job, { status: 'cancelled', message: '排队时已取消' })
    })
  }

  private async update(job: Job, result: Pick<Job, 'status' | 'message' | 'reviewSessionId'>): Promise<Job> {
    const updated = { ...job, ...result }
    await this.save(this.jobs.map((item) => item.id === job.id ? updated : item))
    this.changed(job.projectId, updated)
    return updated
  }

  private kick(): void {
    if (this.worker) return
    this.worker = this.drain().then(() => {
      this.worker = undefined
      if (this.jobs.some((job) => job.status === 'queued')) this.kick()
    }, (error) => {
      this.worker = undefined
      console.error('[eventRuns]', error)
    })
  }

  private async drain(): Promise<void> {
    for (;;) {
      const job = await wikiQueue(this.file, async () => {
        const next = this.jobs.find((item) => item.status === 'queued')
        return next ? this.update(next, { status: 'running' }) : undefined
      })
      if (!job) return
      let result: ActionResult
      try { result = await this.execute(job) }
      catch (error) { result = { status: 'err', message: error instanceof Error ? error.message : String(error) } }
      await wikiQueue(this.file, () => this.update(job, result))
    }
  }
}
