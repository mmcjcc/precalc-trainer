/** Cells and cell potentials: the kit's standard tests, the cases worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { drawingIssues } from '@/engine/plot'
import { gradeNameFromFormula } from '@/engine/nomenclature/grade'
import { equationText, ownReaction } from '@/content/chemistry/equations'
import { METAL_SERIES } from '@/content/modules/reactions/facts'
import { gradePart } from '@/content/parts/grade'
import { VERY_CLOSE_EXACT } from '@/content/parts/number'
import { expectDraft, lessonContract, readPlain, solveAgain, sweep } from '@/content/parts/testing'
import type { PartsAnswer, PartsDraft } from '@/content/parts/types'
import { ELECTROCHEM } from '.'
import { cellDraft } from './cell'
import { cellDrawing } from './cellFigure'
import { apart, COUPLES, equationOf, halfText, HALOGENS, METALS, pairsOf, type Couple } from './couples'
import { electrolysisDraft, SALTS, SET_UPS } from './electrolysis'
import { potentialDraft } from './potential'
import { reactDraft } from './react'

lessonContract(ELECTROCHEM, {
  cardNumbers: { numbers: [1.18, 0.28], reason: 'the potentials of manganese and cobalt, which no problem uses' },
  repeats: { 'vc.potential/c': { max: 0.55, reason: 'two, three and six are the only answers that the charges of these metals allow' } },
})

const couple = (red: string): Couple => {
  const found = COUPLES.find((c) => c.red === red)
  if (!found) throw new Error(`no row for ${red}`)
  return found
}
/** The slips of a part, so that a case can say that a wrong answer has no name. */
const slipsOf = (draft: PartsDraft, id: string) => draft.parts.find((p) => p.id === id)!.traps.map((t) => `${t.id} ${t.answer}`)

describe('vc.cell, by hand', () => {
  const cell = (l: string, r: string, mass: 'gains' | 'loses' = 'gains', ions: 'negative' | 'positive' = 'negative') => cellDraft(couple(l), couple(r), { mass, ions })
  it.each([
    // the two metals, the anode, the way of the electrons, and the strip that gets heavier
    ['Zn', 'Cu', 'Zn', 'right', 'Cu'],
    ['Ag', 'Ni', 'Ni', 'left', 'Ag'],
    ['Pb', 'Mg', 'Mg', 'left', 'Pb'],
    ['Fe', 'Sn', 'Fe', 'right', 'Sn'],
  ] as const)('%s with %s', (left, right, anode, way, grows) => {
    expectDraft(
      cell(left, right),
      { a: anode, b: way, c: grows, d: 'anode' },
      { a: { vc_anode_cathode_swapped: grows }, b: { vc_electrons_to_anode: way === 'left' ? 'right' : 'left' }, c: { vc_anode_gains: anode }, d: { vc_bridge_backwards: 'cathode' } },
    )
    expectDraft(cell(left, right, 'loses', 'positive'), { a: anode, b: way, c: anode, d: 'cathode' }, { c: { vc_anode_gains: grows }, d: { vc_bridge_backwards: 'anode' } })
  })
  it('names the metals in the order of the picture', () => {
    const b = cell('Ag', 'Ni').parts[1]!
    expect(b.kind === 'choice' && b.choices.find((c) => c.id === b.answer)!.text).toBe('From nickel to silver')
  })
})

