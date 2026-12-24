/** Neutralization, titration and buffers: the kit's standard tests, the cases worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { gradePart, trapEntries } from '@/content/parts/grade'
import { expectDraft, lessonContract, readPlain, solveAgain, sweep } from '@/content/parts/testing'
import type { Part, PartsAnswer, PartsDraft } from '@/content/parts/types'
import { makeRng, mixSeed } from '@/content/rng'
import { TITRATION } from '.'
import { CURVE, curveDraft, equivalence, pHAfter, type Titration } from './curve'
import { NEUTRALIZE, neutralizeDraft } from './neutralize'
import { SALT, saltDraft } from './salt'
import { SOLVE, solveDraft, type Run } from './solve'
import { ACIDS, BASES, equationOf, neutral } from './write'

lessonContract(TITRATION, {
  repeats: {
    'tn.neutralize/b': { max: 0.45, reason: 'an acid gives one to three H⁺ and a base one to three OH⁻, so there are six sets of coefficients' },
    'tn.salt/a': { max: 0.72, reason: 'the salt never has two weak parents, so with three results about equally often each parent is strong in two of three' },
    'tn.salt/b': { max: 0.72, reason: 'the same as for the acid' },
    'tn.curve/b': { max: 0.5, reason: 'every strong acid with a strong base is at 7 there: that is chemistry, and more than half of the curves are of weak acids' },
    'tn.curve/d': { max: 0.45, reason: 'half of a strong acid is gone at a pH of 1.3 to 1.6, whatever the volumes are' },
  },
  cardNumbers: { numbers: [17.7, 0.77, 16.93], reason: 'the reserved readings of a buret, 0.77 mL and 17.70 mL, and their difference' },
})

const partOf = (draft: Pick<PartsDraft, 'parts'>, id: string): Part => draft.parts.find((p) => p.id === id)!
const says = (draft: PartsDraft, id: string, typed: string) => {
  const g = gradePart(partOf(draft, id), { [id]: typed })
  return g.verdict === 'mistake' ? g.mistake : g.verdict
}
const SEEDS = 30

describe('tn.neutralize, by hand', () => {
  it.each([
    ['H2SO4', 'NaOH', 0.3, 'Na2SO4', '1; 2; 1; 2', '0.60', '0.30', '0.15'],
    ['HCl', 'Ba(OH)2', 0.5, 'BaCl2', '2; 1; 1; 2', '0.25', '0.50', '1.0'],
    ['H3PO4', 'KOH', 0.2, 'K3PO4', '1; 3; 1; 3', '0.60', '0.20', '0.067'],
    ['H3PO4', 'Ca(OH)2', 0.4, 'Ca3(PO4)2', '2; 3; 1; 6', '0.60', '0.40', '0.27'],
  ])('%s and %s, %d mol', (acid, base, moles, salt, coefficients, answer, ignored, flipped) => {
    const draft = neutralizeDraft(acid, base, moles)
    const [a, b] = coefficients.split('; ')
    expectDraft(draft, { a: salt, b: coefficients, c: answer }, { b: { tn_ratio_ignored: '1; 1; 1; 1', tn_ratio_flipped: `${b}; ${a}; 1; 9`, rx_not_lowest: coefficients.split('; ').map((n) => 2 * Number(n)).join('; ') }, c: { tn_ratio_ignored: ignored, tn_ratio_flipped: flipped } })
  })
  it('names what is wrong with the formula of the salt', () => {
    const sulfate = neutralizeDraft('H2SO4', 'NaOH', 0.3)
    expectDraft(sulfate, {}, { a: { tn_proton_left: 'NaHSO4', nm_charges_unbalanced: 'NaSO4', nm_anion_first: 'SO4Na2', nm_polyatomic_formula_wrong: 'Na2SO3' }, b: { tn_water_count: '1; 2; 1; 1' } })
    expect(says(sulfate, 'a', 'Na₂SO₄')).toBe('correct')
    expect(says(sulfate, 'a', 'na2so4')).toBe('invalid')
    expect(says(sulfate, 'a', 'sodium sulfate')).toBe('invalid')
    expectDraft(neutralizeDraft('H3PO4', 'Ca(OH)2', 0.4), {}, { a: { tn_proton_left: 'CaHPO4', nm_charges_unbalanced: 'CaPO4', nm_crisscross_reversed: 'Ca2(PO4)3', nm_parentheses_missing: 'Ca3PO42' } })
  })
  it('both products are not a formula of the salt, and the message says so', () => {
    const phosphate = neutralizeDraft('H3PO4', 'NaOH', 0.2)
    for (const typed of ['Na3PO4 + 3H2O', 'Na3PO4 + H2O', 'Na3PO4+3 H2O', 'Na₃PO₄ + 3H₂O', '3H2O + Na3PO4', 'Na3PO4 and 3H2O', 'Na3PO4, H2O', 'Na3PO4 + 3HOH', 'NaPO4 + H2O']) {
      const g = gradePart(partOf(phosphate, 'a'), { a: typed })
      expect(g.verdict, typed).toBe('invalid')
      expect(g.message, typed).toBe('Write only the salt here. The water comes in the next part.')
    }
    expect(says(phosphate, 'a', 'Na3PO4')).toBe('correct')
    expect(says(phosphate, 'a', 'Na2HPO4')).toBe('tn_proton_left')
  })
  it('takes an acetate either way around', () => {
    const potassium = neutralizeDraft('CH3COOH', 'Mg(OH)2', 0.4)
    for (const typed of ['Mg(CH3COO)2', '(CH3COO)2Mg', 'Mg(C2H3O2)2', '(CH₃COO)₂Mg']) expect(says(potassium, 'a', typed), typed).toBe('correct')
    expect(says(potassium, 'a', 'CH3COOMg')).not.toBe('correct')
    expect(says(neutralizeDraft('CH3COOH', 'Al(OH)3', 0.3), 'a', '(CH3COO)3Al')).toBe('correct')
  })
  it('every pair balances, and the ones that react one to one are never drawn', () => {
    for (const acid of ACIDS)
      for (const base of BASES) {
        const n = neutral(acid.formula, base.formula)
        expect(leftOver(equationOf(n)), equationOf(n)).toEqual([])
      }
    for (const { draft } of sweep(TITRATION, NEUTRALIZE, 150).seen) expect(draft.params!.variant).not.toBe('1:1')
  })
})

describe('tn.solve, by hand', () => {
  const run = (unknown: string, sample: number, standard: string, molarity: number, start: number, end: number): Run => ({ unknown, sample, standard, molarity, start, end })
  it('25.0 mL of HCl with 0.100 M NaOH', () => {
    const draft = solveDraft(run('HCl', 25, 'NaOH', 0.1, 50, 3200))
    expect(draft.parts.map((p) => p.label)).toEqual(['Moles of NaOH', 'Molarity of HCl'])
    expectDraft(draft, { a: '3.15e-3', b: '0.126' }, { a: { tn_final_reading: '3.20e-3', tn_milliliters: '3.15', tn_wrong_volume: '2.50e-3' }, b: { tn_wrong_volume: '0.100' } })
  })
  it.each([
    [run('H2SO4', 20, 'NaOH', 0.15, 140, 3340), { a: '4.80e-3', b: '2.40e-3', c: '0.120' }, { a: { tn_final_reading: '5.01e-3', tn_milliliters: '4.80' }, b: { tn_ratio_ignored: '4.80e-3', tn_ratio_flipped: '9.60e-3' }, c: { tn_wrong_volume: '0.0750', tn_ratio_ignored: '0.240', tn_milliliters: '1.20e-4' } }],
    [run('Ca(OH)2', 30, 'HCl', 0.1, 220, 2020), { a: '1.80e-3', b: '9.00e-4', c: '0.0300' }, { a: { tn_final_reading: '2.02e-3', tn_milliliters: '1.80' }, b: { tn_ratio_ignored: '1.80e-3', tn_ratio_flipped: '3.60e-3' }, c: { tn_wrong_volume: '0.0500' } }],
    [run('H3PO4', 15, 'NaOH', 0.2, 80, 2780), { a: '5.40e-3', b: '1.80e-3', c: '0.120' }, { a: { tn_final_reading: '5.56e-3', tn_milliliters: '5.40' }, b: { tn_ratio_ignored: '5.40e-3', tn_ratio_flipped: '1.62e-2' }, c: { tn_wrong_volume: '0.0667' } }],
  ] as const)('$unknown with $standard', (r, answers, slips) => expectDraft(solveDraft(r), answers, slips))
  it('stays on the scale of a buret and within what water can hold, with every kind of ratio', () => {
    const { seen } = sweep(TITRATION, SOLVE, 150)
    const share = (test: (v: string) => boolean) => seen.filter((s) => test(String(s.draft.params!.variant))).length / 150
    expect(Math.abs(share((v) => v.endsWith('1:1')) - 0.35)).toBeLessThan(0.12)
    expect(Math.abs(share((v) => v.startsWith('base')) - 0.3)).toBeLessThan(0.12)
    expect(share((v) => v.endsWith('1:3'))).toBeGreaterThan(0.09)
    for (const { draft, answer } of seen) {
      expect(Number(draft.params!.end)).toBeLessThanOrEqual(5000)
      expect(answer.countAfter).toBe('a')
      if (draft.params!.unknown === 'Ba(OH)2') expect((draft.parts.at(-1) as { value: number }).value).toBeLessThanOrEqual(0.2)
    }
  })
})

describe('tn.salt, by hand', () => {
  it.each([
    ['Na^+', 'F^-', 'weak acid', 'strong base', 'basic', 'HF', 'acidic'],
    ['NH4^+', 'Cl^-', 'strong acid', 'weak base', 'acidic', 'NH3', 'basic'],
    ['Na^+', 'CH3COO^-', 'weak acid', 'strong base', 'basic', 'CH3COOH', 'acidic'],
  ])('%s with %s', (cation, anion, acid, base, result, partner, backwards) => {
    const strong = cation === 'NH4^+' ? 'HCl' : 'NaOH'
    expectDraft(saltDraft(cation, anion, 0.2, ['HCN', partner, strong]), { a: acid, b: base, c: result, d: partner }, { c: { tn_salt_always_neutral: 'neutral', tn_salt_backwards: backwards }, d: { tn_buffer_strong: strong, tn_buffer_wrong_partner: 'HCN' } })
  })
  it('KNO₃', () => {
    expectDraft(saltDraft('K^+', 'NO3^-', 0.2, ['HNO3', 'HF', 'NH3']), { a: 'strong acid', b: 'strong base', c: 'neutral', d: 'none' }, { d: { tn_buffer_strong: 'HNO3', tn_buffer_wrong_partner: 'NH3' } })
  })
  it('KNO₂, when its own acid is not on the list', () => {
    const draft = saltDraft('K^+', 'NO2^-', 0.2, ['HCN', 'KOH', 'NH3'])
    expectDraft(draft, { a: 'weak acid', b: 'strong base', c: 'basic', d: 'none' }, { d: { tn_buffer_strong: 'KOH', tn_buffer_wrong_partner: 'HCN' } })
    expect(partOf(draft, 'd').reveal!.join(' ')).toContain('HNO₂ is not among the three')
  })
  it('the note after the backwards choice does not name the other result', () => {
    for (const [cation, anion, typed] of [['K^+', 'NO2^-', 'acidic'], ['NH4^+', 'Cl^-', 'basic']] as const) {
      const g = gradePart(partOf(saltDraft(cation, anion, 0.2, ['HCN', 'KOH', 'NH3']), 'c'), { c: typed })
      expect(g.verdict).toBe('mistake')
      expect(g.message).not.toMatch(/other way|opposite|acidic|basic/i)
    }
  })
  it('offers no substance that would make the buffer after all, and gives each result its share', () => {
    // How strongly each weak acid holds on to its H⁺ (pKa).
    const HOLDS: Record<string, number> = { HF: 3.2, HNO2: 3.3, CH3COOH: 4.8, HCN: 9.3 }
    const { seen } = sweep(TITRATION, SALT, 150)
    for (const { draft } of seen) {
      const own = { 'F^-': 'HF', 'CN^-': 'HCN', 'NO2^-': 'HNO2', 'CH3COO^-': 'CH3COOH' }[String(draft.params!.anion)]
      const offered = (partOf(draft, 'd') as { choices: { id: string }[] }).choices.map((c) => c.id)
      if (own) for (const f of offered) if (f in HOLDS && f !== own) expect(HOLDS[f]! - HOLDS[own]!, `${own}, ${f}`).toBeGreaterThan(3)
      if (own) expect(offered.some((f) => ['HCl', 'HBr', 'HI', 'HNO3', 'HClO4'].includes(f))).toBe(false)
      if (draft.params!.cation === 'NH4^+') expect(offered.some((f) => f.includes('OH') && f !== 'CH3COOH')).toBe(false)
    }
    for (const v of ['acidic', 'basic', 'neutral']) expect(Math.abs(seen.filter((s) => s.draft.params!.variant === v).length / 150 - 0.33), v).toBeLessThan(0.15)
  })
})

describe('tn.curve, by hand', () => {
  // Drawn once for all the tests that look at many curves.
  let drawn: ReturnType<typeof sweep>['seen'] | null = null
  const curves = () => (drawn ??= sweep(TITRATION, CURVE, 60).seen)
  const one: Titration = { ka: 1.8e-5, volume: 25, base: 0.1 }
  const two: Titration = { ka: null, volume: 20, base: 0.1 }
  const three: Titration = { ka: 6.3e-5, volume: 30, base: 0.15 }
  const four: Titration = { ka: 3e-8, volume: 40, base: 0.2 }
  it.each([
    [one, 25, 4.7, 8.7],
    [two, 20, 1.5, 7],
    [three, 20, 4.2, 8.5],
    [four, 20, 7.5, 10.2],
  ])('%o', (t, ve, half, end) => {
    expect(equivalence(t)).toBe(ve)
    expect(pHAfter(t, ve / 2)).toBeCloseTo(half, 0.9)
    expect(Math.abs(pHAfter(t, ve / 2) - half)).toBeLessThan(0.051)
    expect(Math.abs(pHAfter(t, ve) - end)).toBeLessThan(0.051)
  })
  it('25.0 mL of a weak acid', () => {
    const draft = curveDraft(one, ['mr', 'pp', 'bb', 'ay'])
    expectDraft(draft, { a: '25', b: '9', c: 'weak', d: '4.7', e: 'pp' }, { a: { tn_half_for_full: '12.5' }, b: { tn_seven_always: '7' }, c: { tn_curve_strength: 'strong' }, d: { tn_half_for_full: '8.7', tn_half_the_ph: '4.4' }, e: { tn_indicator_at_seven: 'bb', tn_indicator_outside: 'mr,pp,bb' } })
    expect(says(draft, 'b', '8.7')).toBe('correct')
    expect(says(draft, 'e', 'mr')).toBe('tn_indicator_outside')
  })
  it('two indicators can be right for a weak acid, and the note names the ones that are not', () => {
    const e = partOf(curveDraft(one, ['tb', 'mr', 'ay', 'pp']), 'e')
    expect(e.answer).toEqual(['tb', 'pp'])
    const note = (typed: string) => gradePart(e, { e: typed }).message
    expect(note('tb,mr,pp')).toMatch(/^Methyl red has finished its change before the equivalence point\. /)
    expect(note('ay,pp')).toMatch(/^Alizarin yellow starts to change only after the equivalence point\. /)
    expect(note('mr,ay')).toMatch(/^Methyl red has finished .* Alizarin yellow starts /)
    expect(note('mr,ay')).not.toMatch(/[Tt]hymol|[Pp]henolphthalein/)
  })
  it('20.0 mL of a strong acid', () => {
    const draft = curveDraft({ ...two, base: 0.08 }, ['pp', 'mr', 'ay', 'bb'])
    expectDraft(draft, { a: '25', b: '7', c: 'strong', d: '1.5', e: 'pp,mr,bb' }, { a: { tn_half_for_full: '12.5', tn_acid_volume: '20' }, c: { tn_curve_strength: 'weak' }, d: { tn_half_for_full: '7', tn_half_the_ph: '3.5', tn_start_for_half: '1.0' }, e: { tn_indicator_at_seven: 'pp', tn_indicator_outside: 'pp,mr,ay,bb' } })
    expect(says(draft, 'e', 'bb')).toBe('tn_indicator_at_seven')
    expect(says(draft, 'd', '1')).toBe('tn_start_for_half')
    expectDraft(curveDraft(two, ['mr', 'bb', 'pp', 'cv']), { a: '20', b: '7', c: 'strong', d: '1.5', e: 'mr,bb,pp' })
  })
  it('never draws the third or the fourth case: a pH near a half, or past the indicators', () => {
    for (const { draft, answer } of curves()) {
      const pH = (partOf(draft, 'b') as { value: number }).value
      expect(Math.abs((pH % 1) - 0.5)).toBeGreaterThanOrEqual(0.15)
      expect(pH).toBeLessThan(9.4)
      expect(chartOf(answer).x.max).toBeLessThanOrEqual(50)
    }
  })
  it('half of the pH at Q and the pH at the start are never taken for the pH at P, and have their names', () => {
    for (const { seed, draft, answer } of curves()) {
      const points = chartOf(answer).series[0]!.points
      const atQ = (partOf(draft, 'b') as { value: number }).value
      for (const read of [atQ, Number(atQ.toFixed(1))]) expect(says(draft, 'd', (read / 2).toFixed(1)), `seed ${seed}: half of ${read}`).toBe('tn_half_the_ph')
      expect(says(draft, 'd', points[0]![1].toFixed(1)), `seed ${seed}: the start`).toBe('tn_start_for_half')
      if (draft.params!.variant === 'strong') for (const typed of ['1', '1.0']) expect(says(draft, 'd', typed), `seed ${seed}: ${typed}`).toBe('tn_start_for_half')
      const atP = (partOf(draft, 'd') as { value: number }).value
      for (const typed of [atP - 0.15, atP + 0.15]) expect(says(draft, 'd', typed.toFixed(2)), `seed ${seed}: ${typed}`).toBe('correct')
    }
  })
  it('a rough reading is not called half of the pH', () => {
    // Ka 2.0 × 10⁻⁶: P lies at 5.7, and half of the pH at Q is 4.65.
    const draft = curveDraft({ ka: 2e-6, volume: 25, base: 0.25 }, ['mr', 'pp', 'bb', 'ay'])
    for (const typed of ['5', '5.0', '6.2']) expect(says(draft, 'd', typed), typed).toBe('wrong')
    expect(says(draft, 'd', '4.6')).toBe('tn_half_the_ph')
  })
  it('the note on the kind of acid fits the choice she made', () => {
    const c = (t: Titration, typed: string) => gradePart(partOf(curveDraft(t, ['mr', 'pp', 'bb', 'ay']), 'c'), { c: typed }).message
    expect(c(two, 'weak')).toMatch(/^You called it weak\./)
    expect(c(two, 'weak')).not.toMatch(/jump/)
    expect(c(one, 'strong')).toMatch(/^You called it strong\./)
  })
  it('no rule that looks only at the list of indicators settles the last part', () => {
    interface Row { ask: string; list: { id: string; from: number; to: number }[]; right: string[] }
    // Straight from the draw: the gate does not look at which indicators are on the list, and this is much faster.
    const drafts = Array.from({ length: 600 }, (_, seed) => CURVE.draw(makeRng(mixSeed(seed, 77)), seed)).filter((d) => d !== null)
    expect(drafts.length).toBeGreaterThan(300)
    const rows = drafts.map(({ parts }): Row => {
      const e = parts[4] as { ask?: string; answer: string | string[]; choices: { id: string; text: string }[] }
      return { ask: e.ask!, list: e.choices.map((c) => { const [from, to] = /\(([\d.]+) to ([\d.]+)\)/.exec(c.text)!.slice(1).map(Number) as [number, number]; return { id: c.id, from, to } }), right: [e.answer].flat() }
    })
    const share = (some: readonly Row[], pick: (r: Row) => string[]) => some.filter((r) => [...pick(r)].sort().join() === [...r.right].sort().join()).length / some.length
    const within = (lo: number, hi: number) => (r: Row) => r.list.filter((x) => x.from >= lo && x.to <= hi).map((x) => x.id)
    const byRange = (r: Row) => [...r.list].sort((x, y) => x.from - y.from).map((x) => x.id)
    const RULES: Record<string, (r: Row) => string[]> = {
      'the fixed rule of the check': (r) => (/too early/.test(r.ask) ? byRange(r).slice(0, 1) : /best/.test(r.ask) ? within(8, 10)(r) : within(4, 10)(r)),
      'all of the middle': within(4, 10),
      'only above seven': within(7, 10),
      'around seven': (r) => r.list.filter((x) => x.from <= 7 && x.to >= 7).map((x) => x.id),
      'the lowest': (r) => byRange(r).slice(0, 1),
      'the highest': (r) => byRange(r).slice(-1),
      'the middle two': (r) => byRange(r).slice(1, 3),
      'all but the lowest': (r) => byRange(r).slice(1),
      'all but the highest': (r) => byRange(r).slice(0, -1),
    }
    for (const [name, pick] of Object.entries(RULES)) expect(share(rows, pick), name).toBeLessThan(0.65)
    // The same among all problems that offer one certain indicator: none of them betrays the kind of acid.
    for (const id of new Set(rows.flatMap((r) => r.list.map((x) => x.id)))) {
      const some = rows.filter((r) => r.list.some((x) => x.id === id))
      if (some.length >= 40) for (const pick of [within(4, 10), within(7, 10)]) expect(share(some, pick), id).toBeLessThan(0.72)
    }
  })
  it('an indicator that is right changes within a hair of the equivalence point, and a wrong one needs far more or less base', () => {
    for (const { seed, draft, answer } of curves()) {
      const { ka, volume, base } = draft.params as { ka: number; volume: number; base: number }
      const t: Titration = { ka: ka || null, volume, base }
      const ve = equivalence(t)
      const volumeAt = (pH: number) => {
        let [lo, hi] = [0, 20 * ve]
        for (let i = 0; i < 50; i++) if (pHAfter(t, (lo + hi) / 2) < pH) lo = (lo + hi) / 2; else hi = (lo + hi) / 2
        return lo
      }
      const e = answer.parts[4] as { answer: string[]; choices: { id: string; text: string }[] }
      for (const c of e.choices) {
        const off = Math.max(.../\(([\d.]+) to ([\d.]+)\)/.exec(c.text)!.slice(1).map((pH) => Math.abs(volumeAt(Number(pH)) / ve - 1)))
        if (e.answer.includes(c.id)) expect(off, `seed ${seed} ${c.text}`).toBeLessThan(0.006)
        else expect(off, `seed ${seed} ${c.text}`).toBeGreaterThan(0.075)
      }
    }
  })
  it('the curve is steepest at the equivalence point, and the dots lie on it', () => {
    for (const { seed, answer } of curves()) {
      const { series, marks } = chartOf(answer)
      const points = series[0]!.points
      const [P, Q] = marks!.map((m) => m.at) as [readonly [number, number], readonly [number, number]]
      expect(points.length).toBeGreaterThanOrEqual(60)
      const steepest = points.slice(1).map((p, i) => ({ v: (p[0] + points[i]![0]) / 2, slope: (p[1] - points[i]![1]) / (p[0] - points[i]![0]) })).sort((a, b) => b.slope - a.slope)[0]!
      expect(Math.abs(steepest.v - Q[0]), `seed ${seed}`).toBeLessThan(0.05)
      expect(P[0] * 2).toBeCloseTo(Q[0], 3)
      for (let i = 1; i < points.length; i++) expect(points[i]![1]).toBeGreaterThan(points[i - 1]![1])
    }
  })
})

it('takes a right answer the way she writes it', () => {
  const solve = solveDraft({ unknown: 'HCl', standard: 'NaOH', sample: 25, molarity: 0.1, start: 50, end: 3200 })
  for (const typed of ['0.00315', '.00315', '3.15e-3', '3.15 x 10^-3', '0.00315 mol', '3.15*10^-3 mol']) expect(says(solve, 'a', typed), typed).toBe('correct')
  for (const typed of ['0.126', '0.126 M', '0.126 mol/L']) expect(says(solve, 'b', typed), typed).toBe('correct')
  const curve = curveDraft({ ka: 1.8e-5, volume: 25, base: 0.1 }, ['mr', 'pp', 'bb', 'ay'])
  for (const typed of ['25', '25 mL', '25.0', '25ml']) expect(says(curve, 'a', typed), typed).toBe('correct')
  for (const typed of ['9', '9.0', '8.7', '8.5']) expect(says(curve, 'b', typed), typed).toBe('correct')
  const salt = neutralizeDraft('H3PO4', 'Ca(OH)2', 0.4)
  expect(says(salt, 'a', 'Ca₃(PO₄)₂')).toBe('correct')
  for (const typed of ['0.60', '0.60 mol']) expect(says(salt, 'c', typed), typed).toBe('correct')
})

it('every slip of every template grades as itself', () => {
  for (const t of TITRATION.templates)
    for (const { seed, answer } of sweep(TITRATION, t, SEEDS).seen)
      for (const part of answer.parts)
        for (const trap of part.traps) {
          const grade = gradePart(part, trapEntries(part, trap))
          expect(grade.verdict === 'mistake' ? grade.mistake : grade.verdict, `${t.id} ${seed} ${part.id} ${trap.answer}`).toBe(trap.id)
        }
})

// --- solved again from the words, with plain Math and none of the lesson's own code ---------------------------------------

/** Atoms in a formula like "Ca3(PO4)2", for a flat line without subscripts. */
function atoms(formula: string): Record<string, number> {
  const out: Record<string, number> = {}
  const add = (text: string, times: number): void => {
    for (const m of text.matchAll(/\(([^()]*)\)(\d*)|([A-Z][a-z]?)(\d*)/g)) {
      if (m[1] !== undefined) add(m[1], times * Number(m[2] || 1))
      else out[m[3]!] = (out[m[3]!] ?? 0) + times * Number(m[4] || 1)
    }
  }
  add(formula, 1)
  return out
}
interface Term { n: number; formula: string }
const sidesOf = (line: string): [Term[], Term[]] =>
  readPlain(line).split('→').map((side) => side.split(' + ').map((t) => { const m = /^(\d*)(.+)$/.exec(t.trim())!; return { n: Number(m[1] || 1), formula: m[2]! } })) as [Term[], Term[]]
