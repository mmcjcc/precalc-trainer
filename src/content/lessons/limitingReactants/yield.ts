/** lr.yield: the most product a reactant can give, and how the amount that was really collected compares with it. */
import { planOf } from '@/content/parts/build'
import { agreeing } from '@/content/parts/grade'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { CONSTANTS } from '@/content/chemistry/constants'
import { productsOf, reactantsOf, type ChemReaction, type ChemSpecies } from '@/content/chemistry/equations'
import { molarMassOf } from '@/content/chemistry/masses'
import { answerText, chainTask, counted, givenNumber, honestRoutes } from '@/content/chemistry/measure'
import type { SigFigTask } from '@/shared/types'
import { amount, cleanAnswer, coin, equationLine, figsFor, massesLine, massNear, MASS_POOL, names, numberPart, pairsOf, sameAgain, show, tripAgrees, tripReveal, tripSlips, tripSteps, tripTask, type Slip, type Trip } from '../stoichiometry/write'

/** What the balance says at the end, or the percent that is told instead. */
export type Told = { collected: string } | { percent: string }

const HUNDRED = CONSTANTS.percent

/** Collected ÷ theoretical × 100, in one chain from the printed numbers. */
function percentTask({ given, have, want }: Trip, collected: string): SigFigTask {
  return chainTask(collected, ['/', given], ['*', molarMassOf(have.formula)], ['*', counted(have.coefficient)], ['/', counted(want.coefficient)], ['/', molarMassOf(want.formula)], ['*', HUNDRED])
}

const collectedTask = (t: Trip, percent: string): SigFigTask => chainTask(t.given, ...tripSteps(t), ['*', percent], ['/', HUNDRED])

const nextTask = (t: Trip, told: Told): SigFigTask => ('collected' in told ? percentTask(t, told.collected) : collectedTask(t, told.percent))
/** The same from a theoretical yield she has written down. */
const nextFrom = (theory: string, told: Told): SigFigTask => ('collected' in told ? chainTask(told.collected, ['/', theory], ['*', HUNDRED]) : chainTask(theory, ['*', told.percent], ['/', HUNDRED]))

function theoryPart(t: Trip, printed: readonly string[]): Part {
  const [A, P] = [show(t.have), show(t.want)]
  return numberPart(
    {
      id: 'a',
      label: 'Theoretical yield',
      ask: `What is the theoretical yield of ${P}, in grams?`,
      unit: 'g',
      nudge: 'The theoretical yield is the most that could form if all of the measured reactant turned into product. Which three steps lead there?',
      ruleCard: 'lr-road',
      reveal: tripReveal(t),
      wrongNote: `Leave the last sentence of the problem aside for now. Go from the grams of ${A} to moles, across the arrow, and to the grams of ${P}.`,
    },
    tripTask(t),
    tripSlips(t),
    printed,
  )
}

function percentPart(t: Trip, collected: string, printed: readonly string[]): Part {
  const [A, P] = [show(t.have), show(t.want)]
  const theory = answerText(tripTask(t))
  return numberPart(
    {
      id: 'b',
      label: 'Percent yield',
      ask: `What is the percent yield of ${P}?`,
      unit: '%',
      nudge: 'A percent yield compares what was collected with what could have formed. Which of the two is the whole?',
      ruleCard: 'lr-yield',
      reveal: [`${collected} g ÷ ${theory} g × 100 = ${answerText(percentTask(t, collected))}%`],
      wrongNote: `Both masses in the comparison are masses of ${P}: the one on the balance and the one you worked out.`,
    },
    percentTask(t, collected),
    [
      { id: 'lr_yield_inverted', task: chainTask(t.given, ...tripSteps(t), ['/', collected], ['*', HUNDRED]), witness: `You divided the theoretical yield by the mass that was collected.`, way: 'dividing the theoretical yield by the mass that was collected' },
      { id: 'lr_yield_of_reactant', task: chainTask(collected, ['/', t.given], ['*', HUNDRED]), witness: `You compared the ${P} that was collected with the ${A} at the start.`, way: `comparing the ${P} that was collected with the ${A} at the start` },
    ],
    printed,
  )
}

function collectedPart(t: Trip, percent: string, printed: readonly string[]): Part {
  const [A, P] = [show(t.have), show(t.want)]
  const theory = answerText(tripTask(t))
  const slips: Slip[] = [
    ...sameAgain(tripTask(t)).map((again): Slip => ({ id: 'lr_theory_not_actual', ...again, witness: `That is the theoretical yield of ${P} once more. The percent has not come in yet.`, way: 'giving the theoretical yield once more' })),
    { id: 'lr_yield_inverted', task: chainTask(t.given, ...tripSteps(t), ['/', percent], ['*', HUNDRED]), witness: 'You divided the theoretical yield by the percent. That makes the mass grow.', way: 'dividing the theoretical yield by the percent' },
    { id: 'at_percent_not_decimal', task: chainTask(t.given, ...tripSteps(t), ['*', percent]), witness: 'You multiplied by the percent as a whole number, without dividing by 100.', way: 'multiplying by the percent as a whole number' },
    { id: 'lr_yield_of_reactant', task: chainTask(t.given, ['*', percent], ['/', HUNDRED]), witness: `You took the percent of the ${A} at the start, not of the ${P} that could form.`, way: `taking the percent of the ${A} at the start` },
  ]
  return numberPart(
    {
      id: 'b',
      label: 'Mass collected',
      ask: `How many grams of ${P} are collected?`,
      unit: 'g',
      nudge: 'The percent yield is a percent of something. Of which mass?',
      ruleCard: 'lr-yield',
      reveal: [`${theory} g × ${percent} ÷ 100 = ${answerText(collectedTask(t, percent))} g of ${P}.`],
      wrongNote: `Take that percent of the theoretical yield of ${P}.`,
    },
    collectedTask(t, percent),
    slips,
    printed,
  )
}

