/** Products over reactants, worked and written: what the problems with a K or a Q share. */
import type { CalcPanels } from '@/shared/types'
import { formulaDisplay } from '@/engine'
import { formulaLatex } from '@/engine/nomenclature/text'
import type { ChemReaction, ChemSpecies } from '@/content/chemistry/equations'
import { sci, tex, toFigs } from '@/content/parts/format'
import type { PartTrap } from '@/content/parts/types'

export const THREE = { figs: 3 } as const

/** Drops the binary dust of a product of decimals. */
export const clean = (x: number): number => Number(x.toPrecision(12))

/** Three significant figures the way a student types them: 133, 1230, 0.0360, 1.20 x 10^-5. */
export const three = (x: number): string => (x >= 99.95 ? String(Number(x.toPrecision(3))) : toFigs(x, 3))
export const about = (x: number) => ({ answer: three(clean(x)), value: clean(x) })
/** The same for a slip, which can be of any size: 1.23 x 10^3, so that its zeros claim nothing. */
export const aboutSlip = (x: number) => ({ answer: x >= 999.5 ? sci(x, 3) : three(clean(x)), value: clean(x) })

export const show = (s: ChemSpecies): string => formulaDisplay(s.formula)
/** "[NH₃]" for sentences and labels, and the same as KaTeX. */
export const conc = (s: ChemSpecies): string => `[${show(s)}]`
export const concTex = (s: ChemSpecies): string => `[${formulaLatex(s.formula)}]`

/** One substance of a mixture and its concentration, mol/L. */
export interface Amount {
  s: ChemSpecies
  c: number
}
export type Mixture = readonly Amount[]

export const mixtureOf = (r: ChemReaction, amounts: readonly number[]): Mixture => r.species.map((s, i) => ({ s, c: amounts[i]! }))

/** What each substance puts into the fraction. */
type Factor = (a: Amount) => number
const LAW: Factor = ({ s, c }) => c ** s.coefficient
const PLAIN: Factor = ({ c }) => c
const TIMES: Factor = ({ s, c }) => s.coefficient * c
const TWICE: Factor = ({ s, c }) => (s.coefficient * c) ** s.coefficient

const side = (mix: Mixture, which: ChemSpecies['side']): Mixture => mix.filter((a) => a.s.side === which)
const product = (mix: Mixture, f: Factor): number => mix.reduce((v, a) => v * f(a), 1)
const ratio = (mix: Mixture, f: Factor): number => product(side(mix, 'product'), f) / product(side(mix, 'reactant'), f)

export const lawOf = (mix: Mixture): number => clean(ratio(mix, LAW))

/** The concentration of `missing` (coefficient one) that gives this K, with the others as they are in `mix`. */
export function solveFor(mix: Mixture, missing: ChemSpecies, k: number, f: Factor = LAW, flipped = false): number {
  const rest = ratio(mix.filter((a) => a.s !== missing), f)
  const own = flipped ? 1 / k : k
  return clean(missing.side === 'product' ? own / rest : rest / own)
}

/**
 * The slips of putting a mixture into K or Q. `missing` turns each of them around: K is given, and the slip's own equation
 * is solved for that concentration.
 */
export function lawSlips(mix: Mixture, symbol: 'K' | 'Q', missing?: { s: ChemSpecies; k: number }): PartTrap[] {
  const gives = (f: Factor, flipped = false) => aboutSlip(missing ? solveFor(mix, missing.s, missing.k, f, flipped) : flipped ? 1 / ratio(mix, f) : ratio(mix, f))
  const powered = mix.filter((a) => a.s.coefficient > 1)
  return [
    {
      id: 'eq_flipped',
      ...gives(LAW, true),
      witness: missing
        ? 'That is what comes out when K has the reactants on top and the products on the bottom, or when K ends up on the wrong side of the fraction line as you solve.'
        : `You put the reactants on top and the products on the bottom. That is ${symbol} upside down.`,
    },
    { id: 'eq_no_powers', ...gives(PLAIN), witness: 'You used the concentrations as they stand. The coefficients of the equation never came in.' },
    { id: 'eq_coefficient_multiplies', ...gives(TIMES), witness: 'You multiplied each concentration by its coefficient. A coefficient has another job in this fraction.' },
    { id: 'eq_coefficient_twice', ...gives(TWICE), witness: 'You used each coefficient two times: you multiplied the concentration by it, and you made it the exponent.' },
    ...(powered.length < 2 ? [] : powered.map((left): PartTrap => ({
      id: 'eq_no_powers',
      ...gives((a) => (a === left ? PLAIN(a) : LAW(a))),
      witness: `One exponent is missing: you used ${conc(left.s)} as it stands.`,
    }))),
  ]
}

