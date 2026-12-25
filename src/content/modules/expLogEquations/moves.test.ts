/** The steps of the equation types: each line has its own reason, and every number in a reason is right. */
import { describe, expect, it } from 'vitest'
import '@/content/modules'
import { generateProblem, getModule } from '@/content'
import { compileExpr, normalizeInput, parseExpression } from '@/engine'
import type { ProblemInstance } from '@/content/types'

const TYPES = ['ee.exponential', 'ee.logarithmic', 'ee.quadratic'] as const
const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1)
const mod = getModule('expLogEquations')

function answerOf(p: ProblemInstance) {
  if (p.answer.type !== 'expLogEquations') throw new Error(p.id)
  return p.answer
}

/** The value of a piece of a sentence, or null when it is not a formula in this letter. */
function valueOf(text: string, letter: 'x' | 'u', at: number): number | null {
  const typed = normalizeInput(text.replace(/÷/g, '/').replace(new RegExp(`(?<![a-z])${letter}(?![a-z])`, 'g'), 'x')).trim()
  const p = parseExpression(typed, ['x'])
  if (!p.ok) return null
  const v = compileExpr(p.text)({ x: at })
  return v === 'undef' ? null : v
}

const FORMULA = "[-−+·÷*^()\\d\\sxu.]"

/** Every claim in a reason that can be checked by arithmetic; returns how many there were. */
function checkClaims(why: string, where: string): number {
  let claims = 0
  const same = (a: string, b: string, letter: 'x' | 'u', points: readonly number[]) => {
    for (const at of points) {
      const [p, q] = [valueOf(a, letter, at), valueOf(b, letter, at)]
      expect(p, `${where}: ${a}`).not.toBeNull()
      expect(q, `${where}: ${b}`).not.toBeNull()
      expect(Math.abs(p! - q!), `${where}: ${a} = ${b}`).toBeLessThan(1e-9)
    }
    claims++
  }
  // "3000 ÷ 1000 = 3", "14 − 2 = 12"
  for (const [, a, b] of why.matchAll(/(?<![\w^(])(\d+ [÷−-] \d+) = (\d+)(?!\w)/g)) same(a!, b!, 'x', [0])
  // "343 is 7^3", "what is inside the log is 6^2, and that is 36"
  for (const [, a, b] of why.matchAll(/(?<![\w^])(\d+) is (\d+\^\d+)/g)) same(a!, b!, 'x', [0])
  for (const [, a, b] of why.matchAll(/ is (\d+\^\d+), and that is (\d+)/g)) same(a!, b!, 'x', [0])
  // "x^2 − 5x − 36 = 0. That factors as (x − 9)(x + 4) = 0", "… = 0, and that factors as …"
  for (const [, a, b] of why.matchAll(new RegExp(`((?<![a-z])[xu]\\^2${FORMULA}*) = 0(?:\\. That|, and that) factors as (${FORMULA}+) = 0`, 'g'))) {
    same(a!, b!, a!.includes('u') ? 'u' : 'x', [-3, 0, 1, 2, 5])
  }
  return claims
}

describe('the reasons of the equation steps', () => {
  for (const type of TYPES) {
    it(`${type}: every step has its own hint and reason, and the arithmetic in it holds`, () => {
      let claims = 0
      for (const seed of SEEDS) {
        const p = generateProblem('expLogEquations', type, seed)
        for (const step of p.canonical) {
          const where = `${p.id} ${step.text}`
          expect(step.nudge, where).not.toMatch(/\d/)
          expect(step.why, where).toMatch(/^(?:[^a-z]|[ex](?![a-z])|ln\b|log).*\.$/)
          expect(step.why, where).not.toMatch(/undefined|NaN|null| {2}|\.\.|\*/)
          claims += checkClaims(step.why!, where)
        }
        expect(new Set(p.canonical.map((s) => s.nudge)).size, p.id).toBe(p.canonical.length)
      }
      expect(claims, type).toBeGreaterThan(200)
    })
  }

  it('the path ends with x by itself, and the closing list says each line', () => {
    for (const type of TYPES) {
      for (const seed of SEEDS) {
        const p = generateProblem('expLogEquations', type, seed)
        const a = answerOf(p)
        expect(a.path[a.path.length - 1], p.id).toMatch(/^x = [^x]+(?: or x = [^x]+)*$/)
        expect(a.reveal.length, p.id).toBe(a.path.length + (a.places || /about/.test(a.reveal[a.reveal.length - 1]!) ? 1 : 0))
        if (a.places) expect(a.reveal[a.reveal.length - 1], p.id).toContain(a.answerText.replace(/-/g, '−'))
        if (seed <= 40) expect(mod.nextStep(p, null, false)?.text, p.id).toBe(a.path[0])
      }
    }
  })

  it('a rounded value agrees with the exact line above it', () => {
    let seen = 0
    for (const type of TYPES) {
      for (const seed of SEEDS) {
        const p = generateProblem('expLogEquations', type, seed)
        const a = answerOf(p)
        const said = /x is (?:about )?(−?[\d.]+)\.$/.exec(a.reveal[a.reveal.length - 1]!)
        if (!said) continue
        const exact = valueOf(a.path[a.path.length - 1]!.replace(/^x = /, ''), 'x', 0)
        expect(Math.abs(Number(said[1]!.replace('−', '-')) - exact!), p.id).toBeLessThanOrEqual(0.5 * 10 ** -(said[1]!.split('.')[1]?.length ?? 0) + 1e-9)
        seen++
      }
    }
    expect(seen).toBeGreaterThan(150)
  })
})
