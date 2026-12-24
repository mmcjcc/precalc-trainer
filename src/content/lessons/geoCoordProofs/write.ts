/** Coordinates with letters in them: exact sums, differences and halves, how they are written, and the pictures. */
import { pretty, sum } from '@/content/parts/format'
import type { PartChoice, PartsFigure } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { PlotItem, XY } from '@/shared/plot'

/** Whole-number coefficients of a, b and c: [8, 2, 0] is 8a + 2b. */
export type Lin = readonly [number, number, number]
export type Pt = readonly [Lin, Lin]

export const ZERO: Lin = [0, 0, 0]
export const A = (n: number): Lin => [n, 0, 0]
export const B = (n: number): Lin => [0, n, 0]
export const C = (n: number): Lin => [0, 0, n]
export const plus = (p: Lin, q: Lin): Lin => [p[0] + q[0], p[1] + q[1], p[2] + q[2]]
export const times = (k: number, p: Lin): Lin => [k * p[0], k * p[1], k * p[2]]
export const minus = (p: Lin, q: Lin): Lin => plus(p, times(-1, q))
/** Only for even coefficients: the lesson never asks for a half of an odd one. */
export const half = (p: Lin): Lin => times(0.5, p)

/** "8a + 2b", which is also how KaTeX wants it. */
export const say = (p: Lin): string => sum([[p[0], 'a'], [p[1], 'b'], [p[2], 'c']])
/** A coordinate inside a calculation: 8a + 2b and −2b go in parentheses there. */
export const inside = (p: Lin): string => (/^-| /.test(say(p)) ? `(${say(p)})` : say(p))
/** (8a + 2b, 2c), typed and in KaTeX. */
export const pair = ([x, y]: Pt): string => `(${say(x)}, ${say(y)})`
export const pairTex = ([x, y]: Pt): string => `(${say(x)},\\ ${say(y)})`
/** A(0, 0) in KaTeX. */
export const named = (name: string, p: Pt): string => `$${name}${pairTex(p)}$`
/** "A, B and C" out of anything. */
export const listed = (items: readonly string[]): string => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`)

/** A choice is called by its value, so that its name says nothing about being right: "(8a+2b;2c)". */
export const idOf = (typed: string): string => typed.replace(/\s/g, '').replace(/,/g, ';')

/** The point as a choice, alone or at the end of a sentence. */
export const pointChoice = (p: Pt, before = ''): PartChoice => ({ id: idOf(pair(p)), text: `${before}$${pairTex(p)}$` })

/** "where a and b are positive numbers", for the letters that are used. */
export function positive(points: readonly Pt[]): string {
  const used = ['a', 'b', 'c'].filter((_, i) => points.some(([x, y]) => x[i] !== 0 || y[i] !== 0))
  return `where ${listed(used.map((v) => `$${v}$`))} ${used.length === 1 ? 'is a positive number' : 'are positive numbers'}`
}

// --- names ---------------------------------------------------------------------------------------------------

const RUNS = ['ABCD', 'DEFG', 'EFGH', 'JKLM', 'PQRS', 'RSTU', 'TUVW', 'WXYZ'] as const
/** Vertex names in order around the figure. */
export const pickNames = (rng: Rng, n: number): string[] => [...rng.pick(RUNS)].slice(0, n)
/** Names for midpoints, clear of the vertices. */
export const pickMiddles = (rng: Rng, taken: readonly string[]): [string, string] => {
  const [p, q] = rng.pick([['M', 'N'], ['X', 'Y'], ['P', 'Q'], ['H', 'K']].filter((two) => two.every((v) => !taken.includes(v))))
  return [p!, q!]
}

/** Different numbers from the list. */
export const pickDifferent = (rng: Rng, from: readonly number[], n: number): number[] => rng.shuffle(from).slice(0, n)
export const ANY = [2, 3, 4, 5, 6, 7, 8, 9, 10] as const
export const EVEN = [2, 4, 6, 8, 10] as const

// --- pictures ------------------------------------------------------------------------------------------------

/** The lengths a picture is drawn with. They stand for one choice of the letters, and nobody has to know which. */
export interface Drawn {
  across: number
  up: number
  shift: number
}
export const pickDrawn = (rng: Rng): Drawn => ({ across: rng.pick([7, 7.5, 8]), up: rng.pick([3.6, 4, 4.4]), shift: rng.pick([1.6, 1.9, 2.2]) })

export interface Corner {
  name: string
  at: XY
  /** What stands beside it after the name: its coordinates, or nothing. */
  coords?: Pt | '?'
}

const labelOf = ({ name, coords }: Corner): string => (coords === undefined ? name : coords === '?' ? `${name}(?, ?)` : pretty(`${name}${pair(coords)}`))

/** The outline on axes without numbers, with lines across it and extra points. */
export function onAxes(corners: readonly Corner[], ariaLabel: string, more: { across?: readonly [XY, XY][]; points?: readonly Corner[] } = {}): PartsFigure {
  const all = [...corners, ...(more.points ?? [])]
  const [xs, ys] = [all.map((p) => p.at[0]), all.map((p) => p.at[1])]
  const items: PlotItem[] = [
    ...corners.map((p, i): PlotItem => ({ kind: 'segment', from: p.at, to: corners[(i + 1) % corners.length]!.at })),
    ...(more.across ?? []).map(([from, to]): PlotItem => ({ kind: 'segment', from, to, color: 'teal' })),
    ...corners.map((p): PlotItem => ({ kind: 'point', at: p.at, label: labelOf(p) })),
    ...(more.points ?? []).map((p): PlotItem => ({ kind: 'point', at: p.at, color: 'teal', label: labelOf(p) })),
  ]
  return { kind: 'plot', spec: { x: [Math.min(0, ...xs) - 2.2, Math.max(...xs) + 2.6], y: [-1.5, Math.max(...ys) + 1.8], grid: 'none', items, ariaLabel } }
}
