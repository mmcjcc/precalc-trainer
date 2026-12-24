import { describe, expect, it } from 'vitest'
import { choiceValue, richToPlain } from '../../rich'
import { testGolden, testSatItems } from '../../testkit'
import golden from './golden/alg.linear-inequalities.json'
import def from './alg.linear-inequalities.items'
import { halfPlane } from './algebra.helpers'
import { mcItems, plotOf, read, template, testEveryPlace, testPlaces } from './algebra.testkit'

testSatItems(def)
testGolden(def, golden)

const holds = (left: number, symbol: string, right: number) =>
  symbol === '<' ? left < right : symbol === '≤' ? left <= right : symbol === '>' ? left > right : left >= right
/** "−3x + 11", "x", "(1/3)x − 6" as a function. */
const line = (text: string) => {
  const m = /^(−?)(\(?[\d/]*\)?)x(?: ([+−]) ([\d,]+))?$/.exec(text)!
  const slope = (m[1] ? -1 : 1) * (m[2] === '' ? 1 : read(m[2]!))
  return (x: number) => slope * x + (m[3] ? (m[3] === '−' ? -1 : 1) * read(m[4]!) : 0)
}

describe('worked by hand', () => {
  it('7 − 3x ≥ 1: −3x ≥ −6, so x ≤ 2; it is refused, because (7 + 1)/3 is no whole boundary, and 5 − 3x ≥ −1 is not', () => {
    const t = template(def, 'st.in-solve')
    expect(t.build({ a: 7, b: 3, v: 2, op: '≥' })).toBeNull()
    // 5 − 3x ≥ −4: −3x ≥ −9 gives x ≤ 3, and (5 − 4)/3 is not whole. 6 − 3x ≥ −3: −3x ≥ −9, x ≤ 3.
    expect(t.build({ a: 5, b: 3, v: 3, op: '≥' })).toBeNull()
    const built = t.build({ a: 6, b: 3, v: 3, op: '≥' })!
    expect(richToPlain(built.question)).toBe('Which inequality gives all solutions of 6 − 3x ≥ −3?')
    expect(richToPlain(built.answer as string)).toBe('x ≤ 3')
  })

  it('y ≤ −2x + 30 and y ≤ 4x: they cross at x = 5, so b is at most 20', () => {
    const built = template(def, 'st.in-corner').build({ m: 2, n: 4, t: 5 })!
    expect(built.answer).toBe(20)
    expect(built.pool.map((w) => w.value)).toEqual([5, 30, { n: 60, d: 1 }, 10, 9])
  })

  it('the shaded polygon below y = x is the lower right half of the window', () => {
    expect(halfPlane(1, 0, false)).toEqual([[-8, -8], [8, -8], [8, 8]])
  })
})

