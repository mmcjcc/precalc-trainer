/** The lesson on sets of points and constructions: the kit's standard tests, every case worked by hand, and each type solved again. */
import { describe, expect, it } from 'vitest'
import { drawLesson } from '@/content/parts/define'
import { gradePart } from '@/content/parts/grade'
import { entriesFor, expectDraft, lessonContract, readNumbers, readPlain, readTuples, solveAgain } from '@/content/parts/testing'
import type { Part, PartsAnswer, PartsDraft } from '@/content/parts/types'
import { LOCI } from '.'
import { DEALT, nextDraft, openingDraft, STAGES, whichDraft, whyDraft } from './construct'
import { crossDraft, middleDraft, stripDraft } from './coordinate'
import { lineCircleDraft, twoCirclesDraft } from './count'
import { angleDraft, lineDraft, PLAIN, pointDraft, twoLinesDraft, twoPointsDraft } from './describe'
import { NAMES } from './steps'

const SWEEP = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.SWEEP === '1'

lessonContract(LOCI)

describe('glo.describe, by hand', () => {
  it('8 cm from a line', () => {
    const p = lineDraft(8, 'cm', { where: 'plane', how: 'exactly' })
    expectDraft(p, { a: 'two', b: '16' }, { a: { glo_one_line: 'one', glo_flat_in_space: 'tube', glo_inside_mixed: 'strip' }, b: { glo_one_side_only: '8' } })
    expectDraft(lineDraft(8, 'cm', { where: 'space', how: 'exactly' }), { a: 'tube', b: '16' }, { a: { glo_flat_in_space: 'two', glo_one_line: 'one' } })
    expectDraft(lineDraft(8, 'cm', { where: 'plane', how: 'at most' }), { a: 'strip', b: '16' }, { a: { glo_inside_mixed: 'two' } })
  })
  it('8 cm from a line, on one side', () => {
    expectDraft(lineDraft(8, 'cm', { where: 'plane', how: 'exactly' }, undefined, { name: 'Q', far: 20 }), { a: 'one', b: '12' }, { a: { glo_side_ignored: 'two' }, b: { glo_side_ignored: '28' } })
    expectDraft(lineDraft(8, 'cm', { where: 'plane', how: 'exactly' }, undefined, { name: 'Q', far: 5 }), { b: '3' }, { b: { glo_side_ignored: '13' } })
  })
  it('as far from one parallel line as from the other, 14 apart', () => {
    expectDraft(twoLinesDraft(14, 'cm', ['j', 'k'], 'lines'), { a: 'line', b: '7' }, { a: { glo_single_point: 'point', glo_flat_in_space: 'plane', glo_always_circle: 'circle' }, b: { glo_full_gap: '14' } })
    expectDraft(twoLinesDraft(14, 'cm', ['M', 'N'], 'planes'), { a: 'plane', b: '7' }, { a: { glo_flat_in_space: 'line' } })
    expectDraft(twoLinesDraft(14, 'cm', ['j', 'k'], 'on a line'), { a: 'point', b: '7' }, { a: { glo_room_ignored: 'line' } })
  })
  it('6 m from P', () => {
    expectDraft(pointDraft(6, 'm', 'P', { where: 'space', how: 'exactly' }), { a: 'sphere', b: '12' }, { a: { glo_flat_in_space: 'circle', glo_inside_mixed: 'ball' }, b: { glo_one_side_only: '6' } })
    expectDraft(pointDraft(6, 'm', 'P', { where: 'plane', how: 'exactly' }), { a: 'circle', b: '12' }, { a: { glo_flat_in_space: 'sphere', glo_inside_mixed: 'disk' } })
    expectDraft(pointDraft(6, 'm', 'P', { where: 'plane', how: 'at most' }), { a: 'disk', b: '12' }, { a: { glo_flat_in_space: 'ball', glo_inside_mixed: 'circle' } })
  })
  it('as far from the middle as one end is', () => {
    expectDraft(twoPointsDraft(20, 'cm', ['A', 'B'], 'around'), { a: 'circle', b: '10' }, { a: { glo_which_distance: 'line', glo_flat_in_space: 'plane' }, b: { glo_full_gap: '20' } })
    expectDraft(twoLinesDraft(14, 'cm', ['j', 'k'], 'around'), { a: 'circle', b: '7' }, { a: { glo_which_distance: 'point', glo_flat_in_space: 'plane' }, b: { glo_full_gap: '14' } })
    expectDraft(angleDraft(70, 12, 'cm', ['A', 'B', 'C'], 'around'), { a: 'circle', b: '6' }, { a: { glo_which_distance: 'ray' }, b: { glo_full_gap: '12' } })
  })
  it('as far from A as from B, AB = 20', () => {
    expectDraft(twoPointsDraft(20, 'cm', ['A', 'B'], 'plane'), { a: 'line', b: '10' }, { a: { glo_single_point: 'point', glo_flat_in_space: 'plane', glo_always_circle: 'circle' }, b: { glo_full_gap: '20' } })
    expectDraft(twoPointsDraft(20, 'cm', ['A', 'B'], 'space'), { a: 'plane', b: '10' }, { a: { glo_flat_in_space: 'line' } })
    expectDraft(twoPointsDraft(20, 'cm', ['A', 'B'], 'segment'), { a: 'point', b: '10' }, { a: { glo_room_ignored: 'line' } })
  })
  it('an angle of 70°, its sides, and the points A and C 12 cm apart', () => {
    expectDraft(angleDraft(70, 12, 'cm', ['A', 'B', 'C'], 'sides'), { a: 'ray', b: '35' }, { a: { glo_points_for_sides: 'line', glo_always_circle: 'circle' }, b: { glo_full_gap: '70' } })
    expectDraft(angleDraft(70, 12, 'cm', ['A', 'B', 'C'], 'points'), { a: 'line', b: '6' }, { a: { glo_points_for_sides: 'ray', glo_single_point: 'point' }, b: { glo_full_gap: '12' } })
    expectDraft(angleDraft(70, 12, 'cm', ['A', 'B', 'C'], 'segment'), { a: 'point', b: '6' }, { a: { glo_points_for_sides: 'ray', glo_room_ignored: 'line' } })
  })
})

