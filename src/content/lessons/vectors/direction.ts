/** vec.direction: from components to magnitude and direction angle, and back. */
import { makePart, planOf, rounded, roundedPoint, roundedPointSlip, roundedSlip } from '@/content/parts/build'
import { DEGREES_HINT, fixed, radical, ROUNDED_DEGREES_HINT, ROUNDED_VECTOR_HINT, tex, vector, VECTOR_HINT } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { ErrorPatternId } from '@/shared/types'
import { componentsCalc, directionCalc } from './calc'
import { arrow, degrees, magnitudeTex, ORIGIN, plane, radians, turn, vecTex, type Pair } from './write'

/** A component n√r, as [n, r]. */
export type Surd = readonly [number, number]
const sizeOf = ([n, r]: Surd): number => n * Math.sqrt(r)
const typed = ([n, r]: Surd): string => radical(n, r)

const QUADRANT = ['I', 'II', 'III', 'IV'] as const

/** Angles a student knows the tangent of. */
const isSpecial = (deg: number): boolean => Number.isInteger(deg) && (deg % 30 === 0 || deg % 45 === 0)

/** Variant A: ⟨a, b⟩ is given; the magnitude, then the angle. */
export function angleDraft(a: Surd, b: Surd): PartsDraft {
  const v: Pair = [sizeOf(a), sizeOf(b)]
  const square = a[0] ** 2 * a[1] + b[0] ** 2 * b[1]
  const exact = degrees(Math.atan2(v[1], v[0]))
  const near = Math.round(exact)
  // Double arithmetic lands a hair away from 120°.
  const special = isSpecial(near) && Math.abs(exact - near) < 1e-9
  const theta = turn(special ? near : exact)
  const raw = special ? Math.round(degrees(Math.atan(v[1] / v[0]))) : degrees(Math.atan(v[1] / v[0]))
  const quadrant = Math.floor(theta / 90)
  const sharp = degrees(Math.atan(Math.abs(v[0] / v[1])))
  const flipped = [sharp, 180 - sharp, 180 + sharp, 360 - sharp][quadrant]!
  const slip = (id: ErrorPatternId, value: number, witness: string): PartTrap => (special ? { id, answer: `${Math.round(value)}`, witness } : { id, ...roundedSlip(value, { places: 1 }), witness })
  const straight = 'That is what tan⁻¹ gives as it comes. It is a direction to the right, and this vector points to the left.'
  const says = (deg: number): string => (special ? `${deg}` : fixed(deg, 1))
  const tan = `\\tan^{-1}\\left(\\dfrac{${tex(typed(b))}}{${tex(typed(a))}}\\right) ${special ? '=' : '\\approx'} ${says(raw)}^\\circ`
  const turned = [
    `$\\theta ${special ? '=' : '\\approx'} ${says(theta)}^\\circ$, in Quadrant I.`,
    `The vector points into Quadrant ${QUADRANT[quadrant]}, so add a half turn: $\\theta ${special ? '=' : '\\approx'} ${says(theta)}^\\circ$.`,
    `The vector points into Quadrant ${QUADRANT[quadrant]}, so add a half turn: $\\theta ${special ? '=' : '\\approx'} ${says(theta)}^\\circ$.`,
    `The vector points into Quadrant IV, so add a full turn: $\\theta ${special ? '=' : '\\approx'} ${says(theta)}^\\circ$.`,
  ][quadrant]!
  const lone = (c: Surd): string => radical(Math.abs(c[0]), c[1])
  // Two whole numbers, or two multiples of one root, add up to one number.
  const added = a[1] === b[1] ? radical(Math.abs(a[0]) + Math.abs(b[0]), a[1]) : `${lone(a)} + ${lone(b)}`
  const words = 'A coordinate plane with an arrow from the origin, labelled v.'
  return {
    title: 'Magnitude and direction angle',
    prompt: `Let $\\vec{v} = ${vecTex([typed(a), typed(b)])}$.`,
    figures: [plane([arrow(v, 'v', 'coral')], words, [v, [-v[0], -v[1]]])],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Magnitude',
          ask: 'Find $|\\vec{v}|$. Give the exact value.',
          kind: 'exact',
          sum: true,
          answer: radical(1, square),
          nudge: 'The components are the legs of a right triangle, and the vector is its hypotenuse.',
          ruleCard: 'vec-magnitude',
          reveal: [`$${magnitudeTex('\\vec{v}', [typed(a), typed(b)], square)}$`],
          wrongNote: 'Square each component, add the squares, and think about what is left to do.',
        },
        [
          { id: 'geo_magnitude_no_root', answer: `${square}`, witness: 'You added the squares of the components. That is the square of the magnitude.' },
          { id: 'geo_magnitude_added', answer: added, witness: 'You added the components themselves. The vector goes straight across, not along both legs.' },
        ],
      ),
      makePart(
        {
          id: 'b',
          label: 'Direction angle',
          ask: `Find the direction angle $\\theta$ of $\\vec{v}$, with $0^\\circ \\le \\theta < 360^\\circ$. ${special ? 'It is an exact number of degrees.' : 'Round to the nearest tenth of a degree.'}`,
          ...(special ? { kind: 'exact' as const, answer: `${theta}` } : rounded(theta, { places: 1 })),
          angle: 'deg',
          oneTurn: true,
          unit: '°',
          hint: special ? DEGREES_HINT : ROUNDED_DEGREES_HINT,
          nudge: 'Which quadrant does the vector point into? Decide that before you use the inverse tangent.',
          ruleCard: 'vec-direction',
          reveal: [`$${tan}$`, turned],
          wrongNote: 'Check which component goes on top, then check your angle against the quadrant the vector points into.',
          figureAfter: plane([{ kind: 'angle', at: ORIGIN, fromDeg: 0, toDeg: theta, label: `${says(theta)}°`.replace('.0°', '°') }, arrow(v, 'v', 'coral')], `${words} An arc shows its direction angle.`, [v, [-v[0], -v[1]]]),
        },
        [
          v[0] < 0 && slip('vec_angle_calculator', raw, straight),
          v[0] < 0 && raw < 0 && slip('vec_angle_calculator', raw + 360, `${straight} Adding a full turn does not change where it points.`),
          v[0] > 0 && v[1] < 0 && slip('vec_angle_wrong_half', raw + 180, 'You added a half turn. That turns the vector around, so it points up and to the left.'),
          slip('trig_tan_inverted', flipped, 'You put the first component over the second. The tangent of the angle is the second over the first.'),
        ],
      ),
    ],
    calc: directionCalc(v[0], v[1], [typed(a), typed(b)]),
    params: { a: typed(a), b: typed(b), variant: special ? 'special angle' : `quadrant ${QUADRANT[quadrant]}` },
  }
}

