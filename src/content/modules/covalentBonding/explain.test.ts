/**
 * The worked lines about one molecule, read back against its formula and the element table: electrons brought, pairs shared
 * and kept, groups, differences. The numbers of a line belong to the problem, and no line says what a later part asks.
 */
import { describe, expect, it, vi } from 'vitest'
import { generateProblem } from '@/content'
import { earlyAnswers, lineFaults, shownAnswer } from '@/content/explain.testkit'
import type { CovalentBondingAnswer } from '@/content/types'
import { elementBySymbol } from '@/engine/chem/elements'
import { trendByZ } from '@/engine/chem/trends'
import { DRAW_POOL } from './facts'
import { angleLines, explainCb, shapeLines } from './explain'

// Some hundred problems of every type: more than the usual 20 seconds on a busy machine.
vi.setConfig({ testTimeout: 90_000 })
const SEEDS = 400
const TYPES = ['cb.electrons', 'cb.dots', 'cb.shape', 'cb.polarity'] as const

const problems = (id: string) =>
  Array.from({ length: SEEDS }, (_, i) => {
    const answer = generateProblem('covalentBonding', id, i + 1).answer as CovalentBondingAnswer
    return { where: `${id}/${i + 1}`, answer, parts: answer.stages.map((stage) => ({ stage, check: stage.check, text: `${id}/${i + 1}: ${stage.reveal.join(' ')}` })) }
  })
const el = (symbol: string) => elementBySymbol(symbol)!
const outer = (symbol: string) => (el(symbol).group! > 2 ? el(symbol).group! - 10 : el(symbol).group!)
/** 'PCl3' → [['P', 1], ['Cl', 3]]. */
const atoms = (formula: string) => [...formula.matchAll(/([A-Z][a-z]?)(\d*)/g)].map((m) => [m[1]!, Number(m[2] || 1)] as const)
/** Pairs in the whole molecule from the electrons alone: every atom full, a shared pair counted for both of its atoms. */
function pairs(formula: string) {
  const list = atoms(formula)
  const electrons = list.reduce((sum, [s, n]) => sum + n * outer(s), 0)
  const full = list.reduce((sum, [s, n]) => sum + n * (s === 'H' ? 2 : 8), 0)
  const shared = (full - electrons) / 2
  return { electrons, shared, kept: electrons / 2 - shared }
}

