/**
 * Atoms and molar masses for ANY formula the nomenclature reader reads: compounds, hydrates and ions, not only the forty
 * substances of chapter 10. The rule is the one her class uses: each atomic mass is the periodic table's weight rounded to
 * the hundredths, then multiplied by its count and added. All arithmetic is exact; nothing here is a float.
 *
 * Masses come back as text ("18.02") because that is what a prompt prints and what the sig-fig engine reads.
 */
import { readChemicalFormula, readIonFormula, type FormulaPart } from '@/engine'
import { decToMinimalPlain, ratToDec } from '@/engine/sigfigs/decimal'
import { atomicMassText, countsMassHundredths, fullMolarMass, hundredthsText } from '@/content/modules/moles/facts'

/** A formula taken apart once: its units, the waters after the dot, and its charge (0 for a compound). */
export interface ReadFormula {
  /** Tidied app text without a state: 'CuSO4·5H2O', 'SO4^2-'. */
  text: string
  parts: readonly FormulaPart[]
  waters: number
  charge: number
}

const CACHE = new Map<string, ReadFormula>()

/**
 * Reads a formula a LESSON wrote. Throws when it cannot be read one way only, because that is a slip in the lesson:
 * 'SO42-' could be SO4 with 2− or SO42 with 1−, so an ion is written with a caret, 'SO4^2-'.
 */
export function readFormulaText(formula: string): ReadFormula {
  const hit = CACHE.get(formula)
  if (hit) return hit
  const out = readFresh(formula)
  CACHE.set(formula, out)
  return out
}

function readFresh(formula: string): ReadFormula {
  const compound = readChemicalFormula(formula)
  if (compound.ok) {
    const { parts, waters, state, text } = compound.value
    return { text: state ? text.slice(0, -(state.length + 2)) : text, parts, waters: waters ?? 0, charge: 0 }
  }
  const ion = readIonFormula(formula)
  if (!ion.ok || ion.value.some((reading) => reading.charge === null)) throw new Error(`chemistry: ${formula} does not read: ${compound.error.message}`)
  if (ion.value.length > 1) throw new Error(`chemistry: ${formula} reads as ${ion.value.map((r) => r.text).join(' or ')}. Write the charge after a caret.`)
  const { parts, charge, text } = ion.value[0]!
  return { text, parts, waters: 0, charge: charge ?? 0 }
}

/** Atoms of each element in one unit of the formula, in first-seen order, the waters of a hydrate included. */
export function atomCounts(formula: string): Map<string, number> {
  const { parts, waters } = readFormulaText(formula)
  const out = new Map<string, number>()
  const add = (symbol: string, n: number) => out.set(symbol, (out.get(symbol) ?? 0) + n)
  const walk = (units: readonly FormulaPart[], times: number) => {
    for (const unit of units) {
      if (unit.type === 'element') add(unit.symbol, unit.count * times)
      else walk(unit.parts, unit.count * times)
    }
  }
  walk(parts, 1)
  if (waters > 0) {
    add('H', 2 * waters)
    add('O', waters)
  }
  return out
}

function countList(formula: string): { symbol: string; n: number }[] {
  return [...atomCounts(formula)].map(([symbol, n]) => ({ symbol, n }))
}

/** The molar mass in hundredths of a gram per mole: H2O → 1802n. For adding and comparing without a float. */
export function molarMassHundredths(formula: string): bigint {
  return countsMassHundredths(countList(formula))
}

/** The molar mass as she finds it from the printed atomic masses, always with two decimals: H2O → '18.02'. */
export function molarMassOf(formula: string): string {
  return hundredthsText(molarMassHundredths(formula))
}

/** The molar mass from the periodic table's unrounded weights (H2O → '18.015'): the other honest way to get it. */
export function fullMolarMassOf(formula: string): string {
  return decToMinimalPlain(ratToDec(fullMolarMass(countList(formula))))
}

/** One element's atomic mass, as a prompt prints it: 'H' → '1.01'. */
export { atomicMassText as atomicMassOf }

/**
 * The atomic masses a prompt prints for these formulas, each element once, in the order she meets them:
 * atomicMassList('Fe2O3', 'CO') → 'Fe 55.85, O 16.00, C 12.01'.
 */
export function atomicMassList(...formulas: string[]): string {
  const symbols = new Set(formulas.flatMap((formula) => [...atomCounts(formula).keys()]))
  return [...symbols].map((symbol) => `${symbol} ${atomicMassText(symbol)}`).join(', ')
}
