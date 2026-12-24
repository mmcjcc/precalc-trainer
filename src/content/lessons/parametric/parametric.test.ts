/** The parametric lesson: the kit's standard tests, every case worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, readNumbers, readPlain, solveAgain } from '@/content/parts/testing'
import type { Part, PartsAnswer } from '@/content/parts/types'
import { PARAMETRIC } from '.'
import { circleDraft, ellipseDraft, polynomialDraft, rootDraft } from './eliminate'
import { motionDraft, SCENES } from './motion'

lessonContract(PARAMETRIC, {
  repeats: { 'pa.eliminate/b': { max: 0.35, reason: 'a square root covers every x from 0 on, whatever the numbers are, and a quarter of the problems have one' } },
  cardNumbers: { numbers: [16], reason: 'gravity takes 16t² feet in t seconds: the 16 is the rule itself' },
})

const ALL = '(-∞, ∞)'

describe('pa.eliminate, by hand', () => {
  it('x = t − 2, y = t² + 1, −1 ≤ t ≤ 3', () =>
    expectDraft(polynomialDraft(-2, 1, 1, 2, -1, 3), { a: 'y = (x + 2)^2 + 1', b: '[-3, 1]' }, { a: { pa_solve_sign: 'y = (x - 2)^2 + 1' }, b: { pa_interval_of_t: '[-1, 3]', pa_restriction_lost: ALL } }))
  it('x = √t, y = 2t − 5', () => expectDraft(rootDraft(0, 2, -5), { a: 'y = 2x^2 - 5', b: '[0, ∞)' }, { a: { pa_root_for_square: 'y = 2√x - 5' }, b: { pa_restriction_lost: ALL } }))
  it('x = 3 cos t, y = 5 sin t', () =>
    expectDraft(
      ellipseDraft(3, 5),
      { a: 'x^2/9 + y^2/25 = 1', b: '[-3, 3]' },
      { a: { pa_radius_unsquared: 'x^2/3 + y^2/5 = 1', pa_radii_swapped: 'x^2/25 + y^2/9 = 1' }, b: { pa_radii_swapped: '[-5, 5]', pa_restriction_lost: ALL } },
    ))
  it('x = 2 + 4 cos t, y = −1 + 4 sin t', () =>
    expectDraft(
      circleDraft(2, -1, 4),
      { a: '(x - 2)^2 + (y + 1)^2 = 16', b: '[-2, 6]' },
      { a: { geo_center_signs_flipped: '(x + 2)^2 + (y - 1)^2 = 16', geo_radius_unsquared: '(x - 2)^2 + (y + 1)^2 = 4' }, b: { pa_center_ignored: '[-4, 4]', pa_restriction_lost: ALL } },
    ))
  // Two more kinds that the draw makes: a line, and a root with a shift.
  it('x = t + 3, y = 2t − 1, 0 ≤ t ≤ 4', () => expectDraft(polynomialDraft(3, 2, -1, 1, 0, 4), { a: 'y = 2x - 7', b: '[3, 7]' }, { a: { pa_solve_sign: 'y = 2x + 5' }, b: { pa_interval_of_t: '[0, 4]' } }))
  it('x = √(t − 4), y = 3t − 2', () => expectDraft(rootDraft(4, 3, -2), { a: 'y = 3x^2 + 10', b: '[0, ∞)' }, { a: { pa_root_for_square: 'y = 3√x + 10' }, b: { pa_interval_of_t: '[4, ∞)', pa_restriction_lost: ALL } }))
})

describe('other ways to write a right answer', () => {
  const says = (part: Part, typed: string): string => gradePart(part, { [part.id]: typed }).verdict
  it('takes any arrangement of the equation', () => {
    const ellipse = ellipseDraft(3, 5).parts[0]!
    for (const typed of ['25x^2 + 9y^2 = 225', '(x/3)^2 + (y/5)^2 = 1', 'y^2/25 = 1 - x^2/9']) expect(says(ellipse, typed), typed).toBe('correct')
    const circle = circleDraft(2, -1, 4).parts[0]!
    for (const typed of ['x^2 - 4x + y^2 + 2y = 11', '((x-2)/4)^2 + ((y+1)/4)^2 = 1']) expect(says(circle, typed), typed).toBe('correct')
    expect(says(polynomialDraft(-2, 1, 1, 2, -1, 3).parts[0]!, 'y = x^2 + 4x + 5')).toBe('correct')
  })
  it('takes the square root solved for x, which is the same curve', () => {
    const root = rootDraft(0, 2, -5).parts[0]!
    for (const typed of ['x = √((y + 5)/2)', '2x^2 = y + 5', 'x^2 = (y + 5)/2']) expect(says(root, typed), typed).toBe('correct')
    expect(says(root, 'y = 2x - 5')).toBe('wrong')
  })
  it('takes an inequality for the interval, and minds an open end', () => {
    const cover = polynomialDraft(-2, 1, 1, 2, -1, 3).parts[1]!
    expect(says(cover, '-3 <= x <= 1')).toBe('correct')
    expect(says(cover, '(-3, 1)')).toBe('wrong')
    expect(says(rootDraft(0, 2, -5).parts[1]!, 'x >= 0')).toBe('correct')
  })
})

describe('what else she may type', () => {
  it('names the interval of t on an ellipse and a circle, π and all', () => {
    for (const cover of [ellipseDraft(6, 2).parts[1]!, circleDraft(2, -1, 4).parts[1]!])
      for (const typed of ['[0,2π]', '[0, 2pi]', '0≤t≤2π', '0 <= x <= 2π']) expect(gradePart(cover, { b: typed }), typed).toMatchObject({ mistake: 'pa_interval_of_t' })
  })
  it('reads |x| ≤ 6 as an interval', () => expect(gradePart(ellipseDraft(6, 2).parts[1]!, { b: '|x| <= 6' }).verdict).toBe('correct'))
  it('has a note on the unsquared radius that fits the divided form too', () => {
    const part = circleDraft(2, -1, 4).parts[0]!
    for (const typed of ['(x-2)²/4 + (y+1)²/4 = 1', '(x-2)^2 + (y+1)^2 = 4']) expect(gradePart(part, { a: typed }), typed).toMatchObject({ mistake: 'geo_radius_unsquared', message: expect.not.stringMatching(/right side/) })
  })
  it('never says "speed up", which reads as a verb', () => {
    expect(JSON.stringify([motionDraft(SCENES[0]!, 80, 40, 5, 1), PARAMETRIC.cards])).not.toMatch(/speed up/i)
  })
})

describe('pa.motion, by hand', () => {
  it.each([
    [80, 40, 5, 1, ['61.3', '40.4', '3.31', '203'], ['51.4', '-53.4'], ['50.3', '35.4', '24.4'], '3.21', '265'],
    [100, 55, 3, 2, ['57.4', '102.8', '5.16', '296'], ['81.9', '2.2'], ['53.7', '99.8', '38.8'], '5.12', '516'],
    [70, 30, 6, 1, ['60.6', '25.0', '2.35', '142'], ['35.0', '10.8'], ['50.6', '19.0', '9.0'], '2.19', '164'],
    [120, 50, 2, 3, ['77.1', '133.8', '5.77', '445'], ['91.9', '115.8'], ['89.4', '131.8', '-10.2'], '5.75', '692'],
  ] as const)('%d ft/s at %d° from %d ft', (v, deg, h, t, [a, b, c, d], [sine, radian], [swapped, dropped, doubled], ground, speed) =>
    expectDraft(
      motionDraft(SCENES[0]!, v, deg, h, t),
      { a, b, c, d },
      { a: { trig_sin_cos_swapped: sine, trig_radian_mode: radian }, b: { trig_sin_cos_swapped: swapped, pa_height_dropped: dropped, pa_gravity_doubled: doubled }, c: { pa_height_dropped: ground }, d: { pa_range_speed: speed } },
    ))

  it('calls a distance from rounded numbers rounded too early, not wrong', () => {
    // 100 cos 55° is 57.358 and the ball is down after 5.1681 s, which makes 296.43. Rounded first, 57.4 × 5.17 = 296.76.
    const part = motionDraft(SCENES[2]!, 100, 55, 4, 1).parts[3]!
    expect(gradePart(part, { d: '296' }).verdict).toBe('correct')
    expect(gradePart(part, { d: '297' }).verdict).toBe('invalid')
  })
})

// --- solved again from the printed words, with plain Math and none of the lesson's code ------------------------------

/** The right side of "x = ..." as a function of t, from the printed line. */
function functionOf(line: string): (t: number) => number {
  const body = readPlain(line)
    .replace(/^.*?=/, '')
    .replace(/[−–]/g, '-')
    .replace(/\s+/g, '')
    .replace(/√\(?([^()]*)\)?/g, 'Math.sqrt($1)')
    .replace(/sqrt\(([^()]*)\)/g, 'sqrt($1)')
    .replace(/cos\(?t\)?/g, 'C')
    .replace(/sin\(?t\)?/g, 'S')
    .replace(/(\d)([tCS])/g, '$1*$2')
    .replace(/-t\^2/g, '-1*t^2')
    .replace(/\^/g, '**')
    .replace(/Math\.Math/g, 'Math')
    .replace(/(?<!\.)sqrt/g, 'Math.sqrt')
  return new Function('t', `const C = Math.cos(t), S = Math.sin(t); return ${body}`) as (t: number) => number
}