describe.each(TYPES)('%s', (id) => {
  it('one to four plain lines a part, the last one with the answer, and no later answer', () => {
    for (const { where, answer } of problems(id)) {
      expect(lineFaults(answer), where).toEqual([])
      // "Polar covalent" is said of the pair in the question; the molecule after it is another one.
      expect(earlyAnswers(answer).filter((note) => !/already shows (?:non)?polar \(/.test(note)), where).toEqual([])
      for (const stage of answer.stages) expect(stage.reveal.at(-1)!.toLowerCase(), where).toContain(shownAnswer(stage).toLowerCase())
    }
  })
})

describe('the counting, for every molecule the types can ask', () => {
  it.each(DRAW_POOL.map((m) => [m.formula] as const))('%s', (formula) => {
    const { electrons, shared, kept } = pairs(formula)
    const list = atoms(formula)
    const line = (kind: 'total-valence' | 'bonding-pairs' | 'lone-pairs' | 'bond-order' | 'bond-electrons' | 'shared-pairs' | 'unshared-pairs') => explainCb({ kind, formula }).join(' ')

    const total = line('total-valence')
    for (const [symbol, n] of list) {
      expect(total).toContain(`${symbol} is in column ${el(symbol).group} and brings ${el(symbol).group! > 2 ? `${el(symbol).group} − 10 = ` : ''}${outer(symbol)} electron`)
      if (n > 1) expect(total).toContain(`There are ${n} ${symbol}: ${n} × ${outer(symbol)} = ${n * outer(symbol)}.`)
    }
    expect(total).toMatch(new RegExp(`has ${electrons} valence electrons\\.$`))

    expect(line('shared-pairs')).toMatch(new RegExp(`has ${shared} shared pairs?\\.$`))
    expect(line('unshared-pairs')).toMatch(new RegExp(`has ${kept} unshared pairs?\\.$`))
    // "The P keeps 1 pair. Each Cl keeps 3 pairs, and there are 3 Cl": nothing left out and nothing counted twice.
    let sum = 0
    for (const m of line('unshared-pairs').matchAll(/(The|Each) ([A-Z][a-z]?) keeps (no|\d) pairs?(?:, and there are (\d))?/g)) sum += (m[3] === 'no' ? 0 : Number(m[3])) * Number(m[4] ?? 1)
    expect(sum).toBe(kept)

    const center = list.length === 2 && list.some(([, n]) => n > 1) ? list.find(([, n]) => n === 1)![0] : null
    for (const [symbol] of list) {
      const own = symbol === center ? shared : shared / (center ? list.find(([s]) => s !== center)![1] : 1)
      const around = explainCb({ kind: 'atom-dots', formula, atom: symbol }).join(' ')
      expect(around).toMatch(own === 1 ? /there is 1 shared pair and/ : new RegExp(`there are ${own} shared pairs and`))
      expect(around).toMatch(symbol === 'H' ? /1 × 2 = 2 electrons\.$/ : /4 × 2 = 8 electrons\.$/)
      expect(around.includes('Around one '), around).toBe(list.find(([s]) => s === symbol)![1] > 1)
    }
    if (center) {
      const [ligand, n] = list.find(([s]) => s !== center)!
      expect(line('bonding-pairs')).toContain(`${center} has ${outer(center)} outer electrons and needs 8 around it, so ${8 - outer(center)} are missing.`)
      expect(line('bonding-pairs')).toContain(`${shared} bonding pairs: ${shared / n} to each ${ligand}.`)
      const lone = (outer(center) - shared) / 2
      expect(line('lone-pairs')).toMatch(new RegExp(lone === 0 ? `All ${shared} of them are bonding pairs, so 0 lone pairs` : `${shared} of them are bonding pairs, and 4 − ${shared} = ${lone}: ${lone} lone pairs?\\.$`))
    } else {
      const order = line('bond-order')
      const word = { 1: 'single', 2: 'double', 3: 'triple' }[shared]!
      expect(order).toContain(`${shared} pair${shared === 1 ? ' is' : 's are'} shared: a ${word} bond.`)
      // How many electrons that makes is the next part's question.
      if (shared > 1) expect(order).not.toContain(`${2 * shared} electrons`)
      for (const m of order.matchAll(/([A-Z][a-z]?) (?:has|brings) (\d+)/g)) expect(outer(m[1]!), order).toBe(Number(m[2]))
      expect(line('bond-electrons')).toContain(`${shared} × 2 = ${2 * shared}, so the bond holds ${2 * shared} electrons.`)
    }
  })
})

it('shapes: atoms and lone pairs are the ones of the problem, and the reason waits for its own part', () => {
  const seen = { molecule: 0, stated: 0 }
  const far = new Set<string>()
  const words = ['no', 'one', 'two', 'three', 'four']
  for (const { where, answer, parts } of problems('cb.shape')) {
    const { bonded, lone } = parts[0]!.check as { bonded: number; lone: number }
    const [shape, angle, why] = parts.map((p) => p.text) as [string, string, string | undefined]
    const formula = /\b((?:[A-Z][a-z]?[₂₃₄]?){2,3})(?=[),\s])/.exec(answer.prompt.replace(/^[A-Z][a-z]+ /, ''))?.[1]?.replace(/[₂₃₄]/g, (d) => String('₀₁₂₃₄'.indexOf(d)))
    if (/ bonded to \d/.test(shape)) {
      seen.molecule++
      const [, center, n, ligand] = /([A-Z][a-z]?) is bonded to (\d) ([A-Z][a-z]?) atoms/.exec(shape)!
      expect(Object.fromEntries(atoms(formula!)), where).toEqual({ [center!]: 1, [ligand!]: Number(n) })
      expect(Number(n), where).toBe(bonded)
      if (lone > 0) expect(shape).toContain(`Of its ${outer(center!)} outer electrons ${outer(center!) - 2 * lone} are in the bonds, and the other ${2 * lone} are ${lone} lone pair`)
      else expect(shape).toContain(`All ${outer(center!)} of its outer electrons are in the bonds`)
      if (/^(?:CO2|CS2)$/.test(formula!)) expect(shape).toContain('A double bond is one group')
    } else {
      seen.stated++
      expect(answer.prompt, where).toContain(`${words[bonded]} bonding pair`)
      expect(answer.prompt, where).toContain(`${words[lone]} lone pair`)
      expect(shape).toContain(`has ${bonded} bonding pairs and ${lone === 0 ? 'no' : lone} lone pair`)
    }
    expect(shape).toContain(`${lone === 0 ? '' : `${bonded} + ${lone} = `}${bonded + lone} electron groups`)
    expect(`${shape} ${angle}`).not.toMatch(/push|room|drag|vanish|named/)
    if (why) expect(why).toContain(`${bonded} bonds and ${lone} lone pair`)
    // Real H2S has 92 degrees, not 104.5: where the model is far off, the lines say what is measured.
    const measured = / real (\S+), the angle is about (\d+) degrees\.$/.exec(angle)
    expect(measured?.[2], where).toBe({ H2S: '92', PCl3: '100', Cl2O: '111' }[formula && /bonded to/.test(shape) ? formula : ''])
    if (measured) far.add(formula!)
  }
  expect(Math.min(...Object.values(seen))).toBeGreaterThan(80)
  expect(far.size).toBe(3)
  // The five shapes and their angles, by hand.
  const hand = [[2, 0, 'linear', '180'], [3, 0, 'trigonal planar', '120'], [4, 0, 'tetrahedral', '109.5'], [3, 1, 'trigonal pyramidal', '107'], [2, 2, 'bent', '104.5']] as const
  for (const [bonded, lone, name, degrees] of hand) {
    expect(shapeLines(null, bonded, lone).at(-1)).toMatch(new RegExp(`: ${name}\\.$`))
    expect(angleLines(null, bonded, lone).at(-1)).toMatch(new RegExp(` ${degrees} degrees(?: apart)?\\.$`))
  }
})

