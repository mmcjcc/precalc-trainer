/** Chemical equilibrium: the kit's standard tests, the cases worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { equationText, isBalanced } from '@/content/chemistry/equations'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, readPlain, solveAgain } from '@/content/parts/testing'
import type { PartsAnswer, PartsDraft, PartsTemplate } from '@/content/parts/types'
import { makeRng } from '@/content/rng'
import { EQUILIBRIUM } from '.'
import { constantDraft } from './constant'
import { expressionDraft } from './expression'
import { quotientDraft } from './quotient'
import { GASES, MORE_SOLIDS, rowOf, SOLIDS } from './rows'
import { shiftDraft, type Change } from './shift'
import { TABLE_REACTIONS, tableDraft } from './table'
import { plain } from './write'

lessonContract(EQUILIBRIUM)

const part = (draft: PartsDraft, id: string) => draft.parts.find((p) => p.id === id)!
const slipsOf = (draft: PartsDraft, id: string) => part(draft, id).traps.map((t) => t.id)
/** What the kit says to an entry: "correct", "invalid" (a note), "wrong", or the name of the slip. */
const verdict = (draft: PartsDraft, id: string, typed: string) => {
  const grade = gradePart(part(draft, id), { [id]: typed })
  return grade.verdict === 'mistake' ? grade.mistake : grade.verdict
}

/** Raw draws without the kit's gate: cheap, and every problem she can meet is one of them. */
function draws(templateId: string, seeds = 200): { seed: number; draft: PartsDraft }[] {
  const template: PartsTemplate = EQUILIBRIUM.templates.find((t) => t.id === templateId)!
  return Array.from({ length: seeds }, (_, i) => i + 1).flatMap((seed) => {
    const draft = template.draw(makeRng(seed), seed)
    return draft ? [{ seed, draft }] : []
  })
}

// --- worked by hand -----------------------------------------------------------------------------------------------------

it('the reactions balance, both ways round', () => {
  const rows = [...GASES, ...SOLIDS, ...MORE_SOLIDS]
  expect(rows.flatMap((r) => [r.forward, r.back]).filter((r) => !isBalanced(r))).toEqual([])
  expect(rows.map((r) => equationText(r.forward, { arrow: '⇌' }))).toEqual([
    'N₂(g) + 3H₂(g) ⇌ 2NH₃(g)',
    'H₂(g) + I₂(g) ⇌ 2HI(g)',
    'N₂O₄(g) ⇌ 2NO₂(g)',
    '2SO₂(g) + O₂(g) ⇌ 2SO₃(g)',
    'PCl₅(g) ⇌ PCl₃(g) + Cl₂(g)',
    'N₂(g) + O₂(g) ⇌ 2NO(g)',
    'CO(g) + 2H₂(g) ⇌ CH₃OH(g)',
    'CO(g) + H₂O(g) ⇌ CO₂(g) + H₂(g)',
    '2NOCl(g) ⇌ 2NO(g) + Cl₂(g)',
    'H₂O(g) + C(s) ⇌ CO(g) + H₂(g)',
    'CaCO₃(s) ⇌ CaO(s) + CO₂(g)',
    'Fe₃O₄(s) + 4H₂(g) ⇌ 3Fe(s) + 4H₂O(g)',
    'NH₄HS(s) ⇌ NH₃(g) + H₂S(g)',
    'C(s) + CO₂(g) ⇌ 2CO(g)',
    '2NaHCO₃(s) ⇌ Na₂CO₃(s) + H₂O(g) + CO₂(g)',
    '2HgO(s) ⇌ 2Hg(l) + O₂(g)',
  ])
})

