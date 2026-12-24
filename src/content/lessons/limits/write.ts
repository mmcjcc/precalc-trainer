/** What the four problem types share: polynomials as lists of coefficients, limits in TeX, answers in words, pictures. */
import { sampleFunction } from '@/engine/plot'
import { makePart } from '@/content/parts/build'
import { poly, sum, tex } from '@/content/parts/format'
import type { AnswerWord, Part, PartsFigure, PartTrap } from '@/content/parts/types'
import type { PlotItem, XY } from '@/shared/plot'

// --- polynomials ----------------------------------------------------------------------------------------------------

/** Coefficients from the highest power down: x² − 4 is [1, 0, −4]. */
export type Poly = readonly number[]

export const valueAt = (p: Poly, x: number): number => p.reduce((v, c) => v * x + c, 0)
export const degree = (p: Poly): number => p.length - 1

export function times(p: Poly, q: Poly): number[] {
  const out = new Array<number>(p.length + q.length - 1).fill(0)
  p.forEach((a, i) => q.forEach((b, j) => (out[i + j]! += a * b)))
  return out
}

/** p ÷ (x − a), when it comes out even. */
export function divided(p: Poly, a: number): number[] {
  const out: number[] = []
  let carry = 0
  for (const c of p) out.push((carry = carry * a + c))
  if (out.pop() !== 0) throw new Error(`x = ${a} is not a zero of ${poly(p)}`)
  return out
}

/** The real zeros of a line or a quadratic, from left to right. */
export function zeros(p: Poly): number[] {
  if (p.length === 2) return [-p[1]! / p[0]! + 0]
  if (p.length !== 3) return []
  const [a, b, c] = p as [number, number, number]
  const under = b * b - 4 * a * c
  if (under < 0) return []
  return [...new Set([-1, 1].map((s) => (-b + s * Math.sqrt(under)) / (2 * a) + 0))].sort((m, n) => m - n)
}

/** Its terms as a book orders them: 3 − x rather than −x + 3, when there are only two and one of them is positive. */
function inOrder(p: Poly): { c: number; e: number }[] {
  const terms = p.map((c, i) => ({ c, e: p.length - 1 - i })).filter(({ c }) => c !== 0)
  return terms.length === 2 && terms[0]!.c < 0 && terms[1]!.c > 0 ? [terms[1]!, terms[0]!] : terms
}
export const polyText = (p: Poly, v = 'x'): string => sum(inOrder(p).map(({ c, e }) => [c, e === 0 ? '' : e === 1 ? v : `${v}^${e}`] as const))
export const polyTex = (p: Poly): string => tex(polyText(p))

/** A number for the middle of a calculation in TeX: (−3). */
export const paren = (n: number): string => (n < 0 ? `(${n})` : String(n))

/** The polynomial with a number put in, as TeX: 2 · 3² − 5 · 3 + 1. */
export function putIn(p: Poly, x: number): string {
  let out = ''
  inOrder(p).forEach(({ c, e }) => {
    const size = Math.abs(c)
    const factor = e === 0 ? '' : `${paren(x)}${e > 1 ? `^${e}` : ''}`
    // A first term 0 has no sign, and a first number needs no parentheses.
    if (out === '' && x === 0 && e > 0 && size === 1) {
      out = '0'
      return
    }
    const alone = out === '' && c === 1 && e === 1
    const body = e === 0 ? String(size) : alone ? String(x) : size === 1 ? factor : `${size}\\cdot ${factor}`
    out += out === '' ? (c < 0 ? `-${body}` : body) : ` ${c < 0 ? '-' : '+'} ${body}`
  })
  return out || '0'
}

/** The same worked out, one step at a time: 2 \cdot 3^2 - 5 = 18 - 5 = 13. */
export function evaluated(p: Poly, x: number): string {
  const terms = inOrder(p).map(({ c, e }) => c * x ** e).filter((v) => v !== 0)
  const sums = terms.map((v, i) => (i === 0 ? String(v) : `${v < 0 ? '-' : '+'} ${Math.abs(v)}`)).join(' ') || '0'
  return [putIn(p, x), sums, String(valueAt(p, x))].filter((t, i, all) => all.indexOf(t) === i).join(' = ')
}

/** Typed math as TeX with full-size fractions, for a line of its own size. */
export const large = (text: string): string => tex(text).replaceAll('\\frac', '\\dfrac')

/** A top over a bottom in TeX, full size. */
export const over = (top: string, bottom: string): string => `\\dfrac{${top}}{${bottom}}`

/** A number in a plain sentence, with a true minus sign. */
export const said = (n: number): string => String(n).replace('-', '−')

/** A value near the point as she would say it: 398, 16.6, 0.41, 0.01. */
export function about(v: number): string {
  const size = Math.abs(v)
  return String(Number(v.toFixed(size >= 20 ? 0 : size >= 1 ? 1 : 3)))
}

/** The same in TeX after "is", with "about" only where it is rounded. */
export const roughly = (v: number): string => `${Math.abs(Number(about(v)) - v) < 1e-9 ? '' : 'about '}$${about(v)}$`

