/** ig.stoich: gas made in a reaction and collected away from STP, from the grams of a solid or liquid, and back. */
import { CONSTANTS } from '@/content/chemistry/constants'
import type { ChemReaction, ChemSpecies } from '@/content/chemistry/equations'
import { answerText, chainTask, givenNumber } from '@/content/chemistry/measure'
import { celsius, celsiusGiven, choose, kelvinLine, type Pressure } from '@/content/lessons/gasLaws/write'
import {
  asksFor,
  capital,
  equationLine,
  GAS_POOL,
  happens,
  isGas,
  massesLine,
  massNear,
  molar,
  molarMassLine,
  names,
  numberPart,
  pairsOf,
  ratioWords,
  show,
  tripAgrees,
  tripLine,
  tripSlips,
  tripSteps,
  tripTask,
  type Trip,
} from '@/content/lessons/stoichiometry/write'
import { planOf } from '@/content/parts/build'
import { HINTS } from '@/content/parts/format'
import { measuredPart, type MeasuredSlip } from '@/content/parts/grade'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { across, carried, constantFor, fullMolarMassOf, GAS_NUDGE, gasAgrees, gasSlips, gasTask, kelvinStep, near, R_ATM, R_LINES, shownPressure, type GasState, type Solved } from './write'

const VOLUME: Solved = ['nRT', 'P']
const MOLES: Solved = ['PV', 'RT']

/** "by itself ", when another gas comes out of the reaction too (water vapor counts). */
const alone = (r: ChemReaction): string => (r.species.filter((s) => s.side === 'product' && s.state === 'g').length > 1 ? 'by itself ' : '')

export interface Collected {
  p: Pressure
  t: string
}

const conditions = ({ p, t }: Collected): string => `${celsius(t)} and ${shownPressure(p)}`
const CHECK = 'Check three things: R fits the pressure unit, the temperature is in kelvin, and the letter you want stands alone.'
const wasStp = (what: string): string => `You used 22.4 L/mol ${what}. That holds only at 0 °C and 1 atm, and this gas is not at STP.`

/** What becomes of the gas, after the sentence about the reaction. */
const CAUGHT: ((gas: string, how: string) => string)[] = [
  (gas, how) => `All the ${gas} that formed was collected ${how}.`,
  (gas, how) => `The ${gas} went into a gas bag, and none of it was lost. In the bag it was measured ${how}.`,
  (gas, how) => `The ${gas} pushed a sliding piston up. When the piston had come to rest, the ${gas} under it was ${how}.`,
]

/** Grams of a solid or liquid to moles of the gas. */
function molesPart(trip: Trip): Part {
  const { given, have, want } = trip
  const gas = show(want)
  // With equal coefficients, grams put straight into the ratio ARE the printed number.
  return numberPart(
    {
      id: 'a',
      label: `Moles of ${gas}`,
      ask: capital(asksFor(trip)),
      unit: 'mol',
      nudge: 'The temperature and the pressure do not matter yet. Go from grams to moles, and then across the arrow.',
      ruleCard: 'ig-stp',
      reveal: [molarMassLine(have), tripLine(trip)],
      wrongNote: `Two steps: ${show(have)} into moles, then the coefficients of ${show(have)} and ${gas}.`,
    },
    tripTask(trip),
    tripSlips(trip),
    [given],
  )
}

/** Grams of a solid or liquid to liters of gas. */
export function forwardDraft(trip: Trip, at: Collected, caught = CAUGHT[0]!): PartsDraft {
  const { r, given, have, want } = trip
  const gas = show(want)
  const s: GasState = { ...at, n: [['*', given], ...tripSteps(trip)] }
  const n = answerText(tripTask(trip))
  const volume = gasTask(VOLUME, s)
  const slips: MeasuredSlip[] = [{ id: 'mo_stp_misapplied', task: chainTask(given, ...tripSteps(trip), ['*', CONSTANTS.molarVolume]), witness: wasStp('to turn the moles into liters') }, ...gasSlips(VOLUME, s)]
  return {
    title: 'Gas from a reaction',
    prompt: `${capital(happens(r, given, 'g', have))}. ${caught(gas, `${alone(r)}at ${conditions(at)}`)}`,
    display: [equationLine(r)],
    givens: [...R_LINES.slice(0, 2), massesLine(have)],
    parts: [
      molesPart(trip),
      measuredPart(
        {
          id: 'b',
          label: `Volume of ${gas}`,
          ask: `What volume does the ${gas} fill, in liters?`,
          unit: 'L',
          hint: HINTS.measured,
          nudge: 'Look at the conditions before you choose a way. Then write PV = nRT and get the letter you want alone.',
          ruleCard: 'ig-stp',
          reveal: [`Temperature: ${kelvinLine(at.t)}.`, `V = nRT/P = ${n} mol × ${constantFor(at.p.unit).text} × ${kelvinStep(at.t)} ÷ ${shownPressure(at.p)} = ${answerText(volume)} L`],
          wrongNote: CHECK,
        },
        volume,
        slips,
      ),
    ],
    cards: ['ig-ideal', 'ig-kelvin', 'ig-keys'],
    params: { variant: 'gas from grams', reaction: r.id, trip: `${given} g ${have.formula} > ${want.formula}`, at: conditions(at) },
  }
}

