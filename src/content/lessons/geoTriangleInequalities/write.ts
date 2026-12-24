/** Letters, sides and angles: the writing that the problem types share. */
import { joinList, poly, tex } from '@/content/parts/format'

/** The vertices of a triangle, in the order of its name. */
export type Tri = readonly [string, string, string]

export const TRIANGLES: readonly Tri[] = ['ABC', 'DEF', 'GHJ', 'JKL', 'PQR', 'RST', 'UVW', 'KLM', 'LMN'].map((t) => [...t] as unknown as Tri)

const joined = (a: string, b: string): string => [a, b].sort().join('')
/** The side across from vertex i, and the one that touches it on the way around the name (A with AB, B with BC, C with CA). */
export const across = (t: Tri, i: number): string => joined(t[(i + 1) % 3]!, t[(i + 2) % 3]!)
export const beside = (t: Tri, i: number): string => joined(t[i]!, t[(i + 1) % 3]!)

export const triangle = (t: Tri): string => `\\triangle ${t.join('')}`
export const bar = (side: string): string => `\\overline{${side}}`
export const measure = (name: string): string => `m\\angle ${name}`
export const degrees = (n: number): string => `${n}^\\circ`
/** "$AB = 9$, $BC = 14$, and $AC = 11$" */
export const facts = (list: readonly string[]): string => joinList(list.map((f) => `$${f}$`))

/** ax + b */
export interface Lin {
  a: number
  b: number
}
export const lin = (a: number, b: number): Lin => ({ a, b })
export const at = (e: Lin, x: number): number => e.a * x + e.b
export const linText = (e: Lin): string => poly([e.a, e.b])
export const linTex = (e: Lin): string => tex(linText(e))

export const rad = (deg: number): number => (deg * Math.PI) / 180
export const deg = (r: number): number => (r * 180) / Math.PI

/** The six ways to put three things in order. */
export const ORDERS: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
]

export const SCALE_NOTE = 'The figure is not drawn to scale.'
export const SCALE_NOTE_AFTER = 'The figure is not drawn to scale. Once you have the answer, a true one takes its place.'
