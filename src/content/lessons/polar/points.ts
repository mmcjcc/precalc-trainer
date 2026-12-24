/** po.points: from polar to rectangular coordinates, back, and the name of a point with the opposite r. */
import { makePart, planOf } from '@/content/parts/build'
import { radical, tex, vector } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { sameNameCalc, toPolarCalc, toRectangularCalc } from './calc'
import { ANGLE_HINT, angleTex, angleText, coordinates, cosAndSin, minus, pointAt, pointPicture, polarPointTex, quadrantOf, RANGE, sizeOf, turn, typed, type Surd } from './write'

const TITLE = 'Polar and rectangular points'
const pair = (items: readonly string[]): string => vector(items).replace('⟨', '(').replace('⟩', ')')
const plain = (t: string): string => t.replace(/^-/, '')

/** Variant A: (r, θ) is given, r of either sign. */
export function toRectangularDraft(r: Surd, deg: number): PartsDraft {
  const [x, y] = coordinates(r, deg)
  const [cos, sin] = cosAndSin(deg)
  const below = r[0] < 0
  const line = (name: string, fn: string, value: string, result: string): string => `$${name} = ${tex(typed(r))}\\${fn}${angleTex(deg)} = ${tex(typed(r))}\\left(${tex(value)}\\right) = ${tex(result)}$`
  return {
    title: TITLE,
    prompt: `A point has polar coordinates $${polarPointTex(r, deg)}$.`,
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Rectangular coordinates',
          ask: 'Find its rectangular coordinates $(x, y)$. Give exact values.',
          kind: 'point',
          as: 'point',
          answer: [x, y],
          hint: 'Type it like (43, −47). Fractions like 43/2 and radicals like 3√11 are fine.',
          nudge: 'Which trig function goes with x, and which with y? Then watch the signs of all three numbers.',
          ruleCard: 'po-point',
          reveal: [line('x', 'cos', cos, x), line('y', 'sin', sin, y)],
          wrongNote: 'Check the exact cosine and sine of this angle, their signs in its quadrant, and the sign of r.',
          figureAfter: pointPicture(sizeOf(r), deg),
        },
        [
          below && { id: 'po_negative_r_ignored', answer: pair(coordinates(minus(r), deg)), witness: 'You worked as if r were positive. A negative r goes backwards from the pole.' },
          { id: 'trig_sin_cos_swapped', answer: pair([y, x]), witness: 'You used the sine for x and the cosine for y. They go the other way around.' },
          !below && { id: 'trig_sign_quadrant', answer: pair([plain(x), plain(y)]), witness: 'The sizes are right, but both signs are those of a point in the first quadrant.' },
        ],
      ),
    ],
    cards: ['po-negative', 'po-back'],
    calc: toRectangularCalc(r, deg, ...pointAt(sizeOf(r), deg)),
    params: { r: typed(r), deg, variant: below ? 'to rectangular, negative r' : 'to rectangular, positive r' },
  }
}


/** Variant B: the point r(cos θ, sin θ) is given by its rectangular coordinates. */
export function toPolarDraft(a: Surd, b: Surd): PartsDraft {
  const square = a[0] ** 2 * a[1] + b[0] ** 2 * b[1]
  const size = radical(1, square)
  const deg = turn(Math.round((Math.atan2(sizeOf(b), sizeOf(a)) * 180) / Math.PI))
  const quadrant = quadrantOf(deg)
  // The acute angle with the horizontal axis, and what tan⁻¹ gives as it comes.
  const sharp = deg % 180 < 90 ? deg % 180 : 180 - (deg % 180)
  const raw = deg % 180 < 90 ? sharp : -sharp
  const flipped = { I: 90 - sharp, II: 90 + sharp, III: 270 - sharp, IV: 270 + sharp }[quadrant]
  const slope = radical(Math.sign(b[0] * a[0]), sharp === 45 ? 1 : 3, sharp === 30 ? 3 : 1)
  const square2 = (s: Surd): string => (s[1] !== 1 || s[0] < 0 ? `(${tex(typed(s))})^2` : `${s[0]}^2`)
  const turned = {
    I: `$\\theta = ${angleTex(deg)}$`,
    II: `$\\theta = \\pi - ${angleTex(sharp)} = ${angleTex(deg)}$`,
    III: `$\\theta = \\pi + ${angleTex(sharp)} = ${angleTex(deg)}$`,
    IV: `$\\theta = 2\\pi - ${angleTex(sharp)} = ${angleTex(deg)}$`,
  }[quadrant]
  const straight = 'That is what tan⁻¹ gives as it comes. It is a direction to the right, and this point lies on the left.'
  const point = `\\left(${tex(typed(a))},\\ ${tex(typed(b))}\\right)`
  return {
    title: TITLE,
    prompt: `A point has rectangular coordinates $${point}$. Write it in polar form $(r, \\theta)$ with $r > 0$ and ${RANGE}.`,
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Distance r',
          ask: 'Find $r$. Give the exact value.',
          kind: 'exact',
          answer: size,
          nudge: 'How far is the point from the pole? Its two coordinates are the legs of a right triangle.',
          ruleCard: 'po-back',
          reveal: [`$r = \\sqrt{${square2(a)} + ${square2(b)}} = \\sqrt{${square}}${size === `√${square}` ? '' : ` = ${tex(size)}`}$`],
          wrongNote: 'Square both coordinates, add the squares, and think about what is left to do.',
        },
        [{ id: 'trig_r_not_rooted', answer: `${square}`, witness: 'You added the squares of the coordinates. That is the square of the distance.' }],
      ),
      makePart(
        {
          id: 'b',
          label: 'Angle θ',
          ask: `Find $\\theta$ in radians, with ${RANGE}. Give the exact value.`,
          kind: 'exact',
          answer: angleText(deg),
          angle: 'rad',
          oneTurn: true,
          hint: ANGLE_HINT,
          nudge: 'Which quadrant is the point in? Decide that before you use the inverse tangent.',
          ruleCard: 'po-back',
          reveal: [`$\\tan\\theta = \\dfrac{${tex(typed(b))}}{${tex(typed(a))}} = ${tex(slope)}$, so the acute angle with the $x$-axis is $${angleTex(sharp)}$.`, `The point is in Quadrant ${quadrant}, so ${turned}.`],
          wrongNote: 'Check which coordinate goes on top in the tangent, then check your angle against the quadrant of the point.',
          figureAfter: pointPicture(Math.sqrt(square), deg),
        },
        [
          sizeOf(a) < 0 && { id: 'vec_angle_calculator', answer: angleText(raw), witness: straight },
          sizeOf(a) < 0 && raw < 0 && { id: 'vec_angle_calculator', answer: angleText(raw + 360), witness: `${straight} Adding a whole turn does not change where it points.` },
          quadrant === 'IV' && { id: 'vec_angle_wrong_half', answer: angleText(raw + 180), witness: 'You added a half turn to what tan⁻¹ gives. That turns the point around, so it lands up and to the left.' },
          { id: 'trig_tan_inverted', answer: angleText(flipped), witness: 'You put x over y. The tangent of the angle is y over x.' },
        ],
      ),
    ],
    cards: ['po-point', 'po-negative'],
    calc: toPolarCalc(a, b, Math.sqrt(square), deg),
    params: { a: typed(a), b: typed(b), variant: 'to polar' },
  }
}

