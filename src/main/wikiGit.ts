import type { GitService } from './git/service'
import type { WikiCommit } from '../shared/wiki'

type WikiGit = Pick<GitService, 'log' | 'raw' | 'commitDetail' | 'commitPatch'>

export async function collectWikiCommits(
  git: WikiGit, repo: string, limit: number, coveredHead: string | undefined, known: ReadonlySet<string>
): Promise<{ commits: WikiCommit[]; coveredHead?: string; remaining: number }> {
  const head = (await git.log(repo, { limit: 1 }))[0]?.hash
  if (!head || head === coveredHead) return { commits: [], remaining: 0 }

  const count = Number.isFinite(limit) ? Math.min(50, Math.max(1, Math.floor(limit))) : 10
  const args = coveredHead ? ['rev-list', '--topo-order', '--reverse'] : ['rev-list', `--max-count=${count}`]
  // If a rewrite and subsequent GC removed the checkpoint, fall back to deduplication by SHA.
  const explicitBase = coveredHead && (await git.raw(repo, ['cat-file', '-e', `${coveredHead}^{commit}`])).ok
  const result = await git.raw(repo, [...args, head, ...(explicitBase ? [`^${coveredHead}`] : []), '--'])
  if (!result.ok) throw new Error(result.output || '无法读取 Wiki 提交范围')
  const hashes = result.output.split(/\r?\n/).filter((hash) => /^[0-9a-f]{40,64}$/.test(hash) && !known.has(hash))
  const remaining = Math.max(0, hashes.length - count)
  const commits: WikiCommit[] = []
  for (const hash of hashes.slice(0, count)) {
    const { short, subject, body, files } = await git.commitDetail(repo, hash)
    const patch = files.length ? await git.commitPatch(repo, hash, 1600).catch(() => undefined) : undefined
    commits.push({ hash, short, subject, body, files: files.map((f) => f.path), patch })
  }
  return { commits, coveredHead: remaining ? undefined : head, remaining }
}
