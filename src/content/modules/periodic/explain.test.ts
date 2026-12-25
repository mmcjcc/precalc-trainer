/**
 * The worked lines about the periodic table, read back against the element and trend tables: places, counts, protons and
 * the way a ranking is read. No line may say what a later part of "Find the element" or of a configuration asks.
 */
import { describe, expect, it, vi } from 'vitest'
import { generateProblem } from '@/content'
import { FLAT_CHEMISTRY, lineFaults, shownAnswer, typed } from '@/content/explain.testkit'
import type { PeriodicAnswer, PtCheck } from '@/content/types'
import { elementBySymbol, elementByZ, type ElementInfo } from '@/engine/chem/elements'
import { trendByZ } from '@/engine/chem/trends'
import { formulasShown } from '@/problem/workedExample'
import { explainPt } from './explain'
import { classOf, familyOf, locatePool, valencePool } from './facts'

// Some hundred problems of every type: more than the usual 20 seconds on a busy machine.
vi.setConfig({ testTimeout: 90_000 })
const SEEDS = 400
const TYPES = ['pt.locate', 'pt.valence', 'pt.trends', 'pt.ions', 'pt.why'] as const

const problems = (id: string) =>
  Array.from({ length: SEEDS }, (_, i) => ({ where: `${id}/${i + 1}`, answer: generateProblem('periodic', id, i + 1).answer as PeriodicAnswer }))