/** Liters of the collected gas back to grams of the solid or liquid. `have` is the gas. */
export function backDraft(r: ChemReaction, have: ChemSpecies, want: ChemSpecies, v: string, at: Collected): PartsDraft {
  const gas = show(have)
  const s: GasState = { ...at, v }
  const n = answerText(gasTask(MOLES, s))
  const back = afterGas(r, have, want)
  const turned = afterGas(r, have, want, 'flipped')
  const left = afterGas(r, have, want, 'left out')
  const grams = gasTask(MOLES, s, back)
  return {
    title: 'Gas from a reaction',
    prompt: `${capital(happens(r, v, 'L', have))}, measured ${alone(r)}at ${conditions(at)}. You want to know how much ${show(want)} was used up.`,
    display: [equationLine(r)],
    givens: [...R_LINES.slice(0, 2), massesLine(want)],
    parts: [
      measuredPart(
        {
          id: 'a',
          label: `Moles of ${gas}`,
          ask: `How many moles of ${gas} formed?`,
          unit: 'mol',
          hint: HINTS.measured,
          nudge: GAS_NUDGE,
          ruleCard: 'ig-ideal',
          reveal: [`Temperature: ${kelvinLine(at.t)}.`, `n = PV/(RT) = ${shownPressure(at.p)} × ${v} L ÷ (${constantFor(at.p.unit).text} × ${kelvinStep(at.t)}) = ${n} mol of ${gas}`],
          wrongNote: CHECK,
        },
        gasTask(MOLES, s),
        [{ id: 'mo_stp_misapplied', task: chainTask(v, ['/', CONSTANTS.molarVolume]), witness: wasStp('to turn the liters into moles') }, ...gasSlips(MOLES, s)],
      ),
      measuredPart(
        {
          id: 'b',
          label: `Grams of ${show(want)}`,
          ask: `How many grams of ${show(want)} did that take?`,
          unit: 'g',
          hint: HINTS.measured,
          nudge: 'From here on it is a mole problem: across the arrow first, then to grams.',
          ruleCard: 'ig-stp',
          reveal: [molarMassLine(want), `${n} mol × ${ratioWords(have, want)} × ${molar(want.formula)} g/mol = ${answerText(grams)} g of ${show(want)}`],
          wrongNote: `Two steps: the coefficients of ${gas} and ${show(want)}, then the molar mass of ${show(want)}.`,
        },
        grams,
        [
          { id: 'sto_ratio_flipped', task: gasTask(MOLES, s, turned), witness: `You turned the mole ratio over: the coefficient of ${gas} went on top and the coefficient of ${show(want)} went below.` },
          { id: 'sto_ratio_left_out', task: gasTask(MOLES, s, left), witness: `You kept the moles of ${gas} for ${show(want)}, as if the two trade one for one.` },
          { id: 'mo_molar_mass_inverted', task: gasTask(MOLES, s, afterGas(r, have, want, 'divided')), witness: `You divided the moles of ${show(want)} by the molar mass on the way to grams.` },
        ],
      ),
    ],
    cards: ['ig-ideal', 'ig-kelvin', 'ig-keys'],
    params: { variant: 'grams from gas', reaction: r.id, trip: `${v} L ${have.formula} > ${want.formula}`, at: conditions(at) },
  }
}

