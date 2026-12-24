/** mx.det: the determinant of a 2 × 2 matrix and what it says about the inverse, and of a 3 × 3 matrix along its first row. */
import { makePart, planOf } from '@/content/parts/build'
import { inBrackets, pretty } from '@/content/parts/format'
import type { Part, PartChoice, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { matrixCalc, oneLine, tiMath } from './calc'
import type { Whole } from './mx'
import { given } from './write'

export const YES_NO: readonly PartChoice[] = [{ id: 'yes', text: 'Yes' }, { id: 'no', text: 'No' }]

/** ad − bc. */
export const det2 = ([[a, b], [c, d]]: Whole2): number => a * d - b * c
export type Whole2 = readonly [readonly [number, number], readonly [number, number]]

/** "3(5) - (-2)(4) = 15 + 8", without the result. TeX. */
export function det2Tex([[a, b], [c, d]]: Whole2): string {
  const [down, up] = [a * d, b * c]
  return `(${a})(${d}) - (${b})(${c}) = ${down} - ${inBrackets(up)}`
}

/** The slips on ad − bc, as the determinant of several problems needs them. */
export const det2Slips = ([[a, b], [c, d]]: Whole2) =>
  [
    { id: 'mx_det_added', answer: `${a * d + b * c}`, witness: 'You added the two diagonal products.' },
    { id: 'mx_det_reversed', answer: `${b * c - a * d}`, witness: 'You started with the other diagonal, so the subtraction went the wrong way around.' },
  ] as const

/** Part a or b of a 2 × 2 problem: its determinant. */
export function detPart(id: string, A: Whole2): Part {
  return makePart(
    {
      id,
      label: 'Determinant',
      ask: 'Find the determinant of $A$.',
      kind: 'exact',
      answer: `${det2(A)}`,
      hint: 'A determinant is one number. It can be negative.',
      nudge: 'Two products, one for each diagonal. Which of them comes first, and what happens to the other?',
      ruleCard: 'mx-det2',
      reveal: [`$\\det A = ${det2Tex(A)} = ${det2(A)}$`],
      wrongNote: 'Work out the two diagonal products on their own first, with their signs. Then combine them.',
    },
    det2Slips(A),
  )
}

/** Whether A has an inverse, asked right after its determinant. */
export function inversePart(id: string, D: number): Part {
  return makePart(
    {
      id,
      label: 'Is there an inverse?',
      ask: 'Does $A$ have an inverse?',
      kind: 'choice',
      answer: D === 0 ? 'no' : 'yes',
      choices: [...YES_NO],
      layout: 'row',
      nudge: 'The inverse divides by the determinant. When can you divide by a number, and when not?',
      ruleCard: 'mx-singular',
      reveal: [D === 0 ? 'The determinant is zero, and the inverse would divide by it. So $A$ has no inverse.' : `The determinant is $${D}$, and you can divide by that. So $A$ has an inverse.`],
      wrongNote: 'Look at your determinant again. Would dividing by it work?',
    },
    [D === 0 && { id: 'mx_zero_det_invertible', answer: 'yes', witness: 'You said yes, although the determinant came out as zero.' }],
  )
}

export function twoDraft(A: Whole2): PartsDraft {
  const D = det2(A)
  return {
    title: 'A two by two determinant',
    prompt: 'Use the determinant to decide whether this matrix has an inverse.',
    display: given([['A', A]]),
    parts: [detPart('a', A), inversePart('b', D)],
    calc: detCalc(A, D),
    params: { a: A[0][0], b: A[0][1], c: A[1][0], d: A[1][1], D, variant: 'two by two' },
  }
}

const detCalc = (A: Whole, D: number) =>
  matrixCalc({ store: [{ slot: 'A', rows: A }], run: [{ title: 'The determinant', ti: `${tiMath('1:det(')} → [A] )`, ns: `det(${oneLine(A)})`, why: `The screen shows ${pretty(String(D))}.` }] })

export type Whole3 = readonly [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]]

/** What is left without the first row and one column. */
const under = (A: Whole3, column: number): Whole2 => {
  const [r2, r3] = [A[1], A[2]].map((row) => row.filter((_, j) => j !== column)) as [[number, number], [number, number]]
  return [r2, r3]
}

const MINORS = ['M₁₁', 'M₁₂', 'M₁₃'] as const

