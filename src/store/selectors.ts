/**
 * Derived views over the event log + weekly counters. Pure functions; hooks in ./index.ts wrap
 * them with useMemo. Definitions: docs/research/ux-mobile-progress.md "Derived selectors".
 */
import { MASTERY_WINDOW, cancelledSteps, inMasteryWindow } from './compaction'
import { dayKey, daysBetweenKeys, startOfIsoWeek } from './time'
import type { Ev, Streak, StreakRun, Weekly, WeeklySkill } from './types'

/** An event of a problem she typed herself ("Check my own problem"; `Attempt.own`). */
export function isOwnEvent(e: Ev): boolean {
  return 'own' in e && e.own === true
}

/**
 * The log without her own problems' events: what steers a set, the path's "You are here" and the review's picks.
 * Her own problem's difficulty is unknown, so it never decides what she practises next.
 */
export function withoutOwn(events: readonly Ev[]): Ev[] {
  return events.some(isOwnEvent) ? events.filter((e) => !isOwnEvent(e)) : (events as Ev[])
}

export interface MasteryInfo {
  /** Mean first-try step rate over the window (0..1) or null when never completed. */
  rate: number | null
  /** Window full (5), rate ≥ 0.8, no revealed steps, every final answer right. */
  mastered: boolean
  /** Completed attempts in the window (0..5). */
  count: number
  /** Epoch ms of the most recent event for this skill (any type), or null. */
  lastAt: number | null
  window: number
}

export const MASTERY_THRESHOLD = 0.8

/** What the mastery rule reads from one finished problem. */
export type MasteryEntry = Pick<Extract<Ev, { t: 'problem_done' }>, 'firstTryRate' | 'revealed' | 'finalCorrect'>

/**
 * The mastery rule on the window of finished problems, most recent first (normal mode with no line picked from
 * cards, `inMasteryWindow`; at most MASTERY_WINDOW):
 * the window is full, the mean first-try rate is at least 0.8, nothing was revealed and every final answer was right.
 * The rewards (store/rewards.ts) read the same rule.
 */
export function windowMastered(done: readonly MasteryEntry[]): boolean {
  if (done.length < MASTERY_WINDOW) return false
  const rate = done.reduce((s, e) => s + e.firstTryRate, 0) / done.length
  return rate >= MASTERY_THRESHOLD && done.every((e) => e.revealed === 0 && e.finalCorrect)
}

function skillBuckets(weekly: Weekly, skill?: string): WeeklySkill[] {
  const out: WeeklySkill[] = []
  for (const skills of Object.values(weekly)) {
    for (const [k, w] of Object.entries(skills)) if (!skill || k === skill) out.push(w)
  }
  return out
}

export function mastery(events: Ev[], skill: string): MasteryInfo {
  const done: Extract<Ev, { t: 'problem_done' }>[] = []
  let lastAt: number | null = null
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i]!
    if (!('skill' in e) || e.skill !== skill) continue
    if (lastAt === null || e.at > lastAt) lastAt = e.at
    if (inMasteryWindow(e) && done.length < MASTERY_WINDOW) done.push(e)
  }
  if (done.length === 0) return { rate: null, mastered: false, count: 0, lastAt, window: MASTERY_WINDOW }
  const rate = done.reduce((s, e) => s + e.firstTryRate, 0) / done.length
  return { rate, mastered: windowMastered(done), count: done.length, lastAt, window: MASTERY_WINDOW }
}

export interface ModuleMastery {
  /** Mean of family rates that have data, or null. */
  rate: number | null
  masteredCount: number
  practicedCount: number
  total: number
  /** Every family mastered (never a lock — a state). */
  complete: boolean
  lastAt: number | null
}

export function moduleMastery(events: Ev[], skills: string[]): ModuleMastery {
  const infos = skills.map((s) => mastery(events, s))
  const withData = infos.filter((m) => m.rate !== null)
  const rate = withData.length ? withData.reduce((s, m) => s + (m.rate ?? 0), 0) / withData.length : null
  const lastAt = infos.reduce<number | null>((acc, m) => (m.lastAt !== null && (acc === null || m.lastAt > acc) ? m.lastAt : acc), null)
  const masteredCount = infos.filter((m) => m.mastered).length
  return {
    rate,
    masteredCount,
    practicedCount: withData.length,
    total: skills.length,
    complete: skills.length > 0 && masteredCount === skills.length,
    lastAt,
  }
}