describe('vc.potential, by hand', () => {
  const cell = (a: string, b: string) => potentialDraft(couple(a), couple(b))
  it('Zn with Cu', () => {
    const draft = cell('Zn', 'Cu')
    expectDraft(draft, { a: 'Cu', b: '1.10', c: '2' }, { a: { vc_anode_cathode_swapped: 'Zn' }, b: { vc_added: '-0.42', vc_anode_minus_cathode: '-1.10' }, c: { vc_electrons_both_counted: '4' } })
    // The charges match: nothing to multiply, and one half's electrons are the answer.
    expect(slipsOf(draft, 'b')).toHaveLength(2)
    expect(slipsOf(draft, 'c')).toEqual(['vc_electrons_both_counted 4'])
  })
  it('Ag with Al', () =>
    expectDraft(cell('Ag', 'Al'), { a: 'Ag', b: '2.46', c: '3' }, { a: { vc_anode_cathode_swapped: 'Al' }, b: { vc_added: '-0.86', vc_anode_minus_cathode: '-2.46', vc_potential_multiplied: '4.06' }, c: { vc_electrons_one_half: '1', vc_electrons_both_counted: '4' } }))
  it('Mg with Ni', () => expectDraft(cell('Mg', 'Ni'), { a: 'Ni', b: '2.12', c: '2' }, { a: { vc_anode_cathode_swapped: 'Mg' }, b: { vc_added: '-2.62', vc_anode_minus_cathode: '-2.12' } }))
  it('Cu with Al', () => {
    const draft = cell('Cu', 'Al')
    expectDraft(draft, { a: 'Cu', b: '2.00', c: '6' }, { b: { vc_added: '-1.32', vc_anode_minus_cathode: '-2.00', vc_potential_multiplied: '4.34' }, c: { vc_electrons_one_half: '2', vc_electrons_both_counted: '5' } })
    expectDraft(draft, {}, { c: { vc_electrons_one_half: '3', vc_electrons_both_counted: '12' } })
  })
  it('takes the usual ways to write the potential', () => {
    const b = cell('Cu', 'Al').parts[1]!
    for (const typed of ['2.00', '2', '+2.00', '2.00 V']) expect(gradePart(b, { b: typed }).verdict, typed).toBe('correct')
    expect(gradePart(b, { b: '−2.00' })).toMatchObject({ verdict: 'mistake', mistake: 'vc_anode_minus_cathode' })
  })
})

describe('vc.react, by hand', () => {
  const react = (giver: string, taker: string, ...more: [string, string]) => reactDraft(couple(giver), couple(taker), [giver, taker, ...more].map(couple))
  it('Sn metal in Cu²⁺', () =>
    expectDraft(react('Sn', 'Cu', 'Ag', 'Mg'), { a: '0.48', b: 'yes', c: 'Ag^+' }, { a: { vc_anode_minus_cathode: '-0.48', vc_added: '0.20' }, b: { vc_sign_backwards: 'no' }, c: { vc_metal_as_oxidizer: 'Mg' } }))
  it('Ag metal in Pb²⁺', () => {
    const draft = react('Ag', 'Pb', 'Cl^-', 'H2')
    expect(draft.display).toEqual(['2Ag + Pb²⁺ → 2Ag⁺ + Pb'])
    // Multiplied: −0.13 − 2(0.80)
    expectDraft(draft, { a: '-0.93', b: 'no', c: 'Cl2' }, { a: { vc_anode_minus_cathode: '0.93', vc_added: '0.67', vc_potential_multiplied: '-1.73' }, b: { vc_sign_backwards: 'yes' }, c: { vc_metal_as_oxidizer: 'Cl^-' } })
    // The other row that takes electrons well, and the metal of the lowest row.
    expect(slipsOf(draft, 'c').sort()).toEqual(['Ag^+', 'Cl^-', 'Pb'].map((x) => `vc_metal_as_oxidizer ${x}`))
  })
  it('Fe metal in Ag⁺', () => {
    const draft = react('Fe', 'Ag', 'Al', 'Ni')
    expect(draft.display).toEqual(['Fe + 2Ag⁺ → Fe²⁺ + 2Ag'])
    expectDraft(draft, { a: '1.24', b: 'yes', c: 'Ag^+' }, { a: { vc_anode_minus_cathode: '-1.24', vc_added: '0.36', vc_potential_multiplied: '2.04' }, c: { vc_metal_as_oxidizer: 'Ag' } })
  })
  it('Cu metal in Zn²⁺', () => expectDraft(react('Cu', 'Zn', 'Au', 'Br^-'), { a: '-1.10', b: 'no', c: 'Au^3+' }, { a: { vc_anode_minus_cathode: '1.10', vc_added: '-0.42' } }))
  it('bromine in chloride, and chlorine in iodide', () => {
    const no = react('Cl^-', 'Br^-', 'Zn', 'Au')
    expect(no.display).toEqual(['Br₂ + 2Cl⁻ → 2Br⁻ + Cl₂'])
    // 1.07 − 1.36 and 1.36 − 0.54
    expectDraft(no, { a: '-0.29', b: 'no', c: 'Au^3+' }, { a: { vc_anode_minus_cathode: '0.29', vc_added: '2.43' } })
    expectDraft(react('I^-', 'Cl^-', 'Zn', 'Fe'), { a: '0.82', b: 'yes', c: 'Cl2' }, { a: { vc_added: '1.90' } })
  })
})

