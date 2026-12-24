/** gb.equilibrium: ΔG° from K or K from ΔG°, at 25 °C, and which side is favored. */
import { CONSTANTS } from '@/content/chemistry/constants'
import { makePart, planOf, rounded } from '@/content/parts/build'
import { fixed, pretty, sci, tex, toFigs } from '@/content/parts/format'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { fromKCalc, toKCalc } from './calc'
import { choose, clean, inJoules, TENTH, tenthSlips, withSign } from './write'

const R = CONSTANTS.gasJoule
const T = CONSTANTS.roomKelvin.value
const CELSIUS = 25
/** What T is with 273.15: an honest student may use it. */
const FULL_T = Number(CONSTANTS.roomKelvin.others[0])
const RT = R.value * T

const GIVENS = ['The formula that links ΔG° and K: $\\Delta G^\\circ = -RT \\ln K$', R.line]

/** What the student is given: K as it is printed ("1.8 x 10^-5", "40.0"), or ΔG° in kJ. */
export type Given = { k: string } | { g: number }

const FROM_K = [
  (k: string) => `At 25 °C a reaction has $K = ${k}$. How large is its standard free energy change?`,
  (k: string) => `The equilibrium constant of a reaction at 25 °C is $K = ${k}$.`,
  (k: string) => `A reaction was left at 25 °C until its amounts stayed the same. They give $K = ${k}$.`,
] as const
const FROM_G = [
  (g: string) => `At 25 °C a reaction has ΔG° = ${g} kJ. How large is its equilibrium constant?`,
  (g: string) => `A table gives ΔG° = ${g} kJ for a reaction at 25 °C.`,
  (g: string) => `The standard free energy change of a reaction at 25 °C is ${g} kJ. This fixes where its equilibrium lies.`,
] as const

const numberOf = (typed: string): number => Number(typed.replace(' x 10^', 'e'))
/** Two significant figures; from a hundred up with a power of ten, so that no zero claims to be a figure. */
const twoText = (x: number): string => (x >= 99.5 ? sci(x, 2) : toFigs(x, 2))
const two = (x: number) => ({ answer: twoText(x), value: x })

/** The energy as the worked line reaches it, from ln K with the four decimals that line shows. */
const wholeJoules = (k: number): string => fixed(clean(-RT * Number(fixed(Math.log(k), 4))), 0)

function energyPart(k: number, kText: string): Part {
  const g = clean((-RT * Math.log(k)) / 1000)
  const ln = fixed(Math.log(k), 4)
  const joules = wholeJoules(k)
  return makePart(
    {
      id: 'a',
      label: 'ΔG°',
      ask: 'Find ΔG°, to the nearest tenth of a kilojoule.',
      ...rounded(g, TENTH),
      alt: [clean((-R.value * FULL_T * Math.log(k)) / 1000)],
      // ln K rounded before it is multiplied.
      early: [(-RT * Number(fixed(Math.log(k), 1))) / 1000, (-RT * Number(fixed(Math.log(k), 0))) / 1000],
      unit: 'kJ',
      hint: 'Type a decimal number like 43.7. Put a minus sign in front if it is negative.',
      nudge: 'Before you put numbers in: which unit of temperature does R want, and which unit of energy does it bring along?',
      ruleCard: 'gb-k',
      reveal: [
        `$T = ${CELSIUS} + 273 = ${T}$ K, and $\\ln(${tex(kText)}) \\approx ${ln}$`,
        `$\\Delta G^\\circ = -RT \\ln K = -(${R.text})(${T})(${ln}) \\approx ${joules}$ J`,
        `$${joules} \\div 1000 \\approx ${fixed(g, 1)}$ kJ`,
      ],
      wrongNote: 'Check four things: T in kelvins, ln and not log, the minus sign, and joules turned into kilojoules at the end.',
    },
    [
      ...tenthSlips('gb_sign_dropped', -g, k < 1 ? 'A minus sign got lost: either the one in −RT ln K, or the one that ln K has by itself.' : 'The minus sign of −RT ln K got lost on the way.'),
      ...tenthSlips('gb_log_for_ln', (-RT * Math.log10(k)) / 1000, 'You used the LOG key. The formula has ln.'),
      ...inJoules([1000 * g, ...[4, 3, 2, 1].map((places) => -RT * Number(fixed(Math.log(k), places))), -R.value * FULL_T * Math.log(k)], 'That is the energy in joules, because R came in joules. The question asks for kilojoules.'),
      ...tenthSlips('gb_celsius', (-R.value * CELSIUS * Math.log(k)) / 1000, 'You used 25 for T. That is the temperature in degrees Celsius.'),
    ],
  )
}