describe('eq.expression, by hand', () => {
  const make = (id: string, k = 3.6e7) => expressionDraft(rowOf(id).forward, k)
  it('N₂ + 3H₂ ⇌ 2NH₃', () =>
    expectDraft(make('nh3'), { a: 'N2=b1;H2=b3;NH3=t2', b: 'products' }, { a: { eq_flipped: 'N2=t1;H2=t3;NH3=b2', eq_no_powers: 'N2=b1;H2=b1;NH3=t1' }, b: { eq_size_backwards: 'reactants' } }))
  it('CaCO₃ ⇌ CaO + CO₂', () =>
    expectDraft(make('lime', 2.5e-9), { a: 'CaCO3=o;CaO=o;CO2=t1', b: 'reactants' }, { a: { eq_solid_included: 'CaCO3=b1;CaO=t1;CO2=t1', eq_flipped: 'CaCO3=o;CaO=o;CO2=b1' }, b: { eq_size_backwards: 'products' } }))
  it('H₂O + C ⇌ CO + H₂', () => expectDraft(make('steam'), { a: 'H2O=b1;C=o;CO=t1;H2=t1' }, { a: { eq_solid_included: 'H2O=b1;C=b1;CO=t1;H2=t1' } }))
  it('Fe₃O₄ + 4H₂ ⇌ 3Fe + 4H₂O', () => {
    const draft = make('iron')
    expectDraft(draft, { a: 'Fe3O4=o;H2=b4;Fe=o;H2O=t4' }, { a: { eq_no_powers: 'Fe3O4=o;H2=b1;Fe=o;H2O=t1', eq_flipped: 'Fe3O4=o;H2=t4;Fe=o;H2O=b4', eq_solid_included: 'Fe3O4=b1;H2=b4;Fe=t3;H2O=t4' } })
    expectDraft(draft, {}, { a: { eq_no_powers: 'Fe3O4=o;H2=b4;Fe=o;H2O=t1', eq_solid_included: 'Fe3O4=o;H2=b4;Fe=t3;H2O=t4', eq_flipped: 'Fe3O4=o;H2=t1;Fe=o;H2O=b1' } })
    expectDraft(draft, {}, { a: { eq_solid_included: 'Fe3O4=b1;H2=b1;Fe=t1;H2O=t1', eq_flipped: 'Fe3O4=t1;H2=t4;Fe=b3;H2O=b4' } })
  })
  it('CaO + CO₂ ⇌ CaCO₃ leaves only a one on top', () => {
    const draft = expressionDraft(rowOf('lime').back, 4e8)
    expectDraft(draft, { a: 'CaO=o;CO2=b1;CaCO3=o', b: 'products' })
    expect(part(draft, 'a').reveal.at(-1)).toBe('$K = \\frac{1}{[\\mathrm{CO_2}]}$')
  })
})