export function threeDraft(A: Whole3): PartsDraft {
  const blocks = [0, 1, 2].map((j) => under(A, j))
  const M = blocks.map(det2) as [number, number, number]
  const [a1, a2, a3] = A[0]
  const products = [a1 * M[0], a2 * M[1], a3 * M[2]] as const
  const D = products[0] - products[1] + products[2]
  const along = `${a1}(${M[0]}) - ${inBrackets(a2)}(${M[1]}) + ${inBrackets(a3)}(${M[2]})`
  return {
    title: 'A three by three determinant',
    prompt: 'Find the determinant of this matrix by expanding along its first row.',
    display: given([['A', A]]),
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Minors',
          ask: 'Find the minors that go with the three entries of the first row, from left to right.',
          kind: 'boxes',
          layout: 'row',
          boxes: MINORS.map((label, j) => ({ id: `m${j + 1}`, label, before: `$M_{1${j + 1}} =$` })),
          answer: M.join('; '),
          hint: 'Fill in every box. A minor is a plain determinant, without any extra sign.',
          nudge: 'Cover the row and the column of the entry with your fingers. What is left is a small matrix.',
          ruleCard: 'mx-det3',
          reveal: M.map((v, j) => `$M_{1${j + 1}} = ${det2Tex(blocks[j]!)} = ${v}$`),
          wrongNote: 'Check which four entries are left once the row and the column are covered. A minor is their determinant and nothing more: the signs plus, minus, plus come in the next step.',
        },
        [
          { id: 'mx_det_added', answer: blocks.map(([[a, b], [c, d]]) => a * d + b * c).join('; '), witness: 'You added the two diagonal products in each of the small determinants.' },
          { id: 'mx_det_reversed', answer: M.map((v) => 0 - v).join('; '), witness: 'You started each small determinant with the other diagonal, so every subtraction went the wrong way around.' },
        ],
      ),
      makePart(
        {
          id: 'b',
          label: 'Determinant',
          ask: 'Now put them together. What is the determinant of $A$?',
          kind: 'exact',
          answer: `${D}`,
          hint: 'A determinant is one number. It can be negative.',
          nudge: 'Each entry of the first row multiplies its own minor. What are the signs of the three terms?',
          ruleCard: 'mx-det3',
          reveal: [`$\\det A = ${along}$`, `$= ${products[0]} - ${inBrackets(products[1])} + ${inBrackets(products[2])} = ${D}$`],
          wrongNote: 'Write the three products on their own first: each entry of the first row times its minor. Then look at the sign in front of each.',
        },
        [{ id: 'mx_minor_sign', answer: `${products[0] + products[1] + products[2]}`, witness: 'You added all three products. One of the three terms has a sign of its own.' }],
      ),
    ],
    calc: detCalc(A, D),
    params: { first: A[0].join(' '), D, variant: 'three by three' },
  }
}

// --- the draw -------------------------------------------------------------------------------------------------

/** Every 2 × 2 matrix without a zero, with determinant zero and rows that are not simply the same or opposite. */
let singular: Whole2[] | null = null
export function singularOnes(): readonly Whole2[] {
  if (singular) return singular
  const values = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]
  singular = values.flatMap((a) => values.flatMap((b) => values.filter((c) => Math.abs(c) !== Math.abs(a) && Math.abs(a) !== Math.abs(b) && Number.isInteger((b * c) / a) && Math.abs((b * c) / a) <= 6).map((c): Whole2 => [[a, b], [c, (b * c) / a]])))
  return singular
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { regular: 25, singular: 20, three: 55 })
  if (plan === 'singular') return twoDraft(rng.pick(singularOnes()))
  const entry = (): number => rng.intExcept(-6, 6, [0])
  if (plan === 'regular') {
    const A: Whole2 = [[entry(), entry()], [entry(), entry()]]
    return det2(A) === 0 ? null : twoDraft(A)
  }
  const lower = (): number => (rng.chance(0.12) ? 0 : rng.intExcept(-5, 5, [0]))
  const top = (): number => rng.intExcept(-4, 4, [0])
  const A: Whole3 = [[top(), top(), top()], [lower(), lower(), lower()], [lower(), lower(), lower()]]
  const M = [0, 1, 2].map((j) => det2(under(A, j)))
  const D = A[0][0] * M[0]! - A[0][1] * M[1]! + A[0][2] * M[2]!
  return M[1] === 0 || D === 0 || M.filter((v) => v === 0).length > 1 || Math.abs(D) > 150 ? null : threeDraft(A)
}

export const DET: PartsTemplate = {
  id: 'mx.det',
  title: 'Determinants',
  description: 'Find the determinant of a 2 × 2 or a 3 × 3 matrix, and use it to tell whether there is an inverse.',
  draw,
}
