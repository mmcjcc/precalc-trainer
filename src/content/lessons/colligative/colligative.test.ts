/** Chapter 16, colligative properties: the kit's standard tests, every case worked by hand, and each problem type solved again from its words. */
import { describe, expect, it } from 'vitest'
import { chainTask, counted } from '@/content/chemistry/measure'
import { drawLesson } from '@/content/parts/define'
import { gradePart } from '@/content/parts/grade'
import { makeRng, mixSeed } from '@/content/rng'
import type { Part, PartsAnswer } from '@/content/parts/types'
import { expectDraft, lessonContract, readPlain, solveAgain } from '@/content/parts/testing'
// Their mistakes are used again here.
import '../aqueous'
import '../solutions'
import { COLLIGATIVE } from '.'
import { CHANGE, changeDraft, type Amount } from './change'
import { molarMassDraft, type Measured } from './molarMass'
import { rankDraft, RANK, row, type Question } from './rank'
import { BENZENE_K, noTie, SOLUTES, soluteOf, WATER_K, type Change } from './write'

lessonContract(COLLIGATIVE, {
  repeats: {
    'co.change/a': { max: 0.45, reason: 'where a asks for the particles, one unit gives one, two, three or four' },
  },
})

// Where the spec gives a slip whose next digit is a 5, it is not listed here: the kit keeps such a slip apart from the traps, in `moreTraps`.

describe('co.rank, by hand', () => {
  const draft = (q: Question, ...rows: [string, string][]) => rankDraft(q, rows.map(([m, f]) => row(f, m)) as unknown as Parameters<typeof rankDraft>[1])
  const G = 'C6H12O6'
  const S = 'C12H22O11'
  it('lowest freezing point', () =>
    expectDraft(draft('lowFreeze', ['0.30', G], ['0.20', 'NaCl'], ['0.15', 'CaCl2']), { a: '1; 2; 3', b: 'CaCl2' }, { a: { co_particles_left_out: '1; 1; 1', aq_molecule_splits: '24; 2; 3' }, b: { co_rank_by_molality: G } }))
  it('highest freezing point', () =>
    expectDraft(draft('highFreeze', ['0.25', 'KNO3'], ['0.40', S], ['0.18', 'MgCl2']), { a: '2; 1; 3', b: S }, { a: { aq_polyatomic_split: '5; 1; 3' }, b: { co_rank_by_molality: 'MgCl2' } }))
  it('highest boiling point', () =>
    expectDraft(draft('highBoil', ['0.35', G], ['0.15', 'Na3PO4'], ['0.25', 'NaCl']), { a: '1; 4; 2', b: 'Na3PO4' }, { a: { aq_polyatomic_split: '1; 8; 2' }, b: { co_rank_by_molality: G } }))
  it('lowest vapor pressure', () =>
    expectDraft(draft('lowVapor', ['0.50', S], ['0.30', 'KCl'], ['0.22', 'Na2SO4']), { a: '1; 2; 3', b: 'Na2SO4' }, { b: { co_rank_by_molality: S } }))
  it('highest boiling point, and the salt with the most ions is the wrong end', () =>
    expectDraft(draft('highBoil', ['0.40', S], ['0.25', 'NaCl'], ['0.12', 'CaCl2']), { a: '1; 2; 3', b: 'NaCl' }, { b: { co_rank_by_molality: S, co_point_reversed: 'CaCl2' } }))
  it('a sugar counted as two particles is not sent to look for its ions', () => {
    const d = draft('lowFreeze', ['0.45', G], ['0.30', 'Na2SO4'], ['0.20', 'NaCl'])
    const g = gradePart(d.parts[0]!, { a: '2; 3; 2' })
    expect(g).toMatchObject({ verdict: 'wrong', message: expect.stringMatching(/a salt or a molecule.*Look again at glucose/) })
  })
  it('no short cut works most of the time', () => {
    const words = { lowFreeze: 1, highFreeze: -1, highBoil: 1, lowVapor: 1 }
    const found = { molality: 0, ions: 0, all: 0 }
    for (let seed = 1; seed <= 100; seed++) {
      const { draft: d } = drawLesson(RANK, COLLIGATIVE, seed).drawn!
      const sign = words[d.params!.variant as Question]
      const formulas = String(d.params!.solutes).split(' ')
      const m = String(d.params!.molalities).split(' ').map(Number)
      const i = String(d.parts[0]!.answer).split('; ').map(Number)
      const best = (v: number[]) => formulas[v.indexOf(Math.max(...v.map((x) => sign * x)) * sign)]
      const eff = m.map((x, k) => x * i[k]!).sort((a, b) => a - b)
      expect(Math.min(eff[1]! - eff[0]!, eff[2]! - eff[1]!)).toBeGreaterThan(0.0399)
      found.all++
      if (best(m) === d.parts[1]!.answer) found.molality++
      if (best(i) === d.parts[1]!.answer) found.ions++
    }
    expect(found.molality / found.all).toBeLessThan(0.3)
    expect(found.ions / found.all).toBeLessThan(0.6)
  })
})

