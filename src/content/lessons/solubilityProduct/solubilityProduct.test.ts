/** Solubility equilibrium: the kit's standard tests, the cases worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { atomCounts, readFormulaText } from '@/content/chemistry/masses'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, readPlain, solveAgain } from '@/content/parts/testing'
import type { PartsAnswer, PartsDraft, PartsTemplate } from '@/content/parts/types'
import { makeRng } from '@/content/rng'
import { SOLUBILITY_PRODUCT } from '.'
import { kspDraft } from './ksp'
import { BROUGHT_BY, precipitateDraft } from './precipitate'
import { pure, solidOf, SOLIDS } from './solids'
import { helperFirst, SETS, SHARES, solubilityDraft, SOURCES } from './solubility'

lessonContract(SOLUBILITY_PRODUCT, {
  cardNumbers: { numbers: [4], reason: 'The rule itself holds it: (s)(2s)² = 4s³.' },
  repeats: {
    'ks.ksp/a': { max: 0.6, reason: 'There are only three pairs of exponents: 1 and 1, 1 and 2, 2 and 1.' },
    'ks.solubility/a': { max: 0.2, reason: 'The solubility in pure water has one value for each of the nine solids.' },
  },
})

const LONG = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.SWEEP === '1'
const part = (draft: PartsDraft, id: string) => draft.parts.find((p) => p.id === id)!
const slipsOf = (draft: PartsDraft, id: string) => part(draft, id).traps.map((t) => t.id)
/** What the kit says to an entry: "correct", "invalid" (a note), "wrong", or the name of the slip. */
const verdict = (draft: PartsDraft, id: string, typed: string) => {
  const grade = gradePart(part(draft, id), { [id]: typed })
  return grade.verdict === 'mistake' ? grade.mistake : grade.verdict
}

/** Raw draws without the kit's gate: cheap, and every problem she can meet is one of them. */
function draws(templateId: string, seeds = 200): { seed: number; draft: PartsDraft }[] {
  const template: PartsTemplate = SOLUBILITY_PRODUCT.templates.find((t) => t.id === templateId)!
  return Array.from({ length: seeds }, (_, i) => i + 1).flatMap((seed) => {
    const draft = template.draw(makeRng(seed), seed)
    return draft ? [{ seed, draft }] : []
  })
}

// --- worked by hand -----------------------------------------------------------------------------------------------------

it('every solid is its ions, with no charge left over', () => {
  for (const s of SOLIDS) {
    expect(s.m * readFormulaText(s.cation).charge + s.x * readFormulaText(s.anion).charge, s.formula).toBe(0)
    const atoms = new Map<string, number>()
    for (const [ion, n] of [[s.cation, s.m], [s.anion, s.x]] as const) for (const [e, k] of atomCounts(ion)) atoms.set(e, (atoms.get(e) ?? 0) + k * n)
    expect([...atoms].sort(), s.formula).toEqual([...atomCounts(s.formula)].sort())
  }
  expect(SOLIDS.map((s) => s.name)).toEqual(['silver chloride', 'silver bromide', 'barium sulfate', 'strontium sulfate', 'lead(II) sulfate', 'calcium carbonate', 'calcium fluoride', 'lead(II) iodide', 'lead(II) chloride', 'magnesium hydroxide', 'silver chromate'])
})

