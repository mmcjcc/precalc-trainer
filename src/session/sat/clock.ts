/**
 * The clock of an open run, apart from any screen, so that every way time can go wrong is tested with made-up times.
 *
 * It never counts ticks. The run holds the seconds a module has used; the mark holds when they were last brought up to
 * date; so the time left is always "until a certain moment", and a timer that fires late, or not at all for a while,
 * loses nothing. Seconds of work come from `performance.now()`, which does not follow the device's clock: setting that
 * clock changes nothing here.
 *
 * - Hidden tab, closed app, ×: the clock stands, and the time counts as time away.
 * - A laptop or phone that slept with the page open: one step of over 30 seconds is time away, not work.
 * - A reload: the seconds used are saved every few seconds; the time since the last save is time away (`wakeRun`).
 * - The break is the one exception: it ends at a time of day (testRun.ts).
 */
import { addAway, addWork, ASLEEP_SECS, type SatRunState } from './run'

/** Both clocks at one moment, in milliseconds. */
export interface Moment {
  /** `performance.now()` */
  mono: number
  /** `Date.now()` */
  wall: number
}

export const thisMoment = (): Moment => ({ mono: performance.now(), wall: Date.now() })

/** When the run's seconds were last brought up to date, and whether the page can be seen since then. */
export interface ClockMark extends Moment {
  hidden: boolean
}

export interface Clocked {
  run: SatRunState
  mark: ClockMark
}

const secsBetween = (from: Moment, to: Moment) => ({ mono: (to.mono - from.mono) / 1000, wall: (to.wall - from.wall) / 1000 })

/** The run comes on the screen (after `wakeRun`). */
export const startClock = (t: Moment, hidden = false): ClockMark => ({ ...t, hidden })

/** Bring the run up to date: once a second, before every change she makes, and before every save. */
export function tick({ run, mark }: Clocked, t: Moment): Clocked {
  if (mark.hidden) return { run, mark }
  const { mono, wall } = secsBetween(mark, t)
  const worked = addWork(run, mono)
  // On some devices performance.now() stands while they sleep. Then only the time of day tells; it stops nothing and
  // adds nothing to her time, it only says that she was away.
  const slept = mono <= ASLEEP_SECS && wall - mono > ASLEEP_SECS
  return { run: slept ? addAway(worked, wall - mono) : worked, mark: { ...t, hidden: false } }
}

/** The page is hidden: the clock stands from here. Save the run after it. */
export function hide(at: Clocked, t: Moment): Clocked {
  if (at.mark.hidden) return at
  return { run: tick(at, t).run, mark: { ...t, hidden: true } }
}

/** The page can be seen again. */
export function show({ run, mark }: Clocked, t: Moment): Clocked {
  if (!mark.hidden) return { run, mark }
  const { mono, wall } = secsBetween(mark, t)
  // The one that says more: performance.now() may have slept, and the device's clock may have been set back.
  return { run: addAway(run, Math.max(mono, wall)), mark: { ...t, hidden: false } }
}
