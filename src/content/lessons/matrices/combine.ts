/** mx.combine: a multiple of one matrix plus a multiple of another, and an equation whose unknown is a matrix. */
import { q, qDiv, Q1 } from '@/engine/trig/rational'
import { makePart, planOf } from '@/content/parts/build'
import { inBrackets, pretty, signed, term } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { matrixCalc, oneLine } from './calc'
import { mxAdd, mxOf, mxSame, mxScale, type Mx, type Whole } from './mx'
import { boxesText, given, grid, mxTex, randomMatrix } from './write'

const WHOLE_HINT = 'Fill in every box. Every entry is a whole number, and some can be negative.'

const plus = (m: number, A: Mx, n: number, B: Mx): Mx => mxAdd(mxScale(q(m), A), mxScale(q(n), B))

/** mA + nB. */
export function combineDraft(a: Whole, b: Whole, m: number, n: number): PartsDraft {
  const [A, B] = [mxOf(a), mxOf(b)]
  const answer = plus(m, A, n, B)
  const name = `${term(m, 'A')}${signed(n, 'B')}`
  const dropped = `${term(Math.sign(m), 'A')}${signed(Math.sign(n), 'B')}`
  const left = Math.abs(m) !== 1 && Math.abs(n) !== 1 ? 'numbers in front' : `number in front of ${Math.abs(m) !== 1 ? 'A' : 'B'}`
  const firstRowOf = (M: Mx, rest: Mx): Mx => [M[0]!, ...rest.slice(1)]
  // The number in front of A stops after the first row; when A has none, the number in front of B does.
  const oneRow = firstRowOf(answer, m === 1 ? plus(1, A, Math.sign(n), B) : plus(1, A, n, B))
  // Both numbers stop there: only the signs are left in the other rows.
  const oneRowBoth = firstRowOf(answer, plus(Math.sign(m), A, Math.sign(n), B))
  const flipped = plus(m, A, -n, B)
  const oneEntry: Mx = flipped.map((row, i) => row.map((v, j) => (i === 0 && j === 0 ? answer[0]![0]! : v)))
  const multiples = [m === 1 ? null : `$${term(m, 'A')} = ${mxTex(mxScale(q(m), A))}$`, Math.abs(n) === 1 ? null : `$${Math.abs(n)}B = ${mxTex(mxScale(q(Math.abs(n)), B))}$`].filter((t) => t !== null)
  const [topA, topB] = [m * a[0]![0]!, Math.abs(n) * b[0]![0]!]
  return {
    title: 'Combine two matrices',
    prompt: `Find $${name}$ for these two matrices.`,
    display: given([['A', a], ['B', b]]),
    parts: [
      makePart(
        {
          id: 'a',
          label: pretty(name),
          ...grid(answer),
          hint: WHOLE_HINT,
          nudge: 'Do the multiplying first. Which entries does a number in front of a matrix reach?',
          ruleCard: 'mx-combine',
          reveal: [
            `Multiply every entry: ${multiples.join(' and ')}.`,
            `${n < 0 ? 'Subtract' : 'Add'} entry by entry. In the top left corner, $${topA} ${n < 0 ? '-' : '+'} ${inBrackets(topB)} = ${topA + Math.sign(n) * topB}$. So $${name} = ${mxTex(answer)}$.`,
          ],
          wrongNote: 'Write out the two multiplied matrices first, then combine the entries that stand in the same place.',
        },
        [
          { id: 'mx_scalar_one_row', answer: boxesText(oneRow), witness: `Your first row is right. Below it, you used ${m === 1 ? 'B' : 'A'} without the ${m === -1 ? 'minus sign' : 'number'} in front of it.` },
          Math.abs(m) !== 1 && Math.abs(n) !== 1 && { id: 'mx_scalar_one_row', answer: boxesText(oneRowBoth), witness: 'Your first row is right. Below it, you used both matrices without the numbers in front of them.' },
          n < 0 && { id: 'mx_minus_one_entry', answer: boxesText(oneEntry), witness: 'You subtracted in the top left corner only. In all the other places you added.' },
          { id: 'mx_scalars_dropped', answer: boxesText(plus(Math.sign(m), A, Math.sign(n), B)), witness: `You worked out ${pretty(dropped)} and left out the ${left}.` },
        ],
      ),
    ],
    calc: matrixCalc({
      store: [{ slot: 'A', rows: a }, { slot: 'B', rows: b }],
      run: [
        {
          title: 'Combine them',
          ti: `${m < 0 ? '(−)' : ''}${Math.abs(m) === 1 ? '' : Math.abs(m)}[A] ${n < 0 ? '−' : '+'} ${Math.abs(n) === 1 ? '' : Math.abs(n)}[B]`,
          ns: `${m < 0 ? '−' : ''}${Math.abs(m) === 1 ? '' : `${Math.abs(m)}·`}${oneLine(a)}${n < 0 ? '−' : '+'}${Math.abs(n) === 1 ? '' : `${Math.abs(n)}·`}${oneLine(b)}`,
          why: 'The screen shows the whole matrix at once.',
        },
      ],
    }),
    params: { m, n, rows: a.length, columns: a[0]!.length, variant: 'combination' },
  }
}

