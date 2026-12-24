/**
 * Test helper: a student who was here before the first-run picker came to both editions (session/firstRun.ts). Home
 * opens on its usual screen for her, on the last unit of a class she never chose a unit in. Her old streak is over, so
 * nothing else on the page changes. Call it after `resetStoreForTests()`. Not part of the app bundle.
 */
import { useStore } from '@/store'

export function returningStudent(): void {
  useStore.setState((s) => ({
    meta: { ...s.meta, createdAt: '2026-09-15T12:00:00.000Z' },
    streak: { lastDay: '2026-09-20', count: 1 },
  }))
}