describe('ks.ksp, by hand', () => {
  const make = (formula: string, s: number) => kspDraft(solidOf(formula), s)
  it('BaSO₄, 1.1 × 10⁻⁵', () => {
    const draft = make('BaSO4', 1.1e-5)
    expectDraft(draft, { a: '1; 1', b: '1.2 x 10^-10' }, { a: { ks_charge_as_exponent: '2; 2' }, b: { ks_ions_added: '2.2 x 10^-5' } })
    expect(draft.parts).toHaveLength(2)
  })
  it('PbI₂, 1.2 × 10⁻³', () =>
    expectDraft(make('PbI2', 1.2e-3), { a: '1; 2', b: '2.4 x 10^-3', c: '6.9 x 10^-9' }, { a: { ks_no_powers: '1; 1', ks_charge_as_exponent: '2; 1' }, b: { ks_ion_ratio_missing: '0.0012', ks_ion_halved: '0.00060' }, c: { ks_ions_added: '3.6 x 10^-3', ks_ion_ratio_missing: '1.7 x 10^-9', ks_no_powers: '2.9 x 10^-6', ks_coefficient_outside: '3.5 x 10^-9' } }))
  it('CaF₂, 2.1 × 10⁻⁴', () =>
    expectDraft(make('CaF2', 2.1e-4), { a: '1; 2', b: '4.2 x 10^-4', c: '3.7 x 10^-11' }, { b: { ks_ion_ratio_missing: '2.1 x 10^-4' }, c: { ks_ions_added: '6.3 x 10^-4', ks_ion_ratio_missing: '9.3 x 10^-12', ks_no_powers: '8.8 x 10^-8', ks_coefficient_outside: '1.9 x 10^-11' } }))
  it('Ag₂CrO₄, 6.6 × 10⁻⁵', () =>
    expectDraft(make('Ag2CrO4', 6.6e-5), { a: '2; 1', b: '1.3 x 10^-4', c: '1.1 x 10^-12' }, { a: { ks_charge_as_exponent: '1; 2' }, b: { ks_ion_ratio_missing: '6.6 x 10^-5' }, c: { ks_ions_added: '2.0 x 10^-4', ks_ion_ratio_missing: '2.9 x 10^-13', ks_no_powers: '8.7 x 10^-9', ks_coefficient_outside: '5.7 x 10^-13' } }))
})

describe('ks.solubility, by hand', () => {
  const make = (formula: string, source: string, strength: number) => {
    const { show } = SETS.find((x) => x.for[formula])!
    const triple = helperFirst(solidOf(formula), show.map((f) => (f === source ? f.replace(/^K/, 'Na') : f)))
    return solubilityDraft(solidOf(formula), { source, strength, triple, shown: triple })
  }
  it('BaSO₄', () => expectDraft(make('BaSO4', 'Na2SO4', 0.1), { a: '1.0 x 10^-5', b: '1.1 x 10^-9' }, { a: { ks_halved: '5.5 x 10^-11' } }))
  it('CaF₂, and beside 0.050 mol/L NaF', () =>
    // Doubling the F⁻: 3.9e-11/0.010 = 3.9e-9. Dividing outside the root: 3.39e-4/4 = 8.5e-5. By two inside it: ∛1.95e-11 = 2.7e-4.
    expectDraft(make('CaF2', 'NaF', 0.05), { a: '2.1 x 10^-4', b: '1.6 x 10^-8' }, { a: { ks_square_root_always: '6.2 x 10^-6', ks_four_forgotten: '3.4 x 10^-4', ks_halved: '1.3 x 10^-11', ks_four_outside_root: '8.5 x 10^-5', ks_coefficient_outside: '2.7 x 10^-4' }, b: { ks_common_ion_ignored: '2.1 x 10^-4', ks_no_powers: '7.8 x 10^-10', ks_known_ion_doubled: '3.9 x 10^-9' } }))
  it('PbI₂', () => expectDraft(make('PbI2', 'KI', 0.1), { a: '1.2 x 10^-3' }, { a: { ks_square_root_always: '8.4 x 10^-5', ks_four_forgotten: '1.9 x 10^-3', ks_halved: '2.4 x 10^-9' } }))
  it('AgCl beside 0.10 mol/L NaCl', () => expectDraft(make('AgCl', 'NaCl', 0.1), { b: '1.8 x 10^-9' }, { b: { ks_common_ion_ignored: '1.3 x 10^-5' } }))
})