describe('glo.count, by hand', () => {
  it.each([
    [8, 'two', 'two', 'four', { glo_crossing_as_one: 'one' }, { glo_crossing_as_one: 'one' }, { glo_one_line: 'two' }],
    [7, 'two', 'one', 'three', { glo_crossing_as_one: 'one' }, { glo_tangent_as_two: 'two' }, { glo_tangent_as_two: 'four', glo_one_line: 'two' }],
    [3, 'one', 'none', 'one', { glo_tangent_as_two: 'two' }, { glo_always_cross: 'two' }, { glo_tangent_as_two: 'two', glo_always_cross: 'four' }],
    [5, 'two', 'none', 'two', { glo_crossing_as_one: 'one' }, { glo_always_cross: 'two' }, { glo_crossing_as_one: 'one', glo_always_cross: 'four' }],
    [2, 'none', 'none', 'none', { glo_always_cross: 'two' }, { glo_always_cross: 'two' }, { glo_always_cross: 'four' }],
  ] as const)('p = 5, d = 2, r = %i', (r, a, b, c, near, far, all) => expectDraft(lineCircleDraft(5, 2, r, 'cm', 'P'), { a, b, c }, { a: near, b: far, c: all }))

  it.each([
    [10, 12, 4, 'two', { glo_crossing_as_one: 'one', glo_circles_misread: 'none' }],
    [12, 4, 5, 'none', { glo_always_cross: 'two', glo_circles_misread: 'one' }],
    [10, 7, 3, 'one', { glo_tangent_as_two: 'two', glo_circles_misread: 'none' }],
    [10, 15, 3, 'none', { glo_inside_missed: 'two', glo_circles_misread: 'one' }],
    [10, 12, 2, 'one', { glo_inside_missed: 'two', glo_circles_misread: 'none' }],
  ] as const)('A and B %i apart, radii %i and %i', (c, r, s, a, slips) => expectDraft(twoCirclesDraft(c, r, s, 'cm', ['A', 'B']), { a }, { a: slips }))
})

describe('glo.coordinate, by hand', () => {
  it('3 units from x = 4', () => expectDraft(stripDraft({ of: 'x', at: 4 }, 3), { a: 'x = 1', b: 'x = 7' }, { a: { glo_from_axis: 'x = -3', glo_line_letter: 'y = 1' }, b: { glo_from_axis: 'x = 3', glo_line_letter: 'y = 7' } }))
  it('2 units from y = −1', () => expectDraft(stripDraft({ of: 'y', at: -1 }, 2), { a: 'y = -3', b: 'y = 1' }, { a: { glo_from_axis: 'y = -2' }, b: { glo_from_axis: 'y = 2' } }))
  it('midway between y = −2 and y = 8', () => {
    const p = middleDraft('y', -2, 8)
    expectDraft(p, { a: 'y = 3' }, { a: { geo_midpoint_subtracted: 'y = 5', glo_sum_not_halved: 'y = 6', glo_line_letter: 'x = 3' } })
    expectDraft(p, {}, { a: { geo_midpoint_subtracted: 'y = -5' } })
  })
  it('5 units from P(1, −3), on x = 4', () =>
    expectDraft(crossDraft('P', [1, -3], 5, { of: 'x', at: 4 }), { a: '(4, 1)', b: '(4, -7)' }, { a: { glo_from_axis: '(4, 3)', glo_radius_straight_up: '(4, 2)', geo_distance_not_squared: '(4, -1)' }, b: { glo_from_axis: '(4, -3)', glo_radius_straight_up: '(4, -8)', geo_distance_not_squared: '(4, -5)' } }))
  it('5 units from P(6, 2), on x = 3', () => expectDraft(crossDraft('P', [6, 2], 5, { of: 'x', at: 3 }), { a: '(3, 6)', b: '(3, -2)' }, { a: { glo_from_axis: '(3, 4)', glo_radius_straight_up: '(3, 7)' }, b: { glo_from_axis: '(3, -4)', glo_radius_straight_up: '(3, -3)' } }))
  it('10 units from P(−2, 1), on y = −7: right, then left', () =>
    expectDraft(crossDraft('P', [-2, 1], 10, { of: 'y', at: -7 }), { a: '(4, -7)', b: '(-8, -7)' }, { a: { glo_radius_straight_up: '(8, -7)', geo_distance_not_squared: '(0, -7)' }, b: { glo_radius_straight_up: '(-12, -7)' } }))
})

describe('glo.construct, by hand', () => {
  it('AB = 18: the opening for the perpendicular bisector', () => {
    expectDraft(openingDraft(18, 'cm', 'segment', NAMES), { a: '9' }, { a: { glo_full_gap: '18' } })
    expectDraft(openingDraft(18, 'cm', 'line', NAMES), { a: '9' }, { a: { glo_full_gap: '18' } })
  })
  it('the next step', () => {
    for (const stage of STAGES) expectDraft(nextDraft(stage, NAMES), { a: 'p' }, { a: { glo_opening_changed: 'q', ...(['bisect angle', 'through off', 'through on', 'tangent'].includes(stage) ? { glo_construction_swapped: 'r' } : { glo_wrong_center: 'r' }) } })
    expect(choiceText(nextDraft('bisect angle', NAMES), 'p')).toBe('Draw an arc from $D$ and one from $E$, both with the same opening')
    expect(choiceText(nextDraft('bisect angle', NAMES), 'q')).toBe('Draw an arc from $D$ and one from $E$, each with its own opening')
  })
  it('the finished bisector of an angle: △BDF ≅ △BEF by SSS', () => {
    const p = whyDraft('angle halves', NAMES)
    expectDraft(p, { a: 'p', b: 'SSS' }, { a: { geo_vertices_out_of_order: 'q', glo_wrong_pair: 'r' }, b: { glo_wrong_congruence: 'SAS' } })
    expect(choiceText(p, 'p')).toBe('$\\triangle BDF \\cong \\triangle BEF$')
  })
  it('AM = BM on a perpendicular bisector: △CAM ≅ △CBM by SAS', () => {
    const p = whyDraft('segment middle', { ...NAMES, pair: ['C', 'D'] })
    expectDraft(p, { a: 'p', b: 'SAS' }, { b: { glo_wrong_congruence: 'SSS' } })
    expect(choiceText(p, 'p')).toBe('$\\triangle CAM \\cong \\triangle CBM$')
  })
  it('two pairs of arcs from the ends of a segment', () => expectDraft(whichDraft('segment bisector', 'parallel', NAMES), { a: 'segment bisector' }, { a: { glo_construction_swapped: 'angle bisector' } }))
})

