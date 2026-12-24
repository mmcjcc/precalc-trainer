/** The lesson on the slope of a curve: the kit's standard tests, every case worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { drawLesson, lessonOf } from '@/content/parts/define'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, readPlain, solveAgain } from '@/content/parts/testing'
import type { PartsAnswer, PartsDraft } from '@/content/parts/types'
import '../limits'
import { DERIVATIVE_INTRO } from '.'
import { polyCurve, reciprocalCurve, rootCurve } from './curves'
import { functionDraft } from './function'
import { MISTAKES } from './mistakes'
import { CARTS, HAND_FT, HAND_M, HIGH_FT, HIGH_M, LOW_FT, rateDraft } from './rate'
import { slopeDraft } from './slope'
import { tangentDraft } from './tangent'

lessonContract(DERIVATIVE_INTRO, {
  repeats: {
    'dv.rate/d': { max: 0.3, reason: 'the time of rest is a small whole number or a half, so that it can be worked out by hand' },
  },
})

describe('dv.slope, by hand', () => {
  it('x² + 3x at 2', () =>
    expectDraft(slopeDraft(polyCurve([1, 3, 0]), 2), { a: 'h^2 + 7h + 10', b: 'h + 7', c: '7' }, { a: { dq_fx_plus_h: '10 + h', dq_fx_plus_fh: 'h^2 + 3h + 10' }, b: { dq_partial_cancel: 'h^2 + 7', dq_forgot_divide: 'h^2 + 7h' }, c: { dv_value_for_slope: '10' } }))
  it('5 − 2x² at −1', () =>
    expectDraft(
      slopeDraft(polyCurve([-2, 0, 5]), -1),
      { a: '3 + 4h − 2h^2', b: '4 − 2h', c: '4' },
      { a: { dq_fx_plus_h: '3 + h', dq_fx_plus_fh: '8 − 2h^2', power_over_sum: '3 − 2h^2' }, b: { dq_partial_cancel: '4 − 2h^2', dq_forgot_divide: '4h − 2h^2' }, c: { dv_value_for_slope: '3' } },
    ))
  it('1/x at 2', () =>
    expectDraft(
      slopeDraft(reciprocalCurve(1), 2),
      { a: '1/(2 + h)', b: '−1/(2(2 + h))', c: '−1/4' },
      { a: { dq_fx_plus_h: '1/2 + h', dq_fx_plus_fh: '1/2 + 1/h' }, b: { dv_reciprocal_sign: '1/(2(2 + h))', dq_forgot_divide: '−h/(2(2 + h))' }, c: { dv_reciprocal_sign: '1/4', dv_value_for_slope: '1/2' } },
    ))
  it('√x at 9', () =>
    expectDraft(
      slopeDraft(rootCurve(), 9),
      { a: '√(9 + h)', b: '1/(√(9 + h) + 3)', c: '1/6' },
      { a: { dq_fx_plus_h: '3 + h', dq_fx_plus_fh: '3 + √h' }, b: { dq_forgot_divide: 'h/(√(9 + h) + 3)' }, c: { lm_conjugate_upside: '6', dv_value_for_slope: '3' } },
    ))
  // Worked by hand for this lesson, beyond the table of the spec.
  it('x³ − 2x + 1 at −2', () =>
    // (−2 + h)³ = −8 + 12h − 6h² + h³, and −2(−2 + h) + 1 = 5 − 2h. Together: h³ − 6h² + 10h − 3.
    expectDraft(
      slopeDraft(polyCurve([1, 0, -2, 1]), -2),
      { a: 'h^3 − 6h^2 + 10h − 3', b: 'h^2 − 6h + 10', c: '10' },
      { a: { dq_fx_plus_fh: 'h^3 − 2h − 2', power_over_sum: 'h^3 − 2h − 3', dv_middle_terms: 'h^3 − 2h^2 + 2h − 3', dq_partial_sub: 'h^3 − 6h^2 + 12h − 3' }, b: { dq_partial_cancel: 'h^3 − 6h^2 + 10', dv_start_not_subtracted: '(h^3 − 6h^2 + 10h − 3)/h' }, c: { dv_value_for_slope: '−3', dv_secant_for_tangent: '5' } },
    ))
  it('3x² − x + 2 at 1', () =>
    // 3(1 + 2h + h²) − 1 − h + 2 = 3h² + 5h + 4.
    expectDraft(
      slopeDraft(polyCurve([3, -1, 2]), 1),
      { a: '3h^2 + 5h + 4', b: '3h + 5', c: '5' },
      { a: { dv_middle_terms: '3h^2 + 2h + 4', partial_distribute: 'h^2 + h + 4', dq_partial_sub: '3h^2 + 6h + 4' }, b: { dq_partial_cancel: '3h + 5h' }, c: { dv_secant_for_tangent: '8' } },
    ))
  it('6/x at −3', () =>
    // 6/(−3 + h) + 2 = (6 − 6 + 2h)/(−3 + h) = 2h/(h − 3).
    expectDraft(slopeDraft(reciprocalCurve(6), -3), { a: '6/(h − 3)', b: '2/(h − 3)', c: '−2/3' }, { b: { dv_reciprocal_sign: '−2/(h − 3)', dv_start_not_subtracted: '6/(h(h − 3))' }, c: { dv_reciprocal_sign: '2/3', dv_value_for_slope: '−2', dv_secant_for_tangent: '−1' } }))
  it('√(x + 5) at −1', () => expectDraft(slopeDraft(rootCurve(5), -1), { a: '√(4 + h)', b: '1/(√(4 + h) + 2)', c: '1/4' }, { a: { power_over_sum: '2 + √h' }, b: { lm_conjugate_upside: '√(4 + h) + 2', dq_forgot_divide: '√(4 + h) − 2' }, c: { dv_radical_two_lost: '1/2', lm_conjugate_upside: '4' } }))
})

describe('dv.function, by hand', () => {
  it('3x² − 4x + 1, then f′(2)', () =>
    expectDraft(
      functionDraft(polyCurve([3, -4, 1]), 2),
      { a: '6x + 3h − 4', b: '6x − 4', c: '8' },
      { a: { dq_forgot_divide: '6x h + 3h^2 − 4h', dq_partial_cancel: '6x + 3h^2 − 4' }, b: { dv_constant_kept: '6x − 3', dv_power_not_lowered: '6x^2 − 4' }, c: { dv_value_for_slope: '5' } },
    ))
  it('x³, then f′(−1)', () =>
    expectDraft(
      functionDraft(polyCurve([1, 0, 0, 0]), -1),
      { a: '3x^2 + 3x h + h^2', b: '3x^2', c: '3' },
      { a: { dq_forgot_divide: '3x^2 h + 3x h^2 + h^3', dq_partial_cancel: '3x^2 + 3x h^2 + h^3' }, b: { dv_power_not_lowered: '3x^3' }, c: { dv_value_for_slope: '−1' } },
    ))
  it('4/x, then f′(2)', () =>
    expectDraft(functionDraft(reciprocalCurve(4), 2), { a: '−4/(x(x + h))', b: '−4/x^2', c: '−1' }, { a: { dq_forgot_divide: '−4h/(x(x + h))', dv_reciprocal_sign: '4/(x(x + h))' }, b: { dv_reciprocal_sign: '4/x^2' }, c: { dv_value_for_slope: '2' } }))
  it('√x, then f′(4)', () =>
    expectDraft(functionDraft(rootCurve(), 4), { a: '1/(√(x + h) + √x)', b: '1/(2√x)', c: '1/4' }, { a: { dq_forgot_divide: 'h/(√(x + h) + √x)' }, b: { dv_radical_two_lost: '1/√x' }, c: { dv_value_for_slope: '2' } }))
  // Beyond the table of the spec.
  it('−2x² + 5x − 3, then f′(3)', () =>
    // −2(x² + 2xh + h²) + 5x + 5h − 3, minus f(x): −4xh − 2h² + 5h.
    expectDraft(
      functionDraft(polyCurve([-2, 5, -3]), 3),
      { a: '−4x − 2h + 5', b: '−4x + 5', c: '−7' },
      { a: { power_over_sum: '−2h + 5', dv_middle_terms: '−2x − 2h + 5', dq_partial_sub: '−4x − 2h', dq_fx_plus_h: '1', dq_fx_plus_fh: '−2h + 5 − 3/h' }, b: { dv_power_not_in_front: '−2x + 5', dv_linear_term: '−4x', dv_constant_kept: '−4x + 2' }, c: { dv_value_for_slope: '−6' } },
    ))
  it('x³ + 4x − 1, then f′(−2)', () => expectDraft(functionDraft(polyCurve([1, 0, 4, -1]), -2), { a: '3x^2 + 3xh + h^2 + 4', b: '3x^2 + 4', c: '16' }, { a: { power_over_sum: 'h^2 + 4', dv_middle_terms: 'x^2 + xh + h^2 + 4' }, b: { dv_linear_term: '3x^2 + 4x', dv_power_not_in_front: 'x^2 + 4' }, c: { neg_power_sign: '−8', dv_value_for_slope: '−17' } }))
  it('−3/x, then f′(−2)', () => expectDraft(functionDraft(reciprocalCurve(-3), -2), { a: '3/(x(x + h))', b: '3/x^2', c: '3/4' }, { a: { dq_fx_plus_fh: '−3/h^2' }, b: { dv_bottom_not_squared: '3/(2x)' }, c: { neg_power_sign: '−3/4', dv_bottom_not_squared: '−3/2' } }))
  it('√(x − 3), then f′(7)', () => expectDraft(functionDraft(rootCurve(-3), 7), { a: '1/(√(x + h − 3) + √(x − 3))', b: '1/(2√(x − 3))', c: '1/4' }, { a: { power_over_sum: '1/√h' }, b: { lm_conjugate_upside: '2√(x − 3)' }, c: { dv_root_not_taken: '1/8', dv_radical_two_lost: '1/2' } }))
})

describe('dv.tangent, by hand', () => {
  it('x² − 4x + 1 at 3', () => expectDraft(tangentDraft(polyCurve([1, -4, 1]), 3), { a: '−2', b: '2', c: 'y = 2x − 8' }, { b: { dv_value_for_slope: '−2' }, c: { dv_point_sign: 'y = 2x + 4', dv_height_sign: 'y = 2x − 4', dv_point_as_intercept: 'y = 2x − 2' } }))
  it('x³ at −1', () => expectDraft(tangentDraft(polyCurve([1, 0, 0, 0]), -1), { a: '−1', b: '3', c: 'y = 3x + 2' }, { b: { dv_value_for_slope: '−1' }, c: { dv_point_sign: 'y = 3x − 4', dv_height_sign: 'y = 3x + 4', dv_point_as_intercept: 'y = 3x − 1' } }))
  it('x² + x at 2', () => expectDraft(tangentDraft(polyCurve([1, 1, 0]), 2), { a: '6', b: '5', c: 'y = 5x − 4' }, { b: { dv_value_for_slope: '6' }, c: { dv_point_sign: 'y = 5x + 16', dv_height_sign: 'y = 5x − 16', dv_point_as_intercept: 'y = 5x + 6' } }))
  it('√x at 4', () =>
    expectDraft(tangentDraft(rootCurve(), 4), { a: '2', b: '1/4', c: 'y = (1/4)x + 1' }, { b: { dv_value_for_slope: '2', lm_conjugate_upside: '4' }, c: { dv_point_sign: 'y = (1/4)x + 3', dv_height_sign: 'y = (1/4)x − 3', dv_point_as_intercept: 'y = (1/4)x + 2' } }))
  it('6/x at 2', () => expectDraft(tangentDraft(reciprocalCurve(6), 2), { a: '3', b: '−3/2', c: 'y = −(3/2)x + 6' }, { b: { dv_value_for_slope: '3', dv_reciprocal_sign: '3/2' }, c: { dv_point_sign: 'y = −(3/2)x', dv_point_as_intercept: 'y = −(3/2)x + 3' } }))
  // f(−3) = −9 + 9 + 2 = 2, the slope is −2(−3) − 3 = 3, and y − 2 = 3(x + 3).
  it('−x² − 3x + 2 at −3', () =>
    expectDraft(
      tangentDraft(polyCurve([-1, -3, 2]), -3),
      { a: '2', b: '3', c: 'y = 3x + 11' },
      { a: { dv_power_first: '20', dv_minus_dropped: '−16' }, b: { dv_power_not_in_front: '0', dv_constant_kept: '5', dv_linear_term: '15' }, c: { dv_point_sign: 'y = 3x − 7', dv_height_sign: 'y = 3x + 7' } },
    ))
  // Beyond the table of the spec: f(−1) = −3 − 2 + 1 = −4, the slope is −6(−1) + 2 = 8, and y + 4 = 8(x + 1).
  it('−3x² + 2x + 1 at −1', () =>
    expectDraft(
      tangentDraft(polyCurve([-3, 2, 1]), -1),
      { a: '−4', b: '8', c: 'y = 8x + 4' },
      { a: { neg_power_sign: '2', dv_power_first: '−10' }, b: { dv_power_not_in_front: '5', dv_constant_kept: '9' }, c: { dv_point_swapped: 'y = 8x + 31', dv_formula_as_slope: 'y + 4 = (−6x + 2)(x + 1)' } },
    ))
})

describe('dv.rate, by hand', () => {
  it('−16t² + 64t + 80, from 1 to 4', () =>
    expectDraft(rateDraft(HIGH_FT[0]!, [-16, 64, 80], 1, 4), { a: '−16', b: '−32t + 64', c: '32', d: '2' }, { a: { rate_no_division: '−48', rate_sign_flipped: '16' }, c: { dv_average_for_instant: '−16', dv_value_for_slope: '128' }, d: { dv_zero_position: '5' } }))
  it('−16t² + 96t, from 1 to 3', () =>
    expectDraft(rateDraft(LOW_FT[0]!, [-16, 96, 0], 1, 3), { a: '32', b: '−32t + 96', c: '64', d: '3' }, { a: { rate_no_division: '64', rate_sign_flipped: '−32' }, c: { dv_average_for_instant: '32', dv_value_for_slope: '80' }, d: { dv_zero_position: '6' } }))
  it('t² − 6t + 5, from 2 to 5', () =>
    expectDraft(rateDraft(CARTS[0]!, [1, -6, 5], 2, 5), { a: '1', b: '2t − 6', c: '−2', d: '3' }, { a: { rate_no_division: '3', rate_sign_flipped: '−1' }, c: { dv_average_for_instant: '1', dv_value_for_slope: '−3' }, d: { dv_zero_position: '5' } }))
  it('−4.9t² + 19.6t + 2, from 0 to 2', () =>
    expectDraft(rateDraft(HIGH_M[0]!, [-4.9, 19.6, 2], 0, 2), { a: '9.8', b: '−9.8t + 19.6', c: '19.6', d: '2' }, { a: { rate_no_division: '19.6', rate_sign_flipped: '−9.8' }, c: { dv_average_for_instant: '9.8', dv_value_for_slope: '2' } }))
  // Beyond the table of the spec: s(1) = 64, s(3) = −144 + 240 = 96, and v = −32t + 80 is zero at 2.5.
  it('−16t² + 80t, from 1 to 3', () =>
    expectDraft(
      rateDraft(LOW_FT[1]!, [-16, 80, 0], 1, 3),
      { a: '16', b: '80 − 32t', c: '48', d: '5/2' },
      { a: { rate_divided_by_b: '32/3', dv_positions_averaged: '80' }, b: { dv_power_not_lowered: '−32t^2 + 80', dv_power_not_in_front: '−16t + 80', dv_linear_term: '−32t' }, d: { dv_height_for_time: '100' } },
    ))
})

describe('other ways to write it', () => {
  const says = (d: PartsDraft, id: string, typed: string) => gradePart(d.parts.find((p) => p.id === id)!, { [id]: typed })
  const square = slopeDraft(polyCurve([1, 3, 0]), 2)
  it('f(a + h) not multiplied out is a note', () => {
    for (const t of ['(2+h)^2+3(2+h)', '(h+2)(h+5)']) expect(says(square, 'a', t).verdict, t).toBe('invalid')
    for (const t of ['10+7h+h^2', 'f(2+h)=h^2+7h+10', 'h²+7h+10']) expect(says(square, 'a', t).verdict, t).toBe('correct')
  })
  it('a quotient that is still zero over zero is a note', () => {
    expect(says(square, 'b', '(h^2+7h)/h').verdict).toBe('invalid')
    expect(says(square, 'b', '((2+h)^2+3(2+h)-10)/h').verdict).toBe('invalid')
    expect(says(slopeDraft(reciprocalCurve(1), 2), 'b', '(1/(2+h)-1/2)/h').verdict).toBe('invalid')
    expect(says(slopeDraft(reciprocalCurve(1), 2), 'b', '-h/(2h(2+h))').verdict).toBe('invalid')
    expect(says(slopeDraft(rootCurve(), 9), 'b', '(sqrt(9+h)-3)/h').verdict).toBe('invalid')
    expect(says(functionDraft(polyCurve([3, -4, 1]), 2), 'a', '(3(x+h)^2-4(x+h)+1-(3x^2-4x+1))/h').verdict).toBe('invalid')
    expect(says(functionDraft(reciprocalCurve(4), 2), 'a', '(4/(x+h)-4/x)/h').verdict).toBe('invalid')
  })
  it('any form that has a value at h = 0 is right', () => {
    for (const t of ['7+h', '4+h+3', '(h+7)']) expect(says(square, 'b', t).verdict, t).toBe('correct')
    for (const t of ['-1/(4+2h)', '-1/(2(h+2))', '-(1/2)/(2+h)', '(-1)/(2(2+h))']) expect(says(slopeDraft(reciprocalCurve(1), 2), 'b', t).verdict, t).toBe('correct')
    for (const t of ['1/(3+sqrt(9+h))', '1/(√(h+9)+3)']) expect(says(slopeDraft(rootCurve(), 9), 'b', t).verdict, t).toBe('correct')
    for (const t of ['-4/(x^2+xh)', '-4/(x(h+x))', '-4/(x^2+hx)']) expect(says(functionDraft(reciprocalCurve(4), 2), 'a', t).verdict, t).toBe('correct')
    for (const t of ['6x+3h-4', '3(2x+h)-4', '3h-4+6x']) expect(says(functionDraft(polyCurve([3, -4, 1]), 2), 'a', t).verdict, t).toBe('correct')
  })
  it('derivatives and numbers in her own writing', () => {
    const f = functionDraft(polyCurve([3, -4, 1]), 2)
    for (const t of ["f'(x) = 6x-4", 'f′(x)=6x−4', 'y=6x-4', '2(3x-2)', '-4+6x']) expect(says(f, 'b', t).verdict, t).toBe('correct')
    const g = functionDraft(rootCurve(), 4)
    for (const t of ['1/(2sqrt(x))', '1/(2√x)', '(1/2)x^(-1/2)', '√x/(2x)']) expect(says(g, 'b', t).verdict, t).toBe('correct')
    for (const t of ['1/4', '0.25', '.25']) expect(says(g, 'c', t).verdict, t).toBe('correct')
    for (const t of ['-4/x²', '-4x^(-2)', '-4/(x*x)']) expect(says(functionDraft(reciprocalCurve(4), 2), 'b', t).verdict, t).toBe('correct')
  })
  it('an h left in the derivative is a note that names the letter', () => {
    const g = says(functionDraft(polyCurve([3, -4, 1]), 2), 'b', '6x+3h-4')
    expect(g.verdict).toBe('invalid')
    expect(g.message).toMatch(/h/)
  })
  it('the tangent in any form of a line', () => {
    const t = tangentDraft(polyCurve([1, -4, 1]), 3)
    for (const x of ['y=2x-8', 'y+2=2(x-3)', '2x-y=8', 'y=2(x-3)-2', 'y - (-2) = 2(x - 3)', 'y=2x+-8']) expect(says(t, 'c', x).verdict, x).toBe('correct')
    const r = tangentDraft(rootCurve(), 4)
    for (const x of ['y=x/4+1', 'y=0.25x+1', 'x-4y=-4', 'y-2=1/4(x-4)']) expect(says(r, 'c', x).verdict, x).toBe('correct')
  })
  it('a slope with its letter in front, and a line with a negative fraction', () => {
    for (const x of ['7', 'm=7', "f'(2)=7", '7.0']) expect(says(square, 'c', x).verdict, x).toBe('correct')
    expect(says(square, 'c', '14/2').verdict).toBe('invalid')
    const t = tangentDraft(reciprocalCurve(3), 3)
    for (const x of ['y=-1/3x+2', 'y=(-1/3)x+2', 'y=-x/3+2', 'x+3y=6', 'y-1=-1/3(x-3)']) expect(says(t, 'c', x).verdict, x).toBe('correct')
    expect(says(functionDraft(polyCurve([2, 5, 1]), -3), 'c', '17')).toMatchObject({ verdict: 'mistake', mistake: 'dv_minus_dropped' })
  })
  it('velocities with their unit, and decimals', () => {
    const d = rateDraft(HIGH_FT[0]!, [-16, 64, 80], 1, 4)
    for (const x of ['-16', '-16 ft/s', '−16.0']) expect(says(d, 'a', x).verdict, x).toBe('correct')
    for (const x of ['v(t)=-32t+64', '64-32t', "s'(t)=64-32t", 'v=64-32t']) expect(says(d, 'b', x).verdict, x).toBe('correct')
    for (const x of ['2', '2 s', '2 seconds', 't=2']) expect(says(d, 'd', x).verdict, x).toBe('correct')
    const m = rateDraft(HIGH_M[0]!, [-4.9, 24.5, 2], 1, 3)
    for (const x of ['5/2', '2.5', '2.5 s']) expect(says(m, 'd', x).verdict, x).toBe('correct')
    for (const x of ['4.9', '4.9 m/s', '49/10']) expect(says(m, 'a', x).verdict, x).toBe('correct')
  })
})

// --- what a checker found: notes that were untrue of the student who typed the value ----------------------------------

describe('a note is true of everyone who can have typed the value', () => {
  const says = (d: PartsDraft, id: string, typed: string) => gradePart(d.parts.find((p) => p.id === id)!, { [id]: typed })
  const isSlip = (d: PartsDraft, id: string, typed: string, mistake: string, note: RegExp) => {
    const g = says(d, id, typed)
    expect(g, `${typed} in ${d.prompt}`).toMatchObject({ verdict: 'mistake', mistake })
    expect(g.message, typed).toMatch(note)
  }
  const isUnnamed = (d: PartsDraft, id: string, typed: string) => expect(says(d, id, typed).verdict, `${typed} in ${d.prompt}`).toBe('wrong')

  it('nothing is left of a constant that is the opposite of the x coefficient', () => {
    isSlip(functionDraft(polyCurve([-6, 5, -5]), 2), 'b', '-12x', 'dv_linear_term', /5x\$ left nothing behind/)
    isSlip(rateDraft(CARTS[3]!, [1, -13, 13], 1, 3), 'b', '2t', 'dv_linear_term', /-13t\$ left nothing behind/)
    isUnnamed(functionDraft(polyCurve([1, 2, -4]), 3), 'b', '2x-2')
    isUnnamed(rateDraft(CARTS[3]!, [1, -12, 24], 1, 3), 'b', '2t+12')
    isSlip(functionDraft(polyCurve([-6, 5, -4]), 2), 'b', '-12x+1', 'dv_constant_kept', /kept the constant/)
  })
  it('the last step of dv.slope is not blamed on a step that was right', () => {
    const d = slopeDraft(reciprocalCurve(3), -2)
    isSlip(d, 'b', '-3/(2(h-2))', 'dv_reciprocal_sign', /two fractions become one/)
    isSlip(d, 'c', '3/4', 'dv_reciprocal_sign', /put \$0\$ in for \$h\$. Then look at the sign of the top and at the sign of the bottom/)
    // −8/x at 4: the simplified formula, 2/(4 + h), has no minus that could be lost.
    isSlip(slopeDraft(reciprocalCurve(-8), 4), 'c', '-1/2', 'dv_reciprocal_sign', /^(?!.*minus).*wrong sign/)
    expect(says(slopeDraft(rootCurve(), 9), 'c', '6').message).not.toMatch(/conjugate/)
  })
  it('an x that was left alone is named by its term, not by its place', () => {
    const d = slopeDraft(polyCurve([-1, 6, 0]), -4)
    isSlip(d, 'a', '-h^2+8h-40', 'dq_partial_sub', /squared term, but the \$x\$ in the term \$6x\$ was left as \$-4\$/)
    isSlip(d, 'a', '6h-40', 'dq_partial_sub', /the \$x\$ in the squared term was left as \$-4\$/)
    isSlip(slopeDraft(polyCurve([1, 0, -1, 4]), 2), 'a', 'h^3+6h^2+12h+10', 'dq_partial_sub', /cubed term, but the single \$x\$ was left/)
  })
  it('a wrong tangent line is told where it goes, not what she wrote', () => {
    // f(1) = 4 and the slope is 2 − 7 = −5.
    const d = tangentDraft(polyCurve([1, -7, 10]), 1)
    for (const t of ['y-4=-5x-5', 'y=-5x-1', 'y-4=-5(x+1)']) isSlip(d, 'c', t, 'dv_point_sign', /goes through \$\(-1, 4\)\$ instead of \$\(1, 4\)\$/)
    for (const t of ['y+4=-5(x-1)', 'y=-5(x-1)-4']) isSlip(d, 'c', t, 'dv_height_sign', /goes through \$\(1, -4\)\$ instead of \$\(1, 4\)\$/)
    // A line through the right point with a wrong slope passes the test at x = 1, so the note goes on to the slope.
    expect(says(d, 'c', 'y-4=3(x-1)')).toMatchObject({ verdict: 'wrong', message: expect.stringMatching(/number in front of \$x\$: is it the slope/) as string })
  })
  it('the right slope with its sign turned gets no other story', () => {
    isUnnamed(tangentDraft(polyCurve([1, 0, 3, -12]), 1), 'b', '-6')
    // Slope 2 · 1 − 6 = −4: 4 is not said to be "a constant that was kept" (−4 + 8).
    isUnnamed(tangentDraft(polyCurve([1, -6, 8]), 1), 'b', '4')
    isSlip(tangentDraft(reciprocalCurve(6), 2), 'b', '3/2', 'dv_reciprocal_sign', /wrong sign/)
  })
  it('a slope that two slips give is not pinned on one of them', () => {
    // 2x² + 2x − 7 at 1: 2 + 2 = 4 without the factor, and 4 without the term 2x.
    isUnnamed(tangentDraft(polyCurve([2, 2, -7]), 1), 'b', '4')
    // x³ + 2x at −1: 3x³ and 3 times a negative square are both −3.
    isUnnamed(tangentDraft(polyCurve([1, 0, 2, -5]), -1), 'b', '-1')
    // k/x at −2: −4 on the bottom is a square that came out negative, or −2 doubled.
    isSlip(functionDraft(reciprocalCurve(6), -2), 'c', '3/2', 'neg_power_sign', /bottom came out negative/)
  })
  it('both times at which the position is zero are named', () => {
    const d = rateDraft(CARTS[3]!, [1, -7, 10], 1, 3)
    for (const t of ['2', '5']) isSlip(d, 'd', t, 'dv_zero_position', /you solved \$s\(t\) = 0\$/)
  })
  it('a formula without an h is told that the h still belongs there', () => {
    expect(says(functionDraft(polyCurve([1, -1, 0]), 2), 'a', '2x-1').message).toMatch(/still has an \$h\$ in it/)
  })
  it('the slope of k over x is described for either sign of k', () => {
    expect(MISTAKES.dv_reciprocal_sign!.title).not.toMatch(/goes down/)
    expect(MISTAKES.dv_reciprocal_sign!.lesson).toMatch(/negative k gives a positive/)
  })
  it('a hand is as high as its words say', () => {
    for (const s of [...HAND_FT, ...HAND_M]) {
      expect(s.starts.length).toBeGreaterThan(0)
      const [lo, hi] = /shoulder/.test(s.story) ? [4, 5] : /waist/.test(s.story) ? [1, 1] : /head/.test(s.story) ? [2, 2] : s.unit === 'ft' ? [3, 6] : [1, 2]
      expect(s.starts.every((h) => h >= lo && h <= hi), s.story).toBe(true)
    }
  })
  it('the dashed line can be told from the curve, on every root', () => {
    for (const b of [0, 5, -6])
      for (const r of [1, 2, 3, 4, 5]) {
        if (r * r - b === 0) continue
        const figure = slopeDraft(rootCurve(b), r * r - b).figures![0]!
        if (figure.kind !== 'plot') throw new Error('no graph')
        const { x, y, items } = figure.spec
        const line = items.find((i) => i.kind === 'line')
        if (line?.kind !== 'line' || !('slope' in line)) throw new Error('no dashed line')
        const gaps = Array.from({ length: 200 }, (_, i) => -b + ((x[1] + b) * i) / 199).map((t) => Math.abs(Math.sqrt(t + b) - (r + Number(line.slope) * (t - r * r + b))))
        // The plot is 260 px high.
        expect((Math.max(...gaps) / (y[1] - y[0])) * 260, `√(x + ${b}) at ${r * r - b}`).toBeGreaterThan(8)
        // Between the two points too, and the slope of the dashed line is clearly not that of the curve.
        const middle = ((1 + Math.round(2.5 * r) / r) * r) / 2
        const chord = r + Number(line.slope) * (middle * middle - r * r)
        expect(((middle - chord) / (y[1] - y[0])) * 260).toBeGreaterThan(8)
        expect(1 / (2 * r) / Number(line.slope)).toBeGreaterThan(1.5)
      }
  })
})

// --- solved again from the printed words, with none of the lesson's own code ------------------------------------------

type F = (v: number) => number

/** A formula of the page as a function: terms like 3x^2, −4.9t^2 and 7, a number over x, or a root of x and a number. */
function read(printed: string): F {
  const text = printed.replace(/−/g, '-').replace(/\s/g, '')
  const root = /^√\((.*)\)$/.exec(text)
  if (root) {
    const inside = read(root[1]!)
    return (v) => Math.sqrt(inside(v))
  }
  const over = /^(-?\d+)\/x$/.exec(text)
  if (over) return (v) => Number(over[1]) / v
  const terms = [...text.matchAll(/([+-]?)(\d+(?:\.\d+)?(?:\/\d+)?|\(\d+\/\d+\))?([xt]?)(?:\^(\d))?/g)].filter((m) => m[0] !== '')
  if (terms.map((m) => m[0]).join('') !== text) throw new Error(`cannot read ${printed}`)
  const size = (s: string): number => {
    const [n, d = '1'] = s.replace(/[()]/g, '').split('/')
    return Number(n) / Number(d)
  }
  return (v) => terms.reduce((total, [, sign, number, letter, e]) => total + (sign === '-' ? -1 : 1) * (number ? size(number) : 1) * (letter ? v ** Number(e ?? 1) : 1), 0)
}
const plain = (text: string): string => readPlain(text).replace(/−/g, '-')
/** The formula behind "f(x) =", "y =" or "s(t) =" in a prompt. */
const formulaOf = (p: PartsAnswer): string => /(?:f\(x\)|y|s\(t\)) = ([-+√()x\dt^/.]*[)x\dt])/.exec(plain(p.prompt))![1]!
const askedAt = (text: string, pattern: RegExp): number => Number(pattern.exec(plain(text))![1])

