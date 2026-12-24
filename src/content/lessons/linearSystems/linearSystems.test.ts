/** Systems of equations: the kit's standard tests, every case worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { gradePart } from '@/content/parts/grade'
import { problemsOf } from '@/content/parts/check'
import { expectDraft, lessonContract, readNumbers, readPlain, solveAgain, sweep } from '@/content/parts/testing'
import type { Part, PartsAnswer, PartsDraft } from '@/content/parts/types'
import { SYSTEMS } from '.'
import type { AskedData } from './asked'
import { CARDS } from './cards'
import { circleParabolaDraft, lineCircleDraft, lineParabolaDraft, NONLINEAR } from './nonlinear'
import { threeDraft } from './three'
import { TWO, twoDraft } from './two'
import { parabolaItem } from './write'
import { breakEvenDraft, BUSINESSES, COINS, COIN_STORIES, coinDraft, mixtureDraft, MIXES, saleDraft, SALES, tripDraft, TRIPS, WORDS } from './words'

lessonContract(SYSTEMS)

/** Every value that a part's traps call by this id. */
const trapsOf = (draft: PartsDraft, part: number, id: string): string[] => draft.parts[part]!.traps.filter((t) => t.id === id).map((t) => t.answer)

describe('sy.two, by hand', () => {
  it('2x + 3y = 12; 4x − y = 10', () =>
    expectDraft(twoDraft([2, 3, 12], [4, -1, 10]), { a: 'one', b: '(3, 2)' }, { b: { sy_rhs_not_multiplied: '(11/7, 62/21)', sy_rhs_sign: '(-9/7, 34/7)', sy_coordinates_swapped: '(2, 3)' } }))
  it('3x + 2y = 4; 5x + 4y = 2', () =>
    expectDraft(twoDraft([3, 2, 4], [5, 4, 2]), { a: 'one', b: '(6, -7)' }, { b: { sy_rhs_not_multiplied: '(2, -1)', sy_rhs_sign: '(10, -13)', sy_coordinates_swapped: '(-7, 6)' } }))
  it('2x − 6y = 5; −3x + 9y = 4', () => {
    const d = twoDraft([2, -6, 5], [-3, 9, 4])
    expectDraft(d, { a: 'none' }, { a: { sy_none_as_infinite: 'many' } })
    expect(d.parts).toHaveLength(1)
  })
  it('4x − 2y = 6; −6x + 3y = −9', () => expectDraft(twoDraft([4, -2, 6], [-6, 3, -9]), { a: 'many', b: '2x - 3' }, { a: { sy_infinite_as_none: 'none' }, b: { term_across_sign: '-2x - 3' } }))

  it('the same slips when x is the letter she eliminates: 2x + 3y = 12; 4x − y = 10', () => {
    // Doubling the first left side only: 7y = 12 − 10, so y = 2/7. Subtracting left and adding right: 7y = 24 + 10.
    expectDraft(twoDraft([2, 3, 12], [4, -1, 10]), {}, { b: { sy_rhs_not_multiplied: '(39/7, 2/7)', sy_rhs_sign: '(-9/7, 34/7)' } })
  })
  it('nothing says how many parts there are before the first one is right', () => {
    for (const d of [twoDraft([2, 3, 12], [4, -1, 10]), twoDraft([2, -6, 5], [-3, 9, 4]), twoDraft([4, -2, 6], [-6, 3, -9])]) expect(d.countAfter).toBe('a')
  })
})

