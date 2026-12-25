/** Chapter 12, first part: the kit's standard tests, every case worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { reaction, speciesIn, tableReactions } from '@/content/chemistry/equations'
import { drawLesson } from '@/content/parts/define'
import { gradePart } from '@/content/parts/grade'
import { entriesFor, expectDraft, lessonContract, solveAgain } from '@/content/parts/testing'
import { STOICHIOMETRY } from '.'
import { roadDraft, volumesDraft } from './gas'
import { guidedDraft, straightDraft } from './massMass'
import { ratioDraft } from './ratio'
import { amounts, atoms, balance, equationOf, expectSingleAtomNamed, grams, plain, type Eq } from './solve.testkit'
import { GAS_POOL, LIMIT_POOL, MASS_POOL, RATIO_POOL, type Runs, type Trip, type Unit } from './write'

lessonContract(STOICHIOMETRY, {
  cardNumbers: { numbers: [22.4, 84], reason: 'the molar volume of a gas at STP is the rule itself, and every gas problem prints it; the TI-84 is a name' },
  repeats: {
    'sto.ratio/a': { max: 0.3, reason: 'coefficients are small whole numbers, so 2 : 1 and 1 : 2 are what most equations of the chapter have' },
  },
})

const RUNS: Runs = { one: 'In the first run, ', two: 'In the second run, ', first: 'First run: ', second: 'Second run: ' }

/** '5.396 g Al > g Cl2' in a reaction of chapter 11's table. */
function trip(id: string, text: string): Trip {
  const r = reaction(id)
  const [given, from, have, , to, want] = text.split(' ') as [string, Unit, string, string, Unit, string]
  return { r, given, from, have: speciesIn(r, have), to, want: speciesIn(r, want) }
}

describe('sto.ratio, by hand', () => {
  const draft = (id: string, one: string, two: string, balanced = true) => ratioDraft(reaction(id), trip(id, one), trip(id, two), RUNS, balanced)
  it('N₂ + 3H₂ → 2NH₃', () =>
    expectDraft(draft('c.nh3', '0.450 mol N2 > mol NH3', '1.80 mol NH3 > mol H2'), { a: '2; 1', b: '0.900', c: '2.70' }, {
      a: { sto_ratio_flipped: '1; 2', sto_ratio_left_out: '1; 1' },
      b: { sto_ratio_flipped: '0.225', sto_ratio_left_out: '0.450' },
      c: { sto_ratio_flipped: '1.20', sto_ratio_left_out: '1.80' },
    }))
  it('4Al + 3O₂ → 2Al₂O₃', () =>
    expectDraft(draft('c.al2o3', '3.60 mol Al > mol Al2O3', '1.26 mol Al2O3 > mol O2'), { a: '2; 4', b: '1.80', c: '1.89' }, {
      a: { sto_ratio_flipped: '4; 2', sto_ratio_left_out: '1; 1' },
      b: { sto_ratio_flipped: '7.20', sto_ratio_left_out: '3.60' },
      c: { sto_ratio_flipped: '0.840', sto_ratio_left_out: '1.26' },
    }))
  it('C₃H₈ + 5O₂ → 3CO₂ + 4H₂O', () =>
    expectDraft(draft('b.c3h8', '0.275 mol C3H8 > mol CO2', '1.24 mol H2O > mol O2'), { a: '3; 1', b: '0.825', c: '1.55' }, {
      a: { sto_ratio_flipped: '1; 3', sto_ratio_left_out: '1; 1' },
      b: { sto_ratio_flipped: '0.0917', sto_ratio_left_out: '0.275' },
      c: { sto_ratio_flipped: '0.992', sto_ratio_left_out: '1.24' },
    }))
  it('2KClO₃ → 2KCl + 3O₂', () =>
    expectDraft(draft('d.kclo3', '0.640 mol KClO3 > mol O2', '2.28 mol O2 > mol KClO3'), { a: '3; 2', b: '0.960', c: '1.52' }, {
      a: { sto_ratio_flipped: '2; 3', sto_ratio_left_out: '1; 1' },
      b: { sto_ratio_flipped: '0.427', sto_ratio_left_out: '0.640' },
      c: { sto_ratio_flipped: '3.42', sto_ratio_left_out: '2.28' },
    }))
  it('takes any multiple of the ratio, and any order of magnitude of the slip one for one', () => {
    const [a] = draft('c.al2o3', '3.60 mol Al > mol Al2O3', '1.26 mol Al2O3 > mol O2').parts
    expect(gradePart(a!, entriesFor(a!, '1; 2')).verdict).toBe('correct')
    expect(gradePart(a!, entriesFor(a!, '3; 3'))).toMatchObject({ verdict: 'mistake', mistake: 'sto_ratio_left_out' })
  })
  it('balances first: 4Fe + 3O₂ → 2Fe₂O₃', () => {
    const d = draft('c.fe2o3', '0.640 mol Fe > mol Fe2O3', '2.28 mol Fe2O3 > mol O2', false)
    expectDraft(d, { a: '4; 3; 2', b: '0.320', c: '3.42' }, { a: { rx_not_lowest: '8; 6; 4', rx_element_unbalanced: '2; 1; 1' } })
    expect(d.display).toEqual(['Fe(s) + O₂(g) → Fe₂O₃(s)'])
  })
})

