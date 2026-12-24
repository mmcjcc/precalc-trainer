/** How this lesson writes points, squares and equations of conics, and the pictures of them. */
import { conicCurve, conicPoints, type Conic, type PlotWindow } from '@/engine/plot'
import { inBrackets, radical, shift, signed, term, tex } from '@/content/parts/format'
import type { PartsFigure } from '@/content/parts/types'
import type { InkColor, PlotItem, XY } from '@/shared/plot'

/** The direction something runs or opens in: along x (left and right) or along y (up and down). */
export type Axis = 'x' | 'y'
export const otherAxis = (axis: Axis): Axis => (axis === 'x' ? 'y' : 'x')
/** A center or a vertex, in whole numbers. */
export type Pair = readonly [number, number]
export const acrossOrUp = (axis: Axis): string => (axis === 'x' ? 'left and right' : 'up and down')

// --- numbers and points, typed ----------------------------------------------------------------------------------

export const isSquare = (n: number): boolean => Number.isInteger(Math.sqrt(n))
/** √n, typed: "5", "2√3". */
export const root = (n: number): string => radical(1, n)
/** √n worked out: "\sqrt{25} = 5", "\sqrt{12} = 2\sqrt{3}", and only "\sqrt{7}" when nothing comes out. */
export const rootTex = (n: number): string => (root(n) === `√${n}` ? `\\sqrt{${n}}` : `\\sqrt{${n}} = ${tex(root(n))}`)

export const point = (x: number | string, y: number | string): string => `(${x}, ${y})`
export const pointTex = (text: string): string => tex(text).trim()

/** The coordinate `m`, moved by √square one way or the other: "6", "1 + √34", "-2√3". */
export function movedBy(m: number, sign: 1 | -1, square: number): string {
  if (isSquare(square)) return String(m + sign * Math.sqrt(square))
  if (m === 0) return radical(sign, square)
  return `${m} ${sign > 0 ? '+' : '-'} ${root(square)}`
}

/** The point at `center`, moved along `axis` by √square. */
function movedPoint([h, k]: Pair, axis: Axis, sign: 1 | -1, square: number): string {
  return axis === 'x' ? point(movedBy(h, sign, square), k) : point(h, movedBy(k, sign, square))
}

/** The two points √square away from the center along `axis`. */
export const twoPoints = (center: Pair, axis: Axis, square: number): string[] => [movedPoint(center, axis, 1, square), movedPoint(center, axis, -1, square)]
/** The same as one entry, for a slip. */
export const twoTyped = (center: Pair, axis: Axis, square: number): string => twoPoints(center, axis, square).join(', ')

/** "1 + 5 = 6 and 1 - 5 = -4", or how the radical is added, for a worked line. */
export function bothWays(m: number, square: number): string {
  if (!isSquare(square)) return `$${m} \\pm ${tex(root(square))}$`
  const d = Math.sqrt(square)
  return `$${m} + ${d} = ${m + d}$ and $${m} - ${d} = ${m - d}$`
}

/** A typed number in KaTeX, in brackets when it is negative (`tex` drops brackets it does not need). */
export const bracketTex = (d: string): string => (inBrackets(d) === d ? tex(d) : `(${tex(d)})`)
/** "m + d" worked out for one coordinate. */
export const plusTex = (m: number, d: string, total: string): string => `${m} + ${bracketTex(d)} = ${tex(total)}`

/** Where the two squared brackets are zero: the center or the vertex. */
export function readZeros([h, k]: Pair): string {
  if (h === 0 && k === 0) return 'Nothing is taken away from $x$ or from $y$, which means $h = 0$ and $k = 0$.'
  if (h !== 0 && k !== 0) return `$${shift('x', h)}$ is zero at $x = ${h}$, and $${shift('y', k)}$ is zero at $y = ${k}$.`
  const one = (v: Axis, by: number): string => (by === 0 ? `Nothing is taken away from $${v}$, which means $${v === 'x' ? 'h' : 'k'} = 0$.` : `The part $(${shift(v, by)})$ is zero at $${v} = ${by}$.`)
  return `${one('x', h)} ${one('y', k)}`
}
/** What she did when she read (−h, −k). With h or k zero, only one sign is printed. */
export const signsFlipped = ([h, k]: Pair): string =>
  h !== 0 && k !== 0
    ? 'You copied the signs beside x and y as they stand. The equation takes h and k away, so both signs turn around.'
    : 'You copied the sign inside the parentheses as it stands. The equation takes that number away, so its sign turns around.'

// --- equations, typed ---------------------------------------------------------------------------------------------

/** "(x - 2)^2", "y^2". */
export const squareOf = (v: Axis, by: number): string => (by === 0 ? `${v}^2` : `(${shift(v, by)})^2`)
/** "(y + 1)", "y". */
export const inOneBracket = (v: Axis, by: number): string => (by === 0 ? v : `(${shift(v, by)})`)

