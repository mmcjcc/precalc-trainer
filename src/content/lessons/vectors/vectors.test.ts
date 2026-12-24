/** The vectors lesson: the kit's standard tests, every case worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { gradePart } from '@/content/parts/grade'
import { entriesFor, expectDraft, lessonContract, readNumbers, readPlain, readTuples, solveAgain } from '@/content/parts/testing'
import type { PartsAnswer } from '@/content/parts/types'
import { VECTORS } from '.'
import { combineDraft } from './combine'
import { componentDraft } from './component'
import { angleDraft, componentsDraft } from './direction'
import { betweenDraft, relationDraft, unknownDraft, type Unknown } from './dot'
import { projectionDraft, workDraft, WORK } from './project'
import { boatDraft, forcesDraft, FORCES, planeDraft } from './resultant'

lessonContract(VECTORS, {
  repeats: {
    'vec.component/b': { max: 0.25, reason: 'only five right triangles with whole sides fit on the plane, and most of the draws use them' },
    'vec.project/b': { max: 0.35, reason: 'the vector projected onto is short on purpose, so its squared length is 2, 5, 10 or 25' },
  },
})

describe('vec.component, by hand', () => {
  it.each([
    [[1, 2], [4, 6], ['⟨3, 4⟩', '5', '⟨3/5, 4/5⟩'], ['⟨−3, −4⟩', '25', '7', '⟨15, 20⟩', '⟨3/25, 4/25⟩']],
    [[-2, 5], [3, -7], ['⟨5, −12⟩', '13', '⟨5/13, −12/13⟩'], ['⟨−5, 12⟩', '169', '17', '⟨65, −156⟩', '⟨5/169, −12/169⟩']],
    [[4, -1], [2, 3], ['⟨−2, 4⟩', '2√5', '⟨−√5/5, 2√5/5⟩'], ['⟨2, −4⟩', '20', '6', '⟨−4√5, 8√5⟩', '⟨−1/10, 1/5⟩']],
    [[-3, -2], [-9, 6], ['⟨−6, 8⟩', '10', '⟨−3/5, 4/5⟩'], ['⟨6, −8⟩', '100', '14', '⟨−60, 80⟩', '⟨−3/50, 2/25⟩']],
  ] as const)('P%j Q%j', (P, Q, [a, b, c], [reversed, noRoot, added, times, square]) => {
    expectDraft(componentDraft(P, Q), { a, b, c }, { a: { geo_vector_reversed: reversed }, b: { geo_magnitude_no_root: noRoot, geo_magnitude_added: added }, c: { vec_unit_times: times, vec_unit_square: square } })
  })
})

describe('vec.combine, by hand', () => {
  it('2u − 3v', () => expectDraft(combineDraft([2, -1], [-3, 4], 2, -3, 'brackets'), { a: '⟨4, −2⟩', b: '⟨13, −14⟩' }, { a: { vec_scalar_one_component: '⟨4, −1⟩' }, b: { vec_minus_one_component: '⟨13, 10⟩', vec_scalar_dropped: '⟨5, −5⟩' } }))
  it('3u + 2v', () => expectDraft(combineDraft([1, 3], [4, -2], 3, 2, 'brackets'), { a: '⟨3, 9⟩', b: '⟨11, 5⟩' }, { a: { vec_scalar_one_component: '⟨3, 3⟩' }, b: { vec_scalar_dropped: '⟨5, 1⟩' } }))
  it('u − 2v, in i and j', () => expectDraft(combineDraft([5, -2], [-1, 6], 1, -2, 'ij'), { a: '-2i + 12j', b: '7i - 14j' }, { a: { vec_scalar_one_component: '⟨−2, 6⟩' }, b: { vec_minus_one_component: '⟨7, 10⟩', vec_scalar_dropped: '⟨6, −8⟩' } }))
  it('half of u − v', () => expectDraft(combineDraft([-4, 6], [3, 5], 0.5, -1, 'brackets'), { a: '⟨−2, 3⟩', b: '⟨−5, −2⟩' }, { a: { vec_scalar_one_component: '⟨−2, 6⟩' }, b: { vec_minus_one_component: '⟨−5, 8⟩', vec_scalar_dropped: '⟨−7, 1⟩' } }))
})

describe('vec.direction, by hand', () => {
  it('⟨−3, 3√3⟩', () => expectDraft(angleDraft([-3, 1], [3, 3]), { a: '6', b: '120' }, { a: { geo_magnitude_no_root: '36', geo_magnitude_added: '3 + 3√3' }, b: { vec_angle_calculator: '−60', trig_tan_inverted: '150' } }))
  it('⟨5, −2⟩', () => expectDraft(angleDraft([5, 1], [-2, 1]), { a: '√29', b: '338.2' }, { a: { geo_magnitude_no_root: '29', geo_magnitude_added: '7' }, b: { vec_angle_wrong_half: '158.2', trig_tan_inverted: '291.8' } }))
  it('⟨−4, −3⟩', () => expectDraft(angleDraft([-4, 1], [-3, 1]), { a: '5', b: '216.9' }, { a: { geo_magnitude_no_root: '25', geo_magnitude_added: '7' }, b: { vec_angle_calculator: '36.9', trig_tan_inverted: '233.1' } }))
  it('⟨−2, 6⟩', () => expectDraft(angleDraft([-2, 1], [6, 1]), { a: '2√10', b: '108.4' }, { a: { geo_magnitude_no_root: '40', geo_magnitude_added: '8' }, b: { vec_angle_calculator: '−71.6', trig_tan_inverted: '161.6' } }))
  it('size 10 at 150°', () => expectDraft(componentsDraft(10, 150), { a: '⟨−5√3, 5⟩' }, { a: { trig_sin_cos_swapped: '⟨5, −5√3⟩', trig_sign_quadrant: '⟨5√3, 5⟩' } }))
  it('size 12 at 250°', () => expectDraft(componentsDraft(12, 250), { a: '⟨−4.1, −11.3⟩' }, { a: { trig_sin_cos_swapped: '⟨−11.3, −4.1⟩', trig_sign_quadrant: '⟨4.1, 11.3⟩', trig_radian_mode: '⟨2.9, −11.6⟩' } }))
  it('size 8 at 315°', () => expectDraft(componentsDraft(8, 315), { a: '⟨4√2, −4√2⟩' }, { a: { trig_sin_cos_swapped: '⟨−4√2, 4√2⟩', trig_sign_quadrant: '⟨4√2, 4√2⟩' } }))
  it('takes the calculator’s negative angle in the fourth quadrant as a note, not a wrong answer', () => {
    const part = angleDraft([5, 1], [-2, 1]).parts[1]!
    expect(gradePart(part, { b: '-21.8' }).verdict).toBe('invalid')
  })
})

describe('vec.resultant, by hand', () => {
  it('40 lb at 30° and 60 lb at 110°', () =>
    expectDraft(forcesDraft(FORCES[0]!, 40, 30, 60, 110), { a: '⟨14.1, 76.4⟩', b: '77.7', c: '79.5' }, { a: { trig_sin_cos_swapped: '⟨76.4, 14.1⟩', trig_radian_mode: '⟨−53.8, −42.2⟩' }, b: { vec_magnitudes_added: '100' }, c: { trig_tan_inverted: '10.5' } }))
  it('8 mph across, 3 mph down, 2 miles wide', () =>
    expectDraft(boatDraft(8, 3, 2), { a: '8.5', b: '20.6', c: '0.75' }, { a: { vec_magnitudes_added: '11', geo_magnitude_no_root: '73' }, b: { trig_tan_inverted: '69.4' }, c: { vec_drift_inverted: '5.33' } }))
  it('400 mph on 60°, wind from the west', () =>
    expectDraft(planeDraft(400, 60, 50, 'west'), { a: '⟨396.4, 200.0⟩', b: '444.0', c: '63.2' }, { a: { vec_bearing_as_standard: '⟨250.0, 346.4⟩', vec_wind_from: '⟨296.4, 200.0⟩' }, b: { vec_magnitudes_added: '450' }, c: { vec_bearing_as_standard: '26.8' } }))
  it('250 mph on 200°, wind from the north', () =>
    expectDraft(planeDraft(250, 200, 30, 'north'), { a: '⟨−85.5, −264.9⟩', b: '278.4', c: '197.9' }, { a: { vec_bearing_as_standard: '⟨−234.9, −115.5⟩', vec_wind_from: '⟨−85.5, −204.9⟩' }, b: { vec_magnitudes_added: '280' }, c: { vec_bearing_as_standard: '252.1', vec_angle_calculator: '17.9' } }))
})

describe('vec.dot, by hand', () => {
  it.each([
    [[3, 4], [5, -12], { a: '−33', b: '120.5' }, { a: { vec_dot_cross: '−16', vec_dot_sign_lost: '63' }, b: { vec_angle_unrooted: '90.4', vec_angle_supplement: '59.5', trig_radian_mode: '2.1' } }],
    [[2, 1], [1, 3], { a: '5', b: '45.0' }, { a: { vec_dot_cross: '7' }, b: { vec_angle_unrooted: '84.3', trig_radian_mode: '0.8' } }],
    [[-4, 2], [1, 3], { a: '2', b: '81.9' }, { a: { vec_dot_cross: '−10', vec_dot_sign_lost: '10' }, b: { vec_angle_unrooted: '89.4', trig_radian_mode: '1.4' } }],
  ] as const)('the angle between ⟨%j⟩ and ⟨%j⟩', (u, v, answers, slips) => expectDraft(betweenDraft(u, v), answers, slips))

  const facts: Unknown['facts'] = ['zero', 'ratio', 'equal'].map((id) => ({ id, text: id }))
  const unknown = (more: Partial<Unknown>): Unknown => ({ relation: 'perpendicular', at: 0, other: 6, whole: [4, -2], first: true, facts, ...more })
  it('⟨k, 6⟩ and ⟨4, −2⟩ perpendicular', () => expectDraft(unknownDraft(unknown({})), { a: 'zero', b: '3' }, { a: { vec_perp_as_parallel: 'ratio' }, b: { vec_perp_sign: '−3', vec_perp_as_parallel: '−12' } }))
  it('⟨5, k⟩ and ⟨3, −5⟩ perpendicular', () => expectDraft(unknownDraft(unknown({ at: 1, other: 5, whole: [3, -5] })), { a: 'zero', b: '3' }, { b: { vec_perp_sign: '−3', vec_perp_as_parallel: '−25/3' } }))
  it('⟨k, 6⟩ and ⟨4, −2⟩ parallel', () => expectDraft(unknownDraft(unknown({ relation: 'parallel' })), { a: 'ratio', b: '−12' }, { a: { vec_perp_as_parallel: 'zero' }, b: { vec_perp_as_parallel: '3' } }))
  it('⟨6, −4⟩ and ⟨2, 3⟩: which relation', () => expectDraft(relationDraft([6, -4], [2, 3]), { a: '0', b: 'perpendicular' }, { a: { vec_dot_cross: '10', vec_dot_sign_lost: '24' }, b: { vec_perp_as_parallel: 'parallel' } }))
  it('turns a vector in the dot product’s box back without counting it', () => {
    expect(gradePart(betweenDraft([3, 4], [5, -12]).parts[0]!, { a: '⟨15, -48⟩' }).verdict).toBe('invalid')
  })
})

describe('vec.project, by hand', () => {
  it('⟨6, 2⟩ onto ⟨1, −1⟩', () => expectDraft(projectionDraft([6, 2], [1, -1]), { a: '4', b: '2', c: '⟨2, −2⟩', d: '⟨4, 4⟩' }, { a: { vec_dot_cross: '−4' }, c: { vec_proj_onto_wrong: '⟨3/5, 1/5⟩' } }))
  it('⟨8, 4⟩ onto ⟨1, 3⟩', () => expectDraft(projectionDraft([8, 4], [1, 3]), { a: '20', b: '10', c: '⟨2, 6⟩', d: '⟨6, −2⟩' }, { a: { vec_dot_cross: '28' }, c: { vec_proj_onto_wrong: '⟨2, 1⟩' } }))
  it('⟨−5, 10⟩ onto ⟨3, 4⟩', () => expectDraft(projectionDraft([-5, 10], [3, 4]), { a: '25', b: '25', c: '⟨3, 4⟩', d: '⟨−8, 6⟩' }, { a: { vec_dot_cross: '10' }, c: { vec_proj_onto_wrong: '⟨−1, 2⟩', vec_proj_no_square: '⟨15, 20⟩' } }))
  it('50 lb at 35° over 100 ft', () => expectDraft(workDraft(WORK[0]!, 50, 35, 100), { a: '4096' }, { a: { vec_work_no_angle: '5000', trig_sin_cos_swapped: '2868', trig_radian_mode: '−4518' } }))
})

it('a slip that these numbers cannot show is not listed', () => {
  // A vector at 45° has equal components, so taking the tangent upside down changes nothing.
  expect(angleDraft([3, 1], [3, 1]).parts[1]!.traps).toEqual([])
  expect(gradePart(angleDraft([3, 1], [3, 1]).parts[1]!, entriesFor(angleDraft([3, 1], [3, 1]).parts[1]!, '45')).verdict).toBe('correct')
})

// --- solved again from the printed words, with plain Math and none of the lesson's code ------------------------------

const DEG = 180 / Math.PI
const full = (t: number) => ((t * DEG) % 360 + 360) % 360

/** A vector after "u =", as ⟨a, b⟩ or ai + bj. */
function named(prompt: string, name: string): [number, number] {
  const s = readPlain(prompt)
  const after = s.slice(s.search(new RegExp(`\\b${name} ?=`)))
  const [pair] = readTuples(after.split(/ and |\. /)[0]!)
  if (pair) return [pair[0]!, pair[1]!]
  const ij = /= *(-?) *(\d*)i *([+-]) *(\d*)j/.exec(after)!
  const size = (t: string) => (t === '' ? 1 : Number(t))
  return [(ij[1] ? -1 : 1) * size(ij[2]!), (ij[3] === '-' ? -1 : 1) * size(ij[4]!)]
}

