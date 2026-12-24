/** ph.scale: two whole pH values, and what each step of the scale stands for. */
import { makePart, planOf } from '@/content/parts/build'
import { thousands } from '@/content/parts/format'
import type { PartChoice, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'

const CHOICES: PartChoice[] = [
  { id: 'P', text: 'Solution P' },
  { id: 'Q', text: 'Solution Q' },
]
/** What the last part asks. One of them picks the acidic one again, so that the answer is not always "the other one". */
export type Last = 'hydroxide' | 'pOH'

const STORIES: readonly ((p: number, q: number) => string)[] = [
  (p, q) => `Solution P has a pH of ${p}, and solution Q has a pH of ${q}.`,
  (p, q) => `You dip a pH probe into two solutions. It reads ${p} in solution P and ${q} in solution Q.`,
  (p, q) => `Two beakers stand side by side. Solution P in the first one is at pH ${p}, and solution Q in the second one is at pH ${q}.`,
  (p, q) => `You test two solutions with pH paper. The color says pH ${p} for solution P and pH ${q} for solution Q.`,
]

export function stepsDraft(p: number, q: number, last: Last = 'hydroxide', story = 0): PartsDraft {
  const [low, high] = [Math.min(p, q), Math.max(p, q)]
  const d = high - low
  const [acidic, other] = p < q ? ['P', 'Q'] : ['Q', 'P']
  const factor = 10 ** d
  const right = last === 'hydroxide' ? other : acidic
  const wrong = last === 'hydroxide' ? acidic : other
  return {
    title: 'What one step of pH means',
    prompt: STORIES[story % STORIES.length]!(p, q),
    parts: [
      makePart(
        {
          id: 'a',
          label: 'More acidic',
          ask: 'Which solution is more acidic?',
          kind: 'choice',
          answer: acidic,
          choices: CHOICES,
          layout: 'row',
          nudge: 'The pH is minus a log. When [H⁺] goes up, which way does the pH go?',
          ruleCard: 'ph-scale',
          reveal: [`${low} is less than ${high}, and the lower pH belongs to the higher [H⁺]. So the more acidic one is ${acidic}.`],
          wrongNote: 'Think of a very acidic drink, like lemon juice. Is its pH a small number or a large one?',
        },
        [{ id: 'ph_scale_backwards', answer: other, witness: `You took the higher pH for the more acidic one. The scale runs the other way.` }],
      ),
      makePart(
        {
          id: 'b',
          label: 'How many times as large',
          ask: 'Compare [H⁺] in the more acidic solution with [H⁺] in the other one. How many times as large is it?',
          kind: 'exact',
          answer: String(factor),
          unit: 'times',
          hint: 'Type a whole number, written out in full.',
          nudge: 'How many whole steps apart are the two pH values, and what does [H⁺] do at every single step?',
          ruleCard: 'ph-scale',
          reveal: [`From pH ${low} to pH ${high} there ${d === 1 ? 'is 1 step' : `are ${d} steps`}, and each step changes [H⁺] by a factor of ten.`, `$${d === 1 ? '' : `${Array.from({ length: d }, () => '10').join(' \\times ')} = `}10^{${d}} = ${thousands(factor).replace(/,/g, '{,}')}$`],
          wrongNote: 'Count the steps from one pH to the other. Then start with 1 and multiply by ten once for each step.',
        },
        [
          { id: 'ph_linear_scale', answer: String(d), given: true, witness: `That is how far apart the two pH values are. The pH counts powers of ten, so every step multiplies.` },
          d > 1 && { id: 'ph_factor_ten_each', answer: String(10 * d), given: true, witness: 'You added ten for each step. From one step to the next, [H⁺] is multiplied again, not increased by the same amount.' },
          { id: 'ph_linear_scale', answer: `${high}/${low}`, given: true, witness: 'You divided one pH by the other. The pH values are powers of ten, so they have to be turned back into concentrations first.' },
          { id: 'ph_scale_backwards', answer: `1/${factor}`, witness: 'You compared the two the other way around, as if the more acidic solution had less H⁺.' },
        ],
      ),
      makePart(
        {
          id: 'c',
          label: last === 'hydroxide' ? 'More OH⁻' : 'Higher pOH',
          ask: last === 'hydroxide' ? 'Which solution has more OH⁻ in each liter?' : 'Both solutions are at 25 °C. Which one has the higher pOH?',
          kind: 'choice',
          answer: right,
          choices: CHOICES,
          layout: 'row',
          nudge: last === 'hydroxide' ? 'Multiplied together, [H⁺] and [OH⁻] always give the same number. If one is large, what must the other be?' : 'The pH and the pOH always add up to the same number. If one is small, what must the other be?',
          ruleCard: 'ph-water',
          reveal:
            last === 'hydroxide'
              ? [`[H⁺] × [OH⁻] is the same in both, so the one with less H⁺ has more OH⁻. That is solution ${right}, with a pH of ${high}.`]
              : [`The pOH is 14 − ${p} = ${14 - p} in solution P and 14 − ${q} = ${14 - q} in solution Q. So solution ${right} has the higher pOH.`],
          wrongNote: last === 'hydroxide' ? 'Go back to which solution has more H⁺, and remember that the two ions balance each other.' : 'Work out both pOH values from the two pH values, and compare them.',
        },
        [
          {
            id: 'ph_h_oh_swapped',
            answer: wrong,
            witness: last === 'hydroxide' ? 'You chose the one with more H⁺. The question asks about the other ion.' : 'You chose the one with the higher pH. The pOH runs against the pH.',
          },
        ],
      ),
    ],
    params: { p, q, d, last, variant: `${last}, ${d === 1 ? 'one step' : 'more steps'}` },
  }
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  // One step is the quickest question, so it comes up less.
  const d = Number(planOf(seed, { '1': 14, '2': 23, '3': 23, '4': 21, '5': 19 }))
  const low = rng.int(1, 13 - d)
  const turned = rng.chance(0.5)
  return stepsDraft(turned ? low + d : low, turned ? low : low + d, rng.chance(0.5) ? 'hydroxide' : 'pOH', rng.int(0, STORIES.length - 1))
}

export const STEPS: PartsTemplate = {
  id: 'ph.scale',
  title: 'What one step of pH means',
  description: 'Compare two pH values: which solution is more acidic, and by what factor.',
  draw,
}
