/** What the problem types share: polynomials as coefficients, numbers put into them in TeX, questions, pictures. */
import { sampleFunction } from '@/engine/plot'
import { poly, sum, tex, type Coeff } from '@/content/parts/format'
import type { PartsFigure } from '@/content/parts/types'
import type { PlotItem, XY } from '@/shared/plot'

/** Coefficients from the highest power down: x² − 4 is [1, 0, −4]. */
export type Poly = readonly number[]

/** Free of the last-digit noise of 4.9 times something. */
export const tidy = (v: number): number => Number(v.toFixed(6)) + 0
export const valueAt = (p: Poly, x: number): number => tidy(p.reduce((v, c) => v * x + c, 0))

type Term = readonly [Coeff, string]

/** Terms as a book orders them: 3 − x rather than −x + 3, when there are only two and the first is negative. */
export function ordered(terms: readonly Term[]): string {
  const kept = terms.filter(([c]) => c !== 0)
  const [first, second] = kept as [readonly [number, string], readonly [number, string]]
  return sum(kept.length === 2 && first[0] < 0 && second[0] > 0 ? [second, first] : kept)
}

const power = (v: string, e: number): string => (e === 0 ? '' : e === 1 ? v : `${v}^${e}`)
export const polyText = (p: Poly, v = 'x'): string => ordered(p.map((c, i) => [c, power(v, p.length - 1 - i)] as const))
/** From the highest power down, whatever the signs: how a position s(t) is written. */
export const fallingText = (p: Poly, v = 't'): string => poly(p, v)

/** A top over a bottom in TeX, full size. */
export const over = (top: string, bottom: string): string => `\\dfrac{${top}}{${bottom}}`
/** Typed math as TeX with full-size fractions. */
export const large = (text: string): string => tex(text).replaceAll('\\frac', '\\dfrac')
/** A negative number in parentheses, for the middle of a line. */
export const paren = (n: number | string): string => (String(n).startsWith('-') ? `(${n})` : String(n))

interface PowerTerm {
  c: number
  e: number
}
/** The terms in the order the formula is printed in. */
function inOrder(p: Poly, falling: boolean): PowerTerm[] {
  const terms = p.map((c, i) => ({ c, e: p.length - 1 - i })).filter(({ c }) => c !== 0)
  return !falling && terms.length === 2 && terms[0]!.c < 0 && terms[1]!.c > 0 ? [terms[1]!, terms[0]!] : terms
}

const joined = (pieces: readonly { minus: boolean; text: string }[]): string => pieces.map(({ minus, text }, i) => (i === 0 ? (minus ? `-${text}` : text) : ` ${minus ? '-' : '+'} ${text}`)).join('')

/** The terms of a polynomial in h, each over h: h^2/h + 7h/h. */
export const eachOverH = (p: Poly): string => joined(inOrder(p, true).map(({ c, e }) => ({ minus: c < 0, text: over(`${Math.abs(c) === 1 ? '' : Math.abs(c)}h${e > 1 ? `^${e}` : ''}`, 'h') })))

/** The formula with something in place of its letter, as TeX: 3(2)^2 - 4(2) + 1, or 3(2 + h)^2 - 4(2 + h) + 1. */
export function putIn(p: Poly, inside: number | string, falling = false): string {
  return joined(
    inOrder(p, falling).map(({ c, e }) => {
      const size = Math.abs(c)
      // A plain number needs no parentheses when no factor stands in front of it: 2^2 + 3(2), 8 - 2.
      const bare = (c === 1 || (c === -1 && e === 1)) && typeof inside === 'number' && inside >= 0
      return { minus: c < 0, text: e === 0 ? String(size) : `${size === 1 ? '' : size}${bare ? inside : `(${inside})`}${e > 1 ? `^${e}` : ''}` }
    }),
  )
}

/** The same worked out one step at a time: 3(2)^2 - 4(2) + 1 = 12 - 8 + 1 = 5. */
export function evaluated(p: Poly, x: number, falling = false): string {
  const values = inOrder(p, falling)
    .map(({ c, e }) => tidy(c * x ** e))
    .filter((v) => v !== 0)
  const sums = joined(values.map((v) => ({ minus: v < 0, text: String(Math.abs(v)) }))) || '0'
  return [putIn(p, x, falling), sums, String(valueAt(p, x))].filter((t, i, all) => all.indexOf(t) === i).join(' = ')
}

const CHOOSE: readonly (readonly number[])[] = [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1]]

/** p(a + h) multiplied out and not yet collected: every term [coefficient, power of h]. */
export function multipliedOut(p: Poly, a: number): readonly Term[] {
  return inOrder(p, false).flatMap(({ c, e }) => CHOOSE[e]!.map((k, j) => [c * k * a ** (e - j), power('h', j)] as const)).filter(([c]) => c !== 0)
}

