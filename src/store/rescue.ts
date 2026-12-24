/**
 * "Copy my progress": everything saved on this device as text, straight from storage. It is what the error screens hand
 * her when the app itself cannot run, so it uses no store state and never throws. The text is a backup file: Import on
 * the Progress page takes it. A slice that cannot be read goes along as it is (`unreadable`), for someone to repair.
 */
import { BACKUP_APP_ID } from './backup'
import { BAD_PREFIX, SLICES, STORAGE_KEYS } from './storage'

/** Not hers to carry to another device: the open problem and the PIN gate stay here. */
const LEFT_OUT = new Set(['attempt', 'auth', 'meta'])

export function rescueText(now = Date.now()): string {
  const file: Record<string, unknown> = { app: BACKUP_APP_ID, schemaVersion: 1, exportedAt: new Date(now).toISOString() }
  const unreadable: Record<string, string> = {}
  const read = (key: string): string | null => {
    try {
      return window.localStorage.getItem(key)
    } catch {
      return null
    }
  }
  for (const slice of SLICES) {
    const bad = read(BAD_PREFIX + slice)
    if (bad !== null) unreadable[BAD_PREFIX + slice] = bad
    const raw = read(STORAGE_KEYS[slice])
    if (raw === null) continue
    try {
      const value = JSON.parse(raw) as unknown
      if (slice === 'meta') file.schemaVersion = (value as { schemaVersion?: number } | null)?.schemaVersion ?? 1
      if (!LEFT_OUT.has(slice)) file[slice] = value
    } catch {
      unreadable[STORAGE_KEYS[slice]] = raw
    }
  }
  if (Object.keys(unreadable).length > 0) file.unreadable = unreadable
  return JSON.stringify(file)
}
