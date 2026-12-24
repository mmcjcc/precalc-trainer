/** sy.two: how many solutions two linear equations have, and what they are. */
import { makePart, planOf } from '@/content/parts/build'
import { frac, gcd, poly, signed, sum, term, tex, type Coeff } from '@/content/parts/format'
import type { PartChoice, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { XY } from '@/shared/plot'
import { crossingCalc } from './calc'
import { dot, eliminate, eliminationLines, eliminationSteps, equation, lineItem, plane, pointText, show, times, windowAround, type Line } from './write'

const written = ([a, b, c]: Line): string => equation([a, b], ['x', 'y'], c)

const COUNTS: readonly PartChoice[] = [
  { id: 'one', text: 'Exactly one solution' },
  { id: 'none', text: 'No solution' },
  { id: 'many', text: 'Infinitely many solutions' },
]

/** What a slip on the right sides leads to, whichever letter she eliminated: her value N/D and the other one from equation 1. */
function slipPoint([a, b, c]: Line, eliminated: 'x' | 'y', N: number, D: number): string {
  const [keep, gone] = eliminated === 'y' ? [a, b] : [b, a]
  const pair = [frac(N, D), frac(c * D - keep * N, gone * D)]
  return pointText(eliminated === 'y' ? pair : pair.reverse())
}

function rightSideSlips(e1: Line, e2: Line): PartTrap[] {
  const turned = ([a, b, c]: Line): Line => [b, a, c]
  const routes = [
    { gone: 'y', ...eliminate(e1, e2) },
    { gone: 'x', ...eliminate(turned(e1), turned(e2)) },
  ] as const
  return [
    ...routes.map(({ gone, s, D }): PartTrap => ({ id: 'sy_rhs_not_multiplied', answer: slipPoint(e1, gone, e1[2] + s * e2[2], D), witness: 'You multiplied the left side of an equation, but left its right side as it was.' })),
    ...routes.map(({ gone, m1, m2, s, D }): PartTrap => ({ id: 'sy_rhs_sign', answer: slipPoint(e1, gone, m1 * e1[2] - s * m2 * e2[2], D), witness: `You ${s === 1 ? 'added the left sides but subtracted' : 'subtracted the left sides but added'} the right sides.` })),
  ]
}

/** y = -(a/b)x + c/b, typed, and the same with the sign of the x-term lost. */
const slopeOf = ([a, b]: Line, sign: 1 | -1 = 1): Coeff => [-a * sign, b]
const solvedForY = (e: Line, sign: 1 | -1 = 1): string => poly([slopeOf(e, sign), [e[2], e[1]]])

export function twoDraft(e1: Line, e2: Line): PartsDraft {
  const { D, R } = eliminate(e1, e2)
  const count = D !== 0 ? 'one' : R === 0 ? 'many' : 'none'
  const x = R / D
  const y = (e1[2] - e1[0] * x) / e1[1]
  const window = windowAround(count === 'one' ? [[x, y]] : ([e1, e2].flatMap(([a, b, c]) => [[0, c / b], ...(Math.abs(c / a) <= 9 ? [[c / a, 0]] : [])]) as XY[]))
  const both = [lineItem(e1, 'navy'), lineItem(e2, 'teal', count === 'many')]
  const figureAfter =
    count === 'one'
      ? plane(window, [...both, dot([x, y])], 'A coordinate plane with the two lines crossing at one marked point.')
      : plane(window, both, count === 'none' ? 'A coordinate plane with two parallel lines.' : 'A coordinate plane with one line drawn over the other.')
  const leftOver = `0 = ${R}`
  const steps = eliminationSteps(e1, e2, written)

  return {
    title: 'Two linear equations',
    prompt: 'How many solutions does this system have? If it has any, describe them.',
    display: [e1, e2].map((e) => show(written(e))),
    countAfter: 'a',
    // The same cards in the same order for every outcome: the list under "Related rule" would otherwise tell it.
    cards: ['sy-describe'],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Number of solutions',
          ask: 'How many solutions does the system have?',
          kind: 'choice',
          answer: count,
          choices: [...COUNTS],
          nudge: 'Try to make one letter cancel. Then look at what is left over: is there still a letter in it?',
          ruleCard: 'sy-count',
          reveal:
            count === 'one'
              ? [...steps.multiplied, `${steps.combine}. The $y$-terms cancel, but $${term(D, 'x')}$ is still there. So only one value of $x$ works, and the lines cross exactly once.`]
              : [...eliminationLines(e1, e2, written, leftOver), count === 'none' ? 'That is never true, so there is no solution.' : 'That is always true. Both equations describe the same line, so there are infinitely many solutions.'],
          wrongNote: 'Multiply the equations until one letter cancels. See whether the other letter cancels too, and if it does, whether the statement left over is true.',
          ...(count === 'none' ? { figureAfter } : {}),
        },
        [
          count === 'none' && { id: 'sy_none_as_infinite', answer: 'many', witness: 'You read the statement that is left over as one that is always true. Check it again.' },
          count === 'many' && { id: 'sy_infinite_as_none', answer: 'none', witness: 'You read the statement that is left over as an impossible one. Check it again.' },
        ],
      ),
      ...(count === 'one'
        ? [
            makePart(
              {
                id: 'b',
                label: 'Solution',
                ask: 'Find the solution. Write it as a point $(x, y)$.',
                kind: 'point',
                as: 'point',
                answer: [String(x), String(y)],
                nudge: 'Which letter is easier to cancel? Multiply whole equations until its two coefficients match.',
                ruleCard: 'sy-describe',
                reveal: [
                  ...eliminationLines(e1, e2, written, tex(equation([D], ['x'], R))),
                  `${D === 1 ? '' : `So $x = ${x}$. `}Put $x = ${x}$ into the first equation: $${times(e1[0], x)}${signed(e1[1], 'y')} = ${e1[2]}$, so $y = ${y}$.`,
                ],
                wrongNote: 'Put your numbers into both equations. The one that does not work tells you where to look.',
                figureAfter,
              },
              [...rightSideSlips(e1, e2), { id: 'sy_coordinates_swapped', answer: pointText([y, x]), witness: 'You put the value of y first. A point lists x first and y second.' }],
            ),
          ]
        : []),
      ...(count === 'many'
        ? [
            makePart(
              {
                id: 'b',
                label: 'The line of solutions',
                ask: 'Every point of one line is a solution. Write $y$ in terms of $x$ for that line.',
                kind: 'expression',
                answer: solvedForY(e1),
                vars: ['x'],
                nudge: 'Either equation will do, because they describe the same line. Get y alone.',
                ruleCard: 'sy-describe',
                reveal: [...(e1[1] === 1 ? [] : [`Move the x-term: ${show(equation([e1[1]], ['y'], sum([[-e1[0], 'x'], [e1[2], '']])))}.`]), `So ${show(`y = ${solvedForY(e1)}`)}.`],
                wrongNote: 'Put $x = 0$ into one of the equations and into your formula. Both should give the same y.',
                figureAfter,
              },
              [{ id: 'term_across_sign', answer: solvedForY(e1, -1), witness: 'You moved the x-term to the other side and kept its sign.' }],
            ),
          ]
        : []),
    ],
    calc:
      count === 'one'
        ? crossingCalc({ y1: forCalc(e1), y2: forCalc(e2), sees: `It shows X = ${x} and Y = ${y}.`.replace(/-/g, '−') })
        : crossingCalc({ y1: forCalc(e1), y2: forCalc(e2), noCrossing: true, sees: count === 'none' ? 'The two lines run side by side and never meet.' : 'You see only one line, because the second is drawn over the first.' }),
    params: { a1: e1[0], b1: e1[1], c1: e1[2], a2: e2[0], b2: e2[1], c2: e2[2], variant: count },
  }
}