/** The same for p(x + h). */
export function multipliedOutX(p: Poly): readonly Term[] {
  return inOrder(p, false).flatMap(({ c, e }) => CHOOSE[e]!.map((k, j) => [c * k, `${power('x', e - j)}${power('h', j)}`] as const))
}

/** The coefficients of p(a + h) as a polynomial in h. */
export function around(p: Poly, a: number): number[] {
  const n = p.length - 1
  const out = new Array<number>(p.length).fill(0)
  p.forEach((c, i) => {
    const e = n - i
    CHOOSE[e]!.forEach((k, j) => (out[n - j]! += c * k * a ** (e - j)))
  })
  return out.map((c) => c + 0)
}

export const derivativeOf = (p: Poly): number[] => p.slice(0, -1).map((c, i) => c * (p.length - 1 - i) + 0)

/** (f(2 + h) − f(2))/h in TeX. */
export const quotientTex = (a: number | 'x' | 't', f = 'f'): string => over(`${f}(${a} + h) - ${f}(${a})`, 'h')

/** What to type in a formula box. The same on every problem, so it tells nothing about the answer. */
export const formulaHint = (letters: string): string => `Type a formula in ${letters}. Use ^ for a power, / for a fraction and sqrt( ) for a square root.`

// --- pictures -------------------------------------------------------------------------------------------------------

export interface Drawn {
  f: (x: number) => number
  /** Where the curve starts (a root) or breaks (a zero on the bottom). */
  start?: number
  pole?: number
}

export interface CurvePicture {
  curve: Drawn
  a: number
  /** A dashed line through the points at a and at this x. */
  secantTo?: number
  /** The slope of the tangent at a. */
  tangent?: number
  ariaLabel: string
}

/** The curve near a: the window is chosen from the heights close to the point, so that a steep curve still fills it. */
export function picture(p: CurvePicture): PartsFigure {
  const { curve: { f, start, pole }, a, secantTo } = p
  if (start !== undefined) return rootPicture(p, start)
  const x: [number, number] = [a - 4, a + 4]
  const near = Array.from({ length: 41 }, (_, i) => a - 1.7 + (i * 3.4) / 40)
    .filter((t) => pole === undefined || (t - pole) * (a - pole) > 0.4)
    .map(f)
  const heights = [...near, f(a), ...(secantTo === undefined ? [] : [f(secantTo)])]
  let [lo, hi] = [Math.min(...heights), Math.max(...heights)]
  // The x-axis comes into the picture when it is not far away.
  if (lo > 0 && lo < 1.2 * (hi - lo) + 3) lo = 0
  if (hi < 0 && -hi < 1.2 * (hi - lo) + 3) hi = 0
  const room = Math.max(1, 0.15 * (hi - lo))
  const y: [number, number] = [Math.floor(lo - room), Math.ceil(hi + room)]
  const pieces = sampleFunction(f, { x, y }, { steps: 64, ...(pole === undefined ? {} : { breaks: [pole] }) })
  return drawnIn(x, y, pieces, p)
}

/** A root from its beginning to well past the point. Close to the point it looks like a straight line. */
function rootPicture(p: CurvePicture, start: number): PartsFigure {
  const { f } = p.curve
  const far = p.secantTo ?? start + 4 * (p.a - start)
  const x: [number, number] = [start - 1, Math.ceil(far + 0.06 * (far - start))]
  const y: [number, number] = [-1, Math.ceil(f(far) + 1)]
  return drawnIn(x, y, sampleFunction(f, { x, y }, { steps: 96, from: start }), p)
}

function drawnIn(x: [number, number], y: [number, number], pieces: ReturnType<typeof sampleFunction>, { curve: { f }, a, secantTo, tangent, ariaLabel }: CurvePicture): PartsFigure {
  const at: XY = [a, f(a)]
  const items: PlotItem[] = [
    { kind: 'curve', pieces },
    ...(secantTo === undefined ? [] : [{ kind: 'line' as const, through: at, slope: (f(secantTo) - f(a)) / (secantTo - a), dashed: true, color: 'gray' as const }, { kind: 'point' as const, at: [secantTo, f(secantTo)] as const, color: 'gray' as const }]),
    ...(tangent === undefined ? [] : [{ kind: 'line' as const, through: at, slope: tangent, color: 'coral' as const }]),
    { kind: 'point', at, color: 'coral' },
  ]
  return { kind: 'plot', spec: { x, y, square: false, items, ariaLabel } }
}

/** A number in a plain sentence, with a true minus sign. */
export const said = (n: number | string): string => String(n).replace('-', '−')
