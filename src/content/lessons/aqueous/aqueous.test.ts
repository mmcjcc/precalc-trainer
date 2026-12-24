/** Chapter 15: the kit's standard tests, every case worked by hand, and each problem type solved again from its words. */
import { describe, expect, it } from 'vitest'
import { classOfFormula, formulaDisplay, ionicFormula } from '@/engine'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, readPlain, solveAgain } from '@/content/parts/testing'
import { AQUEOUS } from '.'
import { ionsDraft, SALTS, SOLUTES, soluteOf } from './ions'
import { DISSOLVERS, dissolverOf, ENOUGH, mixtureOf, MIXTURES_TABLE, mixturesDraft, type Test } from './mixtures'

lessonContract(AQUEOUS, {
  cardNumbers: { numbers: [1000], reason: 'the size where a colloid ends is the rule itself' },
  repeats: {
    'aq.ions/b': { max: 0.45, reason: 'a formula unit gives one, two or three of an ion, so 1 and 2, 1 and 1, 2 and 1 are what most salts have' },
  },
})

describe('aq.ions, by hand', () => {
  const draft = (formula: string, amount = '') => ionsDraft(soluteOf(formula), amount)
  it('Al₂(SO₄)₃: two and three ions', () =>
    expectDraft(draft('Al2(SO4)3', '0.150'), { a: 'strong', b: '2; 3', c: '0.750' }, { a: { aq_salt_stays_whole: 'non' }, b: { aq_polyatomic_split: '2; 12' }, c: { aq_salt_stays_whole: '0.150', aq_polyatomic_split: '2.55' } }))
  it('CaCl₂: one and two', () => expectDraft(draft('CaCl2', '0.240'), { a: 'strong', b: '1; 2', c: '0.720' }, { a: { aq_salt_stays_whole: 'non' }, c: { aq_salt_stays_whole: '0.240' } }))
  it('glucose, 63.1 g: the molecules stay whole', () => {
    const d = draft('C6H12O6', '63.1')
    // 63.1 ÷ 180.18 = 0.350; twenty-four atoms in a molecule: 8.40
    expectDraft(d, { a: 'non', b: '0.350' }, { a: { aq_molecule_splits: 'strong' }, b: { aq_molecule_splits: '8.40' } })
    expect(gradePart(d.parts[0]!, { a: 'weak' })).toMatchObject({ verdict: 'mistake', mistake: 'aq_molecule_splits' })
  })
  it('(NH₄)₂SO₄: two and one', () =>
    expectDraft(draft('(NH4)2SO4', '0.124'), { a: 'strong', b: '2; 1', c: '0.372' }, { a: { aq_salt_stays_whole: 'non' }, b: { aq_polyatomic_split: '8; 1' }, c: { aq_salt_stays_whole: '0.124', aq_polyatomic_split: '1.86' } }))
  it('acetic acid: only the first question', () => {
    const d = draft('CH3COOH')
    expectDraft(d, { a: 'weak' }, { a: { aq_strong_for_weak: 'strong' } })
    expect(d.parts).toHaveLength(1)
  })
  it('never tells before the first answer how many parts there are', () => {
    for (const f of ['CaCl2', 'NH3', 'CH3OH']) expect(draft(f, '1.23').countAfter).toBe('a')
  })
  it('the card names no solute that a problem asks about', () => {
    const card = AQUEOUS.cards.find((c) => c.id === 'aq-electrolytes')!
    const formulas = `${card.body} ${card.example}`.match(/[A-Z(][A-Za-z₀-₉()]*(?:[A-Z₀-₉)])[A-Za-z₀-₉()]*/g)!
    expect(formulas.length).toBeGreaterThan(2)
    expect(formulas.filter((f) => SOLUTES.some((s) => formulaDisplay(s.formula) === f))).toEqual([])
    expect(SOLUTES.filter((s) => card.body.includes(s.name))).toEqual([])
  })
  it('the salts are soluble: nitrates, sodium, potassium and ammonium salts, chlorides and a few sulfates', () => {
    expect(SALTS).toHaveLength(32)
    for (const s of SALTS) {
      expect(classOfFormula(s.formula)).toBe('ionic')
      expect(s.formula, s.formula).toMatch(/^(?:Na|K|\(NH4\)|NH4)|NO3|^(?:Mg|Ca|Cu|Zn|Al|Fe)(?:Cl|Br)|^(?:Mg|Cu|Zn|Al2|Fe2)\(?SO4/)
    }
    expect(ionicFormula('Al3+', 'SO4 2-')).toBe('Al2(SO4)3')
  })
})

describe('aq.mixtures, by hand', () => {
  const draft = (name: string, tests: Test[], solute: string, size = 0) => mixturesDraft(mixtureOf(name), tests, dissolverOf(solute), undefined, size)
  it('milk, then iodine', () =>
    expectDraft(draft('milk', ['stand', 'filter', 'beam'], 'I2'), { a: 'colloid', b: 'hexane', c: 'nonpolar' }, { a: { aq_colloid_suspension: 'suspension', aq_cloudy_solution: 'solution' }, b: { aq_unlike_dissolves: 'water' }, c: { aq_unlike_dissolves: 'polar', aq_molecule_splits: 'ions' } }))
  it('muddy water, then potassium nitrate', () =>
    expectDraft(draft('muddy water', ['stand', 'filter'], 'KNO3'), { a: 'suspension', b: 'water', c: 'ions' }, { a: { aq_colloid_suspension: 'colloid' }, b: { aq_unlike_dissolves: 'hexane' }, c: { aq_salt_stays_whole: 'polar', aq_unlike_dissolves: 'nonpolar' } }))
  it('salt water, then ammonia', () =>
    expectDraft(draft('salt water', ['beam', 'filter', 'size'], 'NH3'), { a: 'solution', b: 'water', c: 'polar' }, { b: { aq_unlike_dissolves: 'hexane' }, c: { aq_molecule_splits: 'ions', aq_unlike_dissolves: 'nonpolar' } }))
  it('smoke, then octane', () =>
    expectDraft(draft('smoke caught in a glass jar', ['size', 'stand', 'beam'], 'C8H18', 200), { a: 'colloid', b: 'hexane', c: 'nonpolar' }, { a: { aq_colloid_suspension: 'suspension', aq_cloudy_solution: 'solution' }, b: { aq_unlike_dissolves: 'water' } }))
  it('only observations that make sense, and every set of them settles it', () => {
    expect(MIXTURES_TABLE.map((m) => m.kind).sort().join(' ')).toBe('colloid colloid colloid colloid colloid solution solution solution suspension suspension suspension suspension')
    for (const m of MIXTURES_TABLE) {
      if (/smoke|fog/.test(m.name)) expect(m.tests.filter, m.name).toBeUndefined()
      if (m.tests.size) expect(['salt water', 'clear sugar syrup', 'milk', 'smoke caught in a glass jar']).toContain(m.name)
      expect(ENOUGH[m.kind].some((set) => set.every((t) => m.tests[t])), m.name).toBe(true)
    }
    expect(MIXTURES_TABLE.flatMap((m) => m.sizes ?? []).every((n) => n >= 100 && n <= 500)).toBe(true)
  })
  it('the solutes are half salts and polar molecules, half nonpolar ones', () => {
    expect(DISSOLVERS.map((d) => `${d.formula} ${d.pull}`).join(', ')).toBe('NaCl ions, KNO3 ions, C6H12O6 polar, NH3 polar, CH3OH polar, I2 nonpolar, C8H18 nonpolar, C10H8 nonpolar, C25H52 nonpolar, CCl4 nonpolar')
  })
})

// --- solved again from the printed words, with tables of its own and plain Math ------------------------------------------

const small = (text: string): string => readPlain(text).replace(/[₀-₉]/g, (d) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(d))).replace(/[_{}]/g, '')

