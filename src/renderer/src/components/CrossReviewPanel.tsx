import { useEffect, useState } from 'react'
import { REVIEW_CLIS, reviewSourceKey, type ReviewCommentPreview, type ForgeReviewComparison, type MergedReviewFinding, type ReviewCliId, type ReviewCliProbe, type ReviewFinding, type ReviewPack,
  type ReviewRun, type ReviewSession, type ReviewSessionSummary, type ReviewSeverity, type ReviewSource, type ReviewTarget, type StartReview } from '@shared/review'
import type { VizResult } from '@shared/viz'
import { app, crossReview, errMsg } from '../api'
import { useDialog, useToast } from './ui'
import './crossReview.css'

const runLabel: Record<ReviewRun['status'], string> = {
  running: '审阅中', completed: '已完成', failed: '失败', 'timed-out': '超时', cancelled: '已取消'
}
const severityLabel: Record<ReviewSeverity, string> = {
  critical: '致命', high: '高', medium: '中', low: '低', info: '提示', unknown: '未归类'
}
const categoryLabel = { shared: '共同发现', single: '单方发现', disputed: '严重度分歧' } as const
const sourceLabel = (s: ReviewSource) => `${s.profileName} · ${s.vendor} / ${s.model || '未选模型'}${s.pack ? ' · ' + s.pack.name : ''}`
const executionLabel = { model: '模型 API', 'native-cli': '原生 CLI', import: '报告导入' } as const
const rangeLabel = (s: ReviewSessionSummary) => `${s.beforeRef.slice(0, 8)} → ${s.afterRef.slice(0, 8)}`

