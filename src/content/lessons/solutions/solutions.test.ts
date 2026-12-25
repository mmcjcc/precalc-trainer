/** Chapter 16, first part: the kit's standard tests, every case worked by hand, and each problem type solved again from its words. */
import { describe, expect, it } from 'vitest'
import { gradePart } from '@/content/parts/grade'
import type { PartsAnswer } from '@/content/parts/types'
import { expectDraft, lessonContract, solveAgain } from '@/content/parts/testing'
import { SOLUTIONS } from '.'
import { coolingsFor, curveDraft, heldFor, SOLUBILITY, TEMPERATURES, temperaturesFor, toleranceOf } from './curve'
import { dilutionDraft, STOCKS } from './dilution'
import { gasOf, henryDraft } from './henry'
import { molalityDraft, soluteDraft } from './molality'
import { findDraft, gramsDraft, volumeDraft } from './molarity'
import { BY_MASS, BY_VOLUME, percentDraft } from './percent'
import { soluteOf } from './write'

lessonContract(SOLUTIONS, {
  cardNumbers: { numbers: [1000], reason: 'milliliters to liters and grams to kilograms are the rule itself' },
})

// Where the spec gives a slip whose next digit is a 5, it is not listed here: the kit keeps such a slip apart from the traps, in `moreTraps`.

