import { describe, expect, it } from 'vitest'
import { choiceValue, richToPlain } from '../../rich'
import { testGolden, testSatItems } from '../../testkit'
import type { SatMcItem } from '../../types'
import golden from './golden/alg.systems-linear.json'
import def from './alg.systems-linear.items'
import { mcItems, plotOf, read, template, testPlaces } from './algebra.testkit'

testSatItems(def)
testGolden(def, golden)

describe('worked by hand', () => {
  it('3x + 2y = 16 and x − 2y = 0: 4x = 16, x = 4', () => {
    const built = template(def, 'st.sy-solve').build({ a: 3, b: 2, c: 1, x: 4, y: 2 })!
    expect(richToPlain(built.question)).toBe('The solution of the system 3x + 2y = 16 and x − 2y = 0 is (x, y). What is the value of x?')
    expect(built.answer).toBe(4)
  })

  it('10 baskets, $9 and $4, $65: 65 − 40 = 25, 25 / 5 = 5 is the even split, so it is refused; $70 gives 6', () => {
    expect(template(def, 'st.sy-story').build({ A: 9, B: 4, x: 5, y: 5, c: 1 })).toBeNull()
    const built = template(def, 'st.sy-story').build({ A: 9, B: 4, x: 6, y: 4, c: 1 })!
    expect(richToPlain(built.question)).toBe('A farm stand sold 10 baskets: large baskets at $9 each and small baskets at $4 each. In all, the sales came to $70. How many of them were large baskets?')
    expect(built.pool.map((w) => w.value)).toEqual([4, 5, { n: 10, d: 3 }, 30, 5])
  })
})

/** ax + by = c, as the numbers a, b, c; "kx" counts as 0. */
function equations(item: SatMcItem): [number, number, number][] {
  return [...richToPlain(item.question).matchAll(/(−?[\dk]*)x ([+−]) (\d*)y = (−?\d+)/g)].map((m) => [
    m[1] === '' ? 1 : m[1] === '−' ? -1 : m[1] === 'k' ? 0 : read(m[1]!),
    (m[2] === '−' ? -1 : 1) * (m[3] === '' ? 1 : read(m[3]!)),
    read(m[4]!),
  ])
}
/** Cramer's rule. */
function crossing([a, b, c]: [number, number, number], [d, e, f]: [number, number, number]) {
  const det = a * e - b * d
  return { x: (c * e - b * f) / det, y: (a * f - c * d) / det }
}

describe('by another way than the template took', () => {
  it('st.sy-solve and st.sy-sum: Cramer’s rule on the printed system', () => {
    for (const id of ['st.sy-solve', 'st.sy-sum']) {
      for (const item of mcItems(def, id)) {
        const [first, second] = equations(item)
        const { x, y } = crossing(first!, second!)
        const want = id === 'st.sy-solve' ? x : x + y
        for (const c of item.choices) expect(Math.abs(choiceValue(c.text)! - want) < 1e-9, item.ref).toBe(c.right)
      }
    }
  })

  it('st.sy-sum: the note on x − y says what subtracting really gives', () => {
    let seen = 0
    for (const item of mcItems(def, 'st.sy-sum')) {
      const [[a, b]] = equations(item) as [[number, number, number]]
      const c = item.choices.find((c) => richToPlain(c.why).startsWith('Subtracting'))
      if (!c) continue
      seen += 1
      const apart = Math.abs(a - b) > 1
      expect(richToPlain(c.why), item.ref).toBe(`Subtracting the equations${apart ? ' and dividing' : ''} leads to x − y. Add them instead, then divide by ${a + b}.`)
    }
    expect(seen).toBeGreaterThan(50)
  })

  it('st.sy-story: the printed counts and prices add up for the right number only', () => {
    for (const item of mcItems(def, 'st.sy-story')) {
      const [N, A, B, R] = [...richToPlain(item.question).matchAll(/\d[\d,]*/g)].map((m) => read(m[0])) as [number, number, number, number]
      for (const c of item.choices) {
        const x = choiceValue(c.text)!
        expect(A * x + B * (N - x) === R, item.ref).toBe(c.right)
      }
    }
  })

  it('st.sy-nosol: only the right k makes the lines parallel, and they are two lines', () => {
    for (const item of mcItems(def, 'st.sy-nosol')) {
      const [[a, b, c], [, d, e]] = equations(item) as [[number, number, number], [number, number, number]]
      for (const ch of item.choices) expect(Math.abs(a * d - b * choiceValue(ch.text)!) < 1e-9, item.ref).toBe(ch.right)
      expect(c * d).not.toBe(b * e)
    }
  })

  it('st.sy-graph: the right point is on both drawn lines, and nothing says where they cross', () => {
    for (const item of mcItems(def, 'st.sy-graph')) {
      const spec = plotOf(item)
      const right = richToPlain(item.choices.find((c) => c.right)!.text)
      expect(spec.ariaLabel).not.toContain(right)
      const said = [...spec.ariaLabel.matchAll(/\((−?\d+), (−?\d+)\)/g)].map((m) => [read(m[1]!), read(m[2]!)] as const)
      expect(said).toHaveLength(4)
      const height = (k: number, x: number) => {
        const l = spec.items[k]!
        if (l.kind !== 'line' || typeof l.slope !== 'number') throw new Error('no line')
        return l.through[1] + l.slope * (x - l.through[0])
      }
      said.forEach(([x, y], i) => expect(height(i < 2 ? 0 : 1, x)).toBeCloseTo(y, 9))
      for (const c of item.choices) {
        const [x, y] = richToPlain(c.text).slice(1, -1).split(', ').map(read) as [number, number]
        expect(Math.abs(height(0, x) - y) < 1e-9 && Math.abs(height(1, x) - y) < 1e-9, `${item.ref}: ${c.text}`).toBe(c.right)
      }
    }
  })

  it('st.sy-point: with k put in, the crossing has the printed x', () => {
    for (const item of mcItems(def, 'st.sy-point')) {
      const text = richToPlain(item.question)
      const [second] = equations(item)
      const m = /y = (−?\d+)x \+ k .*x-coordinate (−?\d+),/.exec(text)!
      for (const c of item.choices) expect(Math.abs(crossing([-read(m[1]!), 1, choiceValue(c.text)!], second!).x - read(m[2]!)) < 1e-9, item.ref).toBe(c.right)
    }
  })
})

testPlaces(def)
