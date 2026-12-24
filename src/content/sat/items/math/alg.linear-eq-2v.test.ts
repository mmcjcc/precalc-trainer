import { describe, expect, it } from 'vitest'
import { choiceValue, richToPlain } from '../../rich'
import { testGolden, testSatItems } from '../../testkit'
import golden from './golden/alg.linear-eq-2v.json'
import def from './alg.linear-eq-2v.items'
import { mcItems, plotOf, read, template, testPlaces } from './algebra.testkit'

testSatItems(def)
testGolden(def, golden)

describe('worked by hand', () => {
  it('4x + 3y = 9: 3y = −4x + 9, slope −4/3', () => {
    const built = template(def, 'st.l2-slope').build({ A: 4, B: 3, c: 3 })!
    expect(richToPlain(built.question)).toBe('What is the slope of the line 4x + 3y = 9?')
    expect(built.answer).toEqual({ n: -4, d: 3 })
  })

  it('9 dollars for soil and 5 for gravel, 3 and 4 of them: 47 − 27 = 20, 20 / 5 = 4', () => {
    const built = template(def, 'st.l2-budget').build({ A: 9, B: 5, x0: 3, y0: 4, c: 2 })!
    expect(richToPlain(built.question)).toBe('An order of x bags of soil and y bags of gravel costs $47, so 9x + 5y = 47. The order has 3 bags of soil. How many bags of gravel does it have?')
    expect(built.answer).toBe(4)
    expect(built.pool.map((w) => w.value)).toEqual([{ n: 47, d: 5 }, 20, 7, 3, 5, 1])
  })
})

describe('by another way than the template took', () => {
  it('st.l2-slope: two points of the printed line', () => {
    for (const item of mcItems(def, 'st.l2-slope')) {
      const m = /line (\d+)x ([+−]) (\d+)y = (−?\d+)\?/.exec(richToPlain(item.question))!
      const [A, B, C] = [read(m[1]!), (m[2] === '−' ? -1 : 1) * read(m[3]!), read(m[4]!)]
      const y = (x: number) => (C - A * x) / B
      for (const c of item.choices) expect(Math.abs(choiceValue(c.text)! - (y(1) - y(0))) < 1e-9, item.ref).toBe(c.right)
    }
  })

  it('st.l2-perp: the direction from the y-intercept to the point is at a right angle to line j', () => {
    for (const item of mcItems(def, 'st.l2-perp')) {
      const m = /equation (\d+)x ([+−]) (\d+)y = .*through \((−?\d+), (−?\d+)\)/.exec(richToPlain(item.question))!
      const [A, B, x0, y0] = [read(m[1]!), (m[2] === '−' ? -1 : 1) * read(m[3]!), read(m[4]!), read(m[5]!)]
      // Line j runs in the direction (B, −A).
      for (const c of item.choices) expect(B * x0 - A * (y0 - choiceValue(c.text)!) === 0, item.ref).toBe(c.right)
    }
  })

  it('st.l2-graph: the two points that are read out fit the right equation only, and the drawing', () => {
    for (const item of mcItems(def, 'st.l2-graph')) {
      const spec = plotOf(item)
      const pts = [...spec.ariaLabel.matchAll(/\((−?\d+), (−?\d+)\)/g)].map((m) => [read(m[1]!), read(m[2]!)] as const)
      expect(pts).toHaveLength(2)
      const line = spec.items[0]!
      if (line.kind !== 'line' || typeof line.slope !== 'number') throw new Error('no line')
      for (const [x, y] of pts) expect(line.through[1] + line.slope * (x - line.through[0])).toBeCloseTo(y, 9)
      for (const c of item.choices) {
        const m = /^y = (−?)(\(?[\d/]*\)?)x ([+−]) (\d+)$/.exec(richToPlain(c.text))!
        const slope = (m[1] ? -1 : 1) * (m[2] === '' ? 1 : read(m[2]!))
        const start = (m[3] === '−' ? -1 : 1) * read(m[4]!)
        expect(pts.every(([x, y]) => Math.abs(slope * x + start - y) < 1e-9), `${item.ref}: ${c.text}`).toBe(c.right)
      }
    }
  })

  it('st.l2-budget: the right number, and no other, makes the printed equation true', () => {
    for (const item of mcItems(def, 'st.l2-budget')) {
      const m = /so (\d+)x \+ (\d+)y = (\d+)\. The order has (\d+) /.exec(richToPlain(item.question))!
      const [A, B, C, x] = m.slice(1).map(read) as [number, number, number, number]
      for (const c of item.choices) expect(A * x + B * choiceValue(c.text)! === C, item.ref).toBe(c.right)
    }
  })

  it('st.l2-ratio: with b = 1 and a the choice, both intercepts give the same c', () => {
    for (const item of mcItems(def, 'st.l2-ratio')) {
      const m = /\((−?\d+), 0\) .*\(0, (−?\d+)\)/.exec(richToPlain(item.question))!
      for (const c of item.choices) expect(Math.abs(choiceValue(c.text)! * read(m[1]!) - read(m[2]!)) < 1e-9, item.ref).toBe(c.right)
    }
  })
})

testPlaces(def)
