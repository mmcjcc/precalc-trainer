import { describe, expect, it } from 'vitest'
import { rat } from '../../math/kit'
import { richToPlain } from '../../rich'
import { testGolden, testSatItems } from '../../testkit'
import type { SatMcItem } from '../../types'
import { chartOf, itemsOf, numbersIn, tableOf, templateOf, testPlaces, testSolved, testWritten } from './data.checks'
import golden from './golden/psda.one-var-data.json'
import def from './psda.one-var-data.items'

testSatItems(def)
testGolden(def, golden)
testPlaces(def)
testWritten(def)

describe('worked by hand', () => {
  it('23 on five quizzes is 115; 30 + 24 + 28 + 29 = 111 leaves 4; the four are 19 above 4 · 23', () => {
    const built = templateOf(def, 'st.ov-missing').build({ M: 23, d1: 7, d2: 1, d3: 5, d4: 6, c: 1 })!
    expect(built.answer).toBe(4)
    expect(built.pool.map((w) => w.value)).toEqual([23, rat(111, 4), 111, 19])
  })

  it('a box from 24 over 28 to 36: 12 wide, 4 before the median and 8 after it', () => {
    const built = templateOf(def, 'st.ov-box').build({ mn: 12, a: 12, b: 4, d: 8, e: 8, c: 0 })!
    expect(built.answer).toBe(12)
    expect(built.pool.map((w) => w.value)).toEqual([32, 4, 36, 28, 8])
  })

  it('2, 3, 4, 5 with frequencies 9, 1, 6, 9: 18 + 3 + 24 + 45 = 90 over 25; each value once is 14 over 25', () => {
    const built = templateOf(def, 'st.ov-freq').build({ s: 2, f0: 9, f1: 1, f2: 6, f3: 9, c: 4 })!
    expect(built.answer).toEqual(rat(90, 25))
    expect(built.pool[4]!.value).toEqual(rat(14, 25))
  })
})

const mean = (list: readonly number[]) => list.reduce((a, b) => a + b, 0) / list.length
/** The value with as many below it as above it. */
const middle = (list: readonly number[]) => {
  const sorted = [...list].sort((a, b) => a - b)
  while (sorted.length > 2) {
    sorted.pop()
    sorted.shift()
  }
  return mean(sorted)
}
const spreadOf = (list: readonly number[]) => Math.sqrt(mean(list.map((x) => (x - mean(list)) ** 2)))

describe('by another way than the template took', () => {
  testSolved(def, 'st.ov-missing', (q) => {
    // Balance about the mean: the distances of the five values from it cancel.
    const said = /mean mass of (\d+)|quizzes is (\d+)|booklets is (\d+)|a mean of (\d+)/.exec(q)!
    const M = Number(said.slice(1).find(Boolean))
    const four = numbersIn(/masses of (.+) kilograms\. What|scores are (.+?)\. What|them have (.+?) pages|there were (.+?) birds/.exec(q)!.slice(1).find(Boolean)!)
    expect(four).toHaveLength(4)
    return M - four.reduce((a, v) => a + (v - M), 0)
  })
  testSolved(def, 'st.ov-dots', (_, item) => {
    const spec = chartOf(item, 'dot')
    expect(Math.min(...spec.values)).toBe(spec.axis.min)
    expect(Math.max(...spec.values)).toBe(spec.axis.max)
    return middle(spec.values)
  })
  testSolved(def, 'st.ov-outlier', (q) => {
    const list = numbersIn(/The list ([\d, ]+) gives/.exec(q)![1]!)
    // "The value 49 was a mistake and is changed to 20", or two values and what they are changed to.
    const change = numbersIn(/The values? (\d+.*)\. How do/.exec(q)![1]!)
    const half = change.length / 2
    const after = list.map((v) => (change.slice(0, half).includes(v) ? change[half + change.indexOf(v)]! : v))
    expect(after.filter((v, i) => v !== list[i])).toHaveLength(half)
    expect(new Set(after).size).toBe(7)
    const moves = [mean, middle].map((of) => Math.sign(Math.round((of(after) - of(list)) * 1e6)))
    const [m, d] = moves.map((s) => (s > 0 ? 'increase' : s < 0 ? 'decrease' : ''))
    if (m && d) return m === d ? `The mean and the median will both ${m}.` : 'none of the choices'
    if (!m && !d) return 'The mean and the median will both stay the same.'
    return m ? `The mean will ${m}, and the median will stay the same.` : `The median will ${d}, and the mean will stay the same.`
  })
  testSolved(def, 'st.ov-box', (_, item) => {
    const { plots, axis } = chartOf(item, 'box')
    const p = plots[0]!
    const five = [p.min, p.q1, p.median, p.q3, p.max]
    for (const v of five) expect((v - axis.min) % axis.step).toBe(0)
    expect(five).toEqual([...five].sort((a, b) => a - b))
    return p.q3 - p.q1
  })
  testSolved(def, 'st.ov-sd', (_, item) => {
    const [a, b] = [chartOf(item, 'dot', 0), chartOf(item, 'dot', 1)]
    expect(a.axis).toEqual(b.axis)
    expect(mean(a.values)).toBeCloseTo(mean(b.values), 9)
    expect(Math.max(...a.values) - Math.min(...a.values)).toBe(Math.max(...b.values) - Math.min(...b.values))
    // Far enough apart to see.
    const [sa, sb] = [spreadOf(a.values), spreadOf(b.values)]
    expect(Math.max(sa, sb) / Math.min(sa, sb)).toBeGreaterThan(1.2)
    const [big, small] = sa > sb ? [a, b] : [b, a]
    return `The standard deviation of ${big.title} is greater than that of ${small.title}.`
  })
  testSolved(def, 'st.ov-freq', (_, item) => mean(tableOf(item).rows.flatMap(([v, f]) => Array.from({ length: Number(f) }, () => Number(v)))))
  testSolved(def, 'st.ov-hist', (_, item) => {
    const { bins, x, y } = chartOf(item, 'histogram')
    expect([x.min, x.max, y.min]).toEqual([bins[0]!.from, bins[4]!.to, 0])
    expect(y.max).toBeGreaterThanOrEqual(Math.max(...bins.map((b) => b.count)))
    const at = middle(bins.flatMap((b, i) => Array.from({ length: b.count }, () => i)))
    return `At least ${bins[at]!.from} but less than ${bins[at]!.to}`
  })
})

