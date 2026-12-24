/** ka.fromPh: a weak acid's molarity and measured pH; [H⁺], Ka and the percent ionized. */
import { makePart, rounded, roundedSlip } from '@/content/parts/build'
import { fixed, sci, toFigs } from '@/content/parts/format'
import { gradePart } from '@/content/parts/grade'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { CalcStep } from '@/shared/types'
import { CONC_HINT, FIGURES, H, molar, powerTex, TWO_FIGURES } from './write'

const typedValue = (text: string): number => Number(text.replace(' x 10^', 'e'))
const conc = (x: number) => ({ answer: sci(x, 2), value: x })

const STORIES: readonly ((c: string, pH: string) => string)[] = [
  (c, pH) => `HA is a weak acid. A ${c} M solution of it has a pH of ${pH} at 25 °C.`,
  (c, pH) => `You dissolve a weak acid, HA, in water until the solution is ${c} M. The pH meter then shows ${pH}.`,
  (c, pH) => `The label on a bottle says: ${c} M HA, a weak acid. You test the solution, and its pH is ${pH}.`,
  (c, pH) => `A lab group wants to identify a weak acid, HA. They make a ${c} M solution and measure a pH of ${pH}.`,
]

export function fromPhDraft(c: number, pH: number, story = 0): PartsDraft {
  const x = 10 ** -pH
  const [C, P] = [molar(c), fixed(pH, 2)]
  const ka = (x * x) / (c - x)
  // What she wrote down for [H⁺] is as good a start for the next two parts. (Slack would blur the small slips.)
  const hers = typedValue(sci(x, 2))
  const long = powerTex(x, 4)
  const whole = Math.floor(pH)
  const parts: Part[] = [
    makePart(
      {
        id: 'a',
        label: '[H⁺]',
        ask: `Find [H⁺] in mol/L. ${FIGURES}`,
        ...rounded(x, TWO_FIGURES),
        answer: sci(x, 2),
        unit: 'mol/L',
        hint: CONC_HINT,
        nudge: 'The pH came from a log with base ten. What undoes that log?',
        ruleCard: 'ka-ph',
        reveal: [`$${H} = 10^{-\\mathrm{pH}} = 10^{-${P}} \\approx ${powerTex(x)}$ mol/L`],
        wrongNote: 'Raise ten to the minus pH. The power of ten in your answer has to lie next to the pH, with a minus sign.',
      },
      [
        { id: 'ph_sign_dropped', ...conc(10 ** pH), witness: `That is ten to the power +${P}. The minus sign in front of the pH is missing.` },
        { id: 'ph_exponent_only', ...conc(10 ** -whole), witness: `You used only the ${whole} of the pH. The digits behind the decimal point count too: they make the number in front of the power of ten.` },
        { id: 'ph_ln_for_log', ...conc(Math.exp(-pH)), witness: `That is e to the minus ${P}. The pH counts powers of ten, not powers of e.` },
      ],
    ),
    makePart(
      {
        id: 'b',
        label: 'Ka',
        ask: `Find Ka of the acid. ${FIGURES}`,
        ...rounded(ka, TWO_FIGURES),
        answer: sci(ka, 2),
        alt: [(x * x) / c, (hers * hers) / c, (hers * hers) / (c - hers)],
        hint: CONC_HINT,
        nudge: 'Each molecule of HA that splits makes one H⁺ and one A⁻. So which concentration do you know as well now, and how much HA is left?',
        ruleCard: 'ka-define',
        reveal: [
          `One H⁺ and one A⁻ come from each HA that splits, so $${H} = [\\mathrm{A^-}] = x \\approx ${long}$, and $${C} - x$ of the HA is left.`,
          `$K_a = \\dfrac{x^2}{${C} - x} = \\dfrac{(${long})^2}{${C} - ${long}} \\approx ${powerTex(ka)}$`,
        ],
        wrongNote: 'Write Ka as a fraction with [H⁺] and [A⁻] on top and [HA] below. Then put a number in for each of the three.',
      },
      [
        { id: 'ka_not_squared', ...conc(x / c), witness: 'You divided [H⁺] by the molarity once and stopped there. On top of Ka there is a concentration for H⁺ and one for A⁻.' },
        { id: 'ka_acid_left_out', ...conc(x * x), witness: 'You multiplied the two ions, which is the top of the fraction. It still has to be compared with the acid that is left.' },
      ],
    ),
    makePart(
      {
        id: 'c',
        label: 'Percent ionized',
        ask: `What percent of the acid is ionized? ${FIGURES}`,
        ...rounded((100 * x) / c, TWO_FIGURES),
        alt: [(100 * hers) / c],
        unit: '%',
        hint: 'Type the number with two significant figures. You do not have to type the percent sign.',
        nudge: 'Ionized means split into ions. How much of the acid has split, and how much was there to begin with?',
        ruleCard: 'ka-percent',
        reveal: [`$\\dfrac{${H}}{C} \\times 100 = \\dfrac{${long}}{${C}} \\times 100 \\approx ${toFigs((100 * x) / c, 2)}$. So about ${toFigs((100 * x) / c, 2)} % of the HA has split.`],
        wrongNote: 'Compare the part that has split with all the acid that was dissolved, and write that share as a percent.',
      },
      [
        { id: 'ka_fraction_not_percent', ...roundedSlip(x / c, TWO_FIGURES), witness: 'That is the share that has split, written as a decimal. It is not a percent yet.' },
        { id: 'ka_percent_no_whole', ...roundedSlip(100 * x, TWO_FIGURES), witness: `You multiplied [H⁺] by one hundred. That leaves out how much acid there was: ${C} mol in each liter.` },
        { id: 'ka_percent_from_ka', ...roundedSlip((100 * ka) / c, TWO_FIGURES), witness: 'You compared Ka with the molarity. The part that has split is the H⁺ in the solution.' },
      ],
    ),
  ]
  const last = 'Keep all the digits until the end, and round only what you write down.'
  const ti: CalcStep[] = [
    { title: '[H⁺]', keys: `2nd LOG (10ˣ) (−) ${P} → ENTER`, why: `2nd LOG undoes LOG. ${last}`, caution: 'Type the minus with the (−) key, not with the subtraction key.' },
    { title: 'Keep it as X', keys: 'STO▶ X,T,θ,n → ENTER', why: 'X now holds [H⁺] with all its digits.' },
    { title: 'Ka', keys: `X,T,θ,n x² ÷ ( ${C} − X,T,θ,n ) → ENTER`, why: 'The parentheses keep the whole bottom of the fraction together.' },
    { title: 'Percent ionized', keys: `X,T,θ,n ÷ ${C} × 100 → ENTER` },
  ]
  const ns: CalcStep[] = [
    { title: '[H⁺]', keys: `x := 10^(−${P}) → ctrl enter`, why: `This also keeps [H⁺] as x, with all its digits. ${last}`, caution: 'Type the minus with the (−) key, not with the subtraction key.' },
    { title: 'Ka', keys: `x^2/(${C}−x) → ctrl enter`, why: 'The parentheses keep the whole bottom of the fraction together.' },
    { title: 'Percent ionized', keys: `x/${C}·100 → ctrl enter` },
  ]
  return {
    title: 'A weak acid and its measured pH',
    prompt: STORIES[story % STORIES.length]!(C, P),
    parts,
    calc: { ti84: ti, nspire: ns },
    params: { c, pH },
  }
}

