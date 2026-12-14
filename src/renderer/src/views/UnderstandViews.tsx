// 0.6.1 看懂改动 (summary-first flow: 全局摘要 → 影响模块 → 逐文件) and 当前架构 (C4 单侧: 系统上下文 → 容器 → 组件).
// Everything shown is computed statically from the viz analysis; AI explanation is optional. Every claim links to code.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ChangedFile, VizResult, VizScope, VizViewId, VizAIResult } from '@shared/viz'
import type { BranchInfo } from '@shared/types'
import type { ReviewFinding, ReviewSession } from '@shared/review'
import { viz, git, errMsg, crossReview } from '../api'
import { clusterChangedFiles, filterFilesByCluster, CLUSTER_KIND_LABEL, type FileCluster } from '../lib/fileClusters'
import { useApp } from '../state'
import { Icon } from '../components/Icon'
import { Spinner, usePersistentState, useToast } from '../components/ui'
import { parkViz, peekSoftViz, softParkViz } from '../lib/vizNav'
import { buildSummary, buildC4, type Evidence, type Confidence, type ChangeSummary } from '../lib/changeSummary'
import { buildReviewBrief, downloadTextFile, reviewBriefFilename } from '../lib/reviewBrief'
import { parsePatch, type PatchLine } from '../lib/patchLines'
import { fileReviewKey, isViewed, readFileReview, resolveReviewNote, reviewNoteId, saveReviewNote, setViewed, type FileReview } from '../lib/fileReview'
import { ReviewNoteEditor, ReviewNotes } from '../components/ReviewNotes'
import { CrossReviewPanel } from '../components/CrossReviewPanel'
import { WORK_PRESETS, presetStateKey, readLocal, writeLocal } from '../lib/workPresets'
import { usePresetState } from '../lib/usePresetState'

const CONF: Record<Confidence, { label: string; tip: string }> = {
  high: { label: '高', tip: '置信度高：有源码依赖或统计数据直接佐证' },
  medium: { label: '中', tip: '置信度中：基于目录命名或部分数据推断' },
  low: { label: '低', tip: '置信度低：信息不足，仅供参考' }
}
const ConfBadge = ({ c }: { c: Confidence }) => <span className={`conf conf-${c}`} title={CONF[c].tip}>置信度 {CONF[c].label}</span>
const STATUS_TXT: Record<string, string> = { added: '新增', removed: '删除', modified: '修改', moved: '移动', unchanged: '未变' }

/** Friendly state block: one icon, one sentence, at most one primary action. */
export function Empty({ icon, title, text, action, tone }: { icon: string; title: string; text?: string; action?: { label: string; onClick: () => void }; tone?: 'err' }) {
  return <div className={`us-empty ${tone ?? ''}`} data-testid="us-empty" role={tone === 'err' ? 'alert' : undefined}><span className="us-empty-ic"><Icon name={icon} size={22} /></span><b>{title}</b>{text && <p>{text}</p>}{action && <button className="btn btn-primary" onClick={action.onClick}>{action.label}</button>}</div>
}
export function Loading({ text }: { text: string }) {
  return <div className="us-loading" data-testid="us-loading" aria-live="polite"><Spinner /><span>{text}</span><div className="us-skel"><i /><i /><i /></div></div>
}

type Preview = {
  title: string
  file?: ChangedFile
  text?: string
  lines?: PatchLine[]
  anchor?: { side: 'a' | 'b'; line: number; endLine?: number }
  fullDiff?: boolean
  loading?: boolean
  error?: string
}

const DIFF_PAGE_SIZE = 300

function PreviewLines({ lines, anchor, onPage }: { lines: PatchLine[]; anchor?: Preview['anchor']; onPage?: (line: PatchLine) => void }) {
  const index = anchor ? lines.findIndex((l) => l[anchor.side] === anchor.line) : -1
  const [page, setPage] = useState(() => Math.max(0, Math.floor(index / DIFF_PAGE_SIZE)))
  const code = useRef<HTMLDivElement>(null)
  const target = useRef<HTMLDivElement>(null)
  const pages = Math.ceil(lines.length / DIFF_PAGE_SIZE)
  useEffect(() => {
    if (code.current) code.current.scrollTop = 0
    target.current?.scrollIntoView({ block: 'center', inline: 'nearest' })
  }, [page])
  const start = page * DIFF_PAGE_SIZE
  const navigate = (next: number) => {
    setPage(next)
    const line = lines.slice(next * DIFF_PAGE_SIZE, (next + 1) * DIFF_PAGE_SIZE).find((l) => l.a || l.b)
    if (line) onPage?.(line)
  }
  return <>
    <div className="us-code-legend"><span>原行</span><span>新行</span></div>
    <div className="us-code" ref={code}>{lines.slice(start, start + DIFF_PAGE_SIZE).map((l, i) => {
      const line = anchor && l[anchor.side]
      const focused = anchor && line !== undefined && anchor.line <= line && line <= (anchor.endLine ?? anchor.line)
      return <div key={start + i} ref={start + i === index ? target : undefined} className={`ln ln-${l.t}${focused ? ' ln-target' : ''}`}><span className="no">{l.b ?? ''}</span><span className="no">{l.a ?? ''}</span><span className="sign">{l.t === '@' ? '' : l.t}</span>{l.text}</div>
    })}</div>
    {pages > 1 && <nav className="us-diff-pages" aria-label="差异分页">
      <button className="btn btn-sm btn-ghost" disabled={page === 0} onClick={() => navigate(page - 1)}>上一页</button>
      <span className="small muted" aria-live="polite">{page + 1} / {pages}</span>
      <button className="btn btn-sm btn-ghost" disabled={page === pages - 1} onClick={() => navigate(page + 1)}>下一页</button>
    </nav>}
  </>
}

