/**
 * The writing helpers every lesson uses, so that no lesson invents its own.
 *
 * One value has one TYPED text, the way she would type it: "-7/3", "(3√11)/2", "3π/2", "x^2 - 5x + 6", "1.8 x 10^-5".
 * That text is what a part's `answer` and slips hold. Two functions turn it into what she reads:
 *
 *   pretty(text)   plain text for sentences and labels: "−7/3", "x² − 5x + 6", "1.8 × 10⁻⁵"
 *   tex(text)      KaTeX without the dollar signs: "-\frac{7}{3}", "x^{2}-5x+6", "1.8\times 10^{-5}"
 */
import { figuresPhrase, joinList, sigFigPlaceName } from '@/engine/sigfigs/format'
import { ratFromDec, roundRatToPlace, roundRatToSigFigs, scientificText, standardText, decToPlain, type Rat } from '@/engine/sigfigs/decimal'
import { mustParseSigFig, sigFigDec } from '@/engine/sigfigs/parse'
import { formatQty, geoQty } from '../modules/geometry/answer'
import { exprTex, readExpr } from './expr'
import type { PartKind } from './types'

export { figuresPhrase, joinList }

// ---------------------------------------------------------------------------
// The example numbers
// ---------------------------------------------------------------------------

/**
 * The only numbers a hint, a rule card or a catalog entry may use as examples, in typed form. No generated answer may
 * equal one, so an example can never give an answer away.
 */
export const RESERVED: readonly string[] = ['43', '-43', '47', '-47', '43/2', '-43/2', '3√11', '(3√11)/2', '0.43', '43.7', '43π']

/** Whether an answer (typed form) is one of the example numbers. */
export function isReserved(text: string): boolean {
  const key = (t: string) => t.replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/sqrt\((\d+)\)/g, '√$1').replace(/pi/g, 'π')
  return RESERVED.some((r) => key(r) === key(text))
}

/** What to type, for each kind of part (`makePart` in build.ts fills it in). Any number in here is a reserved one. */
export const HINTS: Record<PartKind, string> = {
  exact: 'Type a whole number, a fraction like 43/2, or a simplest radical like 3√11.',
  decimal: 'Type a decimal number like 43.7, rounded the way the question asks.',
  reading: 'Read the value off the graph. A close reading counts.',
  measured: 'Type the number with the right significant figures. A power of ten goes in its own box.',
  point: 'Type the numbers in order with a comma between them, like (43, −47).',
  expression: 'Type a formula. Use ^ for a power and / for a fraction.',
  equation: 'Type a whole equation, with an equals sign.',
  interval: 'Type interval notation, like (43, ∞), or an inequality.',
  values: 'Type every answer, with a comma between them.',
  complex: 'Type it as a + bi, like 43 − 47i.',
  choice: 'Choose one.',
  multi: 'Choose every one that applies.',
  boxes: 'Fill in every box. Fractions like 43/2 are fine.',
  formula: 'Type the formula. Subscripts can be typed as ordinary numbers.',
  fraction: 'Choose a place for each one. An empty exponent counts as 1.',
  order: 'Put the cards in order.',
  custom: 'Type your answer.',
}

/** The same for the kinds that are used in more than one way. */
export const VECTOR_HINT = 'Type it like ⟨43, −47⟩ or 43i − 47j. Fractions like 43/2 and radicals like 3√11 are fine.'
export const ROUNDED_VECTOR_HINT = 'Type it like ⟨43.7, −47.0⟩ or 43.7i − 47.0j. Round each number the way the question asks.'
export const DEGREES_HINT = 'Type a number of degrees, like 43. You do not have to type the degree sign.'
export const ROUNDED_DEGREES_HINT = 'Type a number of degrees, like 43.7. You do not have to type the degree sign.'

// ---------------------------------------------------------------------------
// Whole numbers and fractions
// ---------------------------------------------------------------------------

export function gcd(a: number, b: number): number {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y) [x, y] = [y, x % y]
  return x
}

export function lcm(a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : Math.abs(a / gcd(a, b)) * Math.abs(b)
}

/** Lowest terms with the sign on top. */
export function reduced(n: number, d: number): [number, number] {
  if (!Number.isInteger(n) || !Number.isInteger(d)) throw new Error(`parts: ${n}/${d} is not a fraction of whole numbers`)
  if (d === 0) throw new Error('parts: a fraction with 0 on the bottom')
  if (n === 0) return [0, 1]
  const g = gcd(n, d) * (d < 0 ? -1 : 1)
  return [n / g, d / g]
}