type Choice = Extract<Part, { kind: 'choice' }>
function choiceText(p: PartsDraft, id: string): string {
  return (p.parts[0] as Choice).choices.find((c) => c.id === id)!.text
}

// --- solved again from the printed words, on real points --------------------------------------------------------------

type P3 = readonly [number, number, number]
type P2 = readonly [number, number]
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9
const far3 = (p: P3, q: P3): number => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
const far = (p: P2, q: P2): number => Math.hypot(p[0] - q[0], p[1] - q[1])
/** Distance from a point of the page to the ray from the origin through q. */
function toRay(p: P2, q: P2): number {
  const along = (p[0] * q[0] + p[1] * q[1]) / Math.hypot(...q)
  return along < 0 ? Math.hypot(...p) : Math.abs(p[0] * q[1] - p[1] * q[0]) / Math.hypot(...q)
}
const STEPS = [-2, -1, -0.6, -0.5, 0, 0.5, 0.6, 0.8, 1, 2]
const PROBES: P3[] = STEPS.flatMap((x) => STEPS.flatMap((y) => STEPS.map((z): P3 => [x, y, z])))

/** What each set in the choices contains, read from its words. The given thing has size 1, or lies 1 on either side of the x-axis. */
const POINT_SETS: [RegExp, (p: P3) => boolean][] = [
  [/^A circle with center \w$/, (p) => p[2] === 0 && near(Math.hypot(...p), 1)],
  [/^A circle with center \w and its inside$/, (p) => p[2] === 0 && Math.hypot(...p) < 1 + 1e-9],
  [/^A sphere with center \w$/, (p) => near(Math.hypot(...p), 1)],
  [/^A sphere with center \w and its inside$/, (p) => Math.hypot(...p) < 1 + 1e-9],
]
const LINE_SETS: [RegExp, (p: P3) => boolean][] = [
  [/^One line parallel to ℓ/, (p) => p[2] === 0 && p[1] === 1],
  [/^Two lines parallel to ℓ/, (p) => p[2] === 0 && Math.abs(p[1]) === 1],
  [/^A flat strip/, (p) => p[2] === 0 && Math.abs(p[1]) <= 1],
  [/^A round tube/, (p) => near(Math.hypot(p[1], p[2]), 1)],
]
const PAIR_SETS: [RegExp, (p: P3) => boolean][] = [
  [/^Only the midpoint/, (p) => p.every((v) => v === 0)],
  [/^The line perpendicular/, (p) => p[0] === 0 && p[2] === 0],
  [/^The plane perpendicular/, (p) => p[0] === 0],
  [/^The circle that has/, (p) => p[2] === 0 && near(Math.hypot(...p), 1)],
]
// The two lines are y = 1 and y = −1 in the plane z = 0, the planes are y = 1 and y = −1, and t is the y-axis.
const GAP_SETS: [RegExp, (p: P3) => boolean][] = [
  [/^One point, midway/, (p) => p.every((v) => v === 0)],
  [/^One line, midway/, (p) => p[1] === 0 && p[2] === 0],
  [/^One plane, midway/, (p) => p[1] === 0],
  [/^One circle, touching/, (p) => p[2] === 0 && near(Math.hypot(...p), 1)],
]

const choicesOf = (part: Part): { id: string; text: string }[] => (part as Choice).choices.map((c) => ({ id: c.id, text: readPlain(c.text) }))
/** The one choice whose set holds exactly the probes that fit. */
function theSet<T>(part: Part, sets: readonly [RegExp, (p: T) => boolean][], probes: readonly T[], fits: (p: T) => boolean): string {
  const right = choicesOf(part).filter(({ text }) => {
    const holds = sets.find(([words]) => words.test(text))![1]
    return probes.every((p) => holds(p) === fits(p))
  })
  expect(right.map((c) => c.text), readPlain(part.ask!)).toHaveLength(1)
  return right[0]!.id
}

