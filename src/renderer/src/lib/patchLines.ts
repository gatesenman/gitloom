export type PatchLine = { t: ' ' | '+' | '-' | '@'; text: string; b?: number; a?: number }

export function parsePatch(patch: string): PatchLine[] {
  const lines: PatchLine[] = []
  let b = 0
  let a = 0
  let bLeft = 0
  let aLeft = 0
  for (const text of patch.split('\n')) {
    const hunk = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(text)
    if (hunk) {
      b = Number(hunk[1])
      a = Number(hunk[3])
      bLeft = Number(hunk[2] ?? 1)
      aLeft = Number(hunk[4] ?? 1)
      lines.push({ t: '@', text })
    } else if (text === '\\ No newline at end of file') {
      lines.push({ t: '@', text: '文件末尾没有换行符' })
    } else if (text.startsWith('+') && aLeft > 0) {
      lines.push({ t: '+', text: text.slice(1), a: a++ })
      aLeft--
    } else if (text.startsWith('-') && bLeft > 0) {
      lines.push({ t: '-', text: text.slice(1), b: b++ })
      bLeft--
    } else if (text.startsWith(' ') && bLeft > 0 && aLeft > 0) {
      lines.push({ t: ' ', text: text.slice(1), b: b++, a: a++ })
      bLeft--
      aLeft--
    }
  }
  return lines
}