/** From moles of the gas to grams of the other substance: the coefficients, then its molar mass. */
function afterGas(r: ChemReaction, have: ChemSpecies, want: ChemSpecies, slip?: 'flipped' | 'left out' | 'divided'): ReturnType<typeof tripSteps> {
  const trip = { r, given: '1', from: 'mol', have, to: 'mol', want } as const
  const ratio = tripSteps(slip === 'flipped' ? { ...trip, have: want, want: have } : trip)
  return [...(slip === 'left out' ? [] : ratio), [slip === 'divided' ? '/' : '*', molar(want.formula)]]
}

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

const weighed = (s: ChemSpecies): boolean => s.side === 'reactant' && (s.state === 's' || s.state === 'l')
const made = (s: ChemSpecies): boolean => s.side === 'product' && isGas(s)
/** Every pair of something weighed and the gas made from it, with the coefficients equal or not. */
const PAIRS = GAS_POOL.flatMap((r) => pairsOf(r, (a, b) => weighed(a) && made(b)).map(([solid, gas]) => ({ r, solid, gas, even: solid.coefficient === gas.coefficient })))

/** A temperature and a pressure at which a mole takes up at least 2 % more or less room than 22.4 L, so that 22.4 is seen to be wrong. */
function awayFromStp(rng: Rng): Collected {
  for (;;) {
    const at: Collected = { p: { text: givenNumber(rng, 3, 0.912, 1.09), unit: 'atm' }, t: celsiusGiven(rng, 15, 88) }
    const molarVolume = (R_ATM * (Number(at.t) + 273)) / Number(at.p.text)
    if (Math.abs(molarVolume / CONSTANTS.molarVolume.value - 1) >= 0.02) return at
  }
}

/** A mass whose own slip, grams put straight into the mole ratio, has a name: half of 221 g is 110.5, which could be written two ways. */
function gramsFor(rng: Rng, trip: Omit<Trip, 'given'>): Trip {
  for (;;) {
    const full: Trip = { ...trip, given: massNear(rng, trip.have, 3, 0.02, 1.4) }
    if (names(molesPart(full), 'sto_grams_in_ratio')) return full
  }
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const forward = planOf(seed, { forward: 70, back: 30 }) === 'forward'
  const even = choose(seed, 2, { even: 22, uneven: 78 }) === 'even'
  const { r, solid, gas } = rng.pick(PAIRS.filter((x) => x.even === even))
  const at = awayFromStp(rng)
  if (forward) {
    const trip = gramsFor(rng, { r, from: 'g', have: solid, to: 'mol', want: gas })
    if (!tripAgrees(trip)) return null
    const s: GasState = { ...at, n: [['*', trip.given], ...tripSteps(trip)] }
    const others = [...carried(tripTask(trip)).map((n) => gasTask(VOLUME, { ...s, n: [['*', n]] })), gasTask(VOLUME, { ...s, n: [['*', trip.given], ['/', { text: fullMolarMassOf(solid.formula), exact: true }], ...tripSteps({ ...trip, from: 'mol' })] })]
    return gasAgrees(VOLUME, s, others) ? withStpSlip(forwardDraft(trip, at, alone(r) ? CAUGHT[0] : rng.pick(CAUGHT))) : null
  }
  const v = near(rng, across(rng, 0.65, 31))
  const s: GasState = { ...at, v }
  if (!gasAgrees(MOLES, s)) return null
  const after = afterGas(r, gas, solid)
  const [ratioUp, ratioDown] = after
  const others = [...carried(gasTask(MOLES, s)).map((n) => chainTask(n, ...after)), gasTask(MOLES, s, [ratioUp!, ratioDown!, ['*', { text: fullMolarMassOf(solid.formula), exact: true }]])]
  if (Number(answerText(gasTask(MOLES, s, after))) > 400) return null
  return gasAgrees(MOLES, s, others, after) ? withStpSlip(backDraft(r, gas, solid, v, at)) : null
}

/** Only numbers on which 22.4 L/mol, the slip this type is about, has its name. */
const withStpSlip = (draft: PartsDraft): PartsDraft | null => (draft.parts.some((p) => names(p, 'mo_stp_misapplied')) ? draft : null)

export const STOICH: PartsTemplate = {
  id: 'ig.stoich',
  title: 'Gas from a reaction, not at STP',
  description: 'Go from grams through moles to the volume of a gas at its real temperature and pressure, and back again.',
  draw,
}

