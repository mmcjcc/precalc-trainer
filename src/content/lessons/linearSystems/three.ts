/** sy.three: three equations in three letters, by eliminating x twice. */
import { makePart } from '@/content/parts/build'
import { gcd, inBrackets, tex, term } from '@/content/parts/format'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { matrixCalc } from './calc'
import { eliminate, eliminationLines, equation, plusTimes, pointText, show, type Line } from './write'

/** ax + by + cz = d. */
export type Row = readonly [number, number, number, number]

const LETTERS = ['x', 'y', 'z'] as const
const YZ = ['y', 'z'] as const

/** What is left of an equation when its x is eliminated with the first one, which starts with a plain x. */
const without = ([k, b, c, d]: Row, [, b1, c1, d1]: Row): Line => [b - k * b1, c - k * c1, d - k * d1]

function eliminatedPart(id: 'a' | 'b', first: Row, other: Row, which: 'second' | 'third'): Part {
  const [k, b, c, d] = other
  const [, b1, c1, d1] = first
  const [p, q, r] = without(other, first)
  const size = Math.abs(k)
  const op = k > 0 ? '-' : '+'
  const step = (v: number, v1: number): string => `${v} ${op} ${size === 1 ? '' : `${size}\\cdot `}${inBrackets(v1)}`
  const text = (y: number, z: number, right: number): string => equation([y, z], YZ, right)
  const did = k > 0 ? 'subtracted' : 'added'
  const against = k > 0 ? 'added' : 'subtracted'
  return makePart(
    {
      id,
      label: `Without x: first and ${which}`,
      ask: `Eliminate $x$ from the first and ${which} equations. Write the equation in $y$ and $z$ that is left.`,
      kind: 'equation',
      answer: text(p, q, r),
      vars: [...YZ],
      hint: 'Type a whole equation in y and z, with an equals sign. Any multiple of it is fine too.',
      nudge: `What do you have to multiply the first equation by, so that its x cancels the x of the ${which} one?`,
      ruleCard: 'sy-three',
      reveal: [
        `Take the ${which} equation and ${k > 0 ? 'subtract' : 'add'} ${size === 1 ? 'the first one' : `$${size}$ times the first one`}: $(${step(b, b1)})y + (${step(c, c1)})z = ${step(d, d1)}$.`,
        show(text(p, q, r)),
      ],
      wrongNote: `Go term by term: the y-terms, the z-terms, then the right sides. Treat each of them the same way.`,
    },
    [
      size > 1 && { id: 'sy_rhs_not_multiplied', answer: text(p, q, d - Math.sign(k) * d1), witness: 'You multiplied the left side of the first equation, but left its right side as it was.' },
      { id: 'sy_one_term_sign', answer: text(p, c + k * c1, r), witness: `You ${did} the y-terms and ${against} the z-terms. The whole equation gets one operation.` },
      { id: 'sy_one_term_sign', answer: text(b + k * b1, q, r), witness: `You ${did} the z-terms and ${against} the y-terms. The whole equation gets one operation.` },
      { id: 'sy_rhs_sign', answer: text(p, q, d + k * d1), witness: `You ${did} the left sides and ${against} the right sides.` },
    ],
  )
}

export function threeDraft(first: Row, second: Row, third: Row): PartsDraft {
  const [e2, e3] = [without(second, first), without(third, first)]
  const turned = ([p, q, r]: Line): Line => [q, p, r]
  const { D, R } = eliminate(turned(e2), turned(e3))
  const z = R / D
  const y = (e2[2] - e2[1] * z) / e2[0]
  const x = first[3] - first[1] * y - first[2] * z
  return {
    title: 'Three equations, three unknowns',
    prompt: 'Solve this system. Start by eliminating $x$ twice.',
    display: [first, second, third].map((e) => show(equation(e.slice(0, 3), LETTERS, e[3]))),
    parts: [
      eliminatedPart('a', first, second, 'second'),
      eliminatedPart('b', first, third, 'third'),
      makePart(
        {
          id: 'c',
          label: 'Solution',
          ask: 'Now find all three numbers. Write the solution as $(x, y, z)$.',
          kind: 'point',
          as: 'point',
          answer: [x, y, z].map(String),
          hint: 'Type the three numbers in order with commas between them, like (43, −47, 43/2).',
          nudge: 'Your two new equations are a system in two letters. Solve it first, then go back for the third letter.',
          ruleCard: 'sy-three',
          reveal: [
            `${eliminationLines(turned(e2), turned(e3), ([c, b, d]) => equation([b, c], YZ, d), tex(equation([D], ['z'], R)), 'new ').join(' ')}${D === 1 ? '' : ` So $z = ${z}$.`}`,
            `Put $z = ${z}$ into the first new equation: $${term(e2[0], 'y')}${plusTimes(e2[1], z)} = ${e2[2]}$, so $y = ${y}$.`,
            `From the first equation, $x = ${first[3]}${plusTimes(-first[1], y)}${plusTimes(-first[2], z)} = ${x}$.`,
          ],
          wrongNote: 'Put your three numbers into each of the first three equations. The one that fails shows which value to check.',
        },
        [{ id: 'sy_coordinates_swapped', answer: pointText([z, y, x]), witness: 'You wrote the numbers in the order you found them, with z first. The order is x, y, z.' }],
      ),
    ],
    calc: matrixCalc([first, second, third], `x = ${x}, y = ${y}, z = ${z}`.replace(/-/g, '−')),
    params: { x, y, z, k2: second[0], k3: third[0] },
  }
}

const coefficient = (rng: Rng): number => rng.intExcept(-5, 5, [0])

function draw(rng: Rng): PartsDraft | null {
  const [x, y, z] = [rng.int(-6, 6), rng.int(-6, 6), rng.int(-6, 6)] as const
  if (x === z || [x, y, z].filter((v) => v === 0).length > 1) return null
  const row = (k: number): Row => {
    const [b, c] = [coefficient(rng), coefficient(rng)]
    // Never minus signs all along the left side.
    const sign = k < 0 && b < 0 && c < 0 ? -1 : 1
    return [sign * k, sign * b, sign * c, sign * (k * x + b * y + c * z)]
  }
  const rows = [row(1), row(coefficient(rng)), row(coefficient(rng))] as const
  const [e2, e3] = [without(rows[1], rows[0]), without(rows[2], rows[0])]
  if (rows.some((r) => r.reduce(gcd) > 1)) return null
  const missing = [e2, e3].some(([p, q]) => p === 0 || q === 0)
  const large = [e2, e3].some(([p, q, r]) => Math.abs(p) > 15 || Math.abs(q) > 15 || Math.abs(r) > 60) || rows.some((r) => Math.abs(r[3]) > 40)
  if (missing || large || e2[0] * e3[1] === e2[1] * e3[0]) return null
  return threeDraft(...rows)
}

export const THREE: PartsTemplate = {
  id: 'sy.three',
  title: 'Three equations, three unknowns',
  description: 'Eliminate one letter twice, solve the two equations that are left, and find all three numbers.',
  draw,
}