function ForgeDeliveryCheck({ repo, session }: { repo: string; session: ReviewSession }) {
  const [number, setNumber] = useState('')
  const [result, setResult] = useState<ForgeReviewComparison>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pipeline = result?.pipeline
  const mergeResultPipeline = result?.mergeResultPipeline
  const prNumber = Number(number.trim())
  const valid = /^\d+$/.test(number.trim()) && Number.isSafeInteger(prNumber) && prNumber > 0
  const check = async () => {
    if (!valid || busy) return
    setBusy(true); setResult(undefined); setError('')
    try { setResult(await app.forgeCompareReview(repo, session.id, prNumber)) }
    catch (e) { setError(errMsg(e)) }
    finally { setBusy(false) }
  }
  return <details className="cross-review-setup">
    <summary>核对 GitHub PR / GitLab MR</summary>
    <p className="muted small">输入当前仓库的 PR 或 MR 编号，核对本轮审阅与远端版本。版本一致后可预览并发布行级意见。</p>
    <form className="cross-review-row" onSubmit={(e) => { e.preventDefault(); void check() }}>
      <label>PR / MR 编号 <input inputMode="numeric" value={number} disabled={busy}
        onChange={(e) => { setNumber(e.target.value); setResult(undefined); setError('') }} /></label>
      <button type="submit" className="btn btn-xs" disabled={!valid || busy}>{busy ? '核对中…' : '核对最新版本'}</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {result && <>
      <p role="status">
        {result.version === 'match' ? '提交版本一致' :
          result.version === 'stale' ? '版本不一致，请按最新远端范围重新审阅' : '无法核对（本地工作区、暂存区或远端未提供完整提交信息）'}
        {' · '}<button type="button" className="btn btn-xs btn-ghost" onClick={() => window.api.openExternal(result.url)}>打开 #{result.number} {result.title}</button>
      </p>
      <p className="muted small">本地 {rangeLabel(session)} · 远端基线 {result.baseSha.slice(0, 8) || '未核对'} · 共同祖先 {result.mergeBaseSha?.slice(0, 8) ?? '未核对'} · 远端 HEAD {result.headSha.slice(0, 8) || '未核对'}</p>
      {result.kind === 'gitlab' ? <div className="small">
        <p>{pipeline ? <button type="button" className="btn btn-xs btn-ghost"
          onClick={() => window.api.openExternal(pipeline.url)}>GitLab 源提交流水线 #{pipeline.id} · {pipeline.status}</button>
          : pipeline === null ? '当前源提交没有可见的 MR 流水线' : '无法读取源提交流水线（请核对读取权限）'}</p>
        {mergeResultPipeline && <p><button type="button" className="btn btn-xs btn-ghost"
          onClick={() => window.api.openExternal(mergeResultPipeline.url)}>GitLab 合并结果流水线 #{mergeResultPipeline.id} · {mergeResultPipeline.status} · {mergeResultPipeline.sha.slice(0, 8)}</button></p>}
      </div>
        : <div className="small">{!result.checks ? '无法读取检查项（请核对 GitHub Checks 读取权限）'
        : !result.checks.total ? '该 HEAD 没有 GitHub Check Runs' : <>
          <p>GitHub 检查项（显示 {result.checks.items.length} / {result.checks.total}）</p>
          <ul>{result.checks.items.map((item) => <li key={item.id}>{item.name} · {item.conclusion ?? item.status}</li>)}</ul>
        </>}</div>}
      {result.open === false && <p className="small">{result.kind === 'gitlab' ? 'MR' : 'PR'} 已关闭或合并</p>}
      {result.version === 'match' && result.open !== false && <ForgeCommentForm repo={repo} session={session}
        number={result.number} platform={result.kind === 'gitlab' ? 'GitLab' : 'GitHub'} />}
    </>}
  </details>
}

function ForgeCommentForm({ repo, session, number, platform }: { repo: string; session: ReviewSession; number: number; platform: string }) {
  const [findingId, setFindingId] = useState('')
  const [body, setBody] = useState('')
  const [preview, setPreview] = useState<ReviewCommentPreview>()
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const eligible = session.findings.map(({ primary }) => primary).filter((item) => item.evidence.status === 'verified')
  if (!eligible.length) return null
  const submit = async (draft?: ReviewCommentPreview) => {
    if (busy || !findingId || !body.trim()) return
    const req = { sessionId: session.id, number, findingId, body }
    setBusy(true); setError(''); setUrl('')
    try {
      if (draft) {
        setUrl((await window.api.forgePublishComment(repo, req, draft.key)).url)
        setPreview(undefined)
      } else setPreview(await window.api.forgePreviewComment(repo, req))
    } catch (e) { setError(errMsg(e)); setPreview(undefined) }
    finally { setBusy(false) }
  }
  return <details className="cross-review-setup">
    <summary>预览行级意见</summary>
    <label>已验证的发现 <select value={findingId} disabled={busy} onChange={(e) => {
      setFindingId(e.target.value); setPreview(undefined); setError(''); setUrl('')
      const finding = eligible.find((item) => item.id === e.target.value)
      setBody(finding ? [finding.title, finding.description, finding.suggestion].filter(Boolean).join('\n\n').slice(0, 8000) : '')
    }}>
      <option value="">选择发现</option>
      {eligible.map((item) => <option key={item.id} value={item.id}>{item.evidence.file}:{item.evidence.startLine} · {item.title}</option>)}
    </select></label>
    {findingId && <><label>意见正文 <textarea rows={4} maxLength={8000} value={body} disabled={busy}
      onChange={(e) => { setBody(e.target.value); setPreview(undefined); setUrl('') }} /></label>
      <button type="button" className="btn btn-xs" disabled={busy || !body.trim()} onClick={() => void submit()}>核对并预览</button></>}
    {preview && <div className="card">
      <p>#{preview.number} {preview.title} · {preview.commit.slice(0, 8)} · {preview.path}:{preview.startLine}–{preview.line}（{preview.side === 'LEFT' ? '改动前' : '改动后'}）</p>
      <pre style={{ whiteSpace: 'pre-wrap' }}>{preview.body}</pre>
      <button type="button" className="btn btn-xs btn-primary" disabled={busy} onClick={() => void submit(preview)}>确认发布到 {platform}</button>
    </div>}
    {error && <p role="alert">{error}</p>}
    {url && <button type="button" className="btn btn-xs" onClick={() => window.api.openExternal(url)}>意见已发布 · 在 {platform} 查看</button>}
  </details>
}

export function CrossReviewPanel({ repo, linkedId, projectRoot, snapshot, openEvidence, saveNote }: {
  repo: string
  linkedId?: string
  projectRoot?: string
  snapshot: VizResult | null
  openEvidence: (session: ReviewSession, finding: ReviewFinding) => void
  saveNote: (session: ReviewSession, finding: ReviewFinding) => boolean
}) {
  const dialog = useDialog()
  const toast = useToast()
  const [open, setOpen] = useState(!!linkedId)
  const [sources, setSources] = useState<ReviewSource[]>([])
  const [history, setHistory] = useState<ReviewSessionSummary[]>([])
  const [clis, setClis] = useState<ReviewCliProbe[]>([])
  const [packs, setPacks] = useState<ReviewPack[]>([])
  const [models, setModels] = useState<NonNullable<StartReview['models']>>([])
  const [profileId, setProfileId] = useState('')
  const [packId, setPackId] = useState('')
  const [nativeIds, setNativeIds] = useState<ReviewCliId[]>([])
  const [vendor, setVendor] = useState<ReviewCliId>('claude')
  const [confirmVersion, setConfirmVersion] = useState(false)
  const [working, setWorking] = useState(false)
  const [notice, setNotice] = useState('')
  const [includeRules, setIncludeRules] = useState(false)
  const [starting, setStarting] = useState(false)
  const [sessionId, setSessionId] = useState(linkedId ?? '')
  const [session, setSession] = useState<ReviewSession | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    let alive = true
    void Promise.all([crossReview.sources(), crossReview.list(repo), crossReview.packs()]).then(([nextSources, nextHistory, nextPacks]) => {
      if (!alive) return
      setSources(nextSources)
      setHistory(nextHistory)
      setPacks(nextPacks.filter((pack) => pack.enabled))
    }).catch((e) => { if (alive) setError(errMsg(e)) })
    void crossReview.clis().then((next) => { if (alive) setClis(next) }).catch((e) => { if (alive) setError(errMsg(e)) })
    return () => { alive = false }
  }, [repo, open])

  const shownId = sessionId === 'current' ? '' : sessionId || history.find((entry) => entry.snapshotKey === snapshot?.key)?.id || ''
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

  const current = session?.id === shownId ? session : null
  const draft = current?.origin === 'commit-rule' ? current : undefined
  const start = async () => {
    if ((!draft && !snapshot) || starting) return
    setError(''); setStarting(true)
    try {
      const target = draft ? { sessionId: draft.id } : { snapshotId: snapshot!.id, includeRules }
      remember(await crossReview.start({ repo, ...target, profileIds: [], models, nativeIds }))
    } catch (e) { setError(errMsg(e)) } finally { setStarting(false) }
  }
  const saveWiki = async (finding: ReviewFinding) => {
    if (!projectRoot || !current) return
    const result = await dialog({ title: '记录已确认的审阅结论', message: '说明你的决定、原因或如何验证问题已解决。草稿可在「架构与知识 → Wiki」审核发布。',
      fields: [{ name: 'title', label: '标题', value: finding.title.slice(0, 180) }, { name: 'content', label: '你的结论', type: 'textarea' }], okText: '保存草稿' })
    if (!result) return
    try {
      await window.api.wikiFromReview(projectRoot, repo, current.id, finding.id, { title: String(result.title), content: String(result.content) })
      toast('ok', '审阅结论已保存为 Wiki 待审草稿')
    } catch (e) { toast('err', errMsg(e)) }
  }
  const remember = (next: ReviewSession) => {
    setHistory((prior) => [next, ...prior.filter((item) => item.id !== next.id)])
    setSessionId(next.id)
    setSession(next)
  }
  const target: ReviewTarget | undefined = current ? { repo, sessionId: current.id }
    : snapshot && !shownId ? { repo, snapshotId: snapshot.id, includeRules } : undefined
  const exchange = async (mode: 'export' | 'import') => {
    if (!target || working) return
    setError(''); setNotice(''); setWorking(true)
    try {
      if (mode === 'export') {
        const exported = await crossReview.exportPackage(target)
        if (exported) {
          remember(exported.session)
          setNotice('审阅包已保存：' + exported.path)
        }
      } else {
        const imported = await crossReview.importReport(target, vendor, confirmVersion)
        if (imported) {
          remember(imported)
          setNotice('报告已导入固定快照')
          setConfirmVersion(false)
        }
      }
    } catch (e) { setError(errMsg(e)) } finally { setWorking(false) }
  }
  const act = async (run: ReviewRun, cancel: boolean) => {
    if (!current) return
    setError('')
    try {
      if (cancel) await crossReview.cancel(repo, current.id, reviewSourceKey(run.source))
      else {
        const next = await crossReview.retry(repo, current.id, reviewSourceKey(run.source))
        setSession((prior) => prior?.id === next.id ? next : prior)
      }
    } catch (e) { setError(errMsg(e)) }
  }

  return <details className="cross-review" open={open} onToggle={(e) => setOpen(e.currentTarget.open)} data-testid="cross-review">
    <summary>跨厂商交叉审阅 <span className="muted small">可选 · 固定快照</span></summary>
    {open && <div className="cross-review-content">
      {history.length > 0 && <label className="cross-review-row">审阅会话
        <select value={sessionId === 'current' ? 'current' : shownId} disabled={starting || working} onChange={(e) => { setSessionId(e.target.value); setError(''); setConfirmVersion(false); setNotice('') }}>
          <option value="current">当前快照（新会话）</option>
          <option value="" disabled>选择要重开的会话</option>
          {history.map((entry) => <option key={entry.id} value={entry.id}>
            {entry.origin === 'commit-rule' ? '提交草稿 · ' : entry.snapshotKey === snapshot?.key ? '当前快照 · ' : '历史快照 · '}
            {new Date(entry.createdAt).toLocaleString()} · {rangeLabel(entry)}
          </option>)}
        </select>
      </label>}
      <details open={!current || !!draft || undefined} className="cross-review-setup">
        <summary>发起新审阅</summary>
        <p className="muted small">所选模型会分别接收当前快照的文本差异，无人审核前不会修改代码或发布意见。发起前请确认可向这些服务发送代码；证据与结果会保存在本机。</p>
        <fieldset disabled={starting}>
          <legend>模型 API · 可用同一模型对照不同方案包</legend>
          <div className="cross-review-row">
            <select aria-label="模型方案" value={profileId} onChange={(e) => setProfileId(e.target.value)}>
              <option value="">选择模型方案</option>
              {sources.map((s) => <option key={s.profileId} value={s.profileId}>{sourceLabel(s)}</option>)}
            </select>
            <select aria-label="审阅方案包" value={packId} onChange={(e) => setPackId(e.target.value)}>
              <option value="">通用规则（不选包）</option>
              {packs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button type="button" className="btn btn-xs" disabled={!profileId || models.some((m) => m.profileId === profileId && (m.packId ?? '') === packId)}
              onClick={() => setModels([...models, { profileId, packId: packId || undefined }])}>添加路线</button>
          </div>
          <ul className="cross-review-runs">
            {models.map((m, i) => <li key={i} className="cross-review-row">
              {sources.find((s) => s.profileId === m.profileId)?.profileName ?? m.profileId} · {packs.find((p) => p.id === m.packId)?.name ?? '通用规则'}
              <button type="button" className="btn btn-xs btn-ghost" onClick={() => setModels(models.filter((_, j) => i !== j))}>移除</button>
            </li>)}
          </ul>
        </fieldset>
        <fieldset disabled={starting}>
          <legend>原生 CLI · 在独立临时目录运行</legend>
          <div className="cross-review-sources">{clis.length ? clis.map((cli) => <label key={cli.id} title={cli.reason}>
            <input type="checkbox" disabled={!cli.available} checked={nativeIds.includes(cli.id)} onChange={(e) => setNativeIds(
              e.target.checked ? [...nativeIds, cli.id] : nativeIds.filter((id) => id !== cli.id))} /> {cli.name}
            {cli.version && ' ' + cli.version}{!cli.available && '（不可用）'}
          </label>) : <span className="muted small">正在探测 CLI…</span>}</div>
          {!draft && <label><input type="checkbox" checked={includeRules} onChange={(e) => setIncludeRules(e.target.checked)} /> 附带快照中 REVIEW.md 和 AGENTS.md 的 Code Review Rules</label>}
        </fieldset>
        <button type="button" className="btn btn-sm btn-primary" disabled={(!draft && !snapshot?.files.length) || (!nativeIds.length && models.length < 2) || starting || working} onClick={() => void start()}>
          {starting ? '正在准备固定差异…' : draft ? '审阅固定提交 ' + draft.afterRef.slice(0, 8) : '审阅当前快照'}
        </button>
        {!draft && !snapshot?.files.length && <span className="muted small"> 当前没有可发起审阅的改动。</span>}
      </details>
      <details className="cross-review-setup">
        <summary>导出固定审阅包 / 导入报告</summary>
        <p className="muted small">{current ? `目标会话：${rangeLabel(current)}。` : '目标：当前快照。'} 外部工具生成的报告不会自动发布；不含前后版本的报告须人工核对。</p>
        <div className="cross-review-row">
          <button className="btn btn-xs" disabled={!target || working || starting} onClick={() => void exchange('export')}>导出审阅包…</button>
          <select value={vendor} aria-label="导入报告厂商" onChange={(e) => setVendor(e.target.value as ReviewCliId)}>
            {Object.entries(REVIEW_CLIS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
          <button className="btn btn-xs" disabled={!target || working || starting} onClick={() => void exchange('import')}>导入报告…</button>
          <label><input type="checkbox" checked={confirmVersion} onChange={(e) => setConfirmVersion(e.target.checked)} /> 已确认无版本号的报告基于此快照</label>
        </div>
      </details>
      {notice && <p className="small" role="status">{notice}</p>}
      {error && <p role="alert" className="err small">{error}</p>}
      {shownId && !current && !error && <p role="status" className="small">正在读取审阅会话…</p>}
      {current && <ReviewResults key={current.id} session={current} active={current.snapshotKey === snapshot?.key}
        act={act} openEvidence={(f) => openEvidence(current, f)} saveNote={(f) => saveNote(current, f)} saveWiki={projectRoot ? saveWiki : undefined} />}
      {current && <ForgeDeliveryCheck key={`${repo}:${current.id}`} repo={repo} session={current} />}
    </div>}
  </details>
}

function ReviewResults({ session, active, act, openEvidence, saveNote, saveWiki }: {
  session: ReviewSession
  active: boolean
  act: (run: ReviewRun, cancel: boolean) => Promise<void>
  openEvidence: (finding: ReviewFinding) => void
  saveNote: (finding: ReviewFinding) => boolean
  saveWiki?: (finding: ReviewFinding) => Promise<void>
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
    && (!source || f.findings.some((finding) => reviewSourceKey(finding.source) === source))
    && f.findings.some((finding) => matchesCoverage(coveragePath(finding))))
  return <>
    <div className="cross-review-row cross-review-version">
      <b>{active ? '当前快照' : '历史快照'}</b><code title={`${session.beforeRef} → ${session.afterRef}`}>{rangeLabel(session)}</code>
      {session.rulesIncluded && <span className="muted small">已附带仓库规则</span>}
    </div>
    <ul className="cross-review-runs" aria-label="各方案状态">
      {session.runs.map((run) => <li key={reviewSourceKey(run.source)}>
        <div className="cross-review-row"><b>{sourceLabel(run.source)}</b><span className="cross-review-tag" role="status">{runLabel[run.status]}</span>
          <span className="cross-review-tag">{executionLabel[run.execution]}</span>
          {run.cli?.version && <span className="muted small">{run.cli.version}</span>}
          {run.binding === 'confirmed' && <span className="muted small">版本由用户确认</span>}
          <span className="muted small">{run.coveredFiles.length}/{session.totalFiles} 文件 · 第 {run.attempts} 次
            {run.reusedFiles > 0 && ` · 沿用 ${run.reusedFiles} 文件`}{run.skippedFindings > 0 && ` · ${run.skippedFindings} 条格式异常未计入`}</span>
          {run.status !== 'completed' && <button className="btn btn-xs" onClick={() => void act(run, run.status === 'running')}>
            {run.status === 'running' ? '取消本路' : '重试本路'}
          </button>}
        </div>
        {run.error && <p className="err small">{run.error}</p>}
        {run.rawOutput && <details><summary>原始 CLI 输出</summary><pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{run.rawOutput}</pre></details>}
        {run.source.pack && <details><summary>方案包来源 · {run.source.pack.revision}</summary>
          {run.source.pack.references.map(({ url, license }) => <p key={url} className="small">{url} · {license}</p>)}
        </details>}
      </li>)}
    </ul>
    <div className="cross-review-row">
      <label>发现分类 <select value={category} onChange={(e) => setCategory(e.target.value as typeof category)}>
        <option value="all">全部 · {session.findings.length}</option>
        {Object.entries(categoryLabel).map(([id, label]) => <option key={id} value={id}>{label} · {session.findings.filter((f) => f.category === id).length}</option>)}
      </select></label>
      <label>来源 <select value={source} onChange={(e) => setSource(e.target.value)}>
        <option value="">全部方案</option>
        {session.runs.map((r) => <option key={reviewSourceKey(r.source)} value={reviewSourceKey(r.source)}>{sourceLabel(r.source)}</option>)}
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
          {[...new Set(group.findings.map((finding) => session.runs.find((run) => reviewSourceKey(run.source) === reviewSourceKey(finding.source))?.execution))]
            .flatMap((execution) => execution ? [<span key={execution} className="cross-review-tag">{executionLabel[execution]}</span>] : [])}
          <b>{primary.title}</b>
        </div>
        <p>{primary.description}</p><p><b>修复建议：</b>{primary.suggestion}</p>
        <div className="cross-review-row">
          <EvidenceLink finding={primary} open={openEvidence} />
          {eligible && <button className="btn btn-xs" disabled={added.includes(group.id)} onClick={() => {
            if (saveNote(primary)) setAdded((ids) => [...ids, group.id])
          }}>{added.includes(group.id) ? '已加入待修项' : '加入待修项'}</button>}
          {primary.evidence.status === 'verified' && saveWiki && <button className="btn btn-xs" onClick={() => void saveWiki(primary)}>记录为 Wiki 草稿</button>}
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
