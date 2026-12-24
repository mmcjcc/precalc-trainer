/** The standard tests, run on the fixture lesson, and the tools lessons use in their own tests. */
import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import { FIXTURE_LESSON as LESSON, QUADRATIC, RATE, VECTOR } from './kit.fixture'
import { registerChecker } from './checkers'
import { assemble, drawLesson } from './define'
import { expectDraft, lessonContract, lostVariants, notJson, readNamed, readNumbers, readTuples, readValue, repeatedAnswers, sameText, strayNumbers, sweep, tellingReplies, texIssue } from './testing'
import type { PartsAnswer, PartsDraft, PartsTemplate } from './types'

lessonContract(LESSON, {
  repeats: { 'fx.quadratic/a': { max: 0.1, reason: 'the rule itself, written out so that this option is used once' } },
})

describe('reading a problem back from its words', () => {
  it('reads numbers with their signs', () => {
    expect(readNumbers('A vector starts at $P(-3, 4)$ and ends at $Q(5, -12)$.')).toEqual([-3, 4, 5, -12])
    expect(readNumbers('$x^2 - 5x + 6 = 0$')).toEqual([5, 6, 0])
    expect(readNumbers('$\\frac{3}{4}$ of 1,200 g of H₂O')).toEqual([0.75, 1200])
  })

  it('reads a named number, whatever stands before it', () => {
    expect(readNamed('A side $a = 5$ and an angle $\\theta = -40^{\\circ}$.', 'θ')).toBe(-40)
    expect(readNamed('A side $a = 5$ and an angle $\\theta = -40^{\\circ}$.', 'a')).toBe(5)
    expect(() => readNamed('A side of 5.', 'a')).toThrow(/a = a number/)
    expect(() => readNamed('$a = b$ and 5', 'a')).toThrow(/a = a number/)
  })

  it('reads points and vectors', () => {
    expect(readTuples('From $(1, -2)$ to $\\left(\\frac{1}{2}, 3\\right)$ along $\\langle 4, 0, -1\\rangle$.')).toEqual([[1, -2], [0.5, 3], [4, 0, -1]])
  })

  it('reads an exact value', () => {
    expect(readValue('(3√11)/2')).toBeCloseTo(4.97493718553, 10)
    expect(() => readValue('x + 1')).toThrow()
  })

  it('compares texts by what they say', () => {
    expect(sameText('$\\frac{3}{4}x$', '3/4 x')).toBe(false)
    expect(sameText('$x^2 - 5$', 'x² − 5')).toBe(true)
  })

  it('knows good TeX from bad', () => {
    expect(texIssue('\\frac{1}{2}')).toBeNull()
    expect(texIssue('\\frac{1}{')).not.toBeNull()
  })
})

describe('a case worked by hand', () => {
  const firstWith = (t: typeof VECTOR): PartsDraft => {
    for (let k = 1; ; k++) {
      const d = t.draw(makeRng(k), k)
      if (d) return d
    }
  }
  const fixed: PartsDraft = (() => {
    const d = structuredClone(firstWith(VECTOR))
    const [a, b] = d.parts
    if (a?.kind !== 'point' || b?.kind !== 'exact') throw new Error('the fixture changed')
    a.answer = ['3', '-4']
    a.traps[0]!.answer = '⟨-3, 4⟩'
    b.answer = '5'
    b.traps[0]!.answer = '25'
    b.traps[1]!.answer = '7'
    return d
  })()

  it('passes when every part and slip is as worked', () => {
    expectDraft(fixed, { a: '⟨3, −4⟩', b: '5' }, { a: { fx_reversed: '⟨−3, 4⟩' }, b: { fx_no_root: '25', fx_added: '7' } })
    expectDraft(fixed, { a: '3i - 4j' })
  })

  it('fails on a wrong answer, a wrong slip and a lost part', () => {
    expect(() => expectDraft(fixed, { b: '6' })).toThrow()
    expect(() => expectDraft(fixed, {}, { b: { fx_added: '25' } })).toThrow()
    expect(() => expectDraft(fixed, { c: '5' })).toThrow(/no part c/)
    expect(() => expectDraft(null, {})).toThrow(/turned these numbers down/)
  })
})

