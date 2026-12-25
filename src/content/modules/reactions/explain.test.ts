/**
 * The worked lines about equations, read back against the reaction table: the counts of atoms, the coefficients after every
 * step, the charges behind a formula. No line says what a later part asks.
 */
import { describe, expect, it, vi } from 'vitest'
import { generateProblem } from '@/content'
import { earlyAnswers, lineFaults, shownAnswer } from '@/content/explain.testkit'
import type { ReactionsAnswer } from '@/content/types'
import { compoundOfName, formulaDisplay, ionDisplay } from '@/engine'
import { coefficientsOf } from './balance'
import { balanceWay, explainRx } from './explain'
import { atomCounts, countPool, elementName, elementOfFormula, elementsOf, equationDisplay, isDiatomic, REACTIONS, reactionOf, sideCounts, speciesName, speciesOf, wordPool, type RxReaction } from './facts'
import { canonicalRxAnswer } from './grade'
import { TYPE_TEXT } from './rules'

// Some hundred problems of every type: more than the usual 20 seconds on a busy machine.
vi.setConfig({ testTimeout: 90_000 })
const SEEDS = 400
const TYPES = ['rx.count', 'rx.balance', 'rx.types', 'rx.word'] as const

type Stage = ReactionsAnswer['stages'][number]

const problems = (id: string) =>
  Array.from({ length: SEEDS }, (_, i) => {
    const answer = generateProblem('reactions', id, i + 1).answer as ReactionsAnswer
    return { where: `${id}/${i + 1}`, answer }
  })
const answerOf = (stage: Stage) => (stage.check.kind === 'balance' ? equationDisplay(reactionOf(stage.check.reaction), stage.answerText.split(' ').map(Number)) : formulaDisplay(shownAnswer(stage)))
/** "Mg 3 and 2, O 2 and 2" as pairs. */
const pairs = (line: string) => [...line.matchAll(/\b([A-Z][a-z]?) (\d+) and (\d+)/g)].map((m) => [m[1]!, Number(m[2]), Number(m[3])])
/** "Al 2 × 2 = 4, O 3" as totals. */
const totals = (line: string) => [...line.matchAll(/\b([A-Z][a-z]?) (?:\d[\d ×+]* = )?(\d+)(?=[,.])/g)].map((m) => [m[1]!, Number(m[2])])
const counts = (r: RxReaction, coefficients: readonly number[]) => elementsOf(r).map((el) => ({ el, ...sideCounts(r, coefficients, el) }))

describe.each(TYPES)('%s', (id) => {
  it('one to four plain lines a part, the last one with the answer, and no later answer', () => {
    for (const { where, answer } of problems(id)) {
      expect(lineFaults(answer), where).toEqual([])
      expect(earlyAnswers(answer, formulaDisplay), where).toEqual([])
      for (const stage of answer.stages) expect(stage.reveal.at(-1)!.toLowerCase(), where).toContain(answerOf(stage).toLowerCase())
    }
  })
})

it('counting: one unit first, then the coefficient, for every formula that can be asked', () => {
  for (const formula of countPool()) {
    for (const [element, n] of atomCounts(formula)) {
      const [unit, all] = explainRx({ kind: 'atom-count', formula, coefficient: 7, element }, '') as [string, string]
      expect(unit).toContain(`${n} ${element} atom${n === 1 ? '' : 's'}`)
      expect(unit, 'where the number stands').toContain(formula.includes('(') && n > 1 && !formula.includes(`${element}${n}`) ? 'after the parentheses' : `small number ${n > 1 ? 'after' : 'follows'} ${element}`)
      expect(all).toContain(`7 × ${n} = ${7 * n} ${element} atoms.`)
    }
  }
})

it('checking an equation: both sides are counted, and the element that is off waits for its own part', () => {
  const seen = { balanced: 0, off: 0 }
  for (const { where, answer } of problems('rx.count')) {
    const [, second, third] = answer.stages as [Stage, Stage, Stage]
    const check = second.check as { reaction: string; coefficients: number[] }
    const all = counts(reactionOf(check.reaction), check.coefficients)
    const off = all.filter((c) => c.left !== c.right)
    expect(totals(second.reveal[0]!), where).toEqual(all.map((c) => [c.el, c.left]))
    if (off.length === 0) {
      seen.balanced++
      expect(totals(second.reveal[1]!), where).toEqual(all.map((c) => [c.el, c.right]))
      continue
    }
    seen.off++
    expect(second.reveal[1]!, where).not.toMatch(/\d/)
    expect(second.reveal.join(' ').toLowerCase(), where).not.toContain(elementName(off[0]!.el).toLowerCase())
    expect(totals(third.reveal[0]!), where).toEqual(all.map((c) => [c.el, c.right]))
    expect(pairs(third.reveal[1]!), where).toEqual(all.map((c) => [c.el, c.left, c.right]))
    expect(third.reveal[2]!, where).toContain(`Only ${off[0]!.el} `)
  }
  expect(Math.min(...Object.values(seen))).toBeGreaterThan(100)
})