describe('ks.precipitate, by hand', () => {
  const make = (formula: string, a: [string, number, number], b: [string, number, number]) =>
    precipitateDraft(solidOf(formula), { formula: a[0], volume: a[1], strength: a[2] }, { formula: b[0], volume: b[1], strength: b[2] })
  it('AgCl, halves', () =>
    expectDraft(make('AgCl', ['AgNO3', 100, 0.002], ['NaCl', 100, 0.006]), { a: '0.0010', b: '0.0030', c: '3.0 x 10^-6', d: 'yes' }, { a: { ks_no_dilution: '0.0020' }, b: { ks_no_dilution: '0.0060' }, c: { ks_ions_added: '0.0040' }, d: { ks_compare_backwards: 'no' } }))
  it('PbI₂, two thirds and one third', () =>
    // On top the other volume: 0.0010 and 0.0020; over the other volume alone: 0.0060 and 0.0015.
    expectDraft(make('PbI2', ['Pb(NO3)2', 200, 0.003], ['KI', 100, 0.003]), { a: '0.0020', b: '0.0010', c: '2.0 x 10^-9', d: 'no' }, { a: { ks_wrong_volume: '0.0060' }, b: { ks_no_dilution: '0.0030', ks_wrong_volume: '0.0015' }, c: { ks_no_powers: '2.0 x 10^-6', ks_known_ion_doubled: '8.0 x 10^-9', ks_charge_as_exponent: '4.0 x 10^-9' }, d: { ks_compare_backwards: 'yes' } }))
  it('CaF₂, a quarter and three quarters', () =>
    expectDraft(make('CaF2', ['CaCl2', 100, 0.004], ['NaF', 300, 0.004]), { a: '0.0010', b: '0.0030', c: '9.0 x 10^-9', d: 'yes' }, { a: { ks_no_dilution: '0.0040' }, b: { ks_known_ion_doubled: '0.0060' }, c: { ks_no_powers: '3.0 x 10^-6' } }))
  it('BaSO₄, very thin solutions', () =>
    expectDraft(make('BaSO4', ['BaCl2', 100, 2e-5], ['Na2SO4', 100, 2e-6]), { a: '1.0 x 10^-5', b: '1.0 x 10^-6', c: '1.0 x 10^-11', d: 'no' }, { a: { ks_no_dilution: '2.0 x 10^-5' } }))
})

// --- solved again from the words, with none of the lesson's code --------------------------------------------------------

/** "Pb(NO3)2" with its charges: enough of a table to take apart every formula the problems print. */
const CATIONS: Record<string, number> = { Ag: 1, Na: 1, K: 1, Ba: 2, Sr: 2, Pb: 2, Ca: 2, Mg: 2 }
const ANIONS: Record<string, number> = { Cl: 1, Br: 1, I: 1, F: 1, OH: 1, NO3: 1, SO4: 2, CO3: 2, CrO4: 2 }
function apart(formula: string): { cation: string; m: number; anion: string; x: number } {
  const m = /^([A-Z][a-z]?)(2?)\(?((?:OH|NO3|SO4|CO3|CrO4|Cl|Br|I|F))\)?(2?)$/.exec(formula)
  if (!m) throw new Error(`cannot read ${formula}`)
  const [, cation, a, anion, b] = m as unknown as [string, string, string, string, string]
  const out = { cation, m: Number(a || 1), anion, x: Number(b || 1) }
  expect(CATIONS[cation]! * out.m, formula).toBe(ANIONS[anion]! * out.x)
  return out
}
const NUMBER = String.raw`\d+(?:\.\d+)?(?: ?× ?10\^\(?-?\d+\)?)?`
const numeral = (text: string): number => {
  const [d, e] = text.split(/ ?× ?10\^/)
  return Number(d) * 10 ** Number((e ?? '0').replace(/[()]/g, ''))
}
const find = (text: string, after: string, before = '') => numeral(new RegExp(`${after}(${NUMBER})${before}`).exec(text)![1]!)
const tidy = (x: number) => Number(x.toPrecision(11))
const given = (p: PartsAnswer) => {
  const line = readPlain(p.givens![0]!)
  return { formula: /^For (\S+),/.exec(line)![1]!, ksp: find(line, 'K_sp = ') }
}

solveAgain(SOLUBILITY_PRODUCT, 'ks.ksp', (p) => {
  const words = readPlain(p.prompt)
  const { m, x } = apart(/, ([A-Z][A-Za-z0-9()]*),/.exec(words)![1]!)
  const s = find(words, '', ' mol')
  const ksp = tidy(Math.exp(m * Math.log(m * s) + x * Math.log(x * s)))
  return m + x === 2 ? { a: [m, x], b: ksp } : { a: [m, x], b: tidy(2 * s), c: ksp }
})