/** The elements that do not balance. */
function leftOver(line: string): string[] {
  const sum: Record<string, number> = {}
  sidesOf(line).forEach((side, i) => side.forEach(({ n, formula }) => Object.entries(atoms(formula)).forEach(([el, k]) => (sum[el] = (sum[el] ?? 0) + (i ? -1 : 1) * n * k))))
  return Object.keys(sum).filter((el) => sum[el] !== 0)
}
const chartOf = (p: Pick<PartsAnswer, 'figures'>) => {
  const figure = p.figures![0]!
  if (figure.kind !== 'chart' || figure.spec.kind !== 'line') throw new Error('no curve')
  return figure.spec
}

solveAgain(TITRATION, 'tn.neutralize', (p) => {
  const formulas = [...readPlain(p.prompt).matchAll(/, ([A-Z][A-Za-z0-9()]*)/g)].map((m) => m[1]!)
  const base = formulas.find((f) => /OH\)?\d*$/.test(f) && !f.startsWith('CH3'))!
  const acid = formulas.find((f) => f !== base)!
  const metal = base.slice(0, 2).replace('(', '').replace(/^KO$/, 'K')
  const plus = Number(/\)(\d)$/.exec(base)?.[1] ?? 1)
  const [rest, minus] = acid === 'CH3COOH' ? ['CH3COO', 1] : [acid.replace(/^H\d?/, ''), Number(/^H(\d)/.exec(acid)?.[1] ?? 1)]
  // The smallest numbers of the two ions whose charges cancel, and the smallest coefficients that balance the atoms.
  let [m, x] = [1, 1]
  while (m * plus !== x * minus) if (m * plus < x * minus) m++; else x++
  const group = /[A-Z].*[A-Z]/.test(rest) && x > 1 ? `(${rest})` : rest
  const salt = `${metal}${m > 1 ? m : ''}${group}${x > 1 ? x : ''}`
  let found: number[] | null = null
  for (let total = 4; !found; total++)
    for (let a = 1; a < total && !found; a++)
      for (let b = 1; a + b < total && !found; b++)
        for (let s = 1; a + b + s < total && !found; s++) {
          const w = total - a - b - s
          if (leftOver(`${a}${acid} + ${b}${base} → ${s}${salt} + ${w}H2O`).length === 0) found = [a, b, s, w]
        }
  const moles = Number(/for ([\d.]+) mol/.exec(readPlain(p.parts[2]!.ask!))![1])
  return { a: salt, b: found, c: (moles / found[0]!) * found[1]! }
})

