import { describe, expect, it } from 'vitest'
import type { SatLevel, SatSkillId } from '@/content/sat/types'
import type { SatResult, SatResultRow } from '@/store'
import { missedList, nextSkills, seenBankItems, skillAnswers, skillStats } from './stats'

let seq = 0
const row = (k: SatSkillId, ok: boolean, more: Partial<SatResultRow> = {}): SatResultRow => ({ r: `t/x.1/${++seq}/2/m/p`, g: 'g', k, l: 2, a: 'A', ok, m: 0, s: 30, ...more })
const result = (endedAt: number, rows: SatResultRow[]): SatResult => ({
  v: 1,
  id: `r${endedAt}`,
  kind: 'quick',
  mode: 'practice',
  startedAt: endedAt,
  endedAt,
  pauses: 0,
  awaySecs: 0,
  seenBefore: 0,
  modules: [{ section: 'math', stage: 0, limitSecs: null, usedSecs: 0, asked: rows.length, right: 0, blank: 0 }],
  rows,
})
const many = (k: SatSkillId, right: number, wrong: number, l: SatLevel = 2) => [
  ...Array.from({ length: wrong }, () => row(k, false, { l })),
  ...Array.from({ length: right }, () => row(k, true, { l })),
]

describe('her level in a skill', () => {
  const level = (right: number, wrong: number) => skillStats([result(1, many('geo.circles', right, wrong))])('geo.circles').level
  it('is 2 at first, 1 under half right, 2 to four fifths, 3 above', () => {
    expect(skillStats([])('geo.circles')).toEqual({ asked: 0, right: 0, est: 0.5, level: 2 })
    expect(level(3, 5)).toBe(1)
    expect(level(4, 4)).toBe(2)
    expect(level(4, 1)).toBe(2)
    expect(level(7, 1)).toBe(3)
  })
  it('reads the last eight answers, and the count the last twelve', () => {
    const s = skillStats([result(1, many('geo.circles', 0, 10)), result(2, many('geo.circles', 8, 0))])('geo.circles')
    expect(s).toMatchObject({ level: 3, asked: 12, right: 8 })
  })
  it('leaves out blanks and questions that do not count', () => {
    const rows = [row('geo.circles', false, { a: null }), row('geo.circles', false, { void: true }), row('geo.circles', true)]
    expect(skillAnswers([result(1, rows)], 'geo.circles')).toHaveLength(1)
  })
})

describe('what to work on next', () => {
  it('does not call her weak in what she is good at: half right of hard ones beats half right of easy ones', () => {
    const s = skillStats([result(1, [...many('geo.circles', 5, 5, 3), ...many('geo.area-volume', 5, 5, 1)])])
    expect(s('geo.circles').est).toBeGreaterThan(s('geo.area-volume').est)
  })
  it('puts weak skills first by what they cost on the test, then ones she has not tried', () => {
    const results = [result(1, [...many('geo.circles', 1, 5), ...many('alg.linear-functions', 1, 5), ...many('adv.equivalent-expressions', 9, 0)])]
    const next = nextSkills(results, ['geo.circles', 'alg.linear-functions', 'adv.equivalent-expressions', 'psda.percentages'])
    expect(next).toEqual([
      { skill: 'alg.linear-functions', why: 'weak', asked: 6, right: 1 },
      { skill: 'geo.circles', why: 'weak', asked: 6, right: 1 },
      { skill: 'psda.percentages', why: 'new', asked: 0, right: 0 },
    ])
  })
  it('says nothing about a skill with fewer than four answers', () => {
    expect(nextSkills([result(1, many('geo.circles', 0, 3))], ['geo.circles'])).toEqual([])
  })
  it('spreads the untried over the domains', () => {
    const next = nextSkills([], ['alg.linear-eq-1v', 'alg.linear-functions', 'adv.nonlinear-functions', 'geo.circles'])
    expect(next.map((n) => n.skill)).toEqual(['alg.linear-eq-1v', 'adv.nonlinear-functions', 'geo.circles'])
  })
})

describe('the missed list', () => {
  it('has wrong and blank ones, newest first, each question once', () => {
    const a = row('geo.circles', false)
    const b = row('geo.circles', false, { a: null })
    const right = row('geo.circles', true)
    const gone = row('geo.circles', false, { void: true })
    expect(missedList([result(2, [b]), result(1, [a, right, gone])]).map((m) => m.ref)).toEqual([b.r, a.r])
    const bank1 = row('rw.wic', false, { r: 'b/w.1/1' })
    const bank2 = row('rw.wic', false, { r: 'b/w.1/9' })
    expect(missedList([result(1, [bank1]), result(2, [bank2])]).map((m) => m.ref)).toEqual(['b/w.1/1'])
  })
  it('keeps a question until a second go at it is right', () => {
    const miss = row('geo.circles', false)
    const wrong = row('geo.circles', false, { redo: miss.r })
    const right = row('geo.circles', true, { redo: miss.r })
    expect(missedList([result(1, [miss]), result(2, [wrong])]).map((m) => m.ref)).toEqual([miss.r])
    expect(missedList([result(1, [miss]), result(2, [wrong]), result(3, [right])])).toEqual([])
  })
})

it('knows when she met a bank question last', () => {
  const seen = seenBankItems([result(5, [row('rw.wic', true, { r: 'b/w.1/1' })]), result(3, [row('rw.wic', true, { r: 'b/w.1/7' }), row('geo.circles', true)])])
  expect([...seen]).toEqual([['w', 5]])
})