describe('co.change, with more than cold water holds', () => {
  const prompt = (formula: string, change: Change, amount: Amount, wording: number) => changeDraft(soluteOf(formula), change, amount, wording).prompt
  it('stirs it into hot water, and never leaves it in a labeled bottle', () => {
    for (const wording of [0, 1, 2]) {
      expect(prompt('Na3PO4', 'boiling', { m: '1.42' }, wording)).toContain('into hot water until the molality is 1.42 mol/kg')
      expect(prompt('KNO3', 'boiling', { grams: '75.8', water: '300' }, wording)).toMatch(/hot plate/)
    }
    expect(prompt('Na3PO4', 'boiling', { m: '0.402' }, 2)).toContain('A bottle in the lab')
    expect(prompt('KNO3', 'boiling', { grams: '7.58', water: '300' }, 0)).toContain('heat the solution slowly')
  })
})

describe('co.change, by hand', () => {
  const draft = (formula: string, change: Change, amount: Amount) => changeDraft(soluteOf(formula), change, amount)
  it('0.760 m CaCl₂ freezing', () =>
    expectDraft(draft('CaCl2', 'freezing', { m: '0.760' }), { a: '3', b: '4.24', c: '-4.24' }, { a: { co_particles_left_out: '1' }, b: { co_kf_for_kb: '1.17', co_particles_left_out: '1.41' }, c: { co_point_wrong_way: '4.24' } }))
  it('1.35 m glucose boiling', () =>
    expectDraft(draft('C6H12O6', 'boiling', { m: '1.35' }), { a: '1', b: '0.691', c: '100.691' }, { a: { aq_molecule_splits: '24' }, b: { co_kf_for_kb: '2.51' }, c: { co_point_wrong_way: '99.309', co_change_as_point: '0.691' } }))
  it('0.480 m Na₃PO₄ freezing', () =>
    expectDraft(draft('Na3PO4', 'freezing', { m: '0.480' }), { a: '4', b: '3.57', c: '-3.57' }, { a: { co_particles_left_out: '1', aq_polyatomic_split: '8' }, b: { co_kf_for_kb: '0.983', co_particles_left_out: '0.893', aq_polyatomic_split: '7.14' }, c: { co_point_wrong_way: '3.57' } }))
  it('0.325 m K₂SO₄ boiling', () =>
    expectDraft(draft('K2SO4', 'boiling', { m: '0.325' }), { a: '3', b: '0.499', c: '100.499' }, { a: { co_particles_left_out: '1', aq_polyatomic_split: '7' }, b: { co_kf_for_kb: '1.81', co_particles_left_out: '0.166', aq_polyatomic_split: '1.16' }, c: { co_point_wrong_way: '99.501', co_change_as_point: '0.499' } }))
  it('35.1 g NaCl in 815 g of water, freezing', () =>
    expectDraft(draft('NaCl', 'freezing', { grams: '35.1', water: '815' }), { a: '0.737', b: '2.74', c: '-2.74' }, { a: { sn_grams_not_kg: '7.37 x 10^-4', sn_grams_for_moles: '43.1' }, b: { co_kf_for_kb: '0.755', co_particles_left_out: '1.37' }, c: { co_point_wrong_way: '2.74' } }))
  it('the unit, a minus sign and too many digits each get an answer of their own', () => {
    const d = draft('CaCl2', 'freezing', { grams: '16.7', water: '555' })
    const [, b, c] = d.parts as [Part, Part, Part]
    expect([b.answer, c.answer]).toEqual(['1.51', '-1.51'])
    for (const text of ['1.51°C', '1.51 °C', '1.51 C']) expect(gradePart(b, { b: text }), text).toMatchObject({ verdict: 'correct' })
    for (const text of ['-1.51 °C', '−1.51°C']) expect(gradePart(c, { c: text }), text).toMatchObject({ verdict: 'correct' })
    expect(gradePart(b, { b: '-1.51' })).toMatchObject({ verdict: 'invalid', message: expect.stringMatching(/minus sign/) })
    // 3 × 1.86 × 0.271, from the molality as printed.
    expect(gradePart(b, { b: '1.512' })).toMatchObject({ verdict: 'wrong', message: expect.stringMatching(/too many digits/) })
    expect(gradePart(c, { c: '-1.512' })).toMatchObject({ verdict: 'wrong', message: expect.stringMatching(/too many digits/) })
  })
  it('no change ends exactly in a 5 when it is worked out from the printed molality', () => {
    const [K, i] = [WATER_K.freezing, counted(3)]
    expect(noTie(chainTask(K, ['*', i], ['*', '0.1752']), [chainTask(K, ['*', i], ['*', '0.175'])])).toBe(false)
    expect(noTie(chainTask(K, ['*', i], ['*', '0.1762']), [chainTask(K, ['*', i], ['*', '0.176'])])).toBe(true)
    for (let seed = 5001; seed <= 5400; seed++) {
      let d = null
      for (let k = 0; !d && k < 200; k++) d = CHANGE.draw(makeRng(mixSeed(seed, k)), seed)
      const { solute, m, grams, water } = d!.params as Record<string, string>
      const s = soluteOf(solute!)
      const change = String(d!.params!.variant).split(',')[0] as Change
      const printed = m ?? String(d!.parts[0]!.answer)
      const answer = String(d!.parts[1]!.answer)
      // In millionths, as whole numbers: the digits past the ones she keeps are never 5, 50, 500.
      const product = Math.round(s.i * Number(WATER_K[change].text) * Number(printed) * 1e6)
      const step = Math.round(10 ** -(answer.split('.')[1]?.length ?? 0) * 1e6)
      expect(product % step, `${seed}: ${s.i} × ${WATER_K[change].text} × ${printed} (${grams} g in ${water} g)`).not.toBe(step / 2)
    }
  })
  it('the particles are the ones a class counts', () => {
    expect(SOLUTES.map((s) => `${s.formula} ${s.i}`).join(', ')).toBe('C6H12O6 1, C12H22O11 1, NaCl 2, KCl 2, KNO3 2, CaCl2 3, MgCl2 3, Na2SO4 3, K2SO4 3, Na3PO4 4, AlCl3 4')
  })
})