solveAgain(LOCI, 'glo.describe', (p) => {
  const text = readPlain(p.prompt)
  const [n, m] = readNumbers(p.prompt) as [number, number]
  const [a, b] = p.parts as [Part, Part]
  const flat = /\bplane\b(?!s)|\bflat\b/.test(text) && !/in space|up and down/.test(text)
  if (/exactly|at most/.test(text)) {
    const close = (v: number): boolean => (/at most/.test(text) ? v < 1 + 1e-9 : near(v, 1))
    const here = (q: P3): boolean => !flat || q[2] === 0
    if (!/ℓ/.test(text)) {
      const fits = (q: P3): boolean => here(q) && close(Math.hypot(...q))
      const all = PROBES.filter(fits)
      return { a: theSet(a, POINT_SETS, PROBES, fits), b: n * Math.max(...all.map((q) => far3(q, [-q[0], -q[1], -q[2]]))) }
    }
    const oneSide = /on the same side|on the side where/.test(text)
    const [d, q] = oneSide ? [m, n] : [n, 0]
    const fits = (v: P3): boolean => here(v) && close(Math.hypot(v[1], v[2])) && (!oneSide || v[1] > 0)
    const heights = PROBES.filter(fits).map((v) => v[1])
    const gap = oneSide ? Math.min(...heights.map((h) => Math.abs(q - h * d))) : (Math.max(...heights) - Math.min(...heights)) * d
    return { a: theSet(a, LINE_SETS, PROBES, fits), b: gap }
  }
  if (/∠|village/.test(text)) {
    const [theta, c] = [n, m]
    const A: P2 = [2 * Math.cos((theta * Math.PI) / 180), 2 * Math.sin((theta * Math.PI) / 180)]
    const C: P2 = [3, 0]
    const M: P2 = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2]
    const [half, r] = [(theta * Math.PI) / 360, far(A, C) / 2]
    const t = [0.3, 0.7, 1.1, 1.9]
    const ray = t.map((v): P2 => [v * Math.cos(half), v * Math.sin(half)])
    const perp = [...t, ...t.map((v) => -v)].map((v): P2 => [M[0] - v * (C[1] - A[1]), M[1] + v * (C[0] - A[0])])
    const rim = [0, 50, 100, 170, 260, 300].map((deg): P2 => [M[0] + r * Math.cos(deg), M[1] + r * Math.sin(deg)])
    const probes = [M, ...ray, ...perp, ...rim, [A[0] * 0.25 + C[0] * 0.75, A[1] * 0.25 + C[1] * 0.75] as P2]
    const same = (u: number, v: number): boolean => near(u, v)
    const inside = (q: P2): boolean => q[1] > 0 && A[0] * q[1] - A[1] * q[0] < 0
    const sets: [RegExp, (q: P2) => boolean][] = [
      [/^The ray that cuts/, (q) => near(q[0] * Math.sin(half) - q[1] * Math.cos(half), 0) && q[0] * Math.cos(half) + q[1] * Math.sin(half) > 0],
      [/^The line perpendicular/, (q) => near((q[0] - M[0]) * (C[0] - A[0]) + (q[1] - M[1]) * (C[1] - A[1]), 0)],
      [/^Only the midpoint/, (q) => near(far(q, M), 0)],
      [/^The circle that has/, (q) => near(far(q, M), r)],
    ]
    if (/from side|from road/.test(text)) return { a: theSet(a, sets, probes, (q) => inside(q) && same(toRay(q, A), toRay(q, C))), b: theta - theta / 2 }
    if (/as far from M as/.test(text)) return { a: theSet(a, sets, probes, (q) => near(far(q, M), far(A, M))), b: far(M, A) * (c / far(A, C)) }
    const on = (q: P2): boolean => !/segment/.test(text) || near(far(q, A) + far(q, C), 2 * r)
    const fits = (q: P2): boolean => on(q) && same(far(q, A), far(q, C))
    return { a: theSet(a, sets, probes, fits), b: Math.min(...probes.filter(fits).map((q) => far(q, A))) * (c / far(A, C)) }
  }
  // T is midway between the lines, M between the points; the rule measures from there alone.
  if (/as far from [TM] as/.test(text)) {
    expect(flat, text).toBe(true)
    expect(text).toMatch(/midway between them|midpoint of segment/)
    const fits = (q: P3): boolean => q[2] === 0 && near(Math.hypot(...q), 1)
    return { a: theSet(a, /parallel/.test(text) ? GAP_SETS : PAIR_SETS, PROBES, fits), b: Math.max(...PROBES.filter(fits).map((q) => Math.abs(q[1]))) * (n / 2) }
  }
  if (/parallel/.test(text)) {
    const planes = /Planes|floor/.test(text)
    const onT = /line t\b/i.test(text)
    const to = (q: P3, y: number): number => (planes ? Math.abs(q[1] - y) : Math.hypot(q[1] - y, q[2]))
    const fits = (q: P3): boolean => near(to(q, 1), to(q, -1)) && (planes || q[2] === 0) && (!onT || (q[0] === 0 && q[2] === 0))
    expect(planes || onT || flat, text).toBe(true)
    return { a: theSet(a, GAP_SETS, PROBES, fits), b: to(PROBES.find(fits)!, 1) * (n / 2) }
  }
  const [A, B]: P3[] = [[-1, 0, 0], [1, 0, 0]] as const
  const segment = /segment/.test(text)
  expect(segment || flat || /in space/.test(text), text).toBe(true)
  const fits = (q: P3): boolean => near(far3(q, A!), far3(q, B!)) && (!flat || q[2] === 0) && (!segment || (near(far3(q, A!) + far3(q, B!), 2)))
  void b
  return { a: theSet(a, PAIR_SETS, PROBES, fits), b: Math.min(...PROBES.filter(fits).map((q) => far3(q, A!))) * (n / 2) }
})

const COUNT = ['none', 'one', 'two', 'three', 'four']
/** How many numbers have this square. */
const roots = (square: number): number => (square > 1e-9 ? 2 : square > -1e-9 ? 1 : 0)

solveAgain(LOCI, 'glo.count', (p) => {
  const [x, y, z] = readNumbers(p.prompt) as [number, number, number]
  if (/ℓ/.test(readPlain(p.prompt))) {
    // ℓ is the x-axis and P is (0, x): put y = ±d into the circle around P.
    const [closer, farther] = [y, -y].map((h) => roots(z * z - (h - x) ** 2)) as [number, number]
    return { a: COUNT[closer]!, b: COUNT[farther]!, c: COUNT[closer + farther]! }
  }
  // A is (0, 0) and B is (x, 0): subtract the equations of the circles to find the first coordinate they share.
  const across = (x * x + y * y - z * z) / (2 * x)
  return { a: COUNT[roots(y * y - across * across)]! }
})

const GRID = Array.from({ length: 41 }, (_, i) => i - 20)

solveAgain(LOCI, 'glo.coordinate', (p) => {
  const text = readPlain(p.prompt)
  const lines = [...text.matchAll(/line ([xy]) = (-?\d+)/g)].map((m) => ({ of: m[1]!, at: Number(m[2]) }))
  const [first, second] = lines
  if (second) return { a: `${first!.of} = ${GRID.find((v) => Math.abs(v - first!.at) === Math.abs(v - second.at))}` }
  const d = Number(/exactly (\d+) units/.exec(text)![1])
  const [centre] = readTuples(p.prompt) as [number, number][]
  if (!centre) {
    const both = GRID.filter((v) => Math.abs(v - first!.at) === d)
    return { a: `${first!.of} = ${both[0]}`, b: `${first!.of} = ${both[1]}` }
  }
  const onLine = GRID.map((v): [number, number] => (first!.of === 'x' ? [first!.at, v] : [v, first!.at])).filter((q) => near(far(q, centre), d))
  expect(onLine).toHaveLength(2)
  return { a: onLine[1]!, b: onLine[0]! }
})