describe('eq.constant, by hand', () => {
  const make = (id: string, amounts: number[]) => constantDraft(rowOf(id).forward, amounts)
  it('N₂ 0.100, H₂ 0.300, NH₃ 0.600', () => {
    const draft = make('nh3', [0.1, 0.3, 0.6])
    expectDraft(draft, { a: '133', b: 'products' }, { a: { eq_flipped: '0.00750', eq_no_powers: '20.0', eq_coefficient_multiplies: '13.3' }, b: { eq_size_backwards: 'reactants' } })
    // One exponent forgotten: 0.6/(0.1 × 0.027) = 222, and 0.36/(0.1 × 0.3) = 12.0.
    expectDraft(draft, {}, { a: { eq_no_powers: '222' } })
    expect(verdict(draft, 'a', '12.0')).toBe('eq_no_powers')
  })
  it('H₂ 0.100, I₂ 0.200, HI 0.900', () =>
    expectDraft(make('hi', [0.1, 0.2, 0.9]), { a: '40.5', b: 'products' }, { a: { eq_flipped: '0.0247', eq_no_powers: '45.0', eq_coefficient_multiplies: '90.0', eq_coefficient_twice: '162' } }))
  it('SO₂ 0.200, O₂ 0.300, SO₃ 0.600', () => {
    const draft = make('so3', [0.2, 0.3, 0.6])
    expectDraft(draft, { a: '30.0', b: 'products' }, { a: { eq_flipped: '0.0333', eq_no_powers: '10.0' } })
    // The coefficients cancel here: as factors they give 10.0 as well, and used two times they change nothing.
    expect(slipsOf(draft, 'a')).not.toContain('eq_coefficient_multiplies')
    expect(slipsOf(draft, 'a')).not.toContain('eq_coefficient_twice')
  })
  it('N₂O₄ 0.400, NO₂ 0.120', () =>
    expectDraft(make('no2', [0.4, 0.12]), { a: '0.0360', b: 'reactants' }, { a: { eq_flipped: '27.8', eq_no_powers: '0.300', eq_coefficient_multiplies: '0.600', eq_coefficient_twice: '0.144' }, b: { eq_size_backwards: 'products' } }))
  it('[I₂] from K = 40.5', () =>
    // 0.81/(40.5 × 0.1); upside down 40.5 × 0.81/0.1; without powers 0.9/(40.5 × 0.1); as a factor twice that.
    expectDraft(constantDraft(rowOf('hi').forward, [0.1, 0.2, 0.9], { formula: 'I2', k: 40.5 }), { a: '0.200', b: 'products' }, { a: { eq_flipped: '328', eq_no_powers: '0.222', eq_coefficient_multiplies: '0.444', eq_coefficient_twice: '0.800' } }))
  it('[Cl₂] from K = 0.0250 in 2NOCl ⇌ 2NO + Cl₂', () =>
    // K × 0.8² ÷ 0.2² = 0.0250 × 16 = 0.400; upside down 16/0.025 = 640; without powers 0.0250 × 4 = 0.100.
    expectDraft(constantDraft(rowOf('nocl').forward, [0.8, 0.2, 0.4], { formula: 'Cl2', k: 0.025 }), { a: '0.400', b: 'reactants' }, { a: { eq_flipped: '640', eq_no_powers: '0.100' } }))
})

describe('eq.table, by hand', () => {
  it('H₂ and I₂ start at 1.000, HI ends at 1.600', () =>
    expectDraft(tableDraft(TABLE_REACTIONS.hi, { start: 1, measured: 'HI', found: 1.6, asked: 'H2' }), { a: '0.800', b: '0.200', c: '64.0' }, { a: { eq_change_ratio_ignored: '1.60', eq_change_ratio_flipped: '3.20' }, b: { eq_change_as_left: '0.800' }, c: { eq_start_in_k: '2.56', eq_no_powers: '40.0', eq_flipped: '0.0156' } }))
  it('N₂O₄ starts at 0.500, NO₂ ends at 0.200', () =>
    expectDraft(tableDraft(TABLE_REACTIONS.no2, { start: 0.5, measured: 'NO2', found: 0.2, asked: 'N2O4' }), { a: '0.100', b: '0.400', c: '0.100' }, { a: { eq_change_ratio_ignored: '0.200' }, b: { eq_change_as_left: '0.100', eq_change_ratio_ignored: '0.300' }, c: { eq_start_in_k: '0.0800', eq_no_powers: '0.500', eq_flipped: '10.0' } }))
  it('PCl₅ starts at 0.900, Cl₂ ends at 0.300', () =>
    expectDraft(tableDraft(TABLE_REACTIONS.pcl5, { start: 0.9, measured: 'Cl2', found: 0.3, asked: 'PCl5' }), { a: '0.300', b: '0.600', c: '0.150' }, { b: { eq_change_as_left: '0.300' }, c: { eq_start_in_k: '0.100', eq_flipped: '6.67' } }))
  it('SO₃ starts at 1.000, O₂ ends at 0.300', () =>
    // With 0.300 for both products, K would be 0.027/0.16 = 0.169.
    expectDraft(tableDraft(TABLE_REACTIONS.so3, { start: 1, measured: 'O2', found: 0.3, asked: 'SO3' }), { a: '0.600', b: '0.400', c: '0.675' }, { a: { eq_change_ratio_ignored: '0.300', eq_change_ratio_flipped: '0.150' }, b: { eq_change_as_left: '0.600' }, c: { eq_start_in_k: '0.108', eq_no_powers: '0.450', eq_flipped: '1.48', eq_change_ratio_ignored: '0.169' } }))
  it('NH₃ starts at 1.200, H₂ ends at 0.900', () =>
    // NH₃ loses 0.900 × 2/3 = 0.600, N₂ comes to 0.300; K = 0.3 × 0.729/0.36.
    expectDraft(tableDraft(TABLE_REACTIONS.nh3, { start: 1.2, measured: 'H2', found: 0.9, asked: 'NH3' }), { a: '0.600', b: '0.600', c: '0.608' }))
})