/** A fraction with a small bottom, from a value that is only known to nine places. */
function fraction(v: number): [number, number] {
  for (let d = 1; d <= 40; d++) if (Math.abs(v * d - Math.round(v * d)) < 1e-6) return [Math.round(v * d), d]
  throw new Error(`${v} is no simple fraction`)
}
/** The slope from points closer and closer on both sides, extrapolated. */
function slopeAt(f: F, a: number): [number, number] {
  const both = (h: number): number => (f(a + h) - f(a - h)) / (2 * h)
  const [far, near] = [(4 * both(0.01) - both(0.02)) / 3, (4 * both(0.005) - both(0.01)) / 3]
  return fraction((16 * near - far) / 15)
}
const isRoot = (f: F): boolean => Number.isNaN(f(-1000))
const isOver = (f: F): boolean => !Number.isFinite(f(0)) && !isRoot(f)
const same = (x: number, y: number): void => expect(Math.abs(x - y), `${x} and ${y}`).toBeLessThan(1e-9)
/** c0 + c1 h + c2 h² + c3 h³ from four values. */
function cubicThrough(g: F): [number, number, number, number] {
  const [a, b, c, d] = [0, 1, -1, 2].map(g) as [number, number, number, number]
  const second = (b + c) / 2 - a
  const third = (d - a - 4 * second - (b - c)) / 6
  return [a, (b - c) / 2 - third, second, third]
}