function PreviewPane({ p, onClose, actions, onPage }: { p: Preview; onClose: () => void; actions?: React.ReactNode; onPage?: (line: PatchLine) => void }) {
  return (
    <div className="us-preview" data-testid="us-preview">
      <div className="us-preview-h"><Icon name="file" size={13} /><b title={p.title}>{p.title}</b><div className="flex1" /><button className="btn btn-sm btn-ghost" onClick={onClose} aria-label="关闭预览">✕</button></div>
      {p.loading ? <div className="us-pad"><Spinner /> 读取代码…</div> : p.error ? <div className="us-pad err">{p.error}</div>
        : p.lines?.length ? <PreviewLines lines={p.lines} anchor={p.anchor} onPage={onPage} />
        : <pre className="us-code us-pad">{p.text || '（没有差异内容）'}</pre>}
      {actions && <div className="us-review-actions">{actions}</div>}
    </div>
  )
}

function ArchivedPreview({ preview, close }: { preview: Preview; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal() }, [])
  return <dialog ref={dialog} className="cross-review-dialog" aria-label="固定快照证据" onClose={close}>
    <PreviewPane p={preview} onClose={close} />
  </dialog>
}

function EvLinks({ ev, open }: { ev: Evidence[]; open: (e: Evidence) => void }) {
  if (!ev.length) return <span className="muted small" title="这条结论来自整体统计，没有单个文件位置">（整体统计）</span>
  return <span className="ev-links">{ev.map((e, i) => <button key={i} className="ev" onClick={() => open(e)} title={`查看代码：${e.file}${e.line ? `:${e.line}` : ''}${e.note ? ` — ${e.note}` : ''}`} data-testid="ev-link"><Icon name="file" size={11} />{e.file.split('/').pop()}{e.line ? `:${e.line}` : ''}{e.note && <i> · {e.note}</i>}</button>)}</span>
}

export function useAnalysis(repo: string | null, scope: VizScope | null, initialSnapshot?: string) {
  const [res, setRes] = useState<VizResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [prog, setProg] = useState('')
  const ctl = useRef<AbortController | null>(null)
  const pending = useRef(initialSnapshot)
  const key = JSON.stringify([repo, scope])
  const run = useCallback(async (since?: string) => {
    if (!repo || !scope) return
    ctl.current?.abort(); const c = new AbortController(); ctl.current = c
    setBusy(true); setErr(null); setProg('')
    if (!since) setRes(null)
    const snapshotId = pending.current
    pending.current = undefined
    try {
      const r = snapshotId ? await viz.resume(snapshotId, repo)
        : await viz.analyze({ repo, scope, since, hops: 2 }, (p) => { if (!c.signal.aborted) setProg(p.text) }, c.signal)
      if (!c.signal.aborted) setRes(r)
    }
    catch (e) { if (!c.signal.aborted) setErr(errMsg(e)) } finally { if (!c.signal.aborted) setBusy(false) }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void run(); return () => ctl.current?.abort() }, [run])
  const current = res && res.repo === repo && JSON.stringify(res.scope) === JSON.stringify(scope) ? res : null
  return { res: current, busy, err, prog, run, clearError: () => setErr(null) }
}

type ScopeK = VizScope['kind']

function CommitScopeForm({ scope, onApply }: {
  scope: Extract<VizScope, { kind: 'commit' | 'range' }>
  onApply: (scope: Extract<VizScope, { kind: 'commit' | 'range' }>) => void
}) {
  const [from, setFrom] = useState(scope.kind === 'range' ? scope.from : '')
  const [to, setTo] = useState(scope.kind === 'range' ? scope.to : scope.sha)
  return <form className="us-commit-scope" onSubmit={(e) => {
    e.preventDefault()
    onApply(scope.kind === 'range' ? { kind: 'range', from: from.trim(), to: to.trim() || 'HEAD' }
      : { kind: 'commit', sha: to.trim() || 'HEAD' })
  }}>
    {scope.kind === 'range' && <input value={from} onChange={(e) => setFrom(e.target.value)} placeholder="起始提交或标签" aria-label="起始提交或标签" />}
    <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="HEAD" aria-label={scope.kind === 'range' ? '结束提交或标签' : '提交或标签'} />
    <button type="submit" className="btn btn-sm" disabled={scope.kind === 'range' && !from.trim()}>应用</button>
  </form>
}

