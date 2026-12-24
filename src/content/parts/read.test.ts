import { describe, expect, it } from 'vitest'
import { answerEntries, entriesOf, entryText, expandPlusMinus, readItems, readTuple, showAnswer, showEntry, trapEntries } from './read'
import type { Part, PartBox } from './types'

const base = { id: 'b', label: 'Answer', hint: '', nudge: '', ruleCard: 'any.card', reveal: [], wrongNote: '', traps: [] }
const boxes: PartBox[] = ['r1c1', 'r1c2', 'r2c1', 'r2c2'].map((id) => ({ id, label: `row ${id[1]}, column ${id[3]}` }))
const matrix = { ...base, kind: 'boxes', answer: '1; -2; 3/4; 0', boxes, layout: 'matrix', matrix: [2, 2] } as Part
const fraction = { ...base, kind: 'fraction', answer: 'N2=b1;H2=b3;NH3=t2;C=o', symbol: '$K$', species: [['N2', '[N₂]'], ['H2', '[H₂]'], ['NH3', '[NH₃]'], ['C', '[C]']].map(([id, text]) => ({ id, text })) } as Part

describe('entries and one string', () => {
  it('boxes and fractions keep one entry for each input', () => {
    expect(answerEntries(matrix)).toEqual({ 'b.r1c1': '1', 'b.r1c2': '-2', 'b.r2c1': '3/4', 'b.r2c2': '0' })
    expect(entryText(matrix, { 'b.r1c1': ' 1 ', 'b.r2c2': '5' })).toBe('1; ; ; 5')
    expect(entryText(matrix, {})).toBe('')
    expect(answerEntries(fraction)).toEqual({ 'b.N2': 'b1', 'b.H2': 'b3', 'b.NH3': 't2', 'b.C': 'o' })
    expect(entryText(fraction, { 'b.N2': 'b' })).toBe('N2=b;H2=;NH3=;C=')
    expect(entryText(fraction, {})).toBe('')
  })
  it('there and back again', () => {
    for (const p of [matrix, fraction]) expect(entryText(p, answerEntries(p)).replace(/\s/g, '')).toBe((p.answer as string).replace(/\s/g, ''))
    const exact = { ...base, kind: 'exact', answer: '5' } as Part
    expect(entryText(exact, entriesOf(exact, '7'))).toBe('7')
    expect(entryText(exact, { a: '7' })).toBe('')
  })
  it('a slip with "*" fills that box with the right number', () => {
    expect(trapEntries(matrix, { id: 'sf_truncated', answer: '*; 9; *; *', witness: '' })).toEqual({ 'b.r1c1': '1', 'b.r1c2': '9', 'b.r2c1': '3/4', 'b.r2c2': '0' })
  })
})

