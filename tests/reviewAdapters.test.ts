import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterEach, expect, it } from 'vitest'
import { parseImport, parseVendorReport, portableReportSchema } from '../src/main/review/adapters'
import { createFinding, evidenceValidator } from '../src/main/review/findings'
import { buildCliCommand, NativeReview, runCliProcess } from '../src/main/review/native'
import { INPUT_FILE, writeReviewPackage } from '../src/main/review/package'
import { availablePacks, cliPack, importPack, REVIEW_PACKS } from '../src/main/review/packs'
import { REVIEW_CLIS, type ReviewCliId, type ReviewInputPackage } from '../src/shared/review'

const dirs: string[] = []
const temp = () => {
  const dir = mkdtempSync(join(tmpdir(), 'gitloom-adapter-test-'))
  dirs.push(dir)
  return dir
}
afterEach(() => dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })))
const ids = Object.keys(REVIEW_CLIS) as ReviewCliId[]
const input: ReviewInputPackage = {
  schema: 'gitloom.review-input', version: 1, totalFiles: 1, rules: 'Check boundaries.',
  snapshot: { beforeRef: 'a'.repeat(40), afterRef: 'b'.repeat(40), key: 'c'.repeat(64), scope: { kind: 'working' } },
  files: [{ path: 'example.ts', diff: '@@ -1 +1 @@\n-old\n+new\n' }]
}
const finding = { severity: 'P1', rule: 'input', title: 'Missing guard', description: 'The input can be absent.',
  suggestion: 'Return early.', file: 'example.ts', side: 'after', startLine: 1, endLine: 1 }

it('writes the fixed inputs, versioned schema, and a bound standard report template', async () => {
  const dir = temp()
  await writeReviewPackage(dir, input, false)
  expect(JSON.parse(readFileSync(join(dir, INPUT_FILE), 'utf8'))).toEqual(input)
  expect(readFileSync(join(dir, 'changes.diff'), 'utf8')).toBe(input.files[0].diff)
  expect(JSON.parse(readFileSync(join(dir, 'report-schema.json'), 'utf8'))).toEqual(portableReportSchema())
  const report = JSON.parse(readFileSync(join(dir, 'report-template.json'), 'utf8'))
  expect(parseImport(JSON.stringify({ ...report, findings: [finding] }), input, 'claude', false)).toMatchObject({ findings: [finding], binding: 'reported' })
  expect(() => parseImport(JSON.stringify({ ...report, version: 2 }), input, 'claude', true)).toThrow('格式或版本')
  expect(() => parseImport(JSON.stringify({ ...report, snapshot: { ...report.snapshot, key: 'd'.repeat(64) } }), input, 'claude', true)).toThrow('不匹配')
})

it('recognizes Claude JSON, Codex JSONL, Qoder JSON and ZCode Markdown variants without claiming a snapshot', () => {
  const samples: Record<ReviewCliId, string> = {
    claude: JSON.stringify({ type: 'result', result: JSON.stringify({ findings: [finding] }) }),
    codex: [
      { type: 'thread.started', thread_id: 'sample' },
      { type: 'item.completed', item: { type: 'agent_message', text: JSON.stringify({ findings: [finding] }) } },
      { type: 'turn.completed' }
    ].map((event) => JSON.stringify(event)).join('\n'),
    qodercli: JSON.stringify({ response: { issues: [{ summary: finding.title, path: finding.file, line: 1, priority: 1 }] } }),
    zcode: '## [P1] Missing guard — example.ts:1\nThe input can be absent.\nSuggestion: Return early.'
  }
  for (const id of ids) {
    expect(parseVendorReport(samples[id]).findings[0]).toMatchObject({ title: finding.title, file: finding.file, startLine: 1 })
    expect(() => parseImport(samples[id], input, id, false)).toThrow('确认使用此快照')
    expect(parseImport(samples[id], input, id, true)).toMatchObject({ binding: 'confirmed', source: { cli: id } })
  }
})

it('constructs all CLI commands without a shell or replacing baseline permissions', () => {
  for (const id of ids) {
    const { args, stdin } = buildCliCommand(id, 'review input')
    if (id === 'zcode') {
      expect(args.slice(-2)).toEqual(['--prompt', 'review input'])
      expect(args).not.toContain('--browser-use')
      expect(args).not.toContain('--no-browser-state')
    } else expect(stdin).toBe('review input')
    expect(args).toContain(id === 'codex' ? 'read-only' : 'plan')
    expect(args).toContain(id === 'codex' || id === 'zcode' ? '--json' : '--output-format')
    expect(() => buildCliCommand(id, '', { template: '["{default}","--permission-mode","yolo"]' })).toThrow('安全参数')
  }
  expect(buildCliCommand('codex', '', { template: '["{default}","--model","model-a"]' }).args.slice(-3)).toEqual(['--model', 'model-a', '-'])
})