/** Typed: "7/3", "-7/3", "2". */
export function frac(n: number, d = 1): string {
  const [a, b] = reduced(n, d)
  return b === 1 ? String(a) : `${a}/${b}`
}

/** Typed: (n√rad)/d in simplest form: "3√2", "(3√11)/2", "√5", "4". */
export function radical(n: number, rad: number, d = 1): string {
  return tidyQty(formatQty(geoQty(n, d, rad)))
}

/** Typed: a multiple of π in simplest form: "10π", "3π/2", "-π/6", "0". */
export function piTimes(n: number, d = 1): string {
  return tidyQty(formatQty(geoQty(n, d, 1, true)))
}

/** "(3π)/2" and "-(3π)/2" are written 3π/2: the brackets only help beside a radical. */
function tidyQty(text: string): string {
  return text.replace(/\((\d*π)\)\/(\d+)/g, '$1/$2')
}

// ---------------------------------------------------------------------------
// Terms, powers and polynomials (typed)
// ---------------------------------------------------------------------------

/** A number, or a fraction as [top, bottom]. */
export type Coeff = number | readonly [number, number]

function coeffParts(c: Coeff): [number, number] {
  return typeof c === 'number' ? (Number.isInteger(c) ? [c, 1] : decimalParts(c)) : reduced(c[0], c[1])
}

function decimalParts(c: number): [number, number] {
  const r = ratOfNumber(c)
  return [Number(r.n), Number(r.d)]
}

/** The size of a coefficient in front of `rest`: "3x", "x", "(7/3)x", "5" when there is nothing after it. */
function sizeOf(c: Coeff, rest: string): string {
  const [n, d] = coeffParts(c)
  const a = Math.abs(n)
  if (typeof c === 'number' && d !== 1) return `${Math.abs(c)}${rest}`
  if (rest === '') return d === 1 ? String(a) : `${a}/${d}`
  if (d !== 1) return `(${a}/${d})${rest}`
  return a === 1 ? rest : `${a}${rest}`
}

/** The first term of an expression: "3x", "-x", "(7/3)x", "-5". Zero is "0". */
export function term(c: Coeff, rest = ''): string {
  const [n] = coeffParts(c)
  if (n === 0) return '0'
  return `${n < 0 ? '-' : ''}${sizeOf(c, rest)}`
}

/** A term that follows another one: " + 3x", " - x", "" for zero. */
export function signed(c: Coeff, rest = ''): string {
  const [n] = coeffParts(c)
  if (n === 0) return ''
  return ` ${n < 0 ? '-' : '+'} ${sizeOf(c, rest)}`
}

/** Terms added up, zeros left out: sum([[2, 'x'], [-3, 'y'], [1, '']]) is "2x - 3y + 1". */
export function sum(terms: readonly (readonly [Coeff, string])[]): string {
  let out = ''
  for (const [c, rest] of terms) {
    if (coeffParts(c)[0] === 0) continue
    out += out === '' ? term(c, rest) : signed(c, rest)
  }
  return out || '0'
}

/** Coefficients from the highest power down: poly([1, -5, 6]) is "x^2 - 5x + 6". */
export function poly(coeffs: readonly Coeff[], v = 'x'): string {
  const top = coeffs.length - 1
  return sum(coeffs.map((c, i) => [c, power(v, top - i, '')] as const))
}

/** "x^3", "x", `one` for the power 0, "x^(-2)", "2^(1/2)". A base that is not one symbol gets brackets. */
export function power(base: string, exponent: number | string, one = '1'): string {
  if (exponent === 0 || exponent === '0') return one
  const b = /^(?:[A-Za-zθπ]|\d+)$/.test(base) || /^\(.*\)$/.test(base) ? base : `(${base})`
  if (exponent === 1 || exponent === '1') return base
  const e = String(exponent)
  return /^(?:\d+|[A-Za-z])$/.test(e) ? `${b}^${e}` : `${b}^(${e})`
}

/** Typed: a vector from its components: "⟨3, -4⟩". */
export function vector(items: readonly (string | number)[]): string {
  return `⟨${items.join(', ')}⟩`
}

/** A negative number in brackets, for the middle of a calculation: "4 - (-3)", "(-3)^2". */
export function inBrackets(n: number | string): string {
  return /^[-−]/.test(String(n)) ? `(${n})` : String(n)
}

