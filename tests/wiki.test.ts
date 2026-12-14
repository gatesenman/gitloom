import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'fs'
import * as path from 'path'
import { tmpdir } from 'os'
import { projectIdOf, wikiRoot, ensureWiki, statusOf, listWikiPages, readWikiPage, ingestWiki, migrateLegacyWiki, saveWikiSettings, writeWikiPage } from '../src/main/wiki'
import { tmpRepo, write, commitAll } from './helpers'
import { GitService } from '../src/main/git/service'
import { collectWikiCommits } from '../src/main/wikiGit'
import { createWikiReviewDraft, dismissWikiDraft, publishWikiDraft, queryWiki, readWikiDraft } from '../src/main/wiki'
import { wikiLintFindings } from '../src/main/health/wikiLint'
import { wikiUsage } from '../src/main/wikiBudget'
import type { AISettings } from '../src/shared/types'
import { sh } from './helpers'

const ai: AISettings = {
  baseUrl: 'https://model.example/v1', apiKey: 'test', model: 'test',
  temperature: 0, language: 'zh', commitStyle: 'simple'
}

const modelReply = (content: string) => new Response(JSON.stringify({ choices: [{ message: { content } }] }))
const git = new GitService()

describe('project Wiki', () => {
  let userData: string
  let projectRoot: string
  beforeEach(() => {
    userData = mkdtempSync(path.join(tmpdir(), 'gitloom-wiki-ud-'))
    projectRoot = mkdtempSync(path.join(tmpdir(), 'gitloom-wiki-proj-'))
  })
  afterEach(() => {
    rmSync(userData, { recursive: true, force: true })
    rmSync(projectRoot, { recursive: true, force: true })
    vi.unstubAllGlobals()
  })

  it('projectId is stable hash of normalized path', () => {
    const a = projectIdOf(projectRoot)
    const b = projectIdOf(projectRoot + path.sep)
    expect(a).toMatch(/^[a-f0-9]{16}$/)
    expect(a).toBe(b)
    expect(wikiRoot(projectRoot, userData)).toBe(path.join(userData, 'projects', a, 'wiki'))
  })

  it('keeps deduplicated review drafts out of Wiki retrieval until a person publishes', async () => {
    const source = {
      sessionId: 'review-session', findingId: 'finding-1', beforeRef: 'a'.repeat(40), afterRef: 'b'.repeat(40),
      committed: true, pathAtHead: 'src/queue.ts',
      evidence: { side: 'after' as const, file: 'src/queue.ts', startLine: 12, endLine: 13, status: 'verified' as const,
        version: { object: 'b'.repeat(40) } },
      patch: '+ documented scheduling invariant'
    }
    const opts = { title: '调度不变量', content: '已验证调度不变量，重复事件合并。' }
    const draft = await createWikiReviewDraft(projectRoot, userData, projectRoot, source, opts)
    expect(await createWikiReviewDraft(projectRoot, userData, projectRoot, source, opts)).toEqual(draft)
    expect(draft.kind).toBe('review')
    expect((await statusOf(projectRoot, userData)).pages).not.toContainEqual(expect.objectContaining({ path: draft.sourcePath }))
    expect((await queryWiki(projectRoot, userData, '调度不变量')).hits).toHaveLength(0)
    expect((await readWikiPage(projectRoot, userData, draft.sourcePath)).content).toContain(source.afterRef)
    const published = await publishWikiDraft(projectRoot, userData, draft.id, opts)
    const page = await readWikiPage(projectRoot, userData, published.path)
    expect(page.content).toContain('固定审阅证据')
    expect(page.review?.source).toEqual(source)
    expect((await queryWiki(projectRoot, userData, '调度不变量')).hits).toContainEqual(expect.objectContaining({ path: published.path }))
  })

  it('ensureWiki creates SCHEMA/index/log/pages and settings', async () => {
    const st = await ensureWiki(projectRoot, userData)
    expect(st.exists).toBe(true)
    const root = wikiRoot(projectRoot, userData)
    for (const f of ['SCHEMA.md', 'index.md', 'log.md', 'wiki-settings.json']) expect(existsSync(path.join(root, f))).toBe(true)
    expect(existsSync(path.join(root, 'pages'))).toBe(true)
    const s = JSON.parse(readFileSync(path.join(root, 'wiki-settings.json'), 'utf8'))
    expect(s.enabledAuto).toBe(false)
    expect(s.dailyTokenCap).toBeGreaterThan(0)
  })

  it('list/read pages and ingest without AI writes rule summary', async () => {
    await ensureWiki(projectRoot, userData)
    const repo = tmpRepo('wiki-ingest-')
    write(repo, 'a.txt', 'one\n')
    commitAll(repo, 'feat: one')
    write(repo, 'a.txt', 'two\n')
    commitAll(repo, 'fix: two')
    const r = await ingestWiki({
      projectRoot, userData, repo,
      commits: [{ hash: 'abc', short: 'abc1234', subject: 'fix: two', files: ['a.txt'] }],
      ai: null
    })
    expect(r.usedAi).toBe(false)
    expect(r.message).toMatch(/规则化|设置/)
    const pages = await listWikiPages(projectRoot, userData)
    expect(pages.some((p) => p.path.startsWith('pages/ingest-'))).toBe(true)
    const page = await readWikiPage(projectRoot, userData, r.page)
    expect(page.content).toContain('fix: two')
    const log = readFileSync(path.join(wikiRoot(projectRoot, userData), 'log.md'), 'utf8')
    expect(log).toMatch(/Ingest/)
  })

  it('migrateLegacyWiki copies without deleting source', async () => {
    await ensureWiki(projectRoot, userData)
    const legacy = path.join(projectRoot, 'docs', 'llmwiki')
    mkdirSync(legacy, { recursive: true })
    writeFileSync(path.join(legacy, 'index.md'), '# old\n')
    writeFileSync(path.join(legacy, 'changelog.md'), 'log\n')
    const r = await migrateLegacyWiki(projectRoot, userData, legacy)
    expect(r.copied).toBeGreaterThan(0)
    expect(existsSync(path.join(legacy, 'index.md'))).toBe(true)
    expect(existsSync(path.join(wikiRoot(projectRoot, userData), 'pages', 'legacy-llmwiki', 'index.md'))).toBe(true)
    const st = await statusOf(projectRoot, userData)
    expect(st.legacyDir).toBe(legacy)
  })

  it('saveWikiSettings merges patch', async () => {
    const s = await saveWikiSettings(projectRoot, userData, { dailyTokenCap: 1000 })
    expect(s.enabledAuto).toBe(false)
    expect(s.dailyTokenCap).toBe(1000)
  })

  it('writeWikiPage creates new page and updates index/log', async () => {
    await ensureWiki(projectRoot, userData)
    const r = await writeWikiPage(projectRoot, userData, { title: '架构约定', content: '分层：UI → 服务', summary: '约定' })
    expect(r.path).toMatch(/^pages\//)
    expect(existsSync(path.join(r.root, r.path))).toBe(true)
    const page = await readWikiPage(projectRoot, userData, r.path)
    expect(page.content).toContain('架构约定')
    const pages = await listWikiPages(projectRoot, userData)
    expect(pages.some((p) => p.path === r.path)).toBe(true)
    const index = readFileSync(path.join(wikiRoot(projectRoot, userData), 'index.md'), 'utf8')
    expect(index).toContain('架构约定')
    const log = readFileSync(path.join(wikiRoot(projectRoot, userData), 'log.md'), 'utf8')
    expect(log).toMatch(/Create/)
  })

  it('writeWikiPage edits existing page', async () => {
    await ensureWiki(projectRoot, userData)
    const created = await writeWikiPage(projectRoot, userData, { title: '草稿', content: 'v1' })
    const edited = await writeWikiPage(projectRoot, userData, { rel: created.path, title: '草稿', content: '# 草稿\n\nv2 已改' })
    expect(edited.path).toBe(created.path)
    const page = await readWikiPage(projectRoot, userData, edited.path)
    expect(page.content).toContain('v2 已改')
    const log = readFileSync(path.join(wikiRoot(projectRoot, userData), 'log.md'), 'utf8')
    expect(log).toMatch(/Edit/)
  })

  it('pins Git sources, resumes batches and deduplicates a rewritten history', async () => {
    const repo = tmpRepo('wiki-increment-')
    try {
      const add = (n: number) => {
        write(repo, 'src/parser.ts', `export const parserVersion = ${n}\n`)
        commitAll(repo, `Parser version ${n}`)
        return sh(repo, 'rev-parse', 'HEAD').trim()
      }
      add(1)
      const base = add(2)
      const sync = (automatic = false) => ingestWiki({
        projectRoot, userData, repo, automatic,
        commits: (cursor, known) => collectWikiCommits(git, repo, 1, cursor, known)
      })
      expect(await sync(true)).toMatchObject({ added: 0, message: '尚未建立项目 Wiki' })
      const first = await sync()
      expect((await readWikiPage(projectRoot, userData, first.page)).content).toContain(base)
      expect(await sync(true)).toMatchObject({ added: 0, message: '项目 Wiki 未开启自动更新' })
      const three = add(3)
      const four = add(4)
      await saveWikiSettings(projectRoot, userData, { enabledAuto: true })
      const batches = await Promise.all([sync(true), sync()])
      expect(batches.map(({ added, remaining }) => [added, remaining])).toEqual([[1, 1], [1, 0]])
      expect((await readWikiPage(projectRoot, userData, batches[0].page)).source?.commits.map((c) => c.hash)).toEqual([three])
      const last = await readWikiPage(projectRoot, userData, batches[1].page)
      expect(last.source?.commits.map((c) => c.hash)).toEqual([four])
      expect(last.content).toContain('+export const parserVersion = 4')
      expect(await sync()).toMatchObject({ added: 0, page: '' })

      sh(repo, 'reset', '--hard', three)
      const five = add(5)
      const rewritten = await sync()
      expect(rewritten).toMatchObject({ added: 1, remaining: 0 })
      expect((await readWikiPage(projectRoot, userData, rewritten.page)).source?.commits.map((c) => c.hash)).toEqual([five])
      expect((await statusOf(projectRoot, userData)).drafts).toHaveLength(4)
    } finally { rmSync(repo, { recursive: true, force: true }) }
  }, 30_000)

  it('publishes an edited draft once and retains sources when a draft is dismissed', async () => {
    const batch = (hash: string) => ingestWiki({ projectRoot, userData, repo: projectRoot,
      commits: [{ hash, short: hash.slice(0, 7), subject: '配置身份校验', files: ['src/auth.ts'] }] })
    const first = await batch('a'.repeat(40))
    const draft = await readWikiDraft(projectRoot, userData, first.draftId!)
    expect(draft.body).toContain('## src')
    expect((await listWikiPages(projectRoot, userData)).some((p) => p.path.startsWith('pages/topic-'))).toBe(false)
    const opts = { title: '登录规则', content: '编辑后的专题正文' }
    const published = await publishWikiDraft(projectRoot, userData, draft.id, opts)
    expect(await publishWikiDraft(projectRoot, userData, draft.id, opts)).toEqual({ path: published.path })
    const page = await readWikiPage(projectRoot, userData, published.path)
    expect(page.content).toContain(opts.content)
    expect(page.sourcePath).toBe(first.page)
    const root = wikiRoot(projectRoot, userData)
    expect(await wikiLintFindings(root)).toEqual([])
    await writeWikiPage(projectRoot, userData, { ...opts, rel: published.path })
    expect(await wikiLintFindings(root)).toEqual([expect.objectContaining({ title: expect.stringContaining('缺少 Git 来源') })])

    const next = await batch('b'.repeat(40))
    await dismissWikiDraft(projectRoot, userData, next.draftId!)
    expect((await statusOf(projectRoot, userData)).drafts).toEqual([])
    expect((await readWikiPage(projectRoot, userData, next.page)).source?.commits[0].hash).toBe('b'.repeat(40))
    expect(await batch('b'.repeat(40))).toMatchObject({ added: 0 })
  })

  it('grounds Chinese questions in exact page lines and rejects unknown source IDs', async () => {
    const { path: rel } = await writeWikiPage(projectRoot, userData, {
      title: '项目约定', content: '# 项目约定\n\n模块架构图使用 Git 提交快照。\n'
    })
    const fetchMock = vi.fn(async () => modelReply('模块架构图使用快照 [S1]'))
    vi.stubGlobal('fetch', fetchMock)
    const question = '模块架构图怎么生成？'
    const answer = await queryWiki(projectRoot, userData, question, ai)
    expect(answer).toMatchObject({ usedAi: true, hits: [{ id: 1, path: rel, line: 3, snippet: '模块架构图使用 Git 提交快照。' }] })
    fetchMock.mockImplementationOnce(async () => modelReply('不相关 [S123]'))
    expect(await queryWiki(projectRoot, userData, question, ai)).toMatchObject({ usedAi: false, hits: [{ path: rel, line: 3 }] })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('reserves one shared daily budget across simultaneous calls and preserves search fallback', async () => {
    await writeWikiPage(projectRoot, userData, { title: '约定', content: 'parser 的规则。' })
    await saveWikiSettings(projectRoot, userData, { dailyTokenCap: 3000 })
    const fetchMock = vi.fn(async () => modelReply('使用 parser [S1]'))
    vi.stubGlobal('fetch', fetchMock)
    const results = await Promise.all([queryWiki(projectRoot, userData, 'parser', ai), queryWiki(projectRoot, userData, 'parser', ai)])
    expect(results.find((result) => !result.usedAi)?.message).toBe('模型预算不足')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const root = wikiRoot(projectRoot, userData)
    const usage = await wikiUsage(root)
    expect(usage.reserved).toBeGreaterThan(1400)
    expect(usage.reserved).toBeLessThanOrEqual(3000)
    expect(await wikiUsage(root, new Date(2000, 0, 1))).toEqual({ day: '2000-01-01', reserved: 0 })
    await saveWikiSettings(projectRoot, userData, { dailyTokenCap: 0 })
    const result = await ingestWiki({ projectRoot, userData, repo: projectRoot, ai,
      commits: [{ hash: 'a'.repeat(40), short: 'aaaaaaa', subject: 'Parser rules' }] })
    expect(result).toMatchObject({ added: 1, usedAi: false })
    expect(result.message).toContain('模型预算不足')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('keeps Git facts and a rules draft when the model fails', async () => {
    const fetchMock = vi.fn(async () => new Response('unavailable', { status: 503 }))
    vi.stubGlobal('fetch', fetchMock)
    const result = await ingestWiki({ projectRoot, userData, repo: projectRoot, ai,
      commits: [{ hash: 'a'.repeat(40), short: 'aaaaaaa', subject: 'Parser rules', files: ['parser.ts'] }] })
    expect(result).toMatchObject({ added: 1, usedAi: false })
    expect(result.message).toContain('模型调用未成功')
    expect((await readWikiDraft(projectRoot, userData, result.draftId!)).body).toContain('Parser rules')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect((await statusOf(projectRoot, userData)).usage.reserved).toBeGreaterThan(0)
  })
})
