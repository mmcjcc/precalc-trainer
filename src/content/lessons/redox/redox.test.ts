/** Oxidation and reduction: the kit's standard tests, the cases worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { equationText, isBalanced, ownReaction, productsOf, reactantsOf, reaction } from '@/content/chemistry/equations'
import { gradePart } from '@/content/parts/grade'
import { entriesFor, expectDraft, lessonContract, readPlain, solveAgain, sweep } from '@/content/parts/testing'
import type { PartsAnswer, PartsDraft } from '@/content/parts/types'
import { REDOX } from '.'
import { balanceDraft } from './balance'
import { CARDS } from './cards'
import { changeDraft, movedIn, REDOX_ROWS, SWAP_ROWS } from './change'
import { halfDraft } from './half'
import { ACID_PAIRS, balanced, BASE_OXIDATIONS, BASE_REDUCTION, equationOf, halfOf, halfText, joined, keepsBoth, multipliers, OXIDATIONS, REDUCTIONS, type Change, type Term } from './halves'
import { MISTAKES } from './mistakes'
import { numberDraft, POOL } from './number'
import { numberWords, oxidationNumber, oxidationNumbers } from './oxidation'

lessonContract(REDOX, {
  repeats: {
    'ox.number/a': { max: 0.28, reason: 'an oxidation number is a whole number from −4 to +7, and +4, +5 and +6 are the common ones' },
    'ox.number/b': { max: 0.28, reason: 'as in part a' },
    'ox.number/c': { max: 0.28, reason: 'as in part a' },
    'ox.change/d': { max: 0.6, reason: 'most small equations move two electrons' },
    'ox.half/b': { max: 0.8, reason: 'most of these ions and molecules hold one atom of the main element' },
    'ox.half/c': { max: 0.38, reason: 'an oxidation without oxygen needs no H₂O and no H⁺, and most of them lose two electrons' },
    'ox.balance/a': { max: 0.42, reason: 'the eight reductions gain one, two, three, five or six electrons' },
    'ox.balance/b': { max: 0.75, reason: 'an oxidation here loses one or two electrons' },
  },
})

const slipsOf = (draft: PartsDraft, id: string) => draft.parts.find((p) => p.id === id)!.traps.map((t) => `${t.id} ${t.answer}`)
/** The spec writes a row of boxes as 1|5|8. */
const row = (text: string) => text.split('|').join('; ')

describe('oxidation numbers', () => {
  it('every species of the pool, against a table written by hand', () => {
    const table: Record<string, number> = {
      O2: 0, S8: 0, Fe: 0, P4: 0, Cl2: 0, Cu: 0, Na: 0, 'Fe^3+': 3, 'Fe^2+': 2, 'Cu^2+': 2, 'Al^3+': 3, 'Mg^2+': 2, 'S^2-': -2, 'Cl^-': -1, 'Pb^4+': 4,
      H2SO4: 6, HNO3: 5, KMnO4: 7, K2Cr2O7: 6, NaClO3: 5, CaCO3: 4, SO2: 4, SO3: 6, N2O5: 5, NO2: 4, NH3: -3, CH4: -4, CO2: 4, 'Ca3(PO4)2': 5, MnO2: 4, PbO2: 4, H2S: -2, Al2O3: 3,
      'NO3^-': 5, 'NO2^-': 3, 'SO4^2-': 6, 'SO3^2-': 4, 'PO4^3-': 5, 'CO3^2-': 4, 'NH4^+': -3, 'ClO^-': 1, 'ClO2^-': 3, 'ClO3^-': 5, 'ClO4^-': 7, 'MnO4^-': 7, 'CrO4^2-': 6, 'Cr2O7^2-': 6, 'C2O4^2-': 3,
      H2O2: -1, NaH: -1,
    }
    expect(Object.fromEntries(Object.values(POOL).flat().map(([f, e]) => [f, oxidationNumber(f, e)]))).toEqual(table)
  })
  it('splits a salt into its ions, and gives nothing for a fraction', () => {
    expect(Object.fromEntries(oxidationNumbers('CuSO4')!)).toEqual({ Cu: 2, S: 6, O: -2 })
    expect(Object.fromEntries(oxidationNumbers('AgNO3')!)).toEqual({ Ag: 1, N: 5, O: -2 })
    expect(Object.fromEntries(oxidationNumbers('Zn(NO3)2')!)).toEqual({ Zn: 2, N: 5, O: -2 })
    expect(oxidationNumbers('Fe3O4')).toBeNull()
    expect(Object.values(POOL).flat().map(([f]) => f)).not.toContain('S2O3^2-')
  })
})

