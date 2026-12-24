/** eq.quotient: Q for a mixture that is not at equilibrium, and the way the reaction runs from there. */
import { equationText, type ChemReaction } from '@/content/chemistry/equations'
import { makePart } from '@/content/parts/build'
import { tex } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { amount, mixtureTable } from './constant'
import { choose, facing, GASES } from './rows'
import { about, distinct, lawCalc, lawLines, lawOf, lawSlips, mixtureOf, three } from './write'

const TELLINGS = [
  (k: string) => `At a certain temperature this reaction has $K = ${k}$. The table shows a mixture of the gases at that temperature at one moment.`,
  (k: string) => `Someone mixes these gases in a closed container. At the temperature of the mixture, $K = ${k}$. The table shows how the mixture begins.`,
  (k: string) => `The table shows what is in a closed container right now. At this temperature, $K = ${k}$.`,
] as const

export function quotientDraft(r: ChemReaction, k: number, amounts: readonly number[], telling = 0): PartsDraft {
  const mix = mixtureOf(r, amounts)
  const q = lawOf(mix)
  const right = q < k
  const [qText, kText] = [tex(three(q)), tex(three(k))]
  return {
    title: 'Which way will it go?',
    prompt: TELLINGS[telling % TELLINGS.length]!(kText),
    display: [equationText(r, { arrow: '⇌' })],
    figures: [mixtureTable(mix, 'Now')],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Q',
          ask: 'Find the reaction quotient $Q$ of this mixture, to three significant figures.',
          kind: 'decimal',
          figs: 3,
          ...about(q),
          hint: 'Type a number like 43.7. Q is written without a unit.',
          nudge: 'Q has the same form as K. Only the numbers are different: they are the ones in the container now.',
          ruleCard: 'eq-quotient',
          reveal: lawLines(mix, 'Q'),
          wrongNote: 'Check three things: which side of the equation is on top, which numbers are exponents, and whether the whole bottom of the fraction was divided.',
        },
        lawSlips(mix, 'Q'),
      ),
      makePart(
        {
          id: 'b',
          label: 'The way it runs',
          ask: 'Which way does the reaction run until it reaches equilibrium?',
          kind: 'choice',
          answer: right ? 'right' : 'left',
          choices: [
            { id: 'right', text: 'To the right, making more of the products' },
            { id: 'left', text: 'To the left, making more of the reactants' },
          ],
          layout: 'stack',
          nudge: 'Q has to become equal to K. Does the top of the fraction have to grow for that, or the bottom?',
          ruleCard: 'eq-quotient',
          reveal: [`$Q = ${qText}$ is ${right ? 'less' : 'greater'} than $K = ${kText}$, so Q has to ${right ? 'grow' : 'shrink'}. For that, more ${right ? 'products' : 'reactants'} must form, and the reaction runs to the ${right ? 'right' : 'left'}.`],
          wrongNote: 'Compare Q with K, and ask which half of the fraction has to grow.',
        },
        [{ id: 'eq_direction_backwards', answer: right ? 'left' : 'right', witness: 'That way takes Q further from K. Compare the two numbers again, and think of which substances stand on top.' }],
      ),
    ],
    calc: lawCalc(mix, 'Q'),
    params: { reaction: r.id, amounts: amounts.join(', '), k, variant: right ? 'Q below K' : 'Q above K' },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

/** How many times one of the two is the other. */
const APART = [1.25, 1.4, 1.5, 1.6, 2, 2.5, 3, 4, 5, 8, 10, 20]

function draw(rng: Rng, seed: number): PartsDraft | null {
  const below = choose(seed, 1, { below: 50, above: 50 }) === 'below'
  for (let i = 0; i < 200; i++) {
    const row = rng.pick(GASES)
    const favors = rng.pick(['products', 'reactants'] as const)
    const r = facing(row, favors)
    const amounts = r.species.map(() => amount(rng))
    const q = lawOf(mixtureOf(r, amounts))
    const apart = rng.pick(APART)
    // K as a book prints it: two figures and a zero.
    const k = Number((below ? q * apart : q / apart).toPrecision(2))
    if (favors === 'products' ? k < 2 || k > 5000 : k < 1e-4 || k > 0.5) continue
    if (q < 1e-4 || q > 9000 || (below ? k / q < 1.25 : q / k < 1.25)) continue
    if (!distinct(q, lawSlips(mixtureOf(r, amounts), 'Q'))) continue
    return quotientDraft(r, k, amounts, rng.int(0, TELLINGS.length - 1))
  }
  return null
}

export const QUOTIENT: PartsTemplate = {
  id: 'eq.quotient',
  title: 'Which way will it go?',
  description: 'Work out the reaction quotient Q for a mixture and compare it with K to see which way the reaction runs.',
  draw,
}
