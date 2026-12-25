/** Chapter 16, precipitates and net ionic equations: the kit's standard tests, every case worked by hand, and each problem type solved again from its words. */
import { describe, expect, it } from 'vitest'
import type { Part, PartsAnswer, PartsDraft, PartsTemplate } from '@/content/parts/types'
import { gradePart } from '@/content/parts/grade'
import { makeRng, mixSeed } from '@/content/rng'
import { expectDraft, lessonContract, readPlain, solveAgain } from '@/content/parts/testing'
// Their mistakes are used again here.
import '../solutions'
import '../stoichiometry'
import { NET_IONIC } from '.'
import { acidNamed, ACIDS, BASES } from './acids'
import { acidDraft, EQUATION, equationDraft, mixNamed } from './equation'
import { gramsDraft, MASS, mayBeInExcess, neutralization, precipitation, titrationDraft, volumeDraft } from './mass'
import { ALL_SALTS, GONE_AGAIN, MIXES, mixOf, NEVER, saltNamed, type RuleId } from './solubility'
import { POOL, SOLUBLE, solubleDraft } from './soluble'

lessonContract(NET_IONIC, {
  cardNumbers: { numbers: [1000], reason: 'milliliters to liters is the rule itself' },
  repeats: {
    'ni.equation/c': { max: 0.45, reason: 'most ions have a charge of one, two or three, so a handful of ratios is all there is, and 1, 1, 1 is the commonest' },
  },
})

// Where the spec gives a slip whose next digit is a 5, it is not listed here: the kit keeps such a slip apart from the traps, in `moreTraps`.

/** What the template itself settles on for a seed. How often something comes up is counted without the gate, which is slow and has its own tests above. */
function firstDraft(t: PartsTemplate, seed: number): PartsDraft {
  for (let k = 0; k < 200; k++) {
    const d = t.draw(makeRng(mixSeed(seed, k)), seed)
    if (d) return d
  }
  throw new Error(`${t.id}: nothing for seed ${seed}`)
}