/** Without 0.010 M: there [H⁺] × 100 and [H⁺]/C are one number, and nobody could tell which of the two slips it was. */
const POOL = [0.02, 0.025, 0.04, 0.05, 0.1, 0.15, 0.2, 0.25, 0.4, 0.5, 1] as const

/** Whether the worked lines end at the printed answers, and a student who goes on with her rounded [H⁺] is right in the parts after it. */
export function carriesOn({ parts }: PartsDraft, c: number): boolean {
  const [a, b, last] = parts as [Part, Part, Part]
  const x = typedValue(a.answer as string)
  // 0.0405 becomes 4.0 or 4.1 percent, as the calculator's last digit has it: both have to be right, or neither is asked.
  const right = (part: Part, value: number) => [value * (1 - 1e-9), value * (1 + 1e-9)].every((v) => gradePart(part, { [part.id]: sci(v, 2) }).verdict === 'correct')
  // The worked lines start from four digits, and they must end at the printed answers too.
  const long = typedValue(sci((a as { value: number }).value, 4))
  const worked = sci((long * long) / (c - long), 2) === b.answer && toFigs((100 * long) / c, 2) === last.answer
  return worked && right(b, (x * x) / c) && right(b, (x * x) / (c - x)) && right(last, (100 * x) / c)
}

function draw(rng: Rng): PartsDraft | null {
  const target = 10 ** (-10 + 7 * rng.next())
  const fits = POOL.filter((c) => Math.sqrt(target * c) / c <= 0.05 && Math.sqrt(target * c) >= 1e-6)
  if (fits.length === 0) return null
  const c = rng.pick(fits)
  const pH = Math.round(-100 * Math.log10(Math.sqrt(target * c))) / 100
  const x = 10 ** -pH
  // A pH of 3.00 asks for no key of the calculator.
  if (x / c > 0.05 || x < 1e-6 || pH % 1 === 0) return null
  const draft = fromPhDraft(c, pH, rng.int(0, STORIES.length - 1))
  return carriesOn(draft, c) ? draft : null
}

export const FROM_PH: PartsTemplate = {
  id: 'ka.fromPh',
  title: 'Ka from a measured pH',
  description: 'From the molarity and the pH of a weak acid, find [H⁺], Ka and the percent that is ionized.',
  draw,
}
