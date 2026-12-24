import { describe, expect, it } from 'vitest'
import type { XY } from '@/shared/plot'
import { rat } from '../../math/kit'
import { richToPlain } from '../../rich'
import { testGolden, testSatItems } from '../../testkit'
import { chartOf, itemsOf, numbersIn, tableOf, templateOf, testPlaces, testSolved, testWritten } from './data.checks'
import golden from './golden/psda.two-var-data.json'
import def from './psda.two-var-data.items'

testSatItems(def)
testGolden(def, golden)
testPlaces(def)
testWritten(def)

describe('worked by hand', () => {
  it('y = 5x + 5 at 8: 45; at 9, 7 and 10: 50, 40 and 55', () => {
    const built = templateOf(def, 'st.tv-predict').build({ m: rat(5), b: 5, u: 8, e: -3, c: 0 })!
    expect(built.answer).toEqual(rat(45))
    expect(built.pool.map((w) => w.value)).toEqual([42, rat(50), 40, rat(40), rat(55)])
  })

  it('(8, 39) is 8 above the line, so the line is at 31; 10 feet in 4 years is 2.5 a year; 6 years on: 31 + 15 = 46', () => {
    const built = templateOf(def, 'st.tv-from-point').build({ m: rat(5, 2), run: 4, V: 31, g: 8, side: 1, u: 8, j: 6, c: 1 })!
    expect(richToPlain(built.question)).toBe(
      'A scatterplot shows the age of a tree in years (x) and its height in feet (y). Its line of best fit goes up by 10 feet for every 4 years. The data point (8, 39) is 8 feet above the line. What y-value does the line predict for x = 14?',
    )
    expect(built.answer).toEqual(rat(46))
    // 39 + 15; 47 + 15; 31; 31 + 10 · 6; 2.5 · 14; 31 + 10
    expect(built.pool.map((w) => w.value)).toEqual([rat(54), rat(62), 31, 91, rat(35), 41])
  })

  it('(10, 45) is 5 below the line, so the line is at 50; 12 points in 10 hours is 1.2 an hour; 4 hours back: 50 - 4.8 = 45.2', () => {
    const built = templateOf(def, 'st.tv-from-point').build({ m: rat(6, 5), run: 10, V: 50, g: 5, side: -1, u: 10, j: -4, c: 0 })!
    expect(built.answer).toEqual(rat(452, 10))
    // 45 - 4.8; 40 - 4.8; 50; 50 - 48; 1.2 · 6; 50 - 12; 50 + 4.8
    expect(built.pool.map((w) => w.value)).toEqual([rat(402, 10), rat(352, 10), 50, 2, rat(72, 10), 38, rat(548, 10)])
  })
})

/** Slope and intercept of the least-squares line. */
function fitOf(points: readonly XY[]): { m: number; b: number } {
  const n = points.length
  const [mx, my] = [0, 1].map((i) => points.reduce((a, p) => a + p[i]!, 0) / n) as [number, number]
  const m = points.reduce((a, [x, y]) => a + (x - mx) * (y - my), 0) / points.reduce((a, [x]) => a + (x - mx) ** 2, 0)
  return { m, b: my - m * mx }
}
/** "2.5x + 11", "−0.6x + 19", as numbers. */
const lineIn = (plain: string) => {
  const [, m, sign, b] = /y = (−?[\d.]+)x ([+−]) (\d+)/.exec(plain)!
  return { m: Number(m!.replace('−', '-')), b: sign === '−' ? -Number(b) : Number(b) }
}