describe('sto.massMass, by hand', () => {
  const guided = (id: string, text: string) => guidedDraft(trip(id, text))
  it('5.396 g Al to Cl₂', () =>
    expectDraft(guided('c.alcl3', '5.396 g Al > g Cl2'), { a: '0.2000', b: '0.3000', c: '21.27' }, {
      a: { mo_molar_mass_inverted: '145.6' },
      b: { sto_ratio_flipped: '0.1333', sto_ratio_left_out: '0.2000' },
      c: { sto_ratio_left_out: '14.18', sto_ratio_flipped: '9.453', sto_grams_in_ratio: '8.094', mo_stopped_at_moles: '0.3000', sto_coefficient_in_mass: '63.81' },
    }))
  it('8.822 g C₃H₈ to H₂O', () =>
    expectDraft(guided('b.c3h8', '8.822 g C3H8 > g H2O'), { a: '0.2000', b: '0.8000', c: '14.42' }, {
      a: { mo_molar_mass_inverted: '389.1' },
      b: { sto_ratio_flipped: '0.05000', sto_ratio_left_out: '0.2000' },
      c: { sto_ratio_left_out: '3.604', sto_ratio_flipped: '0.9010', sto_grams_in_ratio: '35.29', mo_stopped_at_moles: '0.8000', sto_coefficient_in_mass: '57.66' },
    }))
  it('24.51 g KClO₃ to O₂', () =>
    expectDraft(guided('d.kclo3', '24.51 g KClO3 > g O2'), { a: '0.2000', b: '0.3000', c: '9.600' }, {
      a: { mo_molar_mass_inverted: '3004' },
      b: { sto_ratio_flipped: '0.1333', sto_ratio_left_out: '0.2000' },
      c: { sto_ratio_left_out: '6.400', sto_ratio_flipped: '4.267', mo_stopped_at_moles: '0.3000', sto_coefficient_in_mass: '28.80' },
    }))
  it('22.34 g Fe to Fe₂O₃', () =>
    expectDraft(guided('c.fe2o3', '22.34 g Fe > g Fe2O3'), { a: '0.4000', b: '0.2000', c: '31.94' }, {
      a: { mo_molar_mass_inverted: '1248' },
      b: { sto_ratio_flipped: '0.8000', sto_ratio_left_out: '0.4000' },
      c: { sto_ratio_left_out: '63.88', sto_ratio_flipped: '127.8', sto_grams_in_ratio: '11.17', mo_stopped_at_moles: '0.2000' },
    }))
  it('the same in one go, and back from a product', () =>
    // 13.33 g AlCl3 ÷ 133.33 = 0.09998 mol, the same moles of Al, × 26.98 = 2.697 g
    expectDraft(straightDraft(trip('c.alcl3', '5.396 g Al > g Cl2'), trip('c.alcl3', '13.33 g AlCl3 > g Al'), RUNS), { a: '21.27', b: '2.697' }, { b: { mo_stopped_at_moles: '0.09998', mo_molar_mass_inverted: '47950' } }))
  it('one chlorine atom for Cl₂, where the coefficient of NaCl used twice gives the same number: the note holds for both', () => {
    // 4.385 g ÷ 58.44 = 0.07503 mol NaCl, half of it Cl2, × 70.90 = 2.660 g; with 35.45 it is 1.330 g
    const d = guided('d.nacl', '4.385 g NaCl > g Cl2')
    expectDraft(d, { c: '2.660' }, { c: { mo_diatomic_single: '1.330' } })
    expect(gradePart(d.parts[2]!, { c: '1.330' })).toMatchObject({
      witness: 'That number comes from taking the mass of a single chlorine atom for Cl₂, or from using the coefficient of NaCl a second time, on its molar mass. Check both steps.',
    })
  })
  it('one oxygen atom for O₂, where leaving the ratio out gives the same number', () => {
    // 4.812 g ÷ 16.05 = 0.2998 mol CH4, twice that O2, × 32.00 = 19.19 g; half of it is 9.594 g
    const c = guided('b.ch4', '4.812 g CH4 > g O2').parts[2]!
    expect(gradePart(c, { c: '19.19' }).verdict).toBe('correct')
    expect(gradePart(c, { c: '9.594' })).toMatchObject({
      mistake: 'sto_ratio_left_out',
      witness: 'That number comes from leaving the coefficients out, or from taking the mass of a single oxygen atom for O₂. Check both steps.',
    })
  })
  it('a slip that is an exact half has no name: 36.765 can honestly be written two ways', () => {
    const c = guided('d.kclo3', '24.51 g KClO3 > g O2').parts[2]!
    expect(gradePart(c, { c: '36.77' })).toMatchObject({ verdict: 'wrong', message: c.wrongNote })
  })
  it('a slip with a 5 next that lands on a printed number is not kept: she may have copied the number', () => {
    const drawn = drawLesson(STOICHIOMETRY.templates.find((t) => t.id === 'sto.massMass')!, STOICHIOMETRY, 36).drawn!
    const [a, b] = drawn.answer.parts.map((part) => (part.kind === 'measured' ? (part.moreTraps ?? []).map((t) => t.id) : []))
    expect(a).not.toContain('mo_stopped_at_moles')
    expect(b).toContain('mo_stopped_at_moles')
  })
})