/**
 * Whether every slip can be told from the answer and from the other slips. Two that are equal are one and the same entry, and
 * the first one names it. Two that differ by a digit would let one note answer for the other slip.
 */
export function distinct(answer: number, slips: readonly PartTrap[]): boolean {
  const unit = 10 ** (Math.floor(Math.log10(answer) + 1e-12) - 2)
  const values = slips.map((t) => t.value!)
  const close = (a: number, b: number) => Math.abs(a - b) > 1e-9 * Math.max(a, b) && Math.abs(a - b) < Math.max(2.1 * unit, 0.006 * Math.max(a, b))
  return values.every((v, i) => !close(v, answer) && values.slice(0, i).every((w) => !close(v, w)))
}

// --- written out ---------------------------------------------------------------------------------------------

const power = (n: number): string => (n === 1 ? '' : `^{${n}}`)
const over = (top: string, bottom: string): string => (bottom === '' ? top || '1' : `\\frac{${top || '1'}}{${bottom}}`)

/** "\frac{[NH_3]^2}{[N_2][H_2]^3}"; pure solids and liquids are left out. */
export function lawTex(species: readonly ChemSpecies[]): string {
  const part = (which: ChemSpecies['side']) => species.filter((s) => s.side === which && inLaw(s)).map((s) => `${concTex(s)}${power(s.coefficient)}`).join('')
  return over(part('product'), part('reactant'))
}
export const inLaw = (s: ChemSpecies): boolean => s.state !== 's' && s.state !== 'l'
/** Which halves of K hold a concentration: with only pure solids or liquids on one side, K has no bottom, or a bare one on top. */
export function halves(species: readonly ChemSpecies[]): 'both' | 'top' | 'bottom' {
  const has = (which: ChemSpecies['side']) => species.some((s) => s.side === which && inLaw(s))
  return !has('reactant') ? 'top' : !has('product') ? 'bottom' : 'both'
}

const numbersTex = (mix: Mixture): string => (mix.length === 1 && mix[0]!.s.coefficient === 1 ? three(mix[0]!.c) : mix.map((a) => `(${three(a.c)})${power(a.s.coefficient)}`).join(''))

/** The worked lines for K or Q of a mixture: the fraction, the numbers in it, top and bottom worked out, the value. */
export function lawLines(mix: Mixture, symbol: 'K' | 'Q'): string[] {
  const [top, bottom] = [side(mix, 'product'), side(mix, 'reactant')]
  const [t, b] = [clean(product(top, LAW)), clean(product(bottom, LAW))]
  const [t5, b5] = [t, b].map((x) => Number(x.toPrecision(5))) as [number, number]
  const value = lawOf(mix)
  const same = t5 === t && b5 === b ? '=' : '\\approx'
  const end = Number(value.toPrecision(3)) === value ? '=' : '\\approx'
  return [
    `$${symbol} = ${lawTex(mix.map((a) => a.s))} = ${over(numbersTex(top), numbersTex(bottom))}$`,
    `$${symbol} ${same} \\frac{${plain(t5)}}{${plain(b5)}} ${same === '=' ? end : '\\approx'} ${tex(three(value))}$`,
  ]
}

/** A worked number with its own digits: 20, 0.0027, 0.36, 3.2 × 10⁻⁵. */
export function plain(x: number): string {
  const figs = x.toExponential().split('e')[0]!.replace(/[-.]/g, '').length
  return x >= 100 || Number.isInteger(x) ? String(x) : tex(toFigs(x, figs))
}

/** Calculator steps for K or Q of a mixture. The panel stays behind its button until she asks for it or finishes. */
export function lawCalc(mix: Mixture, symbol: 'K' | 'Q'): CalcPanels {
  const list = (which: ChemSpecies['side'], times: string, pow: (n: number) => string) =>
    side(mix, which).map((a) => `${three(a.c)}${pow(a.s.coefficient)}`).join(times)
  const ti = (n: number) => (n === 1 ? '' : n === 2 ? ' x²' : ` ^ ${n} ►`)
  const ns = (n: number) => (n === 1 ? '' : `^${n}`)
  const why = `It shows ${symbol}, about ${three(lawOf(mix))}. Round only here, at the end.`
  const caution = 'Keep both pairs of parentheses. Without the second pair, the calculator divides by the first number of the bottom and multiplies by the rest.'
  return {
    ti84: [{ title: `Work out ${symbol}`, keys: `( ${list('product', ' × ', ti)} ) ÷ ( ${list('reactant', ' × ', ti)} ) → ENTER`, why, caution }],
    nspire: [{ title: `Work out ${symbol}`, keys: `(${list('product', '·', ns)})/(${list('reactant', '·', ns)}) → ctrl enter`, why, caution }],
  }
}