describe('eq.quotient, by hand', () => {
  const make = (id: string, k: number, amounts: number[]) => quotientDraft(rowOf(id).forward, k, amounts)
  it('NH₃: K 40.0; 0.500 of each', () =>
    expectDraft(make('nh3', 40, [0.5, 0.5, 0.5]), { a: '4.00', b: 'right' }, { a: { eq_flipped: '0.250', eq_no_powers: '2.00' }, b: { eq_direction_backwards: 'left' } }))
  it('HI: K 50.0; 0.100, 0.100, 1.200', () =>
    expectDraft(make('hi', 50, [0.1, 0.1, 1.2]), { a: '144', b: 'left' }, { a: { eq_flipped: '0.00694', eq_no_powers: '120' }, b: { eq_direction_backwards: 'right' } }))
  it('NO₂: K 0.0360; 0.200, 0.0600', () =>
    expectDraft(make('no2', 0.036, [0.2, 0.06]), { a: '0.0180', b: 'right' }, { a: { eq_flipped: '55.6', eq_no_powers: '0.300' } }))
  it('SO₃: K 30.0; 0.400, 0.100, 0.800', () =>
    expectDraft(make('so3', 30, [0.4, 0.1, 0.8]), { a: '40.0', b: 'left' }, { a: { eq_flipped: '0.0250', eq_no_powers: '20.0' } }))
})

describe('eq.shift, by hand', () => {
  const make = (id: string, change: Change) => shiftDraft(rowOf(id).forward, rowOf(id).heat, change)
  it('ammonia: more N₂', () =>
    expectDraft(make('nh3', { kind: 'add', formula: 'N2' }), { a: 'products', b: 'same' }, { a: { eq_shift_backwards: 'reactants', eq_shift_missed: 'none' }, b: { eq_k_moves: 'larger' } }))
  it('ammonia: squeezed', () => expectDraft(make('nh3', { kind: 'squeeze' }), { a: 'products', b: 'same' }, { a: { eq_gas_side_backwards: 'reactants', eq_shift_missed: 'none' }, b: { eq_k_moves: 'smaller' } }))
  it('ammonia: heated', () =>
    expectDraft(make('nh3', { kind: 'heat' }), { a: 'reactants', b: 'smaller' }, { a: { eq_heat_side_backwards: 'products', eq_shift_missed: 'none' }, b: { eq_k_against_shift: 'larger', eq_k_stuck: 'same' } }))
  it('N₂O₄: heated', () => expectDraft(make('no2', { kind: 'heat' }), { a: 'products', b: 'larger' }, { a: { eq_heat_side_backwards: 'reactants' }, b: { eq_k_against_shift: 'smaller' } }))
  it('HI: squeezed', () => expectDraft(make('hi', { kind: 'squeeze' }), { a: 'none', b: 'same' }, { a: { eq_gas_miscounted: 'products' } }))
  it('lime: more CaCO₃', () => expectDraft(make('lime', { kind: 'add', formula: 'CaCO3' }), { a: 'none', b: 'same' }, { a: { eq_solid_shifts: 'products' } }))
  it('steam and carbon: squeezed, one gas particle against two', () =>
    // 1 gas on the left, 2 on the right; with the carbon counted in, 2 and 2.
    expectDraft(make('steam', { kind: 'squeeze' }), { a: 'reactants', b: 'same' }, { a: { eq_gas_miscounted: 'none', eq_gas_side_backwards: 'products' } }))
  it('a catalyst, less NH₃, cooled, more room', () => {
    expectDraft(make('so3', { kind: 'catalyst' }), { a: 'none', b: 'same' }, { a: { eq_catalyst_shifts: 'products' } })
    expectDraft(make('nh3', { kind: 'remove', formula: 'NH3' }), { a: 'products', b: 'same' }, { a: { eq_shift_backwards: 'reactants' } })
    expectDraft(make('so3', { kind: 'cool' }), { a: 'products', b: 'larger' })
    expectDraft(make('pcl5', { kind: 'expand' }), { a: 'products', b: 'same' })
  })
  it('nothing a wrong shift opens says whether K moves', () => {
    const { mistakes, cards } = EQUILIBRIUM
    for (const { seed, draft } of draws('eq.shift', 60)) {
      const a = part(draft, 'a')
      for (const t of a.traps) {
        const { title, lesson, example, card } = mistakes[t.id]!
        const opened = cards.find((c) => c.id === (card ?? a.ruleCard))!
        for (const text of [a.nudge, a.wrongNote, t.witness, title, lesson, example, opened.title, opened.body]) expect(text, `seed ${seed}, ${t.id}`).not.toMatch(/\bK\b/)
      }
    }
  })
})