describe('ox.number, by hand', () => {
  it('KMnO₄, Cr₂O₇²⁻ and NH₄⁺', () => {
    const draft = numberDraft([['KMnO4', 'Mn'], ['Cr2O7^2-', 'Cr'], ['NH4^+', 'N']])
    expectDraft(draft, { a: '+7', b: '+6', c: '-3' }, { a: { ox_sign_flipped: '-7' }, b: { ox_ion_charge_ignored: '+7', ox_total_for_group: '+12', ox_sign_flipped: '-6' }, c: { ox_ion_charge_ignored: '-4', ox_sign_flipped: '+3' } })
    expect(slipsOf(draft, 'a')).toEqual(['ox_sign_flipped -7'])
    // No sign is read as plus.
    expect(gradePart(draft.parts[0]!, { a: '7' }).verdict).toBe('correct')
  })
  it('SO₃²⁻ and Ca₃(PO₄)₂', () =>
    expectDraft(numberDraft([['SO3^2-', 'S'], ['Ca3(PO4)2', 'P'], ['Fe', 'Fe']]), { a: '+4', b: '+5', c: '0' }, { a: { ox_ion_charge_ignored: '+6', ox_sign_flipped: '-4' }, b: { ox_total_for_group: '+10', ox_sign_flipped: '-5' }, c: { ox_element_not_zero: '+3' } }))
  it('a free metal with two common ions: either charge is recognised', () => {
    const [iron, copper] = [numberDraft([['Fe', 'Fe'], ['SO2', 'S'], ['HNO3', 'N']]), numberDraft([['Cu', 'Cu'], ['SO2', 'S'], ['HNO3', 'N']])]
    expect(slipsOf(iron, 'a')).toEqual(['ox_element_not_zero +3', 'ox_element_not_zero +2'])
    expect(slipsOf(copper, 'a')).toEqual(['ox_element_not_zero +2', 'ox_element_not_zero +1'])
  })
  // The kit reads digits, so an answer written in words would get past it.
  it('nothing she reads before the answer says the number in words', () => {
    for (const [formula, element] of Object.values(POOL).flat()) {
      const part = numberDraft([[formula, element]]).parts[0]!
      const words = new RegExp(`\\b${numberWords(oxidationNumber(formula, element))}\\b`, 'i')
      const read = [part.ask, part.hint, part.nudge, part.wrongNote, ...part.traps.flatMap((t) => [t.witness, MISTAKES[t.id]!.title, MISTAKES[t.id]!.lesson, MISTAKES[t.id]!.example])]
      expect(read.filter((text) => words.test(text ?? '')), `${element} in ${formula}`).toEqual([])
    }
  })
  it('the card names no substance that is asked about', () => {
    const card = CARDS.find((c) => c.id === 'ox-numbers')!
    expect(`${card.body} ${card.example}`).not.toMatch(/hydrogen peroxide|sodium hydride|aluminum/i)
    for (const formula of ['Na2O2', 'LiH', 'V2O5']) expect(Object.values(POOL).flat().map(([f]) => f)).not.toContain(formula)
  })
  it('the two exceptions, and a single-atom ion', () =>
    expectDraft(numberDraft([['H2O2', 'O'], ['NaH', 'H'], ['Fe^3+', 'Fe']]), { a: '-1', b: '-1', c: '+3' }, { a: { ox_peroxide_oxygen: '-2', ox_sign_flipped: '+1' }, b: { ox_peroxide_oxygen: '+1' }, c: { ox_ion_charge_ignored: '0', ox_sign_flipped: '-3' } }))
})