describe('sn.curve, by hand', () => {
  it('potassium nitrate in 250 g of water', () =>
    expectDraft(curveDraft({ salt: 'KNO3', water: 250, t: 40, tb: 60, x: 140, from: 50, to: 20 }, 'graph'), { a: '157.5', b: 'unsaturated', c: '132.5' }, {
      a: { sn_per_100_kept: '63' },
      b: { sn_saturation_backwards: 'supersaturated' },
      c: { sn_left_in_solution: '80', sn_per_100_kept: '53' },
    }))
  it('potassium chloride in 50 g of water, just full', () =>
    expectDraft(curveDraft({ salt: 'KCl', water: 50, t: 50, tb: 30, x: 18.5, from: 60, to: 20 }, 'table'), { a: '21.5', b: 'saturated', c: '6' }, {
      a: { sn_per_100_kept: '43' },
      b: { sn_per_100_kept: 'unsaturated' },
      c: { sn_left_in_solution: '17', sn_per_100_kept: '12' },
    }))
  it('ammonium chloride in 200 g of water, over the limit', () =>
    expectDraft(curveDraft({ salt: 'NH4Cl', water: 200, t: 30, tb: 30, x: 90, from: 60, to: 30 }, 'table'), { a: '82', b: 'supersaturated', c: '28' }, {
      a: { sn_per_100_kept: '41' },
      b: { sn_saturation_backwards: 'unsaturated' },
      c: { sn_left_in_solution: '82', sn_per_100_kept: '14' },
    }))
  it('sodium nitrate in 150 g of water', () =>
    expectDraft(curveDraft({ salt: 'NaNO3', water: 150, t: 20, tb: 20, x: 110, from: 50, to: 20 }, 'graph'), { a: '132', b: 'unsaturated', c: '39' }, {
      a: { sn_per_100_kept: '88' },
      b: { sn_saturation_backwards: 'supersaturated' },
      c: { sn_left_in_solution: '132', sn_per_100_kept: '26' },
    }))
  it('says both ways to get there when comparing with 100 g of water gives the same wrong word', () => {
    // 63 g is the most for 100 g of water, 157.5 g for 250 g: 140 g is over the one and under the other.
    const b = curveDraft({ salt: 'KNO3', water: 250, t: 50, tb: 40, x: 140, from: 50, to: 20 }, 'graph').parts[1]!
    expect(gradePart(b, { b: 'supersaturated' })).toMatchObject({ verdict: 'mistake', witness: expect.stringContaining('compared the 140 g with the most for 100 g of water') })
  })
  it('the solubilities are the ones that were checked', () => {
    expect(TEMPERATURES).toEqual([0, 10, 20, 30, 40, 50, 60])
    expect(SOLUBILITY).toEqual({ KNO3: [13, 21, 32, 46, 63, 85, 109], KCl: [28, 31, 34, 37, 40, 43, 46], NH4Cl: [29, 33, 37, 41, 46, 50, 55], NaNO3: [73, 80, 88, 96, 105, 114, 124], KClO3: [3, 5, 7, 10, 14, 19, 24] })
  })
  it('refuses a cooling whose slip could pass for the answer', () => {
    const has = (salt: string, water: number, from: number, to: number, salts = [salt]) => coolingsFor(salt, water, toleranceOf('graph', water), salts).some(([x, y]) => x === from && y === to)
    // 77.5 g fall out and 80 g stay: a reading off by 5 g is allowed there.
    expect(has('KNO3', 250, 40, 20)).toBe(false)
    expect(has('KNO3', 250, 50, 20)).toBe(true)
    // 21 g fall out of 50 g of water, and the curve itself says 21 at 10 °C.
    expect(has('KNO3', 50, 40, 10)).toBe(false)
    // 20 g fall out, and 15 g on the curve of potassium chloride: fine only when that curve is not there.
    expect(has('NH4Cl', 250, 30, 10)).toBe(true)
    expect(has('NH4Cl', 250, 30, 10, ['KCl', 'NH4Cl'])).toBe(false)
    expect(heldFor('unsaturated', 40, 5).at(-1)).toBe(35)
    expect(heldFor('supersaturated', 100, 3)[0]).toBe(108)
  })
  it('refuses a temperature where the next curve, or the next temperature, reads the same', () => {
    const at = (salt: string, water: number, salts = [salt]) => temperaturesFor(salt, water, toleranceOf('graph', water), salts)
    expect(at('NH4Cl', 400)).toContain(10)
    expect(at('NH4Cl', 400, ['KCl', 'NH4Cl'])).not.toContain(10)
    // 3, 5 and 7 g at 0, 10 and 20 °C.
    expect(at('KClO3', 300)).toEqual([30, 40, 50, 60])
  })
  it('allows a gram or two for 100 g of water on a graph, and only rounding in a table', () => {
    const c = { salt: 'KNO3', water: 250, t: 0, tb: 60, x: 140, from: 50, to: 20 }
    const verdict = (shown: 'graph' | 'table', typed: string) => gradePart(curveDraft(c, shown).parts[0]!, { a: typed }).verdict
    expect(['32.5', '32', '33', '30', '35'].map((x) => verdict('table', x))).toEqual(['correct', 'correct', 'correct', 'wrong', 'wrong'])
    expect(['32.5', '28', '37', '27', '38'].map((x) => verdict('graph', x))).toEqual(['correct', 'correct', 'correct', 'wrong', 'wrong'])
  })
  it('says for this much water how far off the limit may come out', () => {
    const hint = (water: number, shown: 'graph' | 'table') => curveDraft({ salt: 'KNO3', water, t: 40, tb: 60, x: 140, from: 50, to: 20 }, shown).parts[1]!.hint
    expect(hint(50, 'graph')).toContain('for 50 g of water can come out 1 g too high or too low')
    expect(hint(300, 'graph')).toContain('for 300 g of water can come out 6 g too high or too low')
    expect(hint(300, 'table')).toContain('exact')
  })
  it('does not blame the 100 g of water alone when a full solution was read a little off', () => {
    const typed = (shown: 'graph' | 'table') => gradePart(curveDraft({ salt: 'KNO3', water: 50, t: 40, tb: 60, x: 54.5, from: 50, to: 0 }, shown).parts[1]!, { b: 'unsaturated' })
    expect(typed('graph')).toMatchObject({ verdict: 'mistake', mistake: 'sn_per_100_kept', witness: expect.stringMatching(/^Either .+ or your reading was a little off/) })
    expect(typed('table')).toMatchObject({ verdict: 'mistake', witness: expect.not.stringContaining('reading') })
  })
})