describe('sto.gas, by hand', () => {
  const volumes = (id: string, one: string, two: string) => volumesDraft(trip(id, one), trip(id, two), RUNS)
  const road = (id: string, text: string) => roadDraft(trip(id, text))
  it('nitrogen to ammonia', () =>
    expectDraft(volumes('c.nh3', '6.50 L N2 > L NH3', '4.28 g N2 > L NH3'), { a: '13.0', b: '6.84' }, {
      a: { sto_ratio_flipped: '3.25', sto_ratio_left_out: '6.50' },
      b: { sto_ratio_flipped: '1.71', sto_ratio_left_out: '3.42', mo_stopped_at_moles: '0.305', mo_molar_volume_inverted: '0.0136' },
    }))
  it('propane, then oxygen to carbon dioxide', () =>
    expectDraft(volumes('b.c3h8', '2.40 L C3H8 > L CO2', '11.2 L O2 > g CO2'), { a: '7.20', b: '13.2' }, {
      a: { sto_ratio_flipped: '0.800', sto_ratio_left_out: '2.40' },
      b: { sto_ratio_flipped: '36.7', sto_ratio_left_out: '22.0', mo_stopped_at_moles: '0.300', mo_molar_volume_inverted: '6620' },
    }))
  it('potassium chlorate to oxygen', () =>
    expectDraft(road('d.kclo3', '36.8 g KClO3 > L O2'), { a: 'gL', b: '10.1' }, { a: { mo_stp_misapplied: 'LL' }, b: { sto_ratio_flipped: '4.48', sto_ratio_left_out: '6.73', mo_stopped_at_moles: '0.450', mo_molar_volume_inverted: '0.0201' } }))
  it('has a note of its own for each of the three wrong roads', () => {
    for (const [text, right, gas] of [['36.8 g KClO3 > L O2', 'gL', 'At the end, O₂'], ['5.60 L O2 > g KCl', 'Lg', 'At the start, O₂']] as const) {
      const part = road('d.kclo3', text).parts[0]!
      const wrong = ['gL', 'Lg', 'gg', 'LL'].filter((id) => id !== right).map((id) => gradePart(part, { a: id }))
      expect(wrong.map((g) => g.verdict)).toEqual(['mistake', 'mistake', 'mistake'])
      expect(new Set(wrong.map((g) => g.message)).size).toBe(3)
      expect(gradePart(part, { a: 'gg' })).toMatchObject({ mistake: 'sto_gas_weighed', witness: `You used a molar mass at both ends. ${gas} is measured in liters, not in grams.` })
    }
  })
  it('oxygen back to potassium chloride', () =>
    // The ratio upside down is 27.956 g here: a 5 next, so it stands in `moreTraps`.
    expectDraft(road('d.kclo3', '5.60 L O2 > g KCl'), { a: 'Lg', b: '12.4' }, { a: { mo_stp_misapplied: 'gL' }, b: { sto_ratio_left_out: '18.6', mo_stopped_at_moles: '0.167', mo_molar_volume_inverted: '6230' } }))
  it('methane and oxygen', () => expectDraft(volumes('b.ch4', '4.82 L CH4 > L O2', '4.82 L CH4 > g CO2'), { a: '9.64' }, { a: { sto_ratio_flipped: '2.41', sto_ratio_left_out: '4.82' } }))
  it('zinc to hydrogen, one to one', () => expectDraft(road('s.zn.hcl', '3.27 g Zn > L H2'), { b: '1.12' }, { b: { mo_stopped_at_moles: '0.0500', mo_molar_volume_inverted: '0.00223' } }))
})

