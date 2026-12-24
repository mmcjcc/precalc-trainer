/** Oxidation numbers of every element in a formula, worked out by the rules a first course uses, in their order. */
import { readCompoundFormula } from '@/engine'
import { elementBySymbol } from '@/engine/chem/elements'
import { atomCounts, readFormulaText } from '@/content/chemistry/masses'

const HALOGENS = ['Cl', 'Br', 'I']
/** Every other O of this lesson is an oxide's. */
const PEROXIDES = ['H2O2', 'Na2O2', 'BaO2']

const isMetal = (symbol: string): boolean => symbol === 'Al' || (symbol !== 'H' && (elementBySymbol(symbol)?.group ?? 99) <= 12)

/** The number an element always has in a compound, or undefined when only the total can tell. */
function fixedNumber(symbol: string, all: readonly string[], formula: string): number | undefined {
  const group = elementBySymbol(symbol)?.group
  if (symbol === 'F') return -1
  if (symbol === 'H') return all.length === 2 && all.some(isMetal) ? -1 : 1
  if (group === 1) return 1
  if (group === 2) return 2
  if (symbol === 'Al') return 3
  if (symbol === 'O') return PEROXIDES.includes(formula) ? -1 : -2
  if (HALOGENS.includes(symbol) && !all.includes('O') && !all.includes('F')) return -1
  return undefined
}

/** The numbers known before the total is used: K and O in KMnO4. */
export function knownNumbers(formula: string): Map<string, number> {
  const { text } = readFormulaText(formula)
  const all = [...atomCounts(text).keys()]
  return new Map(all.length === 1 ? [] : all.flatMap((s) => [[s, fixedNumber(s, all, text)] as const]).filter((x): x is readonly [string, number] => x[1] !== undefined))
}

/** Every element's oxidation number, or null when the rules give no whole number or cannot decide. */
export function oxidationNumbers(formula: string): Map<string, number> | null {
  const { text, charge } = readFormulaText(formula)
  const counts = atomCounts(text)
  const out = knownNumbers(text)
  const open = [...counts.keys()].filter((s) => !out.has(s))
  if (open.length > 1) {
    // Two that only a total can settle, as in CuSO4: each ion has a total of its own.
    const read = charge === 0 ? readCompoundFormula(text) : null
    if (!read?.ok || read.compound.kind !== 'ionic') return null
    const [cation, anion] = [oxidationNumbers(read.compound.cation.text), oxidationNumbers(read.compound.anion.text)]
    return cation && anion && new Map([...cation, ...anion])
  }
  const rest = [...out].reduce((sum, [s, n]) => sum + n * counts.get(s)!, 0)
  if (open.length === 0) return rest === charge ? out : null
  const value = (charge - rest) / counts.get(open[0]!)!
  return Number.isInteger(value) ? out.set(open[0]!, value) : null
}

export function oxidationNumber(formula: string, symbol: string): number {
  const n = oxidationNumbers(formula)?.get(symbol)
  if (n === undefined) throw new Error(`redox: no whole oxidation number for ${symbol} in ${formula}`)
  // Never −0.
  return n || 0
}

/** "+7", "−2", "0", as an oxidation number is written. */
export const numberText = (n: number): string => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0')
/** The same as she types it. */
export const typedNumber = (n: number): string => numberText(n).replace('−', '-')

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight']
/** "plus two": for a line that a later part's answer must not be read from. */
export const numberWords = (n: number): string => (n === 0 ? 'zero' : `${n > 0 ? 'plus' : 'minus'} ${WORDS[Math.abs(n)]}`)
