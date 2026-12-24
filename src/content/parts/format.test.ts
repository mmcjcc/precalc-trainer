import katex from 'katex'
import { describe, expect, it } from 'vitest'
import {
  article,
  fixed,
  frac,
  HINTS,
  isReserved,
  piTimes,
  placesPhrase,
  plural,
  poly,
  power,
  pretty,
  radical,
  RESERVED,
  roundTo,
  sci,
  shift,
  signed,
  sum,
  tex,
  thousands,
  thousandsTex,
  toFigs,
} from './format'
import { readExact } from './number'

describe('typed text', () => {
  it('fractions, radicals and multiples of π come in simplest form', () => {
    expect([frac(6, 4), frac(-6, 4), frac(6, -4), frac(8, 4), frac(0, 5), frac(7)]).toEqual(['3/2', '-3/2', '-3/2', '2', '0', '7'])
    expect([radical(1, 18), radical(3, 11, 2), radical(-3, 11, 2), radical(2, 9), radical(1, 5, 2)]).toEqual(['3√2', '(3√11)/2', '-(3√11)/2', '6', '√5/2'])
    expect([piTimes(10), piTimes(3, 2), piTimes(-1, 6), piTimes(0), piTimes(-3, 4)]).toEqual(['10π', '3π/2', '-π/6', '0', '-3π/4'])
    expect(() => frac(1, 0)).toThrow()
  })
  it('polynomials and terms', () => {
    expect(poly([1, -5, 6])).toBe('x^2 - 5x + 6')
    expect(poly([-1, 0, 0, 1], 'n')).toBe('-n^3 + 1')
    expect(poly([[1, 2], [-3, 4]])).toBe('(1/2)x - 3/4')
    expect(poly([0, 0])).toBe('0')
    expect(sum([[2, 'x'], [-1, 'y'], [0, 'z'], [1, '']])).toBe('2x - y + 1')
    expect([signed(3, 'x'), signed(-1, 'x'), signed(0, 'x'), signed(-4)]).toEqual([' + 3x', ' - x', '', ' - 4'])
    expect([shift('x', 3), shift('x', -3), shift('x', 0), shift('y', [1, 2])]).toEqual(['x - 3', 'x + 3', 'x', 'y - 1/2'])
    expect([power('x', 2), power('x', 1), power('x', 0), power('x', -2), power('x + 1', 2), power('2', 'n'), power('2', 'n - 1')]).toEqual(['x^2', 'x', '1', 'x^(-2)', '(x + 1)^2', '2^n', '2^(n - 1)'])
  })
  it('what it writes, the reader reads back in simplest form', () => {
    for (const t of [frac(-7, 3), radical(3, 11, 2), radical(-5, 12, 3), piTimes(5, 6), piTimes(-7, 4), '43', '0']) {
      const r = readExact(t)
      expect(r.ok && !r.read.note, t).toBe(true)
    }
  })
})

describe('rounding', () => {
  it('a half goes away from zero, whatever the last bit of the double says', () => {
    expect([roundTo(2.5, 0), roundTo(-2.5, 0), roundTo(1.005, 2), roundTo(2.675, 2), roundTo(1.005 * 100, 0), roundTo(-0.4, 0)]).toEqual([3, -3, 1.01, 2.68, 101, 0])
    expect([fixed(2.5, 2), fixed(-0.001, 2), fixed(12, 0), fixed(0, 1), fixed(-3.14159, 3), fixed(1e21, 0)]).toEqual(['2.50', '0.00', '12', '0.0', '-3.142', '1000000000000000000000'])
  })
  it('significant figures show', () => {
    expect([toFigs(0.0799, 2), toFigs(1834, 2), toFigs(9.96, 2), toFigs(1.8446e-5, 2), toFigs(-32.7662, 3), toFigs(6.02214e23, 4)]).toEqual(['0.080', '1800', '10.', '1.8 x 10^-5', '-32.8', '6.022 x 10^23'])
    expect(sci(0.00012345, 3)).toBe('1.23 x 10^-4')
  })
  it('phrases, commas and plurals', () => {
    expect([placesPhrase(0), placesPhrase(1), placesPhrase(2), placesPhrase(3)]).toEqual(['to the nearest whole number', 'to the nearest tenth', 'to the nearest hundredth', 'to the nearest thousandth'])
    expect([thousands(1234567), thousands(-12000.5), thousands(999), thousandsTex(12000)]).toEqual(['1,234,567', '−12,000.5', '999', '12{,}000'])
    expect([plural(1, 'meter'), plural(43, 'meter'), plural(0, 'meter'), plural(2, 'foot', 'feet'), plural('1.0', 'gram'), plural(-2, 'degree')]).toEqual(['1 meter', '43 meters', '0 meters', '2 feet', '1.0 grams', '−2 degrees'])
    expect([8, 11, 18, 80, 800, 11000, 110, 1, 43, 180].map(article)).toEqual(['an', 'an', 'an', 'an', 'an', 'an', 'a', 'a', 'a', 'a'])
  })
})

describe('what she reads', () => {
  it.each([
    ['-7/3', '−7/3'],
    ['x^2 - 5x + 6', 'x² − 5x + 6'],
    ['sqrt(5)', '√5'],
    ['3sqrt(x + 1)', '3√(x + 1)'],
    ['1.8 x 10^-5', '1.8 × 10⁻⁵'],
    ['1.8e-5', '1.8 × 10⁻⁵'],
    ['6.022e23', '6.022 × 10²³'],
    ['2^(n-1)', '2ⁿ⁻¹'],
    ['e^(2x)', 'e²ˣ'],
    ['e^(-0.03t)', 'e^(−0.03t)'],
    ['(3π)/2', '3π/2'],
    ['5pi/6', '5π/6'],
    ['4cos(theta)', '4cos(θ)'],
    ['x >= -2', 'x ≥ −2'],
    ['-inf', '−∞'],
    ['3 +- sqrt(5)', '3 ± √5'],
    ['2*x', '2 · x'],
  ])('%s', (text, want) => {
    expect(pretty(text)).toBe(want)
  })
  it.each([
    ['⟨3, -4⟩', '\\langle 3,\\ -4\\rangle '],
    ['(3, -4)', '(3,\\ -4)'],
    ['x^2 + y^2 = 25', 'x^{2}+y^{2}=25'],
    ['x >= -2', 'x\\ge -2'],
    ['-∞', '-\\infty '],
    ['1.8 x 10^-5', '1.8\\times 10^{-5}'],
    ['3π/2', '\\frac{3\\pi }{2}'],
    ['2, 5', '2,\\ 5'],
  ])('tex(%s)', (text, want) => {
    expect(tex(text)).toBe(want)
    expect(() => katex.renderToString(tex(text), { throwOnError: true, strict: 'error' })).not.toThrow()
  })
  it('text that is not math is the lesson’s mistake', () => {
    expect(() => tex('about 5')).toThrow(/parts:/)
  })
})

describe('example numbers', () => {
  it('are recognized in any spelling, and hints use no others', () => {
    expect(['43', '3sqrt(11)', '43 / 2', '−47', '43pi'].map(isReserved)).toEqual([true, true, true, true, true])
    expect(['42', '3√10', '4.3'].map(isReserved)).toEqual([false, false, false])
    const digits = RESERVED.join(' ').match(/\d+(?:\.\d+)?/g)!
    for (const [kind, hint] of Object.entries(HINTS)) for (const n of hint.match(/\d+(?:\.\d+)?/g) ?? []) expect([...digits, '1'], `${kind}: ${hint}`).toContain(n)
  })
})
