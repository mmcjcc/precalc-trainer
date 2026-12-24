import { describe, expect, it } from 'vitest'
import { testGolden, testSatItems } from '../../testkit'
import { rat } from '../../math/kit'
import { choiceValue } from '../../rich'
import { itemsOf, numbersIn, templateOf, testPlaces, testSolved, testWritten } from './data.checks'
import golden from './golden/psda.ratios-rates.json'
import def from './psda.ratios-rates.items'

testSatItems(def)
testGolden(def, golden)
testPlaces(def)
testWritten(def)

describe('worked by hand', () => {
  it('54 pages in 6 minutes: 9 a minute, 18 minutes make 162, two hours 1080', () => {
    const built = templateOf(def, 'st.ra-rate').build({ u: 9, q: 6, H: 2, c: 0 })!
    expect(built.answer).toBe(1080)
    // 9 · 2, 54 · 120, 9 · 60, 9 · 200, 54 · 2
    expect(built.pool.map((w) => w.value)).toEqual([18, 6480, 540, 1800, 108])
  })

  it('66 yards a minute is 198 feet a minute, 3.3 feet a second', () => {
    expect(templateOf(def, 'st.ra-units').build({ c: 4, v: rat(66) })!.answer).toEqual(rat(33, 10))
  })

  it('a block of 8 by 5 by 3 at 2.7: 120 cubic centimeters, 324 grams; a cube of 8: 512 · 2.7; faces 2(40 + 15 + 24) = 158, times 2.7', () => {
    const built = templateOf(def, 'st.ra-density').build({ a: 8, b: 5, c: 3, d: rat(27, 10), m: 'metal' })!
    expect(built.answer).toEqual(rat(324))
    expect(built.pool.slice(3).map((w) => w.value)).toEqual([rat(13824, 10), rat(4266, 10)])
  })
})

/** Feet, seconds, liters: the size of each unit in one base unit of its kind. */
const SIZE: Record<string, number> = {
  liters: 1000, milliliters: 1, kilometers: 100_000, meters: 100, centimeters: 1, gallons: 128, ounces: 1, miles: 5280, yards: 3, feet: 1,
  hour: 3600, minute: 60, second: 1,
}

describe('by another way than the template took', () => {
  testSolved(def, 'st.ra-rate', (q) => {
    const [amount, minutes, hours] = numbersIn(q.replace('3D', ''))
    return (amount! * hours! * 60) / minutes!
  })
  testSolved(def, 'st.ra-units', (q) => {
    const [, v, a, b] = /at ([\d.]+) (\w+) per (\w+)\./.exec(q)!
    const [, c, d] = /in (\w+) per (\w+)\?/.exec(q)!
    return ((Number(v) * SIZE[a!]!) / SIZE[b!]!) * (SIZE[d!]! / SIZE[c!]!)
  })
  it('st.ra-units: a wrong value of a sensible size is always there, and none is absurd', () => {
    for (const item of itemsOf(def, 'st.ra-units', 400)) {
      const right = choiceValue(item.choices.find((c) => c.right)!.text)!
      const off = item.choices.filter((c) => !c.right).map((c) => Math.exp(Math.abs(Math.log(choiceValue(c.text)! / right))))
      expect(Math.min(...off), item.ref).toBeLessThanOrEqual(50)
      expect(Math.max(...off), item.ref).toBeLessThan(6000)
    }
  })
  testSolved(def, 'st.ra-part', (q) => {
    const [a, b, N] = numbersIn(q)
    return N! - (N! * b!) / (a! + b!)
  })
  testSolved(def, 'st.ra-area', (q) => {
    const [L, W] = numbersIn(q)
    return (L! / 3) * (W! / 3)
  })
  testSolved(def, 'st.ra-density', (q) => {
    const [a, b, c, d] = numbersIn(q)
    return a! * b! * c! * d!
  })
  testSolved(def, 'st.ra-map', (q) => {
    const [, k, a, b, D] = numbersIn(q)
    return k! * a! * (k! * b!) * D!
  })
})