solveAgain(VECTORS, 'vec.component', (p) => {
  const [[x1, y1], [x2, y2]] = readTuples(p.prompt) as [[number, number], [number, number]]
  const [a, b] = [x2 - x1, y2 - y1]
  const size = Math.sqrt(a * a + b * b)
  return { a: [a, b], b: size, c: [a / size, b / size] }
})

solveAgain(VECTORS, 'vec.combine', (p) => {
  const [u, v] = [named(p.prompt, 'u'), named(p.prompt, 'v')]
  const m = /Find (\S*)u ([+-]) (\S*)v/.exec(readPlain(p.prompt).replace(/\(1\/2\)/, '1/2'))!
  const size = (t: string) => (t === '' ? 1 : t === '1/2' ? 0.5 : Number(t))
  const [k, n] = [size(m[1]!), size(m[3]!)]
  const s = m[2] === '-' ? -1 : 1
  return { a: k !== 1 ? [k * u[0], k * u[1]] : [n * v[0], n * v[1]], b: [k * u[0] + s * n * v[0], k * u[1] + s * n * v[1]] }
})

solveAgain(VECTORS, 'vec.direction', (p) => {
  if (/has magnitude/.test(p.prompt)) {
    const [r, t] = readNumbers(p.prompt) as [number, number]
    return { a: [r * Math.cos(t / DEG), r * Math.sin(t / DEG)] }
  }
  const [v] = readTuples(p.prompt) as [[number, number]]
  return { a: Math.hypot(...v), b: full(Math.atan2(v[1], v[0])) }
})