describe('ox.change, by hand', () => {
  const r = (id: string) => REDOX_ROWS.find((x) => x.id === id)!
  const swap = reaction('x.agcl')
  it.each([
    ['ox.zn.cucl2', 'Zn(s) + CuCl₂(aq) → ZnCl₂(aq) + Cu(s)', ['Zn', 'Cu', 'CuCl2', 2], 'Zn', []],
    ['s.al.cucl2', '2Al(s) + 3CuCl₂(aq) → 2AlCl₃(aq) + 3Cu(s)', ['Al', 'Cu', 'CuCl2', 6], 'Al', ['3', '2']],
    ['ox.fe2o3.co', 'Fe₂O₃(s) + 3CO(g) → 2Fe(s) + 3CO₂(g)', ['C', 'Fe', 'Fe2O3', 6], 'CO', ['2', '3']],
    ['s.cl2.nabr', 'Cl₂(g) + 2NaBr(aq) → 2NaCl(aq) + Br₂(l)', ['Br', 'Cl', 'Cl2', 2], 'NaBr', ['1']],
  ] as const)('%s', (id, text, [oxidized, reduced, agent, electrons], other, perAtom) => {
    expect(equationText(r(id))).toBe(text)
    const draft = changeDraft(r(id), swap)
    expectDraft(draft, { a: oxidized, b: reduced, c: agent, d: `${electrons}`, e: 'no' }, { a: { ox_oxidized_reduced_swapped: reduced }, b: { ox_oxidized_reduced_swapped: oxidized }, c: { ox_agent_swapped: other }, e: { ox_double_is_redox: 'yes' } })
    for (const n of perAtom) expectDraft(draft, {}, { d: { ox_electrons_per_atom: n } })
    expect(slipsOf(draft, 'd')).toEqual(perAtom.map((n) => `ox_electrons_per_atom ${n}`))
  })
  it('MnO₂ + HCl, where only half of the Cl changes', () => {
    expect(equationText(r('ox.mno2.hcl'))).toBe('MnO₂(s) + 4HCl(aq) → MnCl₂(aq) + Cl₂(g) + 2H₂O(l)')
    expectDraft(changeDraft(r('ox.mno2.hcl'), r('c.mgo')), { a: 'Cl', b: 'Mn', c: 'MnO2', d: '2', e: 'yes' }, { d: { ox_electrons_per_atom: '1', ox_unchanged_atoms_counted: '4' } })
    const d = changeDraft(r('ox.mno2.hcl'), swap).parts[3]!
    expect(d.nudge).toContain('some may keep the number they had')
    expect(d.traps[0]!.witness).toContain('every atom that changes')
    expect(d.reveal[0]).toBe('The equation has 4 Cl atoms, but 2 of them stay at minus one in MnCl₂, so they lose nothing and do not count.')
  })
  it('2Na + 2H₂O, where only half of the H changes', () => {
    expect(equationText(r('s.na.h2o'))).toBe('2Na(s) + 2H₂O(l) → 2NaOH(aq) + H₂(g)')
    const draft = changeDraft(r('s.na.h2o'), swap)
    expectDraft(draft, { a: 'Na', b: 'H', c: 'H2O', d: '2' }, { d: { ox_electrons_per_atom: '1', ox_unchanged_atoms_counted: '4' } })
    expect(draft.parts[3]!.reveal[1]).toBe('The equation has 4 H atoms, but 2 of them stay at plus one in NaOH, so they gain nothing and do not count.')
  })
  it('in every other row all the atoms of the two elements change', () => {
    const partly = REDOX_ROWS.filter((row) => changeDraft(row, swap).parts[3]!.traps.some((t) => t.id === 'ox_unchanged_atoms_counted'))
    expect(partly.map((x) => x.id).sort()).toEqual(['ox.mno2.hcl', 's.ca.h2o', 's.k.h2o', 's.na.h2o'])
    for (const row of REDOX_ROWS) expect(changeDraft(row, swap).parts[3]!.reveal, row.id).toHaveLength(partly.includes(row) ? 3 : 2)
  })
  it('its rows: two different elements change, and as many electrons are lost as gained', () => {
    for (const row of REDOX_ROWS) {
      const moved = movedIn(row)
      expect([isBalanced(row), moved.length], row.id).toEqual([true, 2])
      expect(moved.reduce((sum, m) => sum + (m.to - m.from) * m.atoms, 0), row.id).toBe(0)
    }
    expect(REDOX_ROWS.map((x) => x.id)).not.toContain('c.caoh2')
    expect(REDOX_ROWS.map((x) => x.id)).not.toContain('c.h2so4')
    expect(SWAP_ROWS.filter((x) => movedIn(x).length > 0).map((x) => x.id)).toEqual([])
  })
})

const change = (from: string, to: string): Change => [...REDUCTIONS, ...OXIDATIONS, BASE_REDUCTION, ...BASE_OXIDATIONS].find((c) => c.from === from && c.to === to)!
const [MN, CR, NO, MNO2] = [change('MnO4^-', 'Mn^2+'), change('Cr2O7^2-', 'Cr^3+'), change('NO3^-', 'NO'), change('MnO2', 'Mn^2+')]
const [FE, I, CU, OXALATE] = [change('Fe^2+', 'Fe^3+'), change('I^-', 'I2'), change('Cu', 'Cu^2+'), change('C2O4^2-', 'CO2')]