it('detects missing installations, runs a fake CLI against the fixed workspace and exposes unparsed output', async () => {
  const dir = temp()
  const entry = join(dir, 'fake.cjs')
  const config = { enabled: true, path: entry }
  writeFileSync(entry, `
    const fs = require('node:fs')
    if (process.argv.includes('--version')) console.log('codex 1.2.3')
    else {
      const input = JSON.parse(fs.readFileSync('review-input.json', 'utf8'))
      const code = fs.readFileSync('snapshot-files/example.ts', 'utf8')
      if (input.snapshot.key !== ${JSON.stringify(input.snapshot.key)} || code !== 'fixed source') process.exit(2)
      if (input.rules === 'bad output') console.log('unexpected text')
      else console.log(${JSON.stringify(JSON.stringify({ findings: [finding] }))})
    }
  `)
  const native = new NativeReview(() => ({ codex: config, claude: { enabled: true, path: join(dir, 'missing.exe') } }))
  const probes = await native.list()
  expect(probes.find((p) => p.id === 'claude')).toMatchObject({ available: false })
  expect(probes.find((p) => p.id === 'codex')).toMatchObject({ available: true, version: '1.2.3' })
  const { adapter } = await native.adapter('codex')
  const signal = new AbortController().signal
  const tree = [{ path: 'example.ts', text: 'fixed source' }]
  expect(adapter.execution).toBe('native-cli')
  expect(await adapter.run(input, signal, tree)).toMatchObject({ findings: [finding] })
  await expect(adapter.run({ ...input, rules: 'bad output' }, signal, tree)).rejects.toMatchObject({ rawOutput: 'unexpected text\n' })
}, 15_000)

it('bounds and cancels an unresponsive native process', async () => {
  const dir = temp()
  const entry = join(dir, 'slow.cjs')
  writeFileSync(entry, 'setInterval(() => {}, 1000)')
  const controller = new AbortController()
  const pending = runCliProcess(entry, [], '', dir, process.env, controller.signal, 10_000)
  controller.abort()
  await expect(pending).rejects.toMatchObject({ kind: 'cancelled' })
  await expect(runCliProcess(entry, [], '', dir, process.env, new AbortController().signal, 100)).rejects.toMatchObject({ kind: 'timeout' })
}, 10_000)

it('ships distinct sourced packs, maps aliases, and imports only recognized markdown rule files', () => {
  expect(REVIEW_PACKS).toHaveLength(8)
  expect(new Set(REVIEW_PACKS.map((p) => p.id)).size).toBe(REVIEW_PACKS.length)
  for (const pack of REVIEW_PACKS) {
    expect(pack).toMatchObject({ vendor: expect.any(String), revision: expect.any(String), instructions: expect.any(String), output: expect.any(String) })
    expect(pack.dimensions.length).toBeGreaterThan(0)
    expect(pack.references.every(({ url, license }) => url.startsWith('https://') && !!license)).toBe(true)
    expect(Object.keys(pack.severity).length).toBeGreaterThan(0)
  }
  for (const id of ids) expect(REVIEW_PACKS.some((p) => p.id === cliPack[id])).toBe(true)
  const zcode = REVIEW_PACKS.find((p) => p.id === cliPack.zcode)!
  const validate = evidenceValidator([], input.snapshot)
  expect(createFinding({ ...finding, side: 'after', severity: 'Important' },
    { profileId: 'z', profileName: 'ZCode', vendor: 'ZCode', model: '' },
    validate, zcode.severity)).toMatchObject({ severity: 'high', originalSeverity: 'Important' })
  const skill = importPack('SKILL.md', '---\nname: my-review\n---\nCheck contracts.')
  expect(skill).toMatchObject({ name: 'my-review', instructions: 'Check contracts.', custom: true })
  expect(availablePacks({ custom: [skill], disabled: [skill.id] }).at(-1)).toMatchObject({ enabled: false })
  for (const file of ['REVIEW.md', 'AGENTS.md']) expect(importPack(file, '# Review')).toMatchObject({ custom: true })
  expect(() => importPack('README.md', 'not a review rule file')).toThrow('SKILL.md')
})
