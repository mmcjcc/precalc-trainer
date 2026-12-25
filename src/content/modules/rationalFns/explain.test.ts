/**
 * The worked lines of rational functions, read back as numbers: a hole is where the function runs to, an asymptote is what it
 * comes close to, an intercept is on the graph, and every rewritten equation still has the same difference of its sides.
 */
import { describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import { compileExpr } from '@/engine/expressions'
import type { RationalFnsAnswer } from './build'

const SEEDS = 200
const AT = [0.37, -1.31, 2.93, 7.7]

const ascii = (s: string) => s.replace(/−/g, '-')
const value = (expr: string, x: number) => {
  const v = compileExpr(expr)({ x })
  return typeof v === 'number' ? v : Number.NaN
}
const num = (s: string) => {
  const [n, d = '1'] = s.split('/')
  return Number(n) / Number(d)
}
const NUMBER = '-?\\d+(?:/\\d+)?'
const numbers = (s: string) => (s.match(new RegExp(NUMBER, 'g')) ?? []).map(num)

function same(a: string, b: string, where: string) {
  for (const x of AT) expect(value(a, x) / value(b, x), `${where}\n${a}  =  ${b}  at x = ${x}`).toBeCloseTo(1, 6)
}

describe.each(['rf.features', 'rf.asymptote'])('%s', (id) => {
  const problems = Array.from({ length: SEEDS }, (_, seed) => {
    const a = generateProblem('rationalFns', id, seed).answer as RationalFnsAnswer
    return { f: a.f, stage: new Map(a.stages.map((s) => [s.id as string, ascii(s.reveal.join('\n'))])) }
  })

  it('the function is undefined exactly at the numbers that are left out', () => {
    for (const { f, stage } of problems) {
      const text = stage.get('domain')
      if (!text) continue
      const factored = /f\(x\) = (.+)\.$/m.exec(text)
      if (factored) same(f, factored[1]!, f)
      const out = numbers(/is 0 at (.+?), so/.exec(text)?.[1] ?? '')
      expect(out.length, text).toBeGreaterThan(0)
      const [, bottom, ...more] = f.split('/')
      expect(more).toEqual([])
      for (const x of out) expect(value(bottom!, x), `${f} at ${x}`).toBeCloseTo(0, 9)
      expect(new Set(numbers(text.slice(text.indexOf('The domain is')))), text).toEqual(new Set(out))
    }
  })

  it('a hole is the point the function runs to', () => {
    let holes = 0
    for (const { f, stage } of problems) {
      for (const m of (stage.get('holes') ?? '').matchAll(/hole at x = (\S+)\. What is left is (.+?)\. At x = \S+ its top is (\S+) and its bottom is (\S+), so the hole is \((\S+), (\S+)\)\./g)) {
        const [, x, left, top, bottom, px, py] = m as unknown as string[]
        same(f, left!, f)
        expect(num(px!)).toBe(num(x!))
        expect(num(top!) / num(bottom!), m[0]).toBeCloseTo(num(py!), 9)
        expect(value(f, num(x!) + 1e-6), `${f}\n${m[0]}`).toBeCloseTo(num(py!), 3)
        holes++
      }
    }
    if (id === 'rf.features') expect(holes).toBeGreaterThan(20)
  })

  it('far out the function comes close to the line, and only when there is one', () => {
    const kinds = new Set<string>()
    for (const { f, stage } of problems) {
      const text = stage.get('asymptote')!
      const far = 1e6
      if (text.includes('no horizontal or slant asymptote')) {
        kinds.add('none')
        expect(Math.abs(value(f, far)), f).toBeGreaterThan(1e6)
        continue
      }
      const slant = /The quotient is the line: y = (.+?)\.(?:\s|$)/.exec(text)
      const flat = /asymptote is (?:the ratio of their coefficients, )?y = (?:\S+ = )?(\S+?)\.$/m.exec(text)
      kinds.add(slant ? 'slant' : 'flat')
      expect(slant ?? flat, text).not.toBeNull()
      const line = (slant ?? flat)![1]!
      expect(value(f, far) - value(line, far), `${f}\n${text}`).toBeCloseTo(0, 3)
      const lead = /leading terms count.*?: (\S+) over (\S+)\./.exec(text)
      if (lead) expect(value(lead[1]!, 1) / value(lead[2]!, 1), text).toBeCloseTo(value(line, 0), 9)
    }
    expect(kinds.has('flat') && kinds.has('slant')).toBe(true)
  })

  it('intercepts are on the graph', () => {
    for (const { f, stage } of problems) {
      const points = [...(stage.get('xint') ?? '').matchAll(new RegExp(`\\((${NUMBER}), 0\\)`, 'g'))]
      for (const m of points) expect(value(f, num(m[1]!)), `${f}\n${stage.get('xint')}`).toBeCloseTo(0, 9)
      const y = /f\(0\) = (\S+)\. The y-intercept is \(0, (\S+)\)\./.exec(stage.get('yint') ?? '')
      if (y) {
        expect(num(y[1]!)).toBe(num(y[2]!))
        expect(value(f, 0), f).toBeCloseTo(num(y[1]!), 9)
      } else if (stage.has('yint')) expect(Number.isFinite(value(f, 0)), f).toBe(false)
    }
  })
})

describe('rf.equation', () => {
  it('each rewritten equation has the same solutions, and the numbers in it are the right ones', () => {
    let cleared = 0
    let dropped = 0
    for (let seed = 0; seed < SEEDS; seed++) {
      const a = generateProblem('rationalFns', 'rf.equation', seed).answer as RationalFnsAnswer
      const [left, right] = a.equation.split('=') as [string, string]
      const text = ascii(a.reveal.join('\n'))
      const where = `${a.equation}\n${text}`
      for (const x of numbers(/is 0 at (.+?), so/.exec(text)![1]!)) expect(Math.abs(value(`(${left}) - (${right})`, x + 1e-9)) > 1e6 || text.includes('makes the denominator 0'), where).toBe(true)

      const m = /Multiply both sides by (.+?): (.+?) = (.+?)\.\nBring everything to one side: (.+?) = 0, and that is (.+?) = 0\./.exec(text)
      if (m) {
        cleared++
        const [, by, l, r, one, factored] = m as unknown as string[]
        same(`((${left}) - (${right}))(${by})`, `(${l}) - (${r})`, where)
        same(one!, factored!, where)
        const ratio = AT.map((x) => value(one!, x) / value(`(${l}) - (${r})`, x))
        for (const q of ratio) expect(q, where).toBeCloseTo(ratio[0]!, 6)
        for (const x of numbers(/candidates? (?:is|are) (.+)\./.exec(text)![1]!)) expect(value(one!, x), where).toBeCloseTo(0, 9)
      }
      if (text.includes('makes the denominator 0')) dropped++
      const solved = /solution set is \{(.+?)\}/.exec(text)
      expect(solved === null, where).toBe(text.includes('no solution'))
      for (const x of numbers(solved?.[1] ?? '')) expect(value(left, x) - value(right, x), where).toBeCloseTo(0, 9)
    }
    expect(cleared).toBeGreaterThan(50)
    expect(dropped).toBeGreaterThan(20)
  })
})