const el = (symbol: string): ElementInfo => elementBySymbol(symbol)!
const numbers = (text: string) => (text.match(/\d+/g) ?? []).map(Number)
/** "4d10" of a prompt as the lines show it: "4d¹⁰". */
const raised = (bit: string) => bit.slice(0, 2) + [...bit.slice(2)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')

describe.each(TYPES)('%s', (id) => {
  it('the question shows ions and configurations as printed, not as typed', () => {
    for (const { where, answer } of problems(id)) {
      expect(answer.prompt, where).not.toMatch(FLAT_CHEMISTRY)
      for (const stage of answer.stages) for (const choice of stage.choices ?? []) expect(choice.text, where).not.toMatch(FLAT_CHEMISTRY)
    }
  })

  it('one to four plain lines a part, the last one with the answer', () => {
    for (const { where, answer } of problems(id)) {
      expect(lineFaults(answer), where).toEqual([])
      for (const stage of answer.stages) expect(stage.reveal.at(-1)!.toLowerCase(), where).toContain(formulasShown(shownAnswer(stage)).toLowerCase())
    }
  })
})

describe('find the element, every element the type can ask', () => {
  const FAMILY = /alkali|alkaline|halogen|noble|transition/
  it.each(locatePool().map((e) => [e.symbol, e] as const))('%s', (_, e) => {
    const lines = (kind: 'period' | 'group' | 'block' | 'class' | 'family') => explainPt({ kind, z: e.z } as PtCheck).join(' ')
    const period = lines('period')
    // "past 18 and not past 36": the ends of the row before and of this row.
    const past = Number(/ past (\d+)(?: and|,)/.exec(period.replace('not past', 'upto'))?.[1] ?? 0)
    const upTo = Number(/not past (\d+)/.exec(period)?.[1] ?? 999)
    expect(e.z > past && e.z <= upTo, period).toBe(true)
    if (past) expect(elementByZ(past)!.period, period).toBe(e.period - 1)
    if (upTo < 999) expect([elementByZ(upTo)!.period, elementByZ(upTo + 1)!.period], period).toEqual([e.period, e.period + 1])
    expect(period).not.toMatch(/column|group|block|metal|below the table/)

    const group = lines('group')
    const count = /(\d+) − (\d+) = (\d+)/.exec(group)
    if (count) expect(Number(count[1]) - Number(count[2]), group).toBe(e.group)
    if (e.group === null) expect(group).toMatch(/its group is none\.$/)
    else expect(numbers(group).at(-1), group).toBe(e.group)
    for (const m of group.matchAll(/([a-z]+) \(number (\d+)\)/g)) expect(elementByZ(Number(m[2]))!.name, group).toBe(m[1])
    expect(group).not.toMatch(/block|metal/)
    expect(group).not.toMatch(FAMILY)

    const block = lines('block')
    if (e.group !== null) expect(block).toContain(`in column ${e.group}`)
    expect(block).not.toMatch(/metal/)

    const what = lines('class')
    expect(what).toMatch(new RegExp(`so it is a ${classOf(e)}\\.$`))
    expect(what).not.toMatch(FAMILY)
    // The metalloids named in a column are its metalloids, and the element is on the side the line says.
    const near = /In column (\d+) the staircase passes the metalloids? (.+?)\. .+ stands (above|below)/.exec(what)
    if (near) {
      const there = near[2]!.split(' and ').map(el)
      expect(there.every((m) => m.group === e.group && classOf(m) === 'metalloid'), what).toBe(true)
      expect(there.every((m) => (near[3] === 'below' ? m.period < e.period : m.period > e.period)), what).toBe(true)
    }
    if (familyOf(e)) expect(lines('family')).toMatch(new RegExp(`in column ${e.group}, so its family is the ${familyOf(e)}\\.$`))
  })
})

it('valence electrons: the subshells of the highest shell, added up', () => {
  for (const e of valencePool()) {
    const text = explainPt({ kind: 'valence', z: e.z }).join(' ')
    expect(numbers(text).at(-1), text).toBe(e.symbol === 'He' ? 18 : e.group! > 2 ? e.group! - 10 : e.group)
  }
  for (const { where, answer } of problems('pt.valence')) {
    if (answer.stages.length === 1) continue
    const [valence, block, period] = answer.stages.map((s) => s.reveal.join(' ')) as [string, string, string]
    const bits = typed(answer.prompt).match(/\d[spdf]\d+/g)!
    const highest = Math.max(...bits.map((b) => Number(b[0])))
    const outer = bits.filter((b) => Number(b[0]) === highest)
    expect(/here (.+?)\./.exec(valence)![1], where).toBe(outer.map(raised).join(' and '))
    expect(valence, where).toContain(outer.map((b) => b.slice(2)).join(' + '))
    expect(period, where).toContain(`shell ${highest}, with ${outer.map(raised).join(' and ')}`)
    expect(block, where).toContain(`written last, ${raised(bits.at(-1)!)}.`)
    expect(valence, where).not.toMatch(/block|period|row/)
    expect(block, where).not.toMatch(/period|row|highest/)
  }
})

it('a ranking is read the way its lines say, and the tables agree', () => {
  const seen = { column: 0, row: 0, both: 0 }
  for (const { where, answer } of problems('pt.trends')) {
    const [stage] = answer.stages
    const check = stage!.check
    if (check.kind !== 'rank') throw new Error(where)
    const text = `${where}\n${stage!.reveal.join('\n')}`
    const order = stage!.answerText.split(', ').map(el)
    const steps = order.slice(1).map((e, i) => ({ down: e.period - order[i]!.period, right: e.group! - order[i]!.group! }))
    const way = /read the (column|row) from the (top|bottom|left|right)/.exec(text)
    const listed = /are all in (column|row) (\d+), in (?:rows|columns) (.+?)\./.exec(text)
    if (way && listed) {
      const column = way[1] === 'column'
      seen[column ? 'column' : 'row']++
      expect(order.every((e) => (column ? e.group : e.period) === Number(listed[2])), text).toBe(true)
      const byZ = [...order].sort((a, b) => a.z - b.z)
      expect(numbers(listed[3]!), text).toEqual(byZ.map((e) => (column ? e.period : e.group)))
      expect(steps.every((s) => (column ? (way[2] === 'top' ? s.down > 0 : s.down < 0) : way[2] === 'left' ? s.right > 0 : s.right < 0)), text).toBe(true)
    } else {
      seen.both++
      const places = [...text.matchAll(/([A-Z][a-z]?) row (\d+), column (\d+)/g)]
      expect(places.length, text).toBe(order.length)
      for (const m of places) expect([el(m[1]!).period, el(m[1]!).group], text).toEqual([Number(m[2]), Number(m[3])])
      const down = text.includes('goes down, to the left, or both')
      expect(down || text.includes('goes up, to the right, or both'), text).toBe(true)
      expect(steps.every((s) => (down ? s.down >= 0 && s.right <= 0 : s.down <= 0 && s.right >= 0)), text).toBe(true)
    }
    if (check.property === 'metallic') continue
    const value = (e: ElementInfo) => trendByZ(e.z)![({ radius: 'radiusPm', ionization: 'ionizationKjMol', electronegativity: 'electronegativity' } as const)[check.property as 'radius']]
    const up = check.direction === 'increasing'
    expect(order.slice(1).every((e, i) => (up ? value(e) > value(order[i]!) : value(e) < value(order[i]!))), text).toBe(true)
    expect(text).toMatch(up ? /Increasing means (?:smallest|lowest) first/ : /Decreasing means (?:largest|highest) first/)
  }
  expect(Math.min(...Object.values(seen))).toBeGreaterThan(40)
})

it('ions: protons and electrons are the ones of the ion', () => {
  const seen = { cation: 0, anion: 0, series: 0 }
  for (const { where, answer } of problems('pt.ions')) {
    const [stage] = answer.stages
    const { check, reveal } = stage!
    const text = reveal.join(' ')
    if (check.kind === 'iso') {
      seen.series++
      const electrons = numbers(text)[0]
      for (const m of text.matchAll(/([A-Z][a-z]?) has (\d+)/g)) expect(el(m[1]!).z, where).toBe(Number(m[2]))
      expect(check.ions.every((ion) => ion.z - ion.charge === electrons), `${where}\n${text}`).toBe(true)
      expect([...text.matchAll(/([A-Z][a-z]?) has \d+/g)].length, where).toBe(check.ions.length)
    } else if (check.kind === 'larger') {
      seen[check.charge > 0 ? 'cation' : 'anion']++
      const left = check.z - check.charge
      expect(numbers(text)[0], `${where}\n${text}`).toBe(check.z)
      expect(text, where).toContain(left === 0 ? 'has lost it' : `${check.charge > 0 ? 'lost' : 'gained'} ${Math.abs(check.charge)}, so it has ${left}.`)
      expect(text, where).toMatch(check.charge > 0 ? /draws the cloud in|only the tiny nucleus/ : /push each other apart/)
    }
  }
  expect(Math.min(...Object.values(seen))).toBeGreaterThan(20)
})

it('why: the rows, the columns, the protons and the inner electrons are the ones of the two elements', () => {
  let below = 0
  for (const { where, answer } of problems('pt.why')) {
    const [, focus, other] = /^Why does (\w+) have .+ than (\w+)\?$/.exec(answer.prompt)!.map((s) => elementBySymbol(s)) as [undefined, ElementInfo, ElementInfo]
    const text = `${where}\n${answer.stages[0]!.reveal.join('\n')}`
    if (focus.period === other.period) {
      expect(text).toContain(`both in row ${focus.period}`)
      expect(text).toContain(`${focus.symbol} has ${focus.z} protons and ${other.symbol} has ${other.z}.`)
      expect(focus.z, text).toBeGreaterThan(other.z)
      continue
    }
    below++
    expect(text).toContain(`${focus.symbol} is below ${other.symbol} in column ${focus.group}: row ${focus.period} instead of row ${other.period}.`)
    const inner = /has (\d+) electrons in its inner shells and \w+ has (\d+|none)/.exec(text)
    // The inner electrons are those of the noble gas before the row, and the filled d subshell under a p block atom.
    const count = (e: ElementInfo) => e.z - (e.group! > 2 ? e.group! - 10 : e.group!)
    if (inner) expect([Number(inner[1]), Number(inner[2]!.replace('none', '0'))], text).toEqual([count(focus), count(other)])
  }
  expect(below).toBeGreaterThan(80)
})
