/**
 * What only a test does with the open run (run.ts): it starts, a module is handed in and the next one drawn, the break,
 * extra time. Pure; the screen saves what comes back, like every other change.
 *
 * Reading and Writing 1, 2, break, Math 1, 2; or the two modules of one section. Nothing says right or wrong before the
 * end, nobody is told which second module she got before the result, and there is no way back into a module.
 */
import { readEntry } from '@/content/sat/typed'
import type { SatSection } from '@/content/sat/types'
import type { SatResult } from '@/store/satResults'
import { APP_ITEMS, type SatItems } from './assemble'
import { canRun, drawModule } from './drawTest'
import { BREAK_SECS, routeFor, testSections, type TestKind } from './plan'
import { addAway, newRun, rightInTime, slotItem, timeUp, type SatModuleState, type SatRunState } from './run'

/** A new test, its first module drawn. Null when `canRun` says no. Save it with `saveNewRun`. */
export function startTest(
  kind: TestKind,
  section: SatSection | undefined,
  results: readonly SatResult[],
  opts: { seed: number; now: number },
  items: SatItems = APP_ITEMS,
): SatRunState | null {
  if (!canRun(kind, section, results, items).ok) return null
  const first = drawModule({ section: testSections(kind, section)[0]!, earlier: [], results, seed: opts.seed }, items)
  return first && newRun(kind, { modules: [first.module], seenBefore: first.seen }, opts)
}

/** The sections of this test, in order. */
const sectionsOf = (run: SatRunState): readonly SatSection[] => testSections(run.kind === 'full' ? 'full' : 'section', run.modules[0]!.section)

const isTest = (run: SatRunState): boolean => run.mode === 'test' && run.finishedAt === undefined

/**
 * Hand in the module she is in, whenever she likes and also when its time is up. The next one is drawn now, because the
 * second of a section depends on the first. After the last one the run is finished: save it, then `finishRun`.
 */
export function handIn(run: SatRunState, results: readonly SatResult[], now: number, items: SatItems = APP_ITEMS): SatRunState {
  if (!isTest(run) || run.view !== 'question') return run
  const at = run.at.module
  const module: SatModuleState = { ...run.modules[at]!, done: true, doneAt: now }
  const modules = [...run.modules.slice(0, at), module]
  const done: SatRunState = { ...run, modules }

  const sections = sectionsOf(run)
  const section = module.stage === 1 ? module.section : sections[sections.indexOf(module.section) + 1]
  if (section === undefined) return { ...done, finishedAt: now }
  const score = rightInTime(module)
  const next = drawModule(
    {
      section,
      ...(module.stage === 1 ? { route: routeFor(score.right, score.counted) } : {}),
      earlier: modules.flatMap((m) => m.slots),
      results,
      seed: run.seed,
    },
    items,
  )
  // Only when a new version of the app took questions away since the start: what she has handed in is the test then.
  if (!next) return { ...done, finishedAt: now }
  const onBreak = section !== module.section
  return {
    ...done,
    modules: [...modules, next.module],
    at: { module: modules.length, slot: 0 },
    seenBefore: run.seenBefore + next.seen,
    view: onBreak ? 'break' : 'between',
    ...(onBreak ? { breakEndsAt: now + BREAK_SECS * 1000 } : {}),
  }
}

/** Seconds of the break that are left, 0 when it is over. */
export function breakLeft(run: SatRunState, now: number): number {
  if (run.view !== 'break' || run.breakEndsAt === undefined) return 0
  return Math.min(BREAK_SECS, Math.max(0, (run.breakEndsAt - now) / 1000))
}

/**
 * The device's clock was set back during the break: it would last for hours. It starts over from now instead. The same run
 * comes back when all is well; call it when the break comes on the screen and once a second.
 */
export function mendBreak(run: SatRunState, now: number): SatRunState {
  const latest = now + BREAK_SECS * 1000
  return run.view === 'break' && (run.breakEndsAt ?? 0) > latest ? { ...run, breakEndsAt: latest } : run
}

/** She starts the module that is ready: after the first one, or from the break, before or after it is over. */
export function startNextModule(run: SatRunState, now: number): SatRunState {
  if (!isTest(run) || run.view === 'question') return run
  const { breakEndsAt, ...rest } = run
  const started: SatRunState = { ...rest, view: 'question' }
  // What she took on top of the break is time away.
  return run.view === 'break' && breakEndsAt !== undefined ? addAway(started, (now - breakEndsAt) / 1000) : started
}

/** The time is up and she goes on: her answers as they are now are the ones that count; the later ones are shown beside. */
export function takeExtraTime(run: SatRunState): SatRunState {
  if (run.mode !== 'test' || !timeUp(run)) return run
  return {
    ...run,
    modules: run.modules.map((m, i) => (i === run.at.module ? { ...m, overtime: true, slots: m.slots.map((s) => ({ ...s, atTime: s.answer })) } : m)),
  }
}

/** To any question of the module she is in (0 is the first). */
export function goTo(run: SatRunState, slot: number): SatRunState {
  if (!isTest(run) || run.view !== 'question' || slot === run.at.slot || run.modules[run.at.module]!.slots[slot] === undefined) return run
  return { ...run, at: { ...run.at, slot } }
}

export type TestPhase =
  /** She is in a module, with or without extra time. */
  | 'question'
  /** "Time. On test day this module ends here." Hand it in, or `takeExtraTime`. A reload comes back to it. */
  | 'time-up'
  /** "Module 1 is in." The next one waits for her. */
  | 'between'
  | 'break'
  /** "The break is over." Nothing starts by itself. */
  | 'break-over'
  /** All handed in: `finishRun`. */
  | 'finished'

/** Which screen of a test she sees. */
export function testPhase(run: SatRunState, now: number): TestPhase {
  if (run.finishedAt !== undefined) return 'finished'
  if (run.view === 'break') return breakLeft(run, now) > 0 ? 'break' : 'break-over'
  if (run.view === 'between') return 'between'
  return timeUp(run) ? 'time-up' : 'question'
}

/** The questions of the module she is in, for the grid, and the counts for "Hand it in?". */
export function moduleOverview(run: SatRunState) {
  const questions = run.modules[run.at.module]!.slots.map((s, i) => {
    const item = slotItem(s)
    const typed = item?.format === 'typed'
    return {
      number: i + 1,
      /** The app changed it under her: there is nothing to answer, and it does not count. */
      gone: item === null,
      answered: s.answer !== null,
      marked: s.marked,
      current: i === run.at.slot,
      /** She typed something that is no number ("." or "1/0"): it would count as wrong. */
      unreadable: typed && s.answer !== null && readEntry(s.answer) === null,
    }
  })
  const count = (is: (q: (typeof questions)[number]) => boolean) => questions.filter(is).length
  return { questions, total: count((q) => !q.gone), blank: count((q) => !q.answered && !q.gone), marked: count((q) => q.marked), unreadable: count((q) => q.unreadable) }
}