export function SummaryView() {
  const { active, setView, project, preset, reviewLink } = useApp()
  const linkedId = reviewLink?.repo === active ? reviewLink.id : undefined
  const toast = useToast()
  const key = (name: string) => presetStateKey(project?.id ?? '', preset?.id ?? 'default', active ?? '', `summary.${name}`)
  const [k, setK] = usePresetState<ScopeK>(key('scope'), preset ? WORK_PRESETS[preset.id].scope : readLocal('gitloom.summary.scope', 'working'))
  const snapshotSlot = presetStateKey(project?.id ?? '', preset?.id ?? 'default', active ?? '', 'reviewSnapshot')
  const [previous] = useState(() => active ? peekSoftViz(active, snapshotSlot) : null)
  const [commitScope, setCommitScope] = usePresetState<Extract<VizScope, { kind: 'commit' }>>(key('commit'),
    previous?.scope.kind === 'commit' ? previous.scope : { kind: 'commit', sha: 'HEAD' })
  const [rangeScope, setRangeScope] = usePresetState<Extract<VizScope, { kind: 'range' }>>(key('range'),
    previous?.scope.kind === 'range' ? previous.scope : { kind: 'range', from: '', to: 'HEAD' })
  const [base, setBase] = usePresetState(key('base'), previous?.scope.kind === 'refs' ? previous.scope.base : '')
  const [head, setHead] = usePresetState(key('head'), previous?.scope.kind === 'refs' ? previous.scope.head : '')
  const [branches, setBranches] = useState<BranchInfo[]>([])
  useEffect(() => {
    if (!active) return
    let alive = true
    git.branches(active).then((b) => {
      if (!alive) return
      setBranches(b)
      const cur = b.find((x) => x.current)?.name ?? ''
      const main = b.find((x) => !x.remote && (x.name === 'main' || x.name === 'master'))?.name ?? ''
      setHead((h) => b.some((x) => x.name === h) ? h : cur)
      setBase((v) => b.some((x) => x.name === v) ? v : (main && main !== cur ? main : b.find((x) => !x.remote && x.name !== cur)?.name ?? ''))
    }).catch(() => { if (alive) setBranches([]) })
    return () => { alive = false }
  }, [active, setHead, setBase])
  const scope: VizScope | null = useMemo(() => {
    if (k === 'working' || k === 'staged') return { kind: k }
    if (k === 'commit') return commitScope
    if (k === 'range') return rangeScope.from ? rangeScope : null
    return base && head && base !== head ? { kind: 'refs', base, head } : null
  }, [k, base, head, commitScope, rangeScope])
  const initialSnapshot = previous && previous.repo === active && !previous.filter && JSON.stringify(previous.scope) === JSON.stringify(scope) ? previous.snapshotId : undefined
  const { res, busy, err, prog, run, clearError } = useAnalysis(active, scope, initialSnapshot)
  const reviewKey = active && scope ? fileReviewKey(active, scope) : null
  const [reviewVersion, refreshReview] = useState(0)
  const review = useMemo(() => readFileReview(reviewKey), [reviewKey, reviewVersion])
  const updateReview = (update: (current: FileReview) => FileReview, key = reviewKey) => {
    if (!key) return false
    try {
      const next = update(readFileReview(key))
      localStorage.setItem(key, JSON.stringify(next))
      refreshReview((v) => v + 1)
      return true
    } catch {
      toast('err', '无法保存本地审阅记录')
      return false
    }
  }
  useEffect(() => {
    if (active && scope && res) softParkViz({ repo: active, scope, snapshotId: res.id }, snapshotSlot)
  }, [active, res, scope, snapshotSlot])
  const sum: ChangeSummary | null = useMemo(() => (res ? buildSummary(res) : null), [res])
  const fileByPath = useMemo(() => new Map(res?.files.map((f) => [f.path, f])), [res])
  const fileByRevision = useMemo(() => new Map(res?.files.map((f) => [f.revision, f])), [res])
  const viewedPaths = res?.files.filter((f) => isViewed(review, f)).map((f) => f.path) ?? []
  const [onlyUnread, setOnlyUnread] = usePresetState(key('unread'), preset ? WORK_PRESETS[preset.id].onlyUnread : false)
  const [fileSearch, setFileSearch] = usePresetState(key('filter'), '')
  const positionKey = key(`position.${JSON.stringify(scope)}`)
  const restoredPosition = useRef('')
  const [pv, setPv] = useState<Preview | null>(null)
  const previewRequest = useRef(0)
  const [archived, setArchived] = useState<{ repo: string; preview: Preview } | null>(null)
  const archiveRequest = useRef(0)
  const aiRequest = useRef<AbortController | null>(null)
  const [ai, setAi] = useState<{ running: boolean; text?: string; result?: VizAIResult; error?: string }>({ running: false })
  const [modSel, setModSel] = useState<string | null>(null)
  const [clusterSel, setClusterSel] = useState<string | null>(null)
  const [clusters, setClusters] = useState<FileCluster[]>([])
  const [authorsBusy, setAuthorsBusy] = useState(false)
  const impactPaths = useMemo(() => new Set(res?.impact.nodes.map((n) => n.id)), [res])
  useEffect(() => {
    setAi({ running: false }); setPv(null); setModSel(null); setClusterSel(null); setClusters([])
    return () => { previewRequest.current++; aiRequest.current?.abort() }
  }, [res])

  const openFile = useCallback(async (e: Evidence) => {
    if (!res) return
    const request = ++previewRequest.current
    const show = (p: Preview) => { if (previewRequest.current === request) setPv(p) }
    const f = (e.side === 'before' && res.files.find((x) => x.oldPath === e.file)) || fileByPath.get(e.file)
    const side = e.side ?? (f?.status === 'D' ? 'before' : 'after')
    if (f) writeLocal(positionKey, { file: f.path, revision: f.revision, line: e.line, side })
    const anchor = e.line ? { side: side === 'before' ? 'b' as const : 'a' as const, line: e.line } : undefined
    const title = e.line ? `${e.file}:${e.line}（${side === 'before' ? '改动前' : '改动后'}）`
      : f?.oldPath ? `${f.oldPath} → ${f.path}` : e.file
    show({ title, file: f, loading: true })
    try {
      if (f) {
        const text = await viz.patch(res.id, f.path, f.oldPath, true)
        const lines = parsePatch(text)
        if (!anchor || lines.some((l) => l[anchor.side] === anchor.line)) {
          show({ title, file: f, lines, text: lines.length ? undefined : text, anchor, fullDiff: true })
          return
        }
      }
      const line = e.line ?? 1
      const file = side === 'before' ? f?.oldPath ?? e.file : f?.path ?? e.file
      const s = await viz.snippet(res.id, { [side]: { file, line: Math.max(1, line - 4), endLine: line + 16 } })
      show({ title, file: f, anchor, lines: s.lines.map((l) => ({ ...l, t: ' ' })) })
    } catch (x) { show({ title, file: f, error: errMsg(x) }) }
  }, [res, fileByPath, positionKey])
  useEffect(() => {
    if (!res || restoredPosition.current === positionKey) return
    restoredPosition.current = positionKey
    const saved = readLocal<{ file: string; revision: string; line?: number; side?: Evidence['side'] } | null>(positionKey, null)
    const file = saved && fileByPath.get(saved.file)
    if (!saved || !file) return
    const same = saved.revision === file.revision
    if (same && saved.side === 'before') void openFile({ file: file.oldPath ?? file.path, line: saved.line, side: 'before' })
    else void openFile({ file: file.path, line: same ? saved.line : undefined })
  }, [res, fileByPath, openFile, positionKey])
  const closeArchived = () => { archiveRequest.current++; setArchived(null) }
  const openArchived = async (sessionId: string, findingId: string, path: string, side: 'before' | 'after', start: number, end: number, ref: string) => {
    if (!active) return
    const req = ++archiveRequest.current
    const anchor = { side: side === 'before' ? 'b' as const : 'a' as const, line: start, endLine: end }
    const title = `${path}:${start}${end === start ? '' : `–${end}`} · ${side === 'before' ? '改动前' : '改动后'} ${ref.slice(0, 8)}`
    setArchived({ repo: active, preview: { title, loading: true } })
    try {
      const patch = await crossReview.evidence(active, sessionId, findingId)
      if (req === archiveRequest.current) setArchived({ repo: active, preview: { title, anchor, lines: parsePatch(patch) } })
    } catch (e) {
      if (req === archiveRequest.current) setArchived({ repo: active, preview: { title, error: errMsg(e) } })
    }
  }
  const saveCrossNote = (session: ReviewSession, finding: ReviewFinding) => {
    const { evidence } = finding
    const revision = evidence.version.fileRevision
    if (!active || evidence.status !== 'verified' || !revision) return false
    const saved = updateReview((current) => saveReviewNote(current, {
      id: `${session.id}:${finding.id}`, revision, path: evidence.file, side: evidence.side, line: evidence.startLine,
      origin: { sessionId: session.id, findingId: finding.id, endLine: evidence.endLine },
      beforeRef: session.beforeRef, afterRef: session.afterRef,
      text: `${finding.title}\n${finding.description}\n修复建议：${finding.suggestion}\n来源：${finding.source.profileName} / ${finding.source.model}`
    }), fileReviewKey(active, session.scope))
    if (saved) toast('ok', '已加入该审阅范围的待修项')
    return saved
  }
  const deep = (tab: VizViewId, focusPath?: string) => {
    if (!res) return
    parkViz({ repo: res.repo, scope: res.scope, snapshotId: res.id, tab, focusPath }, snapshotSlot)
    setView('viz')
  }
  const openViz = () => deep(res?.tour?.groups.length ? 'tour' : 'map')
  const exportBrief = async (mode: 'download' | 'copy') => {
    if (!sum || !active) return
    if (!res) return
    const scopeLabel = `${res.beforeLabel} → ${res.afterLabel}`
    const md = buildReviewBrief(sum, {
      repoName: active.split(/[\\/]/).pop(),
      scopeLabel,
      review: { beforeRef: res.beforeRef, afterRef: res.afterRef, viewedPaths, notes: review.notes }
    })
    if (mode === 'copy') {
      try { await navigator.clipboard.writeText(md); toast('ok', '已复制审阅一页纸') }
      catch { toast('err', '复制失败') }
      return
    }
    downloadTextFile(reviewBriefFilename(active.split(/[\\/]/).pop()), md)
    toast('ok', '已下载审阅一页纸（Markdown）')
  }
  const runAI = async () => {
    if (!res) return
    aiRequest.current?.abort()
    const c = new AbortController()
    aiRequest.current = c
    setAi({ running: true })
    try {
      const r = await viz.ai(res.id, (p) => {
        if (!c.signal.aborted) setAi((a) => ({ ...a, text: p.text }))
      }, c.signal)
      if (!c.signal.aborted) setAi({ running: false, result: r })
    } catch (x) { if (!c.signal.aborted) setAi({ running: false, error: errMsg(x) }) }
  }
  const files = sum ? (modSel ? sum.files.filter((f) => f.module === modSel) : sum.files) : []
  useEffect(() => {
    if (!res || !sum?.files.length) { setClusters([]); setAuthorsBusy(false); return }
    let cancelled = false
    const paths = sum.files.map((f) => f.path)
    const range = res.scope.kind === 'refs'
      ? `${res.beforeRef}..${res.afterRef}`
      : res.since?.headRef ?? (res.capturedAt ? res.beforeRef : res.afterRef)
    setAuthorsBusy(true)
    void git.fileAuthors(res.repo, paths, { range, max: 100 }).then((rows) => {
      if (cancelled) return
      const byPath = new Map(rows.map((r) => [r.path.replace(/\\/g, '/'), r]))
      const input = paths.map((path) => {
        const r = byPath.get(path.replace(/\\/g, '/'))
        return { path, author: r?.author, subjects: r?.subject ? [r.subject] : undefined }
      })
      setClusters(clusterChangedFiles(input))
    }).catch(() => {
      if (!cancelled) setClusters(clusterChangedFiles(paths.map((path) => ({ path }))))
    }).finally(() => { if (!cancelled) setAuthorsBusy(false) })
    return () => { cancelled = true }
  }, [res, sum])
  const clusteredFiles = filterFilesByCluster(files, clusters, clusterSel)
  const query = fileSearch.trim().toLowerCase()
  const matchingFiles = clusteredFiles.filter((f) => [f.path, f.oldPath].some((path) => path?.toLowerCase().includes(query)))
  const shownFiles = onlyUnread ? matchingFiles.filter((f) => !isViewed(review, fileByPath.get(f.path))) : matchingFiles
  const currentIndex = matchingFiles.findIndex((f) => f.path === pv?.file?.path)
  const rotated = [...matchingFiles.slice(currentIndex + 1), ...matchingFiles.slice(0, Math.max(0, currentIndex))]
  const nextFile = rotated.find((f) => !isViewed(review, fileByPath.get(f.path)))
  const openNext = nextFile ? () => void openFile({ file: nextFile.path }) : undefined
  const noteFor = pv?.file?.revision ? review.notes.find((n) => !n.id && n.revision === pv.file?.revision) : undefined
  const canUseSummary = !!sum && !busy && !err
  const draftFile = pv?.file
  const revision = draftFile?.revision

  return (
    <div className="us-root" data-testid="summary-view">
      <div className="us-bar">
        <div className="seg" role="tablist" title="选择要看懂的改动范围">
          {([['working', '工作区改动', '包含暂存、未暂存及未跟踪文件，和 HEAD 比较'], ['staged', '暂存区', '只比较已暂存的内容与 HEAD'], ['commit', '单次提交', '查看指定提交相对于其第一父提交的改动'], ['range', '提交范围', '查看两个提交或标签之间的差异'], ['refs', '比较分支', '从共同祖先到对比分支的差异']] as const).map(([id, l, t]) =>
            <button key={id} role="tab" aria-selected={k === id} className={k === id ? 'on' : ''} onClick={() => setK(id)} title={t} data-testid={`us-scope-${id}`}>{l}</button>)}
        </div>
        {k === 'commit' && <CommitScopeForm key="commit" scope={commitScope} onApply={(s) => { if (s.kind === 'commit') setCommitScope(s) }} />}
        {k === 'range' && <CommitScopeForm key="range" scope={rangeScope} onApply={(s) => { if (s.kind === 'range') setRangeScope(s) }} />}
        {k === 'refs' && <>
          <select value={base} onChange={(e) => setBase(e.target.value)} title="基准分支（改动之前）" data-testid="us-base">{branches.map((b) => <option key={b.fullRef} value={b.name}>{b.name}</option>)}</select>
          <span className="muted">→</span>
          <select value={head} onChange={(e) => setHead(e.target.value)} title="对比分支（改动之后）" data-testid="us-head">{branches.map((b) => <option key={b.fullRef} value={b.name}>{b.name}</option>)}</select>
        </>}
        <button className="btn btn-sm btn-ghost" onClick={() => void run()} disabled={busy || !scope} title={res?.since ? '重新读取当前改动并与 HEAD 比较' : '重新读取 Git 并生成新的审阅快照'} aria-label={res?.since ? '查看完整改动' : '刷新审阅快照'}><Icon name="fetch" size={13} />{res?.since && '查看完整改动'}</button>
        {res?.capturedAt && <button className="btn btn-sm" onClick={() => void run(res.id)} disabled={busy} title="将当前文件与本次审阅的快照比较" data-testid="us-review-new"><Icon name="compare" size={13} />只看新改动</button>}
        <div className="flex1" />
        <div className="us-deep" role="group" aria-label="打开可视化与导出">
        <button className="btn btn-sm btn-primary" onClick={openViz} disabled={!canUseSummary || !sum?.stats.files} title="沿用当前审阅快照" data-testid="us-open-viz"><Icon name="tour" size={13} /><span className="lbl">{res?.tour?.groups.length ? '按路线读代码' : '在地图中看改动'}</span></button>
        <button className="btn btn-sm" onClick={() => void exportBrief('download')} disabled={!canUseSummary} title="导出范围、风险、审阅进度和待修项（Markdown）" data-testid="us-export-brief"><Icon name="file" size={13} /><span className="lbl">导出审阅一页纸</span></button>
        <button className="btn btn-sm btn-ghost" onClick={() => void exportBrief('copy')} disabled={!canUseSummary} title="复制审阅一页纸到剪贴板" data-testid="us-copy-brief">复制一页纸</button>
        </div>
      </div>
      {active && <CrossReviewPanel key={JSON.stringify([active, linkedId])} repo={active} linkedId={linkedId} projectRoot={project?.root} snapshot={canUseSummary ? res : null} saveNote={saveCrossNote}
        openEvidence={(session, { id, evidence }) => void openArchived(session.id, id, evidence.file, evidence.side,
          evidence.startLine, evidence.endLine, evidence.version.object)} />}
      {archived && archived.repo === active && <ArchivedPreview preview={archived.preview} close={closeArchived} />}
      {!!review.notes.length && <ReviewNotes notes={review.notes}
        open={(n) => {
          if (n.origin && n.side && n.line) {
            const { sessionId, findingId, endLine } = n.origin
            const ref = n.side === 'before' ? n.beforeRef : n.afterRef
            return () => void openArchived(sessionId, findingId, n.path, n.side!, n.line!, endLine, ref)
          }
          const file = canUseSummary ? fileByRevision.get(n.revision) : undefined
          if (!file) return
          const path = n.side === 'before' ? file.oldPath ?? file.path : file.path
          return () => void openFile({ file: path, line: n.line, side: n.side })
        }}
        resolve={(n) => updateReview((current) => resolveReviewNote(current, reviewNoteId(n)))} />}
      {!active ? <Empty icon="repo" title="还没有选择仓库" text="在左侧选择一个仓库，这里会用三步讲清楚它改了什么。" />
        : !scope ? (k === 'range'
          ? <Empty icon="compare" title="指定提交范围" text="输入起始提交或标签。结束提交默认为 HEAD。" />
          : <Empty icon="branch" title="选两个不同的分支" text="选择基准分支和要审阅的分支。" />)
        : busy ? <Loading text={`正在分析改动… ${prog}`} />
        : err ? <Empty icon="warn" tone="err" title="分析失败" text={err} action={res ? { label: '返回上次快照', onClick: clearError } : { label: '重试', onClick: () => void run() }} />
        : res?.since && !sum?.stats.files ? <Empty icon="ok" title="自上次快照起没有新改动" text={`${res.beforeLabel} → ${res.afterLabel}`} />
        : sum && sum.stats.files === 0 ? <Empty icon="ok" title={k === 'working' ? '工作区很干净' : k === 'staged' ? '暂存区没有改动' : '这里没有改动'} text={k === 'working' ? undefined : k === 'staged' ? '切换到工作区查看未暂存的内容。' : '两侧内容相同。'} action={k === 'working'
          ? { label: '看最新提交', onClick: () => { setCommitScope({ kind: 'commit', sha: 'HEAD' }); setK('commit') } }
          : { label: '看工作区改动', onClick: () => setK('working') }} />
        : sum && res && (
          <div className="us-body">
            <div className="us-main">
              <section className="us-card" data-testid="us-global">
                <h3 title="整体统计，全部由静态分析得出">{res.since ? '自上次快照起的改动' : '全局摘要'}</h3>
                <div className="muted small" title={res.capturedAt ? new Date(res.capturedAt).toLocaleString() : undefined}>{res.beforeLabel} → {res.afterLabel}</div>
                <p className="us-headline" data-testid="us-headline">{sum.headline.text} <ConfBadge c={sum.headline.confidence} /></p>
                <div className="us-stats">
                  <span title="改动的文件数"><b>{sum.stats.files}</b> 文件</span>
                  <span title="新增 / 删除的行数"><b className="ad">+{sum.stats.add}</b> <b className="rm">−{sum.stats.del}</b> 行</span>
                  <span title="新增 / 删除 / 修改的函数"><b>{sum.stats.fnAdded}/{sum.stats.fnRemoved}/{sum.stats.fnModified}</b> 函数 增/删/改</span>
                  <span title="新增或删除的模块间依赖"><b>{sum.stats.depsChanged}</b> 依赖变化</span>
                  <span title="涉及的模块（组件）"><b>{sum.stats.modules}</b> 模块</span>
                  <span title="没有改、但引用了被改文件、可能受影响的文件"><b>{sum.stats.affectedFiles}</b> 间接受影响</span>
                </div>
                <div className="us-sub"><span className="muted small">依据：</span><EvLinks ev={sum.headline.evidence} open={openFile} /></div>
                <div className="us-h4row"><h4 title="根据文件引用关系、改动规模和类型推断的风险，每条都列出依据文件">风险提示 <span className="muted small">{sum.risks.length} 条</span></h4>
                  <span className="us-legend" data-testid="us-legend" title="风险等级 = 出问题的后果；置信度 = 这条结论有多大把握">
                    <span><i className="lvl lvl-高">高</i>可能直接出错</span><span><i className="lvl lvl-中">中</i>需要重点看</span><span><i className="lvl lvl-低">低</i>留意即可</span>
                    <span className="sep" /><span>置信度：结论有多大把握</span>
                  </span></div>
                {sum.risks.length === 0 ? <div className="muted" data-testid="us-norisk">没有发现明显风险。</div> : (
                  <ul className="us-risks" data-testid="us-risks" aria-label="风险提示">
                    {sum.risks.map((r) => <li key={r.id} data-risk={r.id}><span className={`lvl lvl-${r.level}`} title={`风险等级：${r.level}`}>{r.level}</span><b>{r.title}</b> <ConfBadge c={r.confidence} /><div className="muted small">{r.detail}</div><EvLinks ev={r.evidence} open={openFile} /></li>)}
                  </ul>)}
                <div className="us-ai">
                  {ai.result ? <div data-testid="us-ai-result"><b>AI 解释：</b>{ai.result.headline} {ai.result.risk && <span className={`lvl lvl-${ai.result.risk === 'high' ? '高' : ai.result.risk === 'medium' ? '中' : '低'}`}>{ai.result.risk === 'high' ? '高风险' : ai.result.risk === 'medium' ? '中风险' : '低风险'}</span>}<div className="muted small">AI 生成，仅供参考；以上静态结论不依赖 AI。</div></div>
                    : <button className="btn btn-sm" onClick={() => void runAI()} disabled={ai.running} title="可选：让 AI 用一句话解释这次改动的意图与风险（使用「设置 → AI 模型」）" data-testid="us-ai"><Icon name="wand" size={13} />{ai.running ? ' AI 解释中…' : ' AI 解释（可选）'}</button>}
                  {ai.error && <div className="err small">{ai.error}</div>}
                </div>
              </section>
              <section className="us-card" data-testid="us-modules">
                <h3 title="按架构组件归类的改动；点击只看该模块的文件">影响模块 <span className="muted small">{sum.modules.length} 个</span></h3>
                <div className="us-mods">
                  {sum.modules.map((m) => <button key={m.id} className={`us-mod st-${m.status}${modSel === m.id ? ' on' : ''}`} onClick={() => setModSel(modSel === m.id ? null : m.id)} title={`${m.layer} / ${m.name}：${STATUS_TXT[m.status]}，改了 ${m.changed} 个文件${m.blast ? `，最大影响面 ${m.blast}` : ''}。点击筛选下方文件`} data-testid="us-mod">
                    <span className="layer">{m.layer}</span><b>{m.name}</b><span className="muted small">{STATUS_TXT[m.status]} · {m.changed} 文件{m.blast ? ` · 影响 ${m.blast}` : ''}</span></button>)}
                  {!sum.modules.length && <span className="muted">没有可归类的模块（可能只改了文档或配置）。</span>}
                </div>
              </section>
              <section className="us-card" data-testid="us-files">
                <h3 title="按影响面从大到小排列；点击查看改动内容">逐文件审阅 <span className="muted small">{shownFiles.length} 个{modSel && <> · <button className="link" onClick={() => setModSel(null)}>清除模块筛选</button></>}{clusterSel && <> · <button className="link" onClick={() => setClusterSel(null)} data-testid="us-cluster-clear">清除聚类筛选</button></>}</span></h3>
                <div className="us-review-bar">
                  <span role="status">已读 {viewedPaths.length} / {sum.stats.files}</span>
                  <progress aria-label="审阅进度" value={viewedPaths.length} max={sum.stats.files} />
                  <input type="search" value={fileSearch} onChange={(e) => setFileSearch(e.target.value)} placeholder="筛选文件路径" aria-label="筛选文件路径" />
                  <label><input type="checkbox" checked={onlyUnread} onChange={(e) => setOnlyUnread(e.target.checked)} /> 只看未读</label>
                  <button className="btn btn-sm" disabled={!openNext} onClick={openNext}>下一未读</button>
                </div>
                <div className="us-clusters" data-testid="us-clusters" title="按目录 / 作者 / AI 痕迹把改动文件归组，点击可筛选下方列表">
                  <span className="muted small">改动聚类{authorsBusy ? '（识别作者中…）' : ''}：</span>
                  {!clusters.length && <span className="muted small">暂无</span>}
                  {clusters.map((c) => (
                    <button key={c.id} type="button" className={`us-cluster kind-${c.kind}${clusterSel === c.id ? ' on' : ''}`}
                      data-testid="us-cluster" data-cluster-kind={c.kind} data-cluster-id={c.id}
                      title={c.tip} onClick={() => setClusterSel(clusterSel === c.id ? null : c.id)}>
                      <em className="us-cluster-kind">{CLUSTER_KIND_LABEL[c.kind]}</em>
                      <b>{c.label}</b>
                      <span className="muted small">{c.count}</span>
                    </button>
                  ))}
                </div>
                {shownFiles.length ? <table className="us-table"><thead><tr><th>文件</th><th title="新增/删除/修改/移动">状态</th><th className="num" title="新增与删除的行数">行</th><th className="num" title="函数 新增/删除/修改">函数</th><th className="num" title="直接或间接引用此文件的文件数">影响面</th><th /></tr></thead>
                  <tbody>{shownFiles.map((f) => <tr key={f.path} data-testid="us-file" className={pv?.file?.path === f.path ? 'us-file-active' : undefined}>
                    <td><button className="link" onClick={() => void openFile({ file: f.path })} title="查看这个文件的改动" aria-current={pv?.file?.path === f.path ? 'true' : undefined}>{f.path}</button>{isViewed(review, fileByPath.get(f.path)) && <span className="us-file-viewed small">已读</span>}{f.hub && <span className="us-hot" title="热点文件：被很多文件引用，改动影响面大">热点</span>}</td>
                    <td className="nw"><span className={`us-st st-${f.status}`}>{STATUS_TXT[f.status]}</span></td><td className="num"><b className="ad">+{f.add}</b> <b className="rm">−{f.del}</b></td>
                    <td className="num">{f.fns ? `${f.fns[0]}/${f.fns[1]}/${f.fns[2]}` : '—'}</td><td className="num">{f.blast || '—'}</td>
                    <td>{impactPaths.has(`p:${f.path}`) && <button className="btn btn-xs btn-ghost" onClick={() => deep('impact', f.path)} title="查看引用这个文件的代码">影响图</button>}</td></tr>)}</tbody></table>
                  : <p className="muted small">{onlyUnread && matchingFiles.length ? '筛选范围内没有未读文件。' : '没有符合筛选条件的文件。'}</p>}
              </section>
            </div>
            {pv && <PreviewPane key={previewRequest.current} p={pv} onClose={() => { previewRequest.current++; setPv(null); writeLocal(positionKey, null) }}
              onPage={(line) => {
                if (pv.file) writeLocal(positionKey, { file: pv.file.path, revision: pv.file.revision, line: line.a ?? line.b, side: line.a ? 'after' : 'before' })
              }}
              actions={draftFile && revision && !pv.loading && !pv.error && <>
                <div className="us-review-buttons">
                  {pv.fullDiff
                    ? <button className="btn btn-sm" onClick={() => updateReview((current) => setViewed(current, revision, !isViewed(current, draftFile)))}>
                      {isViewed(review, draftFile) ? '撤销已读' : '标记已读'}
                    </button>
                    : <button className="btn btn-sm" onClick={() => void openFile({ file: draftFile.path })}>查看文件差异</button>}
                  <button className="btn btn-sm btn-ghost" disabled={!openNext} onClick={openNext}>下一未读</button>
                </div>
                <ReviewNoteEditor note={noteFor} save={(text) => updateReview((current) => saveReviewNote(current, {
                  revision, path: pv.anchor?.side === 'b' ? draftFile.oldPath ?? draftFile.path : draftFile.path,
                  beforeRef: res.beforeRef, afterRef: res.afterRef,
                  side: pv.anchor?.side === 'b' ? 'before' : pv.anchor ? 'after' : undefined,
                  line: pv.anchor?.line,
                  ...noteFor,
                  text
                }))} />
              </>} />}
          </div>)}
    </div>
  )
}

