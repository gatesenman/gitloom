// Side panel for a clicked node / message: what it is, where it lives on both sides, the code diff snippet,
// its changed relations, and 打开差异 (full-file Monaco diff).
import React, { useEffect, useState } from 'react'
import { SafeDiffEditor as DiffEditor } from '../SafeDiffEditor'
import type { ChangedFile, GNode, GEdge, SeqItem, Loc } from '@shared/viz'
import { viz, errMsg } from '../../api'
import { useApp } from '../../state'
import { Icon } from '../Icon'
import { Spinner } from '../ui'
import { STATUS_LABEL, STATUS_SIGN } from '../../lib/vizGraph'
import { parsePatch, type PatchLine } from '../../lib/patchLines'

type Msg = Extract<SeqItem, { t: 'msg' }>
export type VizSel = { type: 'node'; n: GNode; edges: GEdge[] } | { type: 'msg'; m: Msg; path: string }
type DiffLocation = { before?: string; after?: string; anchor?: { side: 'before' | 'after'; line: number } }

const KIND: Record<string, string> = { file: '文件', folder: '文件夹', function: '函数', method: '方法', class: '类', interface: '接口', type: '类型', enum: '枚举', struct: '结构体', trait: 'Trait', object: '对象', record: 'Record', route: '路由', event: '事件', external: '外部依赖', component: '组件', layer: '层', cluster: '折叠的分组', step: '语句', decision: '判断', loop: '循环', try: '异常处理', return: '返回', throw: '抛出', io: '输入输出', state: '状态', start: '开始', end: '结束', initial: '初始状态' }
const REL: Record<string, string> = { import: '导入', call: '调用', extends: '继承', implements: '实现', uses: '使用', flow: '流向', transition: '迁移', depends: '依赖', event: '事件', contains: '包含' }

const langOf = (f: string) => ({ ts: 'typescript', tsx: 'typescript', js: 'javascript', jsx: 'javascript', mjs: 'javascript', cjs: 'javascript', py: 'python', java: 'java', go: 'go', rs: 'rust', cs: 'csharp', kt: 'kotlin', kts: 'kotlin', json: 'json', css: 'css', md: 'markdown', c: 'c', h: 'c', cpp: 'cpp', rb: 'ruby', php: 'php', swift: 'swift' } as Record<string, string>)[f.split('.').pop() ?? ''] ?? 'plaintext'