describe('written for her', () => {
  const p = (x: object) => ({ ...base, ...x }) as unknown as Part
  it.each<[Part, string]>([
    [p({ kind: 'exact', answer: '-7/3' }), '−7/3'],
    [p({ kind: 'exact', answer: '-∞' }), '−∞'],
    [p({ kind: 'exact', answer: 'does not exist' }), 'does not exist'],
    [p({ kind: 'point', answer: ['3', '-4'], as: 'vector' }), '⟨3, −4⟩'],
    [p({ kind: 'point', answer: ['3', '-4'], as: 'point' }), '(3, −4)'],
    [p({ kind: 'decimal', answer: '1.8e-5', value: 1.8e-5, figs: 2 }), '1.8 × 10⁻⁵'],
    [p({ kind: 'measured', answer: '1.51 x 10^24', task: {} }), '1.51 × 10²⁴'],
    [p({ kind: 'expression', answer: 'x^2 - 3x', vars: ['x'] }), 'x² − 3x'],
    [p({ kind: 'values', answer: ['-2', '5'], what: 'solutions' }), '−2, 5'],
    [p({ kind: 'values', answer: [], what: 'solutions' }), 'no solution'],
    [p({ kind: 'values', answer: [], what: 'solutions', words: ['no real solution'] }), 'no real solution'],
    [p({ kind: 'choice', answer: 'u', choices: [{ id: 'u', text: 'opens $\\le$ up' }] }), 'opens ≤ up'],
    [p({ kind: 'order', answer: ['b', 'a'], items: [{ id: 'a', text: 'one' }, { id: 'b', text: 'two' }] }), 'two, one'],
    [p({ kind: 'formula', answer: 'SO4^2-', ion: true }), 'SO₄²⁻'],
    [p({ kind: 'formula', answer: 'Ca(OH)2' }), 'Ca(OH)₂'],
    [matrix, '[1, −2; 3/4, 0]'],
    [p({ kind: 'boxes', answer: '3; -2', boxes: [{ id: 'x', label: 'x' }, { id: 'y', label: 'y' }], layout: 'row' }), 'x = 3, y = −2'],
    [p({ kind: 'boxes', answer: '3', boxes: [{ id: 'x', label: 'Coefficient of O₂' }], layout: 'row' }), 'Coefficient of O₂: 3'],
    [fraction, 'K = [NH₃]² / ([N₂][H₂]³)'],
    [p({ kind: 'fraction', symbol: 'rate', topOnly: true, answer: 'A=t2;B=t1;D=o', species: ['A', 'B', 'D'].map((id) => ({ id, text: `[${id}]` })) }), 'rate = k[A]²[B]'],
  ])('%#: %o', (part, want) => {
    expect(showAnswer(part)).toBe(want)
  })
  it('shows what she typed, tidied but never corrected', () => {
    expect(showEntry(p({ kind: 'point', answer: ['3', '-4'], as: 'vector' }), '3i - 4j')).toBe('⟨3, −4⟩')
    expect(showEntry(p({ kind: 'exact', answer: '3' }), '-sqrt(18)')).toBe('−√18')
    expect(showEntry(p({ kind: 'exact', answer: '3' }), '???')).toBe('???')
    expect(showEntry(p({ kind: 'formula', answer: 'H2O' }), 'h2o')).toBe('h2o')
    expect(showEntry(p({ kind: 'exact', answer: '3' }), '')).toBe('')
    expect(showEntry(p({ kind: 'formula', answer: 'CH3COO^-', ion: true, accept: ['C2H3O2^-'] }), 'C2H3O2-')).toBe('C₂H₃O₂⁻')
  })
})

describe('tuples and lists', () => {
  it('keeps each coordinate as typed', () => {
    expect(readTuple('⟨(3√2)/2, -1⟩', 'vector', 2)).toEqual({ ok: true, items: ['(3√2)/2', '-1'] })
    expect(readTuple('v = -2i + (1/2)j', 'vector', 2)).toEqual({ ok: true, items: ['-2', '(1/2)'] })
    expect(readTuple('i', 'vector', 2)).toEqual({ ok: true, items: ['1', '0'] })
    expect(readTuple('y = 4, x = 3', 'point', 2)).toEqual({ ok: true, items: ['x = 3', 'y = 4'] })
    // A second image, with either way of writing its two marks.
    for (const name of ["J'", 'J′', "J''", 'J′′', 'J″']) {
      for (const typed of [`${name}(3, -4)`, `${name} = (3, -4)`]) expect(readTuple(typed, 'point', 2), typed).toEqual({ ok: true, items: ['3', '-4'] })
    }
  })
  it('splits lists and doubles ±', () => {
    expect(expandPlusMinus('3 ± √5')).toEqual(['3 + √5', '3 - √5'])
    expect(expandPlusMinus('±2')).toEqual(['2', '-2'])
    expect(expandPlusMinus('(±2, 3)')).toEqual(['(2, 3)', '(-2, 3)'])
    expect(expandPlusMinus('(1 ± 2, 1 ∓ 2)')).toEqual(['(1 + 2, 1 - 2)', '(1 - 2, 1 + 2)'])
    expect(readItems('x = 2 or x = 5', false)).toEqual(['x = 2', 'x = 5'])
    expect(readItems('(1, 2) and (3, 4)', true)).toEqual(['(1, 2)', '(3, 4)'])
  })
})
