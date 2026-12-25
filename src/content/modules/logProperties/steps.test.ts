/**
 * The steps of "Expand a logarithm" and "Condense a sum of logs": one rule at a time, a hint on every line she can be
 * on, and reasons that fit the numbers.
 */
import { describe, expect, it } from 'vitest'
import '@/content/modules'
import { generateProblem, getModule } from '@/content'
import { checkLogRewrite, isExpandedLog, isSingleLog } from '@/engine'
import type { ProblemInstance } from '@/content/types'
import { lpFinished, lpSteps } from './steps'

const TYPES = ['lp.expand', 'lp.condense'] as const
const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1)
const mod = getModule('logProperties')

function answerOf(p: ProblemInstance) {
  if (p.answer.type !== 'logProperties') throw new Error(p.id)
  return p.answer
}

/** The path from a line she wrote herself. */
const from = (question: 'expand' | 'condense', line: string, answer: string) => lpSteps(question, line, ['x', 'y', 'n'], answer).map((s) => s.text)

describe('one rule at a time', () => {
  for (const type of TYPES) {
    it(`${type}: the start always has a hint, and each line of the path leads to the next`, () => {
      for (const seed of SEEDS) {
        const p = generateProblem('logProperties', type, seed)
        const a = answerOf(p)
        const opts = { assumePositive: true, vars: a.vars }
        expect(mod.progress(p, null, false), p.id).toMatchObject({ stage: 0, label: 'write your first line', path: 'none' })
        expect(lpFinished(a.question, a.expr, a.vars), `${p.id} starts finished`).toBe(false)
        let line: string | null = null
        p.canonical.forEach((step, i) => {
          expect(mod.nextStep(p, line, false), `${p.id} at ${line ?? a.expr}`).toEqual(step)
          expect(checkLogRewrite(line ?? a.expr, step.text, opts).ok, `${p.id}: ${step.text}`).toBe(true)
          line = step.text
          expect(mod.progress(p, line, false).stage, p.id).toBe(i + 1)
        })
        expect(line, p.id).toBe(a.answerText)
        expect(mod.nextStep(p, line, false), p.id).toBeNull()
        expect(mod.progress(p, line, false).label, p.id).toBe('finished form')
      }
    })
  }

  it('expanding splits the products first and leaves the exponents for the second line', () => {
    let two = 0
    for (const seed of SEEDS) {
      const p = generateProblem('logProperties', 'lp.expand', seed)
      if (p.canonical.length < 2) continue
      two++
      const first = p.canonical[0]!.text
      expect(first, p.id).not.toMatch(/\d(?:log|ln)|\)(?:log|ln)/)
      expect(isExpandedLog(first, answerOf(p).vars), `${p.id}: ${first}`).toBe(false)
      expect(isExpandedLog(p.canonical[1]!.text, answerOf(p).vars), p.id).toBe(true)
    }
    expect(two).toBeGreaterThan(200)
  })

  it('condensing puts the numbers back inside first, then joins the logs', () => {
    for (const seed of SEEDS) {
      const p = generateProblem('logProperties', 'lp.condense', seed)
      const first = p.canonical[0]!.text
      if (p.canonical.length < 2) expect(isSingleLog(first, answerOf(p).vars), p.id).toBe(true)
      else expect(first, p.id).not.toMatch(/\d(?:log|ln)|\)(?:log|ln)|[+-] \d+$/)
    }
  })

  it('goes on from a line of her own', () => {
    expect(from('expand', 'ln(sqrt(x)) - 4ln(y)', '(1/2)ln(x) - 4ln(y)')).toEqual(['(1/2)ln(x) - 4ln(y)'])
    expect(from('expand', 'log(100) + log(x/y^3)', '2 + log(x) - 3log(y)')).toEqual(['log(100) + log(x) - log(y^3)', '2 + log(x) - 3log(y)'])
    expect(from('expand', 'log(x) + 2 - 3log(y)', '2 + log(x) - 3log(y)')).toEqual([])
    expect(from('condense', 'log(x^2/y^2) + 4log(n)', 'log(x^2n^4/y^2)')).toEqual(['log(x^2/y^2) + log(n^4)', 'log(x^2n^4/y^2)'])
    expect(from('condense', 'log_5(x^2/6) + 2', 'log_5(25x^2/6)')).toEqual(['log_5(x^2/6) + log_5(25)', 'log_5(25x^2/6)'])
    expect(from('condense', 'log((x^2 * n^4)/y^2)', 'log(x^2n^4/y^2)')).toEqual([])
  })
})

describe('the words of a step', () => {
  for (const type of TYPES) {
    it(`${type}: a hint names no number, a reason names the numbers of its own problem`, () => {
      for (const seed of SEEDS) {
        const p = generateProblem('logProperties', type, seed)
        for (const step of p.canonical) {
          expect(step.nudge, p.id).not.toMatch(/\d/)
          expect(step.nudge.length, p.id).toBeGreaterThan(40)
          // A sentence starts with a capital, or with a letter of the problem: "y^2 and 4 are added, …".
          expect(step.why, `${p.id}: ${step.text}`).toMatch(/^(?:[^a-z]|[exyn](?![a-z])|ln\(|log).*\.$/)
          expect(step.why, p.id).not.toMatch(/undefined|NaN|null| {2}|\.\./)
          // "log₅(25) is 2, because 5^2 = 25"
          for (const [, base, exp, value] of step.why!.matchAll(/(\d+)\^(\d+) = (\d+)/g)) expect(Number(base) ** Number(exp!), `${p.id}: ${step.why}`).toBe(Number(value))
        }
      }
    })
  }

  it('says what happens to each part', () => {
    const why = (type: string, expr: string) => {
      const seed = Array.from({ length: 4000 }, (_, i) => i + 1).find((s) => generateProblem('logProperties', type, s).statementText === expr)
      if (!seed) throw new Error(`${expr} is not among the first 4000`)
      return generateProblem('logProperties', type, seed).canonical.map((s) => s.why)
    }
    expect(why('lp.expand', 'ln(sqrt(x) / y^4)')).toEqual([
      '√x is on top, so its log comes first. y^4 is on the bottom, so its log is subtracted.',
      '√x is x^(1/2), so 1/2 comes down in front. The 4 in y^4 comes down in front.',
    ])
    expect(why('lp.expand', 'ln(e^3 * x)')).toEqual(['e^3 and x are multiplied, so each gets its own log, and the logs are added. ln(e^3) is 3.'])
    expect(why('lp.expand', 'log_4(16 * x^2)')).toEqual([
      '16 and x^2 are multiplied, so each gets its own log, and the logs are added.',
      'The 2 in x^2 comes down in front. log₄(16) is 2, because 4^2 = 16.',
    ])
    expect(why('lp.condense', '2log_5(x) - log_5(6) + 2')).toEqual([
      'The 2 in front goes up as an exponent: x^2. The plain 2 is log₅(25), because 5^2 = 25.',
      'x^2 and 25 are added, so they go on top. 6 is subtracted, so it goes on the bottom.',
    ])
  })
})
