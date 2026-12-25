/** Chapter 12, second part: the kit's standard tests, every case worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { reaction, speciesIn } from '@/content/chemistry/equations'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, solveAgain } from '@/content/parts/testing'
import type { PartsAnswer } from '@/content/parts/types'
import { makeRng } from '@/content/rng'
// The ratio slips are declared there.
import '../stoichiometry'
import { amounts, equationOf, expectSingleAtomNamed, grams, plain, type Eq } from '../stoichiometry/solve.testkit'
import { equationLine } from '../stoichiometry/write'
import { LIMITING_REACTANTS } from '.'
import { excessDraft } from './excess'
import { limitingDraft } from './limiting'
import { drawMix, plannedFor, sidesOf, type Mix } from './mix'
import { YIELD_POOL, yieldDraft, type Told } from './yield'

lessonContract(LIMITING_REACTANTS, {
  cardNumbers: { numbers: [84], reason: 'the TI-84 is a name' },
})

const mix = (id: string, unit: Mix['unit'], one: string, two: string): Mix => ({ r: reaction(id), unit, given: [one, two] })

describe('lr.limiting, by hand', () => {
  const draft = (m: Mix, product: string) => limitingDraft(m, speciesIn(m.r, product))
  it('28.0 g N₂ and 5.05 g H₂', () =>
    expectDraft(draft(mix('c.nh3', 'g', '28.0', '5.05'), 'NH3'), { a: '2.00', b: '1.67', c: 'H2', d: '28.4' }, {
      a: { sto_ratio_flipped: '0.500' },
      b: { sto_ratio_flipped: '3.75' },
      c: { lr_limit_by_moles: 'N2' },
      // From the nitrogen 34.055 g, from both 62.455 g: a 5 next, so they stand in `moreTraps`.
      d: { mo_stopped_at_moles: '1.67' },
    }))
  it('5.40 g Al and 14.6 g Cl₂', () =>
    expectDraft(draft(mix('c.alcl3', 'g', '5.40', '14.6'), 'AlCl3'), { a: '0.200', b: '0.137', c: 'Cl2', d: '18.3' }, {
      b: { sto_ratio_flipped: '0.309' },
      c: { lr_limit_by_grams: 'Al' },
      d: { lr_excess_used: '26.7', lr_yields_added: '45.0' },
    }))
  it('0.820 mol Al and 0.510 mol O₂', () =>
    expectDraft(draft(mix('c.al2o3', 'mol', '0.820', '0.510'), 'Al2O3'), { a: '0.410', b: '0.340', c: 'O2', d: '34.7' }, {
      a: { sto_ratio_flipped: '1.64' },
      b: { sto_ratio_flipped: '0.765' },
      c: { lr_limit_larger: 'Al' },
      d: { lr_excess_used: '41.8', lr_yields_added: '76.5' },
    }))
  it('9.81 g Zn and 7.66 g HCl', () =>
    expectDraft(draft(mix('s.zn.hcl', 'g', '9.81', '7.66'), 'H2'), { a: '0.150', b: '0.105', c: 'HCl', d: '0.212' }, {
      b: { sto_ratio_flipped: '0.420' },
      c: { lr_limit_by_moles: 'Zn' },
      d: { lr_excess_used: '0.303', lr_yields_added: '0.515' },
    }))
  it('shows the two side by side only after she has said which one runs out', () => {
    const d = draft(mix('c.nh3', 'g', '28.0', '5.05'), 'NH3')
    expect(d.figures).toBeUndefined()
    expect(d.parts.map((p) => p.figureAfter?.kind)).toEqual([undefined, undefined, 'table', undefined])
    expect(d.parts[2]!.figureAfter).toMatchObject({
      spec: { rows: [['There is', '0.999', '2.50'], ['Needed to use up the other', '0.833', '3.00'], ['Could make, of NH₃', '2.00', '1.67']] },
    })
  })
})

describe('lr.excess, by hand', () => {
  it('28.0 g N₂ and 4.04 g H₂', () =>
    expectDraft(excessDraft(mix('c.nh3', 'g', '28.0', '4.04')), { a: 'H2', b: '18.7', c: '9.3' }, {
      a: { lr_limit_by_moles: 'N2' },
      b: { sto_ratio_flipped: '168', sto_ratio_left_out: '56.0' },
      c: { lr_used_not_left: '19', lr_subtract_limiting: '24' },
    }))
  it('5.40 g Al and 14.2 g Cl₂', () =>
    expectDraft(excessDraft(mix('c.alcl3', 'g', '5.40', '14.2')), { a: 'Cl2', b: '3.60', c: '1.80' }, {
      a: { lr_limit_by_grams: 'Al' },
      // The ratio upside down is 8.105 g here, again with a 5 next.
      b: { sto_ratio_left_out: '5.40' },
      c: { lr_used_not_left: '3.60' },
    }))
  it('0.820 mol Al and 0.540 mol O₂', () =>
    expectDraft(excessDraft(mix('c.al2o3', 'mol', '0.820', '0.540')), { a: 'O2', b: '0.720', c: '0.100' }, {
      a: { lr_limit_larger: 'Al' },
      b: { sto_ratio_flipped: '0.405', sto_ratio_left_out: '0.540' },
      c: { lr_used_not_left: '0.720', lr_subtract_limiting: '0.280' },
    }))
  it('8.82 g C₃H₈ and 48.0 g O₂', () =>
    expectDraft(excessDraft(mix('b.c3h8', 'g', '8.82', '48.0')), { a: 'C3H8', b: '32.0', c: '16.0' }, {
      a: { lr_limit_larger: 'O2' },
      b: { sto_ratio_flipped: '1.28', sto_ratio_left_out: '6.40' },
      c: { lr_used_not_left: '32.0', lr_subtract_limiting: '39.2' },
    }))
  it('names the used amount as she wrote it a moment ago, too', () => {
    const c = excessDraft(mix('c.nh3', 'g', '28.0', '4.04')).parts[2]!
    expect(gradePart(c, { c: '18.7' })).toMatchObject({ verdict: 'mistake', mistake: 'lr_used_not_left' })
  })
})

describe('lr.yield, by hand', () => {
  const draft = (id: string, given: string, have: string, want: string, told: Told) => {
    const r = reaction(id)
    return yieldDraft({ r, given, from: 'g', have: speciesIn(r, have), to: 'g', want: speciesIn(r, want) }, told)
  }
  it('25.0 g CaCO₃, 12.7 g CaO', () =>
    expectDraft(draft('d.caco3', '25.0', 'CaCO3', 'CaO', { collected: '12.7' }), { a: '14.0', b: '90.7' }, { a: { mo_stopped_at_moles: '0.250' }, b: { lr_yield_inverted: '110.', lr_yield_of_reactant: '50.8' } }))
  it('8.09 g Al, 34.2 g AlCl₃', () =>
    expectDraft(draft('c.alcl3', '8.09', 'Al', 'AlCl3', { collected: '34.2' }), { a: '40.0', b: '85.5' }, { a: { mo_stopped_at_moles: '0.300' }, b: { lr_yield_inverted: '117', lr_yield_of_reactant: '423' } }))
  it('35.0 g N₂, 36.2 g NH₃', () =>
    expectDraft(draft('c.nh3', '35.0', 'N2', 'NH3', { collected: '36.2' }), { a: '42.6', b: '85.0' }, {
      a: { mo_stopped_at_moles: '2.50', sto_ratio_flipped: '10.6', sto_ratio_left_out: '21.3', sto_grams_in_ratio: '70.0' },
      // 117.5 % upside down: a 5 next, so it stands in `moreTraps`.
      b: { lr_yield_of_reactant: '103' },
    }))
  it('4.86 g Mg at 92.4%', () =>
    expectDraft(draft('c.mgo', '4.86', 'Mg', 'MgO', { percent: '92.4' }), { a: '8.06', b: '7.45' }, { a: { mo_stopped_at_moles: '0.200' }, b: { lr_theory_not_actual: '8.06', lr_yield_inverted: '8.72', at_percent_not_decimal: '745', lr_yield_of_reactant: '4.49' } }))
  it('3.05 g NaOH at 64.9%: the theoretical yield again, and the percent of the NaOH, are both 1.98 g', () => {
    // 3.05 ÷ 40.00 ÷ 3 × 78.01 = 1.983 g of Al(OH)3, and 3.05 × 0.649 = 1.979 g
    const d = draft('x.aloh3', '3.05', 'NaOH', 'Al(OH)3', { percent: '64.9' })
    expectDraft(d, { a: '1.98', b: '1.29' }, { b: { lr_theory_not_actual: '1.98' } })
    expect(gradePart(d.parts[1]!, { b: '1.98' })).toMatchObject({ witness: 'That number comes from giving the theoretical yield once more, or from taking the percent of the NaOH at the start. Check both steps.' })
  })
})

// --- solved again from the printed words, with plain Math and none of the lesson's code ------------------------------

type Amount = [number, 'g' | 'mol' | 'L', string]
const molesOf = ([n, unit, f]: Amount): number => (unit === 'mol' ? n : n / grams(f))

/** How many times the whole equation can run on this amount: the reactant with the smaller number runs out. */
const runs = (eq: Eq, a: Amount): number => molesOf(a) / eq.get(a[2])!