describe('the solubility table', () => {
  const list = (pick: (s: (typeof ALL_SALTS)[number]) => boolean) => ALL_SALTS.filter(pick).map((s) => s.formula).join(' ')
  it('is the one that was checked', () => {
    expect(list((s) => !s.soluble)).toBe(
      'Mg(OH)2 MgCO3 Mg3(PO4)2 CaCO3 Ca3(PO4)2 BaSO4 BaCO3 Ba3(PO4)2 Al(OH)3 AlPO4 Fe(OH)3 FePO4 Cu(OH)2 CuCO3 Cu3(PO4)2 CuS Zn(OH)2 ZnCO3 Zn3(PO4)2 ZnS AgCl AgI Ag2CO3 Ag3PO4 Ag2S PbI2 PbSO4 Pb(OH)2 PbCO3 Pb3(PO4)2 PbS',
    )
    expect(list((s) => s.soluble && s.rule !== 'always')).toBe('MgCl2 MgI2 MgSO4 CaCl2 CaI2 BaCl2 BaI2 Ba(OH)2 AlCl3 AlI3 Al2(SO4)3 FeCl3 Fe2(SO4)3 CuCl2 CuSO4 ZnCl2 ZnI2 ZnSO4')
    expect(list((s) => s.rule === 'always' && !/^(?:Na|K|\(?NH4)/.test(s.formula))).toBe('Mg(NO3)2 Ca(NO3)2 Ba(NO3)2 Al(NO3)3 Fe(NO3)3 Cu(NO3)2 Zn(NO3)2 AgNO3 Pb(NO3)2')
    expect(ALL_SALTS.filter((s) => s.rule === 'always')).toHaveLength(9 + 8 + 8 + 7)
  })
  it('leaves out what is borderline or falls apart, as a starting salt and as a product', () => {
    for (const s of ALL_SALTS) expect(NEVER, s.formula).not.toContain(s.formula)
    for (const m of MIXES) for (const s of [m.one, m.two, ...m.products]) expect(NEVER, s.formula).not.toContain(s.formula)
    expect(mixOf(saltNamed('CaCl2'), saltNamed('NaOH'))).toBeNull()
    expect(mixOf(saltNamed('NH4Cl'), saltNamed('NaOH'))).toBeNull()
  })
  it('never drops two solids, and never starts from one', () => {
    expect(mixOf(saltNamed('CuSO4'), saltNamed('Ba(OH)2'))).toBeNull()
    expect(mixOf(saltNamed('BaSO4'), saltNamed('NaCl'))).toBeNull()
    expect(mixOf(saltNamed('MgCl2'), saltNamed('(NH4)3PO4'))).toBeNull()
    for (const m of MIXES) {
      expect(m.one.soluble && m.two.soluble && m.products.some((s) => s.soluble)).toBe(true)
      expect(new Set([m.one.cation, m.one.anion, m.two.cation, m.two.anion]).size).toBe(4)
    }
    expect(MIXES.length).toBeGreaterThan(300)
  })
})

describe('ni.soluble, by hand', () => {
  const draft = (a: string, b: string, ...offered: RuleId[]) => solubleDraft(saltNamed(a), saltNamed(b), offered)
  it('KNO₃ and BaSO₄', () => expectDraft(draft('KNO3', 'BaSO4', 'always', 'halides', 'hydroxides'), { a: 'soluble', b: 'insoluble', c: 'sulfates' }, { b: { ni_exception_missed: 'soluble' } }))
  it('CuCO₃ and (NH₄)₂CO₃', () => expectDraft(draft('CuCO3', '(NH4)2CO3', 'sulfates', 'halides', 'hydroxides'), { a: 'insoluble', b: 'soluble', c: 'always' }, { a: { ni_everything_dissolves: 'soluble' }, b: { ni_exception_missed: 'insoluble' } }))
  it('AgI and MgCl₂', () => expectDraft(draft('AgI', 'MgCl2', 'always', 'sulfates', 'others'), { a: 'insoluble', b: 'soluble', c: 'halides' }, { a: { ni_exception_missed: 'soluble' } }))
  it('Zn(NO₃)₂ and Fe(OH)₃', () => expectDraft(draft('Zn(NO3)2', 'Fe(OH)3', 'always', 'sulfates', 'others'), { a: 'soluble', b: 'insoluble', c: 'hydroxides' }, { b: { ni_everything_dissolves: 'soluble' } }))
  it('both verdicts are as common, and exceptions are in most problems', () => {
    const seen = { n: 0, a: 0, b: 0, exception: 0 }
    for (let seed = 1; seed <= 400; seed++) {
      const d = firstDraft(SOLUBLE, seed)
      const salts = [saltNamed(String(d.params!.first)), saltNamed(String(d.params!.second))]
      seen.n++
      if (salts[0]!.soluble) seen.a++
      if (salts[1]!.soluble) seen.b++
      if (salts.some((s) => s.exception)) seen.exception++
    }
    for (const share of [seen.a / seen.n, seen.b / seen.n]) expect(Math.abs(share - 0.5)).toBeLessThan(0.08)
    expect(seen.exception / seen.n).toBeGreaterThan(0.5)
  })
  it('a hydroxide is never called a salt', () => {
    const said: string[] = []
    for (let seed = 5001; seed <= 5200; seed++) {
      const d = firstDraft(SOLUBLE, seed)
      const about = (p: Part) => [p.ask, p.nudge, p.wrongNote, ...p.traps.map((t) => t.witness), ...p.reveal]
      const both = /OH/.test(`${d.params!.first} ${d.params!.second}`)
      if (both) said.push(d.prompt, ...d.parts.flatMap(about).map(String))
    }
    expect(said.length).toBeGreaterThan(100)
    for (const text of said) expect(text).not.toMatch(/\bsalts?\b/i)
  })
  it('no sodium, potassium or ammonium salt that two of the rules settle', () => {
    for (const s of POOL) if (/^(?:Na|K|\(?NH4)/.test(s.formula)) expect(s.formula).toMatch(/NO3|CO3|PO4|S$/)
  })
})

describe('ni.equation, by hand', () => {
  /** Formulas drawn by KaTeX and formulas in plain text, written the same way. */
  const line = (text: string): string => readPlain(text).replace(/_/g, '').replace(/\^\(([+-])\)/g, '^$1')
  /** The choice with these two ions, whatever its place. */
  const at = (part: Part, ...ions: string[]): string => {
    if (part.kind !== 'choice') throw new Error('not a choice')
    return part.choices.find((c) => ions.every((i) => c.text.split(' and ').includes(i)))!.id
  }
  it('AgNO₃ + NaCl', () => {
    const d = equationDraft(mixNamed('AgNO3', 'NaCl'))
    const b = d.parts[1]!
    expectDraft(d, { a: 'AgCl', b: at(b, 'Na⁺', 'NO₃⁻'), c: '1; 1; 1' }, { a: { ni_wrong_solid: 'NaNO3', ni_everything_dissolves: 'none' }, b: { ni_reactors_as_spectators: at(b, 'Ag⁺', 'Cl⁻'), ni_starting_pair: at(b, 'Ag⁺', 'NO₃⁻') }, c: { rx_not_lowest: '2; 2; 2' } })
  })
  it('Pb(NO₃)₂ + KI', () => {
    const d = equationDraft(mixNamed('Pb(NO3)2', 'KI'))
    const b = d.parts[1]!
    expectDraft(d, { a: 'PbI2', b: at(b, 'K⁺', 'NO₃⁻'), c: '1; 2; 1' }, { a: { ni_wrong_solid: 'KNO3', ni_everything_dissolves: 'none' }, b: { ni_reactors_as_spectators: at(b, 'Pb²⁺', 'I⁻'), ni_starting_pair: at(b, 'K⁺', 'I⁻') }, c: { nm_charges_unbalanced: '1; 1; 1', nm_crisscross_reversed: '2; 1; 1' } })
  })
  it('CaCl₂ + Na₃PO₄', () => {
    const d = equationDraft(mixNamed('CaCl2', 'Na3PO4'))
    const b = d.parts[1]!
    expectDraft(d, { a: 'Ca3(PO4)2', b: at(b, 'Na⁺', 'Cl⁻'), c: '3; 2; 1' }, { a: { ni_wrong_solid: 'NaCl', ni_everything_dissolves: 'none' }, b: { ni_reactors_as_spectators: at(b, 'Ca²⁺', 'PO₄³⁻'), ni_starting_pair: at(b, 'Ca²⁺', 'Cl⁻') }, c: { nm_charges_unbalanced: '1; 1; 1', nm_crisscross_reversed: '2; 3; 1' } })
    expect(d.parts[2]!.reveal.map(line)).toEqual([
      'All ions: 3 Ca^(2+) + 6 Cl^- + 6 Na^+ + 2 PO4^(3-) → Ca3(PO4)2(s) + 6 Cl^- + 6 Na^+',
      'Cl^- and Na^+ are the same on both sides and are struck out. What stays is 3Ca^(2+)(aq) + 2PO4^(3-)(aq) → Ca3(PO4)2(s).',
    ])
  })
  it('KNO₃ + NaCl: nothing forms', () => {
    const d = equationDraft(mixNamed('KNO3', 'NaCl'))
    expectDraft(d, { a: 'none', b: 'none' }, { a: { ni_wrong_solid: 'NaNO3' }, b: { ni_wrong_solid: at(d.parts[1]!, 'K⁺', 'Cl⁻') } })
    expect(gradePart(d.parts[0]!, { a: 'KCl' })).toMatchObject({ verdict: 'mistake', mistake: 'ni_wrong_solid' })
    expect(d.parts).toHaveLength(2)
  })
  it('HNO₃ + KOH: water', () => {
    const d = acidDraft(acidNamed('HNO3'), saltNamed('KOH'))
    const b = d.parts[1]!
    expectDraft(d, { a: 'H2O', b: at(b, 'K⁺', 'NO₃⁻'), c: '1; 1; 1' }, { a: { ni_wrong_solid: 'KNO3' }, b: { ni_reactors_as_spectators: at(b, 'H⁺', 'OH⁻') } })
  })
  it('numbers left with a common factor are divided', () => {
    const d = equationDraft(mixNamed('Al2(SO4)3', 'NaOH'))
    expect(d.parts[2]!.reveal.map(line)).toEqual([
      'All ions: 2 Al^(3+) + 3 SO4^(2-) + 6 Na^+ + 6 OH^- → 2Al(OH)3(s) + 3 SO4^(2-) + 6 Na^+',
      'SO4^(2-) and Na^+ are the same on both sides and are struck out. Every number that is left divides by 2. What stays is Al^(3+)(aq) + 3OH^-(aq) → Al(OH)3(s).',
    ])
    const acid = acidDraft(acidNamed('HCl'), saltNamed('Ba(OH)2'))
    expect(line(acid.parts[2]!.reveal[0]!)).toBe('All ions: 2H^+ + 2 Cl^- + Ba^(2+) + 2 OH^- → 2H2O(l) + Ba^(2+) + 2 Cl^-')
  })
  it('a solid that an excess of hydroxide takes back never meets one at the start', () => {
    let seen = 0
    for (let seed = 5001; seed <= 5600; seed++) {
      const d = firstDraft(EQUATION, seed)
      if (!GONE_AGAIN.includes(String(d.params!.solid))) continue
      seen++
      // The hydroxide is what is poured or dripped into the metal salt.
      expect(readPlain(d.prompt)).not.toMatch(/into a solution of \w+ hydroxide|holds a solution of \w+ hydroxide/)
    }
    expect(seen).toBeGreaterThan(30)
  })
  it('strong acids and bases only', () => {
    expect([...ACIDS, ...BASES].map((x) => x.formula).join(' ')).toBe('HCl HNO3 HI NaOH KOH Ba(OH)2')
  })
})

describe('ni.mass, by hand', () => {
  it('45.0 mL of AgNO₃', () => expectDraft(gramsDraft(precipitation(mixNamed('AgNO3', 'NaCl')), 'AgNO3', '0.320', '45.0'), { a: '0.0144', b: '2.06' }, { a: { sn_ml_not_l: '14.4' }, b: { mo_stopped_at_moles: '0.0144', mo_molar_mass_inverted: '1.00 x 10^-4' } }))
  it('HCl titrated with NaOH', () => expectDraft(titrationDraft(neutralization('HCl', 'NaOH'), 'HCl', '25.0', '0.180', '32.1'), { a: '0.00578', b: '0.231' }, { a: { sn_ml_not_l: '5.78' }, b: { sn_dilution_flipped: '0.140', sn_ml_not_l: '2.31 x 10^-4' } }))
  it('milliliters of NaOH for H₂SO₄', () => expectDraft(volumeDraft(neutralization('H2SO4', 'NaOH'), 'H2SO4', '0.145', '18.5', '0.210'), { a: '0.00268', b: '25.5' }, { a: { sn_ml_not_l: '2.68' }, b: { sto_ratio_left_out: '12.8', sto_ratio_flipped: '6.39' } }))
  it('66.0 mL of KI', () => expectDraft(gramsDraft(precipitation(mixNamed('Pb(NO3)2', 'KI')), 'KI', '0.240', '66.0'), { a: '0.0158', b: '3.65' }, { a: { sn_ml_not_l: '15.8' }, b: { sto_ratio_left_out: '7.30', sto_ratio_flipped: '14.6', mo_stopped_at_moles: '0.00792' } }))
  it('an excess of hydroxide does not meet a solid that dissolves in it', () => {
    expect(mayBeInExcess('NaOH', 'Al(OH)3')).toBe(false)
    expect(mayBeInExcess('Al(NO3)3', 'Al(OH)3')).toBe(true)
    expect(mayBeInExcess('NaOH', 'Fe(OH)3')).toBe(true)
  })
  it('a buret holds 50 mL, and no titration takes more', () => {
    let seen = 0
    for (let seed = 5001; seed <= 5300; seed++) {
      const { variant, mL } = firstDraft(MASS, seed).params!
      if (variant !== 'titration') continue
      seen++
      expect(Number(mL), `seed ${seed}`).toBeLessThanOrEqual(49)
    }
    expect(seen).toBeGreaterThan(60)
  })
  it('most equations have unequal coefficients', () => {
    let n = 0
    for (let seed = 1; seed <= 300; seed++) if (firstDraft(MASS, seed).parts[1]!.traps.some((t) => /^sto_ratio/.test(t.id))) n++
    expect(n / 300).toBeGreaterThan(0.6)
  })
})

// --- solved again from the printed words, with tables of its own and plain Math ------------------------------------------

/** Charges a class knows by heart. */
const CATION: Record<string, number> = { H: 1, Na: 1, K: 1, NH4: 1, Ag: 1, Mg: 2, Ca: 2, Ba: 2, Cu: 2, Zn: 2, Pb: 2, Al: 3, Fe: 3 }
const ANION: Record<string, number> = { NO3: 1, Cl: 1, I: 1, OH: 1, SO4: 2, CO3: 2, S: 2, PO4: 3 }
interface Two {
  cation: string
  anion: string
}
function split(formula: string): Two {
  const m = /^(?:\((NH4)\)|(NH4|H|Na|K|Ag|Mg|Ca|Ba|Cu|Zn|Pb|Al|Fe))\d*(?:\((NO3|OH|SO4|CO3|PO4)\)\d*|(NO3|OH|SO4|CO3|PO4|Cl|I|S)\d*)$/.exec(formula)
  if (!m) throw new Error(`cannot take ${formula} apart`)
  return { cation: (m[1] ?? m[2])!, anion: (m[3] ?? m[4])! }
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
const counts = ({ cation, anion }: Two): [number, number] => {
  const [p, n] = [CATION[cation]!, ANION[anion]!]
  return [n / gcd(p, n), p / gcd(p, n)]
}
/** The rules once more, as a table in the back of a book: what does NOT dissolve. */
const FALLS: Record<string, RegExp> = {
  Cl: /^(?:Ag|Pb)$/,
  I: /^(?:Ag|Pb)$/,
  SO4: /^(?:Ba|Ca|Pb)$/,
  OH: /^(?:Mg|Ca|Cu|Zn|Al|Fe|Pb|Ag)$/,
  NO3: /^$/,
  CO3: /^(?!Na$|K$|NH4$)/,
  PO4: /^(?!Na$|K$|NH4$)/,
  S: /^(?!Na$|K$|NH4$)/,
}
const falls = (t: Two): boolean => FALLS[t.anion]!.test(t.cation)
const written = (t: Two): string => {
  const one = (x: string, n: number) => (n === 1 ? x : /\d|OH/.test(x) ? `(${x})${n}` : `${x}${n}`)
  const [c, a] = counts(t)
  return one(t.cation, c) + one(t.anion, a)
}
const charged = (x: string, z: number, sign: string): string => (z === 1 ? `${x}^${sign}` : `${x}^(${z}${sign})`)
const both = (t: Two): string => `${charged(t.cation, CATION[t.cation]!, '+')} and ${charged(t.anion, ANION[t.anion]!, '-')}`
/** The id of the choice that reads like this. */
function choiceThatSays(part: Part, text: string): string {
  if (part.kind !== 'choice') throw new Error('not a choice')
  const found = part.choices.filter((c) => readPlain(c.text) === text)
  expect(found, `“${text}” among ${part.choices.map((c) => readPlain(c.text)).join(' • ')}`).toHaveLength(1)
  return found[0]!.id
}

solveAgain(NET_IONIC, 'ni.soluble', (p) => {
  const [first, second] = p.parts.slice(0, 2).map((x) => /Is (\S+) soluble/.exec(readPlain(x.ask!))![1]!) as [string, string]
  for (const f of [first, second]) expect(readPlain(p.prompt)).toContain(`, ${f}`)
  const t = split(second)
  const rule = p.parts[2]!
  if (rule.kind !== 'choice') throw new Error('not a choice')
  // The rules that name one of the two ions: exactly one of the four may.
  const names: Record<string, string> = { Cl: 'Chlorides', I: 'iodides', SO4: 'Sulfates', OH: 'Hydroxides', CO3: 'Carbonates', PO4: 'phosphates', S: 'sulfides', NO3: 'nitrates' }
  const always = /^(?:Na|K|NH4)$/.test(t.cation)
  const fits = rule.choices.filter((c) => c.text.includes(names[t.anion]!) || (always && c.text.startsWith('Compounds with')))
  expect(fits, second).toHaveLength(1)
  expect(rule.choices).toHaveLength(4)
  const word = (f: string) => (falls(split(f)) ? 'insoluble' : 'soluble')
  return { a: word(first), b: word(second), c: fits[0]!.id }
})

const formulasIn = (p: PartsAnswer): [string, string] => {
  const found = [...readPlain(p.prompt).matchAll(/, ([A-Z(][A-Za-z0-9()]*)(?=[,.])/g)].map((m) => m[1]!)
  expect(found, p.prompt).toHaveLength(2)
  return found as [string, string]
}

solveAgain(NET_IONIC, 'ni.equation', (p) => {
  const [x, y] = formulasIn(p).map(split) as [Two, Two]
  for (const t of [x, y]) if (t.cation !== 'H') expect(falls(t)).toBe(false)
  const pairs: Two[] = [{ cation: x.cation, anion: y.anion }, { cation: y.cation, anion: x.anion }]
  const water = pairs.find((t) => t.cation === 'H' && t.anion === 'OH')
  const down = pairs.filter((t) => t !== water && t.cation !== 'H' && falls(t))
  expect(down.length + (water ? 1 : 0)).toBeLessThanOrEqual(1)
  const product = water ?? down[0]
  if (!product) return { a: choiceThatSays(p.parts[0]!, 'No precipitate'), b: choiceThatSays(p.parts[1]!, 'None of them') }
  const rest = pairs.find((t) => t !== product)!
  return { a: choiceThatSays(p.parts[0]!, water ? 'H2O' : written(product)), b: choiceThatSays(p.parts[1]!, both(rest)), c: [...counts(product), 1] }
})

/** Typed here by hand. */
const WEIGHT: Record<string, number> = { H: 1.01, C: 12.01, N: 14.01, O: 16, Na: 22.99, Mg: 24.31, Al: 26.98, P: 30.97, S: 32.06, Cl: 35.45, K: 39.1, Ca: 40.08, Fe: 55.85, Cu: 63.55, Zn: 65.38, Ag: 107.87, I: 126.9, Ba: 137.33, Pb: 207.2 }
/** "(NH4)3PO4" is N 3, H 12, P 1, O 4. */
function atoms(formula: string): Map<string, number> {
  const out = new Map<string, number>()
  const add = (piece: string, times: number) => {
    for (const [, el, n] of piece.matchAll(/([A-Z][a-z]?)(\d*)/g)) out.set(el!, (out.get(el!) ?? 0) + times * Number(n || 1))
  }
  for (const [, inner, n] of formula.matchAll(/\(([A-Za-z0-9]+)\)(\d+)/g)) add(inner!, Number(n))
  add(formula.replace(/\([A-Za-z0-9]+\)\d+/g, ''), 1)
  return out
}

solveAgain(NET_IONIC, 'ni.mass', (p) => {
  const text = readPlain(p.prompt)
  const line = readPlain(p.display![0]!)
  const sides = line.split(' → ').map((side) => side.split(' + ').map((s) => /^(\d*)(.+)\((s|l|aq)\)$/.exec(s)!))
  const coefficient = new Map(sides.flat().map((m) => [m[2]!, Number(m[1] || 1)]))
  // The printed equation is balanced.
  const [left, right] = sides.map((side) => {
    const sum = new Map<string, number>()
    for (const m of side) for (const [el, n] of atoms(m[2]!)) sum.set(el, (sum.get(el) ?? 0) + n * Number(m[1] || 1))
    return [...sum].sort().join(' ')
  })
  expect(left, line).toBe(right)
  const have = /Moles of (\S+)/.exec(readPlain(p.parts[0]!.label))![1]!
  const mL = Number(/([\d.]+) mL/.exec(p.parts[0]!.ask!)![1])
  const strengths = [...text.matchAll(/([\d.]+) mol\/L/g)].map((m) => Number(m[1]))
  const moles = (strengths[0]! * mL) / 1000
  const b = p.parts[1]!
  if (b.unit === 'g') {
    const solid = sides[1]!.find((m) => m[3] === 's')![2]!
    const M = [...atoms(solid)].reduce((sum, [el, n]) => sum + n * WEIGHT[el]!, 0)
    return { a: moles, b: moles * (coefficient.get(solid)! / coefficient.get(have)!) * M }
  }
  const want = sides[0]!.map((m) => m[2]!).find((f) => f !== have)!
  const wanted = moles * (coefficient.get(want)! / coefficient.get(have)!)
  if (b.unit === 'mL') return { a: moles, b: (wanted / strengths[1]!) * 1000 }
  const volumes = [...text.matchAll(/([\d.]+) mL/g)].map((m) => Number(m[1]))
  expect(volumes).toHaveLength(2)
  return { a: moles, b: wanted / (volumes.find((v) => v !== mL)! / 1000) }
})
