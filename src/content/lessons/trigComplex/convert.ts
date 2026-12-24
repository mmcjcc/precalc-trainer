/** zt.convert: from a + bi to a modulus and an argument, and back. */
import { makePart, planOf } from '@/content/parts/build'
import { radical, tex } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import { mixSeed, type Rng } from '@/content/rng'
import { fromTrigCalc, toTrigCalc } from './calc'
import {
  angleAnswer,
  angleTex,
  angleText,
  arrowPicture,
  complexTex,
  complexText,
  directionOf,
  modulusTex,
  onAxis,
  parts,
  pointPicture,
  quadrantOf,
  RANGE,
  rayPicture,
  sizeOf,
  STANDARD_HINT,
  STANDARD_NUDGE,
  standardReveal,
  standardSlips,
  trigFormTex,
  turn,
  typed,
  type Surd,
  type Unit,
} from './write'

/** The modulus part of a number given as a + bi. `name` is what its bars hold. */
export function modulusPart(id: string, label: string, ask: string, a: Surd, b: Surd) {
  const square = a[0] ** 2 * a[1] + b[0] ** 2 * b[1]
  const size = radical(1, square)
  const alone = a[0] === 0 || b[0] === 0
  return makePart(
    {
      id,
      label,
      ask,
      kind: 'exact',
      answer: size,
      hint: 'Only the modulus goes here: a whole number, or a simplest radical like 3√11.',
      nudge: 'How far is the point from zero? The real part and the imaginary part are the legs of a right triangle.',
      ruleCard: 'zt-modulus',
      reveal: alone ? [`The point lies on an axis, $${tex(size)}$ units from zero, so $r = ${tex(size)}$.`] : [`$r = ${modulusTex(a, b)}$`],
      wrongNote: 'Square the real part and the number in front of i, add the squares, and think about what is left to do.',
    },
    [{ id: 'trig_r_not_rooted', answer: `${square}`, witness: 'You added the squares of the two parts. That is the square of the distance from zero.' }],
  )
}

const AXIS: Record<number, string> = { 0: 'positive real', 90: 'positive imaginary', 180: 'negative real', 270: 'negative imaginary' }

/**
 * The argument part of a number given as a + bi. `brief` leaves the acute angle out of the worked lines, for a problem that
 * goes on: a later answer may be that very angle.
 */
export function argumentPart(id: string, label: string, ask: string, a: Surd, b: Surd, unit: Unit, brief = false) {
  const at = [sizeOf(a), sizeOf(b)] as const
  const theta = directionOf(a, b)
  const quadrant = quadrantOf(theta)
  const angle = (deg: number): string => angleTex(deg, unit)
  // The acute angle with the real axis, and what tan⁻¹ gives as it comes.
  const sharp = onAxis(theta) ? 0 : theta % 180 < 90 ? theta % 180 : 180 - (theta % 180)
  const raw = theta % 180 < 90 ? sharp : -sharp
  const flipped = { I: 90 - sharp, II: 90 + sharp, III: 270 - sharp, IV: 270 + sharp }[quadrant]
  const half = angle(180)
  const whole = angle(360)
  const slope = radical(Math.sign(b[0] * a[0]), sharp === 60 ? 3 : sharp === 30 ? 3 : 1, sharp === 30 ? 3 : 1)
  const quotient = `\\dfrac{${tex(typed(b))}}{${tex(typed(a))}}`
  const turned = {
    I: `\\theta = ${angle(theta)}`,
    II: `\\theta = ${half} - ${angle(sharp)} = ${angle(theta)}`,
    III: `\\theta = ${half} + ${angle(sharp)} = ${angle(theta)}`,
    IV: `\\theta = ${whole} - ${angle(sharp)} = ${angle(theta)}`,
  }[quadrant]
  const inFull = `So $z = ${trigFormTex([1, a[0] ** 2 * a[1] + b[0] ** 2 * b[1]], theta, unit)}$.`
  const straight = 'That is what tan⁻¹ gives as it comes. It is a direction to the right, and this point lies to the left of zero.'
  return makePart(
    {
      id,
      label,
      ask,
      ...angleAnswer(theta, unit),
      nudge: 'Where is the point: which quadrant, or which axis? Decide that before you use the inverse tangent.',
      ruleCard: 'zt-argument',
      reveal: onAxis(theta)
        ? [`The point lies on the ${AXIS[theta]} axis, so $\\theta = ${angle(theta)}$.`, inFull]
        : brief
          ? [`The point is in Quadrant ${quadrant} and $\\tan\\theta = ${quotient} = ${tex(slope)}$, so $\\theta = ${angle(theta)}$.`]
          : [
              `$\\tan\\theta = ${quotient} = ${tex(slope)}$, so the acute angle with the real axis is $${angle(sharp)}$.`,
              `The point is in Quadrant ${quadrant}, so $${turned}$.`,
              inFull,
            ],
      wrongNote: onAxis(theta)
        ? 'This point lies on an axis, so no tangent is needed. Which axis is it on, and on which side of zero?'
        : 'Check which part goes on top in the tangent, then check your angle against the place of the point.',
      figureAfter: arrowPicture(at, theta, unit),
    },
    [
      at[0] < 0 && { id: 'vec_angle_calculator', answer: angleText(raw, unit), witness: straight },
      at[0] < 0 && raw < 0 && { id: 'vec_angle_calculator', answer: angleText(raw + 360, unit), witness: `${straight} Adding a whole turn does not change where it points.` },
      quadrant === 'IV' && !onAxis(theta) && { id: 'vec_angle_wrong_half', answer: angleText(raw + 180, unit), witness: 'You added a half turn to what tan⁻¹ gives. That turns the arrow around, so it points up and to the left.' },
      !onAxis(theta) && { id: 'trig_tan_inverted', answer: angleText(flipped, unit), witness: 'You put the real part over the imaginary part. The tangent of the argument is the imaginary part over the real part.' },
    ],
  )
}

