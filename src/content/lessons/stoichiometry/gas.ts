/** sto.gas: liters of gas at STP, from other liters by the coefficients alone, and to or from grams through moles. */
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { CONSTANTS, measuredProblem } from '@/content/chemistry/constants'
import type { ChemReaction, ChemSpecies } from '@/content/chemistry/equations'
import { givenNumber } from '@/content/chemistry/measure'
import {
  asksFor,
  capital,
  coin,
  equationLine,
  GAS_POOL,
  gasesOf,
  happens,
  isGas,
  massesLine,
  massNear,
  numberPart,
  pairsOf,
  pickRuns,
  show,
  tripAgrees,
  tripReveal,
  tripSlips,
  tripTask,
  unitWord,
  type Runs,
  type Trip,
} from './write'

/** The four ways through moles. The names say what is done at each end: 'gL' starts with a mass and ends in liters. */
const ROADS = [
  { id: 'gL', text: 'Divide by the molar mass, use the mole ratio, multiply by 22.4 L/mol' },
  { id: 'Lg', text: 'Divide by 22.4 L/mol, use the mole ratio, multiply by the molar mass' },
  { id: 'gg', text: 'Divide by the molar mass, use the mole ratio, multiply by the molar mass' },
  { id: 'LL', text: 'Divide by 22.4 L/mol, use the mole ratio, multiply by 22.4 L/mol' },
] as const

/** Which steps fit? The same four choices on every seed; only the two substances and their units decide. */
function roadPart(t: Trip, order: readonly number[]): Part {
  const [A, B] = [show(t.have), show(t.want)]
  const toLiters = t.to === 'L'
  // The one that is weighed is the solid, the liquid or what is dissolved: 22.4 L/mol has no business with it.
  const [weighed, end] = toLiters ? [A, 'start'] : [B, 'end']
  const [gas, gasEnd] = toLiters ? [B, 'end'] : [A, 'start']
  return makePart(
    {
      id: 'a',
      label: 'The way there',
      ask: `Which steps take you from the ${unitWord(t.from)} of ${A} to the ${unitWord(t.to)} of ${B}?`,
      kind: 'choice',
      layout: 'stack',
      choices: order.map((i) => ({ ...ROADS[i]! })),
      answer: `${t.from}${t.to}`,
      nudge: 'Look at the two ends: is that substance weighed, or is it a gas measured in liters?',
      ruleCard: 'sto-gas',
      reveal: [
        toLiters
          ? `${A} is weighed, so its molar mass turns it into moles. ${B} is a gas at STP, so 22.4 L/mol turns its moles into liters.`
          : `${A} is a gas at STP, so 22.4 L/mol turns it into moles. ${B} is weighed, so its molar mass turns its moles into grams.`,
      ],
      wrongNote: `Take the two ends one at a time: what do you know about ${A}, and what do you want to know about ${B}?`,
    },
    [
      { id: 'mo_stp_misapplied', answer: 'LL', witness: `You used 22.4 L/mol at both ends. At the ${end}, ${weighed} is measured in grams, and it is not a gas.` },
      { id: 'mo_stp_misapplied', answer: toLiters ? 'Lg' : 'gL', witness: `You gave 22.4 L/mol to ${weighed}, which is measured in grams and is not a gas.` },
      { id: 'sto_gas_weighed', answer: 'gg', witness: `You used a molar mass at both ends. At the ${gasEnd}, ${gas} is measured in liters, not in grams.` },
    ],
  )
}

function gasPart(id: string, t: Trip, tag: string, printed: readonly string[]): Part {
  const [A, B] = [show(t.have), show(t.want)]
  const volumes = t.from === 'L' && t.to === 'L'
  const question = asksFor(t)
  return numberPart(
    {
      id,
      label: `${capital(unitWord(t.to))} of ${B}`,
      ask: `${tag}${tag.endsWith(': ') ? question : capital(question)}`,
      unit: t.to,
      nudge: volumes ? 'Both are gases under the same conditions, so equal liters hold equal moles. What do the coefficients say?' : 'Moles stand in the middle. How do you get to moles from here, and how do you leave them again?',
      ruleCard: 'sto-gas',
      reveal: tripReveal(t),
      wrongNote: volumes ? `Compare the coefficients of ${A} and ${B}. The liters are in the same ratio.` : `Only a gas at STP has 22.4 L in every mole. Check which of the two, ${A} or ${B}, gets the molar mass.`,
    },
    tripTask(t),
    tripSlips(t),
    printed,
  )
}