function resultant(p: PartsAnswer): Record<string, number | number[]> {
  const n = readNumbers(p.prompt)
  if (/^A boat/.test(p.prompt)) {
    const [across, down] = n as [number, number]
    const wide = /half a mile/.test(p.prompt) ? 0.5 : n[2]!
    return { a: Math.sqrt(across ** 2 + down ** 2), b: Math.atan(down / across) * DEG, c: (wide / across) * down }
  }
  if (/^A plane/.test(p.prompt)) {
    const [bearing, speed, wind] = n as [number, number, number]
    // Work with compass directions: north is 0°, and the wind goes away from where it comes from.
    const goes = { north: 180, east: 270, south: 0, west: 90 }[/from the (\w+)/.exec(p.prompt)![1] as 'north']
    const east = speed * Math.sin(bearing / DEG) + wind * Math.round(Math.sin(goes / DEG))
    const north = speed * Math.cos(bearing / DEG) + wind * Math.round(Math.cos(goes / DEG))
    return { a: [east, north], b: Math.hypot(east, north), c: full(Math.atan2(east, north)) }
  }
  const [f1, a1, f2, a2] = n as [number, number, number, number]
  const x = f1 * Math.cos(a1 / DEG) + f2 * Math.cos(a2 / DEG)
  const y = f1 * Math.sin(a1 / DEG) + f2 * Math.sin(a2 / DEG)
  return { a: [x, y], b: Math.hypot(x, y), c: full(Math.atan2(y, x)) }
}
solveAgain(VECTORS, 'vec.resultant', resultant)

