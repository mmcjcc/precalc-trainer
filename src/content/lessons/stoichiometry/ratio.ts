/** sto.ratio: read a mole ratio (or balance the equation first), then use it twice, once in each direction. */
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartTrap, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { measuredProblem } from '@/content/chemistry/constants'
import { offElements, reactantsOf, type ChemReaction, type ChemSpecies } from '@/content/chemistry/equations'
import { atomCounts } from '@/content/chemistry/masses'
import { givenNumber } from '@/content/chemistry/measure'
import { formulaDisplay } from '@/engine'
import { asksFor, capital, coin, equationLine, happens, numberPart, pairsOf, pickRuns, RATIO_POOL, show, tripReveal, tripSlips, tripTask, type Runs, type Trip } from './write'

/** Part a when the equation is given balanced: read the ratio off it. */
function ratioPart(have: ChemSpecies, want: ChemSpecies): Part {
  const [A, B] = [show(have), show(want)]
  return makePart(
    {
      id: 'a',
      label: 'Mole ratio',
      ask: `What is the mole ratio of ${B} to ${A}?`,
      hint: 'Fill in two whole numbers. Any multiple of the right ratio counts.',
      kind: 'boxes',
      layout: 'inline',
      multiples: 'right',
      boxes: [
        { id: 'want', label: `moles of ${B}`, after: `mol ${B} to` },
        { id: 'have', label: `moles of ${A}`, after: `mol ${A}` },
      ],
      answer: `${want.coefficient}; ${have.coefficient}`,
      nudge: 'The numbers in front of the formulas count moles. Watch which substance the question names first.',
      ruleCard: 'sto-recipe',
      reveal: [`In the balanced equation ${want.coefficient} mol of ${B} goes with every ${have.coefficient} mol of ${A}, so the ratio is ${want.coefficient} : ${have.coefficient}.`],
      wrongNote: `Find ${B} and ${A} in the equation and read only the numbers in front of them.`,
    },
    [
      { id: 'sto_ratio_flipped', answer: `${have.coefficient}; ${want.coefficient}`, witness: `You turned the ratio over: your first number belongs to ${A} and your second to ${B}.` },
      { id: 'sto_ratio_left_out', answer: '1; 1', witness: `You let ${A} and ${B} trade one for one, without looking at the coefficients.` },
    ],
  )
}

/**
 * Numbers a student stops at too early: small ones that get some elements even and leave others uneven, those with more
 * elements even first. Worked out once for a reaction.
 */
const partial = new Map<string, { numbers: number[]; even: string[]; uneven: string[] }[]>()
function partlyBalanced(r: ChemReaction) {
  const known = partial.get(r.id)
  if (known) return known
  const elements = [...new Set(r.species.flatMap((s) => [...atomCounts(s.formula).keys()]))]
  const upTo = Math.max(...r.species.map((s) => s.coefficient))
  const each = Array.from({ length: upTo }, (_, i) => i + 1)
  const far = ({ numbers, even }: { numbers: number[]; even: string[] }) => numbers.reduce((sum, n) => sum + n, 0) - 4 * even.length
  const found = r.species
    .reduce<number[][]>((list) => list.flatMap((row) => each.map((n) => [...row, n])), [[]])
    .map((numbers) => ({ numbers, uneven: offElements(r, numbers) }))
    .filter(({ uneven }) => uneven.length > 0 && uneven.length < elements.length)
    .map(({ numbers, uneven }) => ({ numbers, uneven, even: elements.filter((el) => !uneven.includes(el)) }))
    .sort((a, b) => far(a) - far(b))
    .slice(0, 4)
  partial.set(r.id, found)
  return found
}

