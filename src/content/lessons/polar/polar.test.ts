/** The polar lesson: the kit's standard tests, every case worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import '../vectors'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, readNumbers, readPlain, solveAgain } from '@/content/parts/testing'
import type { Part, PartsAnswer } from '@/content/parts/types'
import { POLAR } from '.'
import { aroundPoleDraft, circleToPolarDraft, circleToRectangularDraft, lineToPolarDraft, lineToRectangularDraft, slantedDraft } from './equation'
import { circleDraft, limaconDraft, roseDraft } from './graph'
import { otherNameDraft, toPolarDraft, toRectangularDraft } from './points'

lessonContract(POLAR, {
  repeats: {
    'po.points/b': { max: 0.25, reason: 'only twelve directions off the axes have an exact angle, and most problems use the nine outside the first quadrant' },
    'po.equation/b': { max: 0.3, reason: 'the number in the equation is even, from 2 to 12, so there are six radii' },
    'po.equation/c': { max: 0.15, reason: 'six radii on two axes and two sides make twenty-four centers in all' },
    'po.graph/b': { max: 0.6, reason: 'two to six beside θ give 3, 4, 5, 8 or 12 petals and nothing else; the choice of an axis keeps its usual 60 %' },
    'po.graph/c': { max: 0.18, reason: 'the largest |r| is a whole number from 4 to 18, and sums near the middle come up more often' },
  },
})

describe('po.points, by hand', () => {
  it('(4, 2π/3)', () => expectDraft(toRectangularDraft([4, 1], 120), { a: '(-2, 2√3)' }, { a: { trig_sin_cos_swapped: '(2√3, -2)', trig_sign_quadrant: '(2, 2√3)' } }))
  it('(−6, π/4)', () => expectDraft(toRectangularDraft([-6, 1], 45), { a: '(-3√2, -3√2)' }, { a: { po_negative_r_ignored: '(3√2, 3√2)' } }))
  it('(−8, 5π/6)', () => expectDraft(toRectangularDraft([-8, 1], 150), { a: '(4√3, -4)' }, { a: { po_negative_r_ignored: '(-4√3, 4)', trig_sin_cos_swapped: '(-4, 4√3)' } }))
  it('(−5, 5√3)', () => expectDraft(toPolarDraft([-5, 1], [5, 3]), { a: '10', b: '2π/3' }, { a: { trig_r_not_rooted: '100' }, b: { vec_angle_calculator: '-π/3', trig_tan_inverted: '5π/6' } }))
  it('(2√3, −2)', () => expectDraft(toPolarDraft([2, 3], [-2, 1]), { a: '4', b: '11π/6' }, { a: { trig_r_not_rooted: '16' }, b: { vec_angle_wrong_half: '5π/6', trig_tan_inverted: '5π/3' } }))
  it('(4, 11π/6) with r = −4', () => expectDraft(otherNameDraft([4, 1], 330), { a: '5π/6' }, { a: { po_other_name_same_angle: '11π/6' } }))
  it('(10, 2π/3) with r = −10', () => expectDraft(otherNameDraft([10, 1], 120), { a: '5π/3' }, { a: { po_other_name_same_angle: '2π/3' } }))
  it('goes back half a turn when π is subtracted, and further when it is added', () => {
    expect(otherNameDraft([4, 1], 315).parts[0]!.reveal[0]).toMatch(/half a turn back.*- \\pi/)
    expect(otherNameDraft([4, 1], 120).parts[0]!.reveal[0]).toMatch(/half a turn further.*\+ \\pi/)
  })
  it('takes a whole turn too many, or degrees, as a note and not as a wrong answer', () => {
    const part = toPolarDraft([2, 3], [-2, 1]).parts[1]!
    for (const typed of ['-π/6', '330°']) expect(gradePart(part, { b: typed }).verdict, typed).toBe('invalid')
  })
})

describe('po.equation, by hand', () => {
  it('r = 6 cos θ', () =>
    expectDraft(
      circleToRectangularDraft(6, 'cos'),
      { a: 'x^2 + y^2 = 6x', b: '3', c: '(3, 0)' },
      { a: { po_xy_swapped: 'x^2 + y^2 = 6y', po_cos_as_x: 'x^2 + y^2 = 36x^2' }, b: { geo_diameter_for_radius: '6' }, c: { po_xy_swapped: '(0, 3)' } },
    ))
  it('r = 5', () => expectDraft(aroundPoleDraft(5), { a: 'x^2 + y^2 = 25' }, { a: { geo_radius_unsquared: 'x^2 + y^2 = 5' } }))
  it('x² + y² = 8y', () => expectDraft(circleToPolarDraft(8, 'sin'), { a: 'r = 8 sin θ' }, { a: { po_xy_swapped: 'r = 8 cos θ' } }))
  it('y = 3', () => expectDraft(lineToPolarDraft(3, 'sin'), { a: 'r = 3 csc θ' }, { a: { po_xy_swapped: 'r = 3 sec θ', po_line_multiplied: 'r = 3 sin θ' } }))
  it('2x − 3y = 6', () =>
    expectDraft(slantedDraft(2, -3, 6), { a: 'r = 6/(2 cos θ - 3 sin θ)' }, { a: { po_xy_swapped: 'r = 6/(2 sin θ - 3 cos θ)', po_line_multiplied: 'r = 6(2 cos θ - 3 sin θ)' } }))
  it('r = 4 sec θ', () => expectDraft(lineToRectangularDraft(4, 'cos'), { a: 'x = 4' }, { a: { po_xy_swapped: 'y = 4' } }))
  // On the negative side, and a line that looks the same with x and y exchanged.
  it('r = −10 sin θ', () =>
    expectDraft(circleToRectangularDraft(-10, 'sin'), { a: 'x^2 + y^2 = -10y', b: '5', c: '(0, -5)' }, { a: { po_xy_swapped: 'x^2 + y^2 = -10x', po_cos_as_x: 'x^2 + y^2 = 100y^2' }, b: { geo_diameter_for_radius: '10' }, c: { po_xy_swapped: '(-5, 0)' } }))
  it('x + y = 5 has no exchanged version to name', () => expect(slantedDraft(1, 1, 5).parts[0]!.traps.map((t) => t.id)).toEqual(['po_line_multiplied']))

  const says = (part: Part, typed: string): string => gradePart(part, { a: typed }).verdict
  it('takes every honest way to write the answer', () => {
    const line = lineToPolarDraft(3, 'sin').parts[0]!
    for (const typed of ['3/sin θ', '3/sin(θ)', 'r = 3csc(theta)', '3 csc θ']) expect(says(line, typed), typed).toBe('correct')
    const slanted = slantedDraft(2, -3, 6).parts[0]!
    for (const typed of ['6/(2cos θ - 3sin θ)', '-6/(3 sin θ - 2 cos θ)']) expect(says(slanted, typed), typed).toBe('correct')
    const circle = circleToRectangularDraft(6, 'cos').parts[0]!
    for (const typed of ['(x - 3)^2 + y^2 = 9', 'x^2 - 6x + y^2 = 0', 'y^2 = 6x - x^2']) expect(says(circle, typed), typed).toBe('correct')
  })
  it('asks for r alone, without counting an equation that is not solved yet', () => {
    expect(says(lineToPolarDraft(3, 'sin').parts[0]!, 'r sin θ = 3')).toBe('invalid')
    expect(says(circleToPolarDraft(8, 'sin').parts[0]!, 'r^2 = 8 r sin θ')).toBe('invalid')
    // Without spaces, as a phone types it. The last one is false, and no reason to call it right.
    for (const typed of ['rsinθ=3', 'rsin(θ)=3', 'rsintheta=3', 'r(sinθ)=3', 'rsinθ=3cscθ']) expect(gradePart(lineToPolarDraft(3, 'sin').parts[0]!, { a: typed }), typed).toMatchObject({ verdict: 'invalid', message: expect.stringMatching(/solved for r/) })
    for (const typed of ['rcosθ=6', 'rcos(θ) = 6', 'rcostheta=6', 'r cos(θ) = 6']) expect(says(lineToPolarDraft(6, 'cos').parts[0]!, typed), typed).toBe('invalid')
    for (const typed of ['r(cosθ+3sinθ)=-3', 'r (cosθ+3sinθ) = -3', 'rcosθ + 3rsinθ = -3']) expect(says(slantedDraft(1, 3, -3).parts[0]!, typed), typed).toBe('invalid')
  })
  it('names x for cos θ before she squares both sides, too', () => {
    expect(gradePart(circleToRectangularDraft(12, 'cos').parts[0]!, { a: '√(x²+y²) = 12x' })).toMatchObject({ mistake: 'po_cos_as_x' })
    expect(gradePart(circleToRectangularDraft(-10, 'sin').parts[0]!, { a: 'sqrt(x^2+y^2) = -10y' })).toMatchObject({ mistake: 'po_cos_as_x' })
    // The right equation under the same root stays right.
    expect(says(circleToRectangularDraft(12, 'cos').parts[0]!, '(x²+y²) = 12x')).toBe('correct')
  })
  it('sends r = c csc θ and r = a to the step that works', () => {
    for (const fn of ['cos', 'sin'] as const) {
      const part = lineToRectangularDraft(-3, fn).parts[0]!
      expect(part.nudge).toMatch(/secant or a cosecant one over/)
      expect(part.ruleCard).toBe('po-line')
      for (const text of [part.nudge, part.wrongNote]) expect(text).not.toMatch(/multiply by r/i)
    }
    expect(POLAR.cards.find((c) => c.id === 'po-line')!.body).toMatch(/csc θ is one over sin θ/)
    expect(aroundPoleDraft(5).parts[0]!.nudge).not.toMatch(/multiply by r/i)
    expect(circleToRectangularDraft(6, 'cos').parts[0]!.nudge).toMatch(/multiply by r/i)
  })
  it('says something true to whoever crossed sec with csc, not only to whoever crossed x with y', () => {
    for (const part of [lineToRectangularDraft(-3, 'sin').parts[0]!, lineToPolarDraft(-9, 'cos').parts[0]!]) {
      const { witness } = part.traps.find((t) => t.id === 'po_xy_swapped')!
      expect(witness).not.toMatch(/You matched/)
      expect(witness).toMatch(/one over/)
    }
  })
})

describe('po.graph, by hand', () => {
  it('r = 3 + 3 cos θ', () => expectDraft(limaconDraft(3, 3, 'cos'), { a: 'cardioid', b: 'horizontal', c: '6' }, { b: { po_axis_swapped: 'vertical' }, c: { po_max_first_number: '3' } }))
  it('r = 2 − 4 sin θ', () => expectDraft(limaconDraft(2, -4, 'sin'), { a: 'loop', b: 'vertical', c: '6' }, { a: { po_loop_missed: 'plain' }, b: { po_axis_swapped: 'horizontal' }, c: { po_max_first_number: '2' } }))
  it('r = 5 + 2 cos θ', () => expectDraft(limaconDraft(5, 2, 'cos'), { a: 'plain', b: 'horizontal', c: '7' }, { b: { po_axis_swapped: 'vertical' }, c: { po_max_first_number: '5' } }))
  it('r = 5 sin 2θ', () => expectDraft(roseDraft(5, 2, 'sin'), { a: 'rose', b: '4' }, { b: { po_petals_not_doubled: '2' } }))
  it('r = 4 cos 3θ', () => expectDraft(roseDraft(4, 3, 'cos'), { a: 'rose', b: '3' }, { b: { po_petals_doubled: '6' } }))
  it('r = 6 sin θ', () => expectDraft(circleDraft(6, 'sin'), { a: 'circle', b: 'vertical' }, { b: { po_axis_swapped: 'horizontal' } }))
  it('does not call an opening of the angle a turn, which is a whole one everywhere else here', () => {
    for (const d of [limaconDraft(3, 3, 'cos'), circleDraft(6, 'sin')]) expect(d.parts[1]!.nudge).not.toMatch(/turn/)
  })
  it('keeps the number of parts to itself until the curve is named, and lists the same cards for every curve', () => {
    const drafts = [limaconDraft(3, 3, 'cos'), limaconDraft(2, -4, 'sin'), roseDraft(5, 2, 'sin'), circleDraft(6, 'sin')]
    for (const d of drafts) expect([d.countAfter, d.title, d.parts[0]!.ask, d.parts[0]!.ruleCard, d.parts[0]!.nudge, d.cards]).toEqual(['a', drafts[0]!.title, drafts[0]!.parts[0]!.ask, 'po-names', drafts[0]!.parts[0]!.nudge, drafts[0]!.cards])
  })
})

// --- solved again from the printed words, with plain Math and none of the lesson's code ------------------------------

/** "5π/6" or "(11π)/6" in radians; "-3√2" or "5√3" as a number. */
function valueIn(text: string): number {
  const s = text.replace(/[−–]/g, '-').replace(/[()\s]/g, '')
  const angle = /^(-?\d*)π(?:\/(\d+))?$/.exec(s)
  if (angle) return ((angle[1] === '' ? 1 : angle[1] === '-' ? -1 : Number(angle[1])) * Math.PI) / Number(angle[2] ?? 1)
  const root = /^(-?\d*)√(\d+)$/.exec(s)
  if (root) return (root[1] === '' ? 1 : root[1] === '-' ? -1 : Number(root[1])) * Math.sqrt(Number(root[2]))
  if (!/^-?\d+$/.test(s)) throw new Error(`cannot read ${text}`)
  return Number(s)
}

