import { randomUUID } from 'crypto'
import { promises as fsp } from 'fs'

export function isMissing(error: unknown): boolean {
  return (error as NodeJS.ErrnoException).code === 'ENOENT'
}

export async function readJSON<T>(file: string): Promise<T | undefined> {
  try { return JSON.parse(await fsp.readFile(file, 'utf8')) as T }
  catch (e) { if (!isMissing(e)) throw e }
}

export async function writeAtomic(file: string, text: string): Promise<void> {
  const temp = file + '.' + randomUUID() + '.tmp'
  try {
    await fsp.writeFile(temp, text, 'utf8')
    await fsp.rename(temp, file)
  } finally {
    await fsp.rm(temp, { force: true })
  }
}

const queues = new Map<string, Promise<unknown>>()

/** Serialize operations that update shared state for one Wiki. */
export async function wikiQueue<T>(key: string, run: () => Promise<T>): Promise<T> {
  const prev = queues.get(key) ?? Promise.resolve()
  const next = prev.then(run, run)
  queues.set(key, next)
  try { return await next }
  finally { if (queues.get(key) === next) queues.delete(key) }
}
