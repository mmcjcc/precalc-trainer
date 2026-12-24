/** What the three problem types share: the table of weak acids, the molarities they may have, and how K and x are written. */
import { CONSTANTS } from '@/content/chemistry/constants'
import { pretty, sci, tex, toFigs } from '@/content/parts/format'

export interface Weak {
  formula: string
  name: string
  /** Ka, or Kb for ammonia. Two figures, as a textbook table prints them. */
  k: number
  /** What is left when it has given its proton away. */
  partner: string
  /** The largest molarity that water can hold of it. */
  most: number
}

export const WEAK_ACIDS: readonly Weak[] = [
  { formula: 'HF', name: 'hydrofluoric acid', k: 6.8e-4, partner: 'F^-', most: 1 },
  { formula: 'HNO2', name: 'nitrous acid', k: 4.5e-4, partner: 'NO2^-', most: 1 },
  { formula: 'HCOOH', name: 'formic acid', k: 1.8e-4, partner: 'HCOO^-', most: 1 },
  { formula: 'C6H5COOH', name: 'benzoic acid', k: 6.3e-5, partner: 'C6H5COO^-', most: 0.027 },
  { formula: 'CH3COOH', name: 'acetic acid', k: 1.8e-5, partner: 'CH3COO^-', most: 1 },
  { formula: 'H2CO3', name: 'carbonic acid', k: 4.3e-7, partner: 'HCO3^-', most: 0.05 },
  { formula: 'HClO', name: 'hypochlorous acid', k: 3e-8, partner: 'ClO^-', most: 1 },
  { formula: 'HCN', name: 'hydrocyanic acid', k: 4.9e-10, partner: 'CN^-', most: 1 },
]
export const AMMONIA: Weak = { formula: 'NH3', name: 'ammonia', k: 1.8e-5, partner: 'NH4^+', most: 1 }

export const weakOf = (formula: string): Weak => {
  const found = [...WEAK_ACIDS, AMMONIA].find((w) => w.formula === formula)
  if (!found) throw new Error(`acidStrength: ${formula} is not in the table`)
  return found
}

export const MOLARITIES = [0.01, 0.012, 0.015, 0.02, 0.025, 0.026, 0.027, 0.03, 0.04, 0.05, 0.06, 0.075, 0.08, 0.1, 0.12, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.75, 0.8, 1] as const

export const capital = (s: string): string => `${s[0]!.toUpperCase()}${s.slice(1)}`

/** "0.10", as it is typed and read. */
export const molar = (c: number): string => toFigs(c, 2)
/** "1.8 × 10⁻⁵" for a sentence, and the same for KaTeX. */
export const power = (x: number): string => pretty(sci(x, 2))
export const powerTex = (x: number, figs = 2): string => tex(sci(x, figs))

export const TWO_FIGURES = { figs: 2 } as const
export const TWO_PLACES = { places: 2 } as const
export const FIGURES = 'Give two significant figures.'
export const PLACES = 'Round to two decimal places.'
export const CONC_HINT = 'Scientific notation is best here. The ×10ⁿ key puts in the power of ten.'
export const SCALE_HINT = 'Type a number with two decimal places.'
export const SUM = CONSTANTS.phSum.value
export const SUM_LINE = CONSTANTS.phSum.line

export const H = '[\\mathrm{H^+}]'
export const OH = '[\\mathrm{OH^-}]'

/** x of x²/(C − x) = K, without the shortcut. */
export const fullRoot = (k: number, c: number): number => (-k + Math.sqrt(k * k + 4 * k * c)) / 2