const rightText = (item: SatMcItem) => richToPlain(item.choices.find((c) => c.right)!.text)

describe('no rule of thumb gives the answer away', () => {
  it('st.ov-hist: neither the middle bar, nor the tallest, nor the one beside the tallest', () => {
    const items = itemsOf(def, 'st.ov-hist', 500)
    const hits = { middle: 0, tallest: 0, beside: 0, touching: 0, middleOffered: 0 }
    for (const item of items) {
      const { bins } = chartOf(item, 'histogram')
      const right = bins.findIndex((b) => rightText(item) === `At least ${b.from} but less than ${b.to}`)
      const tallest = bins.findIndex((b) => b.count === Math.max(...bins.map((x) => x.count)))
      hits.middle += right === 2 ? 1 : 0
      hits.tallest += right === tallest ? 1 : 0
      hits.beside += right !== tallest && right === tallest + Math.sign(2 - tallest) ? 1 : 0
      hits.touching += Math.abs(right - tallest) === 1 ? 1 : 0
      hits.middleOffered += item.choices.some((c) => richToPlain(c.text) === `At least ${bins[2]!.from} but less than ${bins[2]!.to}`) ? 1 : 0
    }
    if (process.env.SAT_SHOW) console.log('st.ov-hist', hits)
    for (const n of [hits.middle, hits.tallest]) expect(n).toBeGreaterThanOrEqual(130)
    for (const n of [hits.middle, hits.tallest, hits.beside, hits.touching]) expect(n).toBeLessThanOrEqual(225)
    expect(hits.middleOffered).toBeLessThan(480)
  })

  it('st.ov-outlier: three of the four sentences are each right in a fair share', () => {
    const items = itemsOf(def, 'st.ov-outlier', 500)
    const kinds = [/^The mean will .*, and the median will stay/, /both (?:in|de)crease/, /both stay the same/].map((re) => items.filter((i) => re.test(rightText(i))).length)
    if (process.env.SAT_SHOW) console.log('st.ov-outlier', kinds)
    expect(kinds.reduce((a, b) => a + b, 0)).toBe(500)
    expect(Math.min(...kinds)).toBeGreaterThanOrEqual(110)
    expect(Math.max(...kinds)).toBeLessThanOrEqual(225)
  })
})

describe('what the questions say', () => {
  it('st.ov-sd: nothing about a tall column, which some of the shapes do not have', () => {
    for (const item of itemsOf(def, 'st.ov-sd', 200)) for (const c of item.choices) expect(richToPlain(c.why)).not.toMatch(/tall|column/)
  })

  it('small counts are believable: somebody has no brother or sister, or one', () => {
    for (const item of itemsOf(def, 'st.ov-dots', 400)) if (/siblings|pets/.test(item.question)) expect(chartOf(item, 'dot').axis.min, item.ref).toBeLessThanOrEqual(1)
    for (const item of itemsOf(def, 'st.ov-freq', 400)) if (/siblings|pets/.test(item.question)) expect(Number(tableOf(item).rows[0]![0]), item.ref).toBeLessThanOrEqual(1)
  })

  it('no fish is longer than 60 centimeters or shorter than 10', () => {
    for (const item of itemsOf(def, 'st.ov-hist', 400).filter((i) => /fish/.test(i.question))) {
      const { x } = chartOf(item, 'histogram')
      expect(x.min, item.ref).toBeGreaterThanOrEqual(10)
      expect(x.max, item.ref).toBeLessThanOrEqual(60)
    }
  })
})
