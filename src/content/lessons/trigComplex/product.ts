/** zt.product: multiply and divide two numbers in trig form. */
import { makePart, planOf } from '@/content/parts/build'
import { frac } from '@/content/parts/format'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { productCalc, type Factor } from './calc'
import { inUnit, unitOf } from './convert'
import {
  angleAnswer,
  angleTex,
  angleText,
  complexText,
  intoOneTurn,
  isSpecial,
  onAxis,
  pairPicture,
  parts,
  pointAt,
  RANGE,
  resultPicture,
  STANDARD_HINT,
  STANDARD_NUDGE,
  standardReveal,
  standardSlips,
  trigFormTex,
  turn,
  type Unit,
} from './write'

export type Operation = 'product' | 'quotient'

/** z = r₁(cos θ₁ + i sin θ₁) and w = r₂(…): the modulus and the argument of zw or z/w, and the number itself when its angle is special. */
export function productDraft(op: Operation, z: Factor, w: Factor, unit: Unit): PartsDraft {
  const times = op === 'product'
  const size = times ? z.r * w.r : z.r / w.r
  const raw = times ? z.deg + w.deg : z.deg - w.deg
  const theta = turn(raw)
  const special = isSpecial(theta)
  const name = times ? 'zw' : '\\dfrac{z}{w}'
  const plainName = times ? 'zw' : 'z/w'
  const angle = (deg: number): string => angleTex(deg, unit)
  /** The slip as she gets it, and the same direction inside one turn. */
  const both = (id: 'zt_angles_multiplied' | 'zt_quotient_angles_added' | 'zt_quotient_reversed', deg: number, witness: string): Part['traps'] => [
    { id, answer: angleText(deg, unit), witness },
    ...(turn(deg) === deg ? [] : [{ id, answer: angleText(turn(deg), unit), witness: `${witness} Whole turns do not change that direction.` }]),
  ]
  const result = [
    makePart(
      {
        id: 'a',
        label: `Modulus of ${plainName}`,
        ask: `Find the modulus of $${name}$.`,
        kind: 'exact',
        answer: frac(size),
        hint: 'Only the modulus goes here: one number.',
        nudge: 'The modulus is a distance from zero. What does the operation do to the two distances?',
        ruleCard: times ? 'zt-product' : 'zt-quotient',
        reveal: [`$${z.r} ${times ? '\\cdot' : '\\div'} ${w.r} = ${size}$`],
        wrongNote: 'Use the two numbers in front of the parentheses, and the same operation as in the question.',
      },
      [{ id: 'zt_moduli_added', answer: String(times ? z.r + w.r : z.r - w.r), witness: times ? 'You added the two moduli.' : 'You subtracted the two moduli.' }],
    ),
    makePart(
      {
        id: 'b',
        label: `Argument of ${plainName}`,
        ask: `Find the argument $\\theta$ of $${name}$ in ${inUnit[unit]}, with ${RANGE[unit]}.`,
        ...angleAnswer(theta, unit),
        nudge: times ? 'Multiplying by a number turns by its angle. Here two turns follow each other.' : 'Multiplying by a number turns by its angle. Dividing undoes that turn.',
        ruleCard: times ? 'zt-product' : 'zt-quotient',
        reveal: [`$${angle(z.deg)} ${times ? '+' : '-'} ${angle(w.deg)} = ${angle(raw)}$`, ...intoOneTurn(raw, unit)],
        wrongNote: 'Only the two arguments matter here. Check your arithmetic, and that the angle is inside the range asked for.',
        figureAfter: resultPicture(pointAt(size, theta), theta, unit, plainName, op),
      },
      times
        ? unit === 'deg'
          ? both('zt_angles_multiplied', z.deg * w.deg, 'You multiplied the two arguments.')
          : []
        : [
            ...both('zt_quotient_reversed', w.deg - z.deg, 'You took the argument of the top away from the argument of the bottom.'),
            ...both('zt_quotient_angles_added', raw + 2 * w.deg, 'You added the two arguments, as for a product.'),
          ],
    ),
  ]
  if (special) {
    result.push(
      makePart(
        {
          id: 'c',
          label: 'Standard form',
          ask: `Write $${name}$ in the form $a + bi$. Give the exact number.`,
          kind: 'complex',
          answer: [complexText(...parts([size, 1], theta))],
          hint: STANDARD_HINT,
          nudge: STANDARD_NUDGE,
          ruleCard: 'zt-form',
          reveal: standardReveal(name, [size, 1], theta, unit),
          wrongNote: 'Check the exact cosine and sine of your angle, their signs, and that the modulus multiplies both.',
        },
        standardSlips([size, 1], theta),
      ),
    )
  }
  return {
    title: times ? 'Multiply in trigonometric form' : 'Divide in trigonometric form',
    prompt: `Find the ${times ? 'product' : 'quotient'} $${name}$ of these two numbers.`,
    display: [`z = ${trigFormTex([z.r, 1], z.deg, unit)}`, `w = ${trigFormTex([w.r, 1], w.deg, unit)}`].map((line) => `$${line}$`),
    figures: [pairPicture(pointAt(z.r, z.deg), pointAt(w.r, w.deg))],
    parts: result,
    // The third part is there exactly when the angle has exact values, so the count would describe the angle.
    countAfter: 'b',
    calc: productCalc(z, w, times, size, theta, unit),
    params: { r1: z.r, a1: z.deg, r2: w.r, a2: w.deg, unit, wraps: raw !== theta, variant: `${op}${special ? ' to a + bi' : ''}, ${inUnit[unit]}` },
  }
}