/** r cos θ and r sin θ for a special angle, exactly. */
function exactComponents(r: number, theta: number): [string, string] {
  // Four times the square of cos θ is 0, 1, 2, 3 or 4 at these angles, so r cos θ is r√n / 2 with its sign.
  const part = (value: number): string => {
    const n = Math.round(4 * value * value)
    return radical(Math.sign(Math.round(value * 1e6)) * r, n === 0 ? 1 : n, 2)
  }
  return [part(Math.cos(radians(theta))), part(Math.sin(radians(theta)))]
}

/** Variant B: the magnitude and the direction angle are given; the components. */
export function componentsDraft(r: number, theta: number): PartsDraft {
  const special = isSpecial(theta)
  const [c, s] = [Math.cos(radians(theta)), Math.sin(radians(theta))]
  const [x, y] = [r * c, r * s]
  const quadrant = Math.floor(theta / 90)
  const texts = special ? exactComponents(r, theta) : null
  const plain = (t: string): string => t.replace(/^-/, '')
  const swapped = 'You used the sine for the first component and the cosine for the second. They go the other way around.'
  const signs = 'The sizes are right, but the signs are those of a vector that points up and to the right.'
  const answer = texts ? { kind: 'point' as const, answer: texts } : roundedPoint([x, y], 1)
  const shown = texts ? vecTex(texts) : vecTex([fixed(x, 1), fixed(y, 1)])
  return {
    title: 'Components from size and direction',
    prompt: `The vector $\\vec{v}$ has magnitude $${r}$ and direction angle $${theta}^\\circ$, measured counterclockwise from the positive x-axis.`,
    figures: [
      plane(
        [{ kind: 'angle', at: ORIGIN, fromDeg: 0, toDeg: theta, label: `${theta}°` }, arrow([10 * c, 10 * s], 'v', 'coral')],
        'An arrow from the origin, labelled v. An arc marks its direction angle, counterclockwise from the positive x-axis.',
        [],
        { x: [-12, 12], y: [-12, 12], grid: 'none' },
      ),
    ],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Component form',
          ask: `Write $\\vec{v}$ in component form. ${special ? 'Give exact components.' : 'Round each component to the nearest tenth.'}`,
          ...answer,
          as: 'vector',
          hint: special ? VECTOR_HINT : ROUNDED_VECTOR_HINT,
          nudge: 'Drop a line from the tip of the arrow to the x-axis. Which side of that right triangle is next to the angle?',
          ruleCard: 'vec-components-from-angle',
          reveal: [`$\\vec{v} = \\langle ${r}\\cos ${theta}^\\circ,\\ ${r}\\sin ${theta}^\\circ\\rangle ${special ? '=' : '\\approx'} ${shown}$`, `Signs: the vector points into Quadrant ${QUADRANT[quadrant]}.`],
          wrongNote: 'Check which function goes with which component, the signs for this quadrant, and the mode of the calculator.',
        },
        texts
          ? [
              { id: 'trig_sin_cos_swapped', answer: vector([texts[1], texts[0]]), witness: swapped },
              { id: 'trig_sign_quadrant', answer: vector(texts.map(plain)), witness: signs },
            ]
          : [
              { id: 'trig_sin_cos_swapped', ...roundedPointSlip([y, x], 1), witness: swapped },
              { id: 'trig_sign_quadrant', ...roundedPointSlip([Math.abs(x), Math.abs(y)], 1), witness: signs },
              { id: 'trig_radian_mode', ...roundedPointSlip([r * Math.cos(theta), r * Math.sin(theta)], 1), witness: 'Those numbers come from a calculator in RADIAN mode. The angle is in degrees.' },
            ],
      ),
    ],
    calc: componentsCalc(r, theta),
    params: { r, theta, variant: special ? 'exact components' : 'rounded components' },
  }
}