it('polarity: every difference is the larger value minus the smaller one, and the cutoffs decide', () => {
  const en = (symbol: string) => trendByZ(el(symbol).z)!.electronegativity
  const kinds = new Set<string>()
  for (const { where, answer, parts } of problems('cb.polarity')) {
    const [diff, band, whole] = parts.map((p) => p.text) as [string, string, string]
    const given = (answer.prompt.match(/\d\.\d\d/g) ?? []).map(Number)
    const [big, small] = [Math.max(...given), Math.min(...given)]
    expect(diff).toContain(`${big.toFixed(2)} − ${small.toFixed(2)} = ${(big - small).toFixed(2)}.`)
    // The larger value stands beside the element that has it.
    const [, name, first] = /: .*\. ([A-Z][a-z]+) has the larger one, (\d\.\d\d)/.exec(diff)!
    expect(answer.prompt.toLowerCase(), where).toMatch(new RegExp(`${name!.toLowerCase()}\\b[^.;]*${first}`))
    const gap = big - small
    expect(band).toContain(`${gap.toFixed(2)} is ${gap < 0.4 ? 'below 0.4' : gap > 1.7 ? 'above 1.7' : 'above 0.4 and below 1.7'}`)

    const bond = /for ([A-Z][a-z]?)–([A-Z][a-z]?) the difference is (\d\.\d\d) − (\d\.\d\d) = (\d\.\d\d)\. That is (far above|above|below) 0\.4/.exec(whole)
    if (!bond) {
      expect(whole).toMatch(/Both atoms are ([A-Z][a-z]?) and pull equally hard/)
      kinds.add('one element')
      continue
    }
    const values = [en(bond[1]!), en(bond[2]!)]
    expect([Number(bond[3]), Number(bond[4])], whole).toEqual([Math.max(...values), Math.min(...values)])
    expect(Number(bond[5]) >= 0.4, whole).toBe(bond[6] !== 'below')
    expect(whole.includes('both nonmetals, so they still share'), whole).toBe(Number(bond[5]) > 1.7)
    kinds.add(`${bond[6]} ${/Then the shape: ([a-z ]+)\./.exec(whole)?.[1] ?? 'no shape'}`)
  }
  expect([...kinds].sort()).toEqual(['above bent', 'above linear', 'above no shape', 'above tetrahedral', 'above trigonal pyramidal', 'below no shape', 'far above no shape', 'one element'])
})
