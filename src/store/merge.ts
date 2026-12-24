/**
 * Two copies of the same progress made one: a backup merged into this device (./backup.ts), and two open tabs that both
 * hold work the other has not seen (./storage.ts). Pure.
 *
 * The rule that keeps every problem counted once: a finished problem is either in the log or in the weekly counters
 * (and the mistake cards), never in both, on each side. The counters say which events they hold (./ledger.ts), so an
 * event that is in a side's log and in its counters (an older build's tab wrote its log over a folded one) is known, and
 * leaves the log without being counted again.
 *
 * The two sides may have folded up to different days. An event that one side folded and the other still has in its log
 * goes into the counters of that other side as well. Then the counters are merged by the larger number (a problem both
 * sides folded is in both numbers once) and the logs by event. An event that no side has folded stays in the log for the
 * next compaction, and so do the mastery window (the last five problems of a type) and the chests, however old. An old
 * window problem that only one side has is one the other side never saw: had it folded that problem, it would have five
 * newer ones of the type, and then this one is not in the window.
 */
import { foldOut, windowIndices } from './compaction'
import { countsIn, eventKey, isCounted, ledgerOf, openKeys, withLedger, type Ledger } from './ledger'
import { addDays, foldRewards, mergeRewards, settleDays } from './rewards'
import { mergeStreak } from './selectors'
import type { StudySet } from './studySets'
import { dayKey } from './time'
import type { Ev, RewardsState, Streak, Weekly, WeeklySkill } from './types'

export { eventKey, mergeStreak }

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------

function answered(e: Ev): boolean {
  return e.t === 'step_accepted' && (e.property === 'correct' || e.property === 'wrong')
}

/**
 * One event both sides have: `a`, with the property she answered on the other side and the folded mark of either. Of two
 * finishes of one attempt (open in two tabs that could not save) the first is the finish.
 */
function sameEvent(a: Ev, b: Ev): Ev {
  let out = a.t === 'problem_done' && b.at < a.at ? b : a
  if (a.t === 'step_accepted' && b.t === 'step_accepted' && !answered(a) && answered(b)) out = { ...a, property: b.property }
  if ((a.folded || b.folded) && !out.folded) out = { ...out, folded: true }
  return out
}

// ---------------------------------------------------------------------------
// Weekly counters
// ---------------------------------------------------------------------------

function mergeWeeklySkill(a: WeeklySkill, b: WeeklySkill): WeeklySkill {
  // Without provenance, per-field max is the safe merge (never double-counts a re-imported backup).
  const patterns: Record<string, number> = { ...a.patterns }
  for (const [k, v] of Object.entries(b.patterns)) patterns[k] = Math.max(patterns[k] ?? 0, v)
  return {
    steps: Math.max(a.steps, b.steps),
    firstTry: Math.max(a.firstTry, b.firstTry),
    revealed: Math.max(a.revealed, b.revealed),
    hints: Math.max(a.hints, b.hints),
    propAnswered: Math.max(a.propAnswered, b.propAnswered),
    propCorrect: Math.max(a.propCorrect, b.propCorrect),
    patterns,
    done: Math.max(a.done, b.done),
    abandoned: Math.max(a.abandoned, b.abandoned),
    drillAnswered: Math.max(a.drillAnswered ?? 0, b.drillAnswered ?? 0),
    drillCorrect: Math.max(a.drillCorrect ?? 0, b.drillCorrect ?? 0),
  }
}

export function mergeWeekly(a: Weekly, b: Weekly): Weekly {
  const out: Weekly = {}
  for (const [week, skills] of Object.entries(a)) out[week] = { ...skills }
  for (const [week, skills] of Object.entries(b)) {
    const target = (out[week] ??= {})
    for (const [skill, w] of Object.entries(skills)) target[skill] = target[skill] ? mergeWeeklySkill(target[skill], w) : w
  }
  return out
}

/** Does `b` count anything `a` does not (a problem type, a week, a larger number)? */
function countsMore(b: Weekly, a: Weekly): boolean {
  for (const [week, skills] of Object.entries(b)) {
    for (const [skill, w] of Object.entries(skills)) {
      const mine = a[week]?.[skill]
      if (!mine) return true
      for (const [k, v] of Object.entries(w)) {
        if (k !== 'patterns' && typeof v === 'number' && v > ((mine as unknown as Record<string, number>)[k] ?? 0)) return true
      }
      for (const [k, v] of Object.entries(w.patterns)) if (v > (mine.patterns[k] ?? 0)) return true
    }
  }
  return false
}

// ---------------------------------------------------------------------------
// The progress
// ---------------------------------------------------------------------------

export interface Progress {
  events: Ev[]
  weekly: Weekly
  streak: Streak
  rewards: RewardsState
}

