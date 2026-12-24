/** mx.inverse: the determinant, whether there is an inverse, and the inverse itself. */
import { q, qDiv, Q1 } from '@/engine/trig/rational'
import { makePart, planOf } from '@/content/parts/build'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { matrixCalc, oneLine } from './calc'
import { det2, detPart, inversePart, singularOnes, type Whole2 } from './det'
import { mxInv, mxOf, mxScale, mxSwapped, type Mx } from './mx'
import { boxesText, given, grid, mxTex } from './write'

export function inverseDraft(A: Whole2): PartsDraft {
  const D = det2(A)
  const [[a, b], [c, d]] = A
  const M = mxOf(A)
  const inverse = mxInv(M)
  const over = (rows: Mx): Mx => mxScale(qDiv(Q1, q(D)), rows)
  const swapped = mxSwapped(M)
  return {
    title: 'The inverse of a matrix',
    prompt: 'Does this matrix have an inverse? If it does, find it.',
    display: given([['A', A]]),
    parts: [
      detPart('a', A),
      inversePart('b', D),
      ...(inverse
        ? [
            makePart(
              {
                id: 'c',
                label: 'Inverse of A',
                ask: 'Find $A^{-1}$.',
                ...grid(inverse),
                nudge: 'Two entries change places, two change their signs. Which are which, and what is still missing after that?',
                ruleCard: 'mx-inverse',
                reveal: [
                  D === 1
                    ? `Swap $${a}$ and $${d}$, and change the signs of $${b}$ and $${c}$. The determinant is one, so dividing by it changes nothing.`
                    : `Swap $${a}$ and $${d}$, change the signs of $${b}$ and $${c}$, and divide by the determinant: $A^{-1} = \\dfrac{1}{${D}}${mxTex(swapped)}$.`,
                  `$A^{-1} = ${mxTex(inverse)}$`,
                ],
                wrongNote: 'Multiply your matrix by A. The main diagonal has to give ones, and the other two places zeros.',
              },
              [
                D !== 1 && { id: 'mx_inverse_no_det', answer: boxesText(swapped), witness: D === -1 ? 'You swapped and changed the signs in the right places, but the determinant, or its minus sign, got left out.' : 'You swapped and changed the signs in the right places, and stopped before the determinant came in.' },
                { id: 'mx_inverse_times_det', answer: boxesText(mxScale(q(D), swapped)), witness: 'You swapped and changed the signs in the right places, and then multiplied by the determinant.' },
                { id: 'mx_inverse_not_swapped', answer: boxesText(over(mxOf([[a, -b], [-c, d]]))), witness: 'You changed the signs on one diagonal, but left the entries of the main diagonal where they were.' },
                {
                  id: 'mx_inverse_wrong_signs',
                  answer: boxesText(over(mxOf([[-d, b], [c, -a]]))),
                  // With a negative determinant, dividing by it without its minus sign gives the very same matrix.
                  witness:
                    D < 0
                      ? 'One of two things happened: you changed the signs of the two entries that you swapped, and not of the other two, or you divided by the determinant without its minus sign.'
                      : 'You changed the signs of the two entries that you swapped, and kept the signs of the other two.',
                },
                { id: 'mx_inverse_entries', answer: boxesText(M.map((row) => row.map((v) => qDiv(Q1, v)))), witness: 'You took one over each entry on its own.' },
              ],
            ),
          ]
        : []),
    ],
    // Two parts or three: the count would say whether there is an inverse.
    countAfter: 'b',
    calc: matrixCalc({
      store: [{ slot: 'A', rows: A }],
      run: [
        inverse
          ? { title: 'The inverse', ti: '[A] x⁻¹ → MATH → 1:▸Frac', ns: `${oneLine(A)}^(−1)`, why: 'The power −1 works on a whole matrix, and the entries come out as fractions.' }
          : { title: 'The inverse', ti: '[A] x⁻¹', ns: `${oneLine(A)}^(−1)`, why: 'The screen shows an error about a singular matrix (on the TI-84, ERR: SINGULAR MATRIX). That is how the calculator says that the determinant is zero.' },
      ],
    }),
    params: { a, b, c, d, D, variant: 'inverse' },
  }
}

// --- the draw -------------------------------------------------------------------------------------------------

const SIZES = [1, 2, 3, 4, 5, 6, 10]

/** Every matrix that fits, by determinant: none has a zero, and neither its determinant nor a slip on it is one of its own entries. */
let byDet: Map<number, Whole2[]> | null = null
function invertible(): Map<number, Whole2[]> {
  if (byDet) return byDet
  const found = new Map<number, Whole2[]>()
  const values = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]
  for (const a of values)
    for (const b of values)
      for (const c of values)
        for (const d of values) {
          const D = a * d - b * c
          if (a === d || b === -c || !SIZES.includes(Math.abs(D)) || [D, -D, a * d + b * c].some((v) => [a, b, c, d].includes(v))) continue
          found.set(D, [...(found.get(D) ?? []), [[a, b], [c, d]]])
        }
  byDet = found
  return found
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  if (planOf(seed, { yes: 80, no: 20 }) === 'no') return inverseDraft(rng.pick(singularOnes()))
  const D = rng.pick(SIZES) * (rng.chance(0.35) ? -1 : 1)
  // A minus sign in every entry is hard on the eyes and teaches nothing more.
  const fit = (invertible().get(D) ?? []).filter((A) => A.flat().filter((v) => v < 0).length <= 2)
  return fit.length === 0 ? null : inverseDraft(rng.pick(fit))
}

export const INVERSE: PartsTemplate = {
  id: 'mx.inverse',
  title: 'The inverse of a 2 × 2 matrix',
  description: 'Use the determinant to tell whether there is an inverse, and find it.',
  draw,
}