/** y as it is typed into a calculator: "(12-2x)/3". */
const forCalc = ([a, b, c]: Line): string => {
  const top = sum([[c, ''], [-a, 'x']]).replace(/ /g, '')
  return b === 1 ? top : `(${top})/${b < 0 ? `(${b})` : b}`
}

// --- the draw ------------------------------------------------------------------------------------------------

const coefficient = (rng: Rng): number => rng.intExcept(-9, 9, [0])

/** Most equations start with a positive term, as they do in a book. The same rule for every outcome, so that it tells nothing. */
const tidied = (rng: Rng, [a, b, c]: Line): Line => (a < 0 && rng.chance(0.7) ? [-a, -b, -c] : [a, b, c])

function drawOne(rng: Rng): PartsDraft | null {
  const x = coefficient(rng)
  const y = rng.intExcept(-9, 9, [0, x])
  const e = (): Line => {
    const [a, b] = [coefficient(rng), coefficient(rng)]
    return tidied(rng, [a, b, a * x + b * y])
  }
  const [e1, e2] = [e(), e()]
  const { D } = eliminate(e1, e2)
  if (D === 0 || Math.abs(D) > 60 || [e1, e2].some((q) => q[2] === 0 || Math.abs(q[2]) > 60)) return null
  return twoDraft(e1, e2)
}

/** Left sides ax + by in lowest terms, b being 1, 2 or 3 so that the line comes out clean, with two different multiples of each. */
const LEFT_SIDES: readonly { a: number; b: number; pairs: [number, number][] }[] = [1, 1, 2, 3].flatMap((b) => {
  const slopes = Array.from({ length: 15 }, (_, i) => i - 7).filter((a) => a !== 0 && gcd(a, b) === 1)
  return slopes.map((a) => {
    const multiples = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].filter((k) => Math.abs(k * a) <= 9 && Math.abs(k * b) <= 9)
    return { a, b, pairs: multiples.flatMap((m) => multiples.filter((n) => Math.abs(n) !== Math.abs(m)).map((n): [number, number] => [m, n])) }
  })
}).filter((side) => side.pairs.length > 0)

/** Two multiples of one left side. The right sides are in the same ratio (one line) or not (parallel lines). */
function drawProportional(rng: Rng, same: boolean): PartsDraft | null {
  const { a, b, pairs } = rng.pick(LEFT_SIDES)
  const [m, n] = rng.pick(pairs)
  const height = rng.intExcept(-8, 8, [0])
  if (same) return twoDraft(tidied(rng, [m * a, m * b, m * b * height]), tidied(rng, [n * a, n * b, n * b * height]))
  // Near misses, so that a glance at the right sides does not settle it.
  const [c1, c2] = [m * b * height, n * b * height + rng.intExcept(-9, 9, [0])]
  return c2 === 0 || Math.abs(c1) > 60 || Math.abs(c2) > 60 ? null : twoDraft(tidied(rng, [m * a, m * b, c1]), tidied(rng, [n * a, n * b, c2]))
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { one: 55, none: 22, many: 23 })
  return plan === 'one' ? drawOne(rng) : drawProportional(rng, plan === 'many')
}

export const TWO: PartsTemplate = {
  id: 'sy.two',
  title: 'Two linear equations',
  description: 'Decide whether two lines cross, never meet or are the same line, and find the solution.',
  draw,
}
