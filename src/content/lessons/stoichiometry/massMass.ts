/** sto.massMass: grams of one substance to grams of another, step by step or in one go. */
import { planOf } from '@/content/parts/build'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { ChemReaction, ChemSpecies } from '@/content/chemistry/equations'
import { atomCounts, atomicMassOf, molarMassOf } from '@/content/chemistry/masses'
import { answerText, chainTask } from '@/content/chemistry/measure'
import type { MeasuredSlip } from '@/content/parts/grade'
import {
  asksFor,
  capital,
  coin,
  equationLine,
  figsFor,
  happens,
  massesLine,
  massNear,
  MASS_POOL,
  molarMassLine,
  numberPart,
  pairsOf,
  pickRuns,
  ratioWords,
  show,
  singleMass,
  singleWitness,
  startAgrees,
  startMoles,
  tripAgrees,
  tripReveal,
  tripSlips,
  tripTask,
  type Runs,
  type Trip,
} from './write'

/** Grams to moles of the same substance. */
function molesFirst(t: Trip): Part {
  const A = show(t.have)
  const M = molarMassOf(t.have.formula)
  const single = singleMass(t.have)
  const symbols = [...atomCounts(t.have.formula).keys()]
  const slips: MeasuredSlip[] = [{ id: 'mo_molar_mass_inverted', task: chainTask(t.given, ['*', M]), witness: `You multiplied the grams of ${A} by its molar mass.` }]
  if (single) slips.push({ id: 'mo_diatomic_single', task: chainTask(t.given, ['/', single]), witness: singleWitness(t.have) })
  if (symbols.length > 1) for (const symbol of symbols) slips.push({ id: 'mo_atomic_mass_for_molar', task: chainTask(t.given, ['/', atomicMassOf(symbol)]), witness: `You divided by the atomic mass of ${symbol} alone, not by the mass of the whole formula ${A}.` })
  return numberPart(
    {
      id: 'a',
      label: `Moles of ${A}`,
      ask: `How many moles of ${A} is that?`,
      unit: 'mol',
      nudge: 'Grams cannot cross the arrow. What does one mole of this substance weigh?',
      ruleCard: 'sto-road',
      reveal: [molarMassLine(t.have), `${t.given} g ÷ ${M} g/mol = ${answerText(startMoles(t))} mol of ${A}.`],
      wrongNote: `Add up the molar mass of ${A} from the atomic masses, then turn the grams into moles with it.`,
    },
    startMoles(t),
    slips,
    [t.given],
  )
}

/** Across the arrow, moles to moles. */
function molesAcross(t: Trip): Part {
  const [A, B] = [show(t.have), show(t.want)]
  const toMoles: Trip = { ...t, to: 'mol' }
  const wanted = new Set(['sto_ratio_flipped', 'sto_ratio_left_out', 'sto_grams_in_ratio'])
  return numberPart(
    {
      id: 'b',
      label: `Moles of ${B}`,
      ask: `How many moles of ${B} go with it?`,
      unit: 'mol',
      nudge: 'The coefficients count moles. Which substance do you want, and which one do you have?',
      ruleCard: 'sto-way-up',
      reveal: [`${answerText(startMoles(t))} mol of ${A} × ${ratioWords(t.have, t.want)} = ${answerText(tripTask(toMoles))} mol of ${B}.`],
      wrongNote: `Start from the moles of ${A} and multiply by the two coefficients as a fraction.`,
    },
    tripTask(toMoles),
    tripSlips(toMoles).filter((s) => wanted.has(s.id)),
    [t.given],
  )
}

function gramsPart(id: string, t: Trip, tag: string, last: boolean, printed: readonly string[]): Part {
  const [A, B] = [show(t.have), show(t.want)]
  const question = asksFor(t)
  return numberPart(
    {
      id,
      label: `Grams of ${B}`,
      ask: `${tag}${tag.endsWith(': ') ? question : capital(question)}`,
      unit: 'g',
      nudge: last ? 'You have moles of the right substance now. What does one mole of it weigh?' : 'Three steps: grams to moles, moles to moles, moles to grams.',
      ruleCard: 'sto-road',
      reveal: tripReveal(t),
      wrongNote: last ? `Turn the moles of ${B} into grams with the molar mass of ${B}.` : `Write the three steps down with their units. Each unit but the grams of ${B} should cancel, from the grams of ${A} on.`,
    },
    tripTask(t),
    tripSlips(t),
    printed,
  )
}