/** Charges of the ions a class learns by heart; the counts below come from nothing but these. */
const POSITIVE: [RegExp, number][] = [[/^\(?NH4\)?/, 1], [/^(?:Na|K|Ag|H)(?![a-z])/, 1], [/^(?:Mg|Ca|Cu|Zn)/, 2], [/^(?:Al|Fe)/, 3]]
const NEGATIVE: [RegExp, number][] = [[/PO4\)?\d*$/, 3], [/(?:SO4|CO3)\)?\d*$/, 2], [/(?:NO3|OH|Cl|Br)\)?\d*$/, 1]]
const charge = (f: string, list: [RegExp, number][]): number => list.find(([re]) => re.test(f))![1]
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)

const WEAK = /acetic acid|ammonia|hydrofluoric acid/
const WHOLE = /glucose|sucrose|ethanol|methanol/
const HAND_MASS: Record<string, number> = { glucose: 6 * 12.01 + 12 * 1.01 + 6 * 16, sucrose: 12 * 12.01 + 22 * 1.01 + 11 * 16, ethanol: 2 * 12.01 + 6 * 1.01 + 16, methanol: 12.01 + 4 * 1.01 + 16 }

solveAgain(AQUEOUS, 'aq.ions', (p) => {
  const prompt = small(p.prompt)
  // Blue and yellow solutions stay in sight, and ammonia and the acids never were.
  expect(prompt).not.toMatch(/see it/)
  if (WEAK.test(prompt)) return { a: 'weak' }
  const molecule = WHOLE.exec(prompt)?.[0]
  if (molecule) return { a: 'non', b: Number(/([\d.]+) g of/.exec(small(p.parts[1]!.ask!))![1]) / HAND_MASS[molecule]! }
  const formula = /, ([A-Z(][A-Za-z0-9()]*),/.exec(prompt)![1]!
  const [plus, minus] = [charge(formula, POSITIVE), charge(formula, NEGATIVE)]
  const least = (plus * minus) / gcd(plus, minus)
  const counts = [least / plus, least / minus]
  return { a: 'strong', b: counts, c: Number(/([\d.]+) mol of/.exec(small(p.parts[2]!.ask!))![1]) * (counts[0]! + counts[1]!) }
})

solveAgain(AQUEOUS, 'aq.mixtures', (p) => {
  const seen = p.prompt
  const settles = /layer at the bottom\.|holds back|lying at the bottom|has formed at the bottom|sinks/.test(seen.replace(/no layer at the bottom/, ''))
  const scatters = /bright path|scatters light/.test(seen) || Number(/about (\d+) nm/.exec(seen)?.[1] ?? 0) > 1
  const clear = /without leaving a visible path|smaller than 1 nm/.test(seen)
  // The three signs never contradict each other, and one of them is always there.
  expect(clear && (settles || scatters), seen).toBe(false)
  expect(clear || settles || scatters, seen).toBe(true)
  const ask = p.parts[1]!.ask!
  const solute = /a bit of (.+?) is shaken/.exec(ask)![1]!
  // The mixture of the first question must not say where the solute of the second one dissolves.
  expect(/salt water/.test(seen) && /sodium chloride/.test(solute)).toBe(false)
  expect(/sugar syrup/.test(seen) && /glucose/.test(solute)).toBe(false)
  const pull = /sodium chloride|nitrate/.test(solute) ? 'ions' : /glucose|ammonia|methanol/.test(solute) ? 'polar' : 'nonpolar'
  return { a: settles ? 'suspension' : scatters ? 'colloid' : 'solution', b: pull === 'nonpolar' ? 'hexane' : 'water', c: pull }
})