solveAgain(TITRATION, 'tn.solve', (p) => {
  const text = readPlain(p.prompt)
  const [, molarity, standard] = /([\d.]+) M ([A-Z][A-Za-z0-9()]*)/.exec(text)!
  const volumes = [...text.matchAll(/([\d.]+) mL/g)].map((m) => Number(m[1]))
  const [sample, start, end] = volumes as [number, number, number]
  expect(volumes).toHaveLength(3)
  expect(leftOver(p.display![0]!)).toEqual([])
  const [left] = sidesOf(p.display![0]!)
  const known = left.find((t) => t.formula === standard)!
  const unknown = left.find((t) => t.formula !== standard)!
  expect(text).toContain(`, ${unknown.formula},`)
  // In millimoles: mL × mol/L.
  const mmol = (end - start) * Number(molarity)
  const theirs = (mmol / known.n) * unknown.n
  const c = theirs / sample
  return p.parts.length === 2 ? { a: mmol / 1000, b: c } : { a: mmol / 1000, b: theirs / 1000, c }
})

solveAgain(TITRATION, 'tn.salt', (p) => {
  const formula = /, ([A-Z][A-Za-z0-9()]*)[,. ]/.exec(readPlain(p.prompt))![1]!
  const [weakAnion] = Object.entries({ CH3COO: 'CH3COOH', NO2: 'HNO2', CN: 'HCN', F: 'HF' }).filter(([ion]) => new RegExp(`${ion}(?![a-zO])`).test(formula) && !(ion === 'F' && formula.includes('Fe')))
  const ammonium = formula.startsWith('NH4')
  const offered = (p.parts[3] as { choices: { id: string }[] }).choices.map((c) => c.id)
  const partner = ammonium ? 'NH3' : weakAnion?.[1]
  return {
    a: weakAnion ? 'weak acid' : 'strong acid',
    b: ammonium ? 'weak base' : 'strong base',
    c: weakAnion ? 'basic' : ammonium ? 'acidic' : 'neutral',
    d: partner && offered.includes(partner) ? partner : 'none',
  }
})

