/** nu.halflife: how many half-lives pass, how much is left, and what fraction of the start that is. */
import { makePart, planOf, rounded } from '@/content/parts/build'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { capitalized } from '@/engine/nomenclature/text'
import { aboutIsotope, ISOTOPES, isotopeName, type Isotope, type MassUnit } from './facts'
import { amount, chain, shown, startsFor, times } from './halving'

/** Carbon-14 and potassium-40 are kept for the questions about age. */
export const SAMPLES: readonly Isotope[] = Object.values(ISOTOPES).filter((i) => i !== ISOTOPES.C14 && i !== ISOTOPES.K40)

interface Told {
  name: string
  half: string
  start: string
  time: string
}
const STORIES: readonly ((t: Told) => string)[] = [
  (t) => `A lab stores ${t.start} of ${t.name}, which has a half-life of ${t.half}. The lab checks the sample again after ${t.time}.`,
  (t) => `The half-life of ${t.name} is ${t.half}. A sealed container starts with ${t.start} of it and is opened ${t.time} later.`,
  (t) => `${capitalized(t.name)} loses half of its atoms every ${t.half}. A sample begins with ${t.start} of it. Now ${t.time} go by.`,
  (t) => `A sample holds ${t.start} of ${t.name} today. Its half-life is ${t.half}. Think ahead to the day when ${t.time} have passed.`,
]