describe('ox.half, by hand', () => {
  const make = (c: Change, other: Change) => halfDraft({ changes: [c, other], find: 'reduction', balance: 0 })
  it('MnO₄⁻ → Mn²⁺', () => {
    const draft = make(MN, FE)
    expectDraft(draft, { a: 'change1', b: '1; 1', c: '4; 8; 5', d: 'left' }, { a: { ox_oxidized_reduced_swapped: 'change2' }, b: { rx_not_lowest: '2; 2' }, c: { ox_hydrogen_equals_water: '4; 4; 5', ox_charges_compared: '4; 8; 3' }, d: { ox_electrons_wrong_side: 'right' } })
  })
  it('Cr₂O₇²⁻ → 2Cr³⁺', () =>
    expectDraft(make(CR, FE), { b: '1; 2', c: '7; 14; 6', d: 'left' }, { b: { rx_element_unbalanced: '1; 1' }, c: { ox_electrons_from_atom_only: '7; 14; 3', ox_hydrogen_equals_water: '7; 7; 6', ox_charges_compared: '7; 14; 8' } }))
  it('NO₃⁻ → NO', () => expectDraft(make(NO, FE), { b: '1; 1', c: '2; 4; 3' }, { c: { ox_hydrogen_equals_water: '2; 2; 3' } }))
  it('MnO₂ → Mn²⁺', () => {
    const draft = make(MNO2, FE)
    expectDraft(draft, { b: '1; 1', c: '2; 4; 2' }, { c: { ox_hydrogen_equals_water: '2; 2; 2' } })
    expect(slipsOf(draft, 'c')).toEqual(['ox_hydrogen_equals_water 2; 2; *'])
  })
  it('C₂O₄²⁻ → 2CO₂, an oxidation', () => expectDraft(make(OXALATE, MN), { a: 'change2', b: '1; 2', c: '0; 0; 2', d: 'right' }, { c: { ox_electrons_from_atom_only: '0; 0; 1' }, d: { ox_electrons_wrong_side: 'left' } }))
  it('the worked lines say what is there: no O to balance in H₂S, and no H in C₂O₄²⁻', () => {
    const first = (c: Change) => make(c, MN).parts[2]!.reveal[0]
    expect(first(change('H2S', 'S'))).toBe('There is no O here, so no H₂O is needed. One side is 2 H short, so it gets 2 H⁺.')
    expect(first(change('H2O2', 'O2'))).toBe('The O is already balanced, so no H₂O is needed. One side is 2 H short, so it gets 2 H⁺.')
    expect(first(OXALATE)).toBe('The O is already balanced and there is no H, so no H₂O and no H⁺ are needed.')
    expect(first(FE)).toBe('There is no O and no H here, so no H₂O and no H⁺ are needed.')
  })
  it('every half-reaction, written out', () => {
    expect([...REDUCTIONS, ...OXIDATIONS].map((c) => halfText(halfOf(c)))).toEqual([
      'MnO₄⁻ + 8H⁺ + 5e⁻ → Mn²⁺ + 4H₂O',
      'Cr₂O₇²⁻ + 14H⁺ + 6e⁻ → 2Cr³⁺ + 7H₂O',
      'NO₃⁻ + 4H⁺ + 3e⁻ → NO + 2H₂O',
      'NO₃⁻ + 2H⁺ + e⁻ → NO₂ + H₂O',
      'MnO₂ + 4H⁺ + 2e⁻ → Mn²⁺ + 2H₂O',
      'ClO₃⁻ + 6H⁺ + 6e⁻ → Cl⁻ + 3H₂O',
      'BrO₃⁻ + 6H⁺ + 6e⁻ → Br⁻ + 3H₂O',
      'PbO₂ + 4H⁺ + 2e⁻ → Pb²⁺ + 2H₂O',
      'Fe²⁺ → Fe³⁺ + e⁻',
      'Sn²⁺ → Sn⁴⁺ + 2e⁻',
      '2I⁻ → I₂ + 2e⁻',
      'Cu → Cu²⁺ + 2e⁻',
      'Zn → Zn²⁺ + 2e⁻',
      'Ag → Ag⁺ + e⁻',
      'C₂O₄²⁻ → 2CO₂ + 2e⁻',
      'SO₂ + 2H₂O → SO₄²⁻ + 4H⁺ + 2e⁻',
      'H₂S → S + 2H⁺ + 2e⁻',
      'H₂O₂ → O₂ + 2H⁺ + 2e⁻',
    ])
  })
})