/** The curve's own points decide: they must solve the lesson's equation, and points beside the curve must not. */
function equationHolds(part: Part, points: readonly (readonly [number, number])[]): string {
  if (part.kind !== 'equation') throw new Error('expected an equation')
  const [left, right] = part.answer.split('=').map((side) => {
    const js = side.replace(/\s+/g, '').replace(/(\d)([(xy])/g, '$1*$2').replace(/\^/g, '**').replace(/^-\(/, '-1*(').replace(/^-x/, '-1*x')
    return new Function('x', 'y', `return ${js}`) as (x: number, y: number) => number
  }) as [(x: number, y: number) => number, (x: number, y: number) => number]
  const off = (x: number, y: number): number => Math.abs(left(x, y) - right(x, y)) / (1 + Math.abs(left(x, y)) + Math.abs(right(x, y)))
  return points.every(([x, y]) => off(x, y) < 1e-9) && points.every(([x, y]) => off(x, y + 0.77) > 1e-6) ? part.answer : 'another curve'
}

solveAgain(PARAMETRIC, 'pa.eliminate', (p: PartsAnswer) => {
  const [x, y] = p.display!.map(functionOf) as [(t: number) => number, (t: number) => number]
  const said = readPlain(p.prompt)
  const ends = /for (-?\d+) ?≤ ?t ?≤ ?(-?\d+)(?!\d|π)/.exec(said.replace(/−/g, '-'))
  if (/square root allows/.test(said)) {
    // Walk along t in steps and keep what exists.
    const ts = Array.from({ length: 4001 }, (_, i) => (i - 2000) / 20).filter((t) => !Number.isNaN(x(t)))
    const lowest = Math.min(...ts.map(x))
    expect(x(1e8)).toBeGreaterThan(9000)
    return { a: equationHolds(p.parts[0]!, ts.slice(0, 60).map((t) => [x(t), y(t)] as const)), b: `[${lowest}, ∞)` }
  }
  const [lo, hi] = ends ? [Number(ends[1]), Number(ends[2])] : [0, 2 * Math.PI]
  const ts = Array.from({ length: 721 }, (_, i) => lo + ((hi - lo) * i) / 720)
  const xs = ts.map(x)
  const whole = (v: number): number => {
    expect(Math.abs(v - Math.round(v))).toBeLessThan(1e-9)
    return Math.round(v)
  }
  // Away from the top and bottom of a circle, where a step up can land on the curve again.
  return { a: equationHolds(p.parts[0]!, ts.filter((_, i) => i % 23 === 5).map((t) => [x(t), y(t)] as const)), b: `[${whole(Math.min(...xs))}, ${whole(Math.max(...xs))}]` }
})

solveAgain(PARAMETRIC, 'pa.motion', (p: PartsAnswer) => {
  const [v, deg, h] = readNumbers(p.prompt) as [number, number, number]
  const [seconds] = readNumbers(p.parts[1]!.ask!) as [number]
  const slope = Math.tan((deg * Math.PI) / 180)
  // From the slope of the throw instead of the sine and the cosine: across² + up² = v².
  const across = v / Math.sqrt(1 + slope * slope)
  const y = (t: number): number => h + across * slope * t - 16 * t * t
  // The landing time by halving, from a moment in the air to one far below the ground.
  let [up, down] = [across * slope / 32, 60]
  for (let i = 0; i < 200; i++) {
    const middle = (up + down) / 2
    if (y(middle) > 0) up = middle
    else down = middle
  }
  return { a: across, b: y(seconds), c: up, d: across * up }
})
