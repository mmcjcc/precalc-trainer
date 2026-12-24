/** vec.combine: a multiple of one vector plus or minus a multiple of another. */
import { makePart } from '@/content/parts/build'
import { frac, vector, VECTOR_HINT } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { arrow, plane, unitVectorTex, vecTex, type Pair } from './write'

/** "2" in front of a name, nothing for 1, a half as a fraction. */
const inFront = (k: number, name: string): string => (k === 1 ? name : k === 0.5 ? `\\frac{1}{2}${name}` : `${k}${name}`)
const said = (k: number, name: string): string => (k === 1 ? name : k === 0.5 ? `½${name}` : `${k}${name}`)
const times = (k: number, v: Pair): Pair => [k * v[0], k * v[1]]
const written = (v: Pair): string[] => v.map((x) => (Number.isInteger(x) ? `${x}` : frac(2 * x, 2)))

/** mu + nv. `form` says how the prompt writes the two vectors. */
export function combineDraft(u: Pair, v: Pair, m: number, n: number, form: 'brackets' | 'ij'): PartsDraft {
  const minus = n < 0
  const sign = minus ? '-' : '+'
  const [mu, nv] = [times(m, u), times(Math.abs(n), v)]
  const result: Pair = minus ? [mu[0] - nv[0], mu[1] - nv[1]] : [mu[0] + nv[0], mu[1] + nv[1]]
  // The first multiple whose number is not 1 is the one to work out first.
  const first = m !== 1 ? { k: m, of: u, name: 'u', is: mu } : { k: Math.abs(n), of: v, name: 'v', is: nv }
  const whole = `${inFront(m, '\\vec{u}')} ${sign} ${inFront(Math.abs(n), '\\vec{v}')}`
  const show = form === 'ij' ? unitVectorTex : vecTex
  const multiple = inFront(first.k, `\\vec{${first.name}}`)
  return {
    title: 'Combine two vectors',
    prompt: `Let $\\vec{u} = ${show(u)}$ and $\\vec{v} = ${show(v)}$. Find $${whole}$.`,
    figures: [plane([arrow(u, 'u'), arrow(v, 'v', 'teal')], 'A coordinate plane with two arrows from the origin, one labelled u and one labelled v.', [u, v])],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'The multiple',
          ask: `First find $${multiple}$.`,
          kind: 'point',
          as: 'vector',
          answer: written(first.is),
          hint: VECTOR_HINT,
          nudge: 'A number in front of a vector stretches the whole vector, so it changes how far across it goes and how far up.',
          ruleCard: 'vec-combine',
          reveal: [`$${multiple} = ${inFront(first.k, vecTex(first.of))} = ${vecTex(written(first.is))}$`],
          wrongNote: 'Multiply each component by the number, one at a time, and watch the signs.',
        },
        [{ id: 'vec_scalar_one_component', answer: vector(written([first.is[0], first.of[1]])), witness: 'You multiplied only the first component. The second one is unchanged.' }],
      ),
      makePart(
        {
          id: 'b',
          label: 'The result',
          ask: `Now find $${whole}$.`,
          kind: 'point',
          as: 'vector',
          answer: written(result),
          hint: VECTOR_HINT,
          nudge: 'Work out both multiples, then put first components with first components and second with second.',
          ruleCard: 'vec-combine',
          reveal: [`$${whole} = ${vecTex(written(mu))} ${sign} ${vecTex(written(nv))} = ${vecTex(written(result))}$`],
          wrongNote: 'Check both multiples first, then combine one component at a time.',
          figureAfter: plane(
            [arrow(mu, said(m, 'u')), arrow(result, `${minus ? '−' : ''}${said(Math.abs(n), 'v')}`, 'teal', mu), arrow(result, 'result', 'coral')],
            'A coordinate plane with the two multiples drawn tip to tail from the origin, and the result as one arrow from the origin to the last tip.',
            [mu, result],
          ),
        },
        [
          minus && { id: 'vec_minus_one_component', answer: vector(written([result[0], mu[1] + nv[1]])), witness: 'The minus sign reached only the first component of the second vector. You added in the other one.' },
          { id: 'vec_scalar_dropped', answer: vector(written(minus ? [u[0] - v[0], u[1] - v[1]] : [u[0] + v[0], u[1] + v[1]])), witness: 'You combined u and v themselves, without the numbers in front of them.' },
        ],
      ),
    ],
    params: { u0: u[0], u1: u[1], v0: v[0], v1: v[1], m, n, form, variant: minus ? 'minus' : 'plus' },
  }
}

function draw(rng: Rng): PartsDraft | null {
  const m = rng.pick([1, 2, 3, 4, 0.5])
  const n = rng.int(1, 4) * (rng.chance(0.65) ? -1 : 1)
  const component = () => rng.intExcept(-6, 6, [0])
  const u: Pair = m === 0.5 ? [2 * rng.intExcept(-3, 3, [0]), 2 * rng.intExcept(-3, 3, [0])] : [component(), component()]
  const v: Pair = [component(), component()]
  const form = rng.chance(0.7) ? 'brackets' : 'ij'
  if (m === 1 && Math.abs(n) === 1) return null
  if (m * u[0] + n * v[0] === 0 && m * u[1] + n * v[1] === 0) return null
  return combineDraft(u, v, m, n, form)
}

export const COMBINE: PartsTemplate = {
  id: 'vec.combine',
  title: 'Combine two vectors',
  description: 'Multiply vectors by numbers, then add or subtract them component by component.',
  draw,
}