describe('ox.balance, by hand', () => {
  it('MnO₄⁻ and Fe²⁺', () => {
    const draft = balanceDraft(MN, FE)
    expect(draft.display).toEqual(['MnO₄⁻ + Fe²⁺ + H⁺ → Mn²⁺ + Fe³⁺ + H₂O'])
    expectDraft(draft, { a: '5', b: '1', c: row('1|5|8|1|5|4') }, { a: { ox_charges_compared: '3' }, c: { ox_electrons_unequal: row('1|1|8|1|1|4'), rx_not_lowest: row('2|10|16|2|10|8') } })
    for (const wrong of ['1|2|8|1|2|4', '1|3|8|1|3|4', '1|4|8|1|4|4', '1|6|8|1|6|4']) expectDraft(draft, {}, { c: { ox_atoms_only: row(wrong) } })
    expect(slipsOf(draft, 'c')).toHaveLength(5)
  })
  it('Cr₂O₇²⁻ and Fe²⁺', () => expectDraft(balanceDraft(CR, FE), { a: '6', b: '1', c: row('1|6|14|2|6|7') }, { a: { ox_electrons_from_atom_only: '3', ox_charges_compared: '5' }, c: { ox_electrons_unequal: row('1|1|14|2|1|7') } }))
  it('Cr₂O₇²⁻ and 2Cr³⁺, compared by their charges alone', () => expect(slipsOf(balanceDraft(CR, FE), 'a')).toEqual(['ox_electrons_from_atom_only 3', 'ox_charges_compared 5', 'ox_charges_compared 8']))
  it('NO₃⁻ and Cu', () => expectDraft(balanceDraft(NO, CU), { a: '3', b: '2', c: row('2|3|8|2|3|4') }, { a: { ox_charges_compared: '1' }, c: { ox_electrons_unequal: row('1|1|4|1|1|2') } }))
  it('MnO₄⁻ and C₂O₄²⁻', () => expectDraft(balanceDraft(MN, OXALATE), { a: '5', b: '2', c: row('2|5|16|2|10|8') }, { b: { ox_electrons_from_atom_only: '1' } }))
  it('MnO₄⁻ and I⁻ in base', () => {
    const draft = balanceDraft(BASE_REDUCTION, I, { base: true })
    expect(draft.display).toEqual(['MnO₄⁻ + I⁻ + H₂O → MnO₂ + I₂ + OH⁻'])
    expectDraft(draft, { a: '3', b: '2', c: row('2|6|4|2|3|8') }, { b: { ox_electrons_from_atom_only: '1' }, c: { ox_electrons_unequal: row('1|2|2|1|1|4') } })
  })
  it('the other three in base', () => {
    for (const o of BASE_OXIDATIONS.slice(1)) expect(balanced(halfOf(BASE_REDUCTION), halfOf(o), true).map((t) => t.n), o.from).toEqual([2, 3, 1, 2, 3, 2])
  })
  it('the worked answer shows what cancels, with the numbers', () => {
    const lines = (r: Change, o: Change, base = false) => balanceDraft(r, o, { base }).parts[2]!.reveal
    expect(lines(MN, FE)).toEqual(['Take the reduction once and the oxidation 5 times, so that 5 electrons are gained and 5 are lost.', 'The electrons cancel, which leaves: MnO₄⁻ + 5Fe²⁺ + 8H⁺ → Mn²⁺ + 5Fe³⁺ + 4H₂O'])
    expect(lines(MN, change('H2S', 'S')).slice(1)).toEqual(['The halves bring 16 H⁺ on the left and 10 on the right. After cancelling, 6 H⁺ stay on the left.', 'The electrons cancel, which leaves: 2MnO₄⁻ + 5H₂S + 6H⁺ → 2Mn²⁺ + 5S + 8H₂O'])
    expect(lines(MN, change('SO2', 'SO4^2-')).slice(1)).toEqual([
      'The halves bring 16 H⁺ on the left and 20 on the right. After cancelling, 4 H⁺ stay on the right.',
      'The halves bring 10 H₂O on the left and 8 on the right. After cancelling, 2 H₂O stay on the left.',
      'The electrons cancel, which leaves: 2MnO₄⁻ + 5SO₂ + 2H₂O → 2Mn²⁺ + 5SO₄²⁻ + 4H⁺',
    ])
    expect(lines(BASE_REDUCTION, I, true).slice(1)).toEqual([
      'There are 8 H⁺ on the left. Add 8 OH⁻ to both sides: that makes 8 H₂O on the left, and 8 OH⁻ stay on the right.',
      'Now there are 8 H₂O on the left and 4 on the right. After cancelling, 4 H₂O stay on the left.',
      'The electrons cancel, which leaves: 2MnO₄⁻ + 6I⁻ + 4H₂O → 2MnO₂ + 3I₂ + 8OH⁻',
    ])
    expect(lines(BASE_REDUCTION, BASE_OXIDATIONS[1]!, true).slice(1)).toEqual([
      'The halves bring 8 H⁺ on the left and 6 on the right. After cancelling, 2 H⁺ stay on the left.',
      'The halves bring 3 H₂O on the left and 4 on the right. After cancelling, 1 H₂O stays on the right.',
      'There are 2 H⁺ on the left. Add 2 OH⁻ to both sides: that makes 2 H₂O on the left, and 2 OH⁻ stay on the right.',
      'Now there are 2 H₂O on the left and 1 on the right. After cancelling, 1 H₂O stays on the left.',
      'The electrons cancel, which leaves: 2MnO₄⁻ + 3SO₃²⁻ + H₂O → 2MnO₂ + 3SO₄²⁻ + 2OH⁻',
    ])
  })
  it('shows the substance oxidized first when asked to', () => expect(balanceDraft(MN, FE, { reducerFirst: true }).display).toEqual(['Fe²⁺ + MnO₄⁻ + H⁺ → Fe³⁺ + Mn²⁺ + H₂O']))
})

