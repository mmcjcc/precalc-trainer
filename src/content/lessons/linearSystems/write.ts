/** How this lesson writes its equations, the elimination that several templates share, and its pictures. */
import { inBrackets, lcm, sum, tex, type Coeff } from '@/content/parts/format'
import type { PartsFigure } from '@/content/parts/types'
import { sampleFunction } from '@/engine/plot'
import type { PlotItem, XY } from '@/shared/plot'

/** a·(first letter) + b·(second letter) = c. */
export type Line = readonly [number, number, number]

/** Typed: "2x - 3y = 12". A letter whose coefficient is 0 is left out. */
export const equation = (coeffs: readonly Coeff[], letters: readonly string[], right: number | string): string => `${sum(coeffs.map((c, i) => [c, letters[i]!] as const))} = ${right}`

/** Typed math between dollar signs. */
export const show = (text: string): string => `$${tex(text).trim()}$`

export const pointText = (p: readonly (number | string)[]): string => `(${p.join(', ')})`

/** The second letter eliminated: multiply by `m1` and `m2`, then add (`s` = 1) or subtract (−1) to get `D`·(first letter) = `R`. */
export interface Elimination {
  m1: number
  m2: number
  s: 1 | -1
  D: number
  R: number
}

export function eliminate([a, b, c]: Line, [d, e, f]: Line): Elimination {
  const size = lcm(b, e)
  const [m1, m2] = [size / Math.abs(b), size / Math.abs(e)]
  const s = b * e > 0 ? -1 : 1
  return { m1, m2, s, D: m1 * a + s * m2 * d, R: m1 * c + s * m2 * f }
}

/**
 * The worked lines of an elimination: what is multiplied, and what adding or subtracting leaves (`left`, already TeX).
 * `written` types an equation from its numbers; `kind` tells two new equations from the ones in the problem.
 */
export function eliminationLines(e1: Line, e2: Line, written: (e: Line) => string, left: string, kind: '' | 'new ' = ''): string[] {
  const { multiplied, combine } = eliminationSteps(e1, e2, written, kind)
  return [...multiplied, `${combine}: $${left}$.`]
}

/** The same in two pieces: the line that multiplies (none when nothing has to be), and "Add the two equations". */
export function eliminationSteps(e1: Line, e2: Line, written: (e: Line) => string, kind: '' | 'new ' = ''): { multiplied: string[]; combine: string } {
  const { m1, m2, s } = eliminate(e1, e2)
  const by = (m: number, e: Line, which: string): string | null => (m === 1 ? null : `Multiply the ${which} ${kind}equation by $${m}$: ${show(written([m * e[0], m * e[1], m * e[2]]))}.`)
  const multiplied = [by(m1, e1, 'first'), by(m2, e2, 'second')].filter((t) => t !== null)
  const combine = s === 1 ? `Add the two ${kind}equations` : `Subtract the second ${kind}equation from the first`
  return { multiplied: multiplied.length > 0 ? [multiplied.join(' ')] : [], combine }
}

/** "2(3)" at the front of a computation: a coefficient of 1 or −1 is left out. TeX. */
export const times = (c: number, v: number): string => (c === 1 ? `${v}` : c === -1 ? `-${inBrackets(v)}` : `${c}(${v})`)

/** "y = -(-1) = 1": a computation and its value, which is left out where the computation is already the value. TeX. */
export const worked = (computation: string, value: number): string => (computation === String(value) ? computation : `${computation} = ${value}`)

/** The same as `times` behind another term, with its own sign in front: " - 3(-2)". TeX. */
export const plusTimes = (c: number, v: number): string => ` ${c < 0 ? '-' : '+'} ${Math.abs(c) === 1 ? inBrackets(v) : `${Math.abs(c)}(${v})`}`

// --- pictures -----------------------------------------------------------------------------------------------

/** A square window with whole-number edges that holds the origin and all of these points, with room for labels. */
export function windowAround(points: readonly XY[]): { x: [number, number]; y: [number, number] } {
  const range = (i: 0 | 1): [number, number] => [Math.min(0, ...points.map((p) => p[i])), Math.max(0, ...points.map((p) => p[i]))]
  const [x, y] = [range(0), range(1)]
  const side = Math.max(x[1] - x[0], y[1] - y[0])
  const span = Math.ceil(side + 2 * Math.max(1.5, 0.2 * side))
  const around = ([lo, hi]: [number, number]): [number, number] => {
    const from = Math.floor((lo + hi - span) / 2)
    return [from, from + span + 1]
  }
  return { x: around(x), y: around(y) }
}

export const plane = (window: { x: [number, number]; y: [number, number] }, items: PlotItem[], ariaLabel: string): PartsFigure => ({ kind: 'plot', spec: { ...window, items, ariaLabel } })

export const dot = (p: XY): PlotItem => ({ kind: 'point', at: p, color: 'coral', label: `(${p.join(', ')})`.replace(/-/g, '−') })

/**
 * y = ax² + bx + c inside the window. Only the stretch that the window shows is sampled: outside it a parabola is steep, and
 * following it there took most of the time a problem needs.
 */
export function parabolaItem([a, b, c]: readonly [number, number, number], window: { x: [number, number]; y: [number, number] }, color: 'navy' | 'teal'): PlotItem {
  const h = -b / (2 * a)
  const k = c + (a * h * h) + b * h
  const edge = a > 0 ? window.y[1] : window.y[0]
  const reach = 1.02 * Math.sqrt(Math.max(0, (edge - k) / a)) + 0.05
  return { kind: 'curve', pieces: sampleFunction((x) => a * x * x + b * x + c, window, { from: h - reach, to: h + reach, keep: [h], steps: 48 }), color }
}

/** The line a·x + b·y = c. */
export const lineItem = ([a, b, c]: Line, color: 'navy' | 'teal', dashed = false): PlotItem => ({ kind: 'line', through: [0, c / b], slope: -a / b, color, ...(dashed ? { dashed } : {}) })