/** Each fixture problem solved again from the words on the screen, the way every lesson's own test does it. */
describe('solved again from the words', () => {
  const answers = (t: typeof VECTOR) => Array.from({ length: 100 }, (_, i) => drawLesson(t, LESSON, i + 1).drawn!.answer)
  const typed = (a: PartsAnswer, i: number) => a.parts[i]!.answer

  it('vectors', () => {
    for (const a of answers(VECTOR)) {
      const [p, q] = readTuples(a.prompt) as [number[], number[]]
      const v = [q[0]! - p[0]!, q[1]! - p[1]!]
      expect((typed(a, 0) as string[]).map(Number)).toEqual(v)
      expect(readValue(typed(a, 1) as string)).toBeCloseTo(Math.hypot(...v), 9)
    }
  })

  it('speeds', () => {
    for (const a of answers(RATE)) {
      const [miles, hours] = readNumbers(a.prompt) as [number, number]
      const [limit] = readNumbers(a.givens![0]!) as [number]
      expect(Math.abs(Number(typed(a, 0)) - miles / hours)).toBeLessThanOrEqual(0.05)
      expect(typed(a, 1)).toBe(miles / hours > limit ? 'over' : 'under')
    }
  })

  it('quadratics', () => {
    for (const a of answers(QUADRATIC)) {
      const [r, s] = (typed(a, 1) as string[]).map(Number) as [number, number]
      const shown = a.display![0]!
      const c = readNumbers(shown).at(-2)! * (/- \d+ = 0/.test(shown) ? -1 : 1)
      expect(r * s).toBe(c)
    }
  })
})

/** The contract is only worth running if it fails on a lesson that deserves it. */
describe('the contract catches', () => {
  it('an answer worth guessing, unless a reason allows it', () => {
    const lazy: PartsTemplate = {
      ...VECTOR,
      draw: (rng, seed) => {
        const d = VECTOR.draw(rng, seed)
        const size = d?.parts[1]
        return size?.kind === 'exact' && ['√13', '√29', '2√5'].includes(size.answer) ? d : null
      },
    }
    const { seen } = sweep(LESSON, lazy, 60)
    expect(repeatedAnswers(lazy, seen, {}).join()).toMatch(/part b: the answer “(√13|√29|2√5)” comes up in/)
    expect(repeatedAnswers(lazy, seen, { repeats: { 'fx.vector/b': { max: 1, reason: 'three lengths only' } } })).toEqual([])
  })

  it('a choice whose right answer always stands first', () => {
    const { seen } = sweep(LESSON, RATE, 60)
    for (const { answer } of seen) {
      const p = answer.parts[1]!
      if (p.kind === 'choice') p.choices.sort((x) => (x.id === p.answer ? -1 : 1))
    }
    expect(repeatedAnswers(RATE, seen, {}).join()).toMatch(/part b: the place among the choices “number 1”/)
  })

  it('a variant that the gate always turns away', () => {
    const half: PartsTemplate = {
      ...VECTOR,
      draw: (rng, seed) => {
        const d = VECTOR.draw(rng, seed)
        if (!d || rng.chance(0.5)) return d
        const size = d.parts[1]!
        return { ...d, prompt: `${d.prompt} It is ${size.kind === 'exact' ? size.answer : ''} long.`, params: { variant: 'telling' } }
      },
    }
    expect(lostVariants(sweep(LESSON, half, 20)).join()).toMatch(/variant telling never passes: .*can be read in the prompt/)
    expect(lostVariants(sweep(LESSON, VECTOR, 20))).toEqual([])
  })

  it('data that JSON would lose', () => {
    expect(notJson({ a: [1, -0, null, 'x', undefined], b: { c: NaN, d: () => 1 } })).toEqual(['problem.b.c is NaN', 'problem.b.d is a function'])
  })

  it('a number on a card that is neither reserved nor part of a rule', () => {
    expect(strayNumbers('For example, 3x + 57 = 0.', [0])).toEqual(['57'])
    expect(strayNumbers('H₂O, x² and $a_1$', [])).toEqual([])
  })

  it('a reply that tells, and a checker that takes anything', () => {
    registerChecker('telling', { grade: (_d, text) => (text === 'thirty' ? { verdict: 'correct', message: 'Yes.' } : { verdict: 'invalid', message: 'Type thirty, please.' }) })
    registerChecker('easy', { grade: () => ({ verdict: 'correct', message: 'Yes.' }) })
    const base = drawLesson(RATE, LESSON, 1).drawn!.draft
    const custom = (checker: string): PartsAnswer =>
      assemble({ ...base, parts: [{ ...base.parts[1]!, id: 'a', kind: 'custom', checker, data: null, answer: 'thirty', input: 'text', traps: [] }] }, LESSON, 1)
    expect(tellingReplies(custom('telling')).join()).toMatch(/shows an answer/)
    expect(tellingReplies(custom('easy')).join()).toMatch(/a accepts “1001”/)
  })
})
