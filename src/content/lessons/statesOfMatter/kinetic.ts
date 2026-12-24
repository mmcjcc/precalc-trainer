/** sm.kinetic: two gas samples (whose energy, whose speed), then the kelvin temperature for more or less energy. */
import { CONSTANTS } from '@/content/chemistry/constants'
import { molarMassOf } from '@/content/chemistry/masses'
import { substanceOf, show } from '@/content/modules/moles/facts'
import { makePart, planOf } from '@/content/parts/build'
import { fixed, inBrackets, pretty } from '@/content/parts/format'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'

/** The gases of chapter 10, each with a whole °C reading from which on it is safely a gas at ordinary pressure. */
const GASES = {
  He: -200, H2: -200, N2: -180, O2: -170, F2: -170, CO: -180, CH4: -150, C2H6: -80, CO2: -70, Cl2: -30, NH3: -30, C3H8: -40, SO2: -5,
} as const
export type Gas = keyof typeof GASES
const ALL = Object.keys(GASES) as Gas[]
/** Gases that stand strong heating without falling apart, for the last question. */
const STURDY: readonly Gas[] = ['He', 'H2', 'N2', 'O2', 'CO']

export interface Sample {
  gas: Gas
  /** As printed: '10.0'. */
  grams: string
  t: number
  unit: '°C' | 'K'
}
/** How many times the energy: twice, three times, or half. */
export type Factor = 2 | 3 | 0.5

const nameOf = (gas: Gas): string => substanceOf(gas).name
const massOf = (gas: Gas): number => Number(molarMassOf(gas))
const kelvins = (s: Sample): number => (s.unit === 'K' ? s.t : s.t + 273)
const reading = (s: Sample): string => `$${s.t}$ ${s.unit}`
const amount = (s: Sample): string => `$${s.grams}$ g of ${nameOf(s.gas)} (${show(s.gas)})`

type Side = 'X' | 'Y' | 'same'
const other = (p: 'X' | 'Y'): 'X' | 'Y' => (p === 'X' ? 'Y' : 'X')
const TIMES: Record<string, string> = { '2': 'twice', '3': 'three times', '0.5': 'half' }

function energyPart(x: Sample, y: Sample): Part {
  const [kx, ky] = [kelvins(x), kelvins(y)]
  const right: Side = kx === ky ? 'same' : kx > ky ? 'X' : 'Y'
  const more: Side = Number(x.grams) === Number(y.grams) ? 'same' : Number(x.grams) > Number(y.grams) ? 'X' : 'Y'
  const heavier: Side = x.gas === y.gas ? 'same' : massOf(x.gas) > massOf(y.gas) ? 'X' : 'Y'
  const bigger: Side = x.t > y.t ? 'X' : 'Y'
  const mixed = x.unit !== y.unit
  const amountSlip = more !== 'same' && { id: 'sm_mass_sets_energy' as const, answer: more, witness: 'You picked the sample with more grams. How much gas there is does not change the average energy of one particle.' }
  const heavySlip = heavier !== 'same' && { id: 'sm_mass_sets_energy' as const, answer: heavier, witness: 'You picked the gas with the heavier particles. The mass of a particle does not set its average kinetic energy.' }
  const unitSlip = mixed && { id: 'sm_units_ignored' as const, answer: bigger, witness: 'You picked the larger of the two temperature numbers, but one is in kelvins and the other in degrees Celsius.' }
  const inKelvins = [x, y].map((s) => (s.unit === 'K' ? `$${s.t}\\ \\text{K}$` : `$${s.t} + 273 = ${kelvins(s)}\\ \\text{K}$`))
  return makePart(
    {
      id: 'a',
      label: 'Average kinetic energy',
      ask: 'Which sample has the greater average kinetic energy per particle?',
      kind: 'choice',
      answer: right,
      choices: [
        { id: 'X', text: 'Sample X' },
        { id: 'Y', text: 'Sample Y' },
        { id: 'same', text: 'Neither: they are equal' },
      ],
      nudge: 'One of the measurements you are given goes hand in hand with the average kinetic energy. Which one is it, and are both samples given in the same unit?',
      ruleCard: 'sm-temperature',
      reveal: [
        `Sample X: ${inKelvins[0]}. Sample Y: ${inKelvins[1]}.`,
        right === 'same' ? 'The kelvin temperatures match, so the average kinetic energies match too. The gas and the number of grams play no part.' : `$${Math.max(kx, ky)}\\ \\text{K}$ is the higher temperature, so sample ${right} has the greater average, not sample ${other(right)}.`,
      ],
      wrongNote: 'Leave the grams and the kind of gas aside. Write both temperatures in kelvins and compare them.',
    },
    // At one temperature the grams come first; at two, comparing 80 with 300 is the likelier reason.
    right === 'same' ? [amountSlip, unitSlip, heavySlip] : [unitSlip, amountSlip, heavySlip],
  )
}

