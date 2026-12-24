import { describe, expect, it } from 'vitest'
import { richToPlain } from '../../rich'
import { testGolden, testSatItems } from '../../testkit'
import { itemsOf, numbersIn, templateOf, testPlaces, testSolved, testWritten } from './data.checks'
import golden from './golden/psda.inference.json'
import def from './psda.inference.items'

testSatItems(def)
testGolden(def, golden)
testPlaces(def)
testWritten(def)

describe('worked by hand', () => {
  it('140 of 400 is 35%, so 65% do not; 60% of 12,000 is 7,200', () => {
    const built = templateOf(def, 'st.sm-least').build({ s: { n: 400, m: 5 }, N: 12000, p: 35, c: 0 })!
    expect(richToPlain(built.question)).toBe(
      'In a random sample of 400 of the 12,000 households in a town, 140 compost at home. The margin of error is 5 percentage points. Based on this, what is the least plausible number of households in the town that do not compost at home?',
    )
    expect(built.answer).toBe(7200)
    // 70%, 65%, 30% and 40% of 12,000; 7,800 less 5; 60% of 400; 55% of 12,000
    expect(built.pool.map((w) => (typeof w.value === 'object' ? w.value.n / w.value.d : w.value))).toEqual([8400, 7800, 3600, 4800, 7795, 240, 6600])
  })

  it('620 of 1,000 is 62%, so 38% do not; 35% of 20,500 is 7,175', () => {
    expect(templateOf(def, 'st.sm-least').build({ s: { n: 1000, m: 3 }, N: 20500, p: 62, c: 3 })!.answer).toBe(7175)
  })

  it('43% of 3,200 with 4 points: 47% is 1,504; 43 + 40 = 83% is 2,656; 57 + 4 = 61% is 1,952', () => {
    const built = templateOf(def, 'st.sm-count').build({ N: 3200, p: 43, m: 4, c: 0 })!
    expect(built.answer).toBe(1504)
    expect(built.pool.slice(5).map((w) => w.value)).toEqual([2656, 1952])
  })
})

describe('by another way than the template took', () => {
  testSolved(def, 'st.sm-estimate', (q) => {
    const [N, n, k] = numbersIn(q)
    return (N! / n!) * k!
  })
  testSolved(def, 'st.sm-count', (q) => {
    // The estimate and the margin as counts of their own.
    const [N, p, m] = numbersIn(q)
    return (N! * p!) / 100 + (N! * m!) / 100
  })
  testSolved(def, 'st.sm-least', (q) => {
    // Everybody, less the greatest plausible number of the others.
    const [n, N, k, m] = numbersIn(q)
    return N! - ((k! / n!) * N! + (m! / 100) * N!)
  })

  it('st.sm-least: the margin of error is one that a sample of this size has', () => {
    for (const item of itemsOf(def, 'st.sm-least', 200)) {
      const [n, N, k, m] = numbersIn(richToPlain(item.question))
      const p = k! / n!
      const real = 196 * Math.sqrt((p * (1 - p)) / n!)
      expect(Math.abs(real - m!), item.ref).toBeLessThan(1.3)
      expect(N! / n!).toBeGreaterThanOrEqual(8)
    }
  })

  it('st.sm-interval and st.sm-size: the margin of error is one that a sample of this size has', () => {
    for (const item of itemsOf(def, 'st.sm-interval', 300)) {
      const [n, p, m] = numbersIn(richToPlain(item.question))
      expect(Math.abs(196 * Math.sqrt(((p! / 100) * (1 - p! / 100)) / n!) - m!), item.ref).toBeLessThanOrEqual(0.5)
    }
    for (const item of itemsOf(def, 'st.sm-size', 300)) {
      const [n, m] = numbersIn(richToPlain(item.question))
      expect(Math.abs(98 / Math.sqrt(n!) - m!), item.ref).toBeLessThanOrEqual(0.5)
    }
  })

  it('st.sm-interval and st.sm-size: the numbers in the right choice follow from the question', () => {
    for (const item of itemsOf(def, 'st.sm-interval', 200)) {
      const [, p, m] = numbersIn(richToPlain(item.question))
      const right = richToPlain(item.choices.find((c) => c.right)!.text)
      expect(numbersIn(right)).toEqual([p! - m!, p! + m!])
      expect(right).toMatch(/ of all the /)
    }
    for (const item of itemsOf(def, 'st.sm-size', 200)) {
      const [n] = numbersIn(richToPlain(item.question))
      const larger = item.choices.filter((c) => /random sample of/.test(c.text) && numbersIn(c.text)[0]! > n!)
      expect(larger.map((c) => c.right)).toEqual([true])
    }
  })
})
