/**
 * The worked lines about ions and compounds, read back against the element table: columns, protons, electrons and charges.
 * The numbers of a line belong to the problem, and no line says what a later part asks.
 */
import { describe, expect, it, vi } from 'vitest'
import { generateProblem } from '@/content'
import { earlyAnswers, FLAT_CHEMISTRY, lineFaults, shownAnswer, typed } from '@/content/explain.testkit'
import type { IonicBondingAnswer } from '@/content/types'
import { formulaDisplay } from '@/engine'
import { elementByZ, type ElementInfo } from '@/engine/chem/elements'

// Some hundred problems of every type: more than the usual 20 seconds on a busy machine.
vi.setConfig({ testTimeout: 90_000 })
const SEEDS = 400
const TYPES = ['ib.valence', 'ib.dots', 'ib.transfer'] as const

type Stage = IonicBondingAnswer['stages'][number]

const problems = (id: string) =>
  Array.from({ length: SEEDS }, (_, i) => {
    const answer = generateProblem('ionicBonding', id, i + 1).answer as IonicBondingAnswer
    return { where: `${id}/${i + 1}`, answer, parts: answer.stages.map((stage) => ({ stage, text: stage.reveal.join(' ') })) }
  })
const el = (z: number): ElementInfo => elementByZ(z)!
const outer = (e: ElementInfo) => (e.group! > 2 ? e.group! - 10 : e.group!)
const charge = (e: ElementInfo) => e.commonCharges[0]!
const numbers = (text: string) => (text.match(/(?<![⁰¹²³⁴-⁹₀-₉\w])\d+/g) ?? []).map(Number)
/** "3p4" of a prompt as the lines show it: "3p⁴". */
const raised = (bit: string) => bit.slice(0, 2) + [...bit.slice(2)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')
const answerOf = (stage: Stage) => formulaDisplay(shownAnswer(stage))

describe.each(TYPES)('%s', (id) => {
  it('one to four plain lines a part, the last one with the answer, and no later answer', () => {
    for (const { where, answer } of problems(id)) {
      expect(lineFaults(answer), where).toEqual([])
      expect(earlyAnswers(answer, formulaDisplay), where).toEqual([])
      for (const stage of answer.stages) expect(stage.reveal.at(-1)!.toLowerCase(), where).toContain(answerOf(stage).toLowerCase())
    }
  })
})

it('from element to ion: columns, shells, protons and electrons are the ones of the atom', () => {
  const seen = { name: 0, config: 0 }
  for (const { where, answer, parts } of problems('ib.valence')) {
    const e = el((answer.stages[0]!.check as { z: number }).z)
    const [valence, way, move, ion, config] = parts.map((p) => `${where}: ${p.text}`) as [string, string, string, string, string]
    const v = outer(e)
    const n = Math.abs(charge(e))
    expect(answer.prompt, where).not.toMatch(FLAT_CHEMISTRY)
    const shown = typed(answer.prompt).match(/\d[spdf]\d+/g)
    if (shown) {
      seen.config++
      const shell = Math.max(...shown.map((bit) => Number(bit[0])))
      const top = shown.filter((bit) => Number(bit[0]) === shell)
      expect(valence).toContain(`shell ${shell}, with ${top.map(raised).join(' and ')}.`)
      expect(top.reduce((sum, bit) => sum + Number(bit.slice(2)), 0), valence).toBe(v)
      expect(ion).toContain(`has ${shown.map((bit) => bit.slice(2)).join(' + ')} = ${e.z} electrons, so the atom is element ${e.z}: ${e.name} (${e.symbol}).`)
      // The atom is only known by its configuration until the part that asks for the ion.
      expect([valence, way, move].join(' ')).not.toMatch(new RegExp(`\\b${e.name}\\b`, 'i'))
    } else {
      seen.name++
      expect(valence).toContain(`in column ${e.group}`)
      if (e.group! > 2) expect(valence).toContain(`${e.group} − 10 = ${v}`)
    }
    expect(way).toContain(`holds ${charge(e) > 0 ? 'only ' : ''}${v} electron`)
    // How many move is the next part's question.
    if (charge(e) < 0) expect(numbers(way.slice(where.length)), way).toEqual([v, 8, v])
    expect(move).toContain(charge(e) > 0 ? `It holds ${v} electron` : `8 − ${v} = ${n}`)
    expect(charge(e) > 0 ? v : 8 - v, move).toBe(n)
    expect(ion).toContain(`has ${e.z} protons`)
    expect(ion).toContain(`${e.z} ${charge(e) > 0 ? '−' : '+'} ${n} = ${e.z - charge(e)} electrons`)
    const noble = el(e.z - charge(e))
    expect(noble.group, config).toBe(18)
    expect(config).toContain(`has ${noble.z} electrons, as many as ${noble.name} (${noble.symbol})`)
  }
  expect(Math.min(...Object.values(seen))).toBeGreaterThan(100)
})

it('dots: what is drawn and what is left inside make up all the electrons', () => {
  const seen = { atom: 0, cation: 0, anion: 0 }
  for (const { where, answer, parts } of problems('ib.dots')) {
    const { z, charge: q } = answer.stages[0]!.check as { z: number; charge: number }
    const e = el(z)
    const [dots, stand] = parts.map((p) => `${where}: ${p.text}`) as [string, string]
    const drawn = Number(answer.stages[0]!.answerText)
    seen[q === 0 ? 'atom' : q > 0 ? 'cation' : 'anion']++
    expect(dots).toContain(`in column ${e.group}`)
    if (q !== 0) expect(dots).toContain(`${outer(e)} ${q > 0 ? '−' : '+'} ${Math.abs(q)} = ${drawn}`)
    expect(stand).toContain(`has ${z - q} electrons`)
    if (q > 0) expect(stand).toMatch(new RegExp(z - q === 2 ? 'both are in the inner shell' : `all ${z - q} are in inner shells`))
    else expect(stand).toMatch(new RegExp(`shows ${drawn} dots?\\. The other ${z - q - drawn} are in ${e.period === 2 ? 'the inner shell' : 'inner shells'}\\.`))
  }
  expect(Math.min(...Object.values(seen))).toBeGreaterThan(40)
})

it('a compound: the ratio cancels the charges, and the electrons moved are both sides of it', () => {
  const kinds = new Set<string>()
  for (const { where, answer, parts } of problems('ib.transfer')) {
    const { cationZ, anionZ } = answer.stages[2]!.check as { cationZ: number; anionZ: number }
    const [m, x] = [el(cationZ), el(anionZ)]
    const [plus, minus] = [charge(m), -charge(x)]
    kinds.add(`${plus}:${minus}`)
    const [metal, nonmetal, ratio, formula, moved] = parts.map((p) => `${where}: ${p.text}`) as [string, string, string, string, string]
    expect(metal).toContain(`With ${plus} gone the charge is ${plus}+`)
    expect(nonmetal).toContain(`8 − ${outer(x)} = ${minus}.`)
    const [cations, anions] = answer.stages[2]!.answerText.split(':').map(Number) as [number, number]
    expect(cations * plus, ratio).toBe(anions * minus)
    expect(ratio).toContain(`has ${plus} plus and`)
    expect(ratio).toContain(`has ${minus} minus`)
    // "It takes 2 K⁺ to cancel one S²⁻" and "3 Ca²⁺ and 2 N³⁻": the count belongs to the ion after it.
    for (const hit of ratio.matchAll(/(\d) ([A-Z][a-z]?)[⁺⁻²³]+/g)) expect(Number(hit[1]), ratio).toBe(hit[2] === m.symbol ? cations : anions)
    expect(formula).toContain(`${cations} ${m.symbol} and ${anions} ${x.symbol}`)
    expect(formula.includes('A 1 is not written'), formula).toBe(cations === 1 || anions === 1)
    const total = cations * plus
    expect(moved).toContain(`${cations} × ${plus} = ${total}.`)
    expect(moved).toContain(`${anions} × ${minus} = ${total}.`)
    // The total is the last part's question.
    for (const early of [metal, nonmetal, ratio, formula]) expect(early.slice(where.length)).not.toMatch(/×[^.]*=|electrons? moves?/)
  }
  expect(kinds.size).toBe(9)
})