// --- constructions, carried out with numbers ----------------------------------------------------------------------------

const pol = (o: P2, r: number, deg: number): P2 => [o[0] + r * Math.cos((deg * Math.PI) / 180), o[1] + r * Math.sin((deg * Math.PI) / 180)]
const angleAt = (v: P2, p: P2, q: P2): number => Math.acos(((p[0] - v[0]) * (q[0] - v[0]) + (p[1] - v[1]) * (q[1] - v[1])) / (far(v, p) * far(v, q)))
/** Where two circles cross, in two different points; nothing when they only touch or miss. */
function crossings(a: P2, r: number, b: P2, s: number): P2[] {
  const c = far(a, b)
  if (c < 1e-9) return []
  const x = (c * c + r * r - s * s) / (2 * c)
  const h2 = r * r - x * x
  if (h2 < 1e-9) return []
  const [ux, uy] = [(b[0] - a[0]) / c, (b[1] - a[1]) / c]
  return [1, -1].map((k): P2 => [a[0] + ux * x - k * uy * Math.sqrt(h2), a[1] + uy * x + k * ux * Math.sqrt(h2)])
}

/** For the points the prompt names, and a test of whether arcs from these centers with these openings finish the job. */
interface Bench {
  at: Record<string, P2>
  /** The opening in the compass now. */
  held: number
  works: (centers: string[], opening: (i: number) => number, words: string) => boolean
}

function bench(text: string): Bench {
  const names = (re: RegExp): string[] => re.exec(text)!.slice(1)
  const pairMeets = (at: Record<string, P2>, good: (q: P2) => boolean) => (centers: string[], opening: (i: number) => number): boolean => {
    if (centers.length !== 2) return false
    const met = crossings(at[centers[0]!]!, opening(0), at[centers[1]!]!, opening(1))
    return met.length > 0 && met.some(good)
  }
  if (/^You are bisecting/.test(text)) {
    const [A, B, C, D, E] = names(/∠(\w)(\w)(\w)\..* at (\w) and side \w+ at (\w)/) as [string, string, string, string, string]
    const at = { [B]: [0, 0], [A]: pol([0, 0], 4.1, 64), [C]: [3.2, 0], [D]: pol([0, 0], 2, 64), [E]: [2, 0] } as Record<string, P2>
    return { at, held: 2, works: pairMeets(at, (q) => near(angleAt(at[B]!, q, at[A]!), angleAt(at[B]!, q, at[C]!))) }
  }
  if (/perpendicular bisector/.test(text)) {
    const [A, B, F] = names(/bisector of (\w)(\w)\..* at (\w)/) as [string, string, string]
    const at = { [A]: [0, 0], [B]: [5, 0], [F]: [3.4, 0] } as Record<string, P2>
    return { at, held: 3.4, works: ([c], opening) => { const met = crossings(at[A]!, 3.4, at[c!]!, opening(0)); return met.length === 2 && met.every((q) => near(far(q, at[A]!), far(q, at[B]!))) } }
  }
  if (/equilateral/.test(text)) {
    const [P, A, B] = names(/^Point (\w).* at (\w) and (\w)\./) as [string, string, string]
    expect(text).toContain(`Segment ${P}${A} is going to be one side`)
    const at = { [P]: [0, 0], [A]: [-1.5, 0], [B]: [1.5, 0] } as Record<string, P2>
    return { at, held: 1.5, works: pairMeets(at, (q) => near(far(q, at[P]!), 1.5) && near(far(q, at[A]!), 1.5)) }
  }
  if (/is on line ℓ|the tangent/.test(text)) {
    const [P, A, B] = (/tangent/.test(text) ? names(/tangent at point (\w).* at (\w) and (\w)/) : names(/^Point (\w).* at (\w) and (\w)/)) as [string, string, string]
    const at = { [P]: [0, 0], [A]: [-1.5, 0], [B]: [1.5, 0] } as Record<string, P2>
    return { at, held: 1.5, works: pairMeets(at, (q) => near(q[0], 0)) }
  }
  if (/is not on line ℓ/.test(text)) {
    const [P, A, B] = names(/^Point (\w).* at (\w) and (\w)/) as [string, string, string]
    const at = { [P]: [0, 2], [A]: [-2.1, 0], [B]: [2.1, 0] } as Record<string, P2>
    return { at, held: 2.9, works: pairMeets(at, (q) => near(q[0], 0) && q[1] < 0) }
  }
  if (/copying segment/.test(text)) {
    const [A, B, Q] = names(/segment (\w)(\w) onto a ray that starts at (\w)/) as [string, string, string]
    const at = { [A]: [0.4, 2], [B]: [3.4, 2], [Q]: [0, 0] } as Record<string, P2>
    const works: Bench['works'] = ([c], opening) => {
      const [o, r] = [at[c!]!, opening(0)]
      const reach = r * r - o[1] * o[1]
      return reach >= 0 && [1, -1].map((k) => o[0] + k * Math.sqrt(reach)).some((x) => near(x, 3))
    }
    return { at, held: 3, works }
  }
  if (/copying △|copying (?:\w{3}), which/.test(text)) {
    const [A, B, C, D, E] = names(/copying \W*(\w)(\w)(\w), .* segment (\w)(\w) with/) as [string, string, string, string, string]
    const at = { [A]: [0, 0], [B]: [3, 0], [C]: [1, 2], [D]: [5, 0], [E]: [8, 0] } as Record<string, P2>
    return { at, held: 3, works: pairMeets(at, (q) => near(far(q, at[D]!), far(at[A]!, at[C]!)) && near(far(q, at[E]!), far(at[B]!, at[C]!))) }
  }
  // Copying an angle, alone or for a parallel: old vertex, its two crossings, new vertex, and the crossing on the new arc.
  const theta = 52
  const second = /two arcs with one opening/.test(text)
  const parallel = /parallel to ℓ/.test(text)
  const [V, D, E, W, R] = parallel
    ? (second ? names(/line through (\w) that is parallel.* from (\w) crosses ℓ at (\w) and line \w+ at (\w),.* crosses line \w+ at (\w)/) : [...names(/line through (\w) that is parallel.* crosses ℓ at (\w), and an arc from \w that crosses ℓ at (\w) and line \w+ at (\w)/), '']).map((_, i, all) => [all[1]!, all[2]!, all[3]!, all[0]!, all[4]!][i]!)
    : second
      ? names(/∠\w(\w)\w onto.* crosses the sides at (\w) and (\w), and the arc from (\w) crosses the new ray at (\w)/)
      : [...names(/∠\w(\w)\w\..* crosses the sides at (\w) and (\w), and a new ray that starts at (\w)/), '']
  const o: P2 = [0, 0]
  const w: P2 = parallel ? pol(o, 2.5, theta) : [6, 0]
  const at = { [V!]: o, [D!]: pol(o, 1.4, 0), [E!]: pol(o, 1.4, theta), [W!]: w, ...(R ? { [R]: parallel ? pol(w, 1.4, theta) : pol(w, 1.4, 0) } : {}) } as Record<string, P2>
  const works: Bench['works'] = ([c], opening) => {
    if (!second) return c === W && near(opening(0), 1.4)
    // The new angle has to be as wide as the old one.
    return crossings(w, 1.4, at[c!]!, opening(0)).some((q) => near(angleAt(w, q, at[R!]!), (theta * Math.PI) / 180))
  }
  return { at, held: 1.4, works }
}

