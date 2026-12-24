/**
 * What goes into a practice run: how many questions of each domain, at which levels, and how many are typed. Pure.
 * The counts of the practice tests join this file with the tests themselves.
 */
import type { Rng } from '@/content/rng'
import type { SatLevel, SatSection } from '@/content/sat/types'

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
