/**
 * The SAT questions (content/sat/registry.ts), fetched the way the app fetches any part of itself (src/lazyRetry.ts): a
 * second try, then a `ChunkError`, which the error screen answers with one reload (a new release replaced the files).
 */
import { satPreview } from '@/content/sat/gate'
import { loadSatItems } from '@/content/sat/registry'
import { importWithRetry } from '@/lazyRetry'

export function fetchSatItems(): Promise<void> {
  // Rows nobody has read yet are for looking at a screen on this computer only; satPreview() is false in a build.
  return importWithRetry(() => loadSatItems({ drafts: satPreview() }), 'SatItems')
}
