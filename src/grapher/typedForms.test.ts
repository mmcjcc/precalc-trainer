/** Rows typed the way they are printed, or the way a phone writes them. */
import { describe, expect, it } from 'vitest'
import { buildModel, evaluateConstant } from './model'
import { inX, parseRows } from './parse'

function model(text: string, mode: 'rad' | 'deg' = 'rad') {
  const m = buildModel([{ id: 'r', text }])
  m.setMode(mode)
  return m
}
const errorOf = (text: string) => {
  const m = model(text)
  if (!m.rows[0]!.error) m.draw(0)
  return m.rows[0]!.error?.message ?? null
}
/** The row draws f, with no slider. */
function draws(text: string, f: (x: number) => number, mode: 'rad' | 'deg' = 'rad') {
  const m = model(text, mode)
  expect(m.rows[0]!.error, text).toBeNull()
  expect(m.sliders, text).toEqual([])
  const c = m.curve(0)!
  for (const x of [-2.7, -1.5, 0.4, 1, 2.3]) {
    const got = c.allow && !c.allow(x) ? NaN : c.f(x)
    if (Number.isNaN(f(x))) expect(Number.isFinite(got), `${text} at ${x}`).toBe(false)
    else expect(got, `${text} at ${x}`).toBeCloseTo(f(x), 9)
  }
}
const { abs, sin, cos, tan, log2 } = Math

describe('the same curve in another spelling', () => {
  it.each<[string, (x: number) => number]>([
    ['y = sec(x)', (x) => 1 / cos(x)],
    ['y = 2csc(2x) + 1', (x) => 2 / sin(2 * x) + 1],
    ['y = xcot(x)', (x) => x / tan(x)],
    ['y = arcsin(x)', (x) => (abs(x) <= 1 ? Math.asin(x) : NaN)],
    ['y = arccos(x)', (x) => (abs(x) <= 1 ? Math.acos(x) : NaN)],
    ['y = arctan(x)', Math.atan],
    ['y = tan^-1(x)', Math.atan],
    ['y = tan⁻¹(x)', Math.atan],
    ['y = int(x)', Math.floor],
    ['y = sin²(x)', (x) => sin(x) ** 2],
    ['y = sec^2(x)', (x) => 1 / cos(x) ** 2],
    ['y = x⁴ - x²', (x) => x ** 4 - x ** 2],
    ['y = x**2', (x) => x * x],
    ['y = √x', (x) => (x >= 0 ? Math.sqrt(x) : NaN)],
    ['y = 4½x', (x) => 4.5 * x],
    ['y = ½x + 3', (x) => x / 2 + 3],
    ['y = 1 1/2 x', (x) => 1.5 * x],
    ['y = 2ˣ', (x) => 2 ** x],
    ['y = log₂(x)', (x) => (x > 0 ? log2(x) : NaN)],
    ['y = 1,000(1.05)^x', (x) => 1000 * 1.05 ** x],
    ['y = 2[x + 1]', (x) => 2 * (x + 1)],
    ['y = |2|x| - 3|', (x) => abs(2 * abs(x) - 3)],
    ['y = |x| + |x - 1|', (x) => abs(x) + abs(x - 1)],
    ['y(x) = 2x + 1', (x) => 2 * x + 1],
    ['y = x + 1 {x < 0 or x > 1}', (x) => (x < 0 || x > 1 ? x + 1 : NaN)],
    ['y = x + 1 {x > 0 AND x < 2}', (x) => (x > 0 && x < 2 ? x + 1 : NaN)],
    ['y = x {x => 1}', (x) => (x >= 1 ? x : NaN)],
  ])('%s', (text, f) => draws(text, f))

  it('sec, csc and cot in degrees: the exact values, and nothing where they have none', () => {
    const at = (text: string, x: number) => model(text, 'deg').curve(0)!.f(x)
    expect(at('y = sec(x)', 60)).toBeCloseTo(2, 12)
    expect(at('y = csc(x)', 30)).toBeCloseTo(2, 12)
    expect(at('y = cot(x)', 45)).toBeCloseTo(1, 12)
    expect(at('y = cot(x)', 90)).toBe(0)
    for (const [text, x] of [['y = sec(x)', 90], ['y = csc(x)', 180], ['y = cot(x)', 0]] as const) expect(at(text, x)).toBeNaN()
  })

  it.each([
    ['y => 2x + 1', '>='],
    ['y =< 2x + 1', '<='],
  ])('%s shades like y %s', (text, op) => {
    expect(parseRows([text]).rows[0]!.shape).toMatchObject({ kind: 'region', op })
  })

  it.each([
    ['(2,3) (4,5)', 2],
    ['(2,3); (4,5)', 2],
    ['(2,3) and (4,5)', 2],
    ['(2,3), (4,5), and (6,7)', 3],
    ['A(2,3)', 1],
    ['A(2, 3), B(4, 5)', 2],
    ['P₁(2,3)', 1],
  ])('%s: %s points', (text, n) => {
    const p = parseRows([text])
    expect(p.rows[0]!.shape.kind).toBe('points')
    expect(p.rows[0]!.shape).toMatchObject({ points: { length: n } })
    expect(p.sliders).toEqual([])
  })

  it.each([
    ['1,200', 1200],
    ['1 1/2', 1.5],
    ['3½', 3.5],
    ['π/2', Math.PI / 2],
    ['.5', 0.5],
    ['1 2', null],
    ['?', null],
  ])('a number box reads %s as %s', (text, v) => expect(evaluateConstant(text)).toBe(v))
})

