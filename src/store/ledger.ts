/**
 * Which finished work the weekly counters already hold.
 *
 * An old event leaves the log and enters the counters (./compaction.ts), so it must be in one of the two, never in both.
 * The log and the counters are two keys in storage, and they can come from two different writers: a tab that still runs
 * an older build writes its whole unfolded log beside counters that hold most of it, and two tabs can write in the same
 * instant. So the counters say themselves what is in them: every event before `through`, except the ones named in
 * `open` (the problems kept in the log for the mastery window, and work that arrived later under an earlier date).
 *
 * The note lives inside `pct.weekly`, as a week without problem types whose name is the note: it travels with the
 * counters into storage, a backup and another device, and an older build passes over an empty week. `n` is the sum of all
 * counters: when an older build has folded more into them since, it no longer fits, and the note is void.
 */
import type { Ev, Weekly } from './types'

/**
 * Two events with the same key are the same event. A line is its attempt, its place and its time: `answerProperty`
 * changes its `property` later. An attempt is finished once, so its finish is the attempt. `folded` is bookkeeping, not
 * something she did.
 */
export function eventKey(e: Ev): string {
  if (e.t === 'step_accepted') return `line|${e.attemptId}|${e.stepIdx}|${e.at}`
  if (e.t === 'problem_done') return `done|${e.attemptId}`
  const rec = e as unknown as Record<string, unknown>
  return Object.keys(rec)
    .filter((k) => k !== 'folded' && rec[k] !== undefined)
    .sort()
    .map((k) => `${k}=${JSON.stringify(rec[k])}`)
    .join('|')
}

export interface Ledger {
  /** Every event before this time is in the counters ... */
  through: number
  /** ... except these (`eventKey`), which are still in the log. */
  open: ReadonlySet<string>
}

const NOTE = 'counted '

const isNote = (week: string) => week.startsWith(NOTE)

/** The sum of all counters. */
export function countsIn(weekly: Weekly): number {
  let n = 0
  for (const skills of Object.values(weekly)) {
    for (const w of Object.values(skills)) {
      for (const v of Object.values(w)) if (typeof v === 'number') n += v
      for (const v of Object.values(w.patterns)) n += v
    }
  }
  return n
}

function readNote(weekly: Weekly): Ledger | null {
  const notes = Object.keys(weekly).filter(isNote)
  if (notes.length !== 1) return null
  try {
    const v = JSON.parse(notes[0]!.slice(NOTE.length)) as { t?: unknown; n?: unknown; k?: unknown }
    if (typeof v.t !== 'number' || !Array.isArray(v.k) || v.n !== countsIn(weekly)) return null
    return { through: v.t, open: new Set(v.k as string[]) }
  } catch {
    return null
  }
}

const read = new WeakMap<Weekly, Ledger | null>()

/** The note in these counters; null when there is none, or it no longer fits them. */
export function ledgerOf(weekly: Weekly): Ledger | null {
  let ledger = read.get(weekly)
  if (ledger === undefined) {
    ledger = readNote(weekly)
    read.set(weekly, ledger)
  }
  return ledger
}

/** The counters without the note. */
export function withoutLedger(weekly: Weekly): Weekly {
  return Object.keys(weekly).some(isNote) ? Object.fromEntries(Object.entries(weekly).filter(([week]) => !isNote(week))) : weekly
}

/** The counters with this note, the same object when they have it already. */
export function withLedger(weekly: Weekly, through: number, open: Iterable<string>): Weekly {
  if (through <= 0) return withoutLedger(weekly)
  const now = ledgerOf(weekly)
  const names = new Set(open)
  if (now && now.through === through && now.open.size === names.size && [...names].every((k) => now.open.has(k))) return weekly
  const counters = withoutLedger(weekly)
  return { ...counters, [NOTE + JSON.stringify({ t: through, n: countsIn(counters), k: [...names] })]: {} }
}

/** Is this event in the counters the note describes? */
export function isCounted(ledger: Ledger, e: Ev, key = eventKey(e)): boolean {
  // A chest's opening is never folded (./compaction.ts `keptForGood`).
  return e.at < ledger.through && e.t !== 'chest_opened' && !ledger.open.has(key)
}

/** The events of a log that a note up to `through` has to name. */
export function openKeys(events: readonly Ev[], through: number): string[] {
  return events.filter((e) => e.at < through && e.t !== 'chest_opened').map((e) => eventKey(e))
}