describe('the pools', () => {
  const ids = (pool: readonly { id: string }[]) => pool.map((r) => r.id)
  it('are what chapter 11 gives today', () => {
    expect([RATIO_POOL.length, MASS_POOL.length, LIMIT_POOL.length]).toEqual([46, 57, 48])
    expect(ids(MASS_POOL)).not.toContain('d.h2co3')
    expect(ids(MASS_POOL)).not.toContain('c.p4o10')
    // The thirteen that are left out have only ones.
    expect(tableReactions().filter((r) => !RATIO_POOL.includes(r)).every((r) => r.species.every((s) => s.coefficient === 1))).toBe(true)
    expect(ids(GAS_POOL).join(' ')).toBe('c.h2o c.fe2o3 c.nacl c.mgo c.al2o3 c.nh3 c.alcl3 c.mg3n2 c.cuo d.h2o d.kclo3 d.caco3 d.hgo d.nacl d.ag2o d.nahco3 d.al2o3 d.mgcl2 s.zn.hcl s.al.hcl s.mg.hcl s.na.h2o s.k.h2o s.cl2.nabr s.cl2.kbr s.ca.h2o s.mg.h2so4 b.ch4 b.c2h6 b.c3h8 b.c2h4 b.c2h2 b.c3h6 b.c5h12')
  })
})

// --- solved again from the printed words, with plain Math and none of the lesson's code ------------------------------

/** The question of a part, "how many grams of Cl₂", as a unit and a formula. */
function asked(ask: string): [unit: string, formula: string] {
  const m = /[Hh]ow many (moles|grams|liters) of (\S+?)[ ?]/.exec(plain(ask))!
  return [m[1]!, m[2]!]
}

/** Elements the rule cards and the catalog keep for their examples. */
const RESERVED = /Li|F₂|Sr|Ni\b|Sn/

const MOLAR_VOLUME = 22.4
const toMoles = (n: number, unit: string, f: string) => (unit === 'mol' ? n : unit === 'g' ? n / grams(f) : n / MOLAR_VOLUME)
const fromMoles = (n: number, unit: string, f: string) => (unit === 'moles' ? n : unit === 'grams' ? n * grams(f) : n * MOLAR_VOLUME)