export interface RatioInfo {
  numerator: number
  denominator: number
  /** null when the denominator is 0. */
  rate: number | null
}

function ratio(numerator: number, denominator: number): RatioInfo {
  return { numerator, denominator, rate: denominator > 0 ? numerator / denominator : null }
}

/** hints ÷ accepted steps (events + weekly), optionally for one skill. */
export function hintRate(events: Ev[], weekly: Weekly, skill?: string): RatioInfo {
  let hints = 0
  let steps = 0
  const cancelled = cancelledSteps(events)
  events.forEach((e, i) => {
    if (skill && 'skill' in e && e.skill !== skill) return
    if (e.t === 'hint') hints += 1
    else if (e.t === 'step_accepted' && !cancelled.has(i)) steps += 1
  })
  for (const w of skillBuckets(weekly, skill)) {
    hints += w.hints
    steps += w.steps
  }
  return ratio(hints, steps)
}

/** first-try accepted steps ÷ accepted steps. */
export function firstTryRate(events: Ev[], weekly: Weekly, skill?: string): RatioInfo {
  let first = 0
  let steps = 0
  const cancelled = cancelledSteps(events)
  events.forEach((e, i) => {
    if (e.t !== 'step_accepted' || (skill && e.skill !== skill) || cancelled.has(i)) return
    steps += 1
    if (e.firstTry) first += 1
  })
  for (const w of skillBuckets(weekly, skill)) {
    first += w.firstTry
    steps += w.steps
  }
  return ratio(first, steps)
}

/** property chips answered correctly ÷ answered (skipped/off never count). */
export function propertyAccuracy(events: Ev[], weekly: Weekly, skill?: string): RatioInfo {
  let correct = 0
  let answered = 0
  const cancelled = cancelledSteps(events)
  events.forEach((e, i) => {
    if (e.t !== 'step_accepted' || (skill && e.skill !== skill) || cancelled.has(i)) return
    if (e.property === 'correct' || e.property === 'wrong') answered += 1
    if (e.property === 'correct') correct += 1
  })
  for (const w of skillBuckets(weekly, skill)) {
    correct += w.propCorrect
    answered += w.propAnswered
  }
  return ratio(correct, answered)
}

/** Drill accuracy (which-property + legal-or-illegal), optionally by kind. */
export function drillAccuracy(events: Ev[], weekly: Weekly, kind?: 'property' | 'legal'): RatioInfo {
  let correct = 0
  let answered = 0
  for (const e of events) {
    if (e.t !== 'drill_answer' || (kind && e.kind !== kind)) continue
    answered += 1
    if (e.correct) correct += 1
  }
  if (!kind) {
    for (const w of skillBuckets(weekly)) {
      correct += w.drillCorrect
      answered += w.drillAnswered
    }
  }
  return ratio(correct, answered)
}

export interface PatternCount {
  pattern: string
  thisWeek: number
  before: number
}

/**
 * Error-pattern counts from `step_rejected` / `final_answer` events with a `pattern`, split into the
 * current ISO week vs everything before (events + all weekly buckets). Sorted by thisWeek desc,
 * then before desc.
 */
export function patternCounts(events: Ev[], weekly: Weekly, now = Date.now()): PatternCount[] {
  const weekStart = startOfIsoWeek(now)
  const map = new Map<string, PatternCount>()
  const get = (p: string): PatternCount => {
    let c = map.get(p)
    if (!c) {
      c = { pattern: p, thisWeek: 0, before: 0 }
      map.set(p, c)
    }
    return c
  }
  for (const e of events) {
    if ((e.t !== 'step_rejected' && e.t !== 'final_answer') || !e.pattern) continue
    const c = get(e.pattern)
    if (e.at >= weekStart) c.thisWeek += 1
    else c.before += 1
  }
  for (const w of skillBuckets(weekly)) {
    for (const [p, n] of Object.entries(w.patterns)) get(p).before += n
  }
  return [...map.values()].sort((a, b) => b.thisWeek - a.thisWeek || b.before - a.before || a.pattern.localeCompare(b.pattern))
}

