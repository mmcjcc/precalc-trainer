/**
 * A second, independent chemist for the tests of chapter 12: it reads formulas and equations from the printed text and has
 * its own atomic masses. It shares nothing with the lessons, so a wrong formula or mass there cannot hide here.
 */
import { expect } from 'vitest'
import { gradePart } from '@/content/parts/grade'
import type { Part } from '@/content/parts/types'

/** Typed here by hand from a periodic table, to the hundredths. */
const MASS: Record<string, number> = {
  H: 1.01, C: 12.01, N: 14.01, O: 16.0, Na: 22.99, Mg: 24.31, Al: 26.98, P: 30.97, S: 32.06, Cl: 35.45, K: 39.1, Ca: 40.08, Fe: 55.85, Cu: 63.55, Zn: 65.38, Br: 79.9, Ag: 107.87, I: 126.9, Ba: 137.33, Hg: 200.59, Pb: 207.2,
}

/** Atoms of a formula in plain text, "Ca3(PO4)2". */
export function atoms(formula: string): Map<string, number> {
  const out = new Map<string, number>()
  const opened = formula.replace(/\(([A-Za-z0-9]+)\)(\d+)/g, (_m, inner: string, n: string) => inner.replace(/([A-Z][a-z]?)(\d*)/g, (_x, el: string, k: string) => `${el}${Number(k || 1) * Number(n)}`))
  for (const [, el, n] of opened.matchAll(/([A-Z][a-z]?)(\d*)/g)) out.set(el!, (out.get(el!) ?? 0) + Number(n || 1))
  return out
}

export function grams(formula: string): number {
  return [...atoms(formula)].reduce((sum, [el, n]) => {
    if (MASS[el] === undefined) throw new Error(`no mass for ${el}`)
    return sum + n * MASS[el]
  }, 0)
}

/** Formula to coefficient, in the order the equation is written. */
export type Eq = Map<string, number>

const species = (side: string): [string, number][] =>
  side.split(' + ').map((piece) => {
    const m = /^(\d*)(.+?)\((?:s|l|g|aq)\)$/.exec(piece.trim())!
    return [m[2]!, Number(m[1] || 1)]
  })

/** "4Fe(s) + 3O2(g) → 2Fe2O3(s)" */
export function equationOf(line: string): Eq {
  const [left, right] = line.split(' → ') as [string, string]
  const eq = new Map([...species(left), ...species(right)])
  if (!even(line, [...eq.values()])) throw new Error(`the printed equation is not balanced: ${line}`)
  return eq
}

function even(line: string, numbers: readonly number[]): boolean {
  const [left, right] = line.split(' → ').map(species) as [[string, number][], [string, number][]]
  const net = new Map<string, number>()
  ;[...left, ...right].forEach(([f], i) => {
    for (const [el, n] of atoms(f)) net.set(el, (net.get(el) ?? 0) + (i < left.length ? 1 : -1) * n * numbers[i]!)
  })
  return [...net.values()].every((n) => n === 0)
}

const balanced = new Map<string, Eq>()
/** The smallest whole numbers that balance a skeleton, found by trying them all. */
export function balance(line: string): Eq {
  const known = balanced.get(line)
  if (known) return known
  const names = line.split(' → ').flatMap(species).map(([f]) => f)
  for (let total = names.length; total < 40; total++) {
    const found = rows(names.length, total).find((row) => even(line, row))
    if (found) {
      const eq = new Map(names.map((f, i) => [f, found[i]!]))
      balanced.set(line, eq)
      return eq
    }
  }
  throw new Error(`cannot balance ${line}`)
}

/** Every row of so many whole numbers from 1 up with this sum. */
function rows(length: number, total: number): number[][] {
  if (length === 1) return [[total]]
  return Array.from({ length: total - length + 1 }, (_, i) => i + 1).flatMap((n) => rows(length - 1, total - n).map((rest) => [n, ...rest]))
}

/** Every amount in a sentence: "5.396 g of Al" is [5.396, 'g', 'Al']. */
export function amounts(text: string): [number, 'g' | 'mol' | 'L', string][] {
  return [...text.matchAll(/(\d+(?:\.\d+)?) (g|mol|L) of ([A-Z][A-Za-z0-9()]*)/g)].map((m) => [Number(m[1]), m[2] as 'g', m[3]!])
}

const PAIR = /^(?:H|N|O|Cl|Br|I)2$/

/**
 * What a student gets who takes one atom's mass for Cl2 and its like, on the way in (`have`) or on the way out (`want`), must
 * be told so. Another slip may give the same number; then the note has to hold for both.
 */
export function expectSingleAtomNamed(part: Part, right: number, have: string | null, want: string | null): void {
  const figs = String(part.answer).replace(/^[0.]+|\./g, '').length
  for (const value of [...(have && PAIR.test(have) ? [right * 2] : []), ...(want && PAIR.test(want) ? [right / 2] : [])]) {
    const place = 10 ** (Math.floor(Math.log10(value)) - figs + 1)
    const next = ((value / place) % 1) * 10
    // With a 5 next the number can honestly be written two ways, and the kit gives it no name.
    if (next > 4.99 && next < 6.01) continue
    const typed = value.toPrecision(figs)
    const grade = gradePart(part, { [part.id]: typed.includes('e') ? String(Number(typed)) : typed })
    expect(grade, `${part.ask} ${value}`).toMatchObject({ verdict: 'mistake', witness: expect.stringContaining('mass of a single') })
  }
}

/** The printed text with its small digits as ordinary ones: "Cl₂" is "Cl2". */
export const plain = (text: string): string => text.replace(/[₀-₉]/g, (d) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(d)))