solveAgain(SOLUBILITY_PRODUCT, 'ks.solubility', (p) => {
  const words = readPlain(p.prompt)
  const { formula, ksp } = given(p)
  const solid = apart(formula)
  const [, amount, text] = new RegExp(`(${NUMBER}) mol/L (\\S+) solution`).exec(words)!
  const source = apart(text!)
  const extra = numeral(amount!)
  // By halving, with nothing neglected in pure water and only the source's ion counted beside it.
  const solve = (f: (s: number) => number) => {
    let [lo, hi] = [1e-16, 1]
    for (let i = 0; i < 300; i++) {
      const mid = Math.sqrt(lo * hi)
      if (f(mid) < ksp) lo = mid
      else hi = mid
    }
    return tidy(lo)
  }
  const s = solve((v) => (solid.m * v) ** solid.m * (solid.x * v) ** solid.x)
  const sharesCation = source.cation === solid.cation
  const beside = solve((v) => (sharesCation ? extra * source.m : solid.m * v) ** solid.m * (sharesCation ? solid.x * v : extra * source.x) ** solid.x)
  expect(sharesCation || source.anion === solid.anion).toBe(true)
  expect(s).toBeLessThan(0.05 * extra)
  const c = p.parts[2]!
  const right = c.kind === 'choice' ? c.choices.filter((q) => { const i = apart(readPlain(q.text)); return i.cation === solid.cation || i.anion === solid.anion }) : []
  expect(right).toHaveLength(1)
  return { a: s, b: beside, c: right[0]!.id }
})

solveAgain(SOLUBILITY_PRODUCT, 'ks.precipitate', (p) => {
  const { formula, ksp } = given(p)
  const solid = apart(formula)
  const poured = [...readPlain(p.prompt).matchAll(new RegExp(`(\\d+) mL of (${NUMBER}) mol/L ([A-Z][A-Za-z0-9()]*)`, 'g'))].map((m) => ({ mL: Number(m[1]), M: numeral(m[2]!), ...apart(m[3]!) }))
  expect(poured).toHaveLength(2)
  const liters = (poured[0]!.mL + poured[1]!.mL) / 1000
  // Moles first, then the whole volume.
  const moles = (ion: string) => poured.reduce((n, q) => n + (q.mL / 1000) * q.M * ((q.cation === ion ? q.m : 0) + (q.anion === ion ? q.x : 0)), 0)
  const [c, a] = [moles(solid.cation) / liters, moles(solid.anion) / liters]
  const q = Math.exp(solid.m * Math.log(c) + solid.x * Math.log(a))
  return { a: tidy(c), b: tidy(a), c: tidy(q), d: q > ksp ? 'yes' : 'no' }
})

// --- what the kit does not look at --------------------------------------------------------------------------------------

/** Pairs that really come down as a solid, or nearly: none of the compounds called idle may make one. */
const SOLID_PAIRS = ['Ag Cl', 'Ag Br', 'Ag I', 'Ag SO4', 'Ag CO3', 'Ag OH', 'Ag CrO4', 'Pb Cl', 'Pb Br', 'Pb I', 'Pb F', 'Pb SO4', 'Pb CO3', 'Pb OH', 'Pb CrO4', 'Ba SO4', 'Ba CO3', 'Ba F', 'Ba CrO4', 'Sr SO4', 'Sr CO3', 'Sr F', 'Sr CrO4', 'Ca SO4', 'Ca CO3', 'Ca F', 'Ca OH', 'Mg CO3', 'Mg OH', 'Mg F']

it('the compounds that do not hold a solid back share no ion with it and make no other solid', () => {
  for (const s of SOLIDS) {
    const [plus, minus] = BROUGHT_BY[s.formula]!
    for (const f of plus) expect([apart(f).cation, apart(f).m], f).toEqual([apart(s.formula).cation, 1])
    for (const f of minus) expect([apart(f).anion, apart(f).x], f).toEqual([apart(s.formula).anion, 1])
  }
  // Three pairs could make a solid, but beside half a mol/L of the metal there is still too little of the other ion:
  // Ca(OH)₂ 5.0e-6, BaF₂ 1.8e-7, CaSO₄ 2.4e-5.
  expect(0.5 * (2 * pure(solidOf('Mg(OH)2'))) ** 2).toBeLessThan(5e-6 / 100)
  expect(0.5 * (2 * pure(solidOf('CaF2'))) ** 2).toBeLessThan(1.8e-7 / 1.9)
  expect(0.5 * pure(solidOf('BaSO4'))).toBeLessThan(2.4e-5 / 4)
  const TOO_THIN = ['Mg(OH)2 with CaCl2', 'Mg(OH)2 with Ca(NO3)2', 'CaF2 with BaCl2', 'CaF2 with Ba(NO3)2', 'BaSO4 with CaCl2', 'BaSO4 with Ca(NO3)2']
  for (const { show, for: solids } of SETS)
    for (const formula of Object.keys(solids)) {
      const own = apart(formula)
      const [helper, ...idle] = helperFirst(solidOf(formula), show)
      expect(apart(helper).cation === own.cation || apart(helper).anion === own.anion, `${formula} with ${helper}`).toBe(true)
      for (const f of idle) {
        const i = apart(f)
        const other = SOLID_PAIRS.includes(`${own.cation} ${i.anion}`) || SOLID_PAIRS.includes(`${i.cation} ${own.anion}`)
        expect([i.cation === own.cation, i.anion === own.anion, other], `${formula} with ${f}`).toEqual([false, false, TOO_THIN.includes(`${formula} with ${f}`)])
      }
      expect(SOURCES[formula]!.some((f) => f !== helper), formula).toBe(true)
    }
  // The ion in the second beaker is the one whose partner comes once, and each source gives one of it.
  for (const [formula, sources] of Object.entries(SOURCES)) {
    const own = apart(formula)
    for (const f of sources) expect(own.m === 2 ? [apart(f).cation, apart(f).m, own.x] : [apart(f).anion, apart(f).x, own.m], `${formula} with ${f}`).toEqual([own.m === 2 ? own.cation : own.anion, 1, 1])
  }
})