/** The step in a choice: which centers, and which opening for each. */
function nextStep(text: string, words: { id: string; text: string }[]): string {
  const b = bench(text)
  const good = words.filter(({ text: say }) => {
    const centers = /^Draw an arc from (\w) and one from (\w)|draw an arc from (\w) and one from (\w)|draw an arc from (\w)/.exec(say)!.slice(1).filter(Boolean)
    const set = /Change the opening to (\w)(\w)/.exec(say)
    // A triangle needs its own two lengths; everywhere else "its own opening" is any two that differ.
    const triangle = /(\w)(\w)(\w), which has three sides/.exec(text)
    const own = triangle ? [far(b.at[triangle[1]!]!, b.at[triangle[3]!]!), far(b.at[triangle[2]!]!, b.at[triangle[3]!]!)] : [b.held + 0.9, b.held + 0.4]
    const opening = (i: number): number =>
      set ? far(b.at[set[1]!]!, b.at[set[2]!]!) : /each with its own/.test(say) ? own[i]! : /both with the same/.test(say) ? own[0]! : /^Change/.test(say) ? b.held + 0.7 : b.held
    return b.works(centers, opening, say)
  })
  expect(good.map((c) => c.text), text).toHaveLength(1)
  return good[0]!.id
}

/** The picture of a finished construction with numbers in it, from the words of the problem. */
function proofPoints(text: string): Record<string, P2> {
  const names = (re: RegExp): string[] => re.exec(text)!.slice(1)
  if (/^Ray/.test(text)) {
    const [B, F, D, E] = names(/^Ray (\w)(\w) .* at (\w) and (\w), and/) as [string, string, string, string]
    const [d, e] = [pol([0, 0], 2, 64), [2, 0] as P2]
    return { [B]: [0, 0], [D]: d, [E]: e, [F]: crossings(d, 2.6, e, 2.6).sort((p, q) => far(q, [0, 0]) - far(p, [0, 0]))[0]! }
  }
  if (/perpendicular bisector/.test(text)) {
    const [C, D, A, B] = names(/^Line (\w)(\w) .* bisector of (\w)(\w)/) as [string, string, string, string]
    const [c, d] = crossings([-2, 0], 3.1, [2, 0], 3.1) as [P2, P2]
    return { [A]: [-2, 0], [B]: [2, 0], [C]: c, [D]: d, M: [0, 0] }
  }
  if (/was copied/.test(text)) {
    const [B, Q, R, D, E, S] = names(/arcs from (\w) and (\w) were.* from (\w) was drawn with the opening (\w)(\w), .* at (\w)\.$/) as [string, string, string, string, string, string]
    return { [B]: [0, 0], [D]: [2, 0], [E]: pol([0, 0], 2, 48), [Q]: [7, 1], [R]: pol([7, 1], 2, 20), [S]: pol([7, 1], 2, 68) }
  }
  const [P, Q, A, B] = names(/^Line (\w)(\w) .* crosses ℓ at (\w) and (\w),/) as [string, string, string, string]
  return { [P]: [0, 2], [Q]: [0, -1.7], [A]: [-2.1, 0], [B]: [2.1, 0], M: [0, 0] }
}

/** The only statement that is true of the picture and pairs the two parts asked about. */
function theTriangles(prompt: string, part: Part): string {
  const at = proofPoints(prompt)
  const goal = part.ask!
  const angles = [...goal.matchAll(/∠(\w)(\w)(\w)/g)].map((m) => m.slice(1))
  const sides = [.../\$(\w)(\w) = (\w)(\w)\$/.exec(goal) ?? []].slice(1)
  const [one, two] = angles.length === 2 ? angles : [sides.slice(0, 2), sides.slice(2)]
  const good = (part as Choice).choices.filter(({ text }) => {
    const [s, t] = [...text.matchAll(/triangle (\w)(\w)(\w)/g)].map((m) => m.slice(1)) as [string[], string[]]
    const congruent = [[0, 1], [1, 2], [0, 2]].every(([i, j]) => near(far(at[s[i!]!]!, at[s[j!]!]!), far(at[t[i!]!]!, at[t[j!]!]!)))
    if (!congruent || !one!.every((v) => s.includes(v))) return false
    const image = one!.map((v) => t[s.indexOf(v)]!).join('')
    return image === two!.join('') || image === [...two!].reverse().join('')
  })
  expect(good, prompt).toHaveLength(1)
  return good[0]!.id
}

