/**
 * The worked lines of a sign chart, read back as numbers: each factoring, each zero, each sign and each interval has to be
 * true of the inequality on the screen, and a part's lines must not give a later part away.
 */
import { describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import { compileExpr } from '@/engine/expressions'
import { pretty } from '@/engine/functions/text'
import type { SignChartsAnswer } from './build'
import { explainLines, parseInequality } from './model'

const SEEDS = 200
const TYPES = ['sc.poly', 'sc.rational', 'sc.chart'] as const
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
const listOf = (s: string) => (s.match(new RegExp(NUMBER, 'g')) ?? []).map(num)

function same(a: string, b: string, where: string) {
  for (const x of AT) expect(value(a, x), `${where}\n${a}  =  ${b}  at x = ${x}`).toBeCloseTo(value(b, x), 6)
}

describe.each(TYPES)('%s', (id) => {
  const problems = Array.from({ length: SEEDS }, (_, seed) => {
    const a = generateProblem('signCharts', id, seed).answer as SignChartsAnswer
    const lines = explainLines(parseInequality(a.inequality))
    return { a, critical: lines.critical.map(ascii), signs: lines.signs.map(ascii), solution: lines.solution.map(ascii) }
  })

  it('every factoring and every rewriting is an identity', () => {
    let factored = 0
    for (const { a, critical } of problems) {
      const text = critical.join('\n')
      for (const m of text.matchAll(/Factor(?: the numerator| the denominator)?[:,] ([^,:\n]+?) = ([^,\n]+?)(?=[,.](?:\s|$))/g)) {
        same(m[1]!, m[2]!, a.inequality)
        factored++
      }
      const [left, right] = a.inequality.split(/[<>]=?/) as [string, string]
      const both = /and the denominator, ([^,:\n]+?) = ([^,\n]+?)\.(?:\s|$)/.exec(text)
      if (both) same(both[1]!, both[2]!, a.inequality)
      const one = /as one fraction: (.+?) [≤≥<>] 0, and that is (.+?) [≤≥<>] 0\./.exec(text)
      if (one) {
        same(one[1]!, one[2]!, a.inequality)
        same(one[1]!, `(${left}) - (${right})`, a.inequality)
      }
      const found = /at x = (\S+) the value is 0, so (.+?) is a factor\. Dividing by it leaves (.+?)\.(?:\s|$)/.exec(text)
      if (found) {
        const whole = new RegExp(`(?:Factor(?: the numerator| the denominator)?[:,] )([^,:\\n]+?) = `).exec(text)
        expect(value(found[2]!, num(found[1]!)), text).toBeCloseTo(0, 9)
        if (whole) same(whole[1]!, `(${found[2]})(${found[3]})`, a.inequality)
      }
    }
    if (id !== 'sc.rational') expect(factored).toBeGreaterThan(20)
  })

  it('every number is a zero of the factor it stands behind, and all of them are listed', () => {
    for (const { a, critical } of problems) {
      const text = critical.join('\n')
      const zeros = [...text.matchAll(new RegExp(`(?:[:,] |and |The factor )([^,:\\n]+?) is 0 at (${NUMBER})`, 'g'))]
      for (const m of zeros) expect(value(m[1]!, num(m[2]!)), `${a.inequality}\n${m[0]}`).toBeCloseTo(0, 9)
      const listed = /critical numbers? (?:are|is) (.+)\.$/.exec(critical[critical.length - 1]!)
      if (!listed) expect(critical[critical.length - 1], a.inequality).toContain('no critical number')
      else {
        const xs = listOf(listed[1]!)
        expect([...xs].sort((p, q) => p - q), a.inequality).toEqual(xs)
        expect(zeros.map((m) => num(m[2]!)).sort((p, q) => p - q), `${a.inequality}\n${text}`).toEqual(xs)
        expect(listOf(ascii(a.criticalText)), a.inequality).toEqual(xs)
      }
    }
  })

  it('the signs are the signs of the inequality, and they change where the lines say so', () => {
    for (const { a, signs } of problems) {
      const [left, right] = a.inequality.split(/[<>]=?/) as [string, string]
      const xs = listOf(ascii(a.criticalText))
      const spots = xs.length ? [xs[0]! - 1, ...xs.slice(1).map((x, i) => (x + xs[i]!) / 2), xs[xs.length - 1]! + 1] : [0]
      const real = spots.map((x) => (value(`(${left}) - (${right})`, x) > 0 ? '+' : '-'))
      const said = /From left to right the signs are (.+)\.$/.exec(signs[signs.length - 1]!)![1]!.split(', ')
      expect(said, a.inequality).toEqual(real)
      expect(signs[0], a.inequality).toContain(real[real.length - 1] === '+' ? 'is positive' : 'is negative')
      const text = signs.join('\n')
      const changes = listOf(/the sign changes at (.+?)(?:, because|\.(?:\s|$))/.exec(text)?.[1] ?? '')
      const stays = listOf(/does not change at (.+?), because/.exec(text)?.[1] ?? '')
      expect([...changes, ...stays].sort((p, q) => p - q), a.inequality).toEqual(xs)
      xs.forEach((x, i) => expect(changes.includes(x), `${a.inequality} at ${x}\n${text}`).toBe(real[i] !== real[i + 1]))
    }
  })

  it('the last line is the answer, and each number is let in or left out as the lines say', () => {
    for (const { a, solution } of problems) {
      const last = solution[solution.length - 1]!
      const shown = ascii(pretty(a.solutionText))
      expect(last, a.inequality).toBe(a.solutionText === 'no solution' ? 'There is no solution.' : `The solution is ${shown}.`)
      const text = solution.join('\n')
      const zeros = listOf(/so (.+?) (?:is|are) (?:included|left out)\./.exec(text)?.[1] ?? '')
      const breaks = listOf(/^At (.+?) the denominator is 0/m.exec(text)?.[1] ?? '')
      expect([...zeros, ...breaks].sort((p, q) => p - q), `${a.inequality}\n${text}`).toEqual(listOf(ascii(a.criticalText)))
      expect(text.includes('is included.') || text.includes('are included.')).toBe(zeros.length > 0 && /[<>]=/.test(a.inequality))
    }
  })

  it('no part shows what a later part asks for', () => {
    for (const { a, critical, signs } of problems) {
      expect(critical.join('\n'), a.inequality).not.toMatch(/positive|negative|∞|solution/)
      expect(signs.join('\n'), a.inequality).not.toMatch(/∞|solution|included/)
    }
  })
})