/** Variant C: the point (r, θ) with r > 0, to be written with −r. */
export function otherNameDraft(r: Surd, deg: number): PartsDraft {
  const other = turn(deg + 180)
  const back = tex(typed(minus(r)))
  return {
    title: TITLE,
    prompt: `A point has polar coordinates $${polarPointTex(r, deg)}$. The same point has another name, with $r = ${back}$.`,
    parts: [
      makePart(
        {
          id: 'a',
          label: 'The other angle',
          ask: `Which angle goes with $r = ${back}$? Give it in radians, with ${RANGE}.`,
          kind: 'exact',
          answer: angleText(other),
          angle: 'rad',
          oneTurn: true,
          hint: ANGLE_HINT,
          nudge: 'A negative r walks backwards. Which way do you have to face so that walking backwards takes you to the point?',
          ruleCard: 'po-negative',
          reveal: [`Face the opposite way, half a turn ${other > deg ? 'further' : 'back'}: $${angleTex(deg)} ${other > deg ? '+' : '-'} \\pi = ${angleTex(other)}$.`, `So $\\left(${back},\\ ${angleTex(other)}\\right)$ is the same point.`],
          wrongNote: 'Sketch the point, then the ray that starts at the pole and points exactly away from it.',
          figureAfter: pointPicture(-sizeOf(r), other),
        },
        [{ id: 'po_other_name_same_angle', answer: angleText(deg), given: true, witness: 'You changed the sign of r and kept the angle. That takes you to the point straight across the pole.' }],
      ),
    ],
    cards: ['po-point'],
    calc: sameNameCalc(r, deg, minus(r), other, ...pointAt(sizeOf(r), deg)),
    params: { r: typed(r), deg, variant: 'the other name' },
  }
}

// --- the draw ---------------------------------------------------------------------------------------------------

/** A distance that leaves no fraction: 2k beside multiples of π/6, k√2 or 2k beside multiples of π/4. */
function distanceFor(rng: Rng, deg: number): Surd {
  if (deg % 45 !== 0) return [2 * rng.int(1, 6), 1]
  return rng.chance(0.6) ? [rng.int(1, 9), 2] : [2 * rng.int(1, 6), 1]
}

/** The coordinates of r at θ as n√q each. */
function surds(r: Surd, deg: number): [Surd, Surd] {
  const surd = (text: string): Surd => {
    const m = /^(-?)(\d*)(?:√(\d+))?$/.exec(text)!
    return [(m[1] ? -1 : 1) * Number(m[2] || 1), Number(m[3] ?? 1)]
  }
  const [a, b] = coordinates(r, deg)
  return [surd(a), surd(b)]
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { positive: 30, negative: 20, back: 35, other: 15 })
  const sharp = rng.pick([30, 45, 60])
  const deg = rng.chance(0.15) ? sharp : rng.pick([180 - sharp, 180 + sharp, 360 - sharp])
  const r = distanceFor(rng, deg)
  if (plan === 'back') return toPolarDraft(...surds(r, deg))
  if (plan === 'other') return otherNameDraft(r, deg)
  return toRectangularDraft(plan === 'negative' ? minus(r) : r, deg)
}

export const POINTS: PartsTemplate = {
  id: 'po.points',
  title: TITLE,
  description: 'Go from polar to rectangular coordinates and back, and give one point two polar names.',
  draw,
}
