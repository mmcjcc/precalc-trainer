/** kr.mechanism: two steps, the first of them slow. The intermediate, the catalyst if there is one, and the rate law. */
import { formulaDisplay } from '@/engine'
import { formulaLatex } from '@/engine/nomenclature/text'
import { makePart, planOf } from '@/content/parts/build'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'

type Side = readonly string[]
export interface Mechanism {
  /** The slow step, then the fast one: what goes in and what comes out, one entry for each particle. */
  slow: readonly [Side, Side]
  fast: readonly [Side, Side]
}

const REAL: { none: readonly Mechanism[]; catalyst: readonly Mechanism[] } = {
  none: [
    { slow: [['NO2', 'NO2'], ['NO3', 'NO']], fast: [['NO3', 'CO'], ['NO2', 'CO2']] },
    { slow: [['NO2', 'F2'], ['NO2F', 'F']], fast: [['F', 'NO2'], ['NO2F']] },
    { slow: [['H2', 'ICl'], ['HI', 'HCl']], fast: [['HI', 'ICl'], ['I2', 'HCl']] },
    { slow: [['N2O'], ['N2', 'O']], fast: [['N2O', 'O'], ['N2', 'O2']] },
  ],
  catalyst: [
    { slow: [['H2O2', 'I^-'], ['H2O', 'IO^-']], fast: [['IO^-', 'H2O2'], ['H2O', 'O2', 'I^-']] },
    { slow: [['Cl', 'O3'], ['ClO', 'O2']], fast: [['ClO', 'O'], ['Cl', 'O2']] },
    { slow: [['NO', 'O3'], ['NO2', 'O2']], fast: [['NO2', 'O'], ['NO', 'O2']] },
  ],
}

/** The same patterns in letters: p, q go in, r, s come out, m is made and used, c is used and given back. */
const PATTERNS: typeof REAL = {
  none: [
    { slow: [['p', 'p'], ['m', 'r']], fast: [['m', 'q'], ['p', 's']] },
    { slow: [['p', 'q'], ['r', 'm']], fast: [['m', 'p'], ['r']] },
    { slow: [['p', 'q'], ['m', 'r']], fast: [['m', 'q'], ['s', 'r']] },
    { slow: [['p'], ['r', 'm']], fast: [['p', 'm'], ['r', 's']] },
    { slow: [['p', 'q'], ['m']], fast: [['m', 'q'], ['r']] },
  ],
  catalyst: [
    { slow: [['p', 'c'], ['r', 'm']], fast: [['m', 'p'], ['r', 's', 'c']] },
    { slow: [['c', 'p'], ['m', 'r']], fast: [['m', 'q'], ['c', 'r']] },
    { slow: [['c', 'p'], ['m']], fast: [['m', 'q'], ['c', 'r']] },
    { slow: [['c', 'p'], ['m', 'r']], fast: [['m', 'q'], ['c', 's']] },
  ],
}
/** Never C, which reads as carbon. */
const LETTERS = ['A', 'B', 'D', 'E', 'G', 'X']

const count = (side: Side, s: string): number => side.filter((x) => x === s).length
const speciesOf = ({ slow, fast }: Mechanism): string[] => [...new Set([...slow[0], ...slow[1], ...fast[0], ...fast[1]])]
const sideText = (side: Side): string => side.map(formulaDisplay).join(' + ')

