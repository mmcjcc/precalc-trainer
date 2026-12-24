/**
 * Building a part without repeating what every lesson would otherwise repeat: the kind's own hint, the rounded text beside
 * the full value, and leaving out the slips that these numbers cannot show.
 */
import { slipTooNear } from './check'
import { fixed, HINTS, toFigs, vector } from './format'
import { gradePart, trapEntries } from './grade'
import { valueOf } from './leaks'
import { makeRng, mixSeed } from '../rng'
import type { Part, PartTrap } from './types'

type Draftable<P> = P extends Part ? Omit<P, 'hint' | 'traps'> & { hint?: string } : never

/** A part as a lesson writes it: `hint` may be left out for the kind's own. */
export type PartBase = Draftable<Part>

/**
 * A part with its slips, in the order given. A slip is left out when, on these numbers, it gives the right answer (or
 * something too near it to tell apart) or what an earlier slip of the part gives. `false` and null are skipped, so a slip
 * that needs a condition is written `n < 0 && { id, answer, witness }`.
 *
 * A slip the grader cannot recognise at all is a fault in the lesson; it stays in, and the gate reports it.
 */
export function makePart(base: PartBase, slips: readonly (PartTrap | false | null | undefined)[] = []): Part {
  // Through unknown: checked member by member, a union of seventeen kinds is more than the compiler will take on.
  const part = { hint: HINTS[base.kind], ...base, traps: [] } as unknown as Part
  for (const slip of slips) {
    if (!slip || (part.kind === 'decimal' && slipTooNear(part, slip))) continue
    if (tells(part, slip)) part.traps.push(slip)
  }
  return part
}

/** Whether the slip gives something that neither the right answer nor an earlier slip gives. */
function tells(part: Part, slip: PartTrap): boolean {
  try {
    const before = gradePart(part, trapEntries(part, slip))
    if (before.verdict !== 'invalid') return before.verdict === 'wrong'
    if (gradePart({ ...part, traps: [slip] }, trapEntries(part, slip)).verdict === 'mistake') return true
    // Still not taken as a slip: the right answer in another form (left out), or a text nobody can read (kept).
    return !slip.answer.replace(/[⟨⟩()]/g, '').split(/[,;]/).every((t) => valueOf(t) !== null)
  } catch {
    return true
  }
}

/** Keeps the plan apart from every stream a draw uses. */
const PLAN_SALT = 0x91a7

/**
 * Which variant this seed gets, by weight: `planOf(seed, { forces: 40, boat: 20, plane: 40 })`. Every try of the seed gets
 * the same one. A variant drawn from `rng` inside `draw` would be drawn again with the numbers, and the variants whose
 * numbers are turned down often would hardly ever be seen.
 */
export function planOf<K extends string>(seed: number, weights: Readonly<Record<K, number>>): K {
  const names = Object.keys(weights) as K[]
  let left = makeRng(mixSeed(seed, PLAN_SALT)).next() * names.reduce((sum, k) => sum + weights[k], 0)
  return names.find((k) => (left -= weights[k]) < 0) ?? names[names.length - 1]!
}

/** What is asked for: decimal places, or significant figures. */
export type Rounding = { places: number; figs?: undefined } | { figs: number; places?: undefined }

const written = (value: number, to: Rounding): string => (to.places !== undefined ? fixed(value, to.places) : toFigs(value, to.figs))

/** The answer of a `decimal` part: its full value, and the text she should reach. Spread it into the part. */
export function rounded(value: number, to: Rounding): { kind: 'decimal'; answer: string; value: number } & Rounding {
  return { kind: 'decimal', answer: written(value, to), value, ...to }
}

/** What a slip gives on a `decimal` part. Spread it into the slip. */
export function roundedSlip(value: number, to: Rounding): { answer: string; value: number } {
  return { answer: written(value, to), value }
}

/** The answer of a `point` part whose coordinates are rounded. Spread it into the part, beside `as`. */
export function roundedPoint(values: readonly number[], places: number): { kind: 'point'; answer: string[]; places: number; values: number[] } {
  return { kind: 'point', answer: values.map((v) => fixed(v, places)), places, values: [...values] }
}

/** What a slip gives on such a part. */
export function roundedPointSlip(values: readonly number[], places: number): { answer: string; values: number[] } {
  return { answer: vector(values.map((v) => fixed(v, places))), values: [...values] }
}

/**
 * How far a number is from the nearest rounding edge, in units of the place asked: 0 is the edge itself, 0.5 is as far as it
 * gets. A lesson whose answer is worked from rounded numbers draws again when this is small.
 */
export function edgeDistance(value: number, places: number): number {
  return Math.abs((Math.abs(value) * 10 ** places) % 1 - 0.5)
}
