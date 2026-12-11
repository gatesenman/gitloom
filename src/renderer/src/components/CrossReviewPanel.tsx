import { useEffect, useState } from 'react'
import type { MergedReviewFinding, ReviewFinding, ReviewRun, ReviewSession, ReviewSessionSummary, ReviewSeverity, ReviewSource } from '@shared/review'
import type { VizResult } from '@shared/viz'
import { crossReview, errMsg } from '../api'
import './crossReview.css'

const runLabel: Record<ReviewRun['status'], string> = {
  running: '审阅中', completed: '已完成', failed: '失败', 'timed-out': '超时', cancelled: '已取消'
}
const severityLabel: Record<ReviewSeverity, string> = {
  critical: '致命', high: '高', medium: '中', low: '低', info: '提示', unknown: '未归类'
}
const categoryLabel = { shared: '共同发现', single: '单方发现', disputed: '严重度分歧' } as const
const sourceLabel = (s: ReviewSource) => `${s.profileName} · ${s.vendor} / ${s.model || '未选模型'}`
const rangeLabel = (s: ReviewSessionSummary) => `${s.beforeRef.slice(0, 8)} → ${s.afterRef.slice(0, 8)}`

export function CrossReviewPanel({ repo, snapshot, openEvidence, saveNote }: {
  repo: string
  snapshot: VizResult | null
  openEvidence: (session: ReviewSession, finding: ReviewFinding) => void
  saveNote: (session: ReviewSession, finding: ReviewFinding) => boolean
}) {
  const [open, setOpen] = useState(false)
  const [sources, setSources] = useState<ReviewSource[]>([])
  const [history, setHistory] = useState<ReviewSessionSummary[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [includeRules, setIncludeRules] = useState(false)
  const [starting, setStarting] = useState(false)
  const [sessionId, setSessionId] = useState('')
  const [session, setSession] = useState<ReviewSession | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    let alive = true
    void Promise.all([crossReview.sources(), crossReview.list(repo)]).then(([nextSources, nextHistory]) => {
      if (!alive) return
      setSources(nextSources)
      setHistory(nextHistory)
    }).catch((e) => { if (alive) setError(errMsg(e)) })
    return () => { alive = false }
  }, [repo, open])

  const shownId = sessionId || history.find((entry) => entry.snapshotKey === snapshot?.key)?.id || ''
  useEffect(() => {
    if (!open || !shownId) return
    let alive = true
    let timer: ReturnType<typeof setTimeout>
    const read = async () => {
      try {
        const next = await crossReview.get(repo, shownId)
        if (!alive) return
        setSession(next)
        if (next.runs.some((r) => r.status === 'running')) timer = setTimeout(() => void read(), 650)
      } catch (e) { if (alive) setError(errMsg(e)) }
    }
    void read()
    return () => { alive = false; clearTimeout(timer) }
  }, [repo, open, shownId, session?.runs.map((r) => r.attempts).join(':')])

  const start = async () => {
    if (!snapshot || starting) return
    setError(''); setStarting(true)
    try {
      const next = await crossReview.start({ repo, snapshotId: snapshot.id, profileIds: selected, includeRules })
      setHistory((prior) => [next, ...prior.filter((item) => item.id !== next.id)])
      setSessionId(next.id)
      setSession(next)
    } catch (e) { setError(errMsg(e)) } finally { setStarting(false) }
  }
  const current = session?.id === shownId ? session : null
  const act = async (run: ReviewRun, cancel: boolean) => {
    if (!current) return
    setError('')
    try {
      if (cancel) await crossReview.cancel(repo, current.id, run.source.profileId)
      else {
        const next = await crossReview.retry(repo, current.id, run.source.profileId)
        setSession((prior) => prior?.id === next.id ? next : prior)
      }
    } catch (e) { setError(errMsg(e)) }
  }

  return <details className="cross-review" onToggle={(e) => setOpen(e.currentTarget.open)} data-testid="cross-review">
    <summary>跨厂商交叉审阅 <span className="muted small">可选 · 固定快照</span></summary>
    {open && <div className="cross-review-content">
      {history.length > 0 && <label className="cross-review-row">审阅会话
        <select value={shownId} onChange={(e) => { setSessionId(e.target.value); setError('') }}>
          <option value="" disabled>选择要重开的会话</option>
          {history.map((entry) => <option key={entry.id} value={entry.id}>
            {entry.snapshotKey === snapshot?.key ? '当前快照 · ' : '历史快照 · '}{new Date(entry.createdAt).toLocaleString()} · {rangeLabel(entry)}
          </option>)}
        </select>
      </label>}
      <details open={!current || undefined} className="cross-review-setup">
        <summary>发起新审阅</summary>
        <p className="muted small">所选模型会分别接收当前快照的文本差异，无人审核前不会修改代码或发布意见。发起前请确认可向这些服务发送代码；证据与结果会保存在本机。</p>
        <fieldset disabled={starting}>
          <legend>选择至少两个 AI 方案</legend>
          {sources.length < 2 && <p className="muted small">请在「设置 → AI 模型」配置至少两个方案（如 Claude 与 OpenAI）。</p>}
          <div className="cross-review-sources">{sources.map((source) => <label key={source.profileId}>
            <input type="checkbox" checked={selected.includes(source.profileId)} onChange={(e) => {
              const checked = e.target.checked
              setSelected((prior) => checked ? [...prior, source.profileId] : prior.filter((id) => id !== source.profileId))
            }} /> {sourceLabel(source)}
          </label>)}</div>
          <label><input type="checkbox" checked={includeRules} onChange={(e) => setIncludeRules(e.target.checked)} /> 附带快照中 REVIEW.md 和 AGENTS.md 的 Code Review Rules</label>
        </fieldset>
        <button type="button" className="btn btn-sm btn-primary" disabled={!snapshot?.files.length || selected.length < 2 || starting} onClick={() => void start()}>
          {starting ? '正在准备固定差异…' : '审阅当前快照'}
        </button>
        {!snapshot?.files.length && <span className="muted small"> 当前没有可发起审阅的改动。</span>}
      </details>
      {error && <p role="alert" className="err small">{error}</p>}
      {shownId && !current && !error && <p role="status" className="small">正在读取审阅会话…</p>}
      {current && <ReviewResults key={current.id} session={current} active={current.snapshotKey === snapshot?.key}
        act={act} openEvidence={(f) => openEvidence(current, f)} saveNote={(f) => saveNote(current, f)} />}
    </div>}
  </details>
}

