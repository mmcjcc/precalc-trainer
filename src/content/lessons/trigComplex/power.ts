/** zt.power: a power of a + bi with De Moivre's theorem. */
import { makePart, planOf } from '@/content/parts/build'
import { tex } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { powerCalc } from './calc'
import { argumentPart, inUnit, modulusPart, partsOf, unitOf } from './convert'
import {
  angleAnswer,
  angleTex,
  angleText,
  complexTex,
  complexText,
  directionOf,
  intoOneTurn,
  parts,
  pointPicture,
  RANGE,
  sizeOf,
  STANDARD_HINT,
  STANDARD_NUDGE,
  standardReveal,
  standardSlips,
  surdPower,
  turn,
  typed,
  type Surd,
  type Unit,
} from './write'

const RAISED: Record<number, string> = { 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸' }

const exactModulus = (a: Surd, b: Surd): Surd => {
  const square = a[0] ** 2 * a[1] + b[0] ** 2 * b[1]
  // The numbers here have a modulus of k√2 or 2k.
  const whole = Math.round(Math.sqrt(square))
  return whole ** 2 === square ? [whole, 1] : [Math.round(Math.sqrt(square / 2)), 2]
}

/** (a + bi)ⁿ in five steps. */
export function powerDraft(a: Surd, b: Surd, n: number, unit: Unit): PartsDraft {
  const r = exactModulus(a, b)
  const theta = directionOf(a, b)
  const big = surdPower(r, n)
  const raw = n * theta
  const at = turn(raw)
  const power = `z${RAISED[n]!}`
  const name = `z^{${n}}`
  const base = r[1] === 1 ? `${r[0]}` : `\\left(${tex(typed(r))}\\right)`
  const angle = (deg: number): string => angleTex(deg, unit)
  return {
    title: 'De Moivre’s theorem',
    prompt: `Let $z = ${complexTex(typed(a), typed(b))}$. Use De Moivre’s theorem to find $${name}$.`,
    figures: [pointPicture([sizeOf(a), sizeOf(b)])],
    parts: [
      modulusPart('a', 'Modulus of z', 'Start with $z$ itself. Find its modulus. Give the exact value.', a, b),
      argumentPart('b', 'Argument of z', `Find the argument $\\theta$ of $z$ in ${inUnit[unit]}, with ${RANGE[unit]}.`, a, b, unit, true),
      makePart(
        {
          id: 'c',
          label: `Modulus of ${power}`,
          ask: `Now find the modulus of $${name}$. Give the exact value.`,
          kind: 'exact',
          answer: typed(big),
          hint: 'Only the modulus goes here: a whole number, or a simplest radical like 3√11.',
          nudge: 'The power is a product of equal factors. What happens to the moduli in a product?',
          ruleCard: 'zt-power',
          reveal: [`$${base}^{${n}} = ${tex(typed(big))}$`],
          wrongNote: 'Start from the modulus of z and do to it what the exponent says. Keep any root exact.',
        },
        [{ id: 'zt_power_modulus_times', answer: typed([n * r[0], r[1]]), witness: 'You multiplied the modulus by the exponent.' }],
      ),
      makePart(
        {
          id: 'd',
          label: `Argument of ${power}`,
          ask: `Find the argument of $${name}$, again with ${RANGE[unit]}.`,
          ...angleAnswer(at, unit),
          nudge: 'Every factor turns by the same angle. How far do all the factors turn together, and where does that end up?',
          ruleCard: 'zt-power',
          reveal: [`$${n} \\cdot ${angle(theta)} = ${angle(raw)}$`, ...intoOneTurn(raw, unit)],
          wrongNote: 'Start from the argument of z, use the exponent, then take off whole turns until the angle is in the range.',
        },
        [{ id: 'zt_power_angle_unchanged', answer: angleText(theta, unit), witness: 'That is still the argument of z itself. The power turns further.' }],
      ),
      makePart(
        {
          id: 'e',
          label: 'Standard form',
          ask: `Write $${name}$ in the form $a + bi$. Give the exact number.`,
          kind: 'complex',
          answer: [complexText(...parts(big, at))],
          hint: STANDARD_HINT,
          nudge: STANDARD_NUDGE,
          ruleCard: 'zt-form',
          reveal: standardReveal(name, big, at, unit),
          wrongNote: 'Use the modulus and the argument of the power. Check the exact cosine and sine and their signs.',
        },
        [
          { id: 'zt_power_each_part', answer: complexText(typed(surdPower(a, n)), typed(surdPower(b, n))), witness: 'You raised the real part and the number in front of i to the power one by one. That leaves out all the cross terms.' },
          ...standardSlips(big, at),
        ],
      ),
    ],
    cards: ['zt-plane'],
    calc: powerCalc(a, b, n, r, theta, unit),
    params: { a: typed(a), b: typed(b), n, unit, wraps: raw !== at, variant: inUnit[unit] },
  }
}

interface Case {
  /** Its modulus as typed: k√2 or 2k. */
  r: string
  a: Surd
  b: Surd
  n: number
  /** Where the angle of the power lands. */
  to: number
  wraps: boolean
}

/** Whether a slip on the argument of z would give the argument of the power, which she still has to find. */
const slipLandsThere = (theta: number, to: number): boolean => {
  const mirrored = theta % 45 === 0 ? theta : turn(2 * (45 + 90 * Math.floor(theta / 90)) - theta)
  return (theta > 90 && turn(theta + 180) === to) || (mirrored !== theta && mirrored === to)
}

/** Every base ±k(1 ± i), ±k(1 ± √3 i), ±k(√3 ± i) with k from 1 to 4, and every exponent that makes a fair problem of it. */
const CASES: Case[] = [30, 45, 60, 120, 135, 150, 210, 225, 240, 300, 315, 330].flatMap((theta) =>
  [1, 2, 3, 4].flatMap((k) => {
    const r: Surd = theta % 45 === 0 ? [k, 2] : [2 * k, 1]
    const [a, b] = partsOf(r, theta)
    return [3, 4, 5, 6, 7, 8]
      .filter((n) => sizeOf(surdPower(r, n)) <= 1024)
      // At 0° the range of the question shows the answer; after whole turns, leaving the angle alone would be right.
      .filter((n) => turn(n * theta) !== 0 && turn((n - 1) * theta) !== 0)
      .filter((n) => !slipLandsThere(theta, turn(n * theta)))
      .map((n) => ({ r: typed(r), a, b, n, to: turn(n * theta), wraps: n * theta >= 360 }))
  }),
)

function draw(rng: Rng, seed: number): PartsDraft | null {
  const wraps = planOf(seed, { wraps: 72, inside: 28 }) === 'wraps'
  const open = CASES.filter((c) => c.wraps === wraps)
  // The modulus first, each as often as it has problems, so that the few of one modulus do not come around again and again.
  // Then the answer, then a base that leads to it: picked straight from the list, −64 (every ±1 ± i and its doubles to
  // the fourth or eighth) would crowd out the others.
  const { r } = rng.pick(open)
  const fit = open.filter((c) => c.r === r)
  const answers = [...new Map(fit.map((c) => [`${c.n} ${c.to}`, c])).values()]
  const { n, to } = rng.pick(answers)
  const { a, b } = rng.pick(fit.filter((c) => c.n === n && c.to === to))
  return powerDraft(a, b, n, unitOf(seed))
}

export const POWER: PartsTemplate = {
  id: 'zt.power',
  title: 'De Moivre’s theorem',
  description: 'Raise a complex number to a power through its modulus and argument.',
  draw,
}
