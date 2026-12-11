// Bulk operations across many repositories: safe defaults, concurrency-limited, per-repo results, undo data.
import type { RepoStatus } from '@shared/types'
import { app, errMsg, git } from '../api'
import { pool } from '../components/ui'
import { pullSummary, shortGitError } from '../lib/gitErrors'
import { OP_LABEL, isDangerous, bulkSkip, type BulkOp, type BulkParams } from '../lib/bulkLogic'
import { notifyGitSuccess, type ToastFn } from '../lib/eventRulesRunner'

export type { BulkOp, BulkParams }
export { OP_LABEL, isDangerous, bulkSkip }

type BulkUndo = { kind: 'checkout'; branch: string; sha: string; target: string; targetSha: string } | { kind: 'stash'; sha: string }
export interface BulkResult { state: 'queued' | 'running' | 'ok' | 'skip' | 'err'; message?: string; /** raw git output for errors (tooltip) */ detail?: string; ms?: number; undo?: BulkUndo }

function switchResult(before: RepoStatus, target: string, targetSha: string | null, message: string): BulkResult {
  const undo: BulkUndo | undefined = before.branch && before.headSha && targetSha
    ? { kind: 'checkout', branch: before.branch, sha: before.headSha, target, targetSha }
    : undefined
  return { state: 'ok', message, undo }
}

async function one(op: BulkOp, repo: string, p: BulkParams): Promise<BulkResult> {
  const st = op === 'fetch' || op === 'command' ? undefined : await git.status(repo)
  const skipped = bulkSkip(op, st && {
    ...st,
    changes: st.staged.length + st.unstaged.filter((file) => p.untracked !== false || !file.untracked).length,
    conflicts: st.conflicted.length
  }, p)
  if (skipped) return skipped
  switch (op) {
    case 'fetch': { const out = await git.fetch(repo); return { state: 'ok', message: out.trim().split('\n').filter(Boolean).slice(-2).join(' · ') || '已是最新' } }
    case 'pull': {
      const out = await git.pull(repo, false, true)
      return { state: 'ok', message: pullSummary(out), detail: out.trim() || undefined }
    }
    case 'push': {
      let remote: string | undefined
      if (!st?.upstream) {
        const names = (await git.remotes(repo)).map((item) => item.name)
        remote = names.includes('origin') ? 'origin' : names.length === 1 ? names[0] : undefined
        if (!remote) throw new Error(names.length ? '有多个远端，请打开该仓库选择推送目标' : '没有配置远程仓库')
      }
      const out = await git.push(repo, { setUpstream: !!remote, remote, branch: st?.branch ?? undefined })
      return { state: 'ok', message: /Everything up-to-date/i.test(out) ? '远端已是最新' : '推送完成', detail: out.trim() || undefined }
    }
    case 'switch': {
      const b = p.branch!
      const branches = await git.branches(repo)
      const local = branches.find((x) => !x.remote && x.name === b)
      if (local?.current) return { state: 'skip', message: '已在该分支' }
      if (local) { await git.switchBranch(repo, b); return switchResult(st!, b, local.sha, `已切换到 ${b}`) }
      const remotes = branches.filter((x) => x.remote && !x.name.endsWith('/HEAD') && x.name.replace(/^[^/]+\//, '') === b)
      if (remotes.length > 1) throw new Error('多个远端有同名分支，请在仓库内选择跟踪分支')
      const remote = remotes[0]
      if (remote) { await git.switchBranch(repo, b, remote.fullRef); return switchResult(st!, b, remote.sha, `已从 ${remote.name} 创建并切换`) }
      if (p.createIfMissing) { await git.createBranch(repo, b); return switchResult(st!, b, st!.headSha, `已新建并切换到 ${b}`) }
      return { state: 'skip', message: '不存在该分支' }
    }
    case 'branch': {
      const b = p.branch!
      const exists = (await git.branches(repo)).some((x) => !x.remote && x.name === b)
      if (exists) return { state: 'skip', message: '分支已存在' }
      await git.createBranch(repo, b)
      return switchResult(st!, b, st!.headSha, `已创建并切换到 ${b}`)
    }
    case 'stash': {
      const sha = await git.stashWithRecovery(repo, p.message || 'GitLoom 批量储藏', p.untracked !== false)
      return sha ? { state: 'ok', message: '已储藏', undo: { kind: 'stash', sha } } : { state: 'skip', message: '没有生成新储藏' }
    }
    case 'command': {
      const r = await app.gitRaw(repo, p.command!)
      return { state: r.ok ? 'ok' : 'err', message: r.output.trim() || (r.ok ? '完成' : '失败') }
    }
  }
}

/** Run `op` on all repos (concurrency-limited); `onUpdate` receives per-repo state transitions. */
export async function runBulk(op: BulkOp, repos: string[], params: BulkParams, opts: {
  concurrency: number
  signal: { cancelled: boolean }
  onUpdate: (repo: string, r: BulkResult) => void
  slowMs?: number
  events?: { projectId: string; projectRoot: string; toast?: ToastFn }
}): Promise<Record<string, BulkResult>> {
  const results: Record<string, BulkResult> = {}
  for (const r of repos) { results[r] = { state: 'queued' }; opts.onUpdate(r, results[r]) }
  await pool(repos, opts.concurrency, async (repo: string) => {
    const t = Date.now()
    if (opts.slowMs) await new Promise((r) => setTimeout(r, opts.slowMs))
    if (opts.signal.cancelled) return
    opts.onUpdate(repo, (results[repo] = { state: 'running' }))
    try { results[repo] = { ...(await one(op, repo, params)), ms: Date.now() - t } }
    catch (e) { const raw = errMsg(e); results[repo] = { state: 'err', message: shortGitError(raw), detail: raw, ms: Date.now() - t } }
    opts.onUpdate(repo, results[repo])
    if (opts.events && results[repo].state === 'ok' && (op === 'fetch' || op === 'pull' || op === 'push')) {
      notifyGitSuccess(op, { ...opts.events, repo })
    }
  }, opts.signal)
  for (const r of repos) if (results[r].state === 'queued') { results[r] = { state: 'skip', message: '已取消' }; opts.onUpdate(r, results[r]) }
  return results
}

export async function undoBulkResult(repo: string, undo: BulkUndo): Promise<string> {
  const st = await git.status(repo)
  if (st.operation || st.conflicted.length) throw new Error('请先结束当前 Git 操作并处理冲突')
  if (undo.kind === 'stash') {
    await git.recoverStash(repo, undo.sha)
    return '已恢复改动，原储藏保留'
  }
  const original = (await git.branches(repo)).find((b) => !b.remote && b.name === undo.branch)
  if (st.branch !== undo.target || st.headSha !== undo.targetSha || original?.sha !== undo.sha) {
    throw new Error('当前分支或原分支已变化，请核对后手动切换')
  }
  await git.switchBranch(repo, undo.branch)
  return `已切回 ${undo.branch}`
}