export interface MergedProgress extends Progress {
  /** Events of `b` that `a` did not have, in the log or (old ones) in its counters. */
  added: number
}

interface Book extends Ledger {
  /** The counters say themselves what they hold (or hold nothing). If not, it is taken from the rewards' mark. */
  sure: boolean
}

/**
 * What a side's counters hold. Counters from an older build have no note: then it is every event before the rewards'
 * mark that is not in the side's own log. A mark in the future (a wrong clock) says no more than "until now".
 */
export function bookOf(side: Pick<Progress, 'events' | 'weekly' | 'rewards'>, now: number): Book {
  const ledger = ledgerOf(side.weekly)
  if (ledger) return { ...ledger, sure: true }
  if (countsIn(side.weekly) === 0) return { through: 0, open: new Set(), sure: true }
  const through = Math.min(side.rewards.foldedThrough, now)
  return { through, open: new Set(openKeys(side.events, through)), sure: false }
}

/** A side's rewards with its days settled and its cards folded up to `mark`, as the compaction would have done. */
function foldedTo(side: Progress, book: Ledger, mark: number, goal: number): RewardsState {
  if (side.rewards.foldedThrough >= mark) return side.rewards
  // A wrong clock moved the mark back, and this log is an old one: what the cards hold already is not folded again.
  const counted = side.rewards.countedThrough ?? 0
  const events = side.events.map((e) => (e.at < counted && !e.folded && isCounted(book, e) ? { ...e, folded: true as const } : e))
  const { days } = settleDays(side.rewards, events, goal, mark)
  return foldRewards(days === side.rewards.days ? side.rewards : { ...side.rewards, days }, events, mark)
}

/**
 * A side's rewards with the days settled that the other side has settled already. The other side's record of a day stands
 * (once old events have left the log, a day read again would not pay what it paid), except on the days in `more`, where
 * this side has work the other never saw: those are read again over both logs together.
 */
function settledTo(side: Progress, through: string, events: readonly Ev[], more: ReadonlySet<string>, goal: number): Progress {
  const { rewards } = side
  if (rewards.settledThrough === through) return side
  if (rewards.settledThrough > through) return { ...side, rewards: { ...rewards, settledThrough: through } }
  const { days } = settleDays(rewards, events, goal, new Date(`${addDays(through, 1)}T12:00:00`).getTime())
  const kept = Object.fromEntries(Object.entries(days).filter(([day]) => more.has(day) || rewards.days[day] !== undefined))
  for (const [day, mark] of Object.entries(rewards.days)) if (!more.has(day)) kept[day] = mark
  return { ...side, rewards: { ...rewards, days: kept, settledThrough: through } }
}

/**
 * Progress whose log and counters came from two writers, made whole: the events that the counters hold already leave the
 * log. The same object when there are none.
 */
export function tidied<P extends Progress>(p: P, goal: number): P {
  const book = ledgerOf(p.weekly)
  if (!book) return p
  const events = p.events.filter((e) => !isCounted(book, e))
  if (events.length === p.events.length) return p
  return { ...p, events, rewards: foldedTo(p, book, book.through, goal) }
}

/**
 * `a` and `b` as one. `goals`: each side's daily goal, for the days of the events that leave the log. Merging the same
 * `b` twice changes nothing the second time; where `b` adds nothing, `a`'s own objects come back. The caller settles the
 * rewards' days again over the merged log (two devices may have met the goal together).
 */
