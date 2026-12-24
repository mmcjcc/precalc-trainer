/** vec.project: the shadow of one vector on another, and the work a slanted force does. */
import { edgeDistance, makePart, planOf, rounded, roundedSlip } from '@/content/parts/build'
import { fixed, frac, inBrackets, tex, thousandsTex, vector, VECTOR_HINT } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { workCalc } from './calc'
import { dotPart } from './dot'
import { arrow, dot, plane, radians, squareOf, vecTex, type Pair } from './write'

export function projectionDraft(u: Pair, v: Pair): PartsDraft {
  const product = dot(u, v)
  const [uu, vv] = [squareOf(u), squareOf(v)]
  /** n/d times a vector, as typed texts. */
  const times = (n: number, d: number, w: Pair): [string, string] => [frac(n * w[0], d), frac(n * w[1], d)]
  const shadow = times(product, vv, v)
  const rest = [frac(u[0] * vv - product * v[0], vv), frac(u[1] * vv - product * v[1], vv)]
  const tip: Pair = [(product * v[0]) / vv, (product * v[1]) / vv]
  const ratio = frac(product, vv)
  const shown = (n: string): string => (n === '1' ? '' : n === '-1' ? '-' : tex(n))
  const words = 'A coordinate plane with two arrows from the origin, one labelled u and one labelled v.'
  const given = [arrow(u, 'u'), arrow(v, 'v', 'teal')]
  return {
    title: 'Projection of one vector onto another',
    prompt: `Let $\\vec{u} = ${vecTex(u)}$ and $\\vec{v} = ${vecTex(v)}$. Project $\\vec{u}$ onto $\\vec{v}$.`,
    figures: [plane(given, words, [u, v, tip])],
    parts: [
      dotPart(u, v),
      makePart(
        {
          id: 'b',
          label: 'Square of the length of v',
          ask: 'Find $|\\vec{v}|^2$.',
          kind: 'exact',
          answer: `${vv}`,
          hint: 'Type a whole number.',
          nudge: 'It is what stands under the square root in the magnitude, so there is no root to take.',
          ruleCard: 'vec-magnitude',
          reveal: [`$|\\vec{v}|^2 = ${inBrackets(v[0])}^2 + ${inBrackets(v[1])}^2 = ${vv}$`],
          wrongNote: 'Use the vector you project onto. Square its two components and add.',
        },
        [],
      ),
      makePart(
        {
          id: 'c',
          label: 'Projection',
          ask: 'Find the projection of $\\vec{u}$ onto $\\vec{v}$.',
          kind: 'point',
          as: 'vector',
          answer: shadow,
          hint: VECTOR_HINT,
          nudge: 'The projection lies along the vector you project onto, so it is a number times that vector.',
          ruleCard: 'vec-projection',
          reveal: [`$\\dfrac{\\vec{u} \\cdot \\vec{v}}{|\\vec{v}|^2}\\,\\vec{v} = \\dfrac{${product}}{${vv}}\\,${vecTex(v)}${ratio === '1' ? '' : ` = ${shown(ratio)}${vecTex(v)}`} = ${vecTex(shadow)}$`],
          wrongNote: 'Divide your first answer by your second, then multiply that number by both components of v.',
          figureAfter: plane([arrow(tip, 'projection', 'coral'), ...given, { kind: 'segment', from: u, to: tip, dashed: true, color: 'gray' }], `${words} A third arrow along the line of v shows the projection, with a dashed line from its tip to the tip of u.`, [u, v, tip]),
        },
        [
          { id: 'vec_proj_onto_wrong', answer: vector(times(product, uu, u)), witness: 'You projected the other way around: that arrow lies along u. The projection of u onto v lies along v.' },
          vv === 25 && { id: 'vec_proj_no_square', answer: vector(times(product, 5, v)), witness: 'You divided by the length of v once. It takes one division for the length and one for the direction.' },
        ],
      ),
      makePart(
        {
          id: 'd',
          label: 'The part that is left',
          ask: 'Now write $\\vec{u}$ as that projection plus a second vector. Find the second vector.',
          kind: 'point',
          as: 'vector',
          answer: rest,
          hint: VECTOR_HINT,
          nudge: 'What do you add to the projection to get back to u?',
          ruleCard: 'vec-projection',
          reveal: [`$\\vec{u} - ${vecTex(shadow)} = ${vecTex(rest)}$. It is perpendicular to $\\vec{v}$.`],
          wrongNote: 'Subtract the projection from u, one component at a time. The result is perpendicular to v, so you can check it.',
        },
        [],
      ),
    ],
    params: { u0: u[0], u1: u[1], v0: v[0], v1: v[1], variant: 'projection' },
  }
}

export interface WorkStory {
  who: string
  what: string
  force: 'lb' | 'N'
  length: 'ft' | 'm'
  /** The unit of the answer, and how the question says it. */
  unit: 'ft·lb' | 'J'
  named: string
}

