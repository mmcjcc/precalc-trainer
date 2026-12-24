/** Two reactants in one flask: which runs out, how such a flask is drawn, and the question both problem types ask about it. */
import { makePart } from '@/content/parts/build'
import type { Part, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { reactantsOf, type ChemReaction, type ChemSpecies } from '@/content/chemistry/equations'
import { answerText, givenNumber } from '@/content/chemistry/measure'
import { amount, coin, figsFor, LIMIT_POOL, massNear, molar, show, startMoles, tripTask, type Trip } from '../stoichiometry/write'

export interface Mix {
  r: ChemReaction
  unit: 'g' | 'mol'
  /** What there is of the first and of the second reactant, in the equation's order. */
  given: readonly [string, string]
}

/** One reactant of a mix, with its numbers. */
export interface Side {
  s: ChemSpecies
  given: string
  moles: number
}

export function sidesOf({ r, unit, given }: Mix): [Side, Side] {
  return reactantsOf(r).map((s, i) => ({ s, given: given[i]!, moles: Number(given[i]) / (unit === 'g' ? Number(molar(s.formula)) : 1) })) as [Side, Side]
}

/** The reactant that runs out, and the one that is left over. */
export function decide(mix: Mix): { out: Side; left: Side } {
  const [one, two] = sidesOf(mix)
  return one.moles / one.s.coefficient < two.moles / two.s.coefficient ? { out: one, left: two } : { out: two, left: one }
}

/** A side's amount in moles, as a number to print. */
export function molesText(mix: Mix, side: Side): string {
  const t: Trip = { r: mix.r, given: side.given, from: mix.unit, have: side.s, to: 'mol', want: side.s }
  return mix.unit === 'mol' ? side.given : answerText(startMoles(t))
}

/** So much of `want` goes with all of this side, in moles. */
export const goesWith = (mix: Mix, side: Side, want: ChemSpecies): string => answerText(tripTask({ r: mix.r, given: side.given, from: mix.unit, have: side.s, to: 'mol', want }))

const SCENES: readonly ((one: string, two: string) => string)[] = [
  (one, two) => `${one} and ${two} are mixed. They react until one of them runs out.`,
  (one, two) => `A flask holds ${one} and ${two}. The reaction goes on until one of them is used up.`,
  (one, two) => `You put ${one} and ${two} together, and they react until one of them is gone.`,
  (one, two) => `A lab group starts with ${one} and ${two}. The reaction stops when one of them is used up.`,
]
export const SCENE_COUNT = SCENES.length

export function sceneOf(mix: Mix, scene: number): string {
  const [one, two] = sidesOf(mix)
  return SCENES[scene]!(amount(one.given, mix.unit, one.s), amount(two.given, mix.unit, two.s))
}

/**
 * Which one runs out? The wrong button is named after the short cut that leads to it on these numbers; `larger` is what to
 * say when no short cut does.
 */
export function whichPart(id: string, mix: Mix, { larger, ...words }: { nudge: string; reveal: string[]; wrongNote: string; larger: string }): Part {
  const { out, left } = decide(mix)
  const fewerGrams = mix.unit === 'g' && Number(left.given) < Number(out.given)
  const slip: Omit<PartTrap, 'answer'> = fewerGrams
    ? { id: 'lr_limit_by_grams', witness: 'You picked the reactant with fewer grams. Grams alone do not decide which one runs out.' }
    : left.moles < out.moles
      ? { id: 'lr_limit_by_moles', witness: 'You picked the reactant with fewer moles, without asking how many moles of each the equation uses.' }
      : { id: 'lr_limit_larger', witness: larger }
  return makePart(
    {
      id,
      label: 'Limiting reactant',
      ask: 'Which reactant is the limiting one?',
      kind: 'choice',
      layout: 'stack',
      choices: sidesOf(mix).map(({ s }) => ({ id: s.formula, text: `${show(s)} runs out first` })),
      answer: out.s.formula,
      ruleCard: 'lr-limit',
      ...words,
    },
    [{ ...slip, answer: left.s.formula }],
  )
}

/** Of the amount that would use up the other reactant, this share is there: far enough from all of it that no rounding matters. */
const SHARE = [0.55, 0.85] as const

/** How the amounts compare when all of both reacts: limiting over left over. */
function fullRatio(r: ChemReaction, unit: 'g' | 'mol', first: boolean): number {
  const [one, two] = reactantsOf(r) as [ChemSpecies, ChemSpecies]
  const weight = (s: ChemSpecies) => s.coefficient * (unit === 'g' ? Number(molar(s.formula)) : 1)
  return first ? weight(one) / weight(two) : weight(two) / weight(one)
}

/** The shares that make the limiting amount the bigger number on the page (`tricky`), or the smaller one; null when none do. */
function sharesFor(ratio: number, tricky: boolean): [number, number] | null {
  const [lo, hi] = tricky ? [Math.max(SHARE[0], 1.05 / ratio), SHARE[1]] : [SHARE[0], Math.min(SHARE[1], 0.95 / ratio)]
  return hi - lo > 0.03 ? [lo, hi] : null
}

/**
 * "The bigger coefficient runs out first" must not work either. In moles a limiting reactant with the bigger number always
 * has the bigger coefficient, so where it has the smaller number it gets the smaller coefficient. In grams the two hang together
 * loosely: there it gets no bigger one, and only in half of those seeds, or some pairs of reactants would always end the same way.
 */
function balances(r: ChemReaction, unit: 'g' | 'mol', first: boolean): boolean {
  const [one, two] = reactantsOf(r) as [ChemSpecies, ChemSpecies]
  const more = first ? one.coefficient - two.coefficient : two.coefficient - one.coefficient
  return unit === 'mol' ? more < 0 : more <= 0
}

/** Settled by the seed before any number is drawn: whether the first reactant runs out, and whether the one that does has the bigger number. */
export const plannedFor = (seed: number): { first: boolean; bigger: boolean } => ({ first: coin(seed, 1, 0.5), bigger: coin(seed, 2, 0.65) })

/**
 * A flask in which one reactant is 55 to 85 % of what it takes to use up the other. The side that runs out is a fair coin.
 * In 65 % of the seeds it is the one with the BIGGER number: comparing the two numbers must not be a way to the answer,
 * and comparing the two coefficients does no better.
 */
export function drawMix(rng: Rng, seed: number, unit: 'g' | 'mol'): Mix | null {
  const { first, bigger: tricky } = plannedFor(seed)
  const free = tricky || (unit === 'g' && coin(seed, 3, 0.5))
  const r = rng.pick(LIMIT_POOL.filter((x) => sharesFor(fullRatio(x, unit, first), tricky) && (free || balances(x, unit, first))))
  const [lo, hi] = sharesFor(fullRatio(r, unit, first), tricky)!
  const both = reactantsOf(r) as [ChemSpecies, ChemSpecies]
  const [out, left] = first ? both : [both[1], both[0]]
  const figs = figsFor(rng.pick([3, 3, 4]), ...both)
  const outGiven = unit === 'g' ? massNear(rng, out, figs, 0.05, 2) : givenNumber(rng, figs, 0.1, 5)
  const share = lo + rng.next() * (hi - lo)
  const about = Number(outGiven) / fullRatio(r, unit, first) / share
  if (about < 0.1 || about > 500) return null
  const leftGiven = givenNumber(rng, figs, about * 0.99, about * 1.01)
  const mix: Mix = { r, unit, given: first ? [outGiven, leftGiven] : [leftGiven, outGiven] }
  // The rounded numbers must still say what was planned.
  const done = decide(mix)
  const real = (done.out.moles / out.coefficient) * (left.coefficient / done.left.moles)
  const stands = done.out.s === out && real >= SHARE[0] && real <= SHARE[1] && Number(outGiven) > Number(leftGiven) === tricky
  return stands ? mix : null
}