export const inUnit: Record<Unit, string> = { deg: 'degrees', rad: 'radians' }

/** Variant A: a + bi is given. */
export function toTrigDraft(a: Surd, b: Surd, unit: Unit): PartsDraft {
  const theta = directionOf(a, b)
  return {
    title: 'Write it in trigonometric form',
    prompt: `Write $z = ${complexTex(typed(a), typed(b))}$ in trigonometric form, $r(\\cos\\theta + i\\sin\\theta)$, with $\\theta$ in ${inUnit[unit]}.`,
    figures: [pointPicture([sizeOf(a), sizeOf(b)])],
    parts: [
      modulusPart('a', 'Modulus', 'Find the modulus $r$. Give the exact value.', a, b),
      argumentPart('b', 'Argument', `Find the argument $\\theta$, with ${RANGE[unit]}.`, a, b, unit),
    ],
    cards: ['zt-plane', 'zt-form'],
    calc: toTrigCalc(a, b, theta, unit),
    params: { a: typed(a), b: typed(b), unit, variant: onAxis(theta) ? 'to trig form, on an axis' : `to trig form, ${inUnit[unit]}` },
  }
}

/** Variant B: the modulus and the argument are given. */
export function fromTrigDraft(r: Surd, theta: number, unit: Unit): PartsDraft {
  const [re, im] = parts(r, theta)
  const plain = (t: string): string => t.replace(/^-/, '')
  return {
    title: 'Write it as a + bi',
    prompt: `Write $z = ${trigFormTex(r, theta, unit)}$ in standard form, $a + bi$.`,
    figures: [rayPicture(r, theta, unit)],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Standard form',
          ask: 'Give the exact number, with no cosine or sine left in it.',
          kind: 'complex',
          answer: [complexText(re, im)],
          hint: STANDARD_HINT,
          nudge: STANDARD_NUDGE,
          ruleCard: 'zt-form',
          reveal: standardReveal('z', r, theta, unit),
          wrongNote: 'Check the exact cosine and sine of this angle, their signs in its quadrant, and that the modulus multiplies both.',
        },
        [
          ...standardSlips(r, theta),
          { id: 'trig_sign_quadrant', answer: complexText(plain(re), plain(im)), witness: 'The sizes are right, but both signs are those of a point in the first quadrant.' },
        ],
      ),
    ],
    cards: ['zt-plane'],
    calc: fromTrigCalc(r, theta, unit),
    params: { r: typed(r), theta, unit, variant: `to a + bi, ${inUnit[unit]}` },
  }
}

/** The unit of the angles: degrees 60 %, radians 40 %. Its own plan, so that it does not lean on the variant. */
export const unitOf = (seed: number): Unit => planOf(mixSeed(seed, 0x5e7), { deg: 60, rad: 40 })

/** The modulus that goes with a special angle and leaves no fraction: 2k beside 30° and 60°, k√2 or 2k beside 45°. */
export function modulusFor(rng: Rng, theta: number): Surd {
  if (theta % 45 !== 0) return [2 * rng.int(1, 6), 1]
  return rng.chance(0.7) ? [rng.int(1, 9), 2] : [2 * rng.int(1, 6), 1]
}

/** The two parts of such a number, as n√r. */
export function partsOf(r: Surd, theta: number): [Surd, Surd] {
  const surd = (text: string): Surd => {
    const m = /^(-?)(\d*)(?:√(\d+))?$/.exec(text)!
    return [(m[1] ? -1 : 1) * Number(m[2] || (m[3] ? 1 : 0)), Number(m[3] ?? 1)]
  }
  const [a, b] = parts(r, turn(theta))
  return [surd(a), surd(b)]
}

const SHARP = [30, 45, 60]

function draw(rng: Rng, seed: number): PartsDraft | null {
  const unit = unitOf(seed)
  const plan = planOf(seed, { II: 16, III: 16, IV: 16, I: 6, axis: 6, below: 28, first: 12 })
  if (plan === 'axis') {
    const k = rng.int(2, 12)
    const [a, b]: [Surd, Surd] = rng.pick([[[-k, 1], [0, 1]], [[0, 1], [k, 1]], [[0, 1], [-k, 1]]])
    return toTrigDraft(a, b, unit)
  }
  const sharp = rng.pick(SHARP)
  const inQuadrant = { I: sharp, II: 180 - sharp, III: 180 + sharp, IV: 360 - sharp }
  if (plan === 'below' || plan === 'first') {
    const theta = plan === 'first' ? sharp : inQuadrant[rng.pick(['II', 'III', 'IV'] as const)]
    return fromTrigDraft(modulusFor(rng, theta), theta, unit)
  }
  const theta = inQuadrant[plan]
  return toTrigDraft(...partsOf(modulusFor(rng, theta), theta), unit)
}

export const CONVERT: PartsTemplate = {
  id: 'zt.convert',
  title: 'To and from trig form',
  description: 'Find the modulus and the argument of a complex number, or go back to a + bi.',
  draw,
}