/** kX + A = B. */
export function equationDraft(a: Whole, b: Whole, k: number): PartsDraft {
  const [A, B] = [mxOf(a), mxOf(b)]
  const over = qDiv(Q1, q(k))
  const difference = plus(1, B, -1, A)
  const X = mxScale(over, difference)
  return {
    title: 'Solve for a matrix',
    prompt: `Find the matrix $X$ that makes $${k}X + A = B$ true.`,
    display: given([['A', a], ['B', b]]),
    parts: [
      makePart(
        {
          id: 'a',
          label: 'X',
          ...grid(X),
          hint: WHOLE_HINT,
          nudge: 'How would you solve this if all three letters stood for numbers? The same steps work here.',
          ruleCard: 'mx-equation',
          reveal: [`Subtract $A$ from both sides: $${k}X = B - A = ${mxTex(difference)}$.`, `Divide every entry by $${k}$: $X = ${mxTex(X)}$.`],
          wrongNote: `Put your matrix back into ${k}X + A. The places where you do not get the entry of B need another look.`,
        },
        [
          { id: 'mx_equation_not_divided', answer: boxesText(difference), witness: `You found ${k}X and stopped there.` },
          { id: 'mx_equation_reversed', answer: boxesText(mxScale(q(-1), X)), witness: 'You subtracted B from A before you divided.' },
          { id: 'term_across_sign', answer: boxesText(mxScale(over, mxAdd(A, B))), witness: 'You moved A to the other side and added it there.' },
        ],
      ),
    ],
    calc: matrixCalc({
      store: [{ slot: 'A', rows: a }, { slot: 'B', rows: b }],
      run: [{ title: 'Undo the steps', ti: `(1 ÷ ${k})([B] − [A])`, ns: `(1/${k})·(${oneLine(b)}−${oneLine(a)})`, why: 'A matrix cannot stand on the left of a ÷ sign, so multiply by the fraction instead.' }],
    }),
    params: { k, rows: a.length, columns: a[0]!.length, variant: 'equation' },
  }
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { mixSquare: 45, mixWide: 30, solveSquare: 19, solveWide: 6 })
  const columns = plan === 'mixWide' || plan === 'solveWide' ? 3 : 2
  const a = randomMatrix(rng, 2, columns, 6)
  if (plan === 'mixSquare' || plan === 'mixWide') {
    const m = rng.int(1, 4) * (rng.chance(0.2) ? -1 : 1)
    const n = rng.int(1, 4) * (rng.chance(0.5) ? -1 : 1)
    const b = randomMatrix(rng, 2, columns, 6)
    return Math.abs(m) === 1 && Math.abs(n) === 1 ? null : combineDraft(a, b, m, n)
  }
  const k = rng.int(2, 3)
  const x = randomMatrix(rng, 2, columns, 6)
  const b = x.map((row, i) => row.map((v, j) => k * v + a[i]![j]!))
  return mxSame(mxOf(a), mxOf(x)) || b.flat().some((v) => Math.abs(v) > 20) ? null : equationDraft(a, b, k)
}

export const COMBINE: PartsTemplate = {
  id: 'mx.combine',
  title: 'Add, subtract, scale',
  description: 'Multiply matrices by numbers, add and subtract them, and solve an equation whose unknown is a matrix.',
  draw,
}
