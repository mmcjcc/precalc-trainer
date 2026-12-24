/** vec.dot: the angle between two vectors, an unknown component, and perpendicular or parallel. */
import { makePart, planOf, rounded, roundedSlip } from '@/content/parts/build'
import { fixed, frac, gcd, inBrackets, radical, ROUNDED_DEGREES_HINT, signed, term, tex } from '@/content/parts/format'
import type { Part, PartChoice, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { betweenCalc } from './calc'
import { arrow, cross, degrees, dot, plane, squareOf, vecTex, type Pair } from './write'

const TENTH = { places: 1 } as const

const pairPrompt = (u: Pair, v: Pair): string => `Let $\\vec{u} = ${vecTex(u)}$ and $\\vec{v} = ${vecTex(v)}$.`

const productTex = (u: Pair, v: Pair): string => `${inBrackets(u[0])}\\cdot${inBrackets(v[0])} + ${inBrackets(u[1])}\\cdot${inBrackets(v[1])}`

/** Part a of two of the variants, and of vec.project. */
export function dotPart(u: Pair, v: Pair): Part {
  return makePart(
    {
      id: 'a',
      label: 'Dot product',
      ask: 'Find $\\vec{u} \\cdot \\vec{v}$.',
      kind: 'exact',
      answer: `${dot(u, v)}`,
      hint: 'A dot product is one number, not a vector.',
      nudge: 'Which component of the second vector goes with the first component of the first?',
      ruleCard: 'vec-dot',
      reveal: [`$\\vec{u} \\cdot \\vec{v} = ${productTex(u, v)} = ${u[0] * v[0]}${signed(u[1] * v[1])} = ${dot(u, v)}$`],
      wrongNote: 'Multiply first with first and second with second, keep the signs, then add the two products.',
    },
    [
      { id: 'vec_dot_cross', answer: `${u[0] * v[1] + u[1] * v[0]}`, witness: 'You multiplied each first component by the other vector’s second one. Matching components go together.' },
      { id: 'vec_dot_sign_lost', answer: `${Math.abs(u[0] * v[0]) + Math.abs(u[1] * v[1])}`, witness: 'You dropped a minus sign. The product of a positive and a negative number is negative.' },
    ],
  )
}

/** The dot product, then the angle between the two. */
export function betweenDraft(u: Pair, v: Pair): PartsDraft {
  const product = dot(u, v)
  const [uu, vv] = [squareOf(u), squareOf(v)]
  const cosine = product / Math.sqrt(uu * vv)
  const theta = degrees(Math.acos(cosine))
  const sizes = [uu, vv].map((s) => tex(radical(1, s)))
  return {
    title: 'The angle between two vectors',
    prompt: pairPrompt(u, v),
    figures: [plane([arrow(u, 'u'), arrow(v, 'v', 'teal')], 'A coordinate plane with two arrows from the origin, one labelled u and one labelled v.', [u, v])],
    parts: [
      dotPart(u, v),
      makePart(
        {
          id: 'b',
          label: 'Angle',
          ask: 'Find the angle between $\\vec{u}$ and $\\vec{v}$. Round to the nearest tenth of a degree.',
          ...rounded(theta, TENTH),
          angle: 'deg',
          unit: '°',
          hint: ROUNDED_DEGREES_HINT,
          nudge: 'The dot product is the two magnitudes times one more thing. What does that one depend on?',
          ruleCard: 'vec-angle',
          reveal: [`$\\cos\\theta = \\dfrac{\\vec{u} \\cdot \\vec{v}}{|\\vec{u}||\\vec{v}|} = \\dfrac{${product}}{${sizes[0]} \\cdot ${sizes[1]}}$`, `$\\theta \\approx ${fixed(theta, 1)}^\\circ$`],
          wrongNote: 'Divide the dot product by both magnitudes, then use the inverse cosine in DEGREE mode.',
        },
        [
          { id: 'vec_angle_unrooted', ...roundedSlip(degrees(Math.acos(product / (uu * vv))), TENTH), witness: 'You divided by the squares of the magnitudes. Take the two square roots first.' },
          product < 0 && { id: 'vec_angle_supplement', ...roundedSlip(180 - theta, TENTH), witness: 'You dropped the minus sign of the dot product. A negative one means the angle is wider than a right angle.' },
          { id: 'trig_radian_mode', ...roundedSlip(Math.acos(cosine), TENTH), witness: 'That is the angle in radians. The calculator was in RADIAN mode.' },
        ],
      ),
    ],
    calc: betweenCalc(product, uu, vv, theta),
    params: { u0: u[0], u1: u[1], v0: v[0], v1: v[1], variant: 'angle' },
  }
}

// --- an unknown component ---------------------------------------------------------------------------------------

export type Relation = 'perpendicular' | 'parallel'

const FACTS: readonly PartChoice[] = [
  { id: 'zero', text: 'The dot product is zero' },
  { id: 'ratio', text: 'The components are in the same ratio' },
  { id: 'equal', text: 'The lengths are equal' },
]

export interface Unknown {
  relation: Relation
  /** The vector with k: where k stands, and its other component. */
  at: 0 | 1
  other: number
  whole: Pair
  /** The vector with k is written first. */
  first: boolean
  /** The order of the three facts on screen. */
  facts: readonly PartChoice[]
}

export function unknownDraft({ relation, at, other, whole, first, facts }: Unknown): PartsDraft {
  // k stands across from q; the known component beside it stands across from r.
  const [q, r] = at === 0 ? [whole[0], whole[1]] : [whole[1], whole[0]]
  const perpendicular: [number, number] = [-other * r, q]
  const parallel: [number, number] = [other * q, r]
  const k = relation === 'perpendicular' ? perpendicular : parallel
  const answer = frac(...k)
  const withK = `\\langle ${at === 0 ? `k,\\ ${other}` : `${other},\\ k`}\\rangle`
  const both = first ? [withK, vecTex(whole)] : [vecTex(whole), withK]
  const right = relation === 'perpendicular' ? 'zero' : 'ratio'
  const swapped = relation === 'perpendicular' ? 'You used the test for parallel vectors.' : 'You used the test for perpendicular vectors.'
  return {
    title: 'Find the missing component',
    prompt: `The vectors $${both[0]}$ and $${both[1]}$ are ${relation}.`,
    parts: [
      makePart(
        {
          id: 'a',
          label: 'The condition',
          ask: `Which fact does the word “${relation}” give you?`,
          kind: 'choice',
          answer: right,
          choices: [...facts],
          nudge: 'Picture the two arrows. One of these facts is about a right angle, and one is about pointing along the same line.',
          ruleCard: 'vec-orthogonal',
          reveal: [relation === 'perpendicular' ? 'Perpendicular vectors have a dot product of zero.' : 'Parallel vectors have components in the same ratio.'],
          wrongNote: 'Vectors of the same length can point anywhere. Think about directions.',
        },
        [{ id: 'vec_perp_as_parallel', answer: relation === 'perpendicular' ? 'ratio' : 'zero', witness: swapped }],
      ),
      makePart(
        {
          id: 'b',
          label: 'Value of k',
          ask: 'Find $k$.',
          kind: 'exact',
          answer,
          hint: 'Type a whole number or a fraction like 43/2.',
          nudge: 'Write the fact from the first part as an equation with k in it, then solve it.',
          ruleCard: 'vec-orthogonal',
          reveal:
            relation === 'perpendicular'
              ? [`$${term(q, 'k')}${signed(other * r)} = 0$`, `$k = ${tex(answer)}$`]
              : [`$\\dfrac{k}{${q}} = \\dfrac{${other}}{${r}}$`, `$k = ${tex(answer)}$`],
          wrongNote: 'Check which components belong together, then check the signs as you solve for k.',
        },
        [
          relation === 'perpendicular' && { id: 'vec_perp_sign', answer: frac(-k[0], k[1]), witness: 'The size is right, but a sign was lost on the way. Put your k back in and see whether the dot product is zero.' },
          { id: 'vec_perp_as_parallel', answer: frac(...(relation === 'perpendicular' ? parallel : perpendicular)), witness: swapped },
        ],
      ),
    ],
    params: { at, other, w0: whole[0], w1: whole[1], relation, variant: `find k, ${relation}` },
  }
}

// --- perpendicular, parallel or neither ----------------------------------------------------------------------------

const RELATIONS: readonly PartChoice[] = [
  { id: 'perpendicular', text: 'Perpendicular (orthogonal)' },
  { id: 'parallel', text: 'Parallel' },
  { id: 'neither', text: 'Neither one' },
]

export function relationDraft(u: Pair, v: Pair): PartsDraft {
  const product = dot(u, v)
  const is = product === 0 ? 'perpendicular' : cross(u, v) === 0 ? 'parallel' : 'neither'
  const ratio = (i: 0 | 1): string => tex(frac(v[i], u[i]))
  return {
    title: 'Perpendicular, parallel or neither',
    prompt: `${pairPrompt(u, v)} Are the two vectors perpendicular, parallel or neither?`,
    parts: [
      dotPart(u, v),
      makePart(
        {
          id: 'b',
          label: 'Relation',
          ask: 'Are the two vectors parallel, perpendicular, or neither?',
          kind: 'choice',
          answer: is,
          choices: [...RELATIONS],
          nudge: 'The dot product settles one of these. For another, compare the two vectors component by component.',
          ruleCard: 'vec-orthogonal',
          reveal:
            is === 'perpendicular'
              ? ['The dot product is zero, so the vectors are perpendicular.']
              : [`The dot product is not zero. Going from $\\vec{u}$ to $\\vec{v}$, the first component is multiplied by $${ratio(0)}$ and the second by $${ratio(1)}$.`, is === 'parallel' ? 'Those are the same number, so the vectors are parallel.' : 'Those are different numbers, so the vectors are neither parallel nor perpendicular.'],
          wrongNote: 'Use both tests: is the dot product zero, and are the components in the same ratio?',
          figureAfter: plane([arrow(u, 'u'), arrow(v, 'v', 'teal')], 'A coordinate plane with two arrows from the origin, one labelled u and one labelled v.', [u, v]),
        },
        [
          is === 'perpendicular' && { id: 'vec_perp_as_parallel', answer: 'parallel', witness: 'You mixed up the two tests. A dot product of zero means one of them, and the same ratio means the other.' },
          is === 'parallel' && { id: 'vec_perp_as_parallel', answer: 'perpendicular', witness: 'You mixed up the two tests. A dot product of zero means one of them, and the same ratio means the other.' },
        ],
      ),
    ],
    params: { u0: u[0], u1: u[1], v0: v[0], v1: v[1], variant: is },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

const component = (rng: Rng, most: number): number => rng.intExcept(-most, most, [0])

function drawRelation(rng: Rng, is: Relation | 'neither'): PartsDraft | null {
  const base: Pair = [component(rng, 6), component(rng, 6)]
  if (is === 'neither') {
    const v: Pair = [component(rng, 9), component(rng, 9)]
    return dot(base, v) === 0 || cross(base, v) === 0 ? null : relationDraft(base, v)
  }
  const g = gcd(base[0], base[1])
  const small: Pair = [base[0] / g, base[1] / g]
  const partner: Pair = is === 'perpendicular' ? [-small[1], small[0]] : small
  const [m, n] = [component(rng, 4), component(rng, 4)]
  if (is === 'parallel' && Math.abs(m) === Math.abs(n)) return null
  const u: Pair = [m * small[0], m * small[1]]
  const v: Pair = [n * partner[0], n * partner[1]]
  return [...u, ...v].some((x) => Math.abs(x) > 12) ? null : relationDraft(u, v)
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { angle: 60, kPerpendicular: 14, kParallel: 11, perpendicular: 5, parallel: 5, neither: 5 })
  if (plan === 'angle') {
    const [u, v]: Pair[] = [[component(rng, 12), component(rng, 12)], [component(rng, 12), component(rng, 12)]]
    const theta = degrees(Math.acos(dot(u!, v!) / Math.sqrt(squareOf(u!) * squareOf(v!))))
    // Too near 0°, 90° or 180° the picture gives it away, or the slips run together. (Written so that NaN is refused too.)
    return [0, 90, 180].every((edge) => Math.abs(theta - edge) >= 8) ? betweenDraft(u!, v!) : null
  }
  if (plan === 'kPerpendicular' || plan === 'kParallel') {
    const unknown: Unknown = {
      relation: plan === 'kPerpendicular' ? 'perpendicular' : 'parallel',
      at: rng.chance(0.5) ? 0 : 1,
      other: component(rng, 9),
      whole: [component(rng, 9), component(rng, 9)],
      first: rng.chance(0.5),
      facts: rng.shuffle(FACTS),
    }
    const made = unknownDraft(unknown)
    const k = made.parts[1]!
    const bottom = k.kind === 'exact' ? Number(k.answer.split('/')[1] ?? 1) : Infinity
    return bottom <= 5 ? made : null
  }
  return drawRelation(rng, plan)
}

export const DOT: PartsTemplate = {
  id: 'vec.dot',
  title: 'Dot product and the angle between',
  description: 'Find a dot product, the angle between two vectors, and whether they are perpendicular or parallel.',
  draw,
}