// --- solved again from the words, with none of the lesson's code --------------------------------------------------------

interface Term {
  formula: string
  n: number
  state: string
  right: boolean
}
function readEquation(line: string): Term[] {
  const sides = readPlain(line).split('⇌')
  return sides.flatMap((side, i) =>
    side.split(' + ').map((piece): Term => {
      const m = /^(\d*)([A-Z][A-Za-z0-9]*)\((g|l|s)\)$/.exec(piece.trim())
      if (!m) throw new Error(`cannot read “${piece}”`)
      return { formula: m[2]!, n: Number(m[1] || 1), state: m[3]!, right: i === 1 }
    }),
  )
}
const table = (p: PartsAnswer): string[][] => {
  const f = p.figures![0]!
  if (f.kind !== 'table') throw new Error('no table')
  return [f.spec.head, ...f.spec.rows].map((row) => row.map(readPlain))
}
/** ln K as a sum, not a fraction of products. */
const quotientOf = (terms: Term[], c: (formula: string) => number) => Math.exp(terms.reduce((sum, t) => sum + (t.right ? 1 : -1) * t.n * Math.log(c(t.formula)), 0))
const number = (text: string): number => {
  const m = /^([\d.]+)(?: ?× ?10\^\(?(-?\d+)\)?)?$/.exec(text.trim())
  if (!m) throw new Error(`cannot read “${text}”`)
  return Number(m[1]) * 10 ** Number(m[2] ?? 0)
}
const kIn = (text: string) => number(/K = (\d+(?:\.\d+)?(?: ?× ?10\^\(?-?\d+\)?)?)/.exec(readPlain(text))![1]!)
/** The last bits of a logarithm are dust, and a rounding edge may lie there. */
const tidy = (x: number) => Number(x.toPrecision(11))

solveAgain(EQUILIBRIUM, 'eq.expression', (p) => ({
  a: readEquation(p.display![0]!).map((t) => `${t.formula}=${t.state === 'g' ? `${t.right ? 't' : 'b'}${t.n}` : 'o'}`).join(';'),
  b: kIn(p.parts[1]!.ask!) > 1 ? 'products' : 'reactants',
}))

solveAgain(EQUILIBRIUM, 'eq.constant', (p) => {
  const terms = readEquation(p.display![0]!)
  const [head, row] = table(p) as [string[], string[]]
  const text = (formula: string) => row[head.indexOf(`[${formula}]`)]!
  const missing = terms.find((t) => text(t.formula) === '?')
  if (!missing) {
    const k = quotientOf(terms, (f) => Number(text(f)))
    return { a: tidy(k), b: k > 1 ? 'products' : 'reactants' }
  }
  const k = kIn(p.prompt)
  // The missing one has the coefficient 1. By halving: the concentration at which the fraction becomes K.
  let [lo, hi] = [1e-6, 1e6]
  for (let i = 0; i < 200; i++) {
    const mid = Math.sqrt(lo * hi)
    const q = quotientOf(terms, (f) => (f === missing.formula ? mid : Number(text(f))))
    if (q < k === missing.right) lo = mid
    else hi = mid
  }
  return { a: tidy(lo), b: k > 1 ? 'products' : 'reactants' }
})