export interface Habits {
  done: number
  abandoned: number
  /** Total foreground seconds across completed problems (events only). */
  secs: number
}

export function habits(events: Ev[], weekly: Weekly): Habits {
  let done = 0
  let abandoned = 0
  let secs = 0
  for (const e of events) {
    if (e.t === 'problem_done') {
      done += 1
      secs += e.secs
    } else if (e.t === 'problem_abandoned') abandoned += 1
  }
  for (const w of skillBuckets(weekly)) {
    done += w.done
    abandoned += w.abandoned
  }
  return { done, abandoned, secs }
}

/** Skills that appear anywhere in events or weekly (for the progress table). */
export function knownSkills(events: Ev[], weekly: Weekly): string[] {
  const set = new Set<string>()
  for (const e of events) if ('skill' in e) set.add(e.skill)
  for (const skills of Object.values(weekly)) for (const k of Object.keys(skills)) set.add(k)
  return [...set].sort()
}

// ---------------------------------------------------------------------------
// Streak (a number, never a warning)
// ---------------------------------------------------------------------------

/** A clock or a time zone can be this many days ahead without the days after it being a mistake to throw away. */
const DAYS_AHEAD = 2
/** A run this long was no accident of a wrong clock: the run before it is over. */
const REAL_RUN = 7

/** Both runs of a streak: the one she is on, and the one a gap (or a wrong clock) ended. */
function runsOf(streak: Streak): StreakRun[] {
  const run: StreakRun = { lastDay: streak.lastDay, count: streak.count }
  return [run, ...(streak.before ? [streak.before] : [])].filter((r) => r.lastDay !== '')
}

/** `run` as the streak, with the one of the `others` that is worth going back to. */
function streakWith(run: StreakRun, others: readonly StreakRun[]): Streak {
  let before: StreakRun | undefined
  for (const r of others) if (!before || r.count > before.count) before = r
  return before ? { lastDay: run.lastDay, count: run.count, before: { lastDay: before.lastDay, count: before.count } } : { lastDay: run.lastDay, count: run.count }
}

/**
 * New streak after completing a problem on `today` ('YYYY-MM-DD'). Both runs are tried, and the longest one that goes on
 * is the streak: after a day under a wrong date, the run she was on goes on as soon as the date is right again. Where
 * `today` is a day or two before the run's last day (the clock was ahead, or she flew west), the run stays as it is.
 */
export function bumpStreak(streak: Streak, today: string): Streak {
  const runs = runsOf(streak)
  let best: { from: StreakRun; run: StreakRun } | null = null
  for (const from of runs) {
    const gap = daysBetweenKeys(from.lastDay, today)
    if (gap > 1 || gap < -DAYS_AHEAD) continue
    const run = gap === 1 ? { lastDay: today, count: from.count + 1 } : from
    if (!best || run.count > best.run.count) best = { from, run }
  }
  if (best) {
    if (best.run === best.from && best.from === runs[0]) return streak
    return streakWith(best.run, runs.filter((r) => r !== best.from))
  }
  const [run, old] = runs
  return streakWith({ lastDay: today, count: 1 }, run && old && run.count >= REAL_RUN ? [run] : runs)
}

/**
 * Two copies of the day streak made one. Runs that touch or overlap are one run (nine days here and today there are
 * ten). The latest run that does not lie in the future is the streak; the best of the others is kept behind it.
 */