const SPECIAL = [30, 45, 60, 120, 135, 150, 210, 225, 240, 300, 315, 330]

/** ⟨a, b⟩ with a special direction angle: k, k√3 or k, k. */
function specialVector(rng: Rng): PartsDraft {
  const theta = rng.pick(SPECIAL)
  const k = rng.int(2, 9)
  const sharp = theta % 180 < 90 ? theta % 180 : 180 - (theta % 180)
  const [a, b]: [Surd, Surd] = sharp === 45 ? [[k, 1], [k, 1]] : sharp === 60 ? [[k, 1], [k, 3]] : [[k, 3], [k, 1]]
  const left = theta > 90 && theta < 270 ? -1 : 1
  const down = theta > 180 ? -1 : 1
  return angleDraft([left * a[0], a[1]], [down * b[0], b[1]])
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { special: 19, left: 18, below: 14, first: 9, exact: 20, rounded: 20 })
  if (plan === 'special') return specialVector(rng)
  if (plan === 'exact') {
    const theta = rng.pick(SPECIAL)
    return componentsDraft(theta % 45 === 0 ? rng.int(4, 20) : 2 * rng.int(2, 10), theta)
  }
  if (plan === 'rounded') {
    const theta = rng.int(10, 350)
    // Not a special angle, and not so near an axis that one component is almost nothing.
    if (isSpecial(theta) || theta % 90 < 5 || theta % 90 > 85) return null
    return componentsDraft(rng.int(4, 20), theta)
  }
  const [a, b] = [rng.int(1, 9), rng.int(1, 9)]
  if (a === b) return null
  const [left, down] = plan === 'left' ? [-1, rng.sign()] : plan === 'below' ? [1, -1] : [1, 1]
  return angleDraft([left * a, 1], [down * b, 1])
}

export const DIRECTION: PartsTemplate = {
  id: 'vec.direction',
  title: 'Magnitude and direction angle',
  description: 'From components to size and direction, and from size and direction back to components.',
  draw,
}
