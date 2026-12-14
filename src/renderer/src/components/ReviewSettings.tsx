import React, { useEffect, useState } from 'react'
import { REVIEW_CLIS, type ReviewCliId, type ReviewCliSettings, type ReviewPack, type ReviewPackSettings } from '@shared/review'
import { crossReview } from '../api'

export function ReviewSettings({ clis, packs, setClis, setPacks }: {
  clis: ReviewCliSettings
  packs: ReviewPackSettings
  setClis: (clis: ReviewCliSettings) => void
  setPacks: (packs: ReviewPackSettings) => void
}) {
  const [builtin, setBuiltin] = useState<ReviewPack[]>([])
  const [pending, setPending] = useState<ReviewPack | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let alive = true
    void crossReview.packs().then((list) => { if (alive) setBuiltin(list.filter((pack) => !pack.custom)) })
      .catch((e: unknown) => { if (alive) setError(String(e)) })
    return () => { alive = false }
  }, [])
  const add = async () => {
    setError('')
    try { setPending(await crossReview.importPack()) }
    catch (e) { setError(String(e)) }
  }
  const patch = (id: ReviewCliId, values: NonNullable<ReviewCliSettings[ReviewCliId]>) =>
    setClis({ ...clis, [id]: { ...clis[id], ...values } })
  return <section className="card set-card">
    <h3>跨厂商审阅</h3>
    <details>
      <summary>原生 CLI 设置</summary>
      <p className="muted small">只启用你信任的本机 CLI。CLI 仍会访问厂商模型服务；只读限制取决于 CLI，不是操作系统沙箱。</p>
      {(Object.entries(REVIEW_CLIS) as [ReviewCliId, string][]).map(([id, name]) =>
        <fieldset key={id}>
          <legend>{name}</legend>
          <label className="check"><input type="checkbox" checked={clis[id]?.enabled ?? false}
            onChange={(e) => patch(id, { enabled: e.target.checked })} /> 启用原生运行</label>
          <div className="form-grid">
            <label>绝对路径<input value={clis[id]?.path ?? ''} placeholder="留空从 PATH 探测"
              onChange={(e) => patch(id, { path: e.target.value })} />
              <span className="field-hint">支持可执行文件或 Node 入口，不运行 .cmd、.bat 或 .ps1。</span></label>
            <label>命令模板<input value={clis[id]?.template ?? ''} placeholder={'["{default}"]'}
              onChange={(e) => patch(id, { template: e.target.value })} />
              <span className="field-hint">JSON 数组；保留 {'"{default}"'}，可追加 {id === 'zcode' ? '--locale' : id === 'claude' ? '--model 或 --max-turns' : '--model'} 及对应参数值。</span></label>
          </div>
        </fieldset>)}
    </details>
    <details>
      <summary>审阅方案包</summary>
      <p className="muted small">内置包是 GitLoom 归纳的审阅规则，不含厂商原文，也不会执行外部插件。</p>
      <button className="btn btn-sm" onClick={() => void add()}>导入 SKILL.md / REVIEW.md / AGENTS.md…</button>
      {pending && <details open><summary>预览：{pending.name}</summary>
        <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{pending.instructions}</pre>
        <div className="row">
          <button className="btn btn-sm" onClick={() => {
            setPacks({ ...packs, custom: [...(packs.custom ?? []).filter((pack) => pack.id !== pending.id), pending] })
            setPending(null)
          }}>添加到设置草稿</button>
          <button className="btn btn-sm" onClick={() => setPending(null)}>取消</button>
        </div>
      </details>}
      {[...builtin, ...(packs.custom ?? [])].map((pack) => <details key={pack.id}>
        <summary>{pack.name} · {pack.vendor}</summary>
        <label className="check"><input type="checkbox" checked={!packs.disabled?.includes(pack.id)} onChange={(e) =>
          setPacks({ ...packs, disabled: e.target.checked
            ? (packs.disabled ?? []).filter((id) => id !== pack.id) : [...(packs.disabled ?? []), pack.id] })} /> 启用方案包</label>
        <p className="small">版本：{pack.revision} · {pack.dimensions.join(' / ')}</p>
        {pack.references.map(({ url, license }) => <p key={url} className="small">{url} · {license}</p>)}
        <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{pack.instructions}</pre>
        <p className="small">严重度：{Object.entries(pack.severity).map(([from, to]) => `${from} → ${to}`).join(' / ')}</p>
        <p className="small">输出：{pack.output}</p>
      </details>)}
    </details>
    {error && <p role="alert" className="err small">{error}</p>}
  </section>
}