describe('sent back with what to type', () => {
  it('what a message says to type is that function', () => {
    draws('y = (e^x - e^(-x))/2', Math.sinh)
    draws('y = (e^x + e^(-x))/2', Math.cosh)
    draws('y = (e^x - e^(-x))/(e^x + e^(-x))', Math.tanh)
    draws('y = ln(x + sqrt(x^2 + 1))', Math.asinh)
    draws('y = ln(x + sqrt(x^2 - 1))', (x) => (x >= 1 ? Math.acosh(x) : NaN))
    draws('y = ln((1 + x)/(1 - x))/2', (x) => (abs(x) < 1 ? Math.atanh(x) : NaN))
  })

  it.each([
    ['y = sinh(x)', /There is no sinh here. Type \(e\^x/],
    ['y = atanh(x)', /There is no atanh here/],
    ['y = arcsec(x)', /acos\(1\/x\)/],
    ['y = asec(x)', /a\*sec\(x\)/],
    ['y = mod(x)', /a function called mod/],
    ['y = sec x', /sec needs parentheses/],
    ['y = sin(30°)', /Leave out the °/],
    ['y = 15% x', /0\.15 for 15%/],
    ['y = ±sqrt(25 - x^2)', /two rows/],
    ['A = (2, 3)', /without its name/],
    ['(2,3),', /missing after the last point/],
    ['(2,3) + 1', /comma/],
    ['y = 2 3x', /only a space between them/],
    ['y = 2(x + 1', /closing \) is missing/],
  ])('%s', (text, words) => expect(errorOf(text)).toMatch(words))

  it('letters she multiplies stay sliders', () => {
    for (const [text, letters] of [['y = ab(x - h)', 'abh'], ['y = a sin(b x) + k', 'abk'], ['y = mx + b', 'mb']] as const) {
      const m = model(text)
      expect(m.rows[0]!.error, text).toBeNull()
      expect(m.sliders.join(''), text).toBe(letters)
    }
  })
})

describe('a formula from class, in letters of its own', () => {
  it.each([
    ['s = -16t^2 + 64t', 'y = -16x^2 + 64x'], ['A = w(20 - w)', 'y = x(20 - x)'], ['P = 100(1.05)^t', 'y = 100(1.05)^x'], ['V=4/3 pi r^3', 'y = 4/3 pi x^3'], ['d = 2sqrt(t)', 'y = 2sqrt(x)'],
    ['h(t) = -16t^2 + 64t', 'h(x) = -16x^2 + 64x'], ['h(t) = -16t^2 + vt + 6', 'h(x) = -16x^2 + vx + 6'], ['s = e^(2t)', 'y = e^(2x)'],
  ])('%s as a curve is %s', (text, curve) => expect(inX(text)).toBe(curve))
  it.each(['y = 3t + 1x', 'm = 3', 'c = sqrt(a^2 + b^2)', 'x = 3', 't^2 + 1', 'f(x) = 2x', 'h(t) = 5', 'h(t) = 2x + t'])('%s has no such curve', (text) => expect(inX(text)).toBeNull())

  it('theta typed as a word is the angle, not the letters t, h, e, t, a', () => {
    for (const [typed, same] of [['y = sin(theta)', 'y = sin(x)'], ['y = 2sin(3theta)', 'y = 2sin(3x)'], ['y = cos(2 Theta)', 'y = cos(2x)']] as const) {
      const [a, b] = [parseRows([typed]), parseRows([same])]
      expect(a.sliders, typed).toEqual([])
      expect(a.rows[0]!.shape.kind, typed).toBe(b.rows[0]!.shape.kind)
    }
    expect(parseRows(['r = 2cos(theta)']).rows[0]!.shape).toMatchObject({ kind: 'error' })
  })
})
