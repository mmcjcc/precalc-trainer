/**
 * What goes into a run: how many questions of each domain or skill, at which levels, and how many are typed. First the
 * practice runs, then the modules of a test. Pure.
 */
import type { Rng } from '@/content/rng'
import type { SatLevel, SatSection, SatSkillId } from '@/content/sat/types'

/** Questions in a practice run (a "missed" run has up to this many). */
export const PRACTICE_COUNT = 10

/** Seconds a question has on the real test, by section (35 minutes for 22, 32 minutes for 27). */
export const PACE_SECS: Record<SatSection, number> = { math: 95, rw: 71 }

/** About one math question in four is typed on the test; reading has none. */
export const TYPED_SHARE = 0.25

/** Runs, tests and results put Reading and Writing first, as test day does. */
export const SECTION_ORDER: readonly SatSection[] = ['rw', 'math']

/** A skill run's ten levels, from easy to hard around her level. */
const SKILL_LEVELS: Record<SatLevel, readonly SatLevel[]> = {
  1: [1, 1, 1, 1, 1, 1, 2, 2, 2, 2],
  2: [1, 1, 1, 2, 2, 2, 2, 3, 3, 3],
  3: [2, 2, 2, 2, 3, 3, 3, 3, 3, 3],
}

export function skillRunLevels(level: SatLevel): readonly SatLevel[] {
  return SKILL_LEVELS[level]
}

/** Which of `count` slots are typed, in random places. */
export function typedPlaces(rng: Rng, count: number, section: SatSection): boolean[] {
  const typed = section === 'math' ? Math.round(count * TYPED_SHARE) : 0
  return rng.shuffle(Array.from({ length: count }, (_, i) => i < typed))
}

function pickIndex(rng: Rng, weights: number[]): number {
  const total = weights.reduce((s, w) => s + w, 0)
  if (!(total > 0)) return Math.max(0, weights.length - 1)
  let r = rng.next() * total
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i]!
    if (r < 0) return i
  }
  return weights.length - 1
}

/** One item drawn by weight, and the others. */
export function takeOne<T>(rng: Rng, items: readonly T[], weight: (item: T) => number): { picked: T; rest: T[] } {
  const index = pickIndex(rng, items.map(weight))
  return { picked: items[index]!, rest: items.filter((_, i) => i !== index) }
}

/**
 * How many questions each weighted group gets: its share of the count, at least one each, the rest by largest
 * remainder (ties to the earlier group), so 8 at 35 / 35 / 15 / 15 are always 3 / 3 / 1 / 1 and 22 are 8 / 8 / 3 / 3.
 * With fewer questions than groups, that many groups are drawn by weight, one question each.
 */
export function groupQuotas(rng: Rng, groups: readonly { weight: number }[], count: number): number[] {
  const quota = groups.map(() => 0)
  if (count < groups.length) {
    let pool = groups.map((g, i) => ({ g, i }))
    for (let k = 0; k < count; k++) {
      const { picked, rest } = takeOne(rng, pool, (x) => x.g.weight)
      pool = rest
      quota[picked.i] = 1
    }
    return quota
  }
  const total = groups.reduce((s, g) => s + g.weight, 0) || 1
  const ideal = groups.map((g) => (count * g.weight) / total)
  ideal.forEach((x, i) => (quota[i] = Math.max(1, Math.floor(x))))
  let sum = quota.reduce((s, q) => s + q, 0)
  const pick = (better: (a: number, b: number) => boolean, eligible: (i: number) => boolean) => {
    let best = -1
    for (let i = 0; i < quota.length; i++) {
      if (eligible(i) && (best < 0 || better(ideal[i]! - quota[i]!, ideal[best]! - quota[best]!))) best = i
    }
    return best
  }
  while (sum < count) {
    const i = pick((a, b) => a > b, () => true)
    quota[i] = quota[i]! + 1
    sum += 1
  }
  while (sum > count) {
    const i = pick((a, b) => a < b, (j) => quota[j]! > 1)
    quota[i] = quota[i]! - 1
    sum -= 1
  }
  return quota
}