export function mechanismDraft(steps: Mechanism, shown: readonly string[] = speciesOf(steps), kind = 'real'): PartsDraft {
  const { slow, fast } = steps
  const all = speciesOf(steps)
  /** How many more go in than come out, both steps together. */
  const used = (s: string) => count(slow[0], s) + count(fast[0], s) - count(slow[1], s) - count(fast[1], s)
  const intermediate = all.find((s) => used(s) === 0 && count(slow[1], s) > 0)!
  const catalyst = all.find((s) => used(s) === 0 && count(slow[0], s) > 0)
  const overall = (list: readonly string[], sign: 1 | -1) =>
    list
      .filter((s) => used(s) * sign > 0)
      .map((s) => `${Math.abs(used(s)) === 1 ? '' : Math.abs(used(s))}${formulaDisplay(s)}`)
      .join(' + ')
  const [mid, cat] = [formulaDisplay(intermediate), catalyst === undefined ? null : formulaDisplay(catalyst)]
  // A final product never belongs in a rate law here, and offering it would only make the list longer.
  const offered = shown.filter((s) => used(s) >= 0)
  const lawOf = (power: (s: string) => number) => offered.map((s) => `${s}=${power(s) > 0 ? `t${power(s)}` : 'o'}`).join(';')
  const law = offered.filter((s) => slow[0].includes(s)).map((s) => `[${formulaLatex(s)}]${count(slow[0], s) > 1 ? `^{${count(slow[0], s)}}` : ''}`).join('')
  const choices = shown.map((s) => ({ id: s, text: formulaDisplay(s) }))
  return {
    title: 'A mechanism in two steps',
    prompt: 'This reaction happens in two steps, and each step happens in one go, just as it is written.',
    display: [`Step 1 (slow): ${sideText(slow[0])} → ${sideText(slow[1])}`, `Step 2 (fast): ${sideText(fast[0])} → ${sideText(fast[1])}`, `Overall: ${overall(all, 1)} → ${overall(all, -1)}`],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Intermediate',
          ask: 'Which of these is the intermediate?',
          kind: 'choice',
          answer: intermediate,
          choices,
          layout: 'grid',
          nudge: 'An intermediate never shows up in the overall equation. Of those that are missing there, which one is made before it is used?',
          ruleCard: 'kr-steps',
          reveal: [`Step 1 makes ${mid} and step 2 uses it up, so ${mid} is not in the overall equation.`],
          wrongNote: 'Look for something that the first step makes and the second step uses up again.',
        },
      ),
      makePart(
        {
          id: 'b',
          label: 'Catalyst',
          ask: 'Which of these is a catalyst, if there is one?',
          kind: 'choice',
          answer: catalyst ?? 'none',
          choices: [...choices, { id: 'none', text: 'None of them' }],
          layout: 'grid',
          nudge: 'A catalyst has to be there at the start, and it has to be there again at the end.',
          ruleCard: 'kr-steps',
          reveal: [cat === null ? 'A catalyst would go into step 1 and come out of step 2 with nothing lost. Here everything that goes into step 1 still stands in the overall equation, so it is used up.' : `${cat} goes into step 1 and comes back out of step 2, so none of it is lost.`],
          wrongNote: 'Check two things: does it go into the first step, and does the overall equation leave it out?',
        },
        [{ id: 'kr_intermediate_catalyst', answer: intermediate, witness: `You picked the intermediate. ${mid} is made first and used up afterward. A catalyst does those two things in the other order.` }],
      ),
      makePart(
        {
          id: 'c',
          label: 'Rate law',
          ask: 'Which concentrations are in the rate law of this reaction, and with which exponents?',
          kind: 'fraction',
          answer: lawOf((s) => count(slow[0], s)),
          species: offered.map((s) => ({ id: s, text: `[${formulaDisplay(s)}]` })),
          symbol: 'rate',
          topOnly: true,
          nudge: 'The whole reaction can go only as fast as its slowest step. What has to meet in that step?',
          ruleCard: 'kr-steps',
          reveal: [`The slow step starts from ${sideText(slow[0])}.`, `$\\text{rate} = k${law}$`],
          wrongNote: 'Only the slow step counts. Look at what goes into it, and how many of each.',
        },
        [{ id: 'kr_law_from_overall', answer: lawOf(used), witness: 'You took the exponents from the overall equation. The rate law comes from the slow step alone.' }],
      ),
    ],
    params: { steps: [slow, fast].map(([i, o]) => `${i.join('+')}>${o.join('+')}`).join(', '), variant: `${kind}, ${catalyst === undefined ? 'no catalyst' : 'catalyst'}` },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

function draw(rng: Rng, seed: number): PartsDraft {
  const [kind, type] = planOf(seed, { 'real none': 19, 'real catalyst': 16, 'letters none': 36, 'letters catalyst': 29 }).split(' ') as ['real' | 'letters', 'none' | 'catalyst']
  const picked = rng.pick((kind === 'real' ? REAL : PATTERNS)[type])
  const letters = rng.shuffle(LETTERS)
  const roles = speciesOf(picked)
  const name = (s: string) => (kind === 'real' ? s : letters[roles.indexOf(s)]!)
  const side = (list: Side): Side => rng.shuffle(list.map(name))
  const steps: Mechanism = { slow: [side(picked.slow[0]), side(picked.slow[1])], fast: [side(picked.fast[0]), side(picked.fast[1])] }
  return mechanismDraft(steps, rng.shuffle(speciesOf(steps)), kind)
}

export const MECHANISM: PartsTemplate = {
  id: 'kr.mechanism',
  title: 'Two-step mechanisms',
  description: 'Find the intermediate and the catalyst in a two-step mechanism, and write the rate law from its slow step.',
  draw,
}
