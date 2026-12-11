import { randomUUID } from 'crypto'
import { promises as fsp } from 'fs'
import { join } from 'path'
import type { AISettings } from '../shared/types'
import type { WikiUsage } from '../shared/wiki'
import { chat, type ChatMessage } from './ai'
import { isMissing, readJSON } from './wikiStorage'

const localDay = (date: Date) => [
  date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')
].join('-')

export async function wikiUsage(root: string, now = new Date()): Promise<WikiUsage> {
  const day = localDay(now)
  const dir = join(root, 'usage', day)
  const entries = await fsp.readdir(dir).catch((e) => {
    if (isMissing(e)) return []
    throw e
  })
  const last = entries.filter((name) => /^\d+\.json$/.test(name))
    .sort((a, b) => parseInt(b) - parseInt(a))[0]
  const reserved = last ? (await readJSON<number>(join(dir, last))) ?? 0 : 0
  return { day, reserved }
}

class WikiBudgetExceeded extends Error {}

async function reserveTokens(root: string, amount: number, readCap: () => Promise<number>): Promise<void> {
  // Each amount can advance the same ledger position only once, even across app processes.
  for (;;) {
    const { day, reserved } = await wikiUsage(root)
    const next = reserved + amount
    if (next > await readCap()) throw new WikiBudgetExceeded()
    const dir = join(root, 'usage', day)
    const pending = join(dir, randomUUID() + '.tmp')
    await fsp.mkdir(dir, { recursive: true })
    try {
      await fsp.writeFile(pending, JSON.stringify(next), 'utf8')
      await fsp.link(pending, join(dir, reserved + '.json'))
      return
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
    } finally {
      await fsp.rm(pending, { force: true })
    }
  }
}

export async function callWikiModel(
  root: string, ai: AISettings | null | undefined, messages: ChatMessage[], maxTokens: number, readCap: () => Promise<number>
): Promise<{ text?: string; reason?: 'unconfigured' | 'budget' | 'failed' }> {
  if (!ai || !(ai.profiles?.length || ai.baseUrl)) return { reason: 'unconfigured' }
  const reserve = messages.reduce((n, m) => n + Buffer.byteLength(m.content, 'utf8') + 16, maxTokens)
  try {
    const text = await chat(ai, messages, {
      action: 'chat', maxTokens, temperature: 0.2, timeoutMs: 90_000,
      beforeAttempt: () => reserveTokens(root, reserve, readCap)
    })
    return text.trim() ? { text: text.trim() } : { reason: 'failed' }
  } catch (e) {
    return { reason: e instanceof WikiBudgetExceeded ? 'budget' : 'failed' }
  }
}
