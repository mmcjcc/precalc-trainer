/** gb.gibbs: kelvins, ΔG = ΔH − TΔS with its units, and what the sign of ΔG says. */
import { equationText, type ChemReaction } from '@/content/chemistry/equations'
import { makePart, planOf, rounded } from '@/content/parts/build'
import { fixed, inBrackets } from '@/content/parts/format'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { gibbsCalc } from './calc'
import { change, ENTROPY, HEAT, ROWS } from './table'
import { choose, clean, entropyLine, heatLine, inJoules, inKilo, tenthSlips, TENTH } from './write'

export const SAME_AT_EVERY_T = 'Use the same ΔH and ΔS whatever the temperature is. They hardly change with it.'
const VERDICTS = [
  { id: 'yes', text: 'Spontaneous' },
  { id: 'no', text: 'Not spontaneous' },
]
export const verdictChoices = () => VERDICTS.map((v) => ({ ...v }))

/** A reaction's own values, or a reaction without a name. */
export interface Values {
  /** kJ */
  h: number
  /** J/K */
  s: number
  r?: ChemReaction
}
export const valuesOf = (r: ChemReaction): Values => ({ h: change(r, HEAT), s: change(r, ENTROPY), r })

const NAMED = [
  (t: number) => `Can this reaction run by itself at ${t} °C? Find out in three steps.`,
  (t: number) => `This reaction is planned at ${t} °C. Work out the change in free energy there, and what it tells you.`,
  (t: number) => `The values belong to the equation as it is written here. The temperature is kept at ${t} °C.`,
] as const
const UNNAMED = [
  (t: number) => `A certain reaction has the values below. Can it run by itself at ${t} °C?`,
  (t: number) => `A chemist has measured ΔH and ΔS for a new reaction and wants to run it at ${t} °C.`,
  (t: number) => `For one reaction, only these two values are known. The temperature is ${t} °C.`,
] as const

function kelvinPart(celsius: number): Part {
  const kelvins = celsius + 273
  return makePart(
    {
      id: 'a',
      label: 'Temperature in kelvins',
      ask: 'What temperature goes into the formula? Give it in kelvins, to the nearest whole number.',
      ...rounded(kelvins, { places: 0 }),
      unrounded: true,
      alt: [kelvins + 0.15],
      unit: 'K',
      hint: 'Type a whole number.',
      nudge: 'The formula for ΔG counts temperature from the lowest one there is, not from the freezing point of water.',
      ruleCard: 'gb-gibbs',
      reveal: [`$T = ${celsius} + 273 = ${kelvins}$ K`],
      wrongNote: 'Celsius and kelvin differ by one fixed number. Check the adding.',
    },
    [
      { id: 'gb_celsius', answer: `${celsius}`, value: celsius, given: true, witness: 'That is still the Celsius temperature from the problem.' },
      { id: 'ms_kelvin_backwards', answer: `${celsius - 273}`, value: celsius - 273, witness: 'You subtracted on the way to kelvins. The lowest temperature there is lies far below zero on the Celsius scale.' },
    ],
  )
}