describe('by another way than the template took', () => {
  testSolved(def, 'st.tv-predict', (q, item) => {
    const spec = chartOf(item, 'scatter')
    const at = Number(/for x = (\d+)/.exec(q)![1])
    const fit = spec.fit as { m: number; b: number }
    // The drawn line is the line of best fit of the drawn points, and the answer stands on a gridline.
    const best = fitOf(spec.points)
    expect(best.m).toBeCloseTo(fit.m, 9)
    expect(best.b).toBeCloseTo(fit.b, 9)
    const v = best.m * at + best.b
    expect(Math.abs(v / spec.y.step - Math.round(v / spec.y.step))).toBeLessThan(1e-9)
    // The data point there is at least 2 away, and everything is inside the axes.
    const there = spec.points.filter(([x]) => x === at)
    expect(there).toHaveLength(1)
    expect(Math.abs(there[0]![1] - v)).toBeGreaterThan(1.9)
    expect(spec.points).toHaveLength(8)
    for (const [x, y] of [...spec.points, [0, fit.b], [10, 10 * fit.m + fit.b]] as XY[]) expect(x >= 0 && x <= spec.x.max && y >= 0 && y <= spec.y.max).toBe(true)
    return v
  })
  testSolved(def, 'st.tv-residual', (q) => {
    const { m, b } = lineIn(q)
    const [u, w] = numbersIn(/For x = .*? is \d+/.exec(q)![0])
    return Math.round((w! - (m * u! + b)) * 1e9) / 1e9
  })
  testSolved(def, 'st.tv-rate', (q) => {
    const [p, a, r, s, k] = numbersIn(q)
    return ((s! - a!) / (r! - p!)) * k!
  })
  testSolved(def, 'st.tv-from-point', (q) => {
    // The line as an equation: its slope, and its height at 0 from the point.
    const [, rise, run, u, w, g, side, t] = /goes up by (\d+) \w+ for every (\d+) \w+\. The data point \((\d+), (\d+)\) is (\d+) \w+ (above|below) the line\. .* x = (\d+)\?/.exec(q)!
    const m = Number(rise) / Number(run)
    const b = Number(w) - (side === 'above' ? Number(g) : -Number(g)) - m * Number(u)
    expect(b).toBeGreaterThan(2.9)
    return m * Number(t) + b
  })
  testSolved(def, 'st.tv-model', (_, item) => {
    const y = tableOf(item).rows.map((r) => numbersIn(r[1]!)[0]!)
    const up = y[4]! > y[0]!
    const linear = y.every((v, i) => i === 0 || Math.abs(v - y[i - 1]! - (y[1]! - y[0]!)) < 1e-9)
    const exponential = y.every((v, i) => i === 0 || Math.abs(v / y[i - 1]! - y[1]! / y[0]!) < 1e-9)
    expect(linear).not.toBe(exponential)
    return `${linear ? 'Linear' : 'Exponential'} and ${up ? 'increasing' : 'decreasing'}`
  })

  it('st.tv-slope: only the right sentence agrees with the line at two places', () => {
    for (const item of itemsOf(def, 'st.tv-slope', 200)) {
      const { m, b } = lineIn(richToPlain(item.question))
      for (const c of item.choices) {
        const text = richToPlain(c.text)
        const [first, second] = numbersIn(text)
        // The line predicts; the points themselves do not follow it exactly.
        if (/the actual value/.test(text)) {
          expect(c.right).toBe(false)
          continue
        }
        const said = text.startsWith('For each additional')
          ? /additional [\d.]+/.test(text)
            ? Math.abs(first! * m - second!) < 1e-9
            : Math.abs(m - first!) < 1e-9
          : Math.abs(m * first! + b - second!) < 1e-9
        expect(said, `${item.ref}: ${text}`).toBe(c.right)
      }
    }
  })

  it('st.tv-slope: the right sentence is not known by its length, and every rate has its unit', () => {
    const items = itemsOf(def, 'st.tv-slope', 400)
    let [longest, shortest] = [0, 0]
    for (const item of items) {
      const texts = item.choices.map((c) => richToPlain(c.text))
      const right = richToPlain(item.choices.find((c) => c.right)!.text).length
      if (texts.filter((t) => t.length >= right).length === 1) longest++
      if (texts.filter((t) => t.length <= right).length === 1) shortest++
      for (const t of texts) expect(t).toMatch(/ [\d.]+ (?:points?|feet|foot|drinks?|millimeters?|centimeters?)\.$/)
    }
    expect(longest).toBeLessThanOrEqual(180)
    expect(shortest).toBeLessThanOrEqual(180)
  })

  it('st.tv-model: the reason for the right choice stands on its own', () => {
    for (const item of itemsOf(def, 'st.tv-model', 200)) {
      const why = richToPlain(item.choices.find((c) => c.right)!.why)
      expect(why).toMatch(/^The (?:differences|ratios) are equal, and y goes (?:up|down): (?:linear|exponential) and (?:in|de)creasing\.$/)
    }
  })

  it('st.tv-equation: the right line is far closer to the points than the other three', () => {
    for (const item of itemsOf(def, 'st.tv-equation', 200)) {
      const { points } = chartOf(item, 'scatter')
      const miss = (text: string) => {
        const { m, b } = lineIn(richToPlain(text))
        return points.reduce((a, [x, y]) => a + (y - m * x - b) ** 2, 0)
      }
      const right = miss(item.choices.find((c) => c.right)!.text)
      expect(right).toBeLessThan(2)
      for (const c of item.choices.filter((x) => !x.right)) expect(miss(c.text), item.ref).toBeGreaterThan(20 * right)
      for (const [x, y] of points) expect(x > 0 && x < 10 && y > 0 && y < 20).toBe(true)
    }
  })
})
