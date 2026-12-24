/** How this lesson writes its matrices. */
import type { Q } from '@/engine/trig/rational'
import { frac, tex } from '@/content/parts/format'
import type { PartBox } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { mxOf, type Mx, type Whole } from './mx'

/** Typed: "-7/3". */
export const entry = (v: Q): string => frac(v.n, v.d)

/** Every entry in order, as a grid of boxes stores it: "1; 2; 3; 4". */
export const boxesText = (A: Mx): string => A.flat().map(entry).join('; ')

/** A matrix in KaTeX from the TeX of its entries. */
export const gridTex = (rows: readonly (readonly string[])[], gap = ''): string => `\\begin{bmatrix}${rows.map((r) => r.join(' & ')).join(` \\\\${gap} `)}\\end{bmatrix}`

/** A matrix in KaTeX. Rows with fractions stand a little further apart. */
export const mxTex = (A: Mx): string => gridTex(A.map((r) => r.map((v) => tex(entry(v)))), A.flat().some((v) => v.d !== 1) ? '[0.4em]' : '')
export const wholeTex = (A: Whole): string => mxTex(mxOf(A))

/** The numbers of a system with a bar before the constants. */
export const augmentedTex = (A: Mx): string => `\\left[\\begin{array}{${'c'.repeat(A[0]!.length - 1)}|c}${A.map((r) => r.map((v) => tex(entry(v))).join(' & ')).join(' \\\\ ')}\\end{array}\\right]`

/** A determinant between bars. */
export const barsTex = (A: Whole): string => `\\begin{vmatrix}${A.map((r) => r.join(' & ')).join(' \\\\ ')}\\end{vmatrix}`

/** The given matrices: side by side while they are narrow, otherwise one under the other, so that they fit a phone. */
export function given(named: readonly (readonly [string, Whole])[]): string[] {
  const lines = named.map(([name, A]) => `${name} = ${wholeTex(A)}`)
  // Two matrices with two columns each are wider than the card of a 360 px phone.
  return named.reduce((sum, [, A]) => sum + A[0]!.length, 0) <= 3 ? [`$${lines.join(',\\quad ')}$`] : lines.map((l) => `$${l}$`)
}

const COUNT = ['one', 'two', 'three', 'four'] as const

/** Places in words: a digit in a label would count as a number she has been shown. No comma, since a reply lists several of them. */
export const gridBoxes = (rows: number, columns: number): PartBox[] =>
  Array.from({ length: rows * columns }, (_, i) => {
    const [r, c] = [Math.floor(i / columns), i % columns]
    return { id: `r${r + 1}c${c + 1}`, label: `row ${COUNT[r]!} column ${COUNT[c]!}` }
  })

/** The shape of a `boxes` part that is a matrix of this size. Spread it into the part. */
export const grid = (A: Mx): { kind: 'boxes'; layout: 'matrix'; matrix: [number, number]; boxes: PartBox[]; answer: string } => ({
  kind: 'boxes',
  layout: 'matrix',
  matrix: [A.length, A[0]!.length],
  boxes: gridBoxes(A.length, A[0]!.length),
  answer: boxesText(A),
})

export const sizeText = (rows: number, columns: number): string => `${rows} × ${columns}`

/** Whole entries up to `most`, one of them zero now and then. */
export function randomMatrix(rng: Rng, rows: number, columns: number, most: number, zero = 0.3): number[][] {
  const A = Array.from({ length: rows }, () => Array.from({ length: columns }, () => rng.intExcept(-most, most, [0])))
  if (rng.chance(zero)) A[rng.int(0, rows - 1)]![rng.int(0, columns - 1)] = 0
  return A
}
