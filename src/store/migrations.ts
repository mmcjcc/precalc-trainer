/**
 * Changes of the saved shape, oldest first. The same list runs on what this device saved (./index.ts, before the slices
 * are read) and on a backup (./backup.ts `parseBackup`), so an old file and an old phone end up the same.
 *
 * To change a shape: raise `SCHEMA_VERSION` (./types.ts) and add a step whose `to` is the new number. A step gets the
 * raw slices as they were parsed (nothing is checked yet, and a slice may be missing) and returns them in the new shape.
 * Never edit a step that has shipped. A tab still running the old build stops saving when it sees the new number
 * (./storage.ts), so it cannot write the old shape over the new one.
 */
import { SCHEMA_VERSION } from './types'

export interface Migration {
  to: number
  run: (state: Record<string, unknown>) => Record<string, unknown>
}

export const MIGRATIONS: readonly Migration[] = []

/** `state` as saved by schema `from`, in the shape of `target`. */
export function migrateState(
  state: Record<string, unknown>,
  from: number,
  steps: readonly Migration[] = MIGRATIONS,
  target: number = SCHEMA_VERSION,
): Record<string, unknown> {
  let out = state
  for (const step of [...steps].sort((a, b) => a.to - b.to)) if (step.to > from && step.to <= target) out = step.run(out)
  return out
}
