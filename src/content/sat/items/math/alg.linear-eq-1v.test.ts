import { describe, expect, it } from 'vitest'
import { templateItem } from '../../build'
import { choiceValue, richToPlain } from '../../rich'
import { testGolden, testSatItems } from '../../testkit'
import { gradeTyped } from '../../typed'
import type { MathTemplate } from '../../math/kit'
import golden from './golden/alg.linear-eq-1v.json'
import def from './alg.linear-eq-1v.items'

testSatItems(def)
testGolden(def, golden)

const template = (id: string) => def.templates!.find((t) => t.id === id) as MathTemplate

describe('worked by hand', () => {
  it('3(x - 4) = x + 2: 3x - 12 = x + 2, 2x = 14, x = 7', () => {
    const built = template('st.le1-solve').build({ a: 3, b: -4, c: 1, x: 7 })!
    expect(richToPlain(built.question)).toBe('What value of x makes 3(x − 4) = x + 2 true?')
    expect(built.answer).toBe(7)
    // Forgetting to multiply the -4: 3x - 4 = x + 2, so x = 3. Adding x instead: 4x = 14. Not dividing: 14.
    expect(built.pool.map((w) => w.value)).toEqual([{ n: 3, d: 1 }, { n: 7, d: 2 }, 14])
  })

  it('$84 plus $12 a day, $144 paid: 60 / 12 = 5 days', () => {
    const built = template('st.le1-story').build({ c: 4, F: 84, R: 12, n: 5 })!
    expect(richToPlain(built.question)).toBe('A van rental costs $84 plus $12 for each day. A family paid $144. For how many days did they rent the van?')
    expect(built.answer).toBe(5)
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