function constantPart(g: number): Part {
  const x = (-1000 * g) / RT
  const k = Math.exp(x)
  const joules = clean(-1000 * g)
  return makePart(
    {
      id: 'a',
      label: 'K',
      ask: 'Find $K$, to two significant figures.',
      kind: 'decimal',
      figs: 2,
      ...two(k),
      alt: [Math.exp((-1000 * g) / (R.value * FULL_T))],
      // A number in the exponent has to be rounded somewhere, and one unit of the second figure is what that can cost.
      slack: 1,
      early: [Math.exp(Number(fixed(x, 1))), Math.exp(Number(fixed(x, 0)))],
      hint: 'Type a number like 43, or with a power of ten, like 4.3 x 10^47. K is written without a unit.',
      nudge: 'Get ln K alone first. Then ask what undoes ln.',
      ruleCard: 'gb-k',
      reveal: [
        `$\\ln K = \\frac{-\\Delta G^\\circ}{RT} = \\frac{${joules}}{${R.text} \\times ${T}} \\approx ${fixed(x, 4)}$, with ΔG° in joules and T in kelvins`,
        `$K = e^{${fixed(x, 4)}} \\approx ${tex(twoText(k))}$`,
      ],
      wrongNote: 'Check four things: ΔG° in joules, T in kelvins, the minus sign in the exponent, and e as the base.',
    },
    [
      { id: 'gb_sign_dropped', ...two(1 / k), witness: g < 0 ? 'The exponent had the wrong sign: the minus in −ΔG°/(RT) got lost, or the sign of ΔG° did.' : 'The exponent had the wrong sign: the minus in −ΔG°/(RT) got lost.' },
      { id: 'gb_log_for_ln', ...two(10 ** x), witness: 'You raised ten to a power. That undoes log, but the formula has ln.' },
      { id: 'gb_no_kj', ...two(Math.exp(x / 1000)), witness: 'You divided kilojoules by joules in the exponent, so the exponent came out close to zero.' },
      { id: 'gb_celsius', ...two(Math.exp((-1000 * g) / (R.value * CELSIUS))), witness: 'You used 25 for T. That is the temperature in degrees Celsius.' },
      { id: 'gb_stopped_at_ln', ...two(x), witness: 'That is ln K, not K itself. One step is still missing.' },
    ],
  )
}

export function equilibriumDraft(given: Given, telling = 0): PartsDraft {
  const fromK = 'k' in given
  const k = fromK ? numberOf(given.k) : Math.exp((-1000 * given.g) / RT)
  const products = k > 1
  const side = products ? 'products' : 'reactants'
  return {
    title: 'ΔG° and K',
    prompt: fromK ? FROM_K[telling % 3]!(tex(given.k)) : FROM_G[telling % 3]!(withSign(given.g)),
    givens: GIVENS,
    parts: [
      fromK ? energyPart(k, given.k) : constantPart(given.g),
      makePart(
        {
          id: 'b',
          label: 'The favored side',
          ask: 'Which side does this equilibrium favor?',
          kind: 'choice',
          answer: side,
          choices: [
            { id: 'products', text: 'Products' },
            { id: 'reactants', text: 'Reactants' },
          ],
          layout: 'row',
          nudge: 'K is a fraction. Compare it with one, and think of what stands on top.',
          ruleCard: 'gb-k',
          reveal: [`$K = ${tex(fromK ? given.k : twoText(k))}$ is ${products ? 'greater' : 'less'} than one, so the equilibrium favors the ${side}. The ${products ? 'negative' : 'positive'} ΔG° says the same.`],
          wrongNote: 'Compare K with one, and think of the fraction it stands for.',
        },
        [{ id: 'eq_size_backwards', answer: products ? 'reactants' : 'products', witness: 'You read the size of K the other way round. Think of which substances stand on top in the fraction.' }],
      ),
    ],
    calc: fromK ? fromKCalc(given.k, R.text, T) : toKCalc(fixed(given.g, 1), R.text, T),
    params: { given: fromK ? pretty(given.k) : given.g, k, variant: fromK ? 'ΔG° from K' : 'K from ΔG°' },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

function draw(rng: Rng, seed: number): PartsDraft | null {
  const asked = planOf(seed, { energy: 50, constant: 50 })
  const products = choose(seed, 1, { products: 50, reactants: 50 }) === 'products'
  const telling = rng.int(0, 2)
  if (asked === 'constant') {
    const g = ((products ? -1 : 1) * rng.int(100, 600)) / 10
    // About 0.0010 or 1.0 × 10³: a power of ten is the first thing anybody would guess.
    const log = (-1000 * g) / RT / Math.LN10
    return Math.abs(log - Math.round(log)) < 0.05 ? null : equilibriumDraft({ g }, telling)
  }
  // ln K between 2 and 25 in size.
  const power = products ? rng.int(1, 10) : -rng.int(2, 11)
  const front = `${rng.int(1, 9)}.${rng.int(1, 9)}`
  const digits = front.replace('.', '')
  const k = power === 1 ? digits : power === -2 ? `0.0${digits}` : `${front} x 10^${power}`
  const ln = Math.log(numberOf(k))
  if (Math.abs(ln) < 2 || Math.abs(ln) > 25) return null
  // The worked line goes through whole joules, and has to come to the same tenth of a kilojoule.
  if (fixed(Number(wholeJoules(numberOf(k))) / 1000, 1) !== fixed((-RT * ln) / 1000, 1)) return null
  return equilibriumDraft({ k }, telling)
}

export const EQUILIBRIUM: PartsTemplate = {
  id: 'gb.equilibrium',
  title: 'ΔG° and K',
  description: 'Go from K to ΔG° or from ΔG° to K at 25 °C, and say which side the equilibrium favors.',
  draw,
}