function read(p: PartsAnswer): { eq: Eq; found: Amount[] } {
  return { eq: equationOf(plain(p.display![0]!)), found: amounts(plain(p.prompt)) }
}

/** What the spec promises: one reactant is 55 to 85 % of what it takes. */
function expectShare(eq: Eq, found: readonly Amount[]): void {
  const [x, y] = found.map((a) => runs(eq, a)) as [number, number]
  expect(Math.min(x, y) / Math.max(x, y)).toBeGreaterThanOrEqual(0.5499)
  expect(Math.min(x, y) / Math.max(x, y)).toBeLessThanOrEqual(0.8501)
}

solveAgain(LIMITING_REACTANTS, 'lr.limiting', (p) => {
  const { eq, found } = read(p)
  const [one, two] = found as [Amount, Amount]
  const product = /How much (\S+) forms\?/.exec(plain(p.prompt))![1]!
  const each = eq.get(product)!
  const least = Math.min(runs(eq, one), runs(eq, two))
  expectShare(eq, found)
  expectSingleAtomNamed(p.parts[3]!, least * each * grams(product), null, product)
  return { a: runs(eq, one) * each, b: runs(eq, two) * each, c: least === runs(eq, one) ? one[2] : two[2], d: least * each * grams(product) }
})

solveAgain(LIMITING_REACTANTS, 'lr.excess', (p) => {
  const { eq, found } = read(p)
  const [out, left] = (found as [Amount, Amount]).sort((x, y) => runs(eq, x) - runs(eq, y)) as [Amount, Amount]
  const used = runs(eq, out) * eq.get(left[2])! * (left[1] === 'g' ? grams(left[2]) : 1)
  expectShare(eq, found)
  expect(left[0] - used).toBeGreaterThan(left[0] * 0.1)
  if (left[1] === 'g') expectSingleAtomNamed(p.parts[1]!, used, out[2], left[2])
  // Her answer to b typed once more: the slip this question is about, so it has its name on every problem.
  expect(gradePart(p.parts[2]!, { c: String(p.parts[1]!.answer) }), p.prompt).toMatchObject({ verdict: 'mistake', mistake: 'lr_used_not_left' })
  return { a: out[2], b: used, c: left[0] - used }
})

