/** How this lesson writes its vectors, and the pictures of them. */
import { inBrackets, radical, tex, vector } from '@/content/parts/format'
import type { PartsFigure } from '@/content/parts/types'
import type { PlotItem, PlotSpec, XY } from '@/shared/plot'

export type Pair = readonly [number, number]

export const dot = (u: Pair, v: Pair): number => u[0] * v[0] + u[1] * v[1]
/** Zero exactly when the two are parallel. */
export const cross = (u: Pair, v: Pair): number => u[0] * v[1] - u[1] * v[0]
export const squareOf = (v: Pair): number => dot(v, v)

export const degrees = (radians: number): number => (radians * 180) / Math.PI
export const radians = (deg: number): number => (deg * Math.PI) / 180
/** A direction as it is asked for here: from 0° up to, not including, 360°. */
export const turn = (deg: number): number => ((deg % 360) + 360) % 360

/** ⟨3, −4⟩ in KaTeX, from numbers or typed texts. */
export const vecTex = (v: readonly (number | string)[]): string => tex(vector(v)).trim()

/** 5i − 2j in KaTeX. */
export function unitVectorTex([a, b]: Pair): string {
  const term = (n: number, letter: string) => `${Math.abs(n) === 1 ? '' : Math.abs(n)}\\mathbf{${letter}}`
  return `${a < 0 ? '-' : ''}${term(a, 'i')} ${b < 0 ? '-' : '+'} ${term(b, 'j')}`
}

/** The magnitude of a vector whose components are typed texts, with the square under the root: "√((−2)² + 4²) = √20 = 2√5". */
export function magnitudeTex(name: string, components: readonly string[], square: number): string {
  const size = radical(1, square)
  const legs = components.map((c) => (/√/.test(c) ? `(${tex(c)})^2` : `${inBrackets(c)}^2`)).join(' + ')
  return `|${name}| = \\sqrt{${legs}} = \\sqrt{${square}}${size === `√${square}` ? '' : ` = ${tex(size)}`}`
}

// --- pictures -----------------------------------------------------------------------------------------------

export const ORIGIN: XY = [0, 0]

/** A square window with whole-number edges that holds the origin and all of these points, with room for labels. */
export function windowAround(points: readonly XY[]): { x: [number, number]; y: [number, number] } {
  const range = (i: 0 | 1): [number, number] => {
    const all = [0, ...points.map((p) => p[i])]
    return [Math.min(...all), Math.max(...all)]
  }
  const [x, y] = [range(0), range(1)]
  const side = Math.max(x[1] - x[0], y[1] - y[0])
  const span = Math.ceil(side + 2 * Math.max(1, 0.14 * side))
  const around = ([lo, hi]: [number, number]): [number, number] => {
    const from = Math.floor((lo + hi - span) / 2)
    return [from, from + span + 1]
  }
  return { x: around(x), y: around(y) }
}

export function plane(items: PlotItem[], ariaLabel: string, points: readonly XY[], more: Partial<PlotSpec> = {}): PartsFigure {
  return { kind: 'plot', spec: { ...windowAround(points), items, ariaLabel, ...more } }
}

export const arrow = (to: XY, label: string, color: 'navy' | 'teal' | 'coral' | 'gold' = 'navy', from: XY = ORIGIN): PlotItem => ({ kind: 'vector', from, to, label, color })