describe('solved again from the words', () => {
  it('the reader', () => {
    expect(read('-6x^2-3x+5')(2)).toBe(-25)
    expect(read('6-x^2')(3)).toBe(-3)
    expect(read('-7/x')(2)).toBe(-3.5)
    expect(read('√(x+9)')(7)).toBe(4)
    expect(read('-4.9t^2+24.5t+5')(2)).toBeCloseTo(34.4)
    expect(read('-(1/2)x+3')(4)).toBe(1)
    expect(read('(1/8)x + 39/8')(1)).toBe(5)
    expect(slopeAt((x) => 1 / x, 3)).toEqual([-1, 9])
    expect(slopeAt(Math.sqrt, 64)).toEqual([1, 16])
  })

  solveAgain(DERIVATIVE_INTRO, 'dv.slope', (p) => {
    const f = read(formulaOf(p))
    const a = askedAt(p.prompt, /x = (-?\d+)/)
    const [n, d] = slopeAt(f, a)
    if (isRoot(f)) {
      const under = Math.round(f(a) ** 2)
      const typed = `1/(${f(a)}+sqrt(h+${under}))`
      same((f(a + 0.7) - f(a)) / 0.7, 1 / (f(a) + Math.sqrt(0.7 + under)))
      return { a: `sqrt(h+${under})`, b: typed, c: n / d }
    }
    if (isOver(f)) {
      const k = Math.round(f(1))
      const top = Math.round((f(a + 0.5) - f(a)) * 2 * a * (a + 0.5))
      same((f(a + 0.25) - f(a)) * 4, top / (a * (a + 0.25)))
      return { a: `(${k})/(h+(${a}))`, b: `(${top})/((${a})(h+(${a})))`, c: n / d }
    }
    const [c0, c1, c2, c3] = cubicThrough((h) => f(a + h))
    return { a: `(${c0})+(${c1})h+(${c2})h^2+(${c3})h^3`, b: `(${c1})+(${c2})h+(${c3})h^2`, c: n / d }
  })

  solveAgain(DERIVATIVE_INTRO, 'dv.function', (p) => {
    const f = read(formulaOf(p))
    const q = (x: number, h: number): number => (f(x + h) - f(x)) / h
    const [n, d] = slopeAt(f, askedAt(p.parts[2]!.ask!, /f'\((-?\d+)\)/))
    if (isRoot(f)) {
      const b = Math.round(f(100) ** 2 - 100)
      same(q(50, 3), 1 / (Math.sqrt(53 + b) + Math.sqrt(50 + b)))
      return { a: `1/(sqrt(x+(${b}))+sqrt(x+h+(${b})))`, b: `1/(2sqrt(x+(${b})))`, c: n / d }
    }
    if (isOver(f)) {
      const top = Math.round(q(1, 1) * 2)
      same(q(2, 3), top / 10)
      return { a: `(${top})/(x^2+x h)`, b: `(${top})/(x*x)`, c: n / d }
    }
    // A quotient of the second degree in x and h, from its values at whole numbers. It has none at h = 0.
    const hh = (q(0, 3) - 2 * q(0, 2) + q(0, 1)) / 2
    const h1 = q(0, 2) - q(0, 1) - 3 * hh
    const rest = q(0, 1) - hh - h1
    const xx = (q(1, 1) + q(-1, 1) - 2 * q(0, 1)) / 2
    const [with1, with2] = [(q(1, 1) - q(-1, 1)) / 2, (q(1, 2) - q(-1, 2)) / 2]
    const [xh, x1] = [with2 - with1, 2 * with1 - with2]
    return { a: `(${hh})h^2+(${xh})x h+(${xx})x^2+(${h1})h+(${x1})x+(${rest})`, b: `(${rest})+(${x1})x+(${xx})x^2`, c: n / d }
  })

  solveAgain(DERIVATIVE_INTRO, 'dv.tangent', (p) => {
    const f = read(formulaOf(p))
    const a = askedAt(p.prompt, /x = (-?\d+)/)
    const [n, d] = slopeAt(f, a)
    const height = Math.round(f(a) * 1e6) / 1e6
    return { a: height, b: n / d, c: `${d}(y-(${height}))=(${n})(x-(${a}))` }
  })

  solveAgain(DERIVATIVE_INTRO, 'dv.rate', (p) => {
    const s = read(formulaOf(p))
    const [, from, to] = /from t = (\d+) to t = (\d+)/.exec(plain(p.parts[0]!.ask!))!.map(Number) as [number, number, number]
    const twice = s(2) - 2 * s(1) + s(0)
    const start = s(1) - s(0) - twice / 2
    const now = askedAt(p.parts[2]!.ask!, /t = (\d+)/)
    const rest = -start / twice
    // Before and after the instant of rest the positions are the same.
    same(s(rest - 1), s(rest + 1))
    return { a: (s(to) - s(from)) / (to - from), b: `(${twice.toFixed(3)})t+(${start.toFixed(3)})`, c: (s(now + 1) - s(now - 1)) / 2, d: rest }
  })
})

// --- what the slips and the pictures say --------------------------------------------------------------------------------

describe('a sample of problems, looked at from outside', () => {
  const sample = (id: string): PartsAnswer[] => {
    const t = DERIVATIVE_INTRO.templates.find((x) => x.id === id)!
    return Array.from({ length: 24 }, (_, i) => drawLesson(t, lessonOf(id)!, 5000 + i).drawn!.answer)
  }
  const trapsOf = (p: PartsAnswer, part: string, id: string) => p.parts.find((x) => x.id === part)!.traps.filter((x) => x.id === id)
  const value = (text: string): number => {
    const [n, d = '1'] = text.split('/')
    return Number(n) / Number(d)
  }

  it('dv.slope: the height, the dashed line and the coral line are those of the printed curve', () => {
    for (const p of sample('dv.slope')) {
      const f = read(formulaOf(p))
      const a = askedAt(p.prompt, /x = (-?\d+)/)
      for (const x of trapsOf(p, 'c', 'dv_value_for_slope')) same(value(x.answer as string), f(a))
      for (const x of trapsOf(p, 'c', 'dv_secant_for_tangent')) same(value(x.answer as string), f(a + 1) - f(a))
      const before = p.figures![0]!
      const after = p.parts[2]!.figureAfter!
      if (before.kind !== 'plot' || after.kind !== 'plot') throw new Error('no graph')
      const dots = before.spec.items.flatMap((i) => (i.kind === 'point' ? [i.at.map(Number) as [number, number]] : []))
      const other = dots.find(([x]) => x !== a)?.[0]
      if (!isRoot(f)) expect(other ?? a + 1).toBe(a + 1)
      const lines = (items: typeof before.spec.items) => items.flatMap((i) => (i.kind === 'line' && 'slope' in i ? [i] : []))
      const [n, d] = slopeAt(f, a)
      expect(lines(before.spec.items).length).toBe(Number.isFinite(f(a + 1)) ? 1 : 0)
      for (const l of lines(before.spec.items)) same(Number(l.slope), (f(other!) - f(a)) / (other! - a))
      expect(Math.abs(Number(lines(after.spec.items).at(-1)!.slope) - n / d)).toBeLessThan(1e-9)
    }
  })

  it('dv.function: the height and the formulas that went wrong', () => {
    for (const p of sample('dv.function')) {
      const f = read(formulaOf(p))
      const c = askedAt(p.parts[2]!.ask!, /f'\((-?\d+)\)/)
      for (const x of trapsOf(p, 'c', 'dv_value_for_slope')) same(value(x.answer as string), f(c))
      const right = p.parts[1] as { answer: string }
      // The constant that was kept is f(0).
      for (const x of trapsOf(p, 'b', 'dv_constant_kept')) same(read(x.answer as string)(3) - read(right.answer)(3), f(0))
    }
  })

  it('dv.slope: no formula for f(a + h) comes from two different slips', () => {
    for (const p of sample('dv.slope')) {
      const f = read(formulaOf(p))
      if (isRoot(f) || isOver(f)) continue
      const a = askedAt(p.prompt, /x = (-?\d+)/)
      const [, b, lead, cube] = cubicThrough(f)
      if (cube === 0 && b !== 0) for (const times of a < 0 ? [1, 2, 4] : [1, 2]) expect(b, p.prompt).not.toBe(times * lead * a)
    }
  })

  it('dv.tangent: the slope with its sign turned is only called what it is', () => {
    for (const p of sample('dv.tangent')) {
      const right = value((p.parts[1] as { answer: string }).answer)
      const typed = p.parts[1]!.traps.filter((x) => value(x.answer as string) === -right).map((x) => x.id)
      expect(['dv_reciprocal_sign', 'neg_power_sign', 'dv_value_for_slope']).toEqual(expect.arrayContaining(typed))
    }
  })

  it('dv.tangent: every wrong line goes through the point its note names', () => {
    let seen = 0
    for (const p of sample('dv.tangent')) {
      const f = read(formulaOf(p))
      const a = askedAt(p.prompt, /x = (-?\d+)/)
      const line = (text: string): F => read(text.replace(/^y = /, ''))
      for (const id of ['dv_point_sign', 'dv_height_sign', 'dv_point_swapped'])
        for (const x of trapsOf(p, 'c', id)) {
          const named = /Your line goes through \((-?\d+), (-?\d+)\)/.exec(plain(x.witness))
          const [u, v] = named ? [Number(named[1]), Number(named[2])] : [0, 0]
          same(line(x.answer as string)(u), v)
          expect(Math.abs(line(x.answer as string)(a) - f(a))).toBeGreaterThan(0.01)
          seen++
        }
      for (const x of trapsOf(p, 'c', 'dv_point_as_intercept')) same(line(x.answer as string)(0), f(a))
    }
    expect(seen).toBeGreaterThan(50)
  })

  it('dv.rate: nothing is thrown below the ground, and the slips are the numbers the notes name', () => {
    for (const p of sample('dv.rate')) {
      const s = read(formulaOf(p))
      const [, from, to] = /from t = (\d+) to t = (\d+)/.exec(plain(p.parts[0]!.ask!))!.map(Number) as [number, number, number]
      expect(to - from).toBeGreaterThanOrEqual(2)
      if (/height/.test(p.prompt)) for (const t of [0, from, to]) expect(s(t)).toBeGreaterThanOrEqual(-1e-9)
      for (const x of trapsOf(p, 'a', 'rate_no_division')) same(value(x.answer as string), s(to) - s(from))
      for (const x of trapsOf(p, 'a', 'rate_divided_by_b')) same(value(x.answer as string), (s(to) - s(from)) / to)
      for (const x of trapsOf(p, 'a', 'dv_positions_averaged')) same(value(x.answer as string), (s(to) + s(from)) / 2)
      for (const x of trapsOf(p, 'c', 'dv_value_for_slope')) same(value(x.answer as string), s(from))
      for (const x of trapsOf(p, 'd', 'dv_zero_position')) same(s(value(x.answer as string)), 0)
      const rest = p.parts[3] as { answer: string }
      for (const x of trapsOf(p, 'd', 'dv_height_for_time')) same(value(x.answer as string), s(value(rest.answer)))
    }
  })
})