solveAgain(LIMITING_REACTANTS, 'lr.yield', (p) => {
  const { eq, found } = read(p)
  const product = /theoretical yield of (\S+), in grams/.exec(plain(p.parts[0]!.ask!))![1]!
  const theory = runs(eq, found[0]!) * eq.get(product)! * grams(product)
  const percent = /is ([\d.]+)%/.exec(p.prompt)
  const [, , have] = found[0]!
  expectSingleAtomNamed(p.parts[0]!, theory, have, product)
  if (percent) expect(gradePart(p.parts[1]!, { b: String(p.parts[0]!.answer) }), p.prompt).toMatchObject({ verdict: 'mistake', mistake: 'lr_theory_not_actual' })
  // Too little oxygen burns a fuel to other products than the printed ones.
  if ([...eq.keys()].some((f) => /^C\d*H\d+$/.test(f))) expect(have, p.prompt).toMatch(/^C\d*H/)
  // From 55 to 96 percent, of something that can be weighed.
  const share = percent ? Number(percent[1]) : (found[1]![0] / theory) * 100
  expect(share).toBeGreaterThan(54.9)
  expect(share).toBeLessThan(96.1)
  expect(plain(p.display![0]!)).not.toContain(`${product}(aq)`)
  return { a: theory, b: percent ? (theory * Number(percent[1])) / 100 : (found[1]![0] / theory) * 100 }
})

// --- no short cut leads to the limiting reactant ----------------------------------------------------------------------

// Settled by the seed, so the flasks alone will do, and there can be many of them.
it.each(['g', 'mol'] as const)('in %s, which one runs out is a fair coin, mostly the bigger number, and not nearly always the bigger coefficient', (unit) => {
  const seen = Array.from({ length: 1000 }, (_, i) => {
    const seed = i + 1
    const rng = makeRng(seed)
    let m: Mix | null = null
    while (!m) m = drawMix(rng, seed, unit)
    const eq = equationOf(plain(equationLine(m.r)))
    const [one, two] = sidesOf(m).map(({ s, given }): Amount => [Number(given), unit, s.formula]) as [Amount, Amount]
    const first = runs(eq, one) < runs(eq, two)
    const bigger = first === one[0] > two[0]
    expect({ first, bigger }).toEqual(plannedFor(seed))
    const [out, left] = (first ? [one, two] : [two, one]).map((a) => eq.get(a[2])!) as [number, number]
    return { first, bigger, more: Math.sign(out - left) }
  })
  const part = (key: 'first' | 'bigger') => seen.filter((s) => s[key]).length / seen.length
  expect(part('first')).toBeGreaterThan(0.45)
  expect(part('first')).toBeLessThan(0.55)
  expect(part('bigger')).toBeGreaterThanOrEqual(0.6)
  const uneven = seen.filter((s) => s.more !== 0)
  expect(uneven.length).toBeGreaterThan(300)
  expect(uneven.filter((s) => s.more > 0).length / uneven.length).toBeLessThan(0.69)
})

it('percent yields come from 53 reactions', () => expect(YIELD_POOL.length).toBe(53))