describe('by another way than the template took', () => {
  it('st.in-solve: the right choice, and no other, has the same solutions as the printed inequality', () => {
    for (const item of mcItems(def, 'st.in-solve')) {
      const m = /of (−?\d+) ([+−]) (\d+)x ([<≤>≥]) (−?\d+)\?/.exec(richToPlain(item.question))!
      const slope = (m[2] === '−' ? -1 : 1) * read(m[3]!)
      for (const c of item.choices) {
        const k = /^x ([<≤>≥]) (−?\d+)$/.exec(richToPlain(c.text))!
        let same = true
        for (let x = -60; x <= 60; x += 0.5) same &&= holds(read(m[1]!) + slope * x, m[4]!, read(m[5]!)) === holds(x, k[1]!, read(k[2]!))
        expect(same, `${item.ref}: ${c.text}`).toBe(c.right)
      }
    }
  })

  it('st.in-solve: each of two symbols with each of two numbers, so that nothing stands out', () => {
    for (const item of mcItems(def, 'st.in-solve', 200)) {
      const parts = item.choices.map((c) => /^x ([<≤>≥]) (−?\d+)$/.exec(richToPlain(c.text))!)
      for (const k of [1, 2]) {
        const seen = parts.map((m) => m[k]!)
        expect(seen.filter((x) => x === seen[0]).length, item.ref).toBe(2)
        expect(new Set(seen).size, item.ref).toBe(2)
      }
    }
  })

  it('st.in-solve: the answer has each symbol about as often, and now and then the symbol stays', () => {
    const count: Record<string, number> = { '<': 0, '≤': 0, '>': 0, '≥': 0 }
    let stays = 0
    const items = mcItems(def, 'st.in-solve', 400)
    for (const item of items) {
      const symbol = richToPlain(item.choices.find((c) => c.right)!.text)[2]!
      count[symbol]! += 1
      if (richToPlain(item.question).includes(` ${symbol} `)) stays += 1
    }
    for (const n of Object.values(count)) expect(n, JSON.stringify(count)).toBeGreaterThan(60)
    expect(stays).toBeGreaterThan(60)
    expect(stays).toBeLessThan(200)
  })

  it('st.in-budget: the museum says that its fee is paid once for the whole group', () => {
    const museum = mcItems(def, 'st.in-budget').map((i) => richToPlain(i.question)).filter((q) => q.includes('museum'))
    expect(museum.length).toBeGreaterThan(20)
    for (const q of museum) expect(q).toMatch(/^A museum charges one fee of \$\d+ for a whole group and \$\d+ for each audio tour\./)
  })

  it('st.in-budget: paid one at a time until the money is short', () => {
    for (const item of mcItems(def, 'st.in-budget')) {
      const [F, R, T] = [...richToPlain(item.question).matchAll(/\$([\d,]+)/g)].map((m) => read(m[1]!)) as [number, number, number]
      let n = 0
      for (let left = T - F; left >= R; left -= R) n += 1
      for (const c of item.choices) expect(choiceValue(c.text) === n, item.ref).toBe(c.right)
    }
  })

  it('st.in-model: over many pairs of hours, only the right system says what the story says', () => {
    for (const item of mcItems(def, 'st.in-model', 60)) {
      const m = /\$(\d+) an hour .*\$(\d+) an hour .*at most (\d+) hours .*at least \$(\d+)\./.exec(richToPlain(item.question))!
      const [A, B, H, E] = m.slice(1).map(read) as [number, number, number, number]
      for (const c of item.choices) {
        const k = /^x \+ y ([≤≥]) (\d+) and (\d+)x \+ (\d+)y ([≤≥]) (\d+)$/.exec(richToPlain(c.text))!
        let same = true
        for (let x = 0; x <= 35; x++) {
          for (let y = 0; y <= 35; y++) {
            const story = x + y <= H && A * x + B * y >= E
            same &&= story === (holds(x + y, k[1]!, read(k[2]!)) && holds(read(k[3]!) * x + read(k[4]!) * y, k[5]!, read(k[6]!)))
          }
        }
        expect(same, `${item.ref}: ${c.text}`).toBe(c.right)
      }
    }
  })

  it('st.in-point: each choice put into both printed inequalities', () => {
    for (const item of mcItems(def, 'st.in-point')) {
      const m = /y > (.*) and y ≤ (.*)\?$/.exec(richToPlain(item.question))!
      for (const c of item.choices) {
        const [x, y] = richToPlain(c.text).slice(1, -1).split(', ').map(read) as [number, number]
        expect(y > line(m[1]!)(x) && y <= line(m[2]!)(x), `${item.ref}: ${c.text}`).toBe(c.right)
      }
    }
  })

  it('st.in-point: the swapped point is told which inequality it breaks, with its own numbers', () => {
    for (const item of mcItems(def, 'st.in-point')) {
      const m = /y > (.*) and y ≤ (.*)\?$/.exec(richToPlain(item.question))!
      const swapped = item.choices.find((c) => c.slip === 'gf_swapped_coordinates')!
      const [x, y] = richToPlain(swapped.text).slice(1, -1).split(', ').map(read) as [number, number]
      const said = /this one has x = (−?\d+) and y = (−?\d+), and (−?\d+) ([>≤]) (−?\d+) is false\.$/.exec(richToPlain(swapped.why))
      expect(said, `${item.ref}: ${richToPlain(swapped.why)}`).not.toBeNull()
      expect([said![1], said![2], said![3]].map((n) => read(n!))).toEqual([x, y, y])
      expect(read(said![5]!)).toBe(line(m[said![4] === '>' ? 1 : 2]!)(x))
      expect(holds(y, said![4]!, read(said![5]!))).toBe(false)
    }
  })

  it('st.in-corner: 1,000 and more has its comma in the choices too', () => {
    const shown = mcItems(def, 'st.in-corner').flatMap((i) => [i.question, ...i.choices.flatMap((c) => [c.text, c.why]), ...i.solution].map((t) => richToPlain(t)))
    expect(shown.some((t) => /\d,\d{3}/.test(t))).toBe(true)
    expect(shown.filter((t) => /\d{4}/.test(t))).toEqual([])
  })

  it('st.in-graph: the drawing (line, style, shaded polygon) and its description agree with the right choice only', () => {
    for (const item of mcItems(def, 'st.in-graph')) {
      const { items, ariaLabel } = plotOf(item)
      const [region, edge] = items
      if (region?.kind !== 'region' || edge?.kind !== 'line' || typeof edge.slope !== 'number') throw new Error('no region')
      const [slope, start] = [edge.slope, edge.through[1]]
      const onLine = (x: number) => slope * x + start
      const mid = region.points.reduce(([a, b], [x, y]) => [a + x / region.points.length, b + y / region.points.length], [0, 0])
      const above = mid[1]! > onLine(mid[0]!)
      for (const [x, y] of region.points) {
        expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThanOrEqual(8)
        expect((above ? 1 : -1) * (y - onLine(x))).toBeGreaterThan(-1e-9)
      }
      expect(ariaLabel).toContain(`A ${edge.dashed ? 'dashed' : 'solid'} straight line`)
      expect(ariaLabel).toContain(`The region ${above ? 'above' : 'below'} the line is shaded`)
      const said = [...ariaLabel.matchAll(/\((−?\d+), (−?\d+)\)/g)].map((m) => [read(m[1]!), read(m[2]!)] as const)
      expect(said).toHaveLength(2)
      for (const c of item.choices) {
        const k = /^y ([<≤>≥]) (.*)$/.exec(richToPlain(c.text))!
        const f = line(k[2]!)
        const fits = said.every(([x, y]) => Math.abs(f(x) - y) < 1e-9) && /[>≥]/.test(k[1]!) === above && /[<>]/.test(k[1]!) === (edge.dashed ?? false)
        expect(fits, `${item.ref}: ${c.text}`).toBe(c.right)
      }
    }
  })

  it('st.in-corner: the best of all whole x', () => {
    for (const item of mcItems(def, 'st.in-corner')) {
      const m = /y ≤ (.*) and y ≤ (.*)\. What/.exec(richToPlain(item.question))!
      let best = -Infinity
      for (let x = -100; x <= 100; x++) best = Math.max(best, Math.min(line(m[1]!)(x), line(m[2]!)(x)))
      for (const c of item.choices) expect(choiceValue(c.text) === best, item.ref).toBe(c.right)
    }
  })
})

testPlaces(def)
testEveryPlace(def, 'st.in-budget', 8)