export function mergeStreak(a: Streak, b: Streak, now = Date.now()): Streak {
  const today = dayKey(now)
  const ahead = (r: StreakRun) => daysBetweenKeys(r.lastDay, today) < -DAYS_AHEAD
  const joined: StreakRun[] = []
  for (const r of [...runsOf(a), ...runsOf(b)].sort((x, y) => (x.lastDay < y.lastDay ? 1 : x.lastDay > y.lastDay ? -1 : y.count - x.count))) {
    const later = joined.at(-1)
    const gap = later ? daysBetweenKeys(r.lastDay, later.lastDay) : 0
    // The later run began the day after this one ended, or before that.
    if (later && later.count >= gap) joined[joined.length - 1] = { lastDay: later.lastDay, count: Math.max(later.count, gap + r.count) }
    else joined.push({ lastDay: r.lastDay, count: r.count })
  }
  if (joined.length === 0) return a
  const run = joined.find((r) => !ahead(r)) ?? joined[0]!
  const out = streakWith(run, joined.filter((r) => r !== run))
  return JSON.stringify(out) === JSON.stringify(streakWith(a, a.before ? [a.before] : [])) ? a : out
}

/** The streak from storage or a backup; one that cannot be read is no streak yet. */
export function normalizeStreak(raw: unknown): Streak {
  const run = (v: unknown): StreakRun | null => {
    const r = v as Partial<StreakRun> | null | undefined
    return typeof r?.count === 'number' && typeof r.lastDay === 'string' ? { lastDay: r.lastDay, count: r.count } : null
  }
  const streak = run(raw) ?? { lastDay: '', count: 0 }
  const before = run((raw as Partial<Streak> | null | undefined)?.before)
  return before ? { ...streak, before } : streak
}

/**
 * Streak as shown: still alive if the last completed day is today or yesterday (or, with a clock that was a little ahead,
 * tomorrow), else 0. Of two runs that are alive, the longer one: the other is from a wrong date.
 */
export function currentStreak(streak: Streak, now = Date.now()): number {
  const today = dayKey(now)
  return runsOf(streak).reduce((most, run) => {
    const gap = daysBetweenKeys(run.lastDay, today)
    return gap <= 1 && gap >= -DAYS_AHEAD ? Math.max(most, run.count) : most
  }, 0)
}

// ---------------------------------------------------------------------------
// Weak-spot sampling
// ---------------------------------------------------------------------------

export interface WeightedSkill {
  skill: string
  weight: number
  info: MasteryInfo
}

/** Weight = 1 − rate (never below 0.05); never-practiced families get 0.6; mastered ones 0.05. */
export function weakSpotWeights(events: Ev[], skills: string[]): WeightedSkill[] {
  return skills.map((skill) => {
    const info = mastery(events, skill)
    let weight: number
    if (info.rate === null) weight = 0.6
    else if (info.mastered) weight = 0.05
    else weight = Math.max(0.05, 1 - info.rate)
    return { skill, weight, info }
  })
}

// ---------------------------------------------------------------------------
// Guided mode: a step type picked right twice is typed the next time
// ---------------------------------------------------------------------------

/** Right picks of one step type, since she last typed one herself, that make her type the next one. */
export const PICKS_BEFORE_TYPING = 2

/**
 * Lines of this step type (`step_accepted.rule`, the engine's reading of the path step's move) picked from cards since she last typed
 * one herself. A typed line of the type starts the count again; a line shown by the hint ("Show the step") and an
 * undone line count for neither.
 */
export function picksSinceTyped(events: readonly Ev[], rule: string): number {
  const cancelled = cancelledSteps(events)
  let n = 0
  events.forEach((e, i) => {
    if (e.t !== 'step_accepted' || e.rule !== rule || e.revealed || cancelled.has(i)) return
    n = e.via === 'card' ? n + 1 : 0
  })
  return n
}

/** She has picked this step type right twice since she last typed one: she types it this time (no cards). */
export function typeThisTime(events: readonly Ev[], rule: string | null | undefined): boolean {
  return Boolean(rule) && picksSinceTyped(events, rule!) >= PICKS_BEFORE_TYPING
}

/** Pick one skill by weight using a unit random `u` in [0,1). */
export function pickWeakSpot(weights: WeightedSkill[], u: number): string | null {
  const total = weights.reduce((s, w) => s + w.weight, 0)
  if (total <= 0) return null
  let r = Math.min(Math.max(u, 0), 0.999999) * total
  for (const w of weights) {
    r -= w.weight
    if (r < 0) return w.skill
  }
  return weights[weights.length - 1]?.skill ?? null
}
