/** Every worked line of the angle formulas and the trig equations, read as numbers: both sides of each "=" agree. */
import { describe, expect, it } from 'vitest'
import type { TrigPart } from '@/content/types'
import { chainHolds, texNumber, texPieces, type TexEnv } from '@/content/texChains.testkit'
import { factorShapeAt, factorStages, FACTOR_CATALOG } from '../trigEquations/factor'
import { LINEAR_CATALOG, linearStages } from '../trigEquations/linear'
import { plain, texPlain } from '../trig/text'
import { DOUBLE_CATALOG, doubleStages } from './double'
import { HALF_CATALOG, halfStages } from './half'
import { SUM_CATALOG, sumStages } from './sumdiff'

const num = (text: string) => {
  const [n, d] = text.split('/').map(Number)
  return d ? n! / d : n!
}

const lines = (stages: readonly TrigPart[], id: string) => {
  const reveal = stages.find((s) => s.id === id)!.reveal
  expect(reveal.length, id).toBeGreaterThan(0)
  return reveal
}

/** Every piece with "=" holds for one of these values of the letters. */
function holds(line: string, envs: readonly TexEnv[]): void {
  for (const tex of texPieces(line)) if (tex.includes('=') && !tex.includes('\\pm')) expect(envs.some((env) => chainHolds(tex, env)), `${line}\n${tex}`).toBe(true)
}

/** Read as words (the example sheet, the tutor), no line keeps a piece of TeX. */
function readsAsWords(stages: readonly TrigPart[]): void {
  for (const stage of stages) for (const text of [stage.ask, stage.label, stage.nudge, ...stage.reveal]) expect(plain(text), text).not.toMatch(/[\\{}$]/)
}

const last = (reveal: readonly string[]) => reveal[reveal.length - 1]!
const lastValue = (line: string) => texPieces(line).at(-1)!.split('=').at(-1)!

