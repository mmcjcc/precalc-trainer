/** Letters, expressions in x and lines: the writing and the arithmetic that the problem types share. */
import { frac, inBrackets, joinList, poly, reduced, shift, term, tex } from '@/content/parts/format'
import type { PartTrap } from '@/content/parts/types'
import { makeRng, mixSeed, type Rng } from '@/content/rng'

// --- letters ------------------------------------------------------------------------------------------------

/** A triangle with a point on (or a line through) one side: the vertex across from that side, the side's two ends, the point on it. */
export interface Names {
  apex: string
  left: string
  right: string
  foot: string
}

export const ABC: Names = { apex: 'A', left: 'B', right: 'C', foot: 'D' }

/** No I or O: those belong to the centers. No X, Y or Z beside the unknown x. */
const TRIANGLES = ['ABC', 'DEF', 'GHJ', 'JKL', 'PQR', 'RST', 'UVW', 'KLM', 'LMN'] as const
/** For every other point. The cards use A, B and C for vertices only, so no foot, midpoint or center has one of those names. */
const LETTERS = 'DEFHJKLMNPQRSTUVW'

/** The triangle's name with its letters in the usual order, whichever vertex the problem starts from. */
export const triangle = (n: Names): string => `\\triangle ${[n.apex, n.left, n.right].sort().join('')}`
export const triangleWords = (n: Names): string => `Triangle ${[n.apex, n.left, n.right].sort().join('')}`

/** Letters that no vertex uses, with the wanted one first when it is free. */
export function freeLetter(rng: Rng, taken: readonly string[], wanted?: string): string {
  if (wanted && !taken.includes(wanted)) return wanted
  return rng.pick([...LETTERS].filter((c) => !taken.includes(c)))
}

/** `not` lists letters that are another point on the part's card (M for a midpoint), so no vertex may have them. */
export function pickNames(rng: Rng, not = ''): Names {
  const [apex, a, b] = rng.shuffle([...rng.pick(TRIANGLES.filter((t) => ![...not].some((c) => t.includes(c))))]) as [string, string, string]
  const [left, right] = [a, b].sort() as [string, string]
  return { apex, left, right, foot: freeLetter(rng, [apex, left, right]) }
}

export const bar = (name: string): string => `\\overline{${name}}`
export const measure = (name: string): string => `m\\angle ${name}`

/** "A, B, and C" for facts that are math already. */
export const facts = (list: readonly string[]): string => joinList(list.map((f) => `$${f}$`))

/**
 * The x of a seed's problem. It comes from the seed and not from the try: small numbers fit more expressions, and an x drawn
 * again with every try would nearly always be a small one. Not 7, which an example in the catalog prints.
 */
export const pickX = (seed: number): number => makeRng(mixSeed(seed, 0x6b1d)).intExcept(5, 25, [7])

// --- expressions in x -----------------------------------------------------------------------------------------

/** ax + b */
export interface Lin {
  a: number
  b: number
}

export const lin = (a: number, b: number): Lin => ({ a, b })
export const at = (e: Lin, x: number): number => e.a * x + e.b
export const linText = (e: Lin): string => poly([e.a, e.b])
export const linTex = (e: Lin): string => tex(linText(e))
/** 3 · 6 + 5 */
export const putIn = (e: Lin, x: number): string => `${e.a === 1 ? '' : `${e.a} \\cdot `}${x} ${e.b < 0 ? '-' : '+'} ${Math.abs(e.b)}`
export const times = (k: number, e: Lin): Lin => lin(k * e.a, k * e.b)

/** x where the two are equal, as a fraction in lowest terms; null when no single x does it. */
export function meet(p: Lin, q: Lin): [number, number] | null {
  return p.a === q.a ? null : reduced(q.b - p.b, p.a - q.a)
}

/**
 * The sign slips of "p = q". Which side she collects on decides the sign of what comes out, so each slip has two values.
 * With a number alone on the right there is only one way to go.
 */