export function ArchitectureView() {
  const { active, project } = useApp()
  const scope = useMemo<VizScope>(() => ({ kind: 'commit', sha: 'HEAD' }), [])
  const { res, busy, err, prog, run } = useAnalysis(active, scope)
  const repoName = active?.split(/[\\/]/).pop() ?? ''
  const c4 = useMemo(() => (res ? buildC4(res, repoName) : null), [res, repoName])
  const [level, setLevel] = usePersistentState<1 | 2 | 3>('gitloom.c4.level', 3)
  const [pv, setPv] = useState<Preview | null>(null)
  const open = async (e: Evidence) => {
    if (!res) return
    setPv({ title: e.file, loading: true })
    try { const s = await viz.snippet(res.id, { after: { file: e.file, line: e.line ?? 1, endLine: (e.line ?? 1) + 40 } }); setPv({ title: `${e.file}:${e.line ?? 1}`, lines: s.lines }) } catch (x) { setPv({ title: e.file, error: errMsg(x) }) }
  }
  void project
  return (
    <div className="us-root" data-testid="arch-view">
      <div className="us-bar">
        <b title="当前代码（最新提交）的架构，单侧，不做前后对比">当前架构</b><span className="muted small" title="C4 是常用的分层架构描述法：系统 → 容器 → 组件">C4 · 最新提交</span>
        <nav className="c4-crumb" aria-label="C4 层级" title="C4 三级：由粗到细，点击切换显示到哪一级">
          {([[1, '系统上下文', '整个系统与外部依赖', c4 ? c4.system.name : ''], [2, '容器', '按分层（界面/服务/基础设施…）', c4 ? `${c4.containers.length} 层` : ''], [3, '组件', '每层里的模块及其依赖', c4 ? `${c4.containers.reduce((n, c) => n + c.components.length, 0)} 个` : '']] as const).map(([l, t, tip, n], i) =>
            <React.Fragment key={l}>{i > 0 && <Icon name="chevron" size={12} className="c4-sep" />}<button className={`${level === l ? 'on' : ''} ${level > l ? 'past' : ''}`} aria-current={level === l ? 'step' : undefined} onClick={() => setLevel(l)} title={tip} data-testid={`c4-level-${l}`}><span className="c4-n">{l}</span>{t}{n && <em>{n}</em>}</button></React.Fragment>)}
        </nav>
        <div className="flex1" />
        <button className="btn btn-sm btn-ghost" onClick={() => void run()} disabled={busy} title="重新分析" aria-label="重新分析"><Icon name="fetch" size={13} /></button>
      </div>
      {!active ? <Empty icon="repo" title="还没有选择仓库" text="在左侧选择一个仓库，这里会画出它现在的分层架构，每一项都附源码位置。" /> : busy ? <Loading text={`正在分析当前代码… ${prog}`} /> : err ? <Empty icon="warn" tone="err" title="分析失败" text={err} action={{ label: '重试', onClick: () => void run() }} /> : c4 && (
        <div className="us-body"><div className="us-main">
          <div className="c4-legend" data-testid="c4-legend">
            <span title="C4 第 1 级"><i className="c4-sw sys" />系统</span><span title="系统调用的外部服务"><i className="c4-sw ext" />外部系统</span><span title="C4 第 2 级：分层"><i className="c4-sw cont" />容器（分层）</span>
            <span className="sep" /><span className="conf conf-high" title={CONF.high.tip}>高</span><span className="conf conf-medium" title={CONF.medium.tip}>中</span><span className="conf conf-low" title={CONF.low.tip}>低</span><span className="muted">置信度</span>
            <span className="sep" /><span className="muted"><Icon name="file" size={11} /> 点击文件名查看源码依据</span>
          </div>
          <section className="us-card c4-l1" data-testid="c4-l1">
            <h3 title="C4 第 1 级：系统作为一个整体，以及它调用的外部系统">1. 系统上下文</h3>
            <div className="c4-sys"><div className="c4-box sys"><b>{c4.system.name}</b><span className="muted small">{c4.system.files} 个文件 · {c4.system.langs.join(' / ') || '—'}{c4.system.routes ? ` · ${c4.system.routes} 个接口` : ''}</span></div>
              {c4.externals.length > 0 && <><span className="c4-arrow">→</span><div className="c4-ext">{c4.externals.map((x) => <div key={x.name} className="c4-box ext" title="外部系统（由调用时序推断）"><b>{x.name}</b><EvLinks ev={x.evidence} open={open} /></div>)}</div></>}
            </div>
          </section>
          {level >= 2 && <section className="us-card" data-testid="c4-l2">
            <h3 title="C4 第 2 级：系统内部的分层（容器）">2. 容器（分层）</h3>
            <div className="c4-containers">{c4.containers.map((c) => <button key={c.id} className="c4-box cont" data-testid="c4-container" title={`查看「${c.name}」里的组件`} onClick={() => { setLevel(3); setTimeout(() => document.getElementById(`c4g-${c.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60) }}><b>{c.name}</b><span className="muted small">{c.components.length} 个组件</span><ConfBadge c={c.confidence} /></button>)}</div>
          </section>}
          {level >= 3 && <section className="us-card" data-testid="c4-l3">
            <h3 title="C4 第 3 级：每层里的组件、它依赖谁，以及源码依据">3. 组件</h3>
            {c4.containers.map((c) => <div key={c.id} className="c4-group" id={`c4g-${c.id}`}><h4>{c.name} <span className="muted small">{c.components.length} 个组件</span></h4>
              <table className="us-table c4-table"><colgroup><col className="w-name" /><col className="w-n" /><col /><col className="w-n" /><col className="w-ev" /><col className="w-conf" /></colgroup><thead><tr><th>组件</th><th className="num">文件</th><th title="这个组件 import 了哪些组件（次数）">依赖</th><th className="num" title="有多少组件依赖它">被依赖</th><th title="源码位置：组件内被引用最多的文件">依据</th><th>置信度</th></tr></thead>
                <tbody>{c.components.map((m) => <tr key={m.id} data-testid="c4-comp"><td><b>{m.name}</b></td><td className="num">{m.files}</td><td className="small">{m.dependsOn.map((d) => `${d.name}×${d.count}`).join('、') || '—'}</td><td className="num">{m.usedBy || '—'}</td><td><EvLinks ev={m.evidence} open={open} /></td><td><ConfBadge c={m.confidence} /></td></tr>)}</tbody></table></div>)}
          </section>}
          <div className="muted small c4-notes">{c4.notes.map((n) => <div key={n}>· {n}</div>)}</div>
        </div>{pv && <PreviewPane p={pv} onClose={() => setPv(null)} />}</div>)}
    </div>
  )
}