describe('the last choice of ks.solubility from the three names alone', () => {
  it('no set has a favorite, and no compound does', () => {
    const total = Object.values(SHARES).reduce((a, b) => a + b, 0)
    const rate = new Map<string, { right: number; all: number }>()
    let best = 0
    for (const { show, for: solids } of SETS) {
      const all = Object.values(solids).reduce((a, b) => a + b, 0)
      const right = show.map((f) => Object.entries(solids).reduce((n, [formula, w]) => n + (helperFirst(solidOf(formula), show)[0] === f ? w : 0), 0))
      expect(Math.max(...right) / all, show.join(', ')).toBeLessThanOrEqual(0.5)
      best += Math.max(...right)
      show.forEach((f, i) => {
        const n = rate.get(f) ?? { right: 0, all: 0 }
        rate.set(f, { right: n.right + right[i]!, all: n.all + all })
      })
    }
    // Even with the whole table by heart. Guessing gives 33 %.
    expect(best / total).toBeLessThan(0.49)
    for (const [f, n] of rate) {
      expect(n.right / n.all, f).toBeGreaterThan(0.15)
      expect(n.right / n.all, f).toBeLessThanOrEqual(0.51)
    }
  })

  it('what one half of the problems teaches about the names does not answer the other half', () => {
    const asked = draws('ks.solubility', LONG ? 3000 : 800).map(({ draft }) => {
      const c = part(draft, 'c')
      if (c.kind !== 'choice') throw new Error('not a choice')
      return { ids: c.choices.map((q) => q.id).sort(), right: c.answer }
    })
    const [learn, test] = [asked.slice(0, asked.length / 2), asked.slice(asked.length / 2)]
    const byName = (list: typeof asked) => {
      const n = new Map<string, number>()
      for (const { ids, right } of list) for (const id of ids) n.set(id, (n.get(id) ?? 0) + (id === right ? 1 : 0))
      const all = new Map<string, number>()
      for (const { ids } of list) for (const id of ids) all.set(id, (all.get(id) ?? 0) + 1)
      return (_ids: readonly string[], id: string) => (n.get(id) ?? 0) / (all.get(id) ?? 1)
    }
    const bySet = (list: typeof asked) => {
      const n = new Map<string, number>()
      for (const { ids, right } of list) n.set(`${ids.join()} ${right}`, (n.get(`${ids.join()} ${right}`) ?? 0) + 1)
      return (ids: readonly string[], id: string) => n.get(`${ids.join()} ${id}`) ?? 0
    }
    for (const score of [byName(learn), bySet(learn)]) {
      const hits = test.filter(({ ids, right }) => ids.reduce((a, b) => (score(ids, b) > score(ids, a) ? b : a)) === right).length
      expect(hits / test.length).toBeLessThan(0.54)
    }
  })
})