describe('sn.henry, by hand', () => {
  const draft = (warmer: boolean, s1: string, p1: string, given: string, wanted: 'solubility' | 'pressure' = 'solubility') => henryDraft(gasOf('O2'), warmer ? { from: 5, to: 25 } : { from: 25, to: 5 }, { s1, p1, given, wanted })
  it('more pressure, warmed', () => expectDraft(draft(true, '0.0360', '1.20', '3.10'), { a: 'less', b: '0.0930' }, { a: { sn_gas_like_solid: 'more' }, b: { sn_henry_flipped: '0.0139' } }))
  it('less pressure, cooled', () => expectDraft(draft(false, '0.620', '4.40', '0.985'), { a: 'more', b: '0.139' }, { a: { sn_gas_like_solid: 'less' }, b: { sn_henry_flipped: '2.77' } }))
  it('small numbers', () => expectDraft(draft(true, '0.0145', '0.940', '2.65'), { a: 'less', b: '0.0409' }, { b: { sn_henry_flipped: '0.00514' } }))
  it('the pressure for a wanted solubility', () => expectDraft(draft(true, '0.0420', '1.25', '0.109', 'pressure'), { b: '3.24' }, { b: { sn_henry_flipped: '0.482' } }))
})

describe('sn.percent, by hand', () => {
  const mass = (solute: string, other: string, amount: string, percent: string, water = true) => percentDraft('mass', BY_MASS[0]!, { solute, other, amount, percent, water })
  it('18.0 g in 132 g of water', () => expectDraft(mass('18.0', '132', '245', '8.50'), { a: '12.0', b: '20.8', c: '224' }, { a: { mo_percent_part_over_part: '13.6' }, b: { at_percent_not_decimal: '2080' } }))
  // Dividing by the water alone gives 8.6957 here.
  it('6.40 g in 73.6 g of water', () => expectDraft(mass('6.40', '73.6', '372', '4.20'), { a: '8.00', b: '15.6', c: '356' }, { b: { at_percent_not_decimal: '1560' } }))
  it('ethanol by volume', () => {
    const d = percentDraft('volume', BY_VOLUME[0]!, { solute: '48.0', other: '325', amount: '212', percent: '12.5', water: false })
    expectDraft(d, { a: '14.8', b: '26.5' }, { a: { mo_percent_part_over_part: '17.3' }, b: { at_percent_not_decimal: '2650' } })
    // 48.0 ÷ (325 + 48.0) × 100 = 12.87
    expect(gradePart(d.parts[0]!, { a: '12.9' })).toMatchObject({ mistake: 'mo_percent_part_over_part', witness: expect.stringContaining('added') })
    expect(d.parts).toHaveLength(2)
  })
  it('27.5 g in 165 g of water', () => expectDraft(mass('27.5', '165', '585', '0.920', false), { a: '14.3', b: '5.38' }, { a: { mo_percent_part_over_part: '16.7' }, b: { at_percent_not_decimal: '538' } }))
})

describe('sn.molarity, by hand', () => {
  it('14.6 g NaCl in 325 mL', () => expectDraft(findDraft(soluteOf('NaCl'), '14.6', '325'), { a: '0.250', b: '0.769' }, { a: { mo_molar_mass_inverted: '853' }, b: { sn_ml_not_l: '7.69 x 10^-4', sn_grams_for_moles: '44.9', sn_molarity_inverted: '1.30' } }))
  it('8.42 g KOH in 615 mL', () => expectDraft(findDraft(soluteOf('KOH'), '8.42', '615'), { a: '0.150', b: '0.244' }, { a: { mo_molar_mass_inverted: '472' }, b: { sn_ml_not_l: '2.44 x 10^-4', sn_grams_for_moles: '13.7', sn_molarity_inverted: '4.10' } }))
  it('grams of glucose', () => expectDraft(gramsDraft(soluteOf('C6H12O6'), '475', '0.152'), { a: '0.0722', b: '13.0' }, { a: { sn_ml_not_l: '72.2' }, b: { mo_stopped_at_moles: '0.0722', sn_volume_left_out: '27.4', sn_ml_not_l: '1.30 x 10^4' } }))
  // 0.162 × 0.475 × 29.02 = 2.233, with one atom each of C, H and O
  it('grams of glucose, subscripts ignored', () => expect(gradePart(gramsDraft(soluteOf('C6H12O6'), '475', '0.162').parts[1]!, { b: '2.23' })).toMatchObject({ mistake: 'mo_subscripts_ignored' }))
  // Moles times molarity gives 0.7695 here; with 2.35 mol/L it is 0.8037, and 0.342 ÷ 2.35 = 0.14553 L.
  it('the volume that holds 0.342 mol', () => {
    expectDraft(volumeDraft(soluteOf('KNO3'), '0.342', '2.25'), { a: '0.152', b: '152' }, { b: { sn_ml_not_l: '0.152' } })
    expectDraft(volumeDraft(soluteOf('KNO3'), '0.342', '2.35'), { a: '0.146', b: '146' }, { a: { sn_molarity_inverted: '0.804' } })
  })
})

