import { describe, expect, it } from 'vitest'
import { templateItem } from '../../build'
import { choiceValue, richToPlain } from '../../rich'
import { testGolden, testSatItems } from '../../testkit'
import type { MathTemplate } from '../../math/kit'
import { numbersIn, testPlaces, testWritten } from './data.checks'
import golden from './golden/psda.percentages.json'
import def from './psda.percentages.items'

testSatItems(def)
testGolden(def, golden)
testPlaces(def)
testWritten(def)

const template = (id: string) => def.templates!.find((t) => t.id === id) as MathTemplate
const value = (v: unknown) => (typeof v === 'number' ? v : (v as { n: number; d: number }).n / (v as { n: number; d: number }).d)

describe('worked by hand', () => {
  it('$60 after 25% off is 75% of the old price: 60 / 0.75 = 80', () => {
    const built = template('st.pc-reverse').build({ p: 25, O: 80, c: 0 })!
    expect(richToPlain(built.question)).toContain('The sale price is $60.')
    // 25% on top of 60 is 75; 25% off again is 45; 60 + 25 is 85; 60 / 0.25 is 240.
    // 75% on top of 60 is 105; 80 divided by 0.75 once more is 106.67.
    expect(built.pool.map((w) => value(w.value))).toEqual([75, 45, 85, 240, 105, 106.67])
  })

  it('up 20%, down 10%: 100, 120, 108', () => {
    const built = template('st.pc-twice').build({ p: 20, q: 10, c: 0 })!
    expect(value(built.answer)).toBe(108)
    // 100 + 20 - 10; 0.8 of 110; 120; 8 more; 0.9 of 100; 1.1 of 120.
    expect(built.pool.map((w) => value(w.value))).toEqual([110, 88, 120, 8, 90, 132])
  })
})

describe('worked by hand, the wrong values', () => {
  it('70 of 200 seeds: 65, 70 over 130, 0.35, 200 over 70, and the 70 itself', () => {
    const built = template('st.pc-part').build({ N: 200, p: 35, c: 0 })!
    expect(built.pool.map((w) => value(w.value))).toEqual([65, 7000 / 130, 0.35, 200 / 70, 70])
  })

  it('from 80 to 100: 20 over 100, 125, the 20, 0.25, and 80 over 100', () => {
    const built = template('st.pc-change').build({ A: 80, p: 25, c: 0 })!
    expect(built.pool.map((w) => value(w.value))).toEqual([20, 125, 20, 0.25, 80])
  })
})

describe('by another way than the template took', () => {
  it('st.pc-change: the right percent of the first number, added to it, gives the second', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const item = templateItem(def.skill, template('st.pc-change'), seed, 2, 'mc', 'practice')
      if (item.format !== 'mc') throw new Error('asked for mc')
      const [from, to] = numbersIn(richToPlain(item.question))
      for (const c of item.choices) expect(Math.abs(from! + (from! * choiceValue(c.text)!) / 100 - to!) < 1e-9, item.ref).toBe(c.right)
    }
  })
})
