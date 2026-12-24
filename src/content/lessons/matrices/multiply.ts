/** mx.multiply: whether a product exists, its size, and its entries. */
import { makePart, planOf } from '@/content/parts/build'
import type { PartChoice, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { matrixCalc, oneLine } from './calc'
import { mxEntrywise, mxMul, mxOf, mxSame, mxTurn, type Whole } from './mx'
import { boxesText, given, grid, mxTex, randomMatrix, sizeText } from './write'

const NOT_DEFINED: PartChoice = { id: 'none', text: 'Not defined' }

/**
 * The sizes offered. The two lists never change, and each of them holds more than one size that is right for some problem, so
 * the choices on their own do not give the answer away.
 */
export const SIZES = {
  wide: [[2, 2], [2, 3], [3, 3]],
  narrow: [[1, 2], [2, 1], [2, 2]],
} as const
export type SizeList = keyof typeof SIZES

const sizeId = (rows: number, columns: number): string => `${rows}x${columns}`

/** "2(5) - 3(-1)": a row of A along a column of B. */
const rowTimesColumn = (row: readonly number[], column: readonly number[]): string =>
  row.map((a, k) => (k === 0 ? `${a}` : ` ${a < 0 ? '-' : '+'} ${Math.abs(a)}`) + `(${column[k]!})`).join('')

const ORDINAL = ['first', 'second', 'third'] as const

export function multiplyDraft(a: Whole, b: Whole, list: SizeList): PartsDraft {
  const [A, B] = [mxOf(a), mxOf(b)]
  const [m, n, p, r] = [a.length, a[0]!.length, b.length, b[0]!.length]
  const defined = n === p
  const right = defined ? sizeId(m, r) : NOT_DEFINED.id
  const sizes = SIZES[list]
  const offered = (id: string): boolean => id === NOT_DEFINED.id || sizes.some(([i, j]) => sizeId(i, j) === id)
  const sameShape = m === p && n === r
  const size = makePart(
    {
      id: 'a',
      label: 'Size of AB',
      ask: 'What is the size of $AB$?',
      kind: 'choice',
      answer: right,
      choices: [...sizes.map(([i, j]): PartChoice => ({ id: sizeId(i, j), text: sizeText(i, j) })), NOT_DEFINED],
      layout: 'grid',
      nudge: 'Write the two sizes next to each other, rows first. Which two numbers have to agree, and which two are left?',
      ruleCard: 'mx-size',
      reveal: [
        defined
          ? `$A$ is ${sizeText(m, n)} and $B$ is ${sizeText(p, r)}. The two inner numbers agree, and the outer ones give the size: ${sizeText(m, r)}.`
          : `$A$ is ${sizeText(m, n)} and $B$ is ${sizeText(p, r)}. The two inner numbers, $${n}$ and $${p}$, are different, so $AB$ is not defined.`,
      ],
      wrongNote: 'Count the rows and the columns of each matrix again, and write both sizes with the rows first.',
    },
    [
      !defined && sameShape && { id: 'mx_size_same_shape', answer: sizeId(m, n), witness: 'You took the size that both matrices share. Equal sizes are what adding needs, not multiplying.' },
      defined && !sameShape && { id: 'mx_size_same_shape', answer: NOT_DEFINED.id, witness: 'You turned the product down, and the two sizes are indeed different. But equal sizes are what adding needs, not multiplying.' },
      offered(sizeId(n, p)) && { id: 'mx_size_inner', answer: sizeId(n, p), witness: 'You read the size from the two inner numbers.' },
      !defined && offered(sizeId(m, r)) && { id: 'mx_size_unchecked', answer: sizeId(m, r), witness: 'You took the two outer numbers without comparing the inner ones first.' },
    ],
  )
  const product = defined ? mxMul(A, B) : null
  const square = m === 2 && n === 2
  const both = square && r === 2
  const columnsOfB = turned(b)
  return {
    title: 'Multiply two matrices',
    prompt: 'Find the product $AB$ of these two matrices, if there is one.',
    display: given([['A', a], ['B', b]]),
    parts: [
      size,
      ...(product
        ? [
            makePart(
              {
                id: 'b',
                label: 'AB',
                ask: 'Find the entries of $AB$.',
                ...grid(product),
                hint: 'Fill in every box. Every entry is a whole number, and some can be negative.',
                nudge: 'Pick one box. Which row of the first matrix and which column of the second one meet there?',
                ruleCard: 'mx-product',
                reveal: [
                  ...a.map((row, i) => `The ${m === 1 ? 'only' : ORDINAL[i]!} row of $A$ gives ${columnsOfB.map((column, j) => `$${rowTimesColumn(row, column)} = ${product[i]![j]!.n}$`).join(columnsOfB.length > 2 ? ', ' : ' and ')}.`),
                  `$AB = ${mxTex(product)}$`,
                ],
                wrongNote: 'For each box, take one row of the first matrix and one column of the second, multiply in pairs, and add.',
              },
              [
                both && { id: 'mx_elementwise', answer: boxesText(mxEntrywise(A, B)), witness: 'You multiplied the entries that stand in the same place.' },
                both && { id: 'mx_order_reversed', answer: boxesText(mxMul(B, A)), witness: 'You worked out BA, with the rows of B and the columns of A.' },
                n === 2 && r === 2 && { id: 'mx_row_by_row', answer: boxesText(mxMul(A, mxTurn(B))), witness: 'You went along the rows of B, not down its columns.' },
                square && { id: 'mx_columns_used', answer: boxesText(mxMul(mxTurn(A), B)), witness: 'You went down the columns of A, not along its rows.' },
              ],
            ),
          ]
        : []),
    ],
    // One part or two: the count would say whether there is a product.
    countAfter: 'a',
    cards: ['mx-order'],
    calc: matrixCalc({
      store: [{ slot: 'A', rows: a }, { slot: 'B', rows: b }],
      run: [
        {
          title: 'Multiply them',
          ti: '[A] × [B]',
          ns: `${oneLine(a)}·${oneLine(b)}`,
          why: defined ? 'The screen shows the whole product.' : 'The screen shows an error about the dimensions (on the TI-84, ERR: DIMENSION MISMATCH), so there is no product in this order.',
          caution: 'Keep the order: [B] × [A] is another product.',
        },
      ],
    }),
    params: { m, n, p, r, variant: 'product' },
  }
}

const PLANS = {
  square: { a: [2, 2], b: [2, 2] },
  wideTall: { a: [2, 3], b: [3, 2] },
  tallWide: { a: [3, 2], b: [2, 3] },
  squareWide: { a: [2, 2], b: [2, 3] },
  column: { a: [2, 2], b: [2, 1] },
  rowSquare: { a: [1, 2], b: [2, 2] },
  sameWide: { a: [2, 3], b: [2, 3] },
  wideSquare: { a: [2, 3], b: [2, 2] },
  columnSquare: { a: [2, 1], b: [2, 2] },
} as const

const turned = (A: Whole): number[][] => A[0]!.map((_, j) => A.map((row) => row[j]!))
const repeats = (A: Whole): boolean => new Set(A.map(String)).size < A.length

function draw(rng: Rng, seed: number): PartsDraft | null {
  // The first two are one kind of problem: two square matrices, with one list of sizes or the other. Every size that is offered
  // is right for some plan, so none of them can be crossed out unread.
  const plan = planOf(seed, { square: 22, squareNarrow: 8, wideTall: 10, tallWide: 10, squareWide: 5, column: 15, rowSquare: 5, sameWide: 10, wideSquare: 8, columnSquare: 7 })
  const { a: [m, n], b: [p, r] } = PLANS[plan === 'squareNarrow' ? 'square' : plan]
  const [a, b] = [randomMatrix(rng, m, n, 5), randomMatrix(rng, p, r, 5)]
  // Two equal rows in A, or two equal columns in B, only say the same thing twice.
  if (repeats(a) || (r > 1 && repeats(turned(b)))) return null
  if (m === r && n === p && m === n && mxSame(mxMul(mxOf(a), mxOf(b)), mxMul(mxOf(b), mxOf(a)))) return null
  return multiplyDraft(a, b, ['squareNarrow', 'column', 'rowSquare', 'columnSquare'].includes(plan) ? 'narrow' : 'wide')
}

export const MULTIPLY: PartsTemplate = {
  id: 'mx.multiply',
  title: 'Multiply two matrices',
  description: 'Decide whether a product exists and what size it has, then find its entries.',
  draw,
}