solveAgain(EQUILIBRIUM, 'eq.table', (p) => {
  const terms = readEquation(p.display![0]!)
  const [head, start, , end] = table(p) as [string[], string[], string[], string[]]
  const words = readPlain(p.prompt)
  const [c0, c1] = [...words.matchAll(/(\d\.\d{3}) mol\/L/g)].map((m) => Number(m[1])) as [number, number]
  const known = terms.find((t) => end[head.indexOf(`[${t.formula}]`)] !== '?')!
  expect(Number(end[head.indexOf(`[${known.formula}]`)])).toBe(c1)
  expect(start.slice(1).map(Number)).toEqual(terms.map((t) => (t.right ? 0 : c0)))
  const extent = c1 / known.n
  const at = (t: Term) => (t.right ? 0 : c0) + (t.right ? 1 : -1) * t.n * extent
  const asked = terms.find((t) => `[${t.formula}] at equilibrium` === readPlain(p.parts[1]!.label))!
  return { a: tidy(asked.n * extent), b: tidy(at(asked)), c: tidy(quotientOf(terms, (f) => at(terms.find((t) => t.formula === f)!))) }
})

solveAgain(EQUILIBRIUM, 'eq.quotient', (p) => {
  const [head, row] = table(p) as [string[], string[]]
  const q = quotientOf(readEquation(p.display![0]!), (f) => Number(row[head.indexOf(`[${f}]`)]))
  return { a: tidy(q), b: q < kIn(p.prompt) ? 'right' : 'left' }
})

/** Q after the change, with every gas at 1 mol/L before it, or for a temperature the sign of the change of ln K. */
solveAgain(EQUILIBRIUM, 'eq.shift', (p) => {
  const terms = readEquation(p.display![0]!)
  const heat = Number(/ΔH = ([+-]\d+) kJ/.exec(readPlain(p.display![1]!))![1])
  const said = readPlain(p.prompt).replace('This reaction is at equilibrium in a closed container. ', '')
  const gases = terms.filter((t) => t.state === 'g')
  const warmer = /heated|raised|warmed/.test(said) ? 1 : /cooled|lowered/.test(said) ? -1 : 0
  if (warmer) {
    const up = warmer * heat > 0
    return { a: up ? 'products' : 'reactants', b: up ? 'larger' : 'smaller' }
  }
  const crowding = /cut|squeezed/.test(said) ? 2 : /doubled|three times/.test(said) ? 0.5 : 1
  const named = terms.find((t) => new RegExp(`(?:more|Extra|More|of the|Some) ${t.formula}(?![A-Za-z0-9])`).test(said))
  expect([crowding !== 1, named !== undefined, /catalyst/.test(said)].filter(Boolean), said).toHaveLength(1)
  const factor = /more|Extra|More/.test(said) ? 2 : 0.5
  const q = quotientOf(gases, (f) => crowding * (f === named?.formula ? factor : 1))
  return { a: Math.abs(q - 1) < 1e-9 ? 'none' : q < 1 ? 'products' : 'reactants', b: 'same' }
})

// --- what the kit does not look at --------------------------------------------------------------------------------------

it('the size of K, the mixture and the reaction always agree', () => {
  for (const { seed, draft } of draws('eq.constant')) {
    const { reaction, amounts, k } = draft.params as { reaction: string; amounts: string; k: number }
    const row = GASES.find((r) => `eq.${r.id}` === reaction.replace('.back', ''))!
    const r = reaction.endsWith('.back') ? row.back : row.forward
    const c = amounts.split(', ').map(Number)
    const sum = (side: string) => r.species.reduce((s, x, i) => s + (x.side === side ? c[i]! : 0), 0)
    expect(k > 1 ? sum('product') > sum('reactant') : sum('product') < sum('reactant'), `seed ${seed}`).toBe(true)
    expect((row.favors === 'products') !== reaction.endsWith('.back'), `seed ${seed}`).toBe(k > 1)
  }
})