describe('vc.electrolysis, by hand', () => {
  const make = (words: string, formula: string, ask: 'oxidation' | 'reduction' = 'oxidation') => electrolysisDraft(SET_UPS.find((s) => s.text.includes(words))!, SALTS.find((s) => s.formula === formula)!, ask)
  it.each([
    ['A spoon gets a coat of copper', 'electrolytic', 'NaCl', 'Sodium, Na', 'Chlorine, Cl₂', 'Sodium ions, Na⁺', 'Chloride ions, Cl⁻'],
    ['coin cell', 'voltaic', 'MgCl2', 'Magnesium, Mg', 'Chlorine, Cl₂', 'Magnesium ions, Mg²⁺', 'Chloride ions, Cl⁻'],
    ['phone', 'electrolytic', 'KBr', 'Potassium, K', 'Bromine, Br₂', 'Potassium ions, K⁺', 'Bromide ions, Br⁻'],
    ['runs a small lamp', 'voltaic', 'PbBr2', 'Lead, Pb', 'Bromine, Br₂', 'Lead(II) ions, Pb²⁺', 'Bromide ions, Br⁻'],
  ] as const)('%s: %s; melted %s', (words, kind, formula, ...texts) => {
    const draft = make(words, formula)
    const other = kind === 'voltaic' ? 'electrolytic' : 'voltaic'
    expectDraft(
      draft,
      { a: kind, b: 'metal', c: 'halogen', d: 'anode' },
      { a: { vc_cell_type_swapped: other }, b: { vc_products_swapped: 'halogen', vc_ion_not_element: 'metalIon' }, c: { vc_products_swapped: 'metal', vc_ion_not_element: 'halide' }, d: { vc_anode_cathode_swapped: 'cathode' } },
    )
    const b = draft.parts[1]!
    expect(b.kind === 'choice' && b.choices.map((c) => c.text)).toEqual(texts)
    expectDraft(make(words, formula, 'reduction'), { d: 'cathode' }, { d: { vc_anode_cathode_swapped: 'anode' } })
  })
})

describe('the table and what is built from it', () => {
  it('agrees with the activity series of chapter 11 for every metal in both', () => {
    const series = COUPLES.filter((c) => c.kind !== 'halogen').map((c) => (c.red === 'H2' ? 'H' : c.red))
    expect(series.filter((m) => m !== 'Cr')).toEqual(METAL_SERIES.filter((m) => series.includes(m)))
    expect(COUPLES.map((c) => c.e)).toEqual(COUPLES.map((c) => c.e).sort((a, b) => a - b))
  })
  it('prints rows that balance, with the electrons on the left', () => {
    const rows = COUPLES.map(halfText)
    for (const row of ['Al³⁺ + 3e⁻ → Al', 'Ag⁺ + e⁻ → Ag', '2H⁺ + 2e⁻ → H₂', 'Cl₂ + 2e⁻ → 2Cl⁻']) expect(rows).toContain(row)
  })
  it('leaves out only the pairs that are too close to call', () => {
    const near = METALS.flatMap((a, i) => METALS.slice(i + 1).filter((b) => !apart(a, b)).map((b) => `${a.red} ${b.red}`))
    expect(near).toEqual(['Zn Cr', 'Sn Pb'])
    expect(pairsOf(METALS)).toHaveLength(11 * 10 - 4)
    expect(pairsOf(HALOGENS)).toHaveLength(6)
  })
  it('writes every equation as the balancer does', () => {
    for (const [giver, taker] of [...pairsOf(METALS), ...pairsOf(HALOGENS)]) {
      const [left, right] = [[giver.red, taker.ox], [giver.ox, taker.red]].map((s) => (giver.kind === 'halogen' ? s.reverse() : s).join(' + '))
      expect(equationOf(giver, taker)).toBe(equationText(ownReaction(`vc.${giver.red}.${taker.red}`, left!, right!)))
    }
  })
})