export function signSlips(p: Lin, q: Lin): PartTrap[] {
  const slip = (top: number, bottom: number, witness: string): PartTrap[] =>
    (q.a === 0 ? [top] : [top, -top]).map((n) => ({ id: 'term_across_sign', answer: frac(n, bottom), witness }))
  return [
    ...(p.a === q.a ? [] : slip(p.b + q.b, p.a - q.a, 'A number crossed the equals sign and kept its sign.')),
    ...(q.a === 0 ? [] : slip(q.b - p.b, p.a + q.a, 'A term with x crossed the equals sign and kept its sign.')),
  ]
}

/** The steps from "this = that" to x. */
export function solveSteps(p: Lin, q: Lin): string[] {
  const x = meet(p, q)
  if (!x) throw new Error('gts: no single x')
  const [big, small] = p.a > q.a ? [p, q] : [q, p]
  const [side, value] = [term(big.a - small.a, 'x'), small.b - big.b]
  const out = [`$${linTex(p)} = ${linTex(q)}$`]
  if (big.a - small.a !== 1) out.push(`$${side} = ${value}$`)
  out.push(`$x = ${tex(x[1] === 1 ? `${x[0]}` : `${x[0]}/${x[1]}`)}$`)
  return out
}

// --- lines on the grid ----------------------------------------------------------------------------------------

export type Spot = readonly [number, number]
/** Rise over run in lowest terms; null for a vertical line. Midpoints may have halves, so everything is doubled first. */
export type Slope = readonly [number, number] | null

export function slopeOf(p: Spot, q: Spot): Slope {
  return p[0] === q[0] ? null : reduced(2 * (q[1] - p[1]), 2 * (q[0] - p[0]))
}

export function perpendicular(m: Slope): Slope {
  if (!m) return [0, 1]
  return m[0] === 0 ? null : reduced(-m[1], m[0])
}

export const middle = (p: Spot, q: Spot): Spot => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]

/**
 * Where the line of the altitude from `a` meets the line through b and c, and which end of the side it lies beyond:
 * null when it lands on the side itself.
 */
export function footOf(a: Spot, b: Spot, c: Spot): { at: Spot; beyond: 'left' | 'right' | null } {
  const [run, rise] = [c[0] - b[0], c[1] - b[1]]
  const t = ((a[0] - b[0]) * run + (a[1] - b[1]) * rise) / (run * run + rise * rise)
  return { at: [b[0] + t * run, b[1] + t * rise], beyond: t < 0 ? 'left' : t > 1 ? 'right' : null }
}

export const spotText = (p: Spot): string => `(${p[0]}, ${p[1]})`
export const spotTex = (p: Spot): string => tex(spotText(p))

const intercept = ([n, d]: readonly [number, number], p: Spot): [number, number] => reduced(2 * (p[1] * d - n * p[0]), 2 * d)

/** The line through a point, typed: "y = -3x + 15", "x = -3". */
export function lineText(m: Slope, p: Spot): string {
  return m ? `y = ${poly([m, intercept(m, p)])}` : `x = ${frac(2 * p[0], 2)}`
}

export const interceptBottom = (m: Slope, p: Spot): number => (m ? intercept(m, p)[1] : 1)

/** y − 9 = −3(x − 2), or nothing for a line that is written down at once. */
export function pointSlope(m: Slope, p: Spot): string[] {
  if (!m || m[0] === 0) return []
  const inside = p[0] === 0 ? 'x' : `(${shift('x', p[0])})`
  return [`$${tex(`${shift('y', p[1])} = ${term(m, inside)}`)}$`]
}

/** (7 − 1)/(4 − 2), with parentheses around what is negative. */
export function slopeWork(p: Spot, q: Spot): string {
  return `\\dfrac{${q[1]} - ${inBrackets(p[1])}}{${q[0]} - ${inBrackets(p[0])}}`
}