/** "x - 3", "x + 3", "x" for a shift of 3, -3 and 0. */
export function shift(v: string, by: Coeff): string {
  const [n, d] = coeffParts(by)
  return n === 0 ? v : `${v}${signed([-n, d])}`
}

// ---------------------------------------------------------------------------
// Decimals
// ---------------------------------------------------------------------------

/**
 * The exact value of a computed number. Fifteen figures are kept, so that the last-digit noise of a calculation
 * (100.49999999999999) never decides which way a half rounds.
 */
export function ratOfNumber(x: number): Rat {
  if (!Number.isFinite(x)) throw new Error(`parts: ${x} is not a number to round`)
  if (x === 0) return { n: 0n, d: 1n }
  const [mantissa, exponent] = x.toExponential(14).split('e') as [string, string]
  const digits = mantissa.replace('.', '').replace('-', '')
  return ratFromDec({ int: BigInt(digits) * (x < 0 ? -1n : 1n), exp: Number(exponent) - 14 })
}

/** Rounded to `places` decimals, a half going away from zero. */
export function roundTo(x: number, places: number): number {
  return Number(fixed(x, places))
}

/** Typed, with every decimal place written: fixed(2.5, 2) is "2.50". Never "-0.00". */
export function fixed(x: number, places: number): string {
  const r = roundRatToPlace(ratOfNumber(x), -places)
  if (r.m === 0n) return places > 0 ? `0.${'0'.repeat(places)}` : '0'
  return decToPlain({ int: r.m, exp: r.place })
}

/**
 * Typed, to so many significant figures: toFigs(0.0799, 2) is "0.080". A number whose figures an ordinary spelling
 * cannot show (830 to one figure too many or too few), or a very large or small one, comes as "1.8 x 10^-5".
 */
export function toFigs(x: number, figs: number): string {
  if (x === 0) return '0'
  const r = roundRatToSigFigs(ratOfNumber(x), figs)
  const size = Math.abs(x)
  const plain = standardText(r.m, r.place)
  return plain === null || size >= 1e7 || size < 1e-4 ? scientificText(r.m, r.place) : plain
}

/** Typed scientific notation with so many significant figures: "1.8 x 10^-5". */
export function sci(x: number, figs: number): string {
  const r = roundRatToSigFigs(ratOfNumber(x), figs)
  return scientificText(r.m, r.place)
}

/** "to the nearest hundredth", "to the nearest whole number". */
export function placesPhrase(places: number): string {
  if (places === 0) return 'to the nearest whole number'
  return `to the nearest ${sigFigPlaceName(-places).replace(/s$/, '')}`
}

/** For reading: "1,234,567", "−12,000.5". Four digits get a comma too. */
export function thousands(x: number | string): string {
  const text = String(x).replace(/^[-−]/, '−')
  const m = /^(−?)(\d+)(\.\d+)?$/.exec(text)
  if (!m) return text
  return `${m[1]}${m[2]!.replace(/\B(?=(\d{3})+$)/g, ',')}${m[3] ?? ''}`
}

/** The same for KaTeX, where a bare comma would open a gap. */
export function thousandsTex(x: number | string): string {
  return thousands(x).replace(/,/g, '{,}').replace('−', '-')
}

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

/** "1 meter", "43 meters", "0 meters"; an odd plural is given: plural(2, 'foot', 'feet'). */
export function plural(n: number | string, one: string, many = `${one}s`): string {
  const text = String(n)
  const single = text === '1' || text === '-1' || text === '−1'
  return `${pretty(text)} ${single ? one : many}`
}

/** "a" or "an" before a number, by its sound: an 8, an 11, an 18, an 80, a 1, a 43. */
export function article(n: number | string): 'a' | 'an' {
  const digits = String(n).replace(/,/g, '').split('.')[0]!
  if (/^8/.test(digits)) return 'an'
  // "eleven" and "eighteen" are said at the front only when the digits after them come in threes: 11, 11 000.
  return /^(?:11|18)(?:\d{3})*$/.test(digits) ? 'an' : 'a'
}

// ---------------------------------------------------------------------------
// Typed text to what she reads
// ---------------------------------------------------------------------------

const SUPER: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '-': '⁻', '+': '⁺', n: 'ⁿ', x: 'ˣ', t: 'ᵗ', k: 'ᵏ',
}

