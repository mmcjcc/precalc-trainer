/**
 * Hand-worked cases of honors geometry Unit 12 (transformations in the coordinate plane). Every single case from the
 * task brief is checked verbatim: exact answers and exact named slips.
 */
import { describe, expect, it } from 'vitest'
import type { GeometryAnswer } from '@/content/types'
import { gradeGeoStage } from './grade'
import { handCompose, handDilate, handDilateFind, handReflect, handRotate, handTranslate, handTranslateFind } from './unit12Transform'

const answers = (a: GeometryAnswer) => a.stages.map((s) => s.answerText)

function named(a: GeometryAnswer, stage: 'a' | 'b' | 'c', typed: string, id: string) {
  const g = gradeGeoStage(a, stage, typed)
  expect(g.verdict === 'mistake' && g.mistake, `${typed} on ${stage} graded ${g.verdict}`).toBe(id)
}

function right(a: GeometryAnswer, stage: 'a' | 'b' | 'c', typed: string) {
  expect(gradeGeoStage(a, stage, typed).verdict, `${typed} on ${stage}`).toBe('correct')
}

describe('hand-worked reflections', () => {
  it('A(3, −2) reflected across x-axis, y-axis, y = x, y = −x, x = 1, y = 4', () => {
    // Across the x-axis: (3, 2); other axis: (−3, −2).
    const rx = handReflect({ point: [3, -2], line: { kind: 'xAxis' } }).answer
    expect(answers(rx)).toEqual(['(3, 2)'])
    named(rx, 'a', '(-3, -2)', 'geo_reflect_other_axis')

    // Across the y-axis: (−3, −2); other axis: (3, 2).
    const ry = handReflect({ point: [3, -2], line: { kind: 'yAxis' } }).answer
    expect(answers(ry)).toEqual(['(-3, -2)'])
    right(ry, 'a', '(−3, −2)')
    named(ry, 'a', '(3, 2)', 'geo_reflect_other_axis')

    // Across y = x: (−2, 3); signs changed too: (2, −3).
    const rdx = handReflect({ point: [3, -2], line: { kind: 'yEqX' } }).answer
    expect(answers(rdx)).toEqual(['(-2, 3)'])
    named(rdx, 'a', '(2, -3)', 'geo_reflect_diag_signs')

    // Across y = −x: (2, −3); without changing signs: (−2, 3).
    const rdn = handReflect({ point: [3, -2], line: { kind: 'yEqNegX' } }).answer
    expect(answers(rdn)).toEqual(['(2, -3)'])
    named(rdn, 'a', '(-2, 3)', 'geo_reflect_diag_signs')

    // Across x = 1: (2(1) − 3, −2) = (−1, −2); measured from the origin: (−3, −2).
    const rv = handReflect({ point: [3, -2], line: { kind: 'vert', c: 1 } }).answer
    expect(answers(rv)).toEqual(['(-1, -2)'])
    named(rv, 'a', '(-3, -2)', 'geo_reflect_from_origin')

    // Across y = 4: (3, 2(4) − (−2)) = (3, 10); measured from the origin: (3, 2).
    const rh = handReflect({ point: [3, -2], line: { kind: 'horiz', c: 4 } }).answer
    expect(answers(rh)).toEqual(['(3, 10)'])
    named(rh, 'a', '(3, 2)', 'geo_reflect_from_origin')
  })
})

describe('hand-worked translations', () => {
  it('(x, y) → (x − 4, y + 3) applied to A(2, 5) gives (−2, 8); reversed is (6, 2)', () => {
    const t = handTranslate({ point: [2, 5], a: -4, b: 3, words: false }).answer
    expect(answers(t)).toEqual(['(-2, 8)'])
    named(t, 'a', '(6, 2)', 'geo_translate_reversed')
    // Numbers swapped between x and y: (2 + 3, 5 − 4) = (5, 1).
    named(t, 'a', '(5, 1)', 'geo_translate_swapped')
  })

  it('translation taking P(1, −1) to P′(4, 6) is (x + 3, y + 7)', () => {
    const f = handTranslateFind({ from: [1, -1], to: [4, 6] }).answer
    expect(answers(f)).toEqual(['3', '7'])
    right(f, 'a', 'a = 3')
    right(f, 'b', 'b = 7')
    named(f, 'a', '-3', 'geo_translate_reversed')
    named(f, 'a', '7', 'geo_translate_swapped')
    named(f, 'b', '-7', 'geo_translate_reversed')
    named(f, 'b', '3', 'geo_translate_swapped')
  })
})