describe('the picture of the cell', () => {
  it('has no label on a line or on another label, for any two metals', () => {
    for (const [l, r] of pairsOf(METALS)) {
      const d = cellDrawing(l, r)
      expect(drawingIssues(d), `${l.red} ${r.red}`).toEqual([])
      expect(Math.min(...d.labels.map((x) => x.size))).toBeGreaterThanOrEqual(12)
    }
  })
  it('says nothing about which side is which', () => {
    const d = cellDrawing(couple('Zn'), couple('Cu'))
    expect(d.labels.map((l) => l.text)).toEqual(['Zn', 'Cu', 'Zn²⁺', 'Cu²⁺', 'V', 'salt', 'bridge'])
    expect(cellDrawing(couple('Cu'), couple('Zn')).shapes).toEqual(d.shapes)
  })
})

// --- solved again from the printed words, with plain Math and none of the lesson's code ------------------------------

interface Row {
  left: string
  right: string
  electrons: number
  volts: number
}
/** The printed table, read back. */
function rowsOf(p: PartsAnswer): Row[] {
  const table = p.figures!.find((f) => f.kind === 'table')!
  if (table.kind !== 'table') throw new Error('no table')
  return table.spec.rows.map(([half, e]) => {
    const m = /^\d?(\S+) \+ (\d?)e⁻ → \d?(\S+)$/.exec(half!)!
    return { left: m[1]!, right: m[3]!, electrons: Number(m[2] || 1), volts: Number(e!.replace('−', '-')) }
  })
}
const SYMBOL: Record<string, string> = { magnesium: 'Mg', aluminum: 'Al', zinc: 'Zn', chromium: 'Cr', iron: 'Fe', nickel: 'Ni', tin: 'Sn', lead: 'Pb', copper: 'Cu', silver: 'Ag', gold: 'Au' }
/** The id of the one choice whose text passes. */
const pick = (p: PartsAnswer, part: string, passes: (text: string) => boolean): string => {
  const found = p.parts.find((x) => x.id === part)!
  const hits = found.kind === 'choice' ? found.choices.filter((c) => passes(c.text)) : []
  if (hits.length !== 1) throw new Error(`${hits.length} choices of part ${part} pass`)
  return hits[0]!.id
}

solveAgain(ELECTROCHEM, 'vc.cell', (p) => {
  const names = [...readPlain(p.prompt).matchAll(/On the (?:left|right), a strip of (\w+)/g)].map((m) => m[1]!)
  const volts = (name: string) => rowsOf(p).find((r) => r.right === SYMBOL[name])!.volts
  // The one that wants electrons less gives them away and dissolves, and its beaker fills with positive ions.
  const [gives, takes] = volts(names[0]!) < volts(names[1]!) ? names : [names[1]!, names[0]!]
  const heavier = /Which one gains/.test(p.parts[2]!.ask!)
  const minus = /negative ions/.test(p.parts[3]!.ask!)
  return {
    a: pick(p, 'a', (t) => t.includes(gives!)),
    b: pick(p, 'b', (t) => t === `From ${gives} to ${takes}`),
    c: pick(p, 'c', (t) => t.includes(heavier ? takes! : gives!)),
    d: pick(p, 'd', (t) => t.includes(minus ? gives! : takes!)),
  }
})

solveAgain(ELECTROCHEM, 'vc.potential', (p) => {
  const named = [...readPlain(p.prompt).matchAll(/a strip of (\w+)/g)].map((m) => SYMBOL[m[1]!]!)
  const [low, high] = rowsOf(p).sort((a, b) => a.volts - b.volts)
  expect(new Set(named)).toEqual(new Set([low!.right, high!.right]))
  // Electrons: count up until both rows go into it.
  let n = 1
  while (n % low!.electrons !== 0 || n % high!.electrons !== 0) n++
  return { a: pick(p, 'a', (t) => t.endsWith(`, ${high!.right}`)), b: Math.round(high!.volts * 100 - low!.volts * 100) / 100, c: n }
})

