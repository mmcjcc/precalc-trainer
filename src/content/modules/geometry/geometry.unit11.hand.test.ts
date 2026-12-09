/**
 * Hand-worked cases of honors geometry Unit 11 (coordinate geometry). Every single case from the task brief
 * is checked verbatim: exact answers and exact named slips.
 */
import { describe, expect, it } from 'vitest'
import type { GeometryAnswer } from '@/content/types'
import { gradeGeoStage } from './grade'
import {
  handCentroid,
  handClassify,
  handPartition,
  handTriangleFigure,
  handVectorFromPoints,
  handVectorMagnitude,
  handVectorRelation,
  handVectorScalar,
  handVectorSum,
} from './unit11Coordinate'

const answers = (a: GeometryAnswer) => a.stages.map((s) => s.answerText)

function named(a: GeometryAnswer, stage: 'a' | 'b' | 'c', typed: string, id: string) {
  const g = gradeGeoStage(a, stage, typed)
  expect(g.verdict === 'mistake' && g.mistake, `${typed} on ${stage} graded ${g.verdict}`).toBe(id)
}

function right(a: GeometryAnswer, stage: 'a' | 'b' | 'c', typed: string) {
  expect(gradeGeoStage(a, stage, typed).verdict, `${typed} on ${stage}`).toBe('correct')
}

describe('hand-worked partitions and centroids', () => {
  it('A(1, 2), B(10, 8), AP : PB = 1 : 2 → P(4, 4); m/n of the way is (11/2, 5); from B is (7, 6)', () => {
    const p = handPartition({ a: [1, 2], b: [10, 8], m: 1, n: 2 }).answer
    expect(answers(p)).toEqual(['(4, 4)'])
    right(p, 'a', '(4, 4)')
    named(p, 'a', '(11/2, 5)', 'geo_partition_part_ratio')
    named(p, 'a', '(7, 6)', 'geo_partition_wrong_end')
  })

  it('A(−2, 5), B(6, −3), AP : PB = 3 : 1 → P(4, −1)', () => {
    const p = handPartition({ a: [-2, 5], b: [6, -3], m: 3, n: 1 }).answer
    expect(answers(p)).toEqual(['(4, -1)'])
    right(p, 'a', '(4, −1)')
    named(p, 'a', '(22, -19)', 'geo_partition_part_ratio')
    named(p, 'a', '(0, 3)', 'geo_partition_wrong_end')
  })

  it('Centroid of A(0, 0), B(6, 0), C(3, 9) → (3, 3)', () => {
    const c = handCentroid({ a: [0, 0], b: [6, 0], c: [3, 9] }).answer
    expect(answers(c)).toEqual(['(3, 3)'])
    right(c, 'a', '(3, 3)')
    named(c, 'a', '(9/2, 9/2)', 'geo_centroid_div_two')
  })
})

describe('hand-worked vectors', () => {
  it('Vector from A(1, −2) to B(4, 2): ⟨3, 4⟩, magnitude 5 (reversed ⟨−3, −4⟩, no root 25, added 7)', () => {
    const v = handVectorFromPoints({ a: [1, -2], b: [4, 2] }).answer
    expect(answers(v)).toEqual(['3', '4', '5'])
    right(v, 'a', 'a = 3')
    right(v, 'b', 'b = 4')
    right(v, 'c', '5')
    named(v, 'a', '-3', 'geo_vector_reversed')
    named(v, 'b', '-4', 'geo_vector_reversed')
    named(v, 'c', '25', 'geo_magnitude_no_root')
    named(v, 'c', '7', 'geo_magnitude_added')
  })

  it('⟨2, −1⟩ + ⟨−3, 4⟩ = ⟨−1, 3⟩; 3⟨2, −1⟩ = ⟨6, −3⟩; magnitude of ⟨2, −1⟩ is √5', () => {
    const s = handVectorSum({ u: [2, -1], v: [-3, 4] }).answer
    expect(answers(s)).toEqual(['-1', '3'])
    right(s, 'a', '−1')
    right(s, 'b', '3')

    const sc = handVectorScalar({ k: 3, u: [2, -1] }).answer
    expect(answers(sc)).toEqual(['6', '-3'])
    right(sc, 'a', '6')
    right(sc, 'b', '−3')

    const mag = handVectorMagnitude({ v: [2, -1] }).answer
    expect(answers(mag)).toEqual(['√5'])
    right(mag, 'a', 'sqrt(5)')
    named(mag, 'a', '5', 'geo_magnitude_no_root')
    named(mag, 'a', '3', 'geo_magnitude_added')
  })

  it('⟨2, 3⟩ and ⟨−6, 4⟩ perpendicular; ⟨2, 3⟩ and ⟨4, 6⟩ parallel; ⟨2, 3⟩ and ⟨3, 2⟩ neither', () => {
    const perp = handVectorRelation({ u: [2, 3], v: [-6, 4] }).answer
    expect(answers(perp)).toEqual(['perp'])
    named(perp, 'a', 'neither', 'geo_vector_perp_sign')
    named(perp, 'a', 'par', 'geo_lines_relation_swapped')

    const par = handVectorRelation({ u: [2, 3], v: [4, 6] }).answer
    expect(answers(par)).toEqual(['par'])
    named(par, 'a', 'perp', 'geo_lines_relation_swapped')

    const nei = handVectorRelation({ u: [2, 3], v: [3, 2] }).answer
    expect(answers(nei)).toEqual(['neither'])
    named(nei, 'a', 'perp', 'geo_vector_perp_sign')
    named(nei, 'a', 'par', 'geo_lines_relation_swapped')
  })
})

