/** Strong acids and bases. H⁺ is not an ion of the naming model, so it is written here. It registers nothing. */
import { nmIon } from '@/engine'
import type { NmIon } from '@/engine/nomenclature/types'
import { saltNamed, saltOf, type Salt } from './solubility'

export const H = 'H⁺'

export interface Acid {
  formula: string
  text: string
  name: string
  anion: NmIon
  /** The dissolved salt of its anion with the base's cation. */
  saltWith: (base: Salt) => Salt
}
const acid = (formula: string, text: string, name: string, anionText: string): Acid => {
  const anion = nmIon(anionText)
  return { formula, text, name, anion, saltWith: (base) => saltOf(base.cation, anion)! }
}
/** One H⁺ each. Sulfuric acid gives up its second one only in part, so it has no place in a net ionic equation here. */
export const ACIDS: readonly Acid[] = [
  acid('HCl', 'HCl', 'hydrochloric acid', 'Cl-'),
  acid('HNO3', 'HNO₃', 'nitric acid', 'NO3-'),
  acid('HI', 'HI', 'hydroiodic acid', 'I-'),
]
export const acidNamed = (formula: string): Acid => ACIDS.find((a) => a.formula === formula)!
export const BASES: readonly Salt[] = ['NaOH', 'KOH', 'Ba(OH)2'].map(saltNamed)
export const acidText = (a: Acid): string => `${a.name}, ${a.text}`