solveAgain(ELECTROCHEM, 'vc.react', (p) => {
  const [before, after] = p.display![0]!.split(' → ').map((side) => side.split(' + ').map((s) => s.replace(/^\d/, '')))
  const rows = rowsOf(p)
  // The row read forward in the equation takes electrons, the one read backward gives them.
  const taken = rows.find((r) => before!.includes(r.left) && after!.includes(r.right))!
  const given = rows.find((r) => before!.includes(r.right) && after!.includes(r.left))!
  const e = Math.round(taken.volts * 100 - given.volts * 100) / 100
  const best = rows.reduce((a, b) => (b.volts > a.volts ? b : a))
  return { a: e, b: e > 0 ? 'yes' : 'no', c: pick(p, 'c', (t) => t === best.left) }
})

solveAgain(ELECTROCHEM, 'vc.electrolysis', (p) => {
  const words = readPlain(p.prompt)
  // A cell is fed when something is coated, charged, split or won from its oxide.
  const fed = /coat|charg|split|oxide/.test(words.slice(0, words.indexOf('Set-up 2')))
  const [, metal, stem] = /melted (\w+)(?:\(\w+\))? (\w+)ide,/.exec(words)!
  return {
    a: fed ? 'electrolytic' : 'voltaic',
    b: pick(p, 'b', (t) => t.toLowerCase().startsWith(`${metal}, `)),
    c: pick(p, 'c', (t) => t.toLowerCase().startsWith(`${stem}ine, `)),
    d: /oxidation happens/.test(p.parts[3]!.ask!) ? 'anode' : 'cathode',
  }
})

// --- what the choices alone may not tell -------------------------------------------------------------------------------

const drawn = new Map<string, ReturnType<typeof sweep>['seen']>()
/** The first problems of a template, drawn once for all the tests below. */
function seenOf(id: string, seeds = 40) {
  const key = `${id} ${seeds}`
  if (!drawn.has(key)) drawn.set(key, sweep(ELECTROCHEM, ELECTROCHEM.templates.find((t) => t.id === id)!, seeds).seen)
  return drawn.get(key)!
}

describe('vc.react c, from the choices alone', () => {
  const problems = () =>
    seenOf('vc.react', 160).map(({ answer }) => {
      const c = answer.parts[2]!
      if (c.kind !== 'choice') throw new Error('part c is a choice')
      const rows = rowsOf(answer).sort((x, y) => y.volts - x.volts)
      return { rows, c, texts: c.choices.map((x) => x.text), right: c.choices.find((x) => x.id === c.answer)!.text }
    })
  it('offers the two best oxidizing agents of the table and two species that already have their electrons', () => {
    const seen = problems()
    for (const { rows, texts } of seen) {
      expect(texts.filter((t) => rows.some((r) => r.left === t)).sort()).toEqual([rows[0]!.left, rows[1]!.left].sort())
      expect(new Set(texts).size).toBe(4)
      // Printed values that close may stand the other way round in her own book.
      for (const [i, r] of rows.entries()) if (i > 0) expect(rows[i - 1]!.volts - r.volts).toBeGreaterThan(0.095)
    }
    expect(new Set(seen.map(({ c }) => c.choices.findIndex((x) => x.id === c.answer)))).toEqual(new Set([0, 1, 2, 3]))
  })
  it('"take the gold ion or the halogen" does not settle it', () => {
    const strong = problems().map(({ texts, right }) => ({ here: texts.filter((t) => ['Au³⁺', 'Cl₂', 'Br₂', 'I₂'].includes(t)), right }))
    expect(strong.filter(({ here, right }) => here.length === 1 && here[0] === right).length).toBeLessThan(strong.length * 0.1)
    // There are problems in which the only halogen is a wrong choice, and problems with none at all.
    expect(strong.some(({ here, right }) => here.length === 1 && here[0] !== right)).toBe(true)
    expect(strong.filter(({ here }) => here.length === 0).length).toBeGreaterThan(strong.length * 0.2)
    // The answer is not the same few species all the time.
    const count = (x: string) => strong.filter(({ right }) => right === x).length / strong.length
    for (const x of new Set(strong.map(({ right }) => right))) expect(count(x), x).toBeLessThan(0.35)
  })
  it('"take the one whose other half is offered too" does not settle it', () => {
    const paired = problems().map(({ rows, texts, right }) => ({ both: rows.filter((r) => texts.includes(r.left) && texts.includes(r.right)).map((r) => r.left), right }))
    const only = paired.filter(({ both }) => both.length === 1)
    const hits = only.filter(({ both, right }) => both[0] === right).length / only.length
    expect(hits).toBeGreaterThan(0.35)
    expect(hits).toBeLessThan(0.65)
  })
})