const TURN = 2 * Math.PI

solveAgain(POLAR, 'po.points', (p: PartsAnswer) => {
  const said = readPlain(p.prompt)
  const [, first, second] = /coordinates \((.+?), ?(.+?)\)(?:\.|$)/.exec(said.replace(/ and .*$/, ''))!
  const [u, v] = [valueIn(first!), valueIn(second!)]
  if (/rectangular/.test(said)) {
    // Try every multiple of π/12 and keep the one that lands on the point.
    const size = Math.sqrt(u * u + v * v)
    const hit = Array.from({ length: 24 }, (_, k) => (k * TURN) / 24).filter((t) => Math.hypot(size * Math.cos(t) - u, size * Math.sin(t) - v) < 1e-9)
    expect(hit).toHaveLength(1)
    return { a: size, b: hit[0]! }
  }
  const [x, y] = [u * Math.cos(v), u * Math.sin(v)]
  if (!/another name/.test(said)) return { a: [x, y] }
  const hit = Array.from({ length: 24 }, (_, k) => (k * TURN) / 24).filter((t) => Math.hypot(-u * Math.cos(t) - x, -u * Math.sin(t) - y) < 1e-9)
  expect(hit).toHaveLength(1)
  return { a: hit[0]! }
})

/** A printed or stored formula as a function of the named letters. */
function functionIn(text: string, letters: string[]): (...values: number[]) => number {
  const js = readPlain(`$${text}$`)
    .replace(/[−–]/g, '-')
    .replace(/\s+/g, '')
    .replace(/(sin|cos|sec|csc)\(?(\d*)θ\)?/g, (_, fn: string, n: string) => `F.${fn}(${n || 1}*T)`)
    .replace(/(\d|\))(?=[F(xyr])/g, '$1*')
    .replace(/([xyr])(?=[F(])/g, '$1*')
    .replace(/\^/g, '**')
    .replace(/^-F/, '-1*F')
  const F = { sin: Math.sin, cos: Math.cos, sec: (t: number) => 1 / Math.cos(t), csc: (t: number) => 1 / Math.sin(t) }
  const made = new Function('F', ...letters.map((l) => (l === 'θ' ? 'T' : l)), `return ${js}`) as (...values: unknown[]) => number
  return (...values) => made(F, ...values)
}

/** How far a point is from solving "left = right", as a share of the sizes. */
function gap(equation: string, x: number, y: number): number {
  const [l, r] = equation.split('=').map((side) => functionIn(side, ['x', 'y'])(x, y)) as [number, number]
  return Math.abs(l - r) / (1 + Math.abs(l) + Math.abs(r))
}

const ANGLES = Array.from({ length: 37 }, (_, i) => 0.05 + (i * TURN) / 37.3)
const printedMath = (text: string): string => /\$([^$]*=[^$]*)\$/.exec(text)![1]!

solveAgain(POLAR, 'po.equation', (p: PartsAnswer) => {
  const [first] = p.parts
  const given = printedMath(p.prompt)
  if (first!.kind === 'expression') {
    // Points of the lesson's polar curve have to lie on the printed curve.
    const r = functionIn(first!.answer.replace(/^r *= */, ''), ['θ'])
    const points = ANGLES.map((t) => [r(t) * Math.cos(t), r(t) * Math.sin(t)] as const).filter(([x, y]) => Math.hypot(x, y) < 200)
    const good = points.length > 20 && points.every(([x, y]) => gap(given, x, y) < 1e-9) && points.some(([x, y]) => Math.hypot(x, y) > 0.1)
    return { a: good ? first!.answer : 'r = 0' }
  }
  if (first!.kind !== 'equation') throw new Error('expected an equation')
  const r = functionIn(given.replace(/^r *= */, ''), ['θ'])
  const points = ANGLES.map((t) => [r(t) * Math.cos(t), r(t) * Math.sin(t)] as const).filter(([x, y]) => Math.hypot(x, y) < 200)
  const { answer } = first!
  const good = points.every(([x, y]) => gap(answer, x, y) < 1e-9) && points.filter(([x, y]) => gap(answer, x + 0.31, y + 0.47) > 1e-6).length > 30
  // The circle's center and radius from the box around its points.
  const span = (i: 0 | 1): [number, number] => {
    const all = Array.from({ length: 720 }, (_, k) => (k * TURN) / 720).map((t) => r(t) * (i === 0 ? Math.cos(t) : Math.sin(t)))
    return [Math.min(...all), Math.max(...all)]
  }
  if (p.parts.length === 1) return { a: good ? answer : 'x + y = 12345' }
  const [x, y] = [span(0), span(1)]
  const tidy = (v: number): number => Math.round(v * 2) / 2
  const [radius, center] = [(x[1] - x[0]) / 2, [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2]]
  expect(Math.abs(radius - tidy(radius))).toBeLessThan(1e-3)
  return { a: good ? answer : 'x + y = 12345', b: tidy(radius), c: center.map(tidy) }
})

solveAgain(POLAR, 'po.graph', (p: PartsAnswer) => {
  const r = functionIn(printedMath(p.prompt).replace(/^r *= */, ''), ['θ'])
  const steps = 7200
  const all = Array.from({ length: steps }, (_, k) => r((k * TURN) / steps))
  const [low, high] = [Math.min(...all), Math.max(...all)]
  const reach = Math.max(-low, high)
  const alike = (f: (t: number) => number): boolean => [0.3, 0.9, 1.7, 2.6].every((t) => Math.abs(r(t) - r(f(t))) < 1e-9)
  const axis = alike((t) => -t) ? 'horizontal' : alike((t) => Math.PI - t) ? 'vertical' : 'neither'
  if (Math.abs(low + high) < 1e-9) {
    // As far one way as the other: a circle, or petals. Count the different places farthest from the pole.
    const tips = new Set(
      all.flatMap((v, k) => {
        if (Math.abs(Math.abs(v) - reach) > 1e-9) return []
        const t = (k * TURN) / steps
        return [`${Math.round(v * Math.cos(t) * 1000) + 0},${Math.round(v * Math.sin(t) * 1000) + 0}`]
      }),
    )
    return tips.size === 1 ? { a: 'circle', b: axis } : { a: 'rose', b: tips.size }
  }
  const name = Math.abs(low) < 1e-9 ? 'cardioid' : low < 0 ? 'loop' : 'plain'
  return { a: name, b: axis, c: Math.round(reach * 1e6) / 1e6 }
})

it('reads the numbers of a prompt the way the tests above do', () => {
  expect(readNumbers(circleToRectangularDraft(6, 'cos').prompt)).toEqual([6])
})