function answerTo(eq: Eq, [n, unit, have]: readonly [number, string, string], ask: string): number {
  const [want, f] = asked(ask)
  return fromMoles((toMoles(n, unit, have) / eq.get(have)!) * eq.get(f)!, want, f)
}

solveAgain(STOICHIOMETRY, 'sto.ratio', (p) => {
  const line = plain(p.display![0]!)
  expect(p.display![0]).not.toMatch(RESERVED)
  const unbalanced = /not balanced/.test(p.prompt)
  const eq = unbalanced ? balance(line) : equationOf(line)
  const [one, two] = amounts(plain(p.prompt))
  let a: number[]
  if (unbalanced) a = [...eq.values()]
  else {
    const m = /ratio of (\S+) to (\S+)\?/.exec(plain(p.parts[0]!.ask!))!
    a = [eq.get(m[1]!)!, eq.get(m[2]!)!]
  }
  return { a, b: answerTo(eq, one!, p.parts[1]!.ask!), c: answerTo(eq, two!, p.parts[2]!.ask!) }
})

solveAgain(STOICHIOMETRY, 'sto.massMass', (p) => {
  const eq = equationOf(plain(p.display![0]!))
  const [one, two] = amounts(plain(p.prompt))
  // What the spec promises about the draw: 0.05 to 5 moles, and none of the substances kept for examples.
  for (const [m, , f] of two ? [one!, two] : [one!]) {
    expect(m / grams(f)).toBeGreaterThan(0.049)
    expect(m / grams(f)).toBeLessThan(5.01)
  }
  expect(p.display![0]).not.toMatch(RESERVED)
  const solved = p.parts.map((part, i) => [part.id, answerTo(eq, two && i === 1 ? two : one!, part.ask!)] as const)
  p.parts.forEach((part, i) => {
    const [unit, want] = asked(part.ask!)
    if (unit === 'grams') expectSingleAtomNamed(part, solved[i]![1], (two && i === 1 ? two : one!)[2], want)
  })
  return Object.fromEntries(solved)
})

solveAgain(STOICHIOMETRY, 'sto.gas', (p) => {
  const eq = equationOf(plain(p.display![0]!))
  const [one, two] = amounts(plain(p.prompt))
  // Water, sulfur trioxide and butene are never measured in liters, and what is, is written with (g).
  const said = [p.prompt, ...p.parts.map((x) => x.ask ?? '')].join(' ')
  const states = p.display![0]!
  expect(said).not.toMatch(/(?:L|liters) of (?:H₂O|SO₃|C₄H₈)/)
  for (const m of said.matchAll(/(?:L|liters) of ([^\s.,?]+)/g)) expect(states).toContain(`${m[1]}(g)`)
  if (two) return { a: answerTo(eq, one!, p.parts[0]!.ask!), b: answerTo(eq, two, p.parts[1]!.ask!) }
  // A second gas would make "is not a gas" untrue.
  expect(states.replace(/H₂O\(g\)/, '').match(/\(g\)/g)).toHaveLength(1)
  // Only a substance written with (g) can be counted by the liter.
  const start = one![1] === 'L' ? '22.4' : 'molar'
  const end = asked(p.parts[1]!.ask!)[0] === 'liters' ? '22.4' : 'molar'
  const choice = p.parts[0]!
  if (choice.kind !== 'choice') throw new Error('expected a choice')
  const right = choice.choices.find(({ text }) => {
    const [first, , last] = text.split(', ') as [string, string, string]
    return first.includes(start) && last.includes(end)
  })!
  return { a: right.id, b: answerTo(eq, one!, p.parts[1]!.ask!) }
})

it('the test kit counts atoms and weighs them', () => {
  expect([...atoms('Ca3(PO4)2')]).toEqual([['Ca', 3], ['P', 2], ['O', 8]])
  expect(grams('Ca3(PO4)2')).toBeCloseTo(310.18, 6)
})