solveAgain(VECTORS, 'vec.dot', (p) => {
  if (/k/.test(readPlain(p.prompt).replace(/\w{2,}/g, ''))) {
    const [one, two] = [...readPlain(p.prompt).matchAll(/⟨([^,]+), ([^⟩]+)⟩/g)].map((m) => [m[1]!, m[2]!]) as [string[], string[]]
    const [withK, whole] = one.includes('k') ? [one, two.map(Number)] : [two, one.map(Number)]
    const at = withK.indexOf('k')
    const other = Number(withK[1 - at])
    return /perpendicular/.test(p.prompt) ? { a: 'zero', b: (-other * whole[1 - at]!) / whole[at]! } : { a: 'ratio', b: (other * whole[at]!) / whole[1 - at]! }
  }
  const [u, v] = [named(p.prompt, 'u'), named(p.prompt, 'v')]
  const product = u[0] * v[0] + u[1] * v[1]
  // The angle comes from the two directions here, not from the dot product.
  const between = Math.abs(full(Math.atan2(u[1], u[0])) - full(Math.atan2(v[1], v[0])))
  const angle = between > 180 ? 360 - between : between
  if (!/perpendicular, parallel or neither/.test(p.prompt)) return { a: product, b: angle }
  return { a: product, b: Math.abs(angle - 90) < 1e-6 ? 'perpendicular' : angle < 1e-6 || angle > 180 - 1e-6 ? 'parallel' : 'neither' }
})

solveAgain(VECTORS, 'vec.project', (p) => {
  if (/^You pull/.test(p.prompt)) {
    const [distance, force, angle] = readNumbers(p.prompt) as [number, number, number]
    return { a: force * distance * Math.cos(angle / DEG) }
  }
  const [u, v] = [named(p.prompt, 'u'), named(p.prompt, 'v')]
  const d = u[0] * v[0] + u[1] * v[1]
  const along = d / Math.hypot(...v)
  const shadow = [(along * v[0]) / Math.hypot(...v), (along * v[1]) / Math.hypot(...v)] as const
  return { a: d, b: v[0] ** 2 + v[1] ** 2, c: shadow, d: [u[0] - shadow[0], u[1] - shadow[1]] }
})