/** (x - h)^2/m + (y - k)^2/n = 1. */
export const ellipseText = ([h, k]: Pair, m: number | string, n: number | string): string => `${squareOf('x', h)}/${m} + ${squareOf('y', k)}/${n} = 1`

/** The square of the letter `first` over m, minus the other square over n. */
export function hyperbolaText([h, k]: Pair, first: Axis, m: number, n: number): string {
  const [x, y] = [squareOf('x', h), squareOf('y', k)]
  return first === 'x' ? `${x}/${m} - ${y}/${n} = 1` : `${y}/${m} - ${x}/${n} = 1`
}

/** (x - h)^2 = f(y - k) when the axis runs up and down, (y - k)^2 = f(x - h) when it runs left and right. */
export function parabolaText([h, k]: Pair, axis: Axis, f: number): string {
  return axis === 'y' ? `${squareOf('x', h)} = ${term(f, inOneBracket('y', k))}` : `${squareOf('y', k)} = ${term(f, inOneBracket('x', h))}`
}

/** Whether one of these answers is a number that stands in the problem anyway. The kit would turn such a draw away, only later. */
export const printedAlready = (answers: readonly number[], printed: readonly number[]): boolean => answers.some((a) => printed.some((p) => Math.abs(a) === Math.abs(p)))

/** Terms with their signs, in the order given. A zero is left out. */
export function written(terms: readonly (readonly [number, string])[]): string {
  const kept = terms.filter(([c]) => c !== 0)
  return kept.map(([c, rest], i) => (i === 0 ? term(c, rest) : signed(c, rest))).join('')
}

// --- pictures -------------------------------------------------------------------------------------------------------

/** A square window with whole-number edges that holds the origin and all of these points, with room for labels. */
export function windowAround(points: readonly XY[]): PlotWindow {
  const range = (i: 0 | 1): [number, number] => {
    const all = [0, ...points.map((p) => p[i])]
    return [Math.min(...all), Math.max(...all)]
  }
  const [x, y] = [range(0), range(1)]
  const side = Math.max(x[1] - x[0], y[1] - y[0])
  const span = Math.ceil(side + 2 * Math.max(1, 0.12 * side))
  const around = ([lo, hi]: [number, number]): [number, number] => {
    const from = Math.floor((lo + hi - span) / 2)
    return [from, from + span + 1]
  }
  return { x: around(x), y: around(y) }
}

export const dot = (at: XY, label?: string, color: InkColor = 'navy'): PlotItem => ({ kind: 'point', at, ...(label ? { label } : {}), color })
/** Two points the same distance d from the center along `axis`, the first one to the left or below: F₁ and F₂. Without a letter they are bare dots. */
export function twoDots([h, k]: Pair, axis: Axis, d: number, color: InkColor, letter?: string): PlotItem[] {
  return [-d, d].map((s, i) => dot(axis === 'x' ? [h + s, k] : [h, k + s], letter && `${letter}${i === 0 ? '₁' : '₂'}`, color))
}
export const dashed = (through: XY, slope: number | 'vertical', label?: string): PlotItem => ({ kind: 'line', through, slope, dashed: true, color: 'gray', ...(label ? { label } : {}) })
/** The directrix: across the axis of symmetry, at the given value of the other letter. */
export const directrixItem = (axis: Axis, at: number): PlotItem => (axis === 'y' ? dashed([0, at], 0, 'directrix') : dashed([at, 0], 'vertical', 'directrix'))

export function plane(items: PlotItem[], ariaLabel: string, window: PlotWindow): PartsFigure {
  return { kind: 'plot', spec: { x: [window.x[0], window.x[1]], y: [window.y[0], window.y[1]], items, ariaLabel } }
}

/** The points a window has to hold so that the whole curve, or enough of it, is on the picture. */
export function extent(c: Conic): XY[] {
  if (c.kind === 'circle') return [[c.center[0] - c.r, c.center[1] - c.r], [c.center[0] + c.r, c.center[1] + c.r]]
  const p = conicPoints(c)
  if (c.kind === 'ellipse') return [...p.vertices, ...p.covertices]
  if (c.kind === 'parabola') {
    const [x, y] = p.vertices[0]!
    const [w, up] = [3 * Math.abs(c.p), 2.25 * c.p]
    const ends: XY[] = c.axis === 'y' ? [[x - w, y + up], [x + w, y + up], [x, y - c.p]] : [[x + up, y - w], [x + up, y + w], [x - c.p, y]]
    return [...ends, ...p.foci]
  }
  // A square around the center, a little past the foci, shows both branches and how they lean on their asymptotes.
  const [x, y] = c.center
  const r = 1.15 * Math.hypot(c.a, c.b)
  return [[x - r, y - r], [x + r, y + r]]
}

export const curveItem = (c: Conic, window: PlotWindow): PlotItem => ({ kind: 'curve', pieces: conicCurve(c, window), color: 'coral' })