function speedPart(x: Sample, y: Sample): Part {
  const [kx, ky] = [kelvins(x), kelvins(y)]
  const sameGas = x.gas === y.gas
  const lighter: 'X' | 'Y' = massOf(x.gas) < massOf(y.gas) ? 'X' : 'Y'
  const hotter: 'X' | 'Y' = kx > ky ? 'X' : 'Y'
  const right: Side = kx === ky ? (sameGas ? 'same' : lighter) : hotter
  const more: Side = Number(x.grams) === Number(y.grams) ? 'same' : Number(x.grams) > Number(y.grams) ? 'X' : 'Y'
  const masses = `${show(x.gas)} has $${molarMassOf(x.gas)}$ g/mol and ${show(y.gas)} has $${molarMassOf(y.gas)}$ g/mol`
  const why = sameGas
    ? kx === ky
      ? ['Both samples hold the same gas at the same temperature, so neither has the faster particles.']
      : [`Both samples hold the same gas, and at $${Math.max(kx, ky)}\\ \\text{K}$ its particles move faster than at $${Math.min(kx, ky)}\\ \\text{K}$. That is sample ${hotter}.`]
    : kx === ky
      ? [`${masses}.`, `The energies match, so the lighter particles have to move faster to make up for their small mass: sample ${lighter}.`]
      : [`${masses}.`, `Sample ${hotter} is hotter, and its particles are lighter as well. Both make them faster.`]
  return makePart(
    {
      id: 'b',
      label: 'Average speed',
      ask: 'In which sample do the particles move faster on average?',
      kind: 'choice',
      answer: right,
      choices: [
        { id: 'X', text: 'The one in X' },
        { id: 'Y', text: 'The one in Y' },
        { id: 'same', text: 'Neither: equally fast' },
      ],
      nudge: 'Kinetic energy depends on two things: how heavy a particle is and how fast it moves. Compare both samples on both.',
      ruleCard: 'sm-speed',
      reveal: why,
      wrongNote: 'Compare the temperatures first, and then the masses of one particle of each gas. The grams in the sample do not matter.',
    },
    [
      kx === ky && !sameGas && { id: 'sm_same_speed', answer: 'same', witness: 'You took equal energies to mean equal speeds. That works only when the particles have the same mass.' },
      !sameGas && { id: 'sm_heavier_faster', answer: other(lighter), witness: 'You picked the gas with the heavier particles. With the same energy, a heavy particle is the slow one.' },
      sameGas && more !== 'same' && { id: 'sm_mass_sets_energy', answer: more, witness: 'You picked the sample with more gas in it. More gas means more particles, not faster ones.' },
    ],
  )
}

function kelvinPart(gas: Gas, t: number, k: Factor): Part {
  const start = t + 273
  const answer = start * k
  const scaled = k * t
  const halved = k === 0.5
  // Doubling and then adding 273 gives the same number as the right answer in °C, so the note says what the number is.
  const shifted = k === 2 ? `You get this by doubling ${pretty(String(t))} and then adding 273, and also by giving the answer in degrees Celsius.` : `You ${halved ? 'halved' : 'tripled'} the Celsius number and added 273 afterward. The step to kelvins has to come first.`
  return makePart(
    {
      id: 'c',
      label: 'New temperature',
      ask: `At what temperature, in kelvins, do the ${nameOf(gas)} particles have ${TIMES[String(k)]} the average kinetic energy they have at $${t}$ °C?`,
      kind: 'decimal',
      places: 0,
      answer: String(answer),
      value: answer,
      alt: [(t + 273.15) * k],
      hint: 'Type a whole number of kelvins, like 43.',
      unit: 'K',
      nudge: 'The energy grows in step with the temperature, but only on a scale whose zero means no motion at all. Which scale is that?',
      ruleCard: 'sm-temperature',
      reveal: [`$${t} + 273 = ${start}\\ \\text{K}$`, halved ? `$${start} \\div 2 = ${answer}\\ \\text{K}$` : `$${k} \\times ${start} = ${answer}\\ \\text{K}$`],
      wrongNote: 'Change the starting temperature to kelvins, and only then multiply or divide. Give the answer in kelvins too.',
    },
    [
      { id: 'sm_celsius_scaled', answer: String(scaled), value: scaled, witness: `You ${halved ? 'halved' : k === 2 ? 'doubled' : 'tripled'} the Celsius number. Zero on that scale is only the freezing point of water, so its numbers do not grow in step with the energy.` },
      { id: 'sm_celsius_scaled', answer: String(scaled + 273), value: scaled + 273, witness: k === 2 ? `${shifted} Change to kelvins first, then double.` : shifted },
    ],
  )
}