describe('sy.three, by hand', () => {
  it('1: x + y + z = 6', () =>
    expectDraft(
      threeDraft([1, 1, 1, 6], [2, -1, 1, 3], [3, 2, -1, 4]),
      { a: '-3y - z = -9', b: '-y - 4z = -14', c: '(1, 2, 3)' },
      { a: { sy_rhs_not_multiplied: '-3y - z = -3', sy_one_term_sign: '-3y + 3z = -9' }, b: { sy_rhs_not_multiplied: '-y - 4z = -2', sy_one_term_sign: '-y + 2z = -14' }, c: { sy_coordinates_swapped: '(3, 2, 1)' } },
    ))
  it('2: a multiplier of −1 has no slip of multiplying one side', () => {
    const d = threeDraft([1, 2, -1, -3], [2, 1, 1, 6], [-1, 3, 2, 1])
    expectDraft(d, { a: '-3y + 3z = 12', b: '5y + z = -2', c: '(2, -1, 3)' }, { a: { sy_rhs_not_multiplied: '-3y + 3z = 9', sy_one_term_sign: '-3y - z = 12' }, b: { sy_one_term_sign: '5y + 3z = -2' }, c: { sy_coordinates_swapped: '(3, -1, 2)' } })
    expect(trapsOf(d, 1, 'sy_rhs_not_multiplied')).toEqual([])
  })
  it('3: x − y + 2z = 1', () =>
    expectDraft(threeDraft([1, -1, 2, 1], [3, 1, -1, 8], [1, 4, -3, 11]), { a: '4y - 7z = 5', b: '5y - 5z = 10', c: '(2, 3, 1)' }, { a: { sy_rhs_not_multiplied: '4y - 7z = 7', sy_one_term_sign: '4y + 5z = 5' }, b: { sy_one_term_sign: '5y - z = 10' }, c: { sy_coordinates_swapped: '(1, 3, 2)' } }))
  it('4: x + 3y − 2z = −3', () =>
    expectDraft(
      threeDraft([1, 3, -2, -3], [4, 2, 1, -4], [-2, 1, 3, 11]),
      { a: '-10y + 9z = 8', b: '7y - z = 5', c: '(-2, 1, 2)' },
      { a: { sy_rhs_not_multiplied: '-10y + 9z = -1', sy_one_term_sign: '-10y - 7z = 8' }, b: { sy_rhs_not_multiplied: '7y - z = 8', sy_one_term_sign: '7y + 7z = 5' }, c: { sy_coordinates_swapped: '(2, 1, -2)' } },
    ))
  it('takes any multiple of the new equation, in any order', () => {
    const part = threeDraft([1, 1, 1, 6], [2, -1, 1, 3], [3, 2, -1, 4]).parts[0]!
    for (const typed of ['3y + z = 9', 'z = 9 - 3y', '-6y - 2z = -18', '9 = z + 3y']) expect(gradePart(part, { a: typed }).verdict, typed).toBe('correct')
  })
  it('the other two ways of treating one part of the equation differently: 1, by hand', () => {
    // −1 + 2·1 = 1 in front of y; 3 + 2·6 = 15 on the right.
    expectDraft(threeDraft([1, 1, 1, 6], [2, -1, 1, 3], [3, 2, -1, 4]), {}, { a: { sy_one_term_sign: 'y - z = -9', sy_rhs_sign: '-3y - z = 15' } })
  })
})

describe('sy.nonlinear, by hand', () => {
  it('x² + y² = 25; y = x + 1', () => {
    const d = lineCircleDraft(25, 1, 1, [[3, 4], [-4, -3]])
    expectDraft(d, { a: '2x^2 + 2x - 24 = 0', b: '(3, 4), (-4, -3)' }, { a: { power_over_sum: '2x^2 + 1 = 25' }, b: { sy_one_point_only: '(3, 4)', sy_pairs_mixed: '(3, -3), (-4, 4)', sy_extra_points: '(3, 4), (3, -4), (-4, 3), (-4, -3)' } })
    expectDraft(d, {}, { b: { sy_one_point_only: '(-4, -3)' } })
  })
  it('y = x² − 2x − 3; y = 2x − 3', () =>
    expectDraft(lineParabolaDraft([1, -2, -3], 2, -3, [[0, -3], [4, 5]]), { a: 'x^2 - 4x = 0', b: '(0, -3), (4, 5)' }, { b: { divide_by_variable: '(4, 5)', sy_pairs_mixed: '(0, 5), (4, -3)' } }))
  it('y = x² − 4; y = x + 2', () => expectDraft(lineParabolaDraft([1, 0, -4], 1, 2, [[3, 5], [-2, 0]]), { a: 'x^2 - x - 6 = 0', b: '(3, 5), (-2, 0)' }, { b: { sy_one_point_only: '(3, 5)', sy_pairs_mixed: '(3, 0), (-2, 5)' } }))
  it('x² + y² = 13; y = x² − 7', () => expectDraft(circleParabolaDraft(13, 1, 7, 2), { a: 'y^2 + y - 6 = 0', b: '(3, 2), (-3, 2), (2, -3), (-2, -3)' }, { b: { dropped_pm: '(3, 2), (2, -3)' } }))
  it('x² + y² = 25; y = x² − 5 has three points', () => {
    // y² + y − 20 = 0: y = 4 with x = ±3, and y = −5 with x = 0.
    expectDraft(circleParabolaDraft(25, 1, 5, 4), { a: 'y^2 + y - 20 = 0', b: '(3, 4), (-3, 4), (0, -5)' }, { b: { dropped_pm: '(3, 4), (0, -5)', sy_pairs_mixed: '(3, -5), (-3, -5), (0, 4)' } })
  })
  it('a term moved without changing its sign: y = x² − 4; y = x + 2, and x² = y + 7', () => {
    expectDraft(lineParabolaDraft([1, 0, -4], 1, 2, [[3, 5], [-2, 0]]), {}, { a: { term_across_sign: 'x^2 + x - 6 = 0' } })
    expectDraft(lineParabolaDraft([1, 0, -4], 1, 2, [[3, 5], [-2, 0]]), {}, { a: { term_across_sign: 'x^2 - x - 2 = 0' } })
    expectDraft(circleParabolaDraft(13, 1, 7, 2), {}, { a: { term_across_sign: 'y^2 + y - 20 = 0' } })
  })
})