describe('sn.dilution, by hand', () => {
  const draft = (c: Parameters<typeof dilutionDraft>[1]) => dilutionDraft(STOCKS[0]!, c)
  it('stock for 475 mL', () => expectDraft(draft({ m1: '6.00', m2: '0.240', v2: '475' }), { a: '19.0', b: '456' }, { a: { sn_dilution_flipped: '11900' }, b: { sn_total_as_added: '475' } }))
  it('stock for 365 mL', () => expectDraft(draft({ m1: '12.0', m2: '1.50', v2: '365' }), { a: '45.6', b: '319' }, { a: { sn_dilution_flipped: '2920' }, b: { sn_total_as_added: '365' } }))
  it('the new molarity', () => expectDraft(draft({ m1: '2.40', v1: '32.0', v2: '215' }), { a: '0.357', b: '183' }, { a: { sn_dilution_flipped: '16.1', sn_total_as_added: '0.311' }, b: { sn_total_as_added: '215' } }))
  // 2.40 × 32.0 ÷ (215 − 32.0) = 0.4197
  it('the new molarity, divided by the water alone', () => expect(gradePart(draft({ m1: '2.40', v1: '32.0', v2: '215' }).parts[0]!, { a: '0.420' })).toMatchObject({ mistake: 'sn_total_as_added', witness: expect.stringContaining('water alone') }))
  it('the final volume', () => expectDraft(draft({ m1: '3.00', v1: '18.2', m2: '0.125' }), { a: '437', b: '419' }, { a: { sn_dilution_flipped: '0.758' }, b: { sn_total_as_added: '437' } }))
})

describe('sn.molality, by hand', () => {
  it('9.12 g glucose in 175 g', () => expectDraft(molalityDraft(soluteOf('C6H12O6'), '9.12', '175'), { a: '0.0506', b: '0.289' }, { a: { mo_molar_mass_inverted: '1640' }, b: { sn_solution_for_solvent: '0.275', sn_grams_not_kg: '2.89 x 10^-4', sn_grams_for_moles: '52.1' } }))
  it('24.3 g NaCl in 655 g', () => expectDraft(molalityDraft(soluteOf('NaCl'), '24.3', '655'), { a: '0.416', b: '0.635' }, { a: { mo_molar_mass_inverted: '1420' }, b: { sn_solution_for_solvent: '0.612', sn_grams_not_kg: '6.35 x 10^-4', sn_grams_for_moles: '37.1' } }))
  it('46.5 g ethylene glycol in 285 g', () => expectDraft(molalityDraft(soluteOf('C2H6O2'), '46.5', '285'), { a: '0.749', b: '2.63' }, { a: { mo_molar_mass_inverted: '2890' }, b: { sn_solution_for_solvent: '2.26', sn_grams_not_kg: '0.00263', sn_grams_for_moles: '163' } }))
  it('grams of sodium nitrate', () => expectDraft(soluteDraft(soluteOf('NaNO3'), '0.480', '325'), { a: '0.156', b: '13.3' }, { a: { sn_grams_not_kg: '156' }, b: { mo_stopped_at_moles: '0.156', sn_volume_left_out: '40.8', mo_subscripts_ignored: '8.27' } }))
})

// --- solved again from the printed words, with atomic masses of its own and plain Math --------------------------------