export function kineticDraft(x: Sample, y: Sample, third: { gas: Gas; t: number }, k: Factor, variant = 'by hand'): PartsDraft {
  return {
    title: 'Temperature and moving particles',
    prompt: `Sample X is ${amount(x)} at ${reading(x)}. Sample Y is ${amount(y)} at ${reading(y)}. A third sample, of ${nameOf(third.gas)}, is at $${third.t}$ °C and will be ${k < 1 ? 'cooled' : 'heated'}.`,
    givens: [CONSTANTS.kelvin.line],
    parts: [energyPart(x, y), speedPart(x, y), kelvinPart(third.gas, third.t, k)],
    params: { x: `${x.grams} ${x.gas} ${inBrackets(x.t)} ${x.unit}`, y: `${y.grams} ${y.gas} ${inBrackets(y.t)} ${y.unit}`, third: `${third.gas} ${third.t}`, k, variant },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

/** Two gases whose masses differ enough to matter, the lighter one first. */
const PAIRS = ALL.flatMap((a) => ALL.map((b) => [a, b] as const)).filter(([a, b]) => massOf(b) > 1.12 * massOf(a))

const gramsOf = (rng: Rng, lo: number, hi: number): string => fixed(rng.int(lo * 2, hi * 2) / 2, 1)
const printed = (gas: Gas, grams: string, celsius: number, unit: Sample['unit']): Sample => ({ gas, grams, t: unit === 'K' ? celsius + 273 : celsius, unit })

function drawPair(rng: Rng, plan: string): [Sample, Sample] | null {
  const [light, heavy] = rng.pick(PAIRS)
  const alone = rng.pick(ALL)
  const [first, second]: [Gas, Gas] = plan.startsWith('one gas') ? [alone, alone] : [light, heavy]
  const coldest = Math.max(-40, GASES[first] + 10, GASES[second] + 10)
  if (plan.endsWith('one temperature')) {
    const t = rng.int(coldest, 150)
    // The sample in °C has more grams: then "the larger number" and "more gas" are two different wrong choices.
    const small = gramsOf(rng, 2, 25)
    const large = gramsOf(rng, Math.ceil(Number(small) * 1.6), 60)
    const lightInKelvins = rng.chance(0.5)
    return [printed(first, lightInKelvins ? small : large, t, lightInKelvins ? 'K' : '°C'), printed(second, lightInKelvins ? large : small, t, lightInKelvins ? '°C' : 'K')]
  }
  const cool = rng.int(coldest, 100)
  const warm = cool + rng.int(20, 90)
  // [hotter, cooler]. Most often the cooler one is in kelvins, so that the larger number is the wrong one.
  const [u, v] = rng.pick<[Sample['unit'], Sample['unit']]>([['°C', 'K'], ['°C', 'K'], ['°C', 'K'], ['K', '°C'], ['°C', '°C'], ['K', 'K']])
  const [small, large] = [gramsOf(rng, 2, 20), gramsOf(rng, 21, 60)]
  // Each wrong choice then has one reason: the larger number, or the larger amount.
  const coolHasMore = !(u === '°C' && v === 'K')
  return [printed(first, coolHasMore ? small : large, warm, u), printed(second, coolHasMore ? large : small, cool, v)]
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { 'two gases, one temperature': 30, 'one gas, one temperature': 10, 'two gases, the lighter one hotter': 45, 'one gas, two temperatures': 15 })
  const pair = drawPair(rng, plan)
  if (!pair) return null
  const [x, y] = rng.chance(0.5) ? pair : [pair[1], pair[0]]
  const k = rng.pick<Factor>([2, 2, 3, 0.5])
  const gas = rng.pick(STURDY.filter((g) => g !== x.gas && g !== y.gas))
  // Half of an odd number is no whole number of kelvins.
  const t = k === 0.5 ? 2 * rng.int(0, 99) + 1 : k === 3 ? rng.intExcept(-50, 120, [0]) : rng.intExcept(-50, 200, [0])
  return kineticDraft(x, y, { gas, t }, k, plan)
}

export const KINETIC: PartsTemplate = {
  id: 'sm.kinetic',
  title: 'Temperature and moving particles',
  description: 'Compare the energy and the speed of the particles in two gases, and find the temperature for twice or half the energy.',
  draw,
}