const START: [RegExp, string][] = [
  [/^Segment/, 'segment bisector'],
  [/^Two rays from/, 'angle bisector'],
  [/^Line ℓ with point \w on it/, 'through on'],
  [/^Line ℓ and a point \w that is not on it/, 'through off'],
  [/^On the left, two rays.*On the right, a ray/, 'copied angle'],
  [/^Line ℓ and a slanted line/, 'parallel'],
]

solveAgain(LOCI, 'glo.construct', (p) => {
  const text = readPlain(p.prompt.replace(/\\triangle /g, ''))
  const [a] = p.parts as [Part]
  const seen = p.figures![0]!
  if (/^What was constructed/.test(a.ask!)) return { a: START.find(([words]) => words.test(seen.kind === 'drawing' ? seen.spec.ariaLabel : ''))![1] }
  if (/^Which step/.test(a.ask!)) return { a: nextStep(text, choicesOf(a)) }
  if (a.kind === 'exact') {
    // The smallest opening, in half units, at which the two circles share two points.
    const [c] = readNumbers(p.prompt) as [number]
    let r = 0
    while (crossings([0, 0], (r + 1) / 2, [c, 0], (r + 1) / 2).length < 2) r++
    return { a: r / 2 }
  }
  // Is an angle known already? Then two sides and the angle between them; else only lengths, and there are three pairs.
  return { a: theTriangles(text, a), b: /already been shown that ∠/.test(text) ? 'SAS' : 'SSS' }
})

// --- what she sees ----------------------------------------------------------------------------------------------------------

/** Every test here looks at the same problems, so each is drawn once. */
const DRAWN = new Map<string, PartsAnswer[]>()
const answersOf = (id: string, seeds: number): PartsAnswer[] => {
  const t = LOCI.templates.find((x) => x.id === id)!
  const have = DRAWN.get(id) ?? []
  DRAWN.set(id, have)
  while (have.length < seeds) have.push(drawLesson(t, LOCI, have.length + 5001).drawn!.answer)
  return have.slice(0, seeds)
}
/** A choice text without the names of its points and lines. */
const shape = (text: string): string => readPlain(text).replace(/\b[A-Za-zℓ]\b|\b[A-Z]{2,3}\b/g, '_')

describe('what she sees', () => {
  it('has no set that is right whenever it is offered', () => {
    const offered = new Map<string, { times: number; right: number }>()
    for (const { parts } of answersOf('glo.describe', SWEEP ? 400 : 160)) {
      for (const c of choicesOf(parts[0]!)) {
        const had = offered.get(shape(c.text)) ?? { times: 0, right: 0 }
        offered.set(shape(c.text), { times: had.times + 1, right: had.right + (c.id === parts[0]!.answer ? 1 : 0) })
      }
    }
    for (const [text, { times, right }] of offered) {
      expect(right / times, text).toBeLessThan(0.75)
      expect(right, `${text}: right in ${right} of ${times}`).toBeGreaterThan(0)
    }
  })
  it('keeps and changes the opening in turn, when that is the question', () => {
    const steps = answersOf('glo.construct', SWEEP ? 600 : 240).filter((x) => /^Which step/.test(x.parts[0]!.ask!)).map((x) => choicesOf(x.parts[0]!).find((c) => c.id === x.parts[0]!.answer)!.text)
    const share = (re: RegExp): number => steps.filter((s) => re.test(s)).length / steps.length
    expect(share(/^Keep/)).toBeGreaterThan(0.15)
    expect(share(/^Keep/)).toBeLessThan(0.6)
    expect(share(/^Change/)).toBeGreaterThan(0.15)
  })
  it('offers every construction beside the one it is mixed up with', () => {
    for (const { parts } of answersOf('glo.construct', 30).filter((x) => /^What was/.test(x.parts[0]!.ask!))) {
      const ids = choicesOf(parts[0]!).map((c) => c.id)
      for (const [x, y] of [['segment bisector', 'angle bisector'], ['through on', 'through off'], ['copied angle', 'parallel']]) expect(ids.includes(x!)).toBe(ids.includes(y!))
    }
  })
  it('takes an equation, a point and a length as she may write them', () => {
    const [left] = stripDraft({ of: 'x', at: 4 }, 3).parts
    for (const typed of ['x=1', '1 = x', 'x - 1 = 0']) expect(gradePart(left!, entriesFor(left!, typed)).verdict, typed).toBe('correct')
    const [upper] = crossDraft('P', [1, -3], 5, { of: 'x', at: 4 }).parts
    expect(gradePart(upper!, entriesFor(upper!, '4, 1')).verdict).toBe('correct')
    const [, across] = lineDraft(8, 'cm', { where: 'plane', how: 'exactly' }).parts
    expect(gradePart(across!, entriesFor(across!, '16 cm')).verdict).toBe('correct')
  })
})

// --- what an independent checker found --------------------------------------------------------------------------------

const noteOf = (p: PartsDraft, i = 0): string => p.parts[i]!.wrongNote!
const witnessOf = (p: PartsDraft, answer: string, i = 0): string => p.parts[i]!.traps!.find((t) => t.answer === answer)!.witness!
const revealOf = (p: PartsDraft): string => p.parts.flatMap((x) => x.reveal).join(' ')
const PLANE = { where: 'plane', how: 'exactly' } as const