it('Ksp from a rounded ion is the same Ksp, and the measured solubility is near the true one', () => {
  for (const { seed, draft } of draws('ks.ksp')) {
    const { solid, s } = draft.params as { solid: string; s: number }
    const x = solidOf(solid)
    expect(s / pure(x), `seed ${seed}`).toBeGreaterThan(0.7)
    expect(s / pure(x), `seed ${seed}`).toBeLessThan(1.42)
    if (draft.parts.length < 3) continue
    const ion = Number((2 * s).toPrecision(2))
    expect(verdict(draft, 'c', (s * ion * ion).toExponential(1)), `seed ${seed}`).toBe('correct')
    expect(slipsOf(draft, 'c'), `seed ${seed}`).toEqual(['ks_ion_ratio_missing', 'ks_no_powers', 'ks_coefficient_outside', 'ks_ions_added'])
  }
})

it('Q is well above or well below Ksp, and the undiluted number always has its name', () => {
  for (const { seed, draft } of draws('ks.precipitate')) {
    const { solid, q, cation, anion } = draft.params as { solid: string; q: number; cation: string; anion: string }
    const apartBy = Math.max(q / solidOf(solid).ksp, solidOf(solid).ksp / q)
    expect(apartBy, `seed ${seed}`).toBeGreaterThanOrEqual(3 - 1e-9)
    expect([verdict(draft, 'a', Number(cation.split(' ')[2]).toExponential(1)), verdict(draft, 'b', Number(anion.split(' ')[2]).toExponential(1))], `seed ${seed}`).toEqual(['ks_no_dilution', 'ks_no_dilution'])
  }
})

it('no solid is lost: each one can be drawn', () => {
  const count = new Map<string, number>()
  for (const { draft } of draws('ks.solubility', 400)) count.set(String(draft.params!.solid), (count.get(String(draft.params!.solid)) ?? 0) + 1)
  expect(Object.keys(SOURCES).filter((f) => (count.get(f) ?? 0) < 12)).toEqual([])
})

it('a slipped decimal point is called that, and not another slip', () => {
  const said = (draft: PartsDraft, id: string, typed: string) => {
    const grade = gradePart(part(draft, id), { [id]: typed })
    return 'message' in grade ? grade.message : ''
  }
  const beakers = (formula: string, source: string, show: [string, string, string]) => solubilityDraft(solidOf(formula), { source, strength: 0.1, triple: helperFirst(solidOf(formula), show), shown: show })
  const iodide = beakers('PbI2', 'KI', ['NaI', 'Ba(NO3)2', 'Ca(NO3)2'])
  for (const typed of ['0.00012', '1.2 x 10^-4', '0.012', '1.2 x 10^-5']) expect([verdict(iodide, 'a', typed), said(iodide, 'a', typed)], typed).toEqual(['wrong', expect.stringMatching(/power of ten/)])
  const chromate = beakers('Ag2CrO4', 'AgNO3', ['K2CrO4', 'Ca(NO3)2', 'Mg(NO3)2'])
  expect(said(chromate, 'a', '6.5 x 10^-7')).toMatch(/power of ten/)
  expect(verdict(chromate, 'a', '1.0 x 10^-6')).toBe('ks_square_root_always')
  const lead = kspDraft(solidOf('PbCl2'), 0.014)
  expect(['3.3 x 10^-6', '2.7 x 10^-6'].map((t) => verdict(lead, 'c', t))).toEqual(['wrong', 'ks_ion_ratio_missing'])
  // A solubility just below a power of ten has its own second figure.
  const sulfate = beakers('BaSO4', 'K2SO4', ['Ba(NO3)2', 'KBr', 'KOH'])
  expect(['9.5 x 10^-6', '9.8 x 10^-6', '1.0 x 10^-5', '1.05 x 10^-5'].map((t) => verdict(sulfate, 'a', t))).toEqual(['wrong', 'wrong', 'correct', 'correct'])
})

it('one of the two concentrations typed for Q is not called a sum of both', () => {
  let alone = 0
  for (const { seed, draft } of draws('ks.precipitate')) {
    const c = part(draft, 'c')
    const sum = c.traps.find((t) => t.id === 'ks_ions_added')
    for (const id of ['a', 'b']) {
      const grade = gradePart(c, { c: (part(draft, id) as { answer: string }).answer })
      if (grade.verdict !== 'mistake' || grade.mistake !== 'ks_ions_added') continue
      alone++
      expect(sum!.witness, `seed ${seed}`).toMatch(/size of the larger concentration/)
    }
  }
  expect(alone).toBeGreaterThan(10)
})