function raised(text: string): string | null {
  const s = text.replace(/\s+/g, '')
  return s !== '' && [...s].every((c) => c in SUPER) ? [...s].map((c) => SUPER[c]!).join('') : null
}

/** Typed math as plain text for reading: true minus signs, raised powers, √, π, ≤ and × 10ⁿ. */
export function pretty(text: string): string {
  return text
    .replace(/(\d\.?)\s*(?:[xX×*]\s*10\s*\^\s*\(?\s*([-+−]?\d+)\s*\)?|[eE]([-+−]?\d+))(?![\w.])/g, (whole: string, d: string, a?: string, b?: string) => {
      const up = raised((a ?? b ?? '').replace('−', '-').replace('+', ''))
      return up ? `${d} × 10${up}` : whole
    })
    .replace(/<=/g, '≤')
    .replace(/>=/g, '≥')
    .replace(/!=/g, '≠')
    .replace(/\+-/g, '±')
    .replace(/(?<![A-Za-z])-?inf(?:inity)?(?![A-Za-z])/g, (m) => (m.startsWith('-') ? '-∞' : '∞'))
    .replace(/theta/g, 'θ')
    .replace(/(?<![A-Za-z])pi(?![A-Za-z])/g, 'π')
    .replace(/cbrt(?=\()/g, '∛')
    .replace(/sqrt(?=\()/g, '√')
    .replace(/([√∛])\((\d+|[A-Za-z])\)(?!\^)/g, '$1$2')
    .replace(/\^\(([^()]*)\)/g, (whole: string, e: string) => raised(e.replace(/−/g, '-')) ?? whole)
    .replace(/\^([-−]?\d+|[nxtk](?![A-Za-z]))/g, (whole: string, e: string) => raised(e.replace(/−/g, '-')) ?? whole)
    .replace(/\((\d*π)\)\/(\d+)/g, '$1/$2')
    .replace(/\s*\*\s*/g, ' · ')
    .replace(/-/g, '−')
}

const RELATIONS: Record<string, string> = { '<=': '\\le ', '>=': '\\ge ', '!=': '\\ne ', '=': '=', '<': '<', '>': '>', '≤': '\\le ', '≥': '\\ge ', '≠': '\\ne ' }

/**
 * Typed math as KaTeX, without the dollar signs. It reads numbers, expressions, equations, inequalities, points and
 * vectors. Text it cannot read is a mistake in the lesson, so it throws.
 */
export function tex(text: string): string {
  const s = text.trim()
  const vector = /^[⟨<](.*)[⟩>]$/.exec(s)
  if (vector) return `\\langle ${topLevel(vector[1]!).map(tex).join(',\\ ')}\\rangle `
  const items = topLevel(s)
  if (items.length > 1) return items.map(tex).join(',\\ ')
  const inside = /^\((.*)\)$/.exec(s)
  if (inside && topLevel(inside[1]!).length > 1) return `(${topLevel(inside[1]!).map(tex).join(',\\ ')})`
  const sides = s.split(/(<=|>=|!=|=|<|>|≤|≥|≠)/)
  if (sides.length > 1) return sides.map((side, i) => (i % 2 ? RELATIONS[side]! : tex(side))).join('')
  if (/^[-−]?(?:∞|inf(?:inity)?)$/.test(s)) return /^[-−]/.test(s) ? '-\\infty ' : '\\infty '
  const power10 = /^([-−]?[\d.]+)\s*[xX×*]\s*10\s*\^\s*\(?\s*([-−]?\d+)\s*\)?$/.exec(s)
  if (power10) return `${power10[1]!.replace('−', '-')}\\times 10^{${power10[2]!.replace('−', '-')}}`
  const read = readExpr(s, { vars: null })
  if (!read.ok) throw new Error(`parts: tex() cannot read “${text}”: ${read.message}`)
  return exprTex(read.node)
}

/** Split at the commas that are not inside brackets. */
export function topLevel(text: string): string[] {
  const out: string[] = []
  let depth = 0
  let from = 0
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!
    if ('([{⟨'.includes(c)) depth++
    else if (')]}⟩'.includes(c)) depth--
    else if (c === ',' && depth === 0) {
      out.push(text.slice(from, i).trim())
      from = i + 1
    }
  }
  out.push(text.slice(from).trim())
  return out
}

/** The exact value of a typed numeral: "1.8e-5", "310.", "-22.0". Throws when it is not one. */
export function ratOfNumeral(text: string): Rat {
  return ratFromDec(sigFigDec(mustParseSigFig(text)))
}