describe('what a checker found', () => {
  it('names the right triangles in another order than the angles that are printed', () => {
    const proofs = answersOf('glo.construct', SWEEP ? 600 : 240).filter((x) => /^Which statement/.test(x.parts[0]!.ask!))
    expect(proofs.length).toBeGreaterThan(15)
    for (const { prompt, parts } of proofs) {
      const seen = readPlain(`${prompt} ${parts[0]!.ask}`)
      const bare = seen.replace(/∠/g, '')
      const angles = [...seen.matchAll(/∠(\w{3})/g)].map((m) => m[1]!)
      for (const c of (parts[0] as Choice).choices) {
        const names = [...c.text.matchAll(/triangle (\w{3})/g)].map((m) => m[1]!)
        expect(names).toHaveLength(2)
        expect(bare, c.text).not.toContain(names.join(' '))
        if (c.id !== parts[0]!.answer) continue
        for (const name of names) expect(angles, seen).not.toContain(name)
        for (const name of names) expect(angles, seen).not.toContain([...name].reverse().join(''))
      }
    }
  })
  it('has no step and no phrase of a step that is never right, or always', () => {
    const count = new Map<string, { times: number; right: number }>()
    // Exactly, over the list a problem's step is picked from.
    for (const { parts } of DEALT.map((stage) => nextDraft(stage, NAMES))) {
      const cells = choicesOf(parts[0]!).map((c) => ({ right: c.id === parts[0]!.answer, text: shape(c.text) }))
      for (const phrase of new Set(cells.flatMap((c) => [c.text, ...c.text.split(/,? and draw |(?<=from _), /)]))) {
        const had = count.get(phrase) ?? { times: 0, right: 0 }
        count.set(phrase, { times: had.times + 1, right: had.right + (cells.some((c) => c.right && c.text.includes(phrase)) ? 1 : 0) })
      }
    }
    for (const [phrase, { times, right }] of count) {
      expect(right, `${phrase}: right in ${right} of ${times}`).toBeGreaterThan(0)
      if (!/^draw an arc from _$|^Draw an arc from _ and one from _$|^an arc/.test(phrase)) expect(right / times, `${phrase}: right in ${right} of ${times}`).toBeLessThan(0.7)
    }
  })
  it('says which of the two points is asked for', () => {
    const upright = crossDraft('P', [1, -3], 5, { of: 'x', at: 4 })
    expect(noteOf(upright, 0)).toMatch(/upper/)
    expect(noteOf(upright, 1)).toMatch(/lower/)
    const level = crossDraft('P', [-2, 1], 10, { of: 'y', at: -7 })
    expect(noteOf(level, 0)).toMatch(/right/)
    expect(noteOf(level, 1)).toMatch(/left/)
  })
  it('has a note about the opening that is true of an opening that is only a bit too wide', () => {
    expect(noteOf(openingDraft(18, 'cm', 'segment', NAMES))).not.toMatch(/two openings together/)
  })
  it('sends two circles to a lesson about two circles', () => {
    for (const [c, a, b] of [[10, 12, 4], [12, 4, 5], [10, 7, 3], [10, 15, 3], [10, 12, 2]] as const) {
      const ids = twoCirclesDraft(c, a, b, 'cm', ['A', 'B']).parts[0]!.traps!.map((t) => t.id)
      expect(ids).toHaveLength(2)
      expect(ids).not.toContain('glo_miss_misread')
      expect(ids).not.toContain('glo_one_line')
    }
  })
  it('tells stories that can be true', () => {
    for (let story = 0; story < 6; story++) {
      const look = { ...PLAIN, story }
      expect(lineDraft(8, 'm', { where: 'space', how: 'exactly' }, look).prompt).not.toMatch(/straight up/)
      expect(pointDraft(8, 'm', 'P', { where: 'space', how: 'exactly' }, look).prompt).not.toMatch(/circle/)
      // Nobody can measure a place that does not exist.
      expect(twoCirclesDraft(6, 3, 2, 'km', ['R', 'S'], { story }).prompt).not.toMatch(/measure/)
    }
  })
  it('goes straight up or down to a horizontal line', () => {
    const down = crossDraft('C', [-2, 7], 5, { of: 'y', at: 3 })
    expect(`${down.parts[0]!.nudge} ${revealOf(down)}`).not.toMatch(/across/)
    expect(down.parts[0]!.nudge).toMatch(/straight down/)
    expect(crossDraft('C', [-2, -1], 5, { of: 'y', at: 3 }).parts[0]!.nudge).toMatch(/straight up/)
    expect(crossDraft('P', [1, -3], 5, { of: 'x', at: 4 }).parts[0]!.nudge).toMatch(/straight to the right/)
    expect(crossDraft('P', [6, 2], 5, { of: 'x', at: 3 }).parts[0]!.nudge).toMatch(/straight to the left/)
  })
  it('does not say that she did not compare', () => {
    expect(witnessOf(lineCircleDraft(14, 11, 18, 'm', 'P'), 'two', 1)).not.toMatch(/granted/)
    expect(witnessOf(twoCirclesDraft(12, 4, 5, 'cm', ['A', 'B']), 'two')).not.toMatch(/granted/)
  })
  it('gives the course name of the tube', () => expect(revealOf(lineDraft(8, 'cm', { where: 'space', how: 'exactly' }))).toMatch(/cylinder/))
  it('keeps the label of a wide angle away from the length beside it', () => {
    for (const theta of [120, 130, 136, 142, 150, 158, 160]) {
      for (const turn of [0, 8, -8, 15, -15]) {
        for (const c of [6, 40]) {
          const figure = angleDraft(theta, c, 'ft', ['A', 'B', 'C'], 'sides', { ...PLAIN, turn }).figures![0]!
          if (figure.kind !== 'drawing') throw new Error('not a drawing')
          const { labels } = figure.spec.drawing
          const [angle, length] = [`${theta}°`, `${c} ft`].map((text) => labels.find((l) => l.text === text)!.box)
          expect(Math.max(length!.l - angle!.r, angle!.l - length!.r, length!.t - angle!.b, angle!.t - length!.b), `${theta}° turned ${turn}, ${c} ft`).toBeGreaterThan(24)
        }
      }
    }
  })
  it('writes its sentences well', () => {
    for (const { parts } of answersOf('glo.coordinate', SWEEP ? 200 : 30)) for (const line of parts.flatMap((x) => x.reveal)) expect(line.replace(/\$[^$]*\$/g, ''), line).not.toMatch(/-\d/)
    expect(revealOf(twoPointsDraft(20, 'cm', ['A', 'B'], 'segment'))).not.toMatch(/nearest/)
    expect(revealOf(angleDraft(70, 12, 'cm', ['A', 'B', 'C'], 'segment'))).not.toMatch(/nearest/)
    expect(noteOf(lineDraft(10, 'm', PLANE, undefined, { name: 'T', far: 3 }), 1)).not.toMatch(/behind/)
  })
})