describe('sy.words, by hand', () => {
  it('200 tickets for $1850', () => {
    const d = saleDraft(SALES[0]!, [12, 7], [90, 110])
    expect(readPlain(d.prompt)).toContain('200 tickets and takes in $1,850')
    expectDraft(d, { a: 'x + y = 200', b: '12x + 7y = 1850', c: '90; 110' }, { b: { sy_values_swapped: '7x + 12y = 1850' }, c: { sy_coordinates_swapped: '110; 90' } })
  })
  it('60 L at 30% from 20% and 50%', () => {
    const d = mixtureDraft(MIXES[4]!, 60, 30, [20, 50])
    expectDraft(d, { a: 'x + y = 60', b: '0.20x + 0.50y = 18', c: '40; 20' }, { b: { sy_values_swapped: '0.50x + 0.20y = 18', sy_percent_not_amount: '0.20x + 0.50y = 0.30' }, c: { sy_coordinates_swapped: '20; 40' } })
    expectDraft(d, { b: '20x + 50y = 1800' }, { b: { sy_percent_not_amount: '0.2x + 0.5y = 30' } })
  })
  it('48 miles, 3 hours with the current and 4 against it', () =>
    expectDraft(tripDraft(TRIPS[0]!, 48, 3, 4), { a: '3(x + y) = 48', b: '4(x - y) = 48', c: '14; 2' }, { b: { sy_current_same_way: '4(x + y) = 48' }, c: { sy_coordinates_swapped: '2; 14' } }))
  it('$1200 once, $8 each, sold at $14', () =>
    expectDraft(breakEvenDraft(BUSINESSES[0]!, 1200, 8, 14), { a: 'y = 1200 + 8x', b: 'y = 14x', c: '200; 2800' }, { a: { sy_fixed_cost_as_rate: 'y = 1208x' }, c: { sy_coordinates_swapped: '2800; 200' } }))
  it('coins, in dollars or in cents: 40 dimes and quarters worth $7.30', () => {
    // 18 dimes are $1.80 and 22 quarters are $5.50.
    const d = coinDraft(COIN_STORIES[0]!, [COINS.dime, COINS.quarter], [18, 22])
    expect(readPlain(d.prompt)).toContain('worth $7.30')
    expectDraft(d, { a: 'x + y = 40', b: '0.10x + 0.25y = 7.30', c: '18; 22' }, { b: { sy_values_swapped: '0.25x + 0.10y = 7.30' } })
    expectDraft(d, { b: '10x + 25y = 730' })
  })
})

