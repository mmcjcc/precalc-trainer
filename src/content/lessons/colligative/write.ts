/** What the three problem types share: the solutes, how many particles each gives, and the constants. It registers nothing. */
import { formulaDisplay, ionDisplay, nameOfFormula, readCompoundFormula } from '@/engine'
import { CONSTANTS, type ChemConstant } from '@/content/chemistry/constants'
import { atomCounts } from '@/content/chemistry/masses'
import type { PartTrap } from '@/content/parts/types'
import { roundRatToSigFigs } from '@/engine/sigfigs/decimal'
import { analyseSigFigTask } from '@/engine/sigfigs/evaluate'
import type { SigFigTask } from '@/shared/types'

export interface Solute {
  formula: string
  /** What a sentence calls it when its formula is not the point: "glucose", "K₂SO₄". */
  short: string
  name: string
  molecule: boolean
  /** Particles from one unit: ions of a salt, one for a molecule. */
  i: number
  atoms: number
  /** "K⁺ + K⁺ + SO₄²⁻", empty for a molecule. */
  ions: string
  /** Has an ion that holds several atoms. */
  polyatomic: boolean
  /** The highest molalities drawn: what cold water and what hot water can hold, or less. */
  cold: number
  hot: number
}

const atomsIn = (formula: string): number => [...atomCounts(formula).values()].reduce((a, b) => a + b, 0)

function salt(formula: string, cold: number, hot: number): Solute {
  const read = readCompoundFormula(formula)
  if (!read.ok || read.compound.kind !== 'ionic') throw new Error(`colligative: ${formula} is not a salt`)
  const { cation, cationCount, anion, anionCount } = read.compound
  const each = [...Array<string>(cationCount).fill(ionDisplay(cation)), ...Array<string>(anionCount).fill(ionDisplay(anion))]
  return { formula, short: formulaDisplay(formula), name: nameOfFormula(formula), molecule: false, i: cationCount + anionCount, atoms: atomsIn(formula), ions: each.join(' + '), polyatomic: cation.kind === 'polyatomic' || anion.kind === 'polyatomic', cold, hot }
}
const sugar = (formula: string, name: string, top: number): Solute => ({ formula, short: name, name, molecule: true, i: 1, atoms: atomsIn(formula), ions: '', polyatomic: false, cold: top, hot: top })

export const SOLUTES: readonly Solute[] = [
  sugar('C6H12O6', 'glucose', 2.5),
  sugar('C12H22O11', 'sucrose', 2.5),
  salt('NaCl', 2.95, 2.95),
  salt('KCl', 2.6, 2.95),
  salt('KNO3', 1.2, 2.95),
  salt('CaCl2', 2, 2.5),
  salt('MgCl2', 2, 2.5),
  salt('Na2SO4', 0.45, 2.4),
  salt('K2SO4', 0.45, 1.2),
  salt('Na3PO4', 0.45, 2.2),
  salt('AlCl3', 1.4, 2),
]
export function soluteOf(formula: string): Solute {
  const s = SOLUTES.find((x) => x.formula === formula)
  if (!s) throw new Error(`colligative: ${formula} is not in the table`)
  return s
}

/** "sodium chloride, NaCl" */
export const called = (s: Solute): string => `${s.name}, ${formulaDisplay(s.formula)}`

export type Change = 'freezing' | 'boiling'
export const WATER_K: Record<Change, ChemConstant> = { freezing: CONSTANTS.freezingWater, boiling: CONSTANTS.boilingWater }
export const other = (c: Change): Change => (c === 'freezing' ? 'boiling' : 'freezing')
/** Only its freezing constant is printed, so benzene never boils here. */
export const BENZENE_K: ChemConstant = { line: 'For benzene, $K_f = 5.12$ °C/m', text: '5.12', value: 5.12, figs: 3, unit: '°C/m', others: [] }
/** What the unit of the constants says, in this course's words. */
export const UNIT_LINE = 'The unit °C/m means degrees for each mol/kg'

export const WATER_POINTS = 'Pure water freezes at 0 °C and boils at 100 °C (both exact)'
export const SPLITS = 'Assume that every salt comes apart into its ions completely.'

/** Counting i from the atoms, in a molecule or inside a polyatomic ion. */
export function atomSlip(s: Solute): Pick<PartTrap, 'id' | 'witness'> | null {
  if (s.molecule) return { id: 'aq_molecule_splits', witness: `You counted the atoms in a molecule of ${s.name}. Water does not take a molecule apart.` }
  return s.polyatomic ? { id: 'aq_polyatomic_split', witness: `You counted every atom in ${s.short}. The atoms inside a polyatomic ion stay together.` } : null
}

/**
 * Whether none of these other roads to a measured answer stops exactly halfway between two answers: 3 × 1.86 × 0.175 is
 * 0.9765, which some classes round up and some to the even digit. The kit looks only at the unrounded road.
 */
export function noTie(task: SigFigTask, roads: readonly SigFigTask[]): boolean {
  const { sigFigs } = analyseSigFigTask(task).evaluation.expected
  return !roads.some((r) => roundRatToSigFigs(analyseSigFigTask(r).exactValue, sigFigs).tie)
}

/** "Na⁺ + Cl⁻" for the worked lines. */
export const comesApart = (s: Solute): string => (s.molecule ? `A molecule of ${s.name} stays whole` : `${s.short} → ${s.ions}`)
