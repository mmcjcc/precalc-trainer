/**
 * Once at start, before old events are folded away (main.tsx calls it before `bootStore()`):
 *
 * 1. Test mode. Until December 2026 a timed set switched the setting on and put it back at its end; a set she left half
 *    way kept it on, and her homework was timed and stayed out of the mastery bars. It is put back here, once.
 * 2. The SAT sets from before SAT practice become lines of her history. This waits for the release gate, because until
 *    then those sets are still what the app offers.
 *
 * Every step checks what is on the device before it removes anything, and may run again.
 */
import { SAT_DOMAINS } from '@/content/sat/skills'
import { satOpen } from '@/content/sat/gate'
import { isFirstTryRight, isSession, reviewStorageKey, slotEvents, type ReviewSession } from '@/pages/review/session'
import { useStore, type SatResult } from '@/store'
import { safeRead, safeRemove, safeWrite, STORAGE_KEYS } from '@/store/storage'

/** The mixed set and the four domain sets. */
export const OLD_SAT_REVIEWS: readonly string[] = ['sat', ...SAT_DOMAINS.map((d) => d.reviewId)]

function readSession(reviewId: string): ReviewSession | null {
  const raw = safeRead<unknown>(reviewStorageKey(reviewId))
  return isSession(raw) && raw.reviewId === reviewId ? raw : null
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function repairTestMode(): void {
  const left = [...OLD_SAT_REVIEWS, 'unit1'].flatMap((id) => {
    const session = readSession(id)
    return session?.testModeBefore !== undefined ? [session] : []
  })
  if (left.length === 0) return
  const store = useStore.getState()
  const stuck = left.some((s) => s.timed && s.index < s.problems.length && s.testModeBefore === false)
  if (stuck && store.settings.testMode) {
    store.setSettings({ testMode: false })
    const saved = safeRead<unknown>(STORAGE_KEYS.settings)
    // Not on the device (storage full): leave the mark, so the next start tries again.
    if (!isObj(saved) || saved.testMode !== false) return
  }
  // Without the mark this happens once: test mode is hers to switch on again.
  for (const { testModeBefore: _mark, ...session } of left) safeWrite(reviewStorageKey(session.reviewId), session)
  if (useStore.getState().settings.testMode) {
    // A second set started after the leak saved "on", which looks just like her own choice: so say it.
    store.toast('Test mode is on: problems are timed and stay out of your mastery bars.', { detail: 'You can turn it off in Settings.' })
  }
}

/** A set as a line of her history, from the events still in the log; null when none of its problems is there. */
function earlierResult(session: ReviewSession): SatResult | null {
  const events = useStore.getState().events
  const done = session.problems.flatMap((problem, i) => {
    if (session.status[i] !== 'done') return []
    const slot = slotEvents(events, session.attemptIds[i] ?? null)
    const end = slot.find((e) => e.t === 'problem_done')
    if (end?.t !== 'problem_done') return []
    const prefix = problem.topicId.split(':')[0]
    const domain = SAT_DOMAINS.find((d) => d.id === prefix) ?? SAT_DOMAINS.find((d) => d.reviewId === session.reviewId)
    return [{ domain: domain?.id ?? 'algebra', right: isFirstTryRight(slot), from: slot[0]!.at, to: end.at, secs: end.secs }]
  })
  if (done.length === 0) return null
  const right = done.filter((d) => d.right).length
  const secs = done.reduce((s, d) => s + (Number.isFinite(d.secs) ? Math.max(0, d.secs) : 0), 0)
  return {
    v: 1,
    id: `earlier-${session.seed}`,
    kind: 'earlier',
    mode: 'practice',
    startedAt: Math.min(...done.map((d) => d.from)),
    endedAt: Math.max(...done.map((d) => d.to)),
    pauses: 0,
    awaySecs: 0,
    seenBefore: 0,
    modules: [{ section: 'math', stage: 0, limitSecs: null, usedSecs: Math.round(secs), asked: done.length, right, blank: 0 }],
    earlier: SAT_DOMAINS.flatMap((d) => {
      const mine = done.filter((x) => x.domain === d.id)
      return mine.length > 0 ? [{ domain: d.id, right: mine.filter((x) => x.right).length, finished: mine.length }] : []
    }),
  }
}

function moveOldSets(): void {
  for (const id of OLD_SAT_REVIEWS) {
    const session = readSession(id)
    if (!session) continue
    const result = earlierResult(session)
    if (result) {
      useStore.getState().addSatResult(result)
      const saved = safeRead<unknown>(STORAGE_KEYS.satResults)
      // The set stays until its line is on the device.
      if (!Array.isArray(saved) || !saved.some((r) => isObj(r) && r.id === result.id)) continue
    }
    safeRemove(reviewStorageKey(id))
  }
}

export function migrateSat(): void {
  try {
    repairTestMode()
    if (satOpen()) moveOldSets()
  } catch (error) {
    // The app must start whatever an old save holds.
    console.error('Old SAT sets could not be moved', error)
  }
}