it('a wrong equation with decimals is wrong, not a rounded version of the right one', () => {
  const d = mixtureDraft(MIXES[4]!, 60, 30, [20, 50])
  expect(gradePart(d.parts[0]!, { a: '0.2x + 0.5y = 18' }).verdict).toBe('wrong')
  expect(gradePart(d.parts[1]!, { b: '0.2x + 0.6y = 18' }).verdict).toBe('wrong')
  const coins = coinDraft(COIN_STORIES[0]!, [COINS.dime, COINS.quarter], [18, 22])
  expect(gradePart(coins.parts[0]!, { a: '0.10x + 0.25y = 7.30' }).verdict).toBe('wrong')
  expect(gradePart(coins.parts[1]!, { b: '10x + 25y = 7.30' }).verdict).toBe('wrong')
  const sale = saleDraft(SALES[0]!, [12, 7], [90, 110])
  for (const [typed, verdict] of [['y = 200 - x', 'correct'], ['x = 200 - y', 'correct'], ['12x + 7y = 1850', 'wrong'], ['x + y', 'invalid']] as const) expect(gradePart(sale.parts[0]!, { a: typed }).verdict, typed).toBe(verdict)
  const trip = tripDraft(TRIPS[0]!, 48, 3, 4)
  for (const typed of ['x + y = 16', '48/(x + y) = 3', '3x + 3y = 48', '48/3 = x + y']) expect(gradePart(trip.parts[0]!, { a: typed }).verdict, typed).toBe('correct')
})

it('the same roots are the same equation, however it is written', () => {
  const circle = lineCircleDraft(25, 1, 1, [[3, 4], [-4, -3]]).parts[0]!
  for (const typed of ['x^2 + x - 12 = 0', '2x^2 + 2x = 24', '(x - 3)(x + 4) = 0', 'x(x + 1) = 12']) expect(gradePart(circle, { a: typed }).verdict, typed).toBe('correct')
  for (const typed of ['x^2 + x + 12 = 0', 'x = 3', '(x + 3)(x - 4) = 0', 'x^2 = 20']) expect(gradePart(circle, { a: typed }).verdict, typed).toBe('wrong')
})

const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {}
let drawn: ReturnType<typeof sweep> | undefined
/** Some problems with graphs, drawn once for the tests below. */
const graphs = (): ReturnType<typeof sweep> => (drawn ??= sweep(SYSTEMS, NONLINEAR, env.SWEEP === '1' ? 400 : 40))