solveAgain(TITRATION, 'tn.curve', (p) => {
  const text = readPlain(p.prompt)
  const volume = Number(/([\d.]+) mL/.exec(text)![1])
  const base = Number(/([\d.]+) M NaOH/.exec(text)![1])
  // The words give the volume, the figure gives the rest: half of that volume, and the height of the curve at both.
  const ve = Math.round((volume * 0.1 * 1e6) / base) / 1e6
  const points = chartOf(p).series[0]!.points
  const height = (v: number) => points.find((q) => Math.abs(q[0] - v) < 1e-9)![1]
  const strong = height(0) < 1.01
  const last = p.parts[4]!
  const ranges = (last as { choices: { id: string; text: string }[] }).choices.map((c) => ({ id: c.id, range: /\(([\d.]+) to ([\d.]+)\)/.exec(c.text)!.slice(1).map(Number) as [number, number] }))
  // The steep part: where the last or the first half percent of the base makes the change.
  const near = (v: number) => points.reduce((best, q) => (Math.abs(q[0] - v) < Math.abs(best[0] - v) ? q : best))[1]
  const jump = [near(ve * 0.995), near(ve * 1.005)] as const
  const fits = ranges.filter(({ range: [from, to] }) => from >= jump[0] - 0.5 && to <= jump[1] + 0.5).map((r) => r.id)
  expect(fits.length).toBeGreaterThan(0)
  expect(fits.length).toBeLessThan(ranges.length)
  return { a: ve, b: String(height(ve)), c: strong ? 'strong' : 'weak', d: String(height(ve / 2)), e: fits.join(',') }
})