describe('the work of the trig formulas', () => {
  it('ta.sumdiff: every line holds and ends at the answer', () => {
    for (const item of SUM_CATALOG) {
      const stages = sumStages(item)
      const env = { A: (item.split.a * Math.PI) / 180, B: (item.split.b * Math.PI) / 180 }
      for (const id of ['split', 'formula', 'value']) for (const line of lines(stages, id)) holds(line, [env])
      const rad = (item.deg * Math.PI) / 180
      const want = { sin: Math.sin(rad), cos: Math.cos(rad), tan: Math.tan(rad), csc: 1 / Math.sin(rad), sec: 1 / Math.cos(rad), cot: 1 / Math.tan(rad) }[item.fn]
      const value = lines(stages, 'value')
      expect(texNumber(lastValue(last(value))), last(value)).toBeCloseTo(want, 9)
      const top = value.find((l) => l.includes('the top is'))
      if (top) {
        const [, , t, b] = texPieces(top)
        expect(texNumber(t!)! / texNumber(b!)!, top).toBeCloseTo(Math.tan(rad), 9)
      }
      const by3 = value.find((l) => l.startsWith('Multiply top and bottom by 3'))
      if (by3) expect(texNumber(texPieces(by3)[0]!), by3).toBeCloseTo(Math.tan(rad), 9)
      if (item.unit === 'rad') expect(texNumber(texPieces(lines(stages, 'split')[0]!)[0]!)).toBeCloseTo(rad, 9)
      if (item.fn === 'csc' || item.fn === 'sec') expect(texNumber(texPieces(value.find((l) => l.includes('is 1 over that'))!)[0]!)).toBeCloseTo(want, 9)
    }
  })

  it('ta.double: every line holds for the angle, and each part ends at its answer', () => {
    for (const item of DOUBLE_CATALOG) {
      const sin = num(item.given === 'sin' ? item.givenText : item.missingText)
      const cos = num(item.given === 'cos' ? item.givenText : item.missingText)
      const env = { θ: Math.atan2(sin, cos) }
      const stages = doubleStages(item)
      for (const stage of stages) {
        for (const line of lines(stages, stage.id)) holds(line, [env])
        expect(texNumber(lastValue(last(stage.reveal))), last(stage.reveal)).toBeCloseTo(num(stage.answerText), 9)
      }
    }
  })

  it('ta.half: the ends are halved, and every line holds for the angle', () => {
    for (const item of HALF_CATALOG) {
      const cos = item.cos[0] / item.cos[1]
      const up = Math.acos(cos)
      const theta = item.rangeId === 'q2' ? up : item.rangeId === 'q3' ? 2 * Math.PI - up : item.rangeId === 'q4' ? 2 * Math.PI - up : -up
      const env = { θ: theta }
      const lo = texNumber(item.lo)!
      const hi = texNumber(item.hi)!
      expect(theta > lo && theta < hi, item.prompt).toBe(true)
      const stages = halfStages(item)
      const [a, b, c, d] = texPieces(lines(stages, 'quadrant')[0]!).map((t) => texNumber(t)!)
      expect([b! * 2, d! * 2, a, c]).toEqual([expect.closeTo(lo, 9), expect.closeTo(hi, 9), expect.closeTo(lo, 9), expect.closeTo(hi, 9)])
      const value = lines(stages, 'value')
      for (const line of value) holds(line, [env])
      const formula = texPieces(value[0]!)[0]!.split('=\\')[0]!
      expect(formula).toContain('\\frac{\\theta}{2}')
      const plusMinus = texNumber(texPieces(value[0]!)[0]!.split('= \\pm')[1]!, env)!
      expect(plusMinus, value[0]).toBeCloseTo(Math.abs({ sin: Math.sin, cos: Math.cos, tan: Math.tan }[item.fn](theta / 2)), 9)
      const under = texNumber(lastValue(value[1]!))!
      expect(Math.sqrt(under), value[1]).toBeCloseTo(plusMinus, 9)
    }
  })

  it('te.linear: every line holds at a solution, and the angles listed are the answer', () => {
    for (const item of LINEAR_CATALOG) {
      const stages = linearStages(item)
      const envs = item.solutionDegs.map((deg) => ({ x: (num(deg) * Math.PI) / 180 }))
      for (const stage of stages) for (const line of lines(stages, stage.id)) holds(line, envs)
      expect(texPlain(lastValue(last(lines(stages, 'isolate')))).replace(/−/g, '-'), item.plainEq).toBe(item.valueText)
      expect(texPieces(last(lines(stages, 'solutions'))).slice(1).map(texPlain).join(', ')).toBe(item.solutions)
      expect(texPieces(last(lines(stages, 'reference')))[0]).toBeTruthy()
      expect(texPlain(texPieces(last(lines(stages, 'reference'))).find((t) => !t.includes('='))!)).toBe(item.refText)
    }
  })

  it('te.factor: the product, both factors, each list and the whole list', () => {
    for (let i = 0; i < FACTOR_CATALOG.length; i += 2) {
      const { shape, fn } = factorShapeAt(i)
      const stages = factorStages(shape, fn)
      const { a, b, c } = FACTOR_CATALOG[i]!.left
      const poly = (u: number) => a! * u * u + b! * u + c!
      const factor = lines(stages, 'factor')
      for (const u of [0.37, -1.6, 2.2]) for (const line of factor.slice(0, -1)) for (const tex of texPieces(line)) if (tex.includes('=')) expect(chainHolds(tex, { u }), line).toBe(true)
      for (const x of [0.4, 1.1, 2.5]) {
        const product = texPieces(last(factor)).find((t) => t.endsWith('= 0'))!.split('=')[0]!
        expect(texNumber(product, { x }), last(factor)).toBeCloseTo(poly({ sin: Math.sin, cos: Math.cos, tan: Math.tan }[fn](x)), 9)
      }
      const roots = [-shape.q / shape.p, -shape.s / shape.r]
      lines(stages, 'equations').forEach((line, k) => {
        expect(texNumber(lastValue(line)), line).toBeCloseTo(roots[k]!, 9)
        const zero = texPieces(line).find((t) => t.endsWith('= 0'))
        const at = { sin: Math.asin, cos: Math.acos, tan: Math.atan }[fn](roots[k]!)
        if (zero && !Number.isNaN(at)) expect(texNumber(zero.split('=')[0]!, { x: at }), line).toBeCloseTo(0, 9)
      })
      for (const id of ['first', 'second']) {
        const stage = stages.find((s) => s.id === id)!
        if (stage.kind === 'choice') {
          expect(stage.reveal.join(' ')).toContain('has no solution')
          expect(Math.abs(texNumber(lastValue(stage.reveal[0]!))!)).toBeGreaterThan(1)
          continue
        }
        const degs = stage.check.kind === 'angles' ? stage.check.degs.map((d) => ({ x: (num(d) * Math.PI) / 180 })) : []
        for (const line of stage.reveal) holds(line, degs)
        expect(texPieces(last(stage.reveal)).slice(1).map((t) => texPlain(t).replace('x = ', '')).join(', '), last(stage.reveal)).toBe(stage.answerText)
      }
      const all = stages.find((s) => s.id === 'all')!
      expect(texPieces(last(all.reveal)).map(texPlain).join(', ')).toBe(all.answerText)
    }
  })

  it('every question, hint and line of the five types reads as words', () => {
    for (const item of SUM_CATALOG) readsAsWords(sumStages(item))
    for (const item of DOUBLE_CATALOG) readsAsWords(doubleStages(item))
    for (const item of HALF_CATALOG) readsAsWords(halfStages(item))
    for (const item of LINEAR_CATALOG) readsAsWords(linearStages(item))
    FACTOR_CATALOG.forEach((_, i) => {
      const { shape, fn } = factorShapeAt(i)
      readsAsWords(factorStages(shape, fn))
    })
    expect(plain('$\\cos\\frac{\\theta}{2} = \\pm\\sqrt{\\frac{1 + \\cos\\theta}{2}}$')).toBe('cos(θ/2) = ±√((1 + cos θ)/2)')
    expect(plain('$\\csc\\frac{7\\pi}{12} = \\frac{4\\left(\\sqrt{6} - \\sqrt{2}\\right)}{6 - 2}$')).toBe('csc(7π/12) = 4(√6 − √2)/(6 − 2)')
  })
})
