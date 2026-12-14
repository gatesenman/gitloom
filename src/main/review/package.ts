import { promises as fs } from 'fs'
import { dirname, join } from 'path'
import type { PortableReviewReport, ReviewInputPackage, ReviewSessionSummary } from '../../shared/review'
import { portableReportSchema, REVIEW_INSTRUCTION } from './adapters'
import type { ReviewPatch } from './findings'

export const INPUT_FILE = 'review-input.json'
export interface SnapshotText { path: string; text: string }

export async function writeSnapshotText(root: string, files: SnapshotText[]): Promise<void> {
  const paths = new Set<string>()
  for (const { path, text } of files) {
    const segments = path.split('/')
    if (segments.some((part) => !part || part === '.' || part === '..' || /^\.git$/i.test(part)
      || /[\\:"<>|?*\x00-\x1f]|[. ]$/.test(part) || /^(?:con|prn|aux|nul|(?:com|lpt)[1-9¹²³])(?:\.|$)/i.test(part))) continue
    const key = segments.join('/').toLowerCase()
    if (paths.has(key)) continue
    paths.add(key)
    const file = join(root, ...segments)
    try {
      await fs.mkdir(dirname(file), { recursive: true })
      await fs.writeFile(file, text, { flag: 'wx', mode: 0o444 })
      await fs.chmod(file, 0o444)
    } catch (e) {
      if (!['EEXIST', 'ENOTDIR', 'EISDIR'].includes((e as NodeJS.ErrnoException).code ?? '')) throw e
    }
  }
}

export async function setWorkspaceMode(dir: string, readOnly: boolean): Promise<void> {
  if (!readOnly) await fs.chmod(dir, 0o700).catch(() => {})
  for (const entry of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) await setWorkspaceMode(path, readOnly)
    else if (!readOnly && entry.isFile()) await fs.chmod(path, 0o600).catch(() => {})
  }
  if (readOnly && process.platform !== 'win32') await fs.chmod(dir, 0o500)
}

export function reviewPackage(session: ReviewSessionSummary & { totalFiles: number }, patches: ReviewPatch[], rules: string): ReviewInputPackage {
  return {
    schema: 'gitloom.review-input', version: 1,
    snapshot: { beforeRef: session.beforeRef, afterRef: session.afterRef, key: session.snapshotKey, scope: session.scope },
    rules, totalFiles: session.totalFiles,
    files: patches.map(({ file, patch }) => ({ path: file.path, oldPath: file.oldPath, diff: patch }))
  }
}

export function reviewPrompt(input: ReviewInputPackage): string {
  return REVIEW_INSTRUCTION + '\n\n审阅数据（JSON）：\n' + JSON.stringify(input)
}

export async function writeReviewPackage(dir: string, input: ReviewInputPackage, readOnly: boolean): Promise<void> {
  const template: PortableReviewReport = {
    schema: 'gitloom.review-report', version: 1,
    snapshot: { beforeRef: input.snapshot.beforeRef, afterRef: input.snapshot.afterRef, key: input.snapshot.key },
    findings: []
  }
  const files = {
    [INPUT_FILE]: JSON.stringify(input, null, 2) + '\n',
    'changes.diff': input.files.map((f) => f.diff.trimEnd() + '\n').join(''),
    'report-template.json': JSON.stringify(template, null, 2) + '\n',
    'report-schema.json': JSON.stringify(portableReportSchema(), null, 2) + '\n',
    'README.txt': REVIEW_INSTRUCTION + '\n\n固定审阅范围、版本、规则及逐文件差异见 review-input.json。填写 report-template.json，再导回同一快照。只在实际审阅过文件时提交 coveredFiles；可省略此字段。\n'
  }
  for (const [name, data] of Object.entries(files)) {
    const path = join(dir, name)
    await fs.writeFile(path, data, { encoding: 'utf8', flag: 'wx', mode: 0o600 })
    if (readOnly) await fs.chmod(path, 0o444)
  }
}