/** One amount, three small steps. */
export function guidedDraft(t: Trip): PartsDraft {
  return {
    title: 'Grams to grams',
    prompt: `${capital(happens(t.r, t.given, 'g', t.have))}. You want to know the mass of ${show(t.want)} ${t.want.side === 'product' ? 'that formed' : 'it took'}. Go there one step at a time.`,
    display: [equationLine(t.r)],
    givens: [massesLine(t.have, t.want)],
    parts: [molesFirst(t), molesAcross(t), gramsPart('c', t, '', true, [t.given])],
    cards: ['sto-keys'],
    params: { variant: 'guided', reaction: t.r.id, have: t.have.formula, want: t.want.formula },
  }
}

/** Two amounts, each from grams to grams in one go. */
export function straightDraft(one: Trip, two: Trip, runs: Runs): PartsDraft {
  const printed = [one.given, two.given]
  return {
    title: 'Grams to grams',
    prompt: `The same reaction was run twice. ${runs.one}${happens(one.r, one.given, 'g', one.have)}. ${runs.two}${happens(two.r, two.given, 'g', two.have)}.`,
    display: [equationLine(one.r)],
    givens: [massesLine(one.have, one.want, two.have, two.want)],
    parts: [gramsPart('a', one, runs.first, false, printed), gramsPart('b', two, runs.second, false, printed)],
    cards: ['sto-keys'],
    params: { variant: 'straight', reaction: one.r.id, first: `${one.have.formula} > ${one.want.formula}`, second: `${two.have.formula} > ${two.want.formula}` },
  }
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const guided = planOf(seed, { guided: 50, straight: 50 }) === 'guided'
  // Now and then the two coefficients are equal: noticing that nothing changes is part of reading a ratio. Step by step it
  // would print the answer of the second step in the first one.
  const even = !guided && coin(seed, 1, 0.3)
  const acrossArrow = coin(seed, 2, 0.6)
  const fits = (have: ChemSpecies, want: ChemSpecies) => (have.coefficient === want.coefficient) === even
  const forward = (have: ChemSpecies, want: ChemSpecies) => fits(have, want) && have.side === 'reactant' && (want.side === 'product') === acrossArrow
  const r: ChemReaction = rng.pick(MASS_POOL.filter((x) => pairsOf(x, forward).length > 0))
  const figs = rng.pick([3, 4])
  const trip = ([have, want]: [ChemSpecies, ChemSpecies]): Trip => ({ r, given: massNear(rng, have, figsFor(figs, have, want)), from: 'g', have, to: 'g', want })
  const pair = rng.pick(pairsOf(r, forward))
  // Step by step, one Br atom for Br₂ would give the moles of KBr, which is the next answer.
  if (guided && singleMass(pair[0]) !== null && pair[1].coefficient === 2 * pair[0].coefficient) return null
  const one = trip(pair)
  if (!tripAgrees(one)) return null
  if (guided) return startAgrees(one) && tripAgrees({ ...one, to: 'mol' }) ? guidedDraft(one) : null
  // The second run starts from a product, and not with the same two substances if the reaction has others.
  const back = pairsOf(r, (have, want) => have.side === 'product' && want.side === 'reactant')
  const fresh = back.filter((p) => !p.every((s) => pair.includes(s)))
  const uneven = fresh.filter(([have, want]) => have.coefficient !== want.coefficient)
  const two = trip(rng.pick(uneven.length > 0 ? uneven : fresh.length > 0 ? fresh : back))
  return tripAgrees(two) ? straightDraft(one, two, pickRuns(rng)) : null
}

export const MASS_MASS: PartsTemplate = {
  id: 'sto.massMass',
  title: 'Grams to grams',
  description: 'Go from the grams of one substance to the grams of another by way of moles, one step at a time or all in one go.',
  draw,
}