it('a table never asks for the number it has just printed, and a wrong button always has a name', () => {
  for (const { seed, draft } of draws('eq.table')) expect(verdict(draft, 'a', (draft.params!.found as number).toFixed(3)), `seed ${seed}`).toBe('eq_change_ratio_ignored')
  for (const { seed, draft } of draws('eq.shift')) expect([slipsOf(draft, 'a').length, slipsOf(draft, 'b').length], `seed ${seed}`).toEqual([2, 2])
  for (const { seed, draft } of draws('eq.quotient')) {
    const { amounts, k } = draft.params as { amounts: string; k: number }
    expect(amounts.split(', ').length, `seed ${seed}`).toBeGreaterThan(1)
    const q = (part(draft, 'a') as { value: number }).value
    expect(Math.max(q / k, k / q), `seed ${seed}`).toBeGreaterThanOrEqual(1.25)
  }
})

describe('the words fit the K of the problem', () => {
  const heated = (id: string, back: boolean, kind: 'heat' | 'cool') => {
    const row = rowOf(id)
    return part(shiftDraft(back ? row.back : row.forward, back ? -row.heat : row.heat, { kind }), 'b').reveal.at(-1)!
  }
  it('eq.shift b: K with no bottom, or with a bare one on top', () => {
    expect(heated('lime', true, 'cool')).toBe('The temperature changed, so K changed. The shift toward the products uses up some CO₂. In K, it stands on the bottom, with only a one on top. The bottom gets smaller, so K is larger.')
    expect(heated('nh4hs', true, 'cool')).toMatch(/uses up some NH₃ and H₂S\. In K, they stand on the bottom, with only a one on top\. The bottom gets smaller, so K is larger\.$/)
    expect(heated('lime', true, 'heat')).toMatch(/toward the reactants makes more CO₂\. .* The bottom gets larger, so K is smaller\.$/)
    expect(heated('lime', false, 'cool')).toMatch(/toward the reactants uses up some CO₂\. Nothing else stands in K, so K is smaller\.$/)
    expect(heated('nh4hs', false, 'heat')).toMatch(/toward the products makes more NH₃ and H₂S\. Nothing else stands in K, so K is larger\.$/)
    expect(heated('nh3', false, 'heat')).toMatch(/toward the reactants makes the bottom of the fraction larger and the top smaller, so K is smaller\.$/)
  })

  it('eq.expression b: "top and bottom" only where there are both, and the right amount of gas', () => {
    const shapes = new Set<string>()
    for (const { seed, draft } of draws('eq.expression', 120)) {
      const [a, b] = [part(draft, 'a'), part(draft, 'b')]
      const law = (a as { answer: string }).answer
      const shape = !/=b/.test(law) ? 'top' : !/=t/.test(law) ? 'bottom' : 'both'
      shapes.add(shape)
      const texts = [b.nudge, b.wrongNote, ...b.traps.map((t) => t.witness), ...b.reveal]
      if (shape === 'both') continue
      for (const text of texts) expect(text, `seed ${seed}`).not.toMatch(/fraction|top and|substances stand on top/)
      const large = (draft.params!.k as number) > 1
      expect(b.reveal.join(' '), `seed ${seed}`).toMatch((shape === 'top') === large ? /a lot of the gas/ : /very little of the gas/)
      expect(b.nudge, `seed ${seed}`).not.toMatch(/product|reactant/)
    }
    expect([...shapes].sort()).toEqual(['both', 'bottom', 'top'])
    expect(part(expressionDraft(rowOf('lime').back, 4e8), 'b').reveal).toEqual(['$K = \\frac{1}{[\\mathrm{CO_2}]}$ is far above one, so there is very little of the gas at equilibrium. The gas is on the side of the reactants, so the products are favored.'])
    expect(part(expressionDraft(rowOf('soda').forward, 4e-8), 'b').reveal[0]).toMatch(/is far below one, so there is very little of the gases at equilibrium\. The gases are on the side of the products, so the reactants are favored\.$/)
  })

  it('worked numbers have no bare decimal point', () => {
    expect([20, 60, 5, 100, 1230, 20.5, 0.36, 0.0027].map(plain)).toEqual(['20', '60', '5', '100', '1230', '20.5', '0.36', '0.0027'])
    for (const id of ['eq.constant', 'eq.table', 'eq.quotient'])
      for (const { seed, draft } of draws(id, 60)) for (const line of draft.parts.flatMap((q) => q.reveal)) expect(line, `${id} ${seed}`).not.toMatch(/\d\.(?!\d)(?!$)/)
    const draft = constantDraft(rowOf('no2').forward, [0.4, 0.2], { formula: 'N2O4', k: 20 })
    expect(part(draft, 'a').reveal.at(-1)).toContain('(20.0)')
  })

  it('only a gas is let into the container', () => {
    let solids = 0
    for (const { seed, draft } of draws('eq.shift', 400)) {
      const said = readPlain(draft.prompt)
      if (draft.params!.variant !== 'solid') continue
      solids++
      expect(said, `seed ${seed}`).not.toMatch(/let into/)
      // That it is a solid is for her to notice.
      expect(said, `seed ${seed}`).not.toMatch(/solid|pile|heap/)
    }
    expect(solids).toBeGreaterThan(20)
  })
})

