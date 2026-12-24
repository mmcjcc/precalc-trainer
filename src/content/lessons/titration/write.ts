/** What the problem types share: the acids and bases with what they give, and the balanced equation of a complete neutralization. */
import { formulaDisplay, ionicFormula } from '@/engine'

export interface Acid {
  formula: string
  name: string
  protons: number
  /** What is left when every H⁺ is gone. */
  anion: string
  /** The same with an H⁺ or two still on it. */
  partly?: readonly string[]
}
export interface Base {
  formula: string
  name: string
  hydroxides: number
  cation: string
}

export const ACIDS: readonly Acid[] = [
  { formula: 'HCl', name: 'hydrochloric acid', protons: 1, anion: 'Cl^-' },
  { formula: 'HBr', name: 'hydrobromic acid', protons: 1, anion: 'Br^-' },
  { formula: 'HNO3', name: 'nitric acid', protons: 1, anion: 'NO3^-' },
  { formula: 'CH3COOH', name: 'acetic acid', protons: 1, anion: 'CH3COO^-' },
  { formula: 'H2SO4', name: 'sulfuric acid', protons: 2, anion: 'SO4^2-', partly: ['HSO4^-'] },
  { formula: 'H3PO4', name: 'phosphoric acid', protons: 3, anion: 'PO4^3-', partly: ['HPO4^2-', 'H2PO4^-'] },
]
export const BASES: readonly Base[] = [
  { formula: 'LiOH', name: 'lithium hydroxide', hydroxides: 1, cation: 'Li^+' },
  { formula: 'NaOH', name: 'sodium hydroxide', hydroxides: 1, cation: 'Na^+' },
  { formula: 'KOH', name: 'potassium hydroxide', hydroxides: 1, cation: 'K^+' },
  { formula: 'Mg(OH)2', name: 'magnesium hydroxide', hydroxides: 2, cation: 'Mg^2+' },
  { formula: 'Ca(OH)2', name: 'calcium hydroxide', hydroxides: 2, cation: 'Ca^2+' },
  { formula: 'Ba(OH)2', name: 'barium hydroxide', hydroxides: 2, cation: 'Ba^2+' },
  { formula: 'Al(OH)3', name: 'aluminum hydroxide', hydroxides: 3, cation: 'Al^3+' },
]

function find<T extends { formula: string }>(list: readonly T[], formula: string): T {
  const found = list.find((x) => x.formula === formula)
  if (!found) throw new Error(`titration: ${formula} is not in the table`)
  return found
}
export const acidOf = (formula: string): Acid => find(ACIDS, formula)
export const baseOf = (formula: string): Base => find(BASES, formula)
export const isAcid = (formula: string): boolean => ACIDS.some((a) => a.formula === formula)

/** For reading: "Ba(OH)₂", "SO₄²⁻". */
export const show = formulaDisplay
export const capital = (s: string): string => `${s[0]!.toUpperCase()}${s.slice(1)}`
export const COUNT = ['no', 'one', 'two', 'three'] as const

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))

export interface Neutral {
  acid: Acid
  base: Base
  salt: string
  /** Acid, base, salt, water. The H⁺ and the OH⁻ match, so the salt always comes out with a 1. */
  coefficients: readonly [number, number, number, number]
}

export function neutral(acidFormula: string, baseFormula: string): Neutral {
  const [acid, base] = [acidOf(acidFormula), baseOf(baseFormula)]
  const g = gcd(acid.protons, base.hydroxides)
  const [a, b] = [base.hydroxides / g, acid.protons / g]
  return { acid, base, salt: ionicFormula(base.cation, acid.anion), coefficients: [a, b, 1, a * acid.protons] }
}

const counted = (n: number, formula: string): string => `${n === 1 ? '' : n}${show(formula)}`

/** "H₂SO₄ + 2NaOH → Na₂SO₄ + 2H₂O" */
export function equationOf({ acid, base, salt, coefficients: [a, b, s, w] }: Neutral): string {
  return `${counted(a, acid.formula)} + ${counted(b, base.formula)} → ${counted(s, salt)} + ${counted(w, 'H2O')}`
}