it('no hint card says which electrode or which side it is in the words of the question', () => {
  const cards = new Map(ELECTROCHEM.cards.map((c) => [c.id, `${c.title}. ${c.body} ${c.example ?? ''}`]))
  for (const { answer } of seenOf('vc.electrolysis')) {
    // The sheet with the hint card lists the other cards of the problem below it.
    for (const id of answer.ruleCards) expect(cards.get(id), id).not.toMatch(/(?:oxidation|reduction)[^.]*\b(?:at|is) the (?:anode|cathode)/i)
  }
  // The card speaks of anode and cathode, the choices name this cell's metals.
  for (const { answer } of seenOf('vc.cell')) {
    const d = answer.parts[3]!
    const names = [...readPlain(answer.prompt).matchAll(/a strip of (\w+)/g)].map((m) => m[1]!)
    expect(d.kind === 'choice' && d.choices.map((c) => c.text)).toEqual(names.map((n) => `The ${n} side`))
  }
})

it('names every salt as the naming chapter does', () => {
  for (const salt of SALTS) {
    const name = /in melted (.+?), /.exec(readPlain(electrolysisDraft(SET_UPS[0]!, salt, 'oxidation').prompt))![1]!
    expect(gradeNameFromFormula(salt.formula, name), `${salt.formula} ${name}`).toMatchObject({ verdict: 'correct' })
  }
  expect(electrolysisDraft(SET_UPS[0]!, SALTS.find((s) => s.formula === 'PbBr2')!, 'oxidation').prompt).toContain('melted lead(II) bromide, PbBr₂')
})

it('a miss of a hundredth or two is a wrong subtraction, not a matter of rounding', () => {
  for (const [id, at] of [['vc.potential', 1], ['vc.react', 0]] as const) {
    for (const { answer, seed } of seenOf(id)) {
      const part = answer.parts[at]!
      if (part.kind !== 'decimal') throw new Error('a potential is a decimal')
      for (const off of [-2, -1, 1, 2]) {
        const typed = ((Math.round(part.value * 100) + off) / 100).toFixed(2)
        const grade = gradePart(part, { [part.id]: typed })
        if (grade.verdict === 'mistake') continue
        expect(grade.verdict, `${id} ${seed} ${typed}`).toBe('wrong')
        expect([part.wrongNote, VERY_CLOSE_EXACT], `${id} ${seed} ${typed}`).toContain(grade.message)
      }
    }
  }
})

it('vc.potential c takes the word electrons after the number', () => {
  const c = potentialDraft(couple('Cu'), couple('Al')).parts[2]!
  for (const typed of ['6', '6 electrons', '6electrons']) expect(gradePart(c, { c: typed }).verdict, typed).toBe('correct')
  expect(gradePart(c, { c: '5 electrons' })).toMatchObject({ verdict: 'mistake', mistake: 'vc_electrons_both_counted' })
})

it('every wrong button has a named reason', () => {
  for (const { id } of ELECTROCHEM.templates) {
    for (const { answer, seed } of seenOf(id)) {
      for (const part of answer.parts) if (part.kind === 'choice') expect(part.traps.map((t) => t.answer).sort(), `${id} ${seed} ${part.id}`).toEqual(part.choices.map((c) => c.id).filter((x) => x !== part.answer).sort())
    }
  }
})

it('vc.potential asks for different charges in at least one problem of three', () => {
  const seen = seenOf('vc.potential')
  expect(seen.filter((s) => s.draft.params!.variant === 'different charges').length).toBeGreaterThanOrEqual(seen.length / 3)
})