describe('what a student may read or type before she is done', () => {
  const says = (part: Part, typed: string): string => {
    const g = gradePart(part, { [part.id]: typed })
    return g.verdict === 'mistake' ? g.mistake : g.verdict
  }

  it('sy.two: the list of rule cards is the same for every outcome', () => {
    const { seen } = sweep(SYSTEMS, TWO, 40)
    expect(new Set(seen.map((s) => s.draft.params!.variant)).size).toBe(3)
    expect([...new Set(seen.map((s) => s.answer.ruleCards.join(', ')))]).toHaveLength(1)
  }, 600_000)

  it('sy.two: "exactly one" is worked by eliminating, as the hints say, without giving the point away', () => {
    // 9x − 6y = 21 and −x − 3y = −16: doubling the second and subtracting leaves 11x.
    const lines = twoDraft([9, -6, 21], [-1, -3, -16]).parts[0]!.reveal.map(readPlain).join(' ')
    expect(lines).toMatch(/Multiply the second equation by 2/)
    expect(lines).toMatch(/11x is still there/)
    expect(lines).not.toMatch(/\/|x ?= ?/)
  })

  it('sy.words: a true equation that is not the one asked for is no attempt', () => {
    const silver = mixtureDraft(MIXES[3]!, 280, 45, [40, 75]).parts[1]!
    for (const typed of ['0.40x + 0.75y = 0.45(x + y)', '40x + 75y = 45(x + y)', '0.4x + 0.75y = 0.45x + 0.45y']) expect(says(silver, typed), typed).toBe('invalid')
    for (const typed of ['0.40x + 0.75y = 126', '40x + 75y = 12600']) expect(says(silver, typed), typed).toBe('correct')
    for (const typed of ['0.40x + 0.75y = 0.55(x + y)', '0.40x + 0.75y = 280']) expect(says(silver, typed), typed).toBe('wrong')
    const boat = tripDraft(TRIPS[0]!, 48, 3, 4)
    for (const part of boat.parts.slice(0, 2)) expect(says(part, '3(x + y) = 4(x - y)')).toBe('invalid')
    // Already substituted: true, and only in one letter.
    expect(says(saleDraft(SALES[0]!, [12, 7], [90, 110]).parts[1]!, '12x + 7(200 - x) = 1850')).toBe('invalid')
  })

  it('sy.words: a number copied with its comma', () => {
    const sale = saleDraft(SALES[0]!, [12, 7], [90, 110])
    expect(says(sale.parts[1]!, '12x + 7y = 1,850')).toBe('correct')
    expect(says(sale.parts[1]!, '7x + 12y = 1,850')).toBe('sy_values_swapped')
    const candles = breakEvenDraft(BUSINESSES[0]!, 1450, 13, 18)
    expect(says(candles.parts[0]!, 'y = 1,450 + 13x')).toBe('correct')
    expect(says(candles.parts[0]!, 'y = 1,45 + 13x')).toBe('invalid')
  })

  it('sy.nonlinear: the substitution alone is only the start', () => {
    const line = lineParabolaDraft([2, -8, 4], -2, 0, [[1, -2], [2, -4]]).parts[0]!
    for (const typed of ['2x^2 - 8x + 4 = -2x', '2x^2 - 8x + 4 + 2x = 0', '2x^2 - 6x = -4 + 0x']) expect(says(line, typed), typed).toBe('invalid')
    for (const typed of ['2x^2 - 6x + 4 = 0', 'x^2 - 3x = -2', '0 = x^2 - 3x + 2', 'x^2 + 2 = 3x', '(x - 1)(x - 2) = 0', '2(x^2 - 3x + 2) = 0']) expect(says(line, typed), typed).toBe('correct')
    const circle = lineCircleDraft(45, -1, -3, [[3, -6], [-6, 3]]).parts[0]!
    for (const typed of ['x^2 + (-x - 3)^2 = 45', 'x^2 + x^2 + 6x + 9 = 45', '2x^2 + 6x + 9 = 45', '2x^2 + 6x + 9 - 45 = 0']) expect(says(circle, typed), typed).toBe('invalid')
    for (const typed of ['2x^2 + 6x = 36', 'x^2 + 3x - 18 = 0', 'x(x + 3) = 18']) expect(says(circle, typed), typed).toBe('correct')
    const both = circleParabolaDraft(61, -1, 31, 6, 'square').parts[0]!
    for (const typed of ['31 - y + y^2 = 61', 'y^2 - y = 61 - 31']) expect(says(both, typed), typed).toBe('invalid')
    for (const typed of ['y^2 - y - 30 = 0', 'y^2 - y = 30', 'y^2 = y + 30']) expect(says(both, typed), typed).toBe('correct')
    // The slip is named whether or not the terms are collected.
    expect(says(circle, 'x^2 + x^2 + 9 = 45')).toBe('power_over_sum')
  })

  it('sy.nonlinear: x² + y = 31 moved over as x² = y + 31', () => {
    // y² + y + 31 = 61.
    const d = circleParabolaDraft(61, -1, 31, 6, 'square')
    expect(readPlain(d.display![1]!)).toBe('x^2+y=31')
    expectDraft(d, { a: 'y^2 - y - 30 = 0' }, { a: { term_across_sign: 'y^2 + y - 30 = 0' } })
    expect(trapsOf(d, 0, 'term_across_sign')).toHaveLength(1)
  })

  it('sy.nonlinear: no "y = −1 = −1", and a circle large enough to see', () => {
    const { seen } = graphs()
    for (const { seed, answer } of seen) {
      for (const line of answer.parts.flatMap((p) => p.reveal)) for (const m of line.matchAll(/\$([^$]*)\$/g)) {
        const sides = m[1]!.split('=').map((t) => t.trim())
        expect(sides.filter((t, i) => i > 0 && t === sides[i - 1]), `seed ${seed}: ${line}`).toEqual([])
      }
      if (!/circle/.test(String(answer.parts[1]!.figureAfter?.kind === 'plot' && answer.parts[1]!.figureAfter.spec.ariaLabel))) continue
      const figure = answer.parts[1]!.figureAfter!
      const r2 = Number(/=(\d+)/.exec(readPlain(answer.display![0]!).replace(/\s/g, ''))![1])
      if (figure.kind === 'plot') expect((2 * Math.sqrt(r2)) / (figure.spec.x[1] - figure.spec.x[0]), `seed ${seed}`).toBeGreaterThan(0.35)
    }
  }, 600_000)

  it('a parabola is drawn from edge to edge, through its vertex', () => {
    for (const [coeffs, window] of [[[2, -8, 4], { x: [-7, 8], y: [-7, 8] }], [[-0.5, 0, 14], { x: [-15, 16], y: [-10, 21] }], [[-1, 3, 5], { x: [-10, 11], y: [-9, 12] }]] as const) {
      const [a, b, c] = coeffs
      const w = { x: [...window.x] as [number, number], y: [...window.y] as [number, number] }
      const item = parabolaItem([a, b, c], w, 'navy')
      const points = item.kind === 'curve' ? item.pieces.flat() : []
      for (const [x, y] of points) expect(Math.abs(y - (a * x * x + b * x + c))).toBeLessThan(0.02)
      const edge = a > 0 ? w.y[1] : w.y[0]
      for (const end of [points[0]!, points.at(-1)!]) expect(end[1]).toBeCloseTo(edge, 3)
      expect(points.some(([x]) => Math.abs(x + b / (2 * a)) < 1e-3)).toBe(true)
    }
  })

  it('no equation can be read before it is asked for', () => {
    // The equations here are graded by the lesson's own checker, and there the gate only looks for the answer as it is written.
    // This holds them to what it asks of the kit's equation parts: no line that would be taken as right.
    for (const [template, { seen }] of [[NONLINEAR, graphs()], [WORDS, sweep(SYSTEMS, WORDS, env.SWEEP === '1' ? 400 : 40)]] as const) {
      for (const { seed, draft, answer } of seen) {
        const parts = answer.parts.map((p): Part => (p.kind === 'custom' ? ({ ...p, ...(p.data as AskedData).part } as Part) : p))
        expect(parts.some((p) => p.kind === 'equation')).toBe(true)
        expect(problemsOf({ ...answer, parts }, { cards: CARDS, mistakes: SYSTEMS.mistakes }, draft), `${template.id}, seed ${seed}`).toEqual([])
      }
    }
  }, 600_000)
})

