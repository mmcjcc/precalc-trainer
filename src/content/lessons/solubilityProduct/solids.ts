/** The solids of the solubility problems, their ions and Ksp, and what the three problem types share in writing them. */
import { nameOfFormula, formulaDisplay } from '@/engine'
import { formulaLatex } from '@/engine/nomenclature/text'
import { makePart, type PartBase } from '@/content/parts/build'
import { tex, toFigs } from '@/content/parts/format'
import type { Part, PartTrap } from '@/content/parts/types'

export interface Solid {
  formula: string
  name: string
  cation: string
  anion: string
  /** How many of each ion one formula unit gives. */
  m: 1 | 2
  x: 1 | 2
  ksp: number
}
const solid = (formula: string, cation: string, anion: string, m: 1 | 2, x: 1 | 2, ksp: number): Solid => ({ formula, name: nameOfFormula(formula), cation, anion, m, x, ksp })

/** Ksp at 25 °C. It is printed in every problem that needs it, because tables differ in the last digit. */
export const SOLIDS: readonly Solid[] = [
  solid('AgCl', 'Ag^+', 'Cl^-', 1, 1, 1.8e-10),
  solid('AgBr', 'Ag^+', 'Br^-', 1, 1, 5.0e-13),
  solid('BaSO4', 'Ba^2+', 'SO4^2-', 1, 1, 1.1e-10),
  solid('SrSO4', 'Sr^2+', 'SO4^2-', 1, 1, 3.2e-7),
  solid('PbSO4', 'Pb^2+', 'SO4^2-', 1, 1, 1.8e-8),
  solid('CaCO3', 'Ca^2+', 'CO3^2-', 1, 1, 3.4e-9),
  solid('CaF2', 'Ca^2+', 'F^-', 1, 2, 3.9e-11),
  solid('PbI2', 'Pb^2+', 'I^-', 1, 2, 7.1e-9),
  solid('PbCl2', 'Pb^2+', 'Cl^-', 1, 2, 1.7e-5),
  solid('Mg(OH)2', 'Mg^2+', 'OH^-', 1, 2, 5.6e-12),
  solid('Ag2CrO4', 'Ag^+', 'CrO4^2-', 2, 1, 1.1e-12),
]
export const solidOf = (formula: string): Solid => SOLIDS.find((s) => s.formula === formula)!

export const TWO = { figs: 2 } as const

/** Drops the binary dust of a product of decimals. */
export const clean = (x: number): number => Number(x.toPrecision(12))
/** Two significant figures as they are typed: 0.0020, 2.0 x 10^-5. */
export const two = (x: number): string => toFigs(x, 2)
export const twoTex = (x: number): string => tex(two(x))
export const about = (x: number) => ({ answer: two(clean(x)), value: clean(x) })

/** A worked number with all of its digits, at least two: 1.32 × 10⁻⁴. */
export function fullTex(x: number): string {
  const figs = clean(x).toExponential().split('e')[0]!.replace('.', '').length
  return tex(toFigs(clean(x), Math.max(2, figs)))
}

export const show = (formula: string): string => formulaDisplay(formula)
/** "[Pb²⁺]" for sentences and labels, and the same as KaTeX. */
export const conc = (ion: string): string => `[${formulaDisplay(ion)}]`
export const concTex = (ion: string): string => `[${formulaLatex(ion)}]`
export const KSP = 'K_{\\text{sp}}'

const power = (n: number): string => (n === 1 ? '' : `^{${n}}`)
/** "[Pb²⁺][I⁻]²" as KaTeX. */
export const kspTex = (s: Solid): string => `${concTex(s.cation)}${power(s.m)}${concTex(s.anion)}${power(s.x)}`
export const kspGiven = (s: Solid): string => `For ${show(s.formula)}, $${KSP} = ${twoTex(s.ksp)}$.`

/** The value of Ksp or Q for these ion concentrations. */
export const productOf = (s: Solid, cation: number, anion: number): number => clean(cation ** s.m * anion ** s.x)
/** The solubility in pure water. */
export const pure = (s: Solid): number => (s.ksp / (s.m ** s.m * s.x ** s.x)) ** (1 / (s.m + s.x))

export const POWER_HINT = 'Type a decimal number. A power of ten can be typed like 4.3 x 10^-20.'

/** Two figures of this number lie on a rounding edge. */
export const onEdge = (x: number): boolean => {
  const [digits] = x.toExponential(11).split('e') as [string]
  return Math.abs(((Number(digits) * 10) % 1) - 0.5) < 2e-3
}

const blurred = new WeakSet<Part>()
/**
 * `makePart`, which leaves out a slip that rounds to what an earlier slip or the answer gives. Two slips that are really equal
 * are one entry, but two that only round alike would let the note of one answer for the other, so the draw looks at `allClear`.
 */
export function clearPart(base: PartBase, slips: readonly (PartTrap | false)[]): Part {
  const part = makePart(base, slips)
  const kept = [part.kind === 'decimal' ? part.value : undefined, ...part.traps.map((t) => t.value)]
  const equal = (a: number, b: number | undefined) => b !== undefined && Math.abs(a - b) < 1e-9 * Math.max(a, b)
  if (slips.some((t) => t && t.value !== undefined && !kept.some((v) => equal(t.value!, v)))) blurred.add(part)
  return part
}
export const allClear = (parts: readonly Part[]): boolean => !parts.some((p) => blurred.has(p))