describe('co.molarMass, by hand', () => {
  const draft = (grams: string, mass: string, dT: string, change: Change = 'freezing', solvent: Measured['solvent'] = 'water') => molarMassDraft({ grams, mass, dT, change, solvent })
  it('14.3 g in 225 g of water', () =>
    expectDraft(draft('14.3', '225', '0.654'), { a: '0.352', b: '0.0791', c: '181' }, { a: { co_k_multiplied: '1.22' }, b: { co_molality_as_moles: '0.352', sn_grams_not_kg: '79.1' }, c: { co_molality_as_moles: '40.7', mo_molar_mass_inverted: '0.00553' } }))
  it('3.26 g in 48.5 g of benzene', () =>
    expectDraft(draft('3.26', '48.5', '2.71', 'freezing', 'benzene'), { a: '0.529', b: '0.0257', c: '127' }, { a: { co_k_multiplied: '13.9' }, b: { co_molality_as_moles: '0.529', sn_grams_not_kg: '25.7' }, c: { co_molality_as_moles: '6.16', mo_molar_mass_inverted: '0.00787' } }))
  it('22.4 g in 315 g of water', () =>
    expectDraft(draft('22.4', '315', '2.14'), { a: '1.15', b: '0.362', c: '61.8' }, { a: { co_k_multiplied: '3.98' }, b: { co_molality_as_moles: '1.15', sn_grams_not_kg: '362' }, c: { co_molality_as_moles: '19.5', mo_molar_mass_inverted: '0.0162' } }))
  it('41.8 g in 365 g of water, boiling', () =>
    expectDraft(draft('41.8', '365', '0.342', 'boiling'), { a: '0.668', b: '0.244', c: '171' }, { a: { co_k_multiplied: '0.175' }, b: { co_molality_as_moles: '0.668', sn_grams_not_kg: '244' }, c: { co_molality_as_moles: '62.6', mo_molar_mass_inverted: '0.00583' } }))
  it('benzene only freezes: no boiling constant is printed for it', () => {
    expect(BENZENE_K.text).toBe('5.12')
    expect(draft('3.26', '48.5', '2.71', 'freezing', 'benzene').givens!.join(' ')).not.toMatch(/K_b|water/)
  })
})