it('balancing: the steps end at the coefficients, for every reaction of the table', () => {
  let stepped = 0
  for (const r of REACTIONS) {
    const lines = explainRx({ kind: 'balance', reaction: r.id }, '')
    const wanted = coefficientsOf(r)
    const species = speciesOf(r)
    const ones = species.map(() => 1)
    expect(pairs(lines[0]!), r.id).toEqual(counts(r, ones).map((c) => [c.el, c.left, c.right]))
    if (wanted.every((n) => n === 1)) {
      expect(lines, r.id).toHaveLength(2)
      continue
    }
    stepped++
    expect(balanceWay(r).coefficients, r.id).toEqual(wanted)
    // The last amount named for a formula is its coefficient.
    const amounts = species.map((s) => [...lines.slice(1, 3).join(' ').matchAll(new RegExp(`(\\d+) ${formulaDisplay(s.formula).replace(/[()]/g, '\\$&')}(?![\\p{L}\\p{N}(])`, 'gu'))].map((m) => Number(m[1])))
    expect(amounts.map((list) => list.at(-1)), `${r.id}: ${lines.join(' ')}`).toEqual(wanted)
    const check = pairs(lines[3]!)
    expect(check, r.id).toEqual(counts(r, wanted).map((c) => [c.el, c.left, c.right]))
    expect(check.every(([, left, right]) => left === right), r.id).toBe(true)
  }
  expect(stepped).toBeGreaterThan(40)
})

it('kinds of reaction: the substances of the equation, and no other kind named', () => {
  for (const r of REACTIONS) {
    const text = explainRx({ kind: 'type', reaction: r.id }, '').join(' ')
    for (const [type, name] of Object.entries(TYPE_TEXT)) expect(text.toLowerCase().includes(name.toLowerCase()), `${r.id}: ${text}`).toBe(type === r.type)
    for (const s of speciesOf(r)) expect(text, r.id).toContain(formulaDisplay(s.formula))
  }
})

it('formulas from names: the ions, how many of each, and charges that cancel', () => {
  const kinds = new Set<string>()
  for (const s of new Set(wordPool().flatMap((id) => speciesOf(reactionOf(id))))) {
    const name = speciesName(s)
    const element = elementOfFormula(s.formula)
    const check = element ? ({ kind: 'element', symbol: element } as const) : ({ kind: 'named-formula', name } as const)
    const answer = canonicalRxAnswer(check)
    const text = explainRx(check, answer).join(' ')
    expect(text, name).toContain(`${formulaDisplay(answer)}.`)
    if (element) {
      expect(text.includes('come in pairs when'), name).toBe(isDiatomic(element))
      if (!isDiatomic(element)) expect(answer, name).toBe(element)
      continue
    }
    const c = compoundOfName(name)!
    kinds.add(c.kind)
    if (c.kind === 'ionic') {
      const [x, y] = [c.cationCount, c.anionCount]
      expect(x * c.cation.charge + y * c.anion.charge, name).toBe(0)
      expect(text, name).toContain(ionDisplay(c.cation))
      expect(text, name).toContain(ionDisplay(c.anion))
      if (x === 1 && y === 1) expect(text, name).toContain(`${c.cation.charge} plus and ${-c.anion.charge} minus cancel`)
      else if (x > 1) expect(text, name).toContain(`${x} ${ionDisplay(c.cation)} `)
      if (y > 1) expect(text, name).toContain(`${y} ${ionDisplay(c.anion)} `)
      expect(text.includes('Parentheses'), name).toBe(s.formula.includes('('))
    }
    if (c.kind === 'acid') expect(text, name).toContain(`${c.hydrogenCount} H⁺ `)
    if (c.kind === 'molecular' && text.includes('bonds')) expect(text, name).toMatch(new RegExp(`= ${Math.max(c.firstCount, c.secondCount)} bonds`))
  }
  expect([...kinds].sort()).toEqual(['acid', 'ionic', 'molecular'])
})
