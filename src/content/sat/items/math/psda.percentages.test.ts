import { describe, expect, it } from 'vitest'
import { templateItem } from '../../build'
import { choiceValue, richToPlain } from '../../rich'
import { testGolden, testSatItems } from '../../testkit'
import type { MathTemplate } from '../../math/kit'
import golden from './golden/psda.percentages.json'
import def from './psda.percentages.items'

testSatItems(def)
testGolden(def, golden)

const template = (id: string) => def.templates!.find((t) => t.id === id) as MathTemplate
const value = (v: unknown) => (typeof v === 'number' ? v : (v as { n: number; d: number }).n / (v as { n: number; d: number }).d)

describe('worked by hand', () => {
  it('$60 after 25% off is 75% of the old price: 60 / 0.75 = 80', () => {
    const built = template('st.pc-reverse').build({ p: 25, O: 80, c: 0 })!
    expect(richToPlain(built.question)).toContain('The sale price is $60.')
    // 25% on top of 60 is 75; 25% off again is 45; 60 + 25 is 85; 60 / 0.25 is 240.
    expect(built.pool.map((w) => value(w.value))).toEqual([75, 45, 85, 240])
  })

  it('up 20%, down 10%: 100, 120, 108', () => {
    expect(value(template('st.pc-twice').build({ p: 20, q: 10, c: 0 })!.answer)).toBe(108)
  })
})

describe('by another way than the template took', () => {
  it('st.pc-change: the right percent of the first number, added to it, gives the second', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const item = templateItem(def.skill, template('st.pc-change'), seed, 2, 'mc', 'practice')
      if (item.format !== 'mc') throw new Error('asked for mc')
      const [from, to] = richToPlain(item.question).match(/\d+/g)!.map(Number)
      for (const c of item.choices) expect(Math.abs(from! + (from! * choiceValue(c.text)!) / 100 - to!) < 1e-9, item.ref).toBe(c.right)
    }
  })
})