describe('the pairs of ox.balance', () => {
  const formulas = (terms: readonly Term[], side: Term['side']) => terms.filter((t) => t.side === side).map((t) => t.formula).join(' + ')
  /** The null space of the equation, atoms and charge, found without any half-reaction. */
  const byAtomsAndCharge = (terms: readonly Term[]) => ownReaction('pair', formulas(terms, 'left'), formulas(terms, 'right')).species.map((s) => s.coefficient)
  const eligible = REDUCTIONS.flatMap((r) => OXIDATIONS.filter((o) => o.from !== 'H2O2').map((o) => [r, o] as const))
  const termsOf = ([r, o]: readonly [Change, Change], base = false) => balanced(halfOf(r), halfOf(o), base)

  it('67 of the 72 keep both H⁺ and H₂O, and balance in one way only, with no coefficient above 16', () => {
    expect(eligible).toHaveLength(72)
    const kept = eligible.filter((p) => keepsBoth(termsOf(p)))
    expect(kept).toHaveLength(67)
    for (const p of kept) expect(termsOf(p).map((t) => t.n), equationOf(termsOf(p))).toEqual(byAtomsAndCharge(termsOf(p)))
    expect(Math.max(...kept.flatMap((p) => termsOf(p).map((t) => t.n)))).toBe(16)
    expect(eligible.filter((p) => !keepsBoth(termsOf(p))).map(([r, o]) => `${r.from} to ${r.to}, ${o.from}`)).toEqual(['NO3^- to NO2, SO2', 'MnO2 to Mn^2+, SO2', 'ClO3^- to Cl^-, H2S', 'BrO3^- to Br^-, H2S', 'PbO2 to Pb^2+, SO2'])
  })
  it('the ones used: no halogen with a halogen, and no Ag with NO₂ or with Cl⁻ or Br⁻, where AgCl or AgBr would settle out', () => {
    expect(ACID_PAIRS).toHaveLength(62)
    const names = ACID_PAIRS.map(([r, o]) => `${r.from} ${r.to} ${o.from}`)
    for (const gone of ['ClO3^- Cl^- I^-', 'BrO3^- Br^- I^-', 'NO3^- NO2 Ag', 'ClO3^- Cl^- Ag', 'BrO3^- Br^- Ag']) expect(names).not.toContain(gone)
  })
  it('in base too, and matching the electrons always leaves lowest whole numbers', () => {
    for (const o of BASE_OXIDATIONS) expect(termsOf([BASE_REDUCTION, o], true).map((t) => t.n)).toEqual(byAtomsAndCharge(termsOf([BASE_REDUCTION, o], true)))
    for (const [r, o] of ACID_PAIRS) {
      const [R, O] = [halfOf(r), halfOf(o)]
      // The worked line says how often each half is taken, so nothing may be divided out afterwards.
      expect(joined(R, O, ...multipliers(R, O), false).map((t) => t.n), `${r.from} ${o.from}`).toEqual(balanced(R, O, false).map((t) => t.n))
    }
  })
  it('the slips on the coefficients keep every atom balanced and only miss the charge', () => {
    for (const [r, o] of ACID_PAIRS) {
      const terms = termsOf([r, o])
      const reactionOf = ownReaction('pair', formulas(terms, 'left'), formulas(terms, 'right'))
      for (const trap of balanceDraft(r, o).parts[2]!.traps) {
        const hers = trap.answer.split('; ').map(Number)
        expect(isBalanced(reactionOf, hers), `${equationOf(terms)}: ${trap.answer}`).toBe(false)
        const atoms = atomsOff(reactantsOf(reactionOf).map((s) => s.formula), productsOf(reactionOf).map((s) => s.formula), hers)
        expect(atoms, `${equationOf(terms)}: ${trap.answer}`).toEqual([])
      }
    }
  })
})

// --- solved again from the words, with none of the lesson's code --------------------------------------------------------

/** "Cr2O7^(2-)" → its atoms and its charge, read letter by letter. */
function parse(text: string): { atoms: Record<string, number>; charge: number } {
  const [body, sup = ''] = readPlain(text).replace(/\((?:s|l|g|aq)\)$/, '').split('^') as [string, string?]
  const sign = sup.replace(/[()]/g, '')
  const charge = sign === '' ? 0 : (sign.endsWith('+') ? 1 : -1) * Number(sign.slice(0, -1) || 1)
  const atoms: Record<string, number> = {}
  const add = (part: string, times: number) => {
    for (const m of part.matchAll(/([A-Z][a-z]?)(\d*)/g)) atoms[m[1]!] = (atoms[m[1]!] ?? 0) + Number(m[2] || 1) * times
  }
  add(body.replace(/\(([^)]*)\)(\d*)/g, (_m, inner: string, n: string) => (add(inner, Number(n || 1)), '')), 1)
  return { atoms, charge }
}

function atomsOff(left: string[], right: string[], n: number[]): string[] {
  const net: Record<string, number> = {}
  ;[...left, ...right].forEach((f, i) => {
    for (const [e, k] of Object.entries(parse(f).atoms)) net[e] = (net[e] ?? 0) + k * n[i]! * (i < left.length ? 1 : -1)
  })
  return Object.keys(net).filter((e) => net[e] !== 0)
}