function ReviewResults({ session, active, act, openEvidence, saveNote }: {
  session: ReviewSession
  active: boolean
  act: (run: ReviewRun, cancel: boolean) => Promise<void>
  openEvidence: (finding: ReviewFinding) => void
  saveNote: (finding: ReviewFinding) => boolean
}) {
  const [category, setCategory] = useState<'all' | MergedReviewFinding['category']>('all')
  const [source, setSource] = useState('')
  const [coverage, setCoverage] = useState<'all' | 'full' | 'partial' | 'zero'>('all')
  const [added, setAdded] = useState<string[]>([])
  const counts = new Map(session.files.map(({ path }) => [path, 0]))
  for (const run of session.runs) for (const path of run.coveredFiles) counts.set(path, (counts.get(path) ?? 0) + 1)
  const matchesCoverage = (file: string) => {
    const n = counts.get(file) ?? 0
    return coverage === 'all' || (coverage === 'full' ? n === session.runs.length : coverage === 'partial' ? n > 0 && n < session.runs.length : n === 0)
  }
  const oldPaths = new Map(session.files.flatMap(({ oldPath, path }) => oldPath ? [[oldPath, path] as const] : []))
  const coveragePath = ({ evidence }: ReviewFinding) => evidence.side === 'before'
    ? oldPaths.get(evidence.file) ?? evidence.file : evidence.file
  const visible = session.findings.filter((f) => (category === 'all' || category === f.category)
    && (!source || f.findings.some((finding) => finding.source.profileId === source))
    && f.findings.some((finding) => matchesCoverage(coveragePath(finding))))
  return <>
    <div className="cross-review-row cross-review-version">
      <b>{active ? '当前快照' : '历史快照'}</b><code title={`${session.beforeRef} → ${session.afterRef}`}>{rangeLabel(session)}</code>
      {session.rulesIncluded && <span className="muted small">已附带仓库规则</span>}
    </div>
    <ul className="cross-review-runs" aria-label="各方案状态">
      {session.runs.map((run) => <li key={run.source.profileId}>
        <div className="cross-review-row"><b>{sourceLabel(run.source)}</b><span className="cross-review-tag" role="status">{runLabel[run.status]}</span>
          <span className="muted small">{run.coveredFiles.length}/{session.totalFiles} 文件 · 第 {run.attempts} 次
            {run.reusedFiles > 0 && ` · 沿用 ${run.reusedFiles} 文件`}{run.skippedFindings > 0 && ` · ${run.skippedFindings} 条格式异常未计入`}</span>
          {run.status !== 'completed' && <button className="btn btn-xs" onClick={() => void act(run, run.status === 'running')}>
            {run.status === 'running' ? '取消本路' : '重试本路'}
          </button>}
        </div>
        {run.error && <p className="err small">{run.error}</p>}
      </li>)}
    </ul>
    <div className="cross-review-row">
      <label>发现分类 <select value={category} onChange={(e) => setCategory(e.target.value as typeof category)}>
        <option value="all">全部 · {session.findings.length}</option>
        {Object.entries(categoryLabel).map(([id, label]) => <option key={id} value={id}>{label} · {session.findings.filter((f) => f.category === id).length}</option>)}
      </select></label>
      <label>来源 <select value={source} onChange={(e) => setSource(e.target.value)}>
        <option value="">全部方案</option>
        {session.runs.map((r) => <option key={r.source.profileId} value={r.source.profileId}>{sourceLabel(r.source)}</option>)}
      </select></label>
      <label>文件覆盖 <select value={coverage} onChange={(e) => setCoverage(e.target.value as typeof coverage)}>
        <option value="all">全部</option><option value="full">全部方案已覆盖</option><option value="partial">部分覆盖</option><option value="zero">未覆盖</option>
      </select></label>
    </div>
    <details className="cross-review-coverage">
      <summary>覆盖详情：{[...counts.values()].filter((n) => n > 0).length}/{session.totalFiles} 文件至少一路完成</summary>
      <p className="muted small">覆盖表示差异已送审且返回可用结果，不代表每一行均已检查。{session.totalFiles > session.includedFiles.length
        && ` 因二进制、无文本差异或输入上限，${session.totalFiles - session.includedFiles.length} 个文件未纳入。`}</p>
      <ul>{[...counts].filter(([file]) => matchesCoverage(file)).map(([file, n]) => <li key={file}><code>{file}</code> · {n}/{session.runs.length} 路</li>)}</ul>
    </details>
    {visible.length > 0 ? <ol className="cross-review-findings">{visible.map((group) => {
      const primary = group.primary
      const eligible = primary.evidence.status === 'verified' && !!primary.evidence.version.fileRevision
      return <li key={group.id}>
        <div className="cross-review-row">
          <span className="cross-review-tag" data-severity={primary.severity}>{severityLabel[primary.severity]}</span>
          <span className="cross-review-tag" data-category={group.category}>{categoryLabel[group.category]}</span>
          <b>{primary.title}</b>
        </div>
        <p>{primary.description}</p><p><b>修复建议：</b>{primary.suggestion}</p>
        <div className="cross-review-row">
          <EvidenceLink finding={primary} open={openEvidence} />
          {eligible && <button className="btn btn-xs" disabled={added.includes(group.id)} onClick={() => {
            if (saveNote(primary)) setAdded((ids) => [...ids, group.id])
          }}>{added.includes(group.id) ? '已加入待修项' : '加入待修项'}</button>}
        </div>
        <details className="cross-review-coverage"><summary>来源与原始意见 · {group.findings.length} 路</summary>
          <ul>{group.findings.map((f) => <li key={f.id}>
            <b>{sourceLabel(f.source)}</b> · {severityLabel[f.severity]}（原始：{f.originalSeverity}） · {f.rule}
            {f !== primary && <><p>{f.title}：{f.description}</p><p>{f.suggestion}</p><EvidenceLink finding={f} open={openEvidence} /></>}
          </li>)}</ul>
        </details>
      </li>
    })}</ol> : <p className="muted small">{session.runs.some((r) => r.status === 'running') ? '等待方案返回符合条件的发现…'
      : session.runs.some((r) => r.status === 'completed') ? '没有符合筛选条件的发现。' : '尚无已完成的方案，可按路重试。'}</p>}
  </>
}

function EvidenceLink({ finding, open }: { finding: ReviewFinding; open: (finding: ReviewFinding) => void }) {
  const { evidence } = finding
  const text = `${evidence.file}:${evidence.startLine}${evidence.endLine === evidence.startLine ? '' : `–${evidence.endLine}`}（${evidence.side === 'before' ? '改动前' : '改动后'}）`
  return evidence.status === 'verified' ? <button className="btn btn-xs btn-ghost mono" onClick={() => open(finding)}>{text} ↗</button>
    : <span className="muted small">{text} · 待人工核对</span>
}