const STARTS: readonly ((what: string, other: string | null) => string)[] = [
  (what, other) => (other ? `${what} reacts with plenty of ${other}.` : `${what} is broken down.`),
  (what, other) => (other ? `A lab group starts with ${what} and plenty of ${other}.` : `A lab group starts with ${what} and breaks it down.`),
  (what, other) => (other ? `You run this reaction with ${what} and plenty of ${other}.` : `You run this reaction with ${what}.`),
]
const ENDS: readonly ((what: string) => string)[] = [(what) => `In the end, ${what} is collected.`, (what) => `The balance shows ${what} at the end.`]

export function yieldDraft(t: Trip, told: Told, words: readonly [number, number] = [0, 0]): PartsDraft {
  const other = reactantsOf(t.r).find((s) => s !== t.have)
  const printed = [t.given, 'collected' in told ? told.collected : told.percent]
  const end = 'collected' in told ? ENDS[words[1]]!(amount(told.collected, 'g', t.want)) : `The percent yield of ${show(t.want)} is ${told.percent}%.`
  return {
    title: 'Percent yield',
    prompt: `${STARTS[words[0]]!(amount(t.given, 'g', t.have), other ? show(other) : null)} ${end}`,
    display: [equationLine(t.r)],
    givens: [massesLine(t.have, t.want)],
    parts: [theoryPart(t, printed), 'collected' in told ? percentPart(t, told.collected, printed) : collectedPart(t, told.percent, printed)],
    cards: ['lr-keys'],
    params: { variant: 'collected' in told ? 'percent' : 'collected', reaction: t.r.id, have: t.have.formula, want: t.want.formula },
  }
}

/** A product somebody could take out and weigh: nothing dissolved, and no water made in water. */
const weighable = (r: ChemReaction, s: ChemSpecies): boolean => s.side === 'product' && s.state !== 'aq' && !(r.type === 'double' && s.formula === 'H2O')
/**
 * The reactant that is weighed, with plenty of the other. A fuel burns as the equation says only when there is plenty
 * of oxygen, so there it is never the oxygen that is measured.
 */
const measurable = (r: ChemReaction, s: ChemSpecies): boolean => s.side === 'reactant' && !(r.type === 'combustion' && s.formula === 'O2')
export const YIELD_POOL: readonly ChemReaction[] = MASS_POOL.filter((r) => productsOf(r).some((s) => weighable(r, s)))

function draw(rng: Rng, seed: number): PartsDraft | null {
  const findPercent = planOf(seed, { percent: 70, collected: 30 }) === 'percent'
  const even = coin(seed, 1, 0.2)
  const pairs = (r: ChemReaction) => pairsOf(r, (have, want) => measurable(r, have) && weighable(r, want) && (have.coefficient === want.coefficient) === even)
  const r = rng.pick(YIELD_POOL.filter((x) => pairs(x).length > 0))
  const [have, want] = rng.pick(pairs(r))
  const figs = figsFor(rng.pick([3, 3, 4]), have, want)
  const t: Trip = { r, given: massNear(rng, have, figs, 0.05, 3), from: 'g', have, to: 'g', want }
  if (!tripAgrees(t)) return null
  const theory = Number(answerText(tripTask(t)))
  if (theory * 0.55 < 0.05 || theory > 500) return null
  const told: Told = findPercent ? { collected: givenNumber(rng, figs, theory * 0.551, theory * 0.959) } : { percent: givenNumber(rng, 3, 55, 96) }
  const next = nextTask(t, told)
  if (!cleanAnswer(next)) return null
  const carried = [0, 1].map((guard) => nextFrom(answerText(tripTask(t), guard), told))
  if (!agreeing(next, [...carried, ...honestRoutes(next, { masses: [have.formula, want.formula] })])) return null
  const draft = yieldDraft(t, told, [rng.int(0, STARTS.length - 1), rng.int(0, ENDS.length - 1)])
  // The theoretical yield typed once more must have a name: with a 5 as its next digit it has none.
  return findPercent || names(draft.parts[1]!, 'lr_theory_not_actual') ? draft : null
}

export const YIELD: PartsTemplate = {
  id: 'lr.yield',
  title: 'Percent yield',
  description: 'Work out the theoretical yield, then compare it with what was collected, or find what was collected from the percent.',
  draw,
}