const OPEN = 'Every gas volume is measured at STP.'
const givensOf = (t: Trip): string[] => [CONSTANTS.molarVolume.line, massesLine(t.from === 'g' ? t.have : t.want)]

/** Two gases: liters to liters, then a mass. */
export function volumesDraft(one: Trip, two: Trip, runs: Runs): PartsDraft {
  const printed = [one.given, two.given]
  return {
    title: 'Gas volumes at STP',
    prompt: `${OPEN} ${runs.one}${happens(one.r, one.given, one.from, one.have)}. ${runs.two}${happens(two.r, two.given, two.from, two.have)}.`,
    display: [equationLine(one.r)],
    givens: givensOf(two),
    parts: [gasPart('a', one, runs.first, printed), gasPart('b', two, runs.second, printed)],
    cards: ['sto-keys'],
    params: { variant: 'volumes', reaction: one.r.id, first: `${one.have.formula} > ${one.want.formula}`, second: `${two.from} ${two.have.formula} > ${two.to} ${two.want.formula}` },
  }
}

/** One trip between a mass and a volume: first the plan, then the number. */
export function roadDraft(t: Trip, order: readonly number[] = [0, 1, 2, 3]): PartsDraft {
  return {
    title: 'Gas volumes at STP',
    prompt: `${OPEN} ${capital(happens(t.r, t.given, t.from, t.have))}, and you want to know ${asksFor(t).replace('did that take?', 'that took').replace('?', '')}.`,
    display: [equationLine(t.r)],
    givens: givensOf(t),
    parts: [roadPart(t, order), gasPart('b', t, '', [t.given])],
    cards: ['sto-keys'],
    params: { variant: 'road', reaction: t.r.id, way: `${t.from} ${t.have.formula} > ${t.to} ${t.want.formula}` },
  }
}

const uneven = (a: ChemSpecies, b: ChemSpecies): boolean => a.coefficient !== b.coefficient

const volume = (rng: Rng): string => givenNumber(rng, 3, 1, 99.9)

/** A trip with a gas at one end and grams at the other. */
function mixedTrip(rng: Rng, r: ChemReaction, toLiters: boolean, even: boolean, weighable: (s: ChemSpecies) => boolean): Trip | null {
  const pairs = pairsOf(r, (have, want) => (toLiters ? weighable(have) && isGas(want) : isGas(have) && weighable(want)))
  const wanted = pairs.filter(([have, want]) => uneven(have, want) !== even)
  if (wanted.length === 0) return null
  const [have, want] = rng.pick(wanted)
  const t: Trip = { r, given: toLiters ? massNear(rng, have, 3, 0.02, 3) : volume(rng), from: toLiters ? 'g' : 'L', have, to: toLiters ? 'L' : 'g', want }
  return tripAgrees(t) ? t : null
}

const TWO_GASES = GAS_POOL.filter((r) => pairsOf(r, (a, b) => isGas(a) && isGas(b) && uneven(a, b)).length > 0)
/** One gas and something solid, liquid or dissolved: a second gas in the equation would make "not a gas" untrue. */
const ONE_GAS = GAS_POOL.filter((r) => gasesOf(r).length === 1)
const condensed = (s: ChemSpecies): boolean => s.state !== 'g'

function draw(rng: Rng, seed: number): PartsDraft | null {
  const toLiters = coin(seed, 1, 0.5)
  const even = coin(seed, 2, 0.2)
  if (planOf(seed, { volumes: 55, road: 45 }) === 'road') {
    const r = rng.pick(ONE_GAS.filter((x) => pairsOf(x, (a, b) => isGas(a) && condensed(b) && uneven(a, b) !== even).length > 0))
    const t = mixedTrip(rng, r, toLiters, even, condensed)
    return t && roadDraft(t, rng.shuffle([0, 1, 2, 3]))
  }
  const r = rng.pick(TWO_GASES)
  const [have, want] = rng.pick(pairsOf(r, (a, b) => isGas(a) && isGas(b) && uneven(a, b)))
  const one: Trip = { r, given: volume(rng), from: 'L', have, to: 'L', want }
  if (measuredProblem(tripTask(one)) !== '') return null
  const two = mixedTrip(rng, r, toLiters, false, () => true)
  return two && volumesDraft(one, two, pickRuns(rng))
}

export const GAS: PartsTemplate = {
  id: 'sto.gas',
  title: 'Gas volumes at STP',
  description: 'Go from liters of one gas to liters of another by the coefficients, and between grams and liters with the molar volume.',
  draw,
}
