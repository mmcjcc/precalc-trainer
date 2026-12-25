/**
 * Problems a student can do by hand. Zeros like -2, -1/3 and 5/2 make a fine problem in factored form, but multiplied out they
 * once gave 108x^4 + 450x^3 + 618x^2 + 310x + 53 < 3; and a "rational function" was now and then just 3 or -9x + 15.
 */
import { describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import { rat } from '@/notation'
import type { SignChartsAnswer } from '../signCharts/build'
import type { RationalFnsAnswer } from './build'
import { degreeToFactor, featuresFromText, handSize, polyFromRoots } from './model'

const SEEDS = 400
const ofText = (text: string) => (text.replace(/\^\d+/g, '').match(/\d+/g) ?? []).map(Number)

describe('hand size', () => {
  it('tells a textbook polynomial from a heavy one', () => {
    expect(handSize(polyFromRoots(1, [rat(2), rat(1, 3), rat(-4)]))).toBe(true) // 3x^3 + 5x^2 - 26x + 8
    expect(handSize(polyFromRoots(2, [rat(0), rat(-3), rat(2)]))).toBe(true) // 2x^3 + 2x^2 - 12x
    expect(handSize(polyFromRoots(1, [rat(1), rat(1), rat(-2), rat(3)]))).toBe(true) // x^4 - 3x^3 - 3x^2 + 11x - 6
    expect(handSize(polyFromRoots(2, [rat(5, 2), rat(5)]))).toBe(false) // 4x^2 - 30x + 50
    expect(handSize(polyFromRoots(1, [rat(-2), rat(-1, 3), rat(5, 2)]))).toBe(false) // 6x^3 - x^2 - 27x - 10
    expect(degreeToFactor(polyFromRoots(1, [rat(0), rat(2), rat(-2)]))).toBe(2)
  })

  it.each(['rf.features', 'rf.asymptote'])('%s: a rational function with a vertical asymptote and small numbers', (id) => {
    let cubics = 0
    for (let seed = 0; seed < SEEDS; seed++) {
      const p = generateProblem('rationalFns', id, seed)
      const f = featuresFromText((p.answer as RationalFnsAnswer).f)
      expect(f.vas.length, p.statementText).toBeGreaterThan(0)
      if (p.params.form !== 'standard') continue
      expect(handSize(f.num) && handSize(f.den), p.statementText).toBe(true)
      if (Math.max(degreeToFactor(f.num), degreeToFactor(f.den)) > 2) cubics++
    }
    if (id === 'rf.features') expect(cubics).toBe(0)
  })

  it('writes x first, and a factor that stands alone without parentheses', () => {
    let xFirst = 0
    for (let seed = 0; seed < SEEDS; seed++) {
      for (const text of [
        (generateProblem('rationalFns', 'rf.features', seed).answer as RationalFnsAnswer).f,
        (generateProblem('signCharts', 'sc.rational', seed).answer as SignChartsAnswer).inequality,
      ]) {
        expect(text).not.toMatch(/\)\^?\d?x|\(\([^()]*\)\)/)
        if (/[(\d]x(\^\d)?\(/.test(text)) xFirst++
      }
    }
    expect(xFirst).toBeGreaterThan(40)
  })

  it.each(['sc.poly', 'sc.rational', 'sc.chart'])('%s: small numbers, and never a plain linear inequality', (id) => {
    for (let seed = 0; seed < SEEDS; seed++) {
      const p = generateProblem('signCharts', id, seed)
      const a = p.answer as SignChartsAnswer
      if (!/factored/.test(String(p.params.shape))) for (const n of ofText(a.inequality)) expect(n, a.inequality).toBeLessThanOrEqual(43)
      expect(/\^|\)\(|x\(|\)x|\//.test(a.inequality), a.inequality).toBe(true)
    }
  })
})