// ---------------------------------------------------------------------------------------------------------------
// The tests
// ---------------------------------------------------------------------------------------------------------------

export type TestKind = 'full' | 'section'
export type SatRoute = 'easier' | 'harder'

/** The break between the two sections of a full test. */
export const BREAK_SECS = 10 * 60
/** The bar says so once when this much of a module is left. */
export const WARN_SECS = 5 * 60

/**
 * The second module is the harder one from this share of the first, right and in time. The real rule is not published:
 * this one is ours, and the result says so.
 */
const HARDER_FROM_PERCENT = 60

/** `counted` leaves out questions that were changed under her. Whole numbers, so that 60 percent is 60 percent. */
export function routeFor(right: number, counted: number): SatRoute {
  return counted > 0 && right * 100 >= counted * HARDER_FROM_PERCENT ? 'harder' : 'easier'
}

export interface ModulePlan {
  section: SatSection
  stage: 1 | 2
  limitSecs: number
  count: number
  levels: Record<SatLevel, number>
  /** How many have a typed answer. */
  typed: number
  /** Who gets how many: skills in reading, domains in math, where the skills of a domain take turns. */
  parts: readonly { id: string; count: number }[]
}

type Pair = readonly [number, number]

/**
 * Questions in the first and in the second module. The sections' sizes, times and domain shares are the test's; the split
 * by skill is ours (the College Board publishes none). Reading stands in the order in which it is asked.
 */
const PARTS: Record<SatSection, readonly (readonly [string, Pair])[]> = {
  rw: [
    ['rw.wic', [5, 4]],
    ['rw.tsp', [2, 2]],
    ['rw.ctc', [1, 1]],
    ['rw.cid', [2, 2]],
    ['rw.coe-text', [2, 2]],
    ['rw.coe-data', [1, 2]],
    ['rw.inf', [2, 1]],
    ['rw.boundaries', [4, 3]],
    ['rw.form', [3, 4]],
    ['rw.trans', [3, 3]],
    ['rw.rs', [2, 3]],
  ],
  math: [
    ['algebra', [8, 7]],
    ['advanced-math', [8, 7]],
    ['data-analysis', [3, 4]],
    ['geometry-trig', [3, 4]],
  ],
}

const LIMIT_SECS: Record<SatSection, number> = { rw: 32 * 60, math: 35 * 60 }
const TYPED: Record<SatSection, Pair> = { rw: [0, 0], math: [5, 6] }
/** Easy, medium, hard. */
const LEVELS: Record<SatSection, Record<'first' | SatRoute, readonly [number, number, number]>> = {
  rw: { first: [8, 12, 7], easier: [12, 11, 4], harder: [3, 10, 14] },
  math: { first: [7, 9, 6], easier: [11, 9, 2], harder: [2, 9, 11] },
}

/** The first module of a section (no `route`), or its second. */
export function modulePlan(section: SatSection, route?: SatRoute): ModulePlan {
  const at = route ? 1 : 0
  const parts = PARTS[section].map(([id, counts]) => ({ id, count: counts[at] }))
  const [easy, medium, hard] = LEVELS[section][route ?? 'first']
  return {
    section,
    stage: route ? 2 : 1,
    limitSecs: LIMIT_SECS[section],
    count: parts.reduce((n, p) => n + p.count, 0),
    levels: { 1: easy, 2: medium, 3: hard },
    typed: TYPED[section][at],
    parts,
  }
}

/** Boundaries and form come mixed: one stretch of the module. Every other skill of reading is a stretch of its own. */
export function stretchOf(skill: SatSkillId): string {
  return skill === 'rw.form' ? 'rw.boundaries' : skill
}

/** The sections of a test, in order. Each has two modules, and a break stands between two sections. */
export function testSections(kind: TestKind, section: SatSection = 'math'): readonly SatSection[] {
  return kind === 'full' ? SECTION_ORDER : [section]
}