/** What the common ions and elements bring with them. Everything else comes from the total. */
const USUAL: Record<string, number> = { O: -2, H: 1, K: 1, Na: 1, Ca: 2, Mg: 2, Al: 3, Zn: 2, Ag: 1 }
const GROUPS: [RegExp, number, Record<string, number>][] = [
  [/\(NO3\)(\d)|NO3$/, -1, { N: 5, O: -2 }],
  [/SO4$/, -2, { S: 6, O: -2 }],
]
/** The number of one element in a printed formula. */
function numberOf(text: string, element: string): number {
  const { atoms, charge } = parse(text)
  if (Object.keys(atoms).length === 1) return charge / atoms[element]! || 0
  const name = readPlain(text).replace(/\((?:s|l|g|aq)\)$/, '')
  if (name === 'H2O2' && element === 'O') return -1
  if (name === 'NaH' && element === 'H') return -1
  if (element in USUAL) return USUAL[element]!
  for (const [re, ionCharge, inside] of GROUPS) {
    const m = re.exec(name)
    if (!m || charge !== 0 || name.startsWith('H')) continue
    if (element in inside) return inside[element]!
    return (-ionCharge * Number(m[1] ?? 1)) / atoms[element]!
  }
  const halide = (e: string) => /^(?:Cl|Br|I)$/.test(e) && !('O' in atoms)
  if (halide(element)) return -1
  // N in Mg3N2, S in ZnS: a nonmetal behind a metal has the charge of its ion.
  const behindMetal: Record<string, number> = { N: -3, S: -2 }
  const rest = Object.entries(atoms).reduce((sum, [e, n]) => (e === element ? sum : sum + n * (halide(e) ? -1 : (USUAL[e] ?? behindMetal[e] ?? NaN))), 0)
  return (charge - rest) / atoms[element]!
}

solveAgain(REDOX, 'ox.number', (p) =>
  Object.fromEntries(
    p.parts.map((part) => {
      const m = /oxidation number of (\w+) in (.+)\?$/.exec(part.ask!)!
      return [part.id, numberOf(m[2]!, m[1]!)]
    }),
  ),
)

/** "2Al(s) + 3CuCl2(aq) → ..." as species with their coefficients. */
function readEquation(line: string): { formula: string; n: number; left: boolean }[] {
  return line.split(' → ').flatMap((side, i) =>
    side.split(' + ').map((piece) => {
      const m = /^(\d*)(.+)$/.exec(piece)!
      return { formula: m[2]!, n: Number(m[1] || 1), left: i === 0 }
    }),
  )
}
/** For each element, the sum of its oxidation numbers on the right less that on the left: the electrons it loses. */
function lostBy(line: string): Record<string, number> {
  const out: Record<string, number> = {}
  for (const { formula, n, left } of readEquation(line)) {
    for (const [e, k] of Object.entries(parse(formula).atoms)) out[e] = (out[e] ?? 0) + (left ? -1 : 1) * n * k * numberOf(formula, e)
  }
  return out
}

solveAgain(REDOX, 'ox.change', (p) => {
  const line = p.display![0]!
  const lost = Object.entries(lostBy(line))
  const [up] = lost.filter(([, n]) => n > 0)
  const [down] = lost.filter(([, n]) => n < 0)
  expect(lost.filter(([, n]) => n !== 0)).toHaveLength(2)
  const agents = readEquation(line).filter((s) => s.left && down![0] in parse(s.formula).atoms)
  const c = p.parts[2]!
  const agent = c.kind === 'choice' ? c.choices.find((x) => agents[0]!.formula.startsWith(x.text) && !/^\d/.test(agents[0]!.formula.slice(x.text.length)))!.id : ''
  const second = /equation: (.+)\. Is/.exec(p.parts[4]!.ask!)![1]!
  return { a: up![0], b: down![0], c: agent, d: up![1], e: Object.values(lostBy(second)).some((n) => n !== 0) ? 'yes' : 'no' }
})

/** The element of a change that is not O or H, unless there is no other. */
const mainOf = (from: string, to: string) => Object.keys(parse(from).atoms).find((e) => !/^[OH]$/.test(e) && e in parse(to).atoms) ?? 'O'

/** A half-reaction by oxidation numbers: the lesson finds the electrons from the charges. */
function solveHalf(line: string): { left: number; right: number; water: number; acid: number; gained: number } {
  const [from, to] = line.split(' → ') as [string, string]
  const main = mainOf(from, to)
  const [a, b] = [parse(from).atoms, parse(to).atoms]
  let left = 1
  while ((left * a[main]!) % b[main]! !== 0) left++
  const right = (left * a[main]!) / b[main]!
  const gained = (numberOf(from, main) - numberOf(to, main)) * left * a[main]!
  const water = Math.abs(left * (a.O ?? 0) - right * (b.O ?? 0))
  // H⁺ from the charge, not from the hydrogen count.
  const acid = Math.abs(right * parse(to).charge - left * parse(from).charge + gained)
  return { left, right, water, acid, gained }
}