export function gibbsDraft({ h, s, r }: Values, celsius: number, telling = 0): PartsDraft {
  const t = celsius + 273
  const g = clean(h - (t * s) / 1000)
  const kj = s / 1000
  const [hText, sText] = [fixed(h, 1), inKilo(s)]
  const free = g < 0
  const product = clean(t * kj)
  return {
    title: 'Free energy at a temperature',
    prompt: (r ? NAMED : UNNAMED)[telling % 3]!(celsius),
    display: [...(r ? [equationText(r)] : []), heatLine(h), entropyLine(s)],
    givens: [SAME_AT_EVERY_T],
    parts: [
      kelvinPart(celsius),
      makePart(
        {
          id: 'b',
          label: 'ΔG',
          ask: 'Find ΔG at this temperature, to the nearest tenth of a kilojoule.',
          ...rounded(g, TENTH),
          // With 273.15 instead of 273.
          alt: [clean(h - (t + 0.15) * kj)],
          // ΔS rounded on its way into kilojoules.
          early: [h - t * Number(fixed(kj, 3)), h - t * Number(fixed(kj, 2))],
          unit: 'kJ',
          hint: 'Type a decimal number like 43.7. Put a minus sign in front if it is negative.',
          nudge: 'Read the units of ΔH and ΔS side by side before you put anything into ΔG = ΔH − TΔS.',
          ruleCard: 'gb-gibbs',
          reveal: [
            `$\\Delta S = ${fixed(s, 1)} \\div 1000 = ${sText}$ kJ/K`,
            `$\\Delta G = \\Delta H - T\\Delta S = ${hText} - ${t} \\times ${inBrackets(sText)}$`,
            `$\\Delta G = ${hText} - ${inBrackets(fixed(product, 4))} \\approx ${fixed(g, 1)}$ kJ`,
          ],
          wrongNote: 'Check three things: T in kelvins, ΔS in kilojoules per kelvin, and both minus signs, the one in the formula and the one ΔS may have.',
        },
        [
          ...tenthSlips('gb_no_kj', h - t * s, 'You put ΔH in kilojoules and TΔS in joules into one subtraction.'),
          ...tenthSlips('gb_celsius', h - celsius * kj, 'You used the Celsius temperature for T.'),
          ...tenthSlips('gb_plus', h + t * kj, s < 0 ? 'TΔS came in with the wrong sign: added instead of subtracted, or the sign of ΔS itself was lost.' : 'You added TΔS. The formula subtracts it.'),
          ...inJoules([1000 * g, 1000 * (h - (t + 0.15) * kj)], 'That is ΔG in joules. The question asks for kilojoules.'),
        ],
      ),
      makePart(
        {
          id: 'c',
          label: 'What ΔG says',
          ask: 'At this temperature, the reaction is …',
          kind: 'choice',
          answer: free ? 'yes' : 'no',
          choices: verdictChoices(),
          layout: 'row',
          nudge: 'Does free energy go up or down when a reaction runs by itself?',
          ruleCard: 'gb-gibbs',
          reveal: [`$\\Delta G = ${fixed(g, 1)}$ kJ is ${free ? 'negative' : 'positive'}, so the reaction is ${free ? '' : 'not '}spontaneous at ${celsius} °C.`],
          wrongNote: 'Only the sign of ΔG matters here.',
        },
        [{ id: 'gb_sign_verdict', answer: free ? 'no' : 'yes', witness: 'You read the sign of ΔG the other way round. Ask whether free energy goes up or down here.' }],
      ),
    ],
    calc: gibbsCalc(hText, t, fixed(s, 1)),
    params: { reaction: r?.id ?? '', h, s, celsius, variant: r ? 'a reaction with its values' : 'values alone' },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

const CELSIUS = [10, 25, 40, 50, 60, 75, 90, 100, 150, 200, 300, 400, 500, 700, 900, 1100] as const

/** What this seed wants: the sign of ΔG, and whether ΔH has the other sign, so that ΔH alone does not tell it. */
interface Wanted {
  free: boolean
  against: boolean
}
const fits = ({ h, s }: Values, celsius: number, { free, against }: Wanted): boolean => {
  const g = h - ((celsius + 273) * s) / 1000
  return Math.abs(g) >= 3 && Math.abs(s) >= 20 && g < 0 === free && h < 0 !== g < 0 === against
}

const OWN: readonly { values: Values; from: number; upTo: number }[] = ROWS.flatMap((x) => [x.forward, x.back].map((r) => ({ values: valuesOf(r), from: x.from, upTo: x.upTo })))

/** A number with one decimal place, between two whole numbers. */
const oneDecimal = (rng: Rng, lo: number, hi: number): number => rng.int(lo * 10, hi * 10) / 10

function draw(rng: Rng, seed: number): PartsDraft | null {
  const source = planOf(seed, { own: 60, free: 40 })
  const wanted: Wanted = { free: choose(seed, 1, { yes: 50, no: 50 }) === 'yes', against: choose(seed, 2, { against: 45, along: 55 }) === 'against' }
  const telling = rng.int(0, 2)
  if (source === 'own') {
    const pairs = OWN.map(({ values, from, upTo }) => ({ values, at: CELSIUS.filter((c) => c >= from && c <= upTo && fits(values, c, wanted)) })).filter((x) => x.at.length > 0)
    const { values, at } = rng.pick(pairs)
    return gibbsDraft(values, rng.pick(at), telling)
  }
  for (let i = 0; i < 400; i++) {
    const values = { h: oneDecimal(rng, -250, 250), s: oneDecimal(rng, -300, 300) }
    const celsius = rng.pick(CELSIUS)
    if (fits(values, celsius, wanted) && Math.abs(values.h) >= 5) return gibbsDraft(values, celsius, telling)
  }
  return null
}

export const GIBBS: PartsTemplate = {
  id: 'gb.gibbs',
  title: 'Free energy at a temperature',
  description: 'Work out ΔG from ΔH, ΔS and a temperature in degrees Celsius, and say what its sign means.',
  draw,
}