export const WORK: readonly WorkStory[] = [
  { who: 'You pull a wagon', what: 'its handle', force: 'lb', length: 'ft', unit: 'ft·lb', named: 'foot-pound' },
  { who: 'You pull a sled', what: 'its rope', force: 'N', length: 'm', unit: 'J', named: 'joule' },
  { who: 'You pull a suitcase', what: 'its handle', force: 'N', length: 'm', unit: 'J', named: 'joule' },
  { who: 'You pull a loaded cart', what: 'its rope', force: 'lb', length: 'ft', unit: 'ft·lb', named: 'foot-pound' },
]

export function workDraft(story: WorkStory, force: number, theta: number, distance: number): PartsDraft {
  const WHOLE = { places: 0 } as const
  const work = force * distance * Math.cos(radians(theta))
  return {
    title: 'Work done by a slanted pull',
    prompt: `${story.who} $${distance}$ ${story.length} along level ground. You pull on ${story.what} with a force of $${force}$ ${story.force}, at $${theta}^\\circ$ above the ground.`,
    figures: [
      plane(
        [arrow([12, 0], 'motion', 'teal'), arrow([9 * Math.cos(radians(theta)), 9 * Math.sin(radians(theta))], `${force} ${story.force}`), { kind: 'angle', at: [0, 0], fromDeg: 0, toDeg: theta, label: `${theta}°` }],
        'An arrow along the ground for the motion, and an arrow for the pull, slanted up from the same point. An arc marks the angle between them.',
        [],
        { x: [-2, 15], y: [-4, 13], grid: 'none', axes: { x: '', y: '' } },
      ),
    ],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Work',
          ask: `How much work do you do? Round to the nearest whole ${story.named}.`,
          ...rounded(work, WHOLE),
          unit: story.unit,
          hint: 'Type a whole number, rounded only at the end.',
          nudge: 'Only the part of the pull that points along the ground moves it forward. How big is that part?',
          ruleCard: 'vec-work',
          reveal: [`$W = ${force}\\cos ${theta}^\\circ \\cdot ${distance} \\approx ${thousandsTex(fixed(work, 0))}$ ${story.unit}`],
          wrongNote: 'Find the part of the force along the ground first, then multiply it by the distance.',
        },
        [
          { id: 'vec_work_no_angle', ...roundedSlip(force * distance, WHOLE), witness: 'You multiplied the whole force by the distance. Part of this force only lifts, and does not move it along.' },
          { id: 'trig_sin_cos_swapped', ...roundedSlip(force * distance * Math.sin(radians(theta)), WHOLE), witness: 'You used the sine. That gives the part of the force that points straight up.' },
          { id: 'trig_radian_mode', ...roundedSlip(force * distance * Math.cos(theta), WHOLE), witness: 'That number comes from a calculator in RADIAN mode. The angle is in degrees.' },
        ],
      ),
    ],
    calc: workCalc(force, distance, theta, work),
    params: { force, theta, distance, variant: 'work' },
  }
}

/** Short vectors to project onto, by the square of their length. Their opposites are drawn too. */
const ONTO: Record<'two' | 'five' | 'ten' | 'twentyFive', readonly Pair[]> = {
  two: [[1, 1], [1, -1]],
  five: [[1, 2], [1, -2], [2, 1], [2, -1]],
  ten: [[1, 3], [1, -3], [3, 1], [3, -1]],
  twentyFive: [[3, 4], [3, -4], [4, 3], [4, -3]],
}

/** (u·v)/|v|² in halves. A whole 1 would make the projection v itself, which the prompt prints. */
const HALVES = [-6, -5, -4, -3, -2, -1, 1, 3, 4, 5, 6]
const ACROSS = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]

/**
 * Every u with whole components on the page that has so many halves of v along it, and so many halves of the vector at
 * right angles to v beside it. Listed rather than drawn and turned down: few of the pairs fit a long v.
 */
export function vectorsToProject(v: Pair): Pair[] {
  return HALVES.flatMap((along) => ACROSS.map((across): Pair => [(along * v[0] - across * v[1]) / 2, (along * v[1] + across * v[0]) / 2])).filter((u) => u.every((c) => Number.isInteger(c) && Math.abs(c) <= 12))
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  // The length is planned too: some fit whole numbers far more often and would crowd out the others. Few numbers of times
  // a length of 5 stay on the page, so it comes up less, or a dot product of −25 would be worth guessing.
  const plan = planOf(seed, { work: 25, two: 18, five: 22, ten: 23, twentyFive: 12 })
  if (plan === 'work') {
    const [force, theta, distance] = [5 * rng.int(4, 18), rng.int(15, 65), 10 * rng.int(2, 20)]
    const work = force * distance * Math.cos(radians(theta))
    return edgeDistance(work, 0) > 0.02 ? workDraft(rng.pick(WORK), force, theta, distance) : null
  }
  const [x, y] = rng.pick(ONTO[plan])
  const flip = rng.sign()
  const v: Pair = [flip * x, flip * y]
  return projectionDraft(rng.pick(vectorsToProject(v)), v)
}

export const PROJECT: PartsTemplate = {
  id: 'vec.project',
  title: 'Projection and work',
  description: 'Find the part of one vector that lies along another, and the work a slanted force does.',
  draw,
}