// --- solved again from the printed words, with plain Math and none of the lesson's code ------------------------------

/** "2x - 3y = 12" as its coefficients of these letters and the right side. */
function coefficients(line: string, letters: string): number[] {
  const [left, right] = readPlain(line).replace(/\s+/g, '').split('=') as [string, string]
  return [...[...letters].map((v) => {
    const m = new RegExp(`([+-]?\\d*)${v}(?!\\^)`).exec(left)
    return !m ? 0 : m[1] === '' || m[1] === '+' ? 1 : m[1] === '-' ? -1 : Number(m[1])
  }), Number(right)]
}

const det = (m: number[][]): number => (m.length === 2 ? m[0]![0]! * m[1]![1]! - m[0]![1]! * m[1]![0]! : m[0]!.reduce((s, v, j) => s + (j % 2 ? -1 : 1) * v * det(m.slice(1).map((r) => r.filter((_, k) => k !== j))), 0))

/** Cramer's rule: another route than the lesson's elimination. */
function cramer(rows: number[][]): number[] {
  const n = rows.length
  const D = det(rows.map((r) => r.slice(0, n)))
  return Array.from({ length: n }, (_, j) => det(rows.map((r) => r.slice(0, n).map((v, k) => (k === j ? r[n]! : v)))) / D)
}

solveAgain(SYSTEMS, 'sy.two', (p) => {
  const [e, f] = p.display!.map((line) => coefficients(line, 'xy')) as [number[], number[]]
  if (det([e.slice(0, 2), f.slice(0, 2)]) !== 0) return { a: 'one', b: cramer([e, f]) }
  if (e[0]! * f[2]! !== f[0]! * e[2]!) return { a: 'none' }
  // Two points of the line give its slope and its height.
  const at = (x: number): number => (e[2]! - e[0]! * x) / e[1]!
  const thirds = (v: number): string => `(${Math.round(6 * v)}/6)`
  return { a: 'many', b: `${thirds(at(1) - at(0))}x + ${thirds(at(0))}` }
})