export function NodePanel({ sel, resultId, impactFiles, onClose, onPick, onFocus }: { sel: VizSel; resultId: string; impactFiles?: ChangedFile[]; onClose: () => void; onPick?: (id: string) => void; onFocus?: (id: string) => void }) {
  const [lines, setLines] = useState<PatchLine[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [diff, setDiff] = useState<DiffLocation | null>(null)
  const n = sel.type === 'node' ? sel.n : null
  const before: Loc | undefined = n ? n.before : sel.type === 'msg' && sel.m.site?.side === 'before' ? sel.m.site : undefined
  const after: Loc | undefined = n ? n.after : sel.type === 'msg' && sel.m.site?.side === 'after' ? sel.m.site : undefined
  const isFile = !!n && (n.kind === 'file' || (n.id.startsWith('p:') && !n.before?.endLine && !n.after?.endLine))
  useEffect(() => {
    let alive = true
    setLines(null); setErr(null)
    if (!before && !after) { setLines([]); return }
    const short = !!n && ['step', 'decision', 'loop', 'try', 'return', 'throw', 'io', 'state'].includes(n.kind)
    const rng = (l?: Loc) => (l ? { file: l.file, line: l.line, endLine: l.endLine ?? l.line + (short || sel.type === 'msg' ? 4 : 30) } : undefined)
    const p = isFile
      ? viz.patch(resultId, (after ?? before)!.file, before && after && before.file !== after.file ? before.file : undefined).then((t) => parsePatch(t).slice(0, 600))
      : viz.snippet(resultId, { before: rng(before), after: rng(after) }).then((r) => r.lines)
    p.then((l) => alive && setLines(l)).catch((e) => alive && setErr(errMsg(e)))
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultId, sel])
  const status = n ? n.status : sel.type === 'msg' ? sel.m.status : 'unchanged'
  const title = n ? n.label : sel.type === 'msg' ? sel.m.label : ''
  const relations = (sel.type === 'node' ? sel.edges : []).filter((e) => impactFiles || e.status !== 'unchanged')
  const openLocation = (side: 'before' | 'after') => {
    const line = (side === 'before' ? before : after)?.line
    setDiff({ before: before?.file, after: after?.file, anchor: line ? { side, line } : undefined })
  }
  const openReference = ({ file, line, side }: NonNullable<GEdge['site']>) => {
    const change = impactFiles?.find((f) => (side === 'before' ? f.oldPath ?? f.path : f.path) === file)
    setDiff({
      before: change?.status === 'A' ? undefined : change?.oldPath ?? file,
      after: change?.status === 'D' ? undefined : change?.path ?? file,
      anchor: { side, line }
    })
  }
  const loc = (l?: Loc) => (l ? `${l.file}:${l.line}${l.endLine && l.endLine !== l.line ? `–${l.endLine}` : ''}` : '—')
  return (
    <aside className="vz-panel" data-testid="viz-panel" aria-label="节点详情">
      <div className="vp-head">
        <span className={`vp-status st-${status}`}>{STATUS_SIGN[status] || '='} {STATUS_LABEL[status]}</span>
        <span className="vp-kind">{n ? KIND[n.kind] ?? n.kind : '消息'}</span>
        <div className="flex1" />
        <button className="icon-btn" onClick={onClose} title="关闭（Esc）" aria-label="关闭详情"><Icon name="x" size={15} /></button>
      </div>
      <div className="vp-title" title={title}>{title.split('\n')[0]}</div>
      {n?.sub && <div className="vp-sub">{n.sub}</div>}
      <div className="vp-locs">
        <div><span className="vp-k">改动前</span>{before ? <button className="link mono" title={loc(before)} onClick={() => openLocation('before')}>{loc(before)}</button> : <span>—</span>}</div>
        <div><span className="vp-k">改动后</span>{after ? <button className="link mono" title={loc(after)} onClick={() => openLocation('after')}>{loc(after)}</button> : <span>—</span>}</div>
      </div>
      {n?.note && n.kind !== 'cluster' && status === 'modified' && <div className="vp-note"><span className="vp-k">原内容</span><code>{n.note}</code></div>}
      {n?.kind === 'cluster' && n.note && <div className="vp-note"><span className="vp-k">包含</span><pre>{n.note}</pre></div>}
      {!!n?.members?.length && (
        <div className="vp-sec"><div className="vp-sec-h">成员 <em>{n.members.filter((m) => m.status !== 'unchanged').length} 处改动</em></div>
          <div className="vp-members">{n.members.map((m, i) => <div key={i} className={`m-${m.status}`}><span className="vc-sign">{STATUS_SIGN[m.status] || '·'}</span>{m.name}{m.kind === 'method' ? '()' : ''}</div>)}</div>
        </div>
      )}
      {relations.length > 0 && (
        <div className="vp-sec"><div className="vp-sec-h">{impactFiles ? '引用关系' : '变化的关系'} <em>{relations.length}</em></div>
          <div className="vp-rels">{relations.slice(0, 14).map((e) => {
            const other = e.source === n!.id ? e.target : e.source
            const site = e.site
            return <div key={e.id} className="vp-rel-row">
              <button className={`vp-rel st-${e.status}`} onClick={() => onPick?.(other)} title={site ? loc(site) : ''}>
                <span className="vc-sign">{STATUS_SIGN[e.status]}</span>{impactFiles ? (e.source === n!.id ? '被引用' : '引用') : REL[e.kind] ?? e.kind} <b>{other.replace(/^[a-zA-Z]+:/, '').split(/[#/]/).pop()}</b>{e.label ? <em> {e.label}</em> : null}
              </button>
              {impactFiles && site && <button className="btn btn-xs btn-ghost" onClick={() => openReference(site)} title={loc(site)}>看引用行</button>}
            </div>
          })}</div>
        </div>
      )}
      <div className="vp-sec vp-code-sec">
        <div className="vp-sec-h">代码差异 {lines && lines.some((l) => l.t === '+' || l.t === '-') ? <em>+{lines.filter((l) => l.t === '+').length} −{lines.filter((l) => l.t === '-').length}</em> : lines?.length ? <em>未改动</em> : null}</div>
        {err ? <div className="vp-err">{err}</div> : !lines ? <div className="vp-loading"><Spinner size={12} /> 读取代码…</div> : !lines.length ? <div className="vp-empty">{before || after ? '没有文本差异' : '这个节点没有对应的源码位置'}</div> : (
          <div className="vp-code" data-testid="viz-snippet">{lines.map((l, i) => (
            <div key={i} className={`cl t${l.t === '+' ? 'a' : l.t === '-' ? 'd' : l.t === '@' ? 'h' : 'c'}`}>
              <span className="ln">{l.t === '@' ? '' : l.b ?? ''}</span><span className="ln">{l.t === '@' ? '' : l.a ?? ''}</span><span className="sg">{l.t === '@' ? '' : l.t}</span><span className="tx">{l.text || ' '}</span>
            </div>
          ))}</div>
        )}
      </div>
      <div className="vp-actions">
        <button className="btn btn-sm btn-primary" disabled={!before && !after} onClick={() => setDiff({ before: before?.file, after: after?.file, anchor: isFile ? undefined : { side: after ? 'after' : 'before', line: (after ?? before)!.line } })} data-testid="viz-open-diff"><Icon name="diff" size={13} />打开差异</button>
        {n && !n.group && onFocus && <button className="btn btn-sm" onClick={() => onFocus(n.id)} title="调整图表上方的跳数查看更远的节点"><Icon name="focus" size={13} />{impactFiles ? '聚焦引用方' : '聚焦邻居'}</button>}
        {(after ?? before) && <button className="btn btn-sm btn-ghost" onClick={() => void navigator.clipboard.writeText(loc(after ?? before))} title="复制 文件:行号"><Icon name="copy" size={13} />复制位置</button>}
      </div>
      {diff && <VizDiffModal resultId={resultId} {...diff} onClose={() => setDiff(null)} />}
    </aside>
  )
}

export function VizDiffModal({ resultId, before, after, anchor, onClose }: DiffLocation & { resultId: string; onClose: () => void }) {
  const { theme, settings } = useApp()
  const [data, setData] = useState<{ original: string; modified: string } | null>(null)
  const [err, setErr] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    setData(null); setErr(null)
    viz.contents(resultId, before, after).then((data) => { if (alive) setData(data) })
      .catch((e) => { if (alive) setErr(errMsg(e)) })
    return () => { alive = false }
  }, [resultId, before, after])
  useEffect(() => { const h = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }; window.addEventListener('keydown', h, true); return () => window.removeEventListener('keydown', h, true) }, [onClose])
  const file = after ?? before ?? ''
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="modal vz-diff-modal" role="dialog" aria-label="代码差异" data-testid="viz-diff-modal">
        <div className="vz-diff-head"><Icon name="diff" size={14} /><span className="mono">{before && after && before !== after ? `${before} → ${after}` : file}</span><div className="flex1" /><button className="icon-btn" onClick={onClose} aria-label="关闭"><Icon name="x" size={15} /></button></div>
        <div className="vz-diff-body">
          {err ? <div className="vp-err">{err}</div> : !data ? <div className="vp-loading"><Spinner size={14} /> 加载…</div> : (
            <DiffEditor original={data.original} modified={data.modified} language={langOf(file)} theme={theme === 'dark' ? 'gitloom-dark' : 'gitloom-light'}
              onMount={(ed) => {
                if (!anchor) return
                const side = anchor.side === 'before' ? ed.getOriginalEditor() : ed.getModifiedEditor()
                const jump = () => {
                  side.setPosition({ lineNumber: anchor.line, column: 1 })
                  side.revealLineInCenter(anchor.line)
                }
                const ready = ed.onDidUpdateDiff(() => { ready.dispose(); jump() })
                jump()
              }}
              options={{ readOnly: true, renderSideBySide: true, automaticLayout: true, minimap: { enabled: false }, fontSize: settings?.fontSize ?? 13, scrollBeyondLastLine: false, originalEditable: false, hideUnchangedRegions: { enabled: !anchor, contextLineCount: 4, minimumLineCount: 6, revealLineCount: 20 }, renderSideBySideInlineBreakpoint: 560, useInlineViewWhenSpaceIsLimited: anchor?.side !== 'before' }} />
          )}
        </div>
      </div>
    </div>
  )
}