export function halfLifeDraft(isotope: Isotope, n: number, start: number, massUnit: MassUnit, story = 0): PartsDraft {
  const { half, unit } = isotope
  const time = times(half, n)
  const [h, t] = [Number(half), Number(time)]
  const left = start / 2 ** n
  const at = (value: number) => ({ answer: amount(value), value })
  const whole = 2 ** n
  // 8.0 days is also what 2 · 2 · 2 gives, and the 32 of phosphorus-32 is printed: neither is an accident to draw again for.
  const printed = (x: number) => (x === h || x === isotope.nuclide.a ? { given: true as const } : {})
  return {
    title: 'What is left',
    prompt: STORIES[story]!({ name: isotopeName(isotope), half: `${shown(half)} ${unit}`, start: `${amount(start)} ${massUnit}`, time: `${shown(time)} ${unit}` }) + aboutIsotope(isotope),
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Half-lives',
          ask: 'How many half-lives pass in that time?',
          kind: 'exact',
          answer: String(n),
          hint: 'Type a number.',
          unit: 'half-lives',
          nudge: 'How many times does the length of one half-life fit into the time that passes?',
          ruleCard: 'nu-half',
          reveal: [`$${t} \\div ${half} = ${n}$`],
          wrongNote: 'Compare the time that passes with the length of one half-life.',
        },
        [
          { id: 'exp_halflife_inverted', answer: `1/${n}`, witness: 'You divided one half-life by the whole time. Turn that around: the time that passes is what gets divided.' },
          { id: 'nu_miscounted_halvings', answer: String(n + 1), ...printed(n + 1), witness: `${n + 1 === h ? 'That number is the length of one half-life. Or did you list the amounts and count them? Then you' : 'If you listed the amounts and counted them, you'} counted the start as well. No time has passed there yet.` },
          { id: 'nu_count_upside_down', answer: times(half, t), witness: 'You multiplied the two times. Ask how often the short one fits into the long one.' },
        ],
      ),
      makePart(
        {
          id: 'b',
          label: 'Amount left',
          ask: 'How much of it is left? Give three significant figures.',
          ...rounded(left, { figs: 3 }),
          answer: amount(left),
          exact: true,
          unit: massUnit,
          nudge: 'Start with the full amount and halve it, once for each half-life. Always halve what is there at that moment.',
          ruleCard: 'nu-half',
          reveal: [`Halve it ${n === 2 ? 'twice' : `${n} times`}: ${chain(start, n)}.`],
          wrongNote: 'Write down the amount after each half-life, one at a time.',
          figureAfter: {
            kind: 'table',
            spec: { head: ['Time passed', 'Amount there'], rows: Array.from({ length: n + 1 }, (_, k) => [k === 0 ? 'start' : `${shown(times(half, k))} ${unit}`, `${chain(start, n).split(' → ')[k]!} ${massUnit}`]) },
          },
        },
        [
          { id: 'nu_one_halving', ...at(start / 2), witness: 'You halved it only once. That is the amount after the first half-life.' },
          {
            id: 'nu_linear_decay',
            ...at(start / (2 * n)),
            // With four half-lives, eight is also what three halvings give, so the note has to fit both.
            witness: n === 4 ? 'You divided the start by twice the number of half-lives, or you stopped one halving too soon. Halve what is there, once for each half-life.' : 'You divided by two for each half-life and added the twos up. Halving again means halving what is there by then.',
          },
          {
            id: 'nu_linear_decay',
            ...at(start / n),
            // With four half-lives, a quarter is also what two halvings leave.
            witness: n === 4 ? 'That is what is left after two halvings, and also the start divided by the number of half-lives. Halve what is there once for each half-life.' : 'You divided by the number of half-lives. Each half-life cuts the amount in half.',
          },
          { id: 'nu_linear_decay', ...at(0), witness: 'You took away the same amount each time. The second half-life takes only half of what the first one left.' },
          { id: 'exp_halflife_decayed', ...at(start - left), witness: 'That is the amount that has decayed. The question asks for the amount that is still there.' },
          { id: 'nu_miscounted_halvings', ...at(start / 2 ** (n - 1)), witness: 'You stopped halving too soon. Count your halvings and compare them with the first part.' },
          { id: 'nu_miscounted_halvings', ...at(start / 2 ** (n + 1)), witness: 'You went on halving for too long. Count your halvings and compare them with the first part.' },
          { id: 'exp_halflife_inverted', ...at(start * 0.5 ** (h / t)), witness: 'You raised one half to the wrong power: half-life over time. The number of half-lives is time over half-life.' },
        ],
      ),
      makePart(
        {
          id: 'c',
          label: 'Fraction left',
          ask: 'What fraction of the start is left?',
          kind: 'exact',
          answer: `1/${whole}`,
          hint: 'Type a fraction like 43/47, in lowest terms.',
          nudge: 'After one half-life it is one half. What is half of that, and half of that again?',
          ruleCard: 'nu-half',
          reveal: [`$${Array.from({ length: n }, () => '\\frac{1}{2}').join(' \\cdot ')} = \\frac{1}{${whole}}$`],
          wrongNote: 'Multiply one half by itself, once for each half-life.',
        },
        [
          { id: 'nu_one_halving', answer: '1/2', witness: 'That is the part that is left after a single half-life.' },
          { id: 'nu_linear_decay', answer: `1/${2 * n}`, witness: n === 4 ? 'You added up the twos, or you stopped one halving too soon. Half of a half is found by multiplying.' : 'You added up the twos. Half of a half is found by multiplying.' },
          { id: 'nu_linear_decay', answer: `1/${n}`, witness: n === 4 ? 'That is what is left after two half-lives, and also one over the number of half-lives. Each half-life makes the part half as big.' : 'You put the number of half-lives under the line. Each half-life makes the part half as big.' },
          { id: 'exp_halflife_decayed', answer: `${whole - 1}/${whole}`, witness: 'That is the part that has decayed, not the part that is left.' },
          { id: 'nu_miscounted_halvings', answer: `1/${whole / 2}`, witness: 'That is one half-life too early. Count the halvings against the first part.' },
          { id: 'nu_miscounted_halvings', answer: `1/${whole * 2}`, witness: 'That is one half-life too late. Count the halvings against the first part.' },
          { id: 'nu_count_upside_down', answer: String(whole), ...printed(whole), witness: `${whole === h ? 'That is the length of one half-life, and also' : 'That says'} how many times smaller the amount is. The part that is left has to be less than one.` },
        ],
      ),
    ],
    params: { isotope: isotopeName(isotope), n, start, variant: 'left' },
  }
}

function draw(rng: Rng, seed: number): PartsDraft {
  const n = Number(planOf(seed, { '2': 15, '3': 25, '4': 25, '5': 20, '6': 15 }))
  const isotope = rng.pick(SAMPLES)
  return halfLifeDraft(isotope, n, rng.pick(startsFor(n)), rng.pick(isotope.masses), rng.int(0, STORIES.length - 1))
}

export const HALF_LIFE: PartsTemplate = {
  id: 'nu.halflife',
  title: 'How much is left?',
  description: 'Count the half-lives that pass, and halve the amount that many times.',
  draw,
}