export function mergeProgress(a: Progress, b: Progress, goals: { a: number; b: number }, now = Date.now()): MergedProgress {
  const bookA = bookOf(a, now)
  const bookB = bookOf(b, now)
  const mark = Math.max(bookA.through, bookB.through)

  // Every event of either side once, in the order of time.
  const waiting = new Map<string, number[]>()
  const joined = a.events.map((e, i) => {
    const key = eventKey(e)
    const at = waiting.get(key)
    if (at) at.push(i)
    else waiting.set(key, [i])
    return { e, key, inA: true, inB: false }
  })
  const onlyB: typeof joined = []
  for (const e of b.events) {
    const key = eventKey(e)
    const i = waiting.get(key)?.shift()
    if (i === undefined) onlyB.push({ e, key, inA: false, inB: true })
    else joined[i] = { e: sameEvent(joined[i]!.e, e), key, inA: true, inB: true }
  }
  const changed = onlyB.length > 0 || joined.some((x, i) => x.e !== a.events[i])
  const all = changed ? [...joined, ...onlyB].sort((x, y) => x.e.at - y.e.at) : joined
  const events = all.map((x) => x.e)

  // What one side has folded leaves the log, into the counters of the side that does not hold it yet. What is in a
  // side's log although its own counters hold it leaves in any case.
  const window = windowIndices(events)
  const holds = (book: Book, x: (typeof all)[number]) => isCounted(book, x.e, x.key)
  const stale = all.map((x) => (x.inA && holds(bookA, x)) || (x.inB && holds(bookB, x)))
  const folded = all.map((x) => holds(bookA, x) || holds(bookB, x))
  const leaves = (_e: Ev, i: number) => stale[i]! || (folded[i]! && !window.has(i))
  // An event only the other side has is new to this side's counters, if they can say so.
  const lacks = (book: Book, own: boolean, x: (typeof all)[number]) => (own || book.sure) && !holds(book, x)
  const foldA = foldOut(events, a.weekly, (e, i) => leaves(e, i) && lacks(bookA, all[i]!.inA, all[i]!))
  const foldB = foldOut(events, b.weekly, (e, i) => leaves(e, i) && lacks(bookB, all[i]!.inB, all[i]!))
  const log = events.filter((e, i) => !leaves(e, i))
  const weeklyA = foldA.folded > 0 ? foldA.weekly : a.weekly
  const grew = countsMore(foldB.weekly, weeklyA)
  const weekly = withLedger(grew ? mergeWeekly(weeklyA, foldB.weekly) : weeklyA, mark, openKeys(log, mark))

  // A day settled ahead of time was a wrong clock.
  const yesterday = addDays(dayKey(now), -1)
  const latest = a.rewards.settledThrough > b.rewards.settledThrough ? a.rewards.settledThrough : b.rewards.settledThrough
  const through = latest > yesterday ? yesterday : latest
  const foldMark = Math.max(a.rewards.foldedThrough, b.rewards.foldedThrough, mark)
  /** The days on which only this side has work: not in the other log, and not in the counters the other folded. */
  const alone = (x: (typeof all)[number], other: Book, here: boolean, there: boolean) => here && !there && !holds(other, x)
  const daysOf = (own: (x: (typeof all)[number]) => boolean) => new Set(all.filter(own).map((x) => dayKey(x.e.at)))
  const rewardsOf = (side: Progress, book: Book, goal: number, more: () => ReadonlySet<string>) =>
    foldedTo(through && side.rewards.settledThrough !== through ? settledTo(side, through, events, more(), goal) : side, book, foldMark, goal)
  const rewards = mergeRewards(
    rewardsOf(a, bookA, goals.a, () => daysOf((x) => alone(x, bookB, x.inA, x.inB))),
    rewardsOf(b, bookB, goals.b, () => daysOf((x) => alone(x, bookA, x.inB, x.inA))),
  )
  let inLog = 0
  let left = 0
  let intoA = 0
  all.forEach((x, i) => {
    if (x.inA || stale[i]) return
    if (!leaves(x.e, i)) inLog += 1
    else {
      left += 1
      if (lacks(bookA, false, x)) intoA += 1
    }
  })
  return {
    events: changed || log.length !== a.events.length ? log : a.events,
    weekly,
    streak: mergeStreak(a.streak, b.streak, now),
    rewards: JSON.stringify(rewards) === JSON.stringify(a.rewards) ? a.rewards : rewards,
    added: inLog + (grew ? left : intoA),
  }
}

// ---------------------------------------------------------------------------
// Study sets of two tabs
// ---------------------------------------------------------------------------

/**
 * Two tabs' study sets. `base` is what both had last: a set in `base` that one side no longer has was deleted there, and
 * stays deleted unless the other side changed it since. A set `base` does not have is new. A set on both sides: the one
 * changed last, with the best match time of the two. The order is `theirs`, then the new ones of `mine`.
 */
export function joinStudySets(base: readonly StudySet[], mine: readonly StudySet[], theirs: StudySet[]): StudySet[] {
  const before = new Map(base.map((s) => [s.id, s]))
  const here = new Map(mine.map((s) => [s.id, s]))
  const there = new Set(theirs.map((s) => s.id))
  const deletedElsewhere = (s: StudySet) => {
    const old = before.get(s.id)
    return old !== undefined && s.updatedAt <= old.updatedAt
  }
  const out: StudySet[] = []
  for (const s of theirs) {
    const m = here.get(s.id)
    if (!m) {
      if (!deletedElsewhere(s)) out.push(s)
      continue
    }
    const newer = m.updatedAt > s.updatedAt ? m : s
    const best = Math.min(m.bestMatchMs ?? Infinity, s.bestMatchMs ?? Infinity)
    out.push(best === (newer.bestMatchMs ?? Infinity) ? newer : { ...newer, bestMatchMs: best })
  }
  for (const m of mine) if (!there.has(m.id) && !deletedElsewhere(m)) out.push(m)
  return out.length === theirs.length && out.every((s, i) => s === theirs[i]) ? theirs : out
}