solveAgain(SYSTEMS, 'sy.three', (p) => {
  const rows = p.display!.map((line) => coefficients(line, 'xyz')) as [number[], number[], number[]]
  // Solving the first equation for x and putting it into another one: a line in y and z.
  const [, b, c, d] = rows[0] as [number, number, number, number]
  const put = ([k, y, z, r]: number[]): string => `${k}*(${d} - (${b})*y - (${c})*z) + (${y})*y + (${z})*z = ${r}`
  return { a: put(rows[1]), b: put(rows[2]), c: cramer(rows) }
})

/** The whole-number points from −9 to 9 on both graphs, by trying them all. */
function meetings(p: PartsAnswer): string {
  const holds = p.display!.map((line) => {
    const js = readPlain(line).replace(/\s+/g, '').replace(/\^2/g, '**2').replace(/(\d|\))(?=[xy])/g, '$1*').replace(/-([xy])\*\*/g, '-1*$1**')
    const [l, r] = js.split('=')
    return new Function('x', 'y', `return Math.abs((${l}) - (${r})) < 1e-9`) as (x: number, y: number) => boolean
  })
  const out: string[] = []
  for (let x = -10; x <= 10; x++) for (let y = -10; y <= 10; y++) if (holds.every((h) => h(x, y))) out.push(`(${x}, ${y})`)
  return out.join(', ')
}

/** The one-letter equation: the product of (letter − root) over its two different roots, from the points alone. */
function fromRoots(points: string, letter: 'x' | 'y'): string {
  const values = [...points.matchAll(/\((-?\d+), (-?\d+)\)/g)].map((m) => Number(m[letter === 'x' ? 1 : 2]))
  const roots = [...new Set(values)]
  expect(roots).toHaveLength(2)
  return `${roots.map((r) => `(${letter} - (${r}))`).join('')} = 0`
}

solveAgain(SYSTEMS, 'sy.nonlinear', (p) => {
  const points = meetings(p)
  return { a: fromRoots(points, /equation in \$y\$/.test(p.parts[0]!.ask!) ? 'y' : 'x'), b: points }
})

solveAgain(SYSTEMS, 'sy.words', (p) => {
  const text = readPlain(p.prompt)
  const n = readNumbers(p.prompt).map((v) => Math.abs(v))
  if (/%/.test(text)) {
    const [T, r, first, second] = n as [number, number, number, number]
    const [x, y] = cramer([[1, 1, T], [first, second, r * T]]) as [number, number]
    return { a: `x + y = ${T}`, b: `${first}x + ${second}y = ${r * T}`, c: [x, y] }
  }
  if (/wind|current|stream|river/.test(text)) {
    const d = Math.max(...n)
    const [t1, t2] = [...text.matchAll(/(\d+) hours/g)].map((m) => Number(m[1])) as [number, number]
    return { a: `x + y = ${d}/${t1}`, b: `x - y = ${d}/${t2}`, c: [(d / t1 + d / t2) / 2, (d / t1 - d / t2) / 2] }
  }
  if (/to make/.test(text)) {
    const [F, c, price] = n as [number, number, number]
    return { a: `y - ${c}x = ${F}`, b: `y/x = ${price}`, c: [F / (price - c), (price * F) / (price - c)] }
  }
  // Things worth money: the values are printed, or known from the coins' names.
  const names = /number of (.+?) and y the number of (.+?)\./.exec(text)!.slice(1)
  const cents = names.map((name) => ({ nickels: 5, dimes: 10, quarters: 25 })[name] ?? (/bill/.test(name) ? 100 * Number(/\d+/.exec(name)![0]) : null))
  const dollars = [...text.matchAll(/\$([\d,]+(?:\.\d+)?)(?!\d| bill)/g)].map((m) => Number(m[1]!.replace(/,/g, '')))
  const total = Math.round(100 * dollars[0]!)
  const [p1, p2] = cents[0] === null ? [100 * dollars[1]!, 100 * dollars[2]!] : (cents as [number, number])
  const count = n[0]!
  const x = (total - p2 * count) / (p1 - p2)
  return { a: `y = ${count} - x`, b: `${p1}x + ${p2}y = ${total}`, c: [x, count - x] }
})
