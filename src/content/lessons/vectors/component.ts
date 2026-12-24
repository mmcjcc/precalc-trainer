/** vec.component: from two points to the component form, the magnitude and the unit vector. */
import { makePart, planOf } from '@/content/parts/build'
import { frac, inBrackets, radical, tex, vector, VECTOR_HINT } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { sizeCalc } from './calc'
import { magnitudeTex, plane, squareOf, vecTex, type Pair } from './write'

/** The right triangles with whole sides whose legs fit on the plane, and every pair with a root left over. */
const WHOLE: readonly Pair[] = [[3, 4], [6, 8], [5, 12], [9, 12], [8, 15]]
const ROOTED: readonly Pair[] = pairsWithRoot()

function pairsWithRoot(): Pair[] {
  const out: Pair[] = []
  for (let a = 1; a <= 15; a++) {
    for (let b = a + 1; b <= 15; b++) {
      const root = /^(\d*)√(\d+)$/.exec(radical(1, a * a + b * b))
      if (root && Number(root[2]) <= 41) out.push([a, b])
    }
  }
  return out
}

export function componentDraft(P: Pair, Q: Pair): PartsDraft {
  const v: Pair = [Q[0] - P[0], Q[1] - P[1]]
  const [a, b] = v
  const square = squareOf(v)
  const size = radical(1, square)
  const unit = [radical(a, square, square), radical(b, square, square)]
  const points = [{ kind: 'point', at: P, label: 'P' }, { kind: 'point', at: Q, label: 'Q' }] as const
  const window = { x: [-10, 10] as [number, number], y: [-10, 10] as [number, number] }
  return {
    title: 'A vector between two points',
    prompt: `The vector $\\vec{v}$ starts at $P(${P.join(', ')})$ and ends at $Q(${Q.join(', ')})$.`,
    figures: [plane([{ kind: 'vector', from: P, to: Q, color: 'coral', label: 'v' }, ...points], 'A coordinate plane with an arrow, labelled v, from the point P to the point Q.', [], window)],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Component form',
          ask: 'Write $\\vec{v}$ in component form.',
          kind: 'point',
          as: 'vector',
          answer: [`${a}`, `${b}`],
          hint: VECTOR_HINT,
          nudge: 'How far across, and how far up, is it from the starting point to the ending point?',
          ruleCard: 'vec-component',
          reveal: [`$\\vec{v} = \\langle ${Q[0]} - ${inBrackets(P[0])},\\ ${Q[1]} - ${inBrackets(P[1])}\\rangle = ${vecTex(v)}$`],
          wrongNote: 'Subtract one coordinate at a time, and look again at which point the vector ends at.',
        },
        [{ id: 'geo_vector_reversed', answer: vector([-a, -b]), witness: 'You subtracted the ending point from the starting point. That vector runs from Q to P.' }],
      ),
      makePart(
        {
          id: 'b',
          label: 'Magnitude',
          ask: 'Find the magnitude $|\\vec{v}|$. Give the exact value.',
          kind: 'exact',
          answer: size,
          nudge: 'The components are the legs of a right triangle, and the vector is its hypotenuse.',
          ruleCard: 'vec-magnitude',
          reveal: [`$${magnitudeTex('\\vec{v}', [`${a}`, `${b}`], square)}$`],
          wrongNote: 'Square each component, add the squares, and think about what is left to do.',
        },
        [
          { id: 'geo_magnitude_no_root', answer: `${square}`, witness: 'You added the squares of the components. That is the square of the magnitude.' },
          { id: 'geo_magnitude_added', answer: `${Math.abs(a) + Math.abs(b)}`, witness: 'You added the components themselves. The vector goes straight across, not along both legs.' },
        ],
      ),
      makePart(
        {
          id: 'c',
          label: 'Unit vector',
          ask: 'Find the unit vector in the same direction as $\\vec{v}$. Give exact components.',
          kind: 'point',
          as: 'vector',
          answer: unit,
          hint: VECTOR_HINT,
          nudge: 'You want the same direction, but a length of one. What do you divide the vector by?',
          ruleCard: 'vec-unit',
          reveal: [`$\\dfrac{\\vec{v}}{|\\vec{v}|} = \\dfrac{1}{${tex(size)}}\\,${vecTex(v)} = ${vecTex(unit)}$`],
          wrongNote: 'Divide both components by the magnitude, then write each one in simplest form.',
        },
        [
          { id: 'vec_unit_times', answer: vector([radical(a, square), radical(b, square)]), witness: 'You multiplied by the length. That makes the vector longer, not one unit long.' },
          { id: 'vec_unit_square', answer: vector([frac(a, square), frac(b, square)]), witness: 'You divided by the square of the length. Divide by the length itself.' },
        ],
      ),
    ],
    calc: sizeCalc(a, b),
    params: { px: P[0], py: P[1], qx: Q[0], qy: Q[1], variant: Number.isInteger(Math.sqrt(square)) ? 'whole' : 'root' },
  }
}

function draw(rng: Rng, seed: number): PartsDraft {
  const legs = rng.shuffle(rng.pick(planOf(seed, { whole: 60, rooted: 40 }) === 'whole' ? WHOLE : ROOTED))
  const [a, b] = [legs[0]! * rng.sign(), legs[1]! * rng.sign()]
  const start = (d: number) => rng.int(Math.max(-9, -9 - d), Math.min(9, 9 - d))
  const P: Pair = [start(a), start(b)]
  return componentDraft(P, [P[0] + a, P[1] + b])
}

export const COMPONENT: PartsTemplate = {
  id: 'vec.component',
  title: 'Component form and the unit vector',
  description: 'From two points: the component form, the magnitude, and the vector one unit long in the same direction.',
  draw,
}