describe('eq.table, the change and the last row', () => {
  const cells = (draft: PartsDraft, id: string) => {
    const f = part(draft, id).figureAfter!
    if (f.kind !== 'table') throw new Error('no table')
    return f.spec.rows
  }
  it('the change is right with the minus sign the table gives it', () => {
    for (const { seed, draft } of draws('eq.table', 60)) {
      const used = (part(draft, 'a') as { answer: string }).answer
      expect([verdict(draft, 'a', used), verdict(draft, 'a', `-${used}`), verdict(draft, 'a', `−${used}`)], `seed ${seed}`).toEqual(['correct', 'correct', 'correct'])
      expect(verdict(draft, 'b', `-${(part(draft, 'b') as { answer: string }).answer}`), `seed ${seed}`).toBe('wrong')
      expect(cells(draft, 'a')[1]!.join(' '), `seed ${seed}`).toContain(`−${used}`)
    }
  })
  it('N₂ and H₂ from NH₃, step by step', () => {
    const draft = tableDraft(TABLE_REACTIONS.nh3, { start: 1.2, measured: 'N2', found: 0.13, asked: 'NH3' })
    expect(readPlain(part(draft, 'c').reveal[0]!)).toMatch(/0\.130 × .*3.*1.* = 0\.390 mol\/L/)
    expect(cells(draft, 'c')).toEqual([['Start', '1.200', '0', '0'], ['Change', '−0.260', '+0.130', '+0.390'], ['Equilibrium', '0.940', '0.130', '0.390']])
  })
  it('a second reactant', () => {
    const draft = tableDraft(TABLE_REACTIONS.hi, { start: 1.5, measured: 'HI', found: 1.72, asked: 'H2' })
    expect(readPlain(part(draft, 'c').reveal[0]!)).toBe('As much I2 reacted as H2: [I_2] = 1.500 - 0.860 = 0.640 mol/L.')
    expect(cells(draft, 'c')[2]).toEqual(['Equilibrium', '0.640', '0.640', '1.720'])
  })
  it('the full table opens only with the last part, and every column adds up', () => {
    for (const { seed, draft } of draws('eq.table', 60)) {
      expect(cells(draft, 'b').flat(), `seed ${seed}`).toContain('?')
      const [start, change, end] = cells(draft, 'c').map((row) => row.slice(1).map((x) => Number(x.replace('−', '-')))) as [number[], number[], number[]]
      start.forEach((x, i) => expect(x + change[i]!, `seed ${seed}`).toBeCloseTo(end[i]!, 9))
    }
  })
})
