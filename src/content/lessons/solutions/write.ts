/**
 * What the chapter 15 and 16 problem types share: the solutes that are weighed, molar masses as she adds them up, and
 * choices that belong to the seed. It registers nothing, so the other lesson may import it.
 */
import { formulaDisplay, nameOfFormula } from '@/engine'
import { atomCounts, atomicMassList, atomicMassOf } from '@/content/chemistry/masses'
import { answerText, chainTask, givenNumber, honestRoutes, type Step } from '@/content/chemistry/measure'
import { cleanAnswer, molar, type Slip } from '@/content/lessons/stoichiometry/write'
import { planOf } from '@/content/parts/build'
import { agreeing } from '@/content/parts/grade'
import { mixSeed, type Rng } from '@/content/rng'
import type { SigFigTask } from '@/shared/types'

/** A further choice of a seed beside its variant, by weight; the same on every try, like `planOf`. */
export function choose<K extends string>(seed: number, question: number, weights: Readonly<Record<K, number>>): K {
  return planOf(mixSeed(seed, 0x7c10 + question), weights)
}

// ---------------------------------------------------------------------------
// Solutes
// ---------------------------------------------------------------------------

export interface Solute {
  formula: string
  name: string
  /** The strongest solution drawn, in mol/L or mol/kg: well below what water can hold at room temperature. */
  top: number
}
const salt = (formula: string, top: number): Solute => ({ formula, name: nameOfFormula(formula), top })
export const SOLUTES: readonly Solute[] = [
  salt('NaCl', 4.5),
  salt('KCl', 3),
  salt('KBr', 3.5),
  salt('KI', 4.5),
  salt('KNO3', 2.2),
  salt('NaNO3', 5),
  salt('NH4Cl', 4),
  salt('NaOH', 6),
  salt('KOH', 6),
  salt('CaCl2', 4),
  salt('MgCl2', 4),
  salt('Na2CO3', 1.2),
  salt('K2CO3', 4),
  salt('Na2SO4', 0.9),
  salt('(NH4)2SO4', 3),
  salt('CuSO4', 0.95),
  salt('MgSO4', 1.8),
  salt('AgNO3', 3),
  { formula: 'C6H12O6', name: 'glucose', top: 2.5 },
  { formula: 'C12H22O11', name: 'sucrose', top: 1.6 },
]
export const ETHYLENE_GLYCOL: Solute = { formula: 'C2H6O2', name: 'ethylene glycol', top: 6 }
export const soluteOf = (formula: string): Solute => [...SOLUTES, ETHYLENE_GLYCOL].find((s) => s.formula === formula)!

export const show = (s: Solute): string => formulaDisplay(s.formula)
/** "potassium nitrate, KNO₃" */
export const called = (s: Solute): string => `${s.name}, ${show(s)}`

// ---------------------------------------------------------------------------
// Molar masses
// ---------------------------------------------------------------------------

export const massesLine = (s: Solute): string => `Atomic masses in g/mol: ${atomicMassList(s.formula)}`

/** "2 × 22.99 + 12.01 + 3 × 16.00 = 105.99 g/mol" */
export function massSum(formula: string): string {
  return `${[...atomCounts(formula)].map(([el, n]) => `${n === 1 ? '' : `${n} × `}${atomicMassOf(el)}`).join(' + ')} = ${molar(formula)} g/mol`
}
export const massLine = (s: Solute): string => `Molar mass of ${show(s)}: ${massSum(s.formula)}.`

/** The molar mass with every small number of the formula left out. */
export function oneOfEach(formula: string): string {
  return [...atomCounts(formula).keys()].reduce((sum, el) => sum + Number(atomicMassOf(el)), 0).toFixed(2)
}

/** The molar mass added up without the small numbers; nothing for a formula that has none. */
export function subscriptSlip(s: Solute, task: (mass: string) => SigFigTask): Slip[] {
  if ([...atomCounts(s.formula).values()].every((n) => n === 1)) return []
  return [{ id: 'mo_subscripts_ignored', task: task(oneOfEach(s.formula)), witness: `You counted one atom of each element for the molar mass. The small numbers in ${show(s)} never came in.` }]
}

/** The two usual slips with a molar mass on the way from grams to moles; `rest` goes on from there. */
export function massSlips(grams: string, s: Solute, ...rest: Step<'*' | '/'>[]): Slip[] {
  return [
    { id: 'mo_molar_mass_inverted', task: chainTask(grams, ['*', molar(s.formula)], ...rest), witness: 'You multiplied the grams by the molar mass.' },
    ...subscriptSlip(s, (mass) => chainTask(grams, ['/', mass], ...rest)),
  ]
}

/** The answer is easy to write down, and the periodic table's unrounded masses and any `others` lead to the same one. */
export function massAgrees(task: SigFigTask, formula: string, others: readonly SigFigTask[] = []): boolean {
  return cleanAnswer(task) && agreeing(task, [...honestRoutes(task, { masses: [formula] }), ...others])
}

/** An answer carried on: rounded as she would write it, and with one digit more. */
export const carried = (task: SigFigTask): string[] => [answerText(task), answerText(task, 1)]

// ---------------------------------------------------------------------------
// Numbers
// ---------------------------------------------------------------------------

/** From lo to hi, small sizes as often as large ones. */
export const across = (rng: Rng, lo: number, hi: number): number => lo * (hi / lo) ** rng.next()

/** Three figures, near this size. */
export const near = (rng: Rng, x: number, within = 0.05): string => givenNumber(rng, 3, x * (1 - within), x * (1 + within))