const listed = (words: readonly string[]): string => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]!}`)

/** Part a when only the skeleton is given. */
function balancePart(r: ChemReaction): Part {
  const answer = r.species.map((s) => s.coefficient).join('; ')
  const lastReactant = reactantsOf(r).length - 1
  const slips = partlyBalanced(r).map(
    ({ numbers, even, uneven }): PartTrap => ({
      id: 'rx_element_unbalanced',
      answer: numbers.join('; '),
      witness: `With your numbers ${listed(even)} ${even.length === 1 ? 'comes' : 'come'} out even on the two sides, but ${listed(uneven)} ${uneven.length === 1 ? 'does' : 'do'} not.`,
    }),
  )
  return makePart(
    {
      id: 'a',
      label: 'Balance it',
      ask: 'Balance the equation. Write a 1 where no number would be printed.',
      hint: 'Use the smallest whole numbers that work, one in every box.',
      kind: 'boxes',
      layout: 'inline',
      multiples: 'lowest',
      boxes: r.species.map((s, i) => ({ id: `s${i + 1}`, label: formulaDisplay(s.formula), after: `${show(s)}${i === r.species.length - 1 ? '' : i === lastReactant ? ' →' : ' +'}` })),
      answer,
      nudge: 'Count the atoms of one element at a time, and leave a substance made of a single element for last.',
      ruleCard: 'sto-recipe',
      reveal: [`${equationLine(r)}`],
      wrongNote: 'Pick one element and count its atoms on the left and on the right. Then do the same for the next one.',
    },
    slips,
  )
}

/** Moles given, moles asked. `tag` says which run it is. */
function molesPart(id: string, t: Trip, tag: string, printed: readonly string[]): Part {
  const [A, B] = [show(t.have), show(t.want)]
  const question = asksFor(t)
  return numberPart(
    {
      id,
      label: `Moles of ${B}`,
      ask: `${tag}${tag.endsWith(': ') ? question : capital(question)}`,
      unit: 'mol',
      nudge: 'You already have moles, so one step is enough. Which coefficient goes on top?',
      ruleCard: 'sto-way-up',
      reveal: tripReveal(t),
      wrongNote: `Multiply the moles of ${A} by a fraction made of the two coefficients, with ${A} where it cancels.`,
    },
    tripTask(t),
    tripSlips(t),
    printed,
  )
}

export interface Move {
  /** Formulas, as in 'Fe2O3'. */
  have: ChemSpecies
  want: ChemSpecies
  given: string
}

/** The numbers and substances decided: hand-worked cases call this. */
export function ratioDraft(r: ChemReaction, first: Move, second: Move, runs: Runs, balanced = true): PartsDraft {
  const trip = ({ have, want, given }: Move): Trip => ({ r, given, from: 'mol', have, to: 'mol', want })
  const [b, c] = [trip(first), trip(second)]
  const printed = [first.given, second.given]
  return {
    title: 'Mole ratios',
    prompt: `${balanced ? 'This equation is balanced.' : 'This equation is not balanced yet.'} ${runs.one}${happens(r, first.given, 'mol', first.have)}. ${runs.two}${happens(r, second.given, 'mol', second.have)}.`,
    display: [equationLine(r, balanced ? 'balanced' : 'skeleton')],
    parts: [balanced ? ratioPart(first.have, first.want) : balancePart(r), molesPart('b', b, runs.first, printed), molesPart('c', c, runs.second, printed)],
    params: { variant: balanced ? 'ratio' : 'balance', reaction: r.id, first: `${first.have.formula} > ${first.want.formula}`, second: `${second.have.formula} > ${second.want.formula}` },
  }
}

const samePair = (a: readonly ChemSpecies[], b: readonly ChemSpecies[]): boolean => a.every((s) => b.includes(s))

function draw(rng: Rng, seed: number): PartsDraft | null {
  const balanced = planOf(seed, { ratio: 65, balance: 35 }) === 'ratio'
  const r = rng.pick(RATIO_POOL)
  const uneven = (have: ChemSpecies, want: ChemSpecies) => have.coefficient !== want.coefficient
  // The first run starts from a reactant. The second goes back from a product to a reactant half of the time.
  const forward = pairsOf(r, (have, want) => uneven(have, want) && have.side === 'reactant')
  if (forward.length === 0) return null
  const one = rng.pick(forward)
  const back = coin(seed, 1, 0.5)
  const others = pairsOf(r, (have, want) => uneven(have, want) && !samePair([have, want], one) && (have.side === 'product' && want.side === 'reactant') === back)
  if (others.length === 0) return null
  const two = rng.pick(others)
  const given = () => (rng.chance(0.35) ? givenNumber(rng, 3, 0.1, 0.999) : givenNumber(rng, 3, 1, 9.99))
  const [first, second]: Move[] = [
    { have: one[0], want: one[1], given: given() },
    { have: two[0], want: two[1], given: given() },
  ] as [Move, Move]
  const tasks = [first!, second!].map((m) => tripTask({ r, given: m.given, from: 'mol', have: m.have, to: 'mol', want: m.want }))
  if (tasks.some((task) => measuredProblem(task) !== '')) return null
  return ratioDraft(r, first!, second!, pickRuns(rng), balanced)
}

export const RATIO: PartsTemplate = {
  id: 'sto.ratio',
  title: 'Mole ratios',
  description: 'Read a mole ratio off a balanced equation, or balance it first, and turn moles of one substance into moles of another.',
  draw,
}