solveAgain(REDOX, 'ox.half', (p) => {
  const changes = p.display!.map((d) => d.replace(/^Change \d: /, ''))
  const down = changes.findIndex((c) => solveHalf(c).gained > 0)
  const wanted = /reduction/.test(p.parts[0]!.ask!) ? down : 1 - down
  const h = solveHalf(/Now balance (.+)\. Start/.exec(p.parts[1]!.ask!)![1]!)
  return { a: `change${wanted + 1}`, b: [h.left, h.right], c: [h.water, h.acid, Math.abs(h.gained)], d: h.gained > 0 ? 'left' : 'right' }
})

/** All the coefficients from atoms and charge, by plain elimination. */
function solveEquation(line: string): number[] {
  const species = readEquation(line)
  const parts = species.map((s) => ({ ...parse(s.formula), sign: s.left ? 1 : -1 }))
  const keys = [...new Set(parts.flatMap((s) => Object.keys(s.atoms)))]
  const last = parts.length - 1
  // The last coefficient is set to 1 and moved to the other side.
  const rows = [...keys.map((k) => parts.map((s) => (s.atoms[k] ?? 0) * s.sign)), parts.map((s) => s.charge * s.sign)].map((r) => [...r.slice(0, last), -r[last]!])
  for (let col = 0; col < last; col++) {
    const at = rows.findIndex((r, i) => i >= col && Math.abs(r[col]!) > 1e-9)
    if (at < 0) throw new Error(`${line} balances in more than one way`)
    ;[rows[col], rows[at]] = [rows[at]!, rows[col]!]
    const lead = rows[col]![col]!
    rows[col] = rows[col]!.map((v) => v / lead)
    rows.forEach((r, i) => {
      if (i !== col) rows[i] = r.map((v, j) => v - r[col]! * rows[col]![j]!)
    })
  }
  const x = [...rows.slice(0, last).map((r) => r[last]!), 1]
  for (let k = 1; k <= 60; k++) if (x.every((v) => Math.abs(v * k - Math.round(v * k)) < 1e-6)) return x.map((v) => Math.round(v * k))
  throw new Error(`${line} does not balance`)
}

solveAgain(REDOX, 'ox.balance', (p: PartsAnswer) => {
  const [, one, into] = /a single (\S+) that turns into (\S+)\. How/.exec(p.parts[0]!.ask!)!
  const [, from, to] = /where (\S+) turns into (\S+)\. Write/.exec(p.parts[1]!.ask!)!
  // Cyanide is the one species whose numbers a first course does not assign: its charge change comes with one O.
  const lost = from === 'CN⁻' ? 2 : -solveHalf(`${from} → ${to}`).gained
  return { a: solveHalf(`${one} → ${into}`).gained, b: lost, c: solveEquation(p.display![0]!) }
})

// --- what the kit does not look at --------------------------------------------------------------------------------------

it('the card on oxidation numbers opens wherever a hint asks for them', () => {
  for (const id of ['ox.number', 'ox.change', 'ox.half']) {
    const template = REDOX.templates.find((t) => t.id === id)!
    for (const { seed, answer } of sweep(REDOX, template, 12).seen) expect(answer.ruleCards, `${id}, seed ${seed}`).toContain('ox-numbers')
  }
})

it('"even" is never used for "balanced"', () => {
  const words = [...CARDS.flatMap((c) => [c.body, c.example]), ...Object.values(MISTAKES).flatMap((m) => [m.title, m.lesson, m.example])]
  for (const t of REDOX.templates) for (const { answer } of sweep(REDOX, t, 24).seen) words.push(JSON.stringify(answer.parts))
  expect(words.filter((w) => /\beven\b/i.test(w ?? ''))).toEqual([])
})

it('every wrong button that a slip explains has its name, and every template shows its slips', () => {
  for (const t of REDOX.templates) {
    for (const { seed, answer } of sweep(REDOX, t, 24).seen) {
      for (const part of answer.parts) {
        if (part.kind !== 'choice' || part.choices.length !== 2 || part.answer === 'yes') continue
        expect(part.traps, `${t.id}, seed ${seed}, part ${part.id}`).toHaveLength(1)
      }
    }
  }
})

it('a doubled set of coefficients is told apart from a wrong one', () => {
  for (const [r, o] of ACID_PAIRS) {
    const part = balanceDraft(r, o).parts[2]!
    const doubled = String(part.answer).split('; ').map((n) => Number(n) * 2).join('; ')
    const grade = gradePart(part, entriesFor(part, doubled))
    expect(grade.verdict === 'mistake' && grade.mistake).toBe('rx_not_lowest')
  }
})
