import { useCallback, useRef, useState } from 'react'
import { readLocal, writeLocal } from './workPresets'

/** The calling view remounts when the project, repo or preset changes. */
export function usePresetState<T>(key: string, initial: T) {
  const [value, setValue] = useState(() => readLocal(key, initial))
  const latest = useRef(value)
  const set = useCallback((update: T | ((previous: T) => T)) => {
    const next = typeof update === 'function' ? (update as (previous: T) => T)(latest.current) : update
    latest.current = next
    setValue(next)
    writeLocal(key, next)
  }, [key])
  return [value, set] as const
}