/** "x − 3", "x + 3", "x": the factor that is zero at a. */
export const factorText = (a: number, v = 'x'): string => (a === 0 ? v : `${v} ${a > 0 ? '-' : '+'} ${Math.abs(a)}`)

// --- limits and words -----------------------------------------------------------------------------------------------

export type Side = 'left' | 'right' | 'both'

/** lim f(x) as x → `to`, in TeX. */
export function lim(to: number | '∞' | '-∞', side: Side = 'both', of = 'f(x)', v = 'x'): string {
  const target = to === '∞' ? '\\infty' : to === '-∞' ? '-\\infty' : `${to}${side === 'left' ? '^{-}' : side === 'right' ? '^{+}' : ''}`
  return `\\displaystyle\\lim_{${v}\\to ${target}} ${of}`
}

/** ∞ with this sign. */
export const infinite = (sign: number): AnswerWord => (sign > 0 ? '∞' : '-∞')
export const infTex = (sign: number): string => (sign > 0 ? '\\infty' : '-\\infty')

export const LIMIT_WORDS: AnswerWord[] = ['∞', '-∞', 'does not exist']
export const VALUE_WORDS: AnswerWord[] = ['undefined', '∞', '-∞']
const LIMIT_HINT = 'Type a number or a fraction like 43/2, or use a button.'

interface Asked {
  id: string
  label: string
  ask: string
  answer: string
  nudge: string
  ruleCard: string
  reveal: string[]
  wrongNote: string
}
type Slips = readonly (PartTrap | false | null | undefined)[]

/** A limit: a number, ∞, −∞ or "does not exist". The buttons are the same on every one. */
export const limitPart = (asked: Asked, slips: Slips = []): Part => makePart({ kind: 'exact', words: LIMIT_WORDS, hint: LIMIT_HINT, ...asked }, slips)
/** A value f(a): a number or "undefined". */
export const valuePart = (asked: Asked, slips: Slips = []): Part => makePart({ kind: 'exact', words: VALUE_WORDS, hint: LIMIT_HINT, ...asked }, slips)

/** A slip, unless what it gives is the answer of a part that is still to come: its message would give that one away. */
export const unlessLater = (slip: PartTrap, ...later: readonly string[]): PartTrap | false => !later.includes(slip.answer) && slip

/** The parts in the order asked, with their letters. */
export const lettered = (makers: readonly ((id: string) => Part)[]): Part[] => makers.map((make, i) => make(String.fromCharCode(97 + i)))

// --- pictures -------------------------------------------------------------------------------------------------------

export const dot = (at: XY, open = false): PlotItem => ({ kind: 'point', at, ...(open ? { open } : {}) })
export const upright = (x: number): PlotItem => ({ kind: 'line', through: [x, 0], slope: 'vertical', dashed: true, color: 'gray' })
const level = (y: number): PlotItem => ({ kind: 'line', through: [0, y], slope: 0, dashed: true, color: 'gray' })

/** A stretch of a curve: the whole width, or only up to `to` or from `from`. */
export interface Stretch {
  f: (x: number) => number
  from?: number
  to?: number
}

export interface Picture {
  stretches: Stretch[]
  /** The x the problem is about: the middle of the picture. */
  center: number
  /** How far the picture goes on each side of it. */
  reach?: number
  /** Dashed uprights, where the curve runs off. */
  poles?: number[]
  /** A dashed level line that the curve settles on. */
  settles?: number
  dots?: { at: XY; open?: boolean }[]
  ariaLabel: string
}

/** The graph for after the answers: a window that holds the dots and the ordinary part of the curve. */
export function picture({ stretches, center, reach = 5, poles = [], settles, dots = [], ariaLabel }: Picture): PartsFigure {
  const x: [number, number] = [center - reach, center + reach]
  const walls = poles.filter((p) => p > x[0] && p < x[1])
  const heights = stretches
    .flatMap(({ f, from = x[0], to = x[1] }) => Array.from({ length: 61 }, (_, i) => x[0] + (2 * reach * i) / 60).filter((t) => t >= from && t <= to).map(f))
    .filter(Number.isFinite)
    .sort((a, b) => a - b)
  const cut = walls.length > 0 ? 0.12 : 0.04
  const musts = [0, ...dots.map((d) => d.at[1]), ...(settles === undefined ? [] : [settles])]
  const lo = Math.min(...musts, heights[Math.floor(cut * (heights.length - 1))]!)
  const hi = Math.max(...musts, heights[Math.ceil((1 - cut) * (heights.length - 1))]!)
  const room = Math.max(1, 0.12 * (hi - lo))
  const y: [number, number] = [Math.floor(lo - room), Math.ceil(hi + room)]
  const pieces = stretches.flatMap(({ f, from, to }) => sampleFunction(f, { x, y }, { breaks: walls, ...(from === undefined ? {} : { from }), ...(to === undefined ? {} : { to }) }))
  return {
    kind: 'plot',
    spec: { x, y, square: false, items: [...walls.map(upright), ...(settles === undefined || settles === 0 ? [] : [level(settles)]), { kind: 'curve', pieces }, ...dots.map((d) => dot(d.at, d.open))], ariaLabel },
  }
}