describe('hand-worked rotations about the origin', () => {
  it('A(4, 1) rotated 90° CCW, 90° CW, 180°, and 270° CCW', () => {
    // 90° CCW: (−1, 4); wrong direction: (1, −4); signs changed without swap: (−4, 1).
    const r90ccw = handRotate({ point: [4, 1], rot: 'ccw90' }).answer
    expect(answers(r90ccw)).toEqual(['(-1, 4)'])
    named(r90ccw, 'a', '(1, -4)', 'geo_rotate_wrong_direction')
    named(r90ccw, 'a', '(-4, 1)', 'geo_rotate_no_swap')

    // 90° CW: (1, −4); wrong direction: (−1, 4); no swap: (4, −1).
    const r90cw = handRotate({ point: [4, 1], rot: 'cw90' }).answer
    expect(answers(r90cw)).toEqual(['(1, -4)'])
    named(r90cw, 'a', '(-1, 4)', 'geo_rotate_wrong_direction')
    named(r90cw, 'a', '(4, -1)', 'geo_rotate_no_swap')

    // 180°: (−4, −1); only one sign changed: (−4, 1) or (4, −1).
    const r180 = handRotate({ point: [4, 1], rot: 'deg180' }).answer
    expect(answers(r180)).toEqual(['(-4, -1)'])
    named(r180, 'a', '(-4, 1)', 'geo_rotate_one_sign')
    named(r180, 'a', '(4, -1)', 'geo_rotate_one_sign')

    // 270° CCW: (1, −4); wrong direction: (−1, 4); no swap: (4, −1).
    const r270 = handRotate({ point: [4, 1], rot: 'ccw270' }).answer
    expect(answers(r270)).toEqual(['(1, -4)'])
    named(r270, 'a', '(-1, 4)', 'geo_rotate_wrong_direction')
    named(r270, 'a', '(4, -1)', 'geo_rotate_no_swap')
  })
})

describe('hand-worked dilations', () => {
  it('A(6, −4) dilated about the origin by 1/2 gives (3, −2), and by 3 gives (18, −12)', () => {
    const dHalf = handDilate({ point: [6, -4], center: [0, 0], kn: 1, kd: 2 }).answer
    expect(answers(dHalf)).toEqual(['(3, -2)'])
    named(dHalf, 'a', '(3, -4)', 'geo_dilation_one_coord')
    named(dHalf, 'a', '(6, -2)', 'geo_dilation_one_coord')
    named(dHalf, 'a', '(12, -8)', 'geo_dilation_scale_inverted')

    const dThree = handDilate({ point: [6, -4], center: [0, 0], kn: 3, kd: 1 }).answer
    expect(answers(dThree)).toEqual(['(18, -12)'])
    named(dThree, 'a', '(18, -4)', 'geo_dilation_one_coord')
    named(dThree, 'a', '(2, -4/3)', 'geo_dilation_scale_inverted')
  })

  it('A(6, −4) dilated about P(2, 1) by 3 gives (14, −14); about the origin instead is (18, −12)', () => {
    // x' = 2 + 3(6 − 2) = 14, y' = 1 + 3(−4 − 1) = −14.
    const dCenter = handDilate({ point: [6, -4], center: [2, 1], kn: 3, kd: 1 }).answer
    expect(answers(dCenter)).toEqual(['(14, -14)'])
    named(dCenter, 'a', '(18, -12)', 'geo_dilation_from_origin')
  })

  it('scale factor taking A(2, 3) to A′(8, 12) about the origin is 4; inverted is 1/4', () => {
    const dFind = handDilateFind({ from: [2, 3], to: [8, 12] }).answer
    expect(answers(dFind)).toEqual(['4'])
    named(dFind, 'a', '1/4', 'geo_dilation_scale_inverted')
  })
})

describe('hand-worked compositions', () => {
  it('A(1, 2) reflected across y-axis, then translated by (x + 3, y − 1) gives (2, 1); wrong order is (−4, 1)', () => {
    // Right: (1, 2) → (−1, 2) → (2, 1). Wrong order: (1, 2) → (4, 1) → (−4, 1).
    const c1 = handCompose({
      point: [1, 2],
      first: { kind: 'reflect', line: { kind: 'yAxis' } },
      second: { kind: 'translate', a: 3, b: -1 },
    }).answer
    expect(answers(c1)).toEqual(['(2, 1)'])
    named(c1, 'a', '(-4, 1)', 'geo_compose_wrong_order')
  })

  it('A(2, 5) rotated 90° CCW about the origin, then reflected across x-axis gives (−5, −2); wrong order is (5, 2)', () => {
    // Right: (2, 5) → (−5, 2) → (−5, −2). Wrong order: (2, 5) → (2, −5) → (5, 2).
    const c2 = handCompose({
      point: [2, 5],
      first: { kind: 'rotate', rot: 'ccw90' },
      second: { kind: 'reflect', line: { kind: 'xAxis' } },
    }).answer
    expect(answers(c2)).toEqual(['(-5, -2)'])
    named(c2, 'a', '(5, 2)', 'geo_compose_wrong_order')
  })
})