/** Typed here by hand from a periodic table. */
const MASS: Record<string, number> = { H: 1.01, C: 12.01, N: 14.01, O: 16, Na: 22.99, Mg: 24.31, S: 32.06, Cl: 35.45, K: 39.1, Ca: 40.08, Cu: 63.55, Br: 79.9, Ag: 107.87, I: 126.9 }
const plain = (text: string): string => text.replace(/[₀-₉]/g, (d) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(d)))
function gramsPerMole(formula: string): number {
  const open = formula.replace(/\(NH4\)2/, 'N2H8')
  return [...open.matchAll(/([A-Z][a-z]?)(\d*)/g)].reduce((sum, [, el, n]) => sum + MASS[el!]! * Number(n || 1), 0)
}
const words = (p: PartsAnswer): string => plain([p.prompt, ...p.parts.map((x) => x.ask ?? '')].join(' '))
const number = (text: string, unit: RegExp): number => {
  const m = new RegExp(`([\\d.,]+) ${unit.source}`).exec(text)
  if (!m) throw new Error(`no ${unit.source} in “${text}”`)
  return Number(m[1]!.replace(',', ''))
}
/** The solute's formula, in the prompt or on a label. */
const formulaIn = (text: string): string => /(?<![A-Za-z0-9(])(\(NH4\)2SO4|[A-Z][A-Za-z0-9]*(?:\d|[A-Z][a-z]?)[A-Za-z0-9]*)(?![a-z])/.exec(text)![1]!

/** The answer of the first part typed once more in the second always has a name. */
function expectAgain(p: PartsAnswer, id: string): void {
  expect(gradePart(p.parts[1]!, { b: String(p.parts[0]!.answer) }), p.prompt).toMatchObject({ verdict: 'mistake', mistake: id })
}

solveAgain(SOLUTIONS, 'sn.curve', (p) => {
  const text = words(p)
  const figure = p.figures![0]!
  const water = number(p.prompt.split('100 g of water.')[1]!, /g of water/)
  const formula = /, ([A-Z][A-Za-z0-9]+),/.exec(plain(p.prompt))![1]!
  // From the picture itself: the drawn curve, or the column of the table.
  const at = (t: number, salt = formula): number => {
    if (figure.kind === 'table') return Number(figure.spec.rows.find((r) => r[0] === `${t} °C`)![figure.spec.head.findIndex((h) => plain(h) === salt)])
    if (figure.kind !== 'chart' || figure.spec.kind !== 'line') throw new Error('no curve')
    return figure.spec.series.find((s) => plain(s.label!) === salt)!.points.find(([x]) => x === t)![1]
  }
  const [t, tb, from, to] = [...text.matchAll(/(\d+) °C/g)].map((m) => Number(m[1])) as [number, number, number, number]
  const held = number(text, new RegExp(`g of ${formula} in`))
  const most = (at(tb) / 100) * water
  const w = water / 100
  const all = figure.kind === 'table' ? figure.spec.head.slice(1).map(plain) : figure.kind === 'chart' && figure.spec.kind === 'line' ? figure.spec.series.map((s) => plain(s.label!)) : []
  const temperatures = [0, 10, 20, 30, 40, 50, 60]
  const near = (x: number) => [x - 10, x + 10].filter((y) => temperatures.includes(y))
  // A number copied off the figure, the wrong curve and the next temperature are all wrong answers.
  const wrong = (part: number, id: string, typed: number) => expect(gradePart(p.parts[part]!, { [id]: String(Number(typed.toFixed(3))) }).verdict, `${p.prompt} ${id}: ${typed}`).not.toBe('correct')
  wrong(0, 'a', at(t))
  for (const x of near(t)) wrong(0, 'a', at(x) * w)
  for (const x of [at(from), at(to), at(from) * w, at(to) * w, at(from) - at(to)]) wrong(2, 'c', x)
  for (const x of near(from)) wrong(2, 'c', (at(x) - at(to)) * w)
  for (const x of near(to)) wrong(2, 'c', (at(from) - at(x)) * w)
  for (const other of all.filter((s) => s !== formula)) {
    wrong(0, 'a', at(t, other) * w)
    wrong(2, 'c', (at(from, other) - at(to, other)) * w)
  }
  // Nothing is estimated in a table, so there a gram off is an error in the arithmetic.
  if (figure.kind === 'table') for (const off of [-1, 1]) {
    wrong(0, 'a', at(t) * w + off)
    wrong(2, 'c', (at(from) - at(to)) * w + off)
  }
  return { a: (at(t) / 100) * water, b: Math.abs(held - most) < 1e-9 ? 'saturated' : held < most ? 'unsaturated' : 'supersaturated', c: (at(from) / 100) * water - (at(to) / 100) * water }
})

solveAgain(SOLUTIONS, 'sn.henry', (p) => {
  const [warm, ask] = [p.parts[0]!.ask!, p.parts[1]!.ask!]
  const [from, to] = [...warm.matchAll(/(\d+) °C/g)].map((m) => Number(m[1])) as [number, number]
  // How much gas one atmosphere pushes in; then the same for the other pressure, or back.
  const perAtm = number(ask, /g of/) / number(ask, /atm/)
  const second = ask.slice(ask.indexOf('atm.') + 4)
  return { a: to > from ? 'less' : 'more', b: /What pressure/.test(second) ? number(second, /g dissolve/) / perAtm : number(second, /atm/) * perAtm }
})

solveAgain(SOLUTIONS, 'sn.percent', (p) => {
  const [text, ask] = [p.prompt, p.parts[1]!.ask!]
  const mass = /by mass/.test(p.parts[0]!.ask!)
  const solute = number(text, mass ? /g of (?!water)/ : /mL of (?!solution|finished|a solution)/)
  const whole = mass ? solute + number(text, /g of water/) : number(text, /mL of (?:solution|finished|a solution)/)
  const part = number(ask, /% /) / 100
  const bottle = number(ask, /(?:g|mL) of a solution/)
  return { a: (100 * solute) / whole, b: bottle * part, ...(p.parts[2] ? { c: bottle * (1 - part) } : {}) }
})

solveAgain(SOLUTIONS, 'sn.molarity', (p) => {
  const text = plain(p.prompt)
  const variant = p.parts[0]!.label.startsWith('Liters') ? 'volume' : p.parts[1]!.label === 'Molarity' ? 'find' : 'grams'
  if (variant === 'volume') {
    const liters = number(text, /mol of/) / number(text, /mol\/L/)
    expectAgain(p, 'sn_ml_not_l')
    return { a: liters, b: liters * 1000 }
  }
  const M = gramsPerMole(formulaIn(text))
  const liters = number(text, /mL/) / 1000
  if (variant === 'find') return { a: number(text, /g of/) / M, b: number(text, /g of/) / (M * liters) }
  const moles = number(text, /mol\/L/) * liters
  expectAgain(p, 'mo_stopped_at_moles')
  return { a: moles, b: moles * M }
})

solveAgain(SOLUTIONS, 'sn.dilution', (p) => {
  const text = p.prompt
  const volumes = [...text.matchAll(/([\d.]+) mL/g)].map((m) => Number(m[1])).sort((a, b) => a - b)
  const molarities = [...text.matchAll(/([\d.]+) mol\/L/g)].map((m) => Number(m[1])).sort((a, b) => a - b)
  // The strong one is the stock and the small volume is the stock: millimoles are the same before and after.
  const typed = (n: number) => gradePart(p.parts[1]!, { b: String(n) })
  if (molarities.length === 1) expect(typed(volumes[1]!)).toMatchObject({ mistake: 'sn_total_as_added' })
  if (molarities.length === 1) return { a: (molarities[0]! * volumes[0]!) / volumes[1]!, b: volumes[1]! - volumes[0]! }
  const [weak, strong] = molarities as [number, number]
  if (/stock solution do you need/.test(p.parts[0]!.ask!)) {
    const stock = (weak * volumes[0]!) / strong
    expect(typed(volumes[0]!)).toMatchObject({ mistake: 'sn_total_as_added' })
    return { a: stock, b: volumes[0]! - stock }
  }
  const total = (strong * volumes[0]!) / weak
  expectAgain(p, 'sn_total_as_added')
  return { a: total, b: total - volumes[0]! }
})

solveAgain(SOLUTIONS, 'sn.molality', (p) => {
  const text = plain(p.prompt)
  const M = gramsPerMole(formulaIn(text))
  const kilos = number(text, /g of water/) / 1000
  if (p.parts[1]!.label === 'Molality') {
    const moles = number(text, /g of (?!water)/) / M
    return { a: moles, b: moles / kilos }
  }
  const moles = number(text, /mol\/kg/) * kilos
  expectAgain(p, 'mo_stopped_at_moles')
  return { a: moles, b: moles * M }
})