describe('hand-worked figures on the plane', () => {
  it('Triangle A(0, 0), B(6, 0), C(2, 4): perimeter 6 + 4√2 + 2√5, area 12 (no half: 24)', () => {
    const f = handTriangleFigure({ a: [0, 0], b: [6, 0], c: [2, 4] }).answer
    expect(answers(f)).toEqual(['6 + 4√2 + 2√5', '12'])
    right(f, 'a', '6 + 4sqrt(2) + 2sqrt(5)')
    right(f, 'a', '2√5 + 6 + 4√2')
    right(f, 'b', '12')
    named(f, 'b', '24', 'geo_area_not_halved')
  })
})

describe('hand-worked quadrilateral classifications', () => {
  it('A(0, 0), B(4, 0), C(5, 3), D(1, 3): parallelogram (slopes 0 and 3, AB = 4)', () => {
    const qs = handClassify({ a: [0, 0], b: [4, 0], c: [5, 3], d: [1, 3], style: 'slopes' }).answer
    expect(answers(qs)).toEqual(['0', '3', 'parallelogram'])
    named(qs, 'a', 'undefined', 'geo_vertical_as_zero')
    named(qs, 'b', '1/3', 'geo_slope_inverted')
    named(qs, 'c', 'trapezoid', 'geo_coord_quad_one_pair')

    const ql = handClassify({ a: [0, 0], b: [4, 0], c: [5, 3], d: [1, 3], style: 'slopeAndLength' }).answer
    expect(answers(ql)).toEqual(['0', '4', 'parallelogram'])
  })

  it('A(0, 0), B(3, 4), C(−1, 7), D(−4, 3): square (AB slope 4/3, BC slope −3/4, all sides 5; rectangle/rhombus less specific)', () => {
    const qs = handClassify({ a: [0, 0], b: [3, 4], c: [-1, 7], d: [-4, 3], style: 'slopes' }).answer
    expect(answers(qs)).toEqual(['4/3', '-3/4', 'square'])
    named(qs, 'a', '3/4', 'geo_slope_inverted')
    named(qs, 'b', '-4/3', 'geo_slope_inverted')
    named(qs, 'c', 'rectangle', 'geo_coord_quad_less_specific')
    named(qs, 'c', 'rhombus', 'geo_coord_quad_less_specific')
    named(qs, 'c', 'parallelogram', 'geo_coord_quad_less_specific')

    const ql = handClassify({ a: [0, 0], b: [3, 4], c: [-1, 7], d: [-4, 3], style: 'slopeAndLength' }).answer
    expect(answers(ql)).toEqual(['4/3', '5', 'square'])
  })

  it('A(0, 0), B(5, 0), C(8, 4), D(3, 4): rhombus (all sides 5, slopes 0 and 4/3, no right angle)', () => {
    const qs = handClassify({ a: [0, 0], b: [5, 0], c: [8, 4], d: [3, 4], style: 'slopes' }).answer
    expect(answers(qs)).toEqual(['0', '4/3', 'rhombus'])
    named(qs, 'b', '3/4', 'geo_slope_inverted')
    named(qs, 'c', 'parallelogram', 'geo_coord_quad_less_specific')

    const ql = handClassify({ a: [0, 0], b: [5, 0], c: [8, 4], d: [3, 4], style: 'slopeAndLength' }).answer
    expect(answers(ql)).toEqual(['0', '5', 'rhombus'])
  })

  it('A(0, 0), B(6, 0), C(4, 3), D(1, 3): trapezoid (AB slope 0, BC slope −3/2; parallelogram checks only one pair)', () => {
    const qs = handClassify({ a: [0, 0], b: [6, 0], c: [4, 3], d: [1, 3], style: 'slopes' }).answer
    expect(answers(qs)).toEqual(['0', '-3/2', 'trapezoid'])
    named(qs, 'b', '-2/3', 'geo_slope_inverted')
    named(qs, 'c', 'parallelogram', 'geo_coord_quad_one_pair')
  })
})
