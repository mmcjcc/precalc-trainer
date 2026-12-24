/** The conics lesson: the kit's standard tests, every case worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, readPlain, readTuples, solveAgain, type Solved } from '@/content/parts/testing'
import type { Part, PartsAnswer, PartsDraft } from '@/content/parts/types'
import { CONICS } from '.'
import { ellipseDraft } from './ellipse'
import { fromAxesDraft, fromDirectrixDraft, fromPointsDraft } from './equation'
import { hyperbolaDraft } from './hyperbola'
import { parabolaDraft } from './parabola'
import { oneSquareDraft, twoSquaresDraft } from './standard'

lessonContract(CONICS, {
  repeats: {
    'cn.parabola/c': { max: 0.18, reason: 'p is one of sixteen values, and the whole ones carry four problems in five' },
    'cn.ellipse/a': { max: 0.35, reason: 'the plan puts 30 % of the centers at the origin, all of the equations to be divided first among them' },
    'cn.ellipse/d': { max: 0.3, reason: 'few ellipses have whole a, b and c, and two of the ten pairs used have the value 4/5' },
    'cn.hyperbola/a': { max: 0.25, reason: 'one center in five is the origin' },
    'cn.hyperbola/d': { max: 0.35, reason: 'the whole-number hyperbolas come from three right triangles, so the slope is mostly 3/4, 4/3, 5/12 or 12/5' },
    'cn.write/b': { max: 0.2, reason: 'a² is the square of a whole number, and b² of the short distances is often 9' },
  },
})

it('types a circle on the calculator without fractions', () => {
  const steps = twoSquaresDraft([3, -5], 'x', 1, 1, 16).calc!
  expect(steps.ti84![0]!.keys).toBe('Y= → Y1 = (−) 5 + 2nd x² (√) 16 − ( X − 3 ) x² )')
  expect(steps.nspire![0]!.keys).toContain('f1(x) = −5+√(16−(x−3)²)')
})

describe('cn.parabola, by hand', () => {
  it('(x − 2)² = 8(y + 1)', () =>
    expectDraft(
      parabolaDraft([2, -1], 'y', 8),
      { a: '(2, -1)', b: 'up', c: '2', d: '(2, 1)', e: 'y = -3' },
      { a: { geo_center_signs_flipped: '(-2, 1)' }, b: { cn_square_wrong_letter: 'right' }, c: { cn_p_not_quartered: '8' }, d: { cn_p_not_quartered: '(2, 7)', cn_focus_wrong_axis: '(4, -1)' }, e: { cn_directrix_side: 'y = 1', cn_focus_wrong_axis: 'x = -3' } },
    ))
  it('(y + 3)² = −12(x − 1)', () =>
    expectDraft(
      parabolaDraft([1, -3], 'x', -12),
      { a: '(1, -3)', b: 'left', c: '-3', d: '(-2, -3)', e: 'x = 4' },
      {
        a: { geo_center_signs_flipped: '(-1, 3)', cn_vertex_order: '(-3, 1)' },
        b: { cn_opens_sign_missed: 'right', cn_square_wrong_letter: 'down' },
        c: { cn_p_not_quartered: '-12', cn_opens_sign_missed: '3' },
        d: { cn_p_not_quartered: '(-11, -3)', cn_focus_wrong_axis: '(1, -6)', cn_opens_sign_missed: '(4, -3)' },
        e: { cn_directrix_side: 'x = -2' },
      },
    ))
  it('y² = 6x', () =>
    expectDraft(parabolaDraft([0, 0], 'x', 6), { a: '(0, 0)', b: 'right', c: '3/2', d: '(3/2, 0)', e: 'x = -3/2' }, { c: { cn_p_not_quartered: '6' }, d: { cn_p_not_quartered: '(6, 0)', cn_focus_wrong_axis: '(0, 3/2)' }, e: { cn_directrix_side: 'x = 3/2' } }))
  it('x² = −20(y − 4)', () =>
    expectDraft(
      parabolaDraft([0, 4], 'y', -20),
      { a: '(0, 4)', b: 'down', c: '-5', d: '(0, -1)', e: 'y = 9' },
      { a: { geo_center_signs_flipped: '(0, -4)' }, c: { cn_p_not_quartered: '-20' }, d: { cn_p_not_quartered: '(0, -16)', cn_focus_wrong_axis: '(-5, 4)' }, e: { cn_directrix_side: 'y = -1' } },
    ))
})

describe('cn.ellipse, by hand', () => {
  it('(x − 1)²/25 + (y + 2)²/9 = 1', () =>
    expectDraft(
      ellipseDraft([1, -2], 25, 9),
      { a: '(1, -2)', b: '(6, -2), (-4, -2)', c: '(5, -2), (-3, -2)', d: '4/5' },
      {
        a: { geo_center_signs_flipped: '(-1, 2)' },
        b: { cn_axis_swapped: '(1, 3), (1, -7)', cn_denominator_unrooted: '(26, -2), (-24, -2)' },
        c: { cn_ellipse_c_added: '(1 + √34, -2), (1 - √34, -2)', cn_focus_wrong_axis: '(1, 2), (1, -6)', cn_denominator_unrooted: '(17, -2), (-15, -2)' },
        d: { cn_eccentricity_inverted: '5/4' },
      },
    ))
  it('x²/4 + y²/16 = 1', () =>
    expectDraft(
      ellipseDraft([0, 0], 4, 16),
      { a: '(0, 0)', b: '(0, 4), (0, -4)', c: '(0, 2√3), (0, -2√3)', d: '√3/2' },
      { b: { cn_axis_swapped: '(4, 0), (-4, 0)', cn_denominator_unrooted: '(0, 16), (0, -16)' }, c: { cn_ellipse_c_added: '(0, 2√5), (0, -2√5)', cn_focus_wrong_axis: '(2√3, 0), (-2√3, 0)' }, d: { cn_eccentricity_inverted: '2√3/3' } },
    ))
  it('(x + 3)²/169 + (y − 4)²/25 = 1', () =>
    expectDraft(
      ellipseDraft([-3, 4], 169, 25),
      { a: '(-3, 4)', b: '(10, 4), (-16, 4)', c: '(9, 4), (-15, 4)', d: '12/13' },
      {
        a: { geo_center_signs_flipped: '(3, -4)' },
        b: { cn_axis_swapped: '(-3, 17), (-3, -9)', cn_denominator_unrooted: '(166, 4), (-172, 4)' },
        c: { cn_ellipse_c_added: '(-3 + √194, 4), (-3 - √194, 4)', cn_focus_wrong_axis: '(-3, 16), (-3, -8)' },
        d: { cn_eccentricity_inverted: '13/12' },
      },
    ))
  it('4x² + y² = 36', () =>
    expectDraft(
      ellipseDraft([0, 0], 9, 36, 36),
      { a: '(0, 0)', b: '(0, 6), (0, -6)', c: '(0, 3√3), (0, -3√3)', d: '√3/2' },
      {
        b: { cn_axis_swapped: '(6, 0), (-6, 0)', cn_denominator_unrooted: '(0, 36), (0, -36)', cn_coefficients_as_sizes: '(2, 0), (-2, 0)' },
        c: { cn_ellipse_c_added: '(0, 3√5), (0, -3√5)', cn_focus_wrong_axis: '(3√3, 0), (-3√3, 0)' },
        d: { cn_eccentricity_inverted: '2√3/3' },
      },
    ))
  it('names the ends of the short axis as the swapped axis too', () => expectDraft(ellipseDraft([1, -2], 25, 9), {}, { b: { cn_axis_swapped: '(1, 1), (1, -5)' } }))
  it('takes both points typed with one ±', () => {
    const part = ellipseDraft([1, -2], 25, 9).parts[1]!
    for (const typed of ['(-4, -2), (6, -2)', '(6,−2) and (−4,−2)']) expect(gradePart(part, { b: typed }).verdict, typed).toBe('correct')
    expect(gradePart(ellipseDraft([1, -2], 16, 4).parts[2]!, { c: '(1 ± 2√3, -2)' }).verdict).toBe('correct')
    expect(gradePart(ellipseDraft([0, 0], 4, 16).parts[1]!, { b: '(0, ±4)' }).verdict).toBe('correct')
    // Not worked out yet: a note, not a wrong answer.
    expect(gradePart(part, { b: '(1 ± 5, -2)' }).verdict).toBe('invalid')
    expect(gradePart(part, { b: '(6, -2)' }).verdict).toBe('wrong')
  })
})

describe('cn.hyperbola, by hand', () => {
  it('(x − 2)²/9 − (y − 1)²/16 = 1', () =>
    expectDraft(
      hyperbolaDraft([2, 1], 'x', 9, 16),
      { a: '(2, 1)', b: '(5, 1), (-1, 1)', c: '(7, 1), (-3, 1)', d: '4/3' },
      {
        a: { geo_center_signs_flipped: '(-2, -1)' },
        b: { cn_transverse_by_size: '(2, 5), (2, -3)', cn_denominator_unrooted: '(11, 1), (-7, 1)' },
        c: { cn_hyperbola_c_subtracted: '(2 + √7, 1), (2 - √7, 1)', cn_focus_wrong_axis: '(2, 6), (2, -4)' },
        d: { cn_asymptote_inverted: '3/4', cn_denominator_unrooted: '16/9' },
      },
    ))
  it('y²/4 − x²/12 = 1', () =>
    expectDraft(
      hyperbolaDraft([0, 0], 'y', 4, 12),
      { a: '(0, 0)', b: '(0, 2), (0, -2)', c: '(0, 4), (0, -4)', d: '√3/3' },
      {
        b: { cn_transverse_by_size: '(2√3, 0), (-2√3, 0)', cn_denominator_unrooted: '(0, 4), (0, -4)' },
        c: { cn_hyperbola_c_subtracted: '(0, 2√2), (0, -2√2)', cn_focus_wrong_axis: '(4, 0), (-4, 0)' },
        d: { cn_asymptote_inverted: '√3', cn_denominator_unrooted: '1/3' },
      },
    ))
  it('(y + 1)²/25 − (x − 3)²/144 = 1', () =>
    expectDraft(
      hyperbolaDraft([3, -1], 'y', 25, 144),
      { a: '(3, -1)', b: '(3, 4), (3, -6)', c: '(3, 12), (3, -14)', d: '5/12' },
      {
        a: { geo_center_signs_flipped: '(-3, 1)', cn_vertex_order: '(-1, 3)' },
        b: { cn_transverse_by_size: '(15, -1), (-9, -1)', cn_denominator_unrooted: '(3, 24), (3, -26)' },
        c: { cn_hyperbola_c_subtracted: '(3, -1 + √119), (3, -1 - √119)', cn_focus_wrong_axis: '(16, -1), (-10, -1)' },
        d: { cn_asymptote_inverted: '12/5', cn_denominator_unrooted: '25/144' },
      },
    ))
  it('x²/16 − y²/9 = 1', () =>
    expectDraft(
      hyperbolaDraft([0, 0], 'x', 16, 9),
      { a: '(0, 0)', b: '(4, 0), (-4, 0)', c: '(5, 0), (-5, 0)', d: '3/4' },
      { b: { cn_denominator_unrooted: '(16, 0), (-16, 0)' }, c: { cn_hyperbola_c_subtracted: '(√7, 0), (-√7, 0)', cn_focus_wrong_axis: '(0, 5), (0, -5)' }, d: { cn_asymptote_inverted: '4/3', cn_denominator_unrooted: '9/16' } },
    ))
  it('names the size slip only when the larger number is under the minus', () => {
    expect(hyperbolaDraft([0, 0], 'x', 16, 9).parts[1]!.traps.map((t) => t.id)).toEqual(['cn_denominator_unrooted'])
  })
})

describe('cn.standard, by hand', () => {
  it('4x² + 9y² − 16x + 18y − 11 = 0', () => {
    const d = twoSquaresDraft([2, -1], 'x', 4, 9, 36)
    expect(readPlain(d.display![0]!)).toBe('4x^2+9y^2-16x+18y-11=0')
    expectDraft(
      d,
      { a: 'ellipse', b: '36', c: '(2, -1)', d: '9; 4' },
      { a: { cn_equal_coefficients: 'circle' }, b: { poly_cs_constant_not_scaled: '16', poly_cs_unbalanced: '11' }, c: { geo_center_signs_flipped: '(-2, 1)' }, d: { cn_coefficients_as_sizes: '4; 9', cn_a_not_squared: '3; 2' } },
    )
  })
  it('x² + y² − 6x + 10y + 18 = 0', () => {
    const d = twoSquaresDraft([3, -5], 'x', 1, 1, 16)
    expect(readPlain(d.display![0]!)).toBe('x^2+y^2-6x+10y+18=0')
    expectDraft(d, { a: 'circle', b: '16', c: '(3, -5)', d: '4' }, { b: { poly_cs_unbalanced: '-18' }, c: { geo_center_signs_flipped: '(-3, 5)' }, d: { geo_radius_unsquared: '16' } })
  })
  it('9x² − 4y² + 36x + 8y − 4 = 0', () => {
    const d = twoSquaresDraft([-2, 1], 'x', 9, -4, 36)
    expect(readPlain(d.display![0]!)).toBe('9x^2-4y^2+36x+8y-4=0')
    expectDraft(
      d,
      { a: 'hyperbola', b: '36', c: '(-2, 1)', d: '4; 9' },
      { a: { cn_kind_sign_missed: 'ellipse' }, b: { poly_cs_constant_not_scaled: '9', cn_negative_group_added: '44', poly_cs_unbalanced: '4' }, c: { geo_center_signs_flipped: '(2, -1)' }, d: { cn_coefficients_as_sizes: '9; 4' } },
    )
  })
  it('y² − 6y − 8x + 25 = 0', () => {
    const d = oneSquareDraft([2, 3], 'x', 8, 1)
    expect(readPlain(d.display![0]!)).toBe('y^2-6y-8x+25=0')
    expectDraft(d, { a: 'parabola', b: '(2, 3)', c: '8' }, { b: { cn_vertex_order: '(3, 2)', geo_center_signs_flipped: '(-2, -3)', poly_cs_unbalanced: '(25/8, 3)' }, c: { term_across_sign: '-8' } })
  })
  // Worked here: a circle with a number in front, a negative right side, a parabola with a number in front.
  it('3x² + 3y² + 6x − 12y − 12 = 0', () => {
    const d = twoSquaresDraft([-1, 2], 'x', 3, 3, 27)
    expect(readPlain(d.display![0]!)).toBe('3x^2+3y^2+6x-12y-12=0')
    expectDraft(d, { a: 'circle', b: '27', c: '(-1, 2)', d: '3' }, { b: { poly_cs_constant_not_scaled: '17', poly_cs_unbalanced: '12' }, d: { geo_radius_unsquared: '9' } })
  })
  it('4y² − 9x² − 8y + 36x + 4 = 0, where the right side is −36', () => {
    // 4(y − 1)² − 9(x − 2)² = −4 + 4 − 36 = −36, so (x − 2)²/4 − (y − 1)²/9 = 1.
    const d = twoSquaresDraft([2, 1], 'y', 4, -9, -36)
    expect(readPlain(d.display![0]!)).toBe('4y^2-9x^2-8y+36x+4=0')
    expectDraft(d, { a: 'hyperbola', b: '-36', c: '(2, 1)', d: '4; 9' }, { b: { cn_negative_group_added: '36', poly_cs_constant_not_scaled: '1', poly_cs_unbalanced: '-4' }, c: { cn_vertex_order: '(1, 2)' }, d: { cn_coefficients_as_sizes: '9; 4' } })
  })
  it('2x² − 12x − 8y + 2 = 0', () => {
    // x² − 6x + 9 = 4y − 1 + 9, so (x − 3)² = 4(y + 2).
    const d = oneSquareDraft([3, -2], 'y', 4, 2)
    expect(readPlain(d.display![0]!)).toBe('2x^2-12x-8y+2=0')
    expectDraft(d, { a: 'parabola', b: '(3, -2)', c: '4' }, { b: { poly_cs_unbalanced: '(3, 1/4)', poly_cs_constant_not_scaled: '(3, -7/8)' }, c: { term_across_sign: '-4', cn_front_not_divided: '8' } })
  })
  it('tells nothing before the curve is named', () => {
    const drafts = [twoSquaresDraft([2, -1], 'x', 4, 9, 36), twoSquaresDraft([3, -5], 'x', 1, 1, 16), twoSquaresDraft([-2, 1], 'x', 9, -4, 36), oneSquareDraft([2, 3], 'x', 8, 1)]
    const shown = drafts.map((d) => [d.countAfter, d.title, d.prompt, d.cards, d.parts[0]!.ask, d.parts[0]!.nudge, d.parts[0]!.wrongNote, d.parts[0]!.ruleCard])
    for (const s of shown) expect(s).toEqual(shown[0])
    for (const d of drafts) for (const p of d.parts) expect(d.cards).toContain(p.ruleCard)
  })
})

describe('cn.write, by hand', () => {
  it('an ellipse with foci (±3, 0) and vertices (±5, 0)', () =>
    expectDraft(
      fromPointsDraft('ellipse', [0, 0], 'x', 5, 3),
      { a: '(0, 0)', b: '25', c: '16', d: 'x^2/25 + y^2/16 = 1' },
      { b: { cn_a_not_squared: '5', cn_full_axis_as_a: '100' }, c: { cn_ellipse_c_added: '34' }, d: { cn_axis_swapped: 'x^2/16 + y^2/25 = 1' } },
    ))
  it('a hyperbola with vertices (1, 2), (7, 2) and foci (−1, 2), (9, 2)', () =>
    expectDraft(
      fromPointsDraft('hyperbola', [4, 2], 'x', 3, 5),
      { a: '(4, 2)', b: '9', c: '16', d: '(x - 4)^2/9 - (y - 2)^2/16 = 1' },
      {
        a: { geo_midpoint_subtracted: '(3, 2)' },
        b: { cn_a_not_squared: '3', cn_full_axis_as_a: '36' },
        c: { cn_hyperbola_c_subtracted: '34' },
        d: { cn_square_wrong_letter: '(y - 2)^2/9 - (x - 4)^2/16 = 1', geo_center_signs_flipped: '(x + 4)^2/9 - (y + 2)^2/16 = 1' },
      },
    ))
  it('a parabola with focus (3, 1) and directrix y = −5', () =>
    expectDraft(
      fromDirectrixDraft([3, -2], 'y', 3),
      { a: '(3, -2)', b: '3', c: '(x - 3)^2 = 12(y + 2)' },
      { b: { cn_p_full_distance: '6' }, c: { cn_four_dropped: '(x - 3)^2 = 3(y + 2)', cn_square_wrong_letter: '(y + 2)^2 = 12(x - 3)', geo_center_signs_flipped: '(x + 3)^2 = 12(y - 2)' } },
    ))
  // The center is given, so it is not asked for: a is a², b is b², c is the equation.
  it('an ellipse with center (−2, 1), a vertical major axis of 10 and a minor axis of 6', () =>
    expectDraft(
      fromAxesDraft([-2, 1], 'y', 5, 3),
      { a: '25', b: '9', c: '(x + 2)^2/9 + (y - 1)^2/25 = 1' },
      { a: { cn_a_not_squared: '5', cn_full_axis_as_a: '100' }, b: { cn_full_axis_as_a: '36', cn_a_not_squared: '3' }, c: { cn_axis_swapped: '(x + 2)^2/25 + (y - 1)^2/9 = 1', geo_center_signs_flipped: '(x - 2)^2/9 + (y + 1)^2/25 = 1' } },
    ))
  it('takes every honest way to write the equation', () => {
    const says = (part: Part, typed: string): string => gradePart(part, { [part.id]: typed }).verdict
    const ellipse = fromAxesDraft([-2, 1], 'y', 5, 3).parts[2]!
    for (const typed of ['25(x + 2)^2 + 9(y - 1)^2 = 225', '(y-1)^2/25 + (x+2)^2/9 = 1', '25x^2 + 9y^2 + 100x - 18y - 116 = 0']) expect(says(ellipse, typed), typed).toBe('correct')
    const parabola = fromDirectrixDraft([3, -2], 'y', 3).parts[2]!
    for (const typed of ['y = (x - 3)^2/12 - 2', '12(y + 2) = (x-3)^2', 'y + 2 = 1/12 (x - 3)^2']) expect(says(parabola, typed), typed).toBe('correct')
    const hyperbola = fromPointsDraft('hyperbola', [4, 2], 'x', 3, 5).parts[3]!
    for (const typed of ['16(x - 4)^2 - 9(y - 2)^2 = 144', '(y - 2)^2/16 - (x - 4)^2/9 = -1']) expect(says(hyperbola, typed), typed).toBe('correct')
    expect(says(hyperbola, '(x - 4)^2/9 + (y - 2)^2/16 = 1')).toBe('wrong')
  })
})

// --- what a second reader found ---------------------------------------------------------------------------------

describe('a second look', () => {
  const partOf = (d: PartsDraft, id: string): Part => d.parts.find((p) => p.id === id)!
  const note = (d: PartsDraft, id: string, typed: string): string => {
    const grade = gradePart(partOf(d, id), { [id]: typed })
    return grade.verdict === 'mistake' ? `${grade.mistake}: ${grade.witness}` : grade.verdict
  }
  const worked = (d: PartsDraft, id: string): string => partOf(d, id).reveal.map(readPlain).join(' ')

  it('sets a window on the TI-Nspire that holds the whole curve, and names no TI-84 key there', () => {
    // From -14 to 12 and from -7 to 17.
    const big = ellipseDraft([-1, 5], 169, 144).calc!.nspire!
    expect(big[1]!.keys).toBe('menu → Window/Zoom → Window Settings: XMin = -20, XMax = 20, YMin = -20, YMax = 20, OK. Then menu → Window/Zoom → Zoom - Square')
    // Up to 7: on the TI-84 the standard window holds it, on the TI-Nspire y stops at 6.67.
    const middle = ellipseDraft([0, 2], 9, 25).calc!
    expect(middle.ti84![2]!.keys).toContain('6:ZStandard')
    expect(middle.nspire![1]!.keys).toContain('YMax = 10,')
    const small = ellipseDraft([0, 0], 9, 4).calc!.nspire!
    expect(small[1]!.keys).toBe('menu → Window/Zoom → Zoom - Standard, then menu → Window/Zoom → Zoom - Square')
    const drafts = [ellipseDraft([-1, 5], 169, 144), parabolaDraft([2, -1], 'y', 8), parabolaDraft([1, -3], 'x', -12), hyperbolaDraft([2, 1], 'x', 9, 16), twoSquaresDraft([3, -5], 'x', 1, 1, 16)]
    for (const d of drafts) for (const s of d.calc!.nspire!) expect(`${s.keys} ${s.why} ${s.caution}`).not.toMatch(/ZSquare|ZStandard|ZOOM|APPS/)
  })

  it('sets a window on both calculators that holds every point of an ellipse', () => {
    for (const h of [-6, 0, 4]) for (const k of [-5, 0, 6]) for (const [m, n] of [[25, 9], [16, 25], [100, 36], [144, 169], [4, 9]] as const) {
      const { ti84, nspire } = ellipseDraft([h, k], m, n).calc!
      const [right, up] = [Math.max(Math.abs(h - Math.sqrt(m)), Math.abs(h + Math.sqrt(m))), Math.max(Math.abs(k - Math.sqrt(n)), Math.abs(k + Math.sqrt(n)))]
      const ti = Number(/Xmax = (\d+)/.exec(ti84![2]!.keys)?.[1] ?? 10)
      const own = /YMax = (\d+)/.exec(nspire![1]!.keys)
      const [across, tall] = own ? [Number(own[1]), Number(own[1])] : [10, 6.67]
      expect([right <= ti, up <= ti, right <= across, up <= tall], `${h}, ${k}, ${m}, ${n}`).toEqual([true, true, true, true])
    }
  })

  it('says that dividing by a negative number turns both signs around', () => {
    // 9(y − 1)² − 16(x − 4)² = −144
    const d = twoSquaresDraft([4, 1], 'y', 9, -16, -144)
    expect(readPlain(d.display![0]!)).toBe('9y^2-16x^2-18y+128x-103=0')
    expectDraft(d, { b: '-144', d: '9; 16' })
    const lines = partOf(d, 'd').reveal
    expect(lines[0]).toBe('Dividing by $-144$ turns both signs around, so the square of $x$ becomes the positive one.')
    expect(lines[1]).toBe('The x-part: $\\dfrac{-16(x - 4)^2}{-144} = \\dfrac{(x - 4)^2}{9}$. The y-part: $\\dfrac{9(y - 1)^2}{-144} = -\\dfrac{(y - 1)^2}{16}$.')
    expect(worked(twoSquaresDraft([-2, 1], 'x', 9, -4, 36), 'd')).not.toMatch(/turns both signs/)
  })

  it('names the midpoint slip when she subtracts in both coordinates, either way round', () => {
    const d = fromPointsDraft('hyperbola', [4, 2], 'x', 3, 5) // vertices (1, 2) and (7, 2)
    for (const typed of ['(3, 0)', '(-3, 0)', '(3, 2)', '(-3, 2)']) expect(note(d, 'a', typed), typed).toMatch(/^geo_midpoint_subtracted/)
    const up = fromPointsDraft('ellipse', [3, -6], 'y', 4, 2)
    for (const typed of ['(0, 4)', '(0, -4)', '(3, 4)']) expect(note(up, 'a', typed), typed).toMatch(/^geo_midpoint_subtracted/)
  })

  it('tells the radius squared from the right side when a number stands in front', () => {
    const d = twoSquaresDraft([4, 2], 'x', 2, 2, 128) // r² = 64
    expect(note(d, 'd', '64')).toBe('geo_radius_unsquared: You divided by the number in front, but what you gave is still the radius squared.')
    expect(note(d, 'd', '128')).toMatch(/^cn_front_not_divided: You gave the right side/)
    expect(note(twoSquaresDraft([3, -5], 'x', 1, 1, 16), 'd', '16')).toMatch(/^geo_radius_unsquared: You gave the right side itself/)
  })

  it('names the wrong positive square whichever numbers stand underneath', () => {
    const d = fromPointsDraft('hyperbola', [3, -6], 'y', 4, 5) // (y + 6)²/16 − (x − 3)²/9 = 1
    for (const typed of ['(x-3)^2/9 - (y+6)^2/16 = 1', '(x-3)^2/16 - (y+6)^2/9 = 1']) expect(note(d, 'd', typed), typed).toMatch(/^cn_square_wrong_letter/)
  })

  it('names a dropped minus sign in the equation of a parabola', () => {
    const d = fromDirectrixDraft([-2, -1], 'y', -6)
    expectDraft(d, { c: '(x+2)^2 = -24(y+1)' }, { c: { cn_opens_sign_missed: '(x+2)^2 = 24(y+1)' } })
    expect(partOf(fromDirectrixDraft([3, -2], 'y', 3), 'c').traps.map((t) => t.id)).not.toContain('cn_opens_sign_missed')
  })

  it('speaks of one sign when only one is printed', () => {
    for (const d of [parabolaDraft([0, 6], 'y', -16), ellipseDraft([0, 6], 25, 9), hyperbolaDraft([6, 0], 'x', 9, 16)]) {
      const typed = d.params!.h === 0 ? '(0, -6)' : '(-6, 0)'
      expect(note(d, 'a', typed)).toBe('geo_center_signs_flipped: You copied the sign inside the parentheses as it stands. The equation takes that number away, so its sign turns around.')
    }
    expect(note(ellipseDraft([1, -2], 25, 9), 'a', '(-1, 2)')).toMatch(/both signs turn around/)
  })

  it('reads a plain square as good English', () => {
    expect(worked(hyperbolaDraft([0, 0], 'x', 16, 9), 'a')).toMatch(/^Nothing is taken away from x or from y, which means h ?= ?0 and k ?= ?0\./)
    expect(worked(parabolaDraft([0, 6], 'y', -16), 'a')).toMatch(/^Nothing is taken away from x, which means h ?= ?0\. The part \(y ?- ?6\) is zero at y ?= ?6\./)
    expect(worked(ellipseDraft([-3, 0], 25, 9), 'a')).toMatch(/^The part \(x ?\+ ?3\) is zero at x ?= ?-3\. Nothing is taken away from y, which means k ?= ?0\./)
    expect(worked(fromDirectrixDraft([3, -2], 'y', 3), 'a')).toContain('The other coordinate is the same as the focus’s.')
    const slip = (front: number): string => partOf(oneSquareDraft([3, -2], 'y', 4, front), 'b').traps.find((t) => t.id === 'poly_cs_constant_not_scaled')!.witness
    expect(slip(2)).toMatch(/so it counts twice\.$/)
    expect(slip(3)).toMatch(/so it counts 3 times\.$/)
  })
})

// --- solved again from the printed words, with plain Math and none of the lesson's code ------------------------------

type Curve = (x: number, y: number) => number

/** "left − right" of a printed equation, as a function of x and y. */
function curveOf(text: string): Curve {
  const [left, right] = readPlain(text)
    .replace(/\s+/g, '')
    .split('=')
    .map((side) =>
      side!
        .replace(/(\d|\))(?=[xy(])/g, '$1*')
        .replace(/([xy])(?=[(xy])/g, '$1*')
        .replace(/\^/g, '**'),
    )
  return new Function('x', 'y', `return (${left}) - (${right})`) as Curve
}

interface Square {
  A: number
  C: number
  D: number
  E: number
  F: number
}

/** Ax² + Cy² + Dx + Ey + F, read off from five values of the curve's function. */
function general(g: Curve): Square {
  const F = g(0, 0)
  const tidy = (v: number): number => (Math.abs(v) < 1e-12 ? 0 : v)
  const half = (p: number, m: number): [number, number] => [tidy((p + m) / 2 - F), tidy((p - m) / 2)]
  const [A, D] = half(g(1, 0), g(-1, 0))
  const [C, E] = half(g(0, 1), g(0, -1))
  // No xy-term, and nothing of a higher power.
  expect(Math.abs(g(2, 3) - (4 * A + 9 * C + 2 * D + 3 * E + F))).toBeLessThan(1e-9)
  return { A, C, D, E, F }
}

const whole = (v: number): number => {
  expect(Math.abs(v - Math.round(v)), `${v} is not whole`).toBeLessThan(1e-7)
  return Math.round(v) + 0
}

/** √n as she would write it, found by trying every square factor. */
function rootText(n: number): string {
  for (let s = Math.floor(Math.sqrt(n)); s >= 1; s--) if (n % (s * s) === 0) return n === s * s ? `${s}` : `${s === 1 ? '' : s}√${n / (s * s)}`
  throw new Error(`no root of ${n}`)
}

/** Two points √n on either side of (h, k). */
function bothSides(h: number, k: number, axis: 'x' | 'y', n: number): string {
  const r = rootText(n)
  const spot = (m: number, sign: '+' | '-'): string => (/√/.test(r) ? `${m} ${sign} ${r}` : `${sign === '+' ? m + Number(r) : m - Number(r)}`)
  return (['+', '-'] as const).map((s) => (axis === 'x' ? `(${spot(h, s)}, ${k})` : `(${h}, ${spot(k, s)})`)).join(', ')
}

/** Center, the number under each square with one on the right (negative when that square is subtracted), from the general form. */
function sizes(q: Square): { h: number; k: number; right: number; m: number; n: number } {
  const [h, k] = [whole(-q.D / (2 * q.A)), whole(-q.E / (2 * q.C))]
  const right = q.A * h * h + q.C * k * k - q.F
  return { h, k, right, m: right / q.A, n: right / q.C }
}

/** Points where the function changes sign along many rays from (h, k), closed in on by halving. */
function pointsOn(g: Curve, h: number, k: number, far: number): [number, number][] {
  const out: [number, number][] = []
  for (let i = 0; i < 24; i++) {
    const t = 0.07 + (i * 2 * Math.PI) / 24
    const at = (r: number): number => g(h + r * Math.cos(t), k + r * Math.sin(t))
    if (at(0) * at(far) >= 0) continue
    let [lo, hi] = [0, far]
    for (let j = 0; j < 60; j++) {
      const mid = (lo + hi) / 2
      if (at(lo) * at(mid) <= 0) hi = mid
      else lo = mid
    }
    out.push([h + lo * Math.cos(t), k + lo * Math.sin(t)])
  }
  return out
}

const shownEquation = (p: PartsAnswer): string => p.display![0]!

solveAgain(CONICS, 'cn.parabola', (p) => {
  const g = curveOf(shownEquation(p))
  const q = general(g)
  // Halfway between two points at the same height the curve turns around; the focus is where y' = ±1/2 meets the axis.
  const upright = q.C === 0
  const [a, d, e] = upright ? [q.A, q.D, q.E] : [q.C, q.E, q.D]
  const turn = whole(-d / (2 * a))
  const height = (s: number): number => -(a * s * s + d * s + q.F) / e
  const base = whole(height(turn))
  const f = 1 / (height(turn + 1) - base) // 4p: one step to the side raises the curve by 1/(4p)
  const focal = Math.round((f / 4) * 8) / 8
  // By the definition: as far from the focus as from the directrix, for points all along the curve.
  for (const s of [-7, -2.5, 0.75, 4, 9]) expect(Math.abs(Math.hypot(s - turn, height(s) - base - focal) - Math.abs(height(s) - base + focal))).toBeLessThan(1e-8)
  const point = (along: number): number[] => (upright ? [turn, along] : [along, turn])
  return { a: point(base), b: upright ? (focal > 0 ? 'up' : 'down') : focal > 0 ? 'right' : 'left', c: focal, d: point(base + focal), e: `${upright ? 'y' : 'x'} = ${base - focal}` }
})

/** The value of a coordinate as it is typed: "1 + 2√3", "-√5", "7". */
function coordinate(text: string): number {
  const js = text.replace(/[−–]/g, '-').replace(/\s/g, '').replace(/(\d)√/g, '$1*√').replace(/√(\d+)/g, 'Math.sqrt($1)')
  return new Function(`return ${js}`)() as number
}
const pointsIn = (part: Part): number[][] => (part.answer as string[]).map((t) => t.slice(1, -1).split(',').map(coordinate))

solveAgain(CONICS, 'cn.ellipse', (p) => {
  const g = curveOf(shownEquation(p))
  const { h, k, m, n } = sizes(general(g))
  const axis = m > n ? 'x' : 'y'
  const [a2, c2] = [whole(Math.max(m, n)), whole(Math.abs(m - n))]
  // By the definition: the two distances to the lesson's foci always add up to the same number, the length of the major axis.
  const foci = pointsIn(p.parts[2]!)
  const on = pointsOn(g, h, k, 40)
  expect(on).toHaveLength(24)
  for (const [x, y] of on) expect(Math.abs(foci.reduce((sum, [u, v]) => sum + Math.hypot(x - u!, y - v!), 0) - 2 * Math.sqrt(a2))).toBeLessThan(1e-7)
  return { a: [h, k], b: bothSides(h, k, axis, a2), c: bothSides(h, k, axis, c2), d: Math.sqrt(c2 / a2) }
})

solveAgain(CONICS, 'cn.hyperbola', (p) => {
  const g = curveOf(shownEquation(p))
  const { h, k, m, n } = sizes(general(g))
  const axis = m > 0 ? 'x' : 'y'
  const [a2, c2] = [whole(Math.max(m, n)), whole(Math.abs(m) + Math.abs(n))]
  // By the definition: the two distances to the lesson's foci always differ by the distance between the vertices.
  const foci = pointsIn(p.parts[2]!)
  const on = pointsOn(g, h, k, 200)
  expect(on.length).toBeGreaterThan(5)
  for (const [x, y] of on) {
    const [one, two] = foci.map(([u, v]) => Math.hypot(x - u!, y - v!)) as [number, number]
    expect(Math.abs(Math.abs(one - two) - 2 * Math.sqrt(a2))).toBeLessThan(1e-6)
  }
  // Far out the curve runs beside its asymptote.
  const far = 1e6
  const rise = Math.sqrt(((far * far) / Math.abs(m) + (axis === 'x' ? -1 : 1)) * Math.abs(n))
  expect(Math.abs(rise / far - Math.sqrt(Math.abs(n / m)))).toBeLessThan(1e-6)
  return { a: [h, k], b: bothSides(h, k, axis, a2), c: bothSides(h, k, axis, c2), d: Math.sqrt(Math.abs(n / m)) }
})

solveAgain(CONICS, 'cn.standard', (p) => {
  const g = curveOf(shownEquation(p))
  const q = general(g)
  if (q.A === 0 || q.C === 0) {
    const [square, side, other] = q.C === 0 ? [q.A, q.D, q.E] : [q.C, q.E, q.D]
    const turn = whole(-side / (2 * square))
    const base = whole(-(square * turn * turn + side * turn + q.F) / other)
    return { a: 'parabola', b: q.C === 0 ? [turn, base] : [base, turn], c: -other / square }
  }
  const { h, k, right, m, n } = sizes(q)
  // Without dividing, the right side is what the squared part is worth on the curve.
  for (const [x, y] of pointsOn(g, h, k, 200).slice(0, 6)) expect(Math.abs(q.A * (x - h) ** 2 + q.C * (y - k) ** 2 - right)).toBeLessThan(1e-4)
  const kind = q.A * q.C < 0 ? 'hyperbola' : q.A === q.C ? 'circle' : 'ellipse'
  const last: Solved = kind === 'circle' ? Math.sqrt(m) : [whole(Math.abs(m)), whole(Math.abs(n))]
  return { a: kind, b: right, c: [h, k], d: last }
})

solveAgain(CONICS, 'cn.write', (p) => {
  const said = readPlain(p.prompt)
  const points = readTuples(p.prompt) as [number, number][]
  const mid = (u: number[], v: number[]): [number, number] => [(u[0]! + v[0]!) / 2, (u[1]! + v[1]!) / 2]
  if (/parabola/.test(said)) {
    const [focus] = points
    const line = /line ([xy]) = (-?\d+)/.exec(said)!
    const [upright, at] = [line[1] === 'y', Number(line[2])]
    const [fx, fy] = focus!
    const vertex = upright ? [fx, (fy + at) / 2] : [(fx + at) / 2, fy]
    // Equal distances, squared: no standard form needed.
    const equation = upright ? `(x - (${fx}))^2 + (y - (${fy}))^2 = (y - (${at}))^2` : `(x - (${fx}))^2 + (y - (${fy}))^2 = (x - (${at}))^2`
    return { a: vertex, b: upright ? fy - vertex[1]! : fx - vertex[0]!, c: equation }
  }
  const cleared = (h: number, k: number, m: number, n: number): string => `${n}*(x - (${h}))^2 + ${m}*(y - (${k}))^2 = ${m * n}`
  if (/long/.test(said)) {
    const [h, k] = points[0]!
    const lengths = [...said.matchAll(/(\d+) units long/g)].map((l) => Number(l[1]) / 2)
    const [a2, b2] = [lengths[0]! ** 2, lengths[1]! ** 2]
    return { a: a2, b: b2, c: /vertical/.test(said) ? cleared(h, k, b2, a2) : cleared(h, k, a2, b2) }
  }
  const hyperbola = /hyperbola/.test(said)
  type Spot = [number, number]
  const named = (name: string): [Spot, Spot] => readTuples(said.slice(said.indexOf(name))).slice(0, 2) as [Spot, Spot]
  const [v, f] = [named('vertices'), named('foci')]
  const center = mid(...v)
  expect(mid(...f)).toEqual(center)
  const square = ([x, y]: [number, number]): number => (x - center[0]) ** 2 + (y - center[1]) ** 2
  const [a2, c2] = [square(v[0]!), square(f[0]!)]
  const b2 = Math.abs(c2 - a2)
  const sideways = v[0]![1] === v[1]![1]
  const [m, n] = sideways ? [a2, hyperbola ? -b2 : b2] : [hyperbola ? -b2 : b2, a2]
  return { a: center, b: a2, c: b2, d: cleared(center[0], center[1], m, n).replace(/^-/, '0 - ').replace(/\+ -/, '- ') }
})
