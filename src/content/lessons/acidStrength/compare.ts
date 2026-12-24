/** ka.compare: two weak acids of one molarity; which is stronger, which pH is lower, and which partner is the stronger base. */
import { makePart, planOf } from '@/content/parts/build'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import { mixSeed, type Rng } from '@/content/rng'
import { formulaDisplay } from '@/engine'
import { capital, molar, MOLARITIES, power, powerTex, WEAK_ACIDS, weakOf, type Weak } from './write'

export type AsksPH = 'lower' | 'higher'
export type AsksBase = 'stronger' | 'weaker'

/** `first` and `second` as they are printed. */
export function compareDraft(first: string, second: string, c: number, pH: AsksPH = 'lower', base: AsksBase = 'stronger', story = 0): PartsDraft {
  const both = [weakOf(first), weakOf(second)]
  const [strong, weak] = both[0]!.k > both[1]!.k ? [both[0]!, both[1]!] : [both[1]!, both[0]!]
  const C = molar(c)
  const F = (w: Weak) => formulaDisplay(w.formula)
  const P = (w: Weak) => formulaDisplay(w.partner)
  const named = (w: Weak) => `${capital(w.name)}, ${F(w)}`
  const [right, wrong] = pH === 'lower' ? [strong, weak] : [weak, strong]
  const [partner, other] = base === 'stronger' ? [weak, strong] : [strong, weak]
  const [n1, n2] = both.map((w) => `${w.name}, ${F(w)}`)
  return {
    title: 'Two weak acids side by side',
    prompt: [
      `One beaker holds ${n1}, and another one holds ${n2}. Both solutions are ${C} M, at 25 °C.`,
      `You compare two weak acids: ${n1}, and ${n2}. Each solution is ${C} M, at 25 °C.`,
      `Two flasks stand side by side. The first holds ${n1}, and the second holds ${n2}. Each is ${C} M, at 25 °C.`,
    ][story % 3]!,
    display: both.map((w) => `${F(w)}${w.formula === 'H2CO3' ? ' (first step)' : ''}: $K_a = ${powerTex(w.k)}$`),
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Stronger acid',
          ask: 'Which one is the stronger acid?',
          kind: 'choice',
          answer: strong.formula,
          choices: both.map((w) => ({ id: w.formula, text: named(w) })),
          layout: 'stack',
          nudge: 'What does a large Ka tell you about how much of the acid splits?',
          ruleCard: 'ka-compare',
          reveal: [`${power(strong.k)} is larger than ${power(weak.k)}, so more of the ${F(strong)} splits. The stronger acid is ${F(strong)}.`],
          wrongNote: 'Compare the two values of Ka, and look at the powers of ten first.',
        },
        [{ id: 'ka_compare_backwards', answer: weak.formula, witness: `You chose the acid with the smaller Ka. ${power(weak.k)} is less than ${power(strong.k)}, because its power of ten is further below zero.` }],
      ),
      makePart(
        {
          id: 'b',
          label: `${capital(pH)} pH`,
          ask: `Which solution has the ${pH} pH?`,
          kind: 'choice',
          answer: `pH ${right.formula}`,
          choices: both.map((w) => ({ id: `pH ${w.formula}`, text: `${capital(w.name)} solution` })),
          layout: 'stack',
          nudge: 'At the same molarity, which acid puts more H⁺ into the water? And which way does H⁺ move the pH?',
          ruleCard: 'ka-compare',
          reveal: [`The molarities are the same, so the stronger acid, ${F(strong)}, makes more H⁺. More H⁺ means a lower pH, so the ${pH} pH belongs to ${F(right)}.`],
          wrongNote: 'Go from the strength of the acid to the amount of H⁺, and from there to the pH.',
        },
        [{ id: 'ph_scale_backwards', answer: `pH ${wrong.formula}`, witness: `You gave the ${pH} pH to the solution with ${pH === 'lower' ? 'less' : 'more'} H⁺. The pH runs the other way: it goes down when there is more H⁺.` }],
      ),
      makePart(
        {
          id: 'c',
          label: `${capital(base)} conjugate base`,
          ask: `Take one H⁺ away from each acid. Which of the two ions is the ${base} base?`,
          kind: 'choice',
          answer: partner.partner,
          choices: both.map((w) => ({ id: w.partner, text: P(w) })),
          layout: 'row',
          nudge: 'An acid that holds on to its H⁺ leaves an ion that wants it back. Which of the two acids holds on harder?',
          ruleCard: 'ka-compare',
          reveal: [`${F(weak)} is the weaker acid: it holds its H⁺ more tightly. So its ion ${P(weak)} takes H⁺ back more readily and is the stronger base. ${P(strong)} is the weaker one.`],
          wrongNote: 'Start from the strengths of the two acids. The strengths of their ions go the opposite way.',
        },
        [{ id: 'ka_strong_strong_pair', answer: other.partner, witness: base === 'stronger' ? 'You paired the stronger acid with the stronger base. The two strengths in a conjugate pair go opposite ways.' : 'You paired the weaker acid with the weaker base. The two strengths in a conjugate pair go opposite ways.' }],
      ),
    ],
    params: { first, second, c, asks: pH, base },
  }
}

const PAIRS = WEAK_ACIDS.flatMap((a) => WEAK_ACIDS.filter((b) => a.k / b.k >= 5 || b.k / a.k >= 5).map((b) => [a, b] as const))

function draw(rng: Rng, seed: number): PartsDraft {
  const [x, y] = rng.pick(PAIRS)
  const c = rng.pick(MOLARITIES.filter((m) => m <= Math.min(x.most, y.most)))
  return compareDraft(x.formula, y.formula, c, planOf(mixSeed(seed, 1), { lower: 50, higher: 50 }), planOf(mixSeed(seed, 2), { stronger: 60, weaker: 40 }), rng.int(0, 2))
}

export const COMPARE: PartsTemplate = {
  id: 'ka.compare',
  title: 'Which weak acid is stronger?',
  description: 'Compare two weak acids by their Ka: strength, pH, and the strength of their conjugate bases.',
  draw,
}