// --- solved again from the printed words, with a table of its own and plain Math -------------------------------------------

const small = (text: string): string => readPlain(text).replace(/_/g, '')
const number = (text: string, unit: RegExp): number => {
  const m = new RegExp(`([\\d.]+) ${unit.source}`).exec(text)
  if (!m) throw new Error(`no ${unit.source} in “${text}”`)
  return Number(m[1])
}
/** Typed here by hand. */
const MASS: Record<string, number> = { H: 1.01, C: 12.01, N: 14.01, O: 16, Na: 22.99, Mg: 24.31, Al: 26.98, P: 30.97, S: 32.06, Cl: 35.45, K: 39.1, Ca: 40.08 }
const gramsPerMole = (f: string): number => [...f.matchAll(/([A-Z][a-z]?)(\d*)/g)].reduce((sum, [, el, n]) => sum + MASS[el!]! * Number(n || 1), 0)
/** Take the anion off the end; what is left are metal atoms, each an ion. */
function ionsIn(solute: string): number {
  if (/glucose|sucrose/.test(solute)) return 1
  const poly = solute.replace(/(?:SO4|PO4|NO3)$/, 'X')
  return [...poly.matchAll(/([A-Z][a-z]?)(\d*)/g)].reduce((sum, [, , n]) => sum + Number(n || 1), 0)
}
const SOLUTE = /glucose|sucrose|(?:Na|K|Ca|Mg|Al)\d*(?:Cl|NO|SO|PO)\d*/

solveAgain(COLLIGATIVE, 'co.rank', (p) => {
  const rows = [...small(p.prompt).matchAll(/([\d.]+) mol\/kg (\w+)/g)].map(([, m, solute]) => ({ m: Number(m), solute: solute! }))
  expect(rows).toHaveLength(3)
  const ask = p.parts[1]!.ask!
  // How far each of them has moved away from pure water.
  const shift = rows.map((r) => r.m * ionsIn(r.solute))
  const far = /lowest freezing|highest boiling|lowest vapor/.test(ask)
  const pick = shift.indexOf(far ? Math.max(...shift) : Math.min(...shift))
  const formula: Record<string, string> = { glucose: 'C6H12O6', sucrose: 'C12H22O11' }
  return { a: rows.map((r) => ionsIn(r.solute)), b: formula[rows[pick]!.solute] ?? rows[pick]!.solute }
})

solveAgain(COLLIGATIVE, 'co.change', (p: PartsAnswer) => {
  const text = small(p.prompt)
  const solute = SOLUTE.exec(text)![0]
  const formula = /C\d+H\d+O\d+|(?:Na|K|Ca|Mg|Al)\d*(?:Cl|NO|SO|PO)\d*/.exec(text)?.[0] ?? solute
  const givens = small(p.givens!.join('. '))
  const freezes = /freez/.test(p.parts[2]!.ask!)
  const K = Number((freezes ? /Kf = ([\d.]+)/ : /Kb = ([\d.]+)/).exec(givens)![1])
  const i = ionsIn(solute)
  const grams = /([\d.]+) g of (?!water)/.exec(text)
  const m = grams ? Number(grams[1]) / gramsPerMole(formula) / (number(text, /g of water/) / 1000) : number(text, /mol\/kg/)
  if (grams) expect(p.parts[1]!.ask).toContain(`gives ${i} particle${i === 1 ? '' : 's'} in water`)
  const move = K * i * m
  // The change typed again as the new temperature always has a name.
  expect(gradePart(p.parts[2]!, { c: String(p.parts[1]!.answer) }), p.prompt).toMatchObject({ verdict: 'mistake', mistake: freezes ? 'co_point_wrong_way' : 'co_change_as_point' })
  return { a: grams ? m : i, b: move, c: freezes ? -move : 100 + move }
})

solveAgain(COLLIGATIVE, 'co.molarMass', (p) => {
  const text = small(p.prompt)
  const freezes = /freezes/.test(text)
  const K = Number((freezes ? /Kf = ([\d.]+)/ : /Kb = ([\d.]+)/).exec(small(p.givens!.join('. ')))![1])
  const m = number(text, /°C (?:lower|higher)/) / K
  const moles = m * (number(text, /g of (?:water|benzene)/) / 1000)
  const M = number(text, /g (?:of (?:an unknown|it)|sample)/) / moles
  expect(M).toBeGreaterThan(45)
  expect(M).toBeLessThan(355)
  return { a: m, b: moles, c: M }
})