/** Pairs of moduli. `even`: the result is even, so that a special angle leaves no fraction. */
function moduli(rng: Rng, op: Operation, even: boolean): [number, number] | null {
  if (op === 'product') {
    const [r1, r2] = [rng.int(2, 15), rng.int(2, 9)]
    return (even && (r1 * r2) % 2 !== 0) || r1 * r2 === r1 + r2 ? null : [r1, r2]
  }
  // Never 2: the difference of the moduli is then the modulus of w, and copying that is no subtraction.
  const size = even ? 2 * rng.int(2, 6) : rng.int(3, 12)
  // Nor the modulus of w itself, which would make copying it right.
  const bottoms = [2, 3, 4, 5, 6, 7, 8, 9].filter((r) => r * size <= 40 && r !== size)
  const r2 = rng.pick(bottoms)
  return [r2 * size, r2]
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { 'product special': 25, 'product plain': 25, 'quotient special': 25, 'quotient plain': 25 })
  const op: Operation = plan.startsWith('product') ? 'product' : 'quotient'
  const special = plan.endsWith('special')
  const unit = unitOf(seed)
  const step = unit === 'deg' ? 5 : 15
  const angles = Array.from({ length: 360 / step - 1 }, (_, i) => (i + 1) * step)
  // At 0° the answer is a plain real number; a quotient at 180° is the same whichever way round you subtract.
  const theta = rng.pick(angles.filter((a) => isSpecial(a) === special && !(op === 'quotient' && a === 180)))
  const pair = moduli(rng, op, special && !onAxis(theta))
  if (!pair) return null
  const outside = rng.chance(0.5)
  const starts = angles.flatMap((a1): [number, number][] => {
    const a2 = turn(op === 'product' ? theta - a1 : a1 - theta)
    const raw = op === 'product' ? a1 + a2 : a1 - a2
    if (onAxis(a1) || onAxis(a2) || a1 === a2 || a1 < 10 || a2 < 10) return []
    // Multiplying the arguments must not lead to their sum, nor to their difference: she may have subtracted.
    if (op === 'product' && [theta, turn(a1 - a2), turn(a2 - a1)].includes(turn(a1 * a2))) return []
    return (raw !== theta) === outside ? [[a1, a2]] : []
  })
  if (starts.length === 0) return null
  const [a1, a2] = rng.pick(starts)
  return productDraft(op, { r: pair[0], deg: a1 }, { r: pair[1], deg: a2 }, unit)
}

export const PRODUCT: PartsTemplate = {
  id: 'zt.product',
  title: 'Multiply and divide',
  description: 'Find the modulus and the argument of a product or a quotient of two numbers in trig form.',
  draw,
}
