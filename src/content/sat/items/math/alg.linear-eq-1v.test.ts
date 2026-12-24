import { describe, expect, it } from 'vitest'
import { templateItem } from '../../build'
import { choiceValue, richToPlain } from '../../rich'
import { testGolden, testSatItems } from '../../testkit'
import { gradeTyped } from '../../typed'
import type { MathTemplate } from '../../math/kit'
import golden from './golden/alg.linear-eq-1v.json'
import def from './alg.linear-eq-1v.items'
import { mcItems, testEveryPlace, testPlaces } from './algebra.testkit'

testSatItems(def)
testGolden(def, golden)

const template = (id: string) => def.templates!.find((t) => t.id === id) as MathTemplate

describe('worked by hand', () => {
  it('3(x - 4) = x + 2: 3x - 12 = x + 2, 2x = 14, x = 7', () => {
    const built = template('st.le1-solve').build({ a: 3, b: -4, c: 1, x: 7 })!
    expect(richToPlain(built.question)).toBe('What value of x makes 3(x − 4) = x + 2 true?')
    expect(built.answer).toBe(7)
    // Forgetting to multiply the -4: 3x - 4 = x + 2, so x = 3. Adding x instead: 4x = 14. Not dividing: 14.
    // The sign: -7. Taking 12 away on the right instead of adding it: 2x = -10. Taking 2 away instead of dividing: 12.
    expect(built.pool.map((w) => w.value)).toEqual([{ n: 3, d: 1 }, { n: 7, d: 2 }, 14, -7, { n: -5, d: 1 }, 12])
  })

  it('$84 plus $12 a day, $144 paid: 60 / 12 = 5 days', () => {
    const built = template('st.le1-story').build({ c: 4, F: 84, R: 12, n: 5 })!
    expect(richToPlain(built.question)).toBe('A van rental costs $84 plus $12 for each day. A family paid $144. For how many days did they rent the van?')
    expect(built.answer).toBe(5)
    // 144/12 = 12, 228/12 = 19, 60, 5 - 1, 144/96 = 1.5 (rounded 1). 60 - 84 is below 0, so taking 84 off twice gives nothing.
    expect(built.pool.map((w) => w.value)).toEqual([{ n: 12, d: 1 }, { n: 19, d: 1 }, 60, 4, { n: 3, d: 2 }, 1])
  })

  it('$20 plus $16 each, $212 paid: 192 / 16 = 12; with remainders the wrong counts are rounded down', () => {
    const built = template('st.le1-story').build({ c: 1, F: 20, R: 16, n: 12 })!
    expect(richToPlain(built.question)).toBe('A party room costs $20 to reserve and $16 for each guest. One party cost $212. How many guests came?')
    // 212/16 = 13.25, 232/16 = 14.5, 212/36 = 5.9, 172/16 = 10.75.
    expect(built.pool.slice(5).map((w) => w.value)).toEqual([13, 14, 5, 10])
  })

  it('when 5x + 9 = 23, 10x + 3 is 2 · 14 + 3 = 31', () => {
    const built = template('st.le1-expr').build({ p: 5, q: 9, u: 14, m: 2, n: 3 })!
    expect(richToPlain(built.question)).toBe('If 5x + 9 = 23, what is the value of 10x + 3?')
    expect(built.answer).toBe(31)
    // x; 28; 2 · 23 + 3; then 14 + 3, 28 - 3, 2 · 17, and 5x taken as 23 + 9 = 32: 64 + 3.
    expect(built.pool.map((w) => w.value)).toEqual([{ n: 14, d: 5 }, 28, 49, 17, 25, 34, 67])
  })
})

describe('by another way than the template took', () => {
  /** x put back into the printed equation. */
  it('st.le1-solve: the right choice, and no other, makes the two sides equal', () => {
    const t = template('st.le1-solve')
    for (let seed = 1; seed <= 200; seed++) {
      const item = templateItem(def.skill, t, seed, 1, 'mc', 'practice')
      if (item.format !== 'mc') throw new Error('asked for mc')
      const m = /makes (\d+)\(x ([+−]) (\d+)\) = (−?\d*)x ([+−]) (\d+) true/.exec(richToPlain(item.question))!
      const n = (s: string) => Number(s.replace('−', '-'))
      const holds = (x: number) => n(m[1]!) * (x + n(m[2]! + m[3]!)) === (m[4] === '' ? 1 : n(m[4]!)) * x + n(m[5]! + m[6]!)
      for (const c of item.choices) expect(holds(choiceValue(c.text)!), `${item.ref}: ${richToPlain(c.text)}`).toBe(c.right)
    }
  })

  it('st.le1-story: a typed slip gets its name', () => {
    const item = templateItem(def.skill, template('st.le1-story'), 5, 1, 'typed', 'practice')
    if (item.format !== 'typed') throw new Error('asked for typed')
    expect(gradeTyped(item.accept[0]!, item).verdict).toBe('right')
    for (const t of item.traps) expect(gradeTyped(t.value, item)).toMatchObject({ verdict: 'wrong', slip: t.slip })
  })
})

describe('stories', () => {
  const asked = (id: string) => mcItems(def, id, 300).map((i) => richToPlain(i.question))

  it('st.le1-story: no article in front of an amount ("a $80 fee")', () => {
    expect(asked('st.le1-story').filter((q) => /\ban? \$/.test(q))).toEqual([])
  })

  it('st.le1-story and st.le1-meet: nobody works for $5 an hour, and no plant grows 11 millimeters an hour', () => {
    expect([...asked('st.le1-story'), ...asked('st.le1-meet')].filter((q) => /plumber|plant is/.test(q))).toEqual([])
  })
})

testPlaces(def)
for (const id of ['st.le1-solve', 'st.le1-story', 'st.le1-expr', 'st.le1-always']) testEveryPlace(def, id, 8)
