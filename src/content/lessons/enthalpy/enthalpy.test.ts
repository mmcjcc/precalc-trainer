/** Chapter 17, second part: the kit's standard tests, every case worked by hand, and each problem type solved again from its words. */
import { describe, expect, it } from 'vitest'
import { speciesIn } from '@/content/chemistry/equations'
import { issuesOf } from '@/content/parts/check'
import { assemble } from '@/content/parts/define'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, solveAgain } from '@/content/parts/testing'
import type { PartsAnswer, PartsDraft } from '@/content/parts/types'
// Their mistakes are used here too.
import '../heatFlow'
import '../stoichiometry'
import { ENTHALPY } from '.'
import { gramsDraft, heatDraft } from './equation'
import { EQUATIONS, kJ, line, thermo } from './equations'
import { FORMATION, tenths } from './facts'
import { askable, formationDraft, POOL, unknownDraft } from './formation'
import { hessCase, hessDraft, net, SETS } from './hess'

lessonContract(ENTHALPY)

// A slip whose next figure is a 5 gets no name (she could have rounded either way), so 0.6535 mol of iron and 85.46 kJ for nitrogen monoxide are not here.
describe('he.equation, by hand', () => {
  const at = (id: string, formula: string) => [thermo(id), speciesIn(thermo(id).r, formula)] as const
  it('24.1 g of methane', () => expectDraft(heatDraft(...at('b.ch4', 'CH4'), '24.1'), { a: 'exo-products', b: '-1340' }, { a: { th_sign_flipped: 'endo-reactants', he_side_mixed_up: 'exo-reactants' }, b: { th_sign_flipped: '1340', mo_stopped_at_moles: '1.50' } }))
  it('36.5 g of iron', () => expectDraft(heatDraft(...at('fe2o3', 'Fe'), '36.5'), { a: 'exo-products', b: '-269' }, { a: { th_sign_flipped: 'endo-reactants' }, b: { th_sign_flipped: '269', he_coefficient_ignored: '-1080' } }))
  it('14.2 g of nitrogen monoxide', () => expectDraft(heatDraft(...at('no', 'NO'), '14.2'), { a: 'endo-reactants', b: '42.7' }, { a: { th_sign_flipped: 'exo-products', he_side_mixed_up: 'endo-products' }, b: { th_sign_flipped: '-42.7', mo_stopped_at_moles: '0.473' } }))
  it('the oxygen for 555 kJ', () => expectDraft(gramsDraft(...at('b.c3h8', 'O2'), '555'), { a: 'exo-products', b: '40.0' }, { a: { th_sign_flipped: 'endo-reactants' }, b: { he_coefficient_ignored: '8.00', mo_stopped_at_moles: '1.25' } }))
})

describe('he.hess, by hand', () => {
  it('carbon monoxide from the elements', () =>
    expectDraft(hessDraft(hessCase(thermo('co'), [thermo('co2'), thermo('o.co')])), { a: '-787.0', b: '566.0', c: '-221.0' }, {
      a: { he_not_scaled: '-393.5' },
      b: { he_not_reversed: '-566.0' },
      c: { he_not_reversed: '-1353.0', he_not_scaled: '172.5', th_sign_flipped: '221.0' },
    }))
  it('nitrogen dioxide, one equation as printed', () =>
    expectDraft(hessDraft(hessCase(thermo('no2'), [thermo('no', true), thermo('o.no')])), { a: '180.6', b: 'use', c: '66.4' }, { a: { he_not_reversed: '-180.6' }, c: { he_not_reversed: '-294.8', th_sign_flipped: '-66.4' } }))
  it('ethene and hydrogen, from three', () =>
    expectDraft(hessDraft(hessCase(thermo('r.c2h4'), [thermo('b.c2h4'), thermo('b.c2h6'), thermo('h2o')])), { a: 'use', b: '1560.4', c: '-285.8', d: '-136.4' }, {
      b: { he_not_reversed: '-1560.4', he_not_scaled: '3120.8' },
      c: { he_not_scaled: '-571.6' },
      d: { he_not_reversed: '-3257.2', he_not_scaled: '1138.2', th_sign_flipped: '136.4' },
    }))
  it('iron oxide and carbon monoxide', () =>
    expectDraft(hessDraft(hessCase(thermo('r.fe2o3.co'), [thermo('fe2o3'), thermo('o.co')])), { a: '824.2', b: '-849.0', c: '-24.8' }, {
      a: { he_not_reversed: '-824.2', he_not_scaled: '1648.4' },
      b: { he_not_scaled: '-566.0' },
      c: { he_not_reversed: '-1673.2', he_not_scaled: '1082.4', th_sign_flipped: '24.8' },
    }))
  it('asks what to do with an equation that changes, too', () =>
    expectDraft(hessDraft(hessCase(thermo('r.fe2o3.co'), [thermo('fe2o3'), thermo('o.co')]), 0), { a: 'both', b: '-849.0', c: '-24.8' }, { a: { he_not_reversed: 'multiply', he_not_scaled: 'reverse' } }))
})

describe('he.formation, by hand', () => {
  const all = { elements: true, bothWaters: true }
  it('burning methane', () =>
    expectDraft(formationDraft(thermo('b.ch4'), all), { a: '-965.1', b: '-890.3' }, { b: { he_reactants_minus_products: '890.3', he_products_plus_reactants: '-1039.9', he_coefficient_ignored: '-604.5', he_wrong_water: '-802.3' } }))
  it('ammonia and oxygen', () =>
    expectDraft(formationDraft(thermo('o.nh3'), all), { a: '-1089.6', b: '-183.6', c: '-906.0' }, { c: { he_reactants_minus_products: '906.0', he_products_plus_reactants: '-1273.2', he_coefficient_ignored: '-105.6', he_wrong_water: '-1170.0' } }))
  it('iron oxide and carbon monoxide', () =>
    expectDraft(formationDraft(thermo('r.fe2o3.co'), all), { a: '-1180.5', b: '-1155.7', c: '-24.8' }, { c: { he_reactants_minus_products: '24.8', he_products_plus_reactants: '-2336.2', he_coefficient_ignored: '541.2' } }))
  it('burning propane', () =>
    expectDraft(formationDraft(thermo('b.c3h8'), all), { a: '-2323.7', b: '-2219.9' }, { b: { he_reactants_minus_products: '2219.9', he_products_plus_reactants: '-2427.5', he_coefficient_ignored: '-575.5', he_wrong_water: '-2043.9' } }))
  it('the heat of formation of calcium carbonate', () =>
    expectDraft(unknownDraft(thermo('r.caco3'), speciesIn(thermo('r.caco3').r, 'CaCO3'), all), { a: '-1028.4', b: '-1207.6' }, { b: { th_sign_flipped: '1207.6', he_reactants_minus_products: '-849.2' } }))
  it('the heat of formation of carbon dioxide, with two of them in the equation', () =>
    // ΔH = −269.2 and the reactants −517.8. Turned over: (−517.8 + 269.2) ÷ 2. Added: (−269.2 + 517.8) ÷ 2.
    expectDraft(unknownDraft(thermo('r.so2.co'), speciesIn(thermo('r.so2.co').r, 'CO2'), all), { a: '-517.8', b: '-393.5' }, { b: { he_reactants_minus_products: '-124.3', he_products_plus_reactants: '124.3', th_sign_flipped: '393.5' } }))
})

describe('what a wrong answer is told', () => {
  const all = { elements: true, bothWaters: true }
  const last = (d: PartsDraft, text: string) => gradePart(d.parts.at(-1)!, { [d.parts.at(-1)!.id]: text })
  it('a sum that is a tenth off is an adding slip, not a rounding one', () => {
    for (const d of [formationDraft(thermo('b.ch4'), all), hessDraft(hessCase(thermo('co'), [thermo('co2'), thermo('o.co')])), unknownDraft(thermo('r.caco3'), speciesIn(thermo('r.caco3').r, 'CaCO3'), all)]) {
      const answer = Number(d.parts.at(-1)!.answer)
      for (const off of [-0.1, 0.1]) {
        const reply = last(d, (answer + off).toFixed(1))
        expect(reply).toMatchObject({ verdict: 'wrong', message: expect.stringContaining('check your arithmetic') })
        expect(reply.message).not.toMatch(/round once|calculator/)
      }
    }
  })
  it('one atom of a pair and a coefficient left out give one number, so the note names both', () => {
    // 0.918 g ÷ 2.02 g/mol ÷ 2 × −664.2 kJ = −151 kJ; both slips double it.
    const e = thermo('r.no.h2')
    const heat = heatDraft(e, speciesIn(e.r, 'H2'), '0.918')
    expect(last(heat, '-151')).toMatchObject({ verdict: 'correct' })
    for (const [d, typed] of [[heat, '-302'], [gramsDraft(e, speciesIn(e.r, 'H2'), '151'), '0.459']] as const) {
      const reply = last(d, typed)
      expect(reply).toMatchObject({ verdict: 'mistake', message: expect.stringMatching(/single hydrogen atom.*Check both steps/) })
      expect(reply.message).toContain('1 mol of H₂')
    }
    // With another formula there is only one way to get there.
    expect(last(heatDraft(thermo('fe2o3'), speciesIn(thermo('fe2o3').r, 'Fe'), '36.5'), '-1080').message).toMatch(/^You multiplied the moles by ΔH/)
  })
})

/** Every problem a draft can make has to pass the gate that a drawn one passes. */
const refused = (draft: PartsDraft): string[] => issuesOf(assemble(draft, ENTHALPY, 1), ENTHALPY, { around: draft }).map((i) => `${JSON.stringify(draft.params)}: ${i.text}`)

describe('the data', () => {
  it('has one heat of formation for every compound, and none for an element', () => {
    expect(FORMATION).toEqual({
      'CO2(g)': '-393.5', 'CO(g)': '-110.5', 'H2O(l)': '-285.8', 'H2O(g)': '-241.8', 'CH4(g)': '-74.8', 'C2H2(g)': '227.4', 'C2H4(g)': '52.4', 'C2H6(g)': '-84.0', 'C3H8(g)': '-103.8',
      'NH3(g)': '-45.9', 'NO(g)': '90.3', 'NO2(g)': '33.2', 'SO2(g)': '-296.8', 'SO3(g)': '-395.7', 'CaO(s)': '-634.9', 'CaCO3(s)': '-1207.6', 'Fe2O3(s)': '-824.2', 'Al2O3(s)': '-1675.7', 'MgO(s)': '-601.6', 'HCl(g)': '-92.3',
    })
    expect(tenths('O2', 'g')).toBe(0)
    expect(() => tenths('H2O', 's')).toThrow(/no heat of formation/)
  })
  it.each([
    ['b.ch4', -890.3], ['b.c3h8', -2219.9], ['o.nh3', -906.0], ['r.fe2o3.co', -24.8], ['fe2o3', -1648.4], ['no', 180.6], ['o.no', -114.2],
    ['r.fe2o3.al', -851.5], ['r.shift', -41.2], ['r.ch4.steam', 206.1], ['r.c2h4', -136.4], ['r.caco3', 179.2],
  ])('gives %s the ΔH that the book’s values give', (id, dH) => expect(Number(kJ(thermo(id).dH))).toBe(dH))
  it('turns the sign with the equation', () => {
    for (const e of EQUATIONS.filter((x) => x.back)) {
      const forward = thermo(e.id)
      expect(e.dH).toBe(-forward.dH)
      for (const [name, n] of net(forward.r)) expect(net(e.r).get(name)).toBe(-n)
    }
    expect(() => thermo('b.ch4', true)).toThrow(/turned around/)
  })
  it('writes no two equations alike and none without heat', () => {
    expect(new Set(EQUATIONS.map(line)).size).toBe(EQUATIONS.length)
    expect(EQUATIONS.filter((e) => e.dH === 0)).toEqual([])
  })
})

describe('Hess sets', () => {
  it.each(SETS)('%s: adds up to the target, substance by substance and in heat', (set) => {
    const [goal, list] = set.split(': ') as [string, string]
    const given = list.split(' ').map((id) => thermo(id))
    const c = hessCase(thermo(goal), given)
    expect(new Set([goal, ...given.map((e) => e.id)]).size).toBe(given.length + 1)
    const sum = new Map<string, number>()
    c.halves.forEach((h, i) => net(given[i]!.r).forEach((n, name) => sum.set(name, (sum.get(name) ?? 0) + (h * n) / 2)))
    expect(Object.fromEntries([...sum].filter(([, n]) => n !== 0))).toEqual(Object.fromEntries(net(c.target.r)))
    expect(c.halves.reduce((q, h, i) => q + (h * given[i]!.dH) / 2, 0)).toBe(c.target.dH)
    // Half of a ΔH still ends at the tenth.
    c.halves.forEach((h, i) => expect(Number.isInteger((h * given[i]!.dH) / 2)).toBe(true))
  })
  it('refuses equations that do not lead to the target', () => expect(() => hessCase(thermo('co'), [thermo('no'), thermo('o.no')])).toThrow(/do not lead/))
})

describe('heats of formation, every equation', () => {
  const ways = [true, false].flatMap((elements) => [true, false].map((bothWaters) => ({ elements, bothWaters })))
  it('passes the gate for every table', () => expect(POOL.flatMap((e) => ways.flatMap((shown) => refused(formationDraft(e, shown))))).toEqual([]))
  it('and with a value missing', () => expect(POOL.flatMap((e) => askable(e).flatMap((x) => ways.flatMap((shown) => refused(unknownDraft(e, x, shown)))))).toEqual([]))
  it('lists both states of water only when asked to, the liquid first', () => {
    const rows = (bothWaters: boolean) => (formationDraft(thermo('o.nh3'), { elements: false, bothWaters }).figures![0] as { spec: { rows: string[][] } }).spec.rows.map((r) => r[0])
    expect(rows(true)).toEqual(['NH₃(g)', 'NO(g)', 'H₂O(l)', 'H₂O(g)'])
    expect(rows(false)).toEqual(['NH₃(g)', 'NO(g)', 'H₂O(g)'])
  })
})

// --- solved again, from the printed words ----------------------------------------------------------------------

const SUB = '₀₁₂₃₄₅₆₇₈₉'
const plain = (text: string): string => text.replace(/[₀-₉]/g, (c) => String(SUB.indexOf(c))).replace(/−/g, '-')
interface Term { n: number; formula: string; name: string }
/** "2CO(g) + O₂(g) → 2CO₂(g)": moles of every substance, negative on the left. */
function read(equation: string): Term[] {
  const sides = plain(equation).split(' → ')
  expect(sides).toHaveLength(2)
  return sides.flatMap((side, i) =>
    side.split(' + ').map((term) => {
      const m = /^(\d*)([A-Z][A-Za-z0-9]*)\(([slg])\)$/.exec(term)
      if (!m) throw new Error(`cannot read ${term}`)
      return { n: (i === 0 ? -1 : 1) * Number(m[1] || 1), formula: m[2]!, name: `${m[2]}(${m[3]})` }
    }),
  )
}
const heatIn = (p: PartsAnswer): number => Number(/ΔH = (-?[\d.]+) kJ/.exec(plain(p.display!.join(' ')))![1])
const rowsOf = (p: PartsAnswer): string[][] => (p.figures![0] as { spec: { rows: string[][] } }).spec.rows.map((r) => r.map(plain))

solveAgain(ENTHALPY, 'he.equation', (p) => {
  const text = plain(p.prompt)
  const dH = heatIn(p)
  const label = plain(p.parts[1]!.label)
  const formula = /of ([A-Z][A-Za-z0-9]*)$/.exec(label)![1]!
  const terms = read(p.display![0]!)
  const n = Math.abs(terms.find((t) => t.formula === formula)!.n)
  const masses = new Map([...plain(p.givens!.join(' ')).matchAll(/([A-Z][a-z]?) (\d+\.\d+)/g)].map((m) => [m[1]!, Number(m[2])]))
  const M = [...formula.matchAll(/([A-Z][a-z]?)(\d*)/g)].reduce((sum, m) => sum + masses.get(m[1]!)! * Number(m[2] || 1), 0)
  const a = dH < 0 ? 'exo-products' : 'endo-reactants'
  // The check compares to the last digit written, and −1430 is an answer to three figures.
  const three = (x: number) => Number(x.toPrecision(3))
  if (label.startsWith('Heat')) {
    const grams = Number(/([\d.]+) g of/.exec(text)![1])
    return { a, b: three((grams / M / n) * dH) }
  }
  return { a, b: three((Number(/is ([\d.]+) kJ/.exec(text)![1]) / Math.abs(dH)) * n * M) }
})

solveAgain(ENTHALPY, 'he.hess', (p) => {
  const target = read(p.display![0]!)
  const rows = rowsOf(p)
  const given = rows.map((r) => read(r[1]!))
  const heats = rows.map((r) => Number(r[2]))
  // One linear equation for each substance, solved by elimination: nothing here knows which multipliers the lesson uses.
  const names = [...new Set([target, ...given].flatMap((e) => e.map((t) => t.name)))]
  const of = (e: Term[], name: string) => e.find((t) => t.name === name)?.n ?? 0
  const m = names.map((name) => [...given.map((e) => of(e, name)), of(target, name)])
  const k = given.length
  for (let c = 0; c < k; c++) {
    const pivot = m.findIndex((row, i) => i >= c && Math.abs(row[c]!) > 1e-9)
    expect(pivot).toBeGreaterThanOrEqual(c)
    ;[m[c], m[pivot]] = [m[pivot]!, m[c]!]
    const top = m[c]!.map((x) => x / m[c]![c]!)
    m[c] = top
    m.forEach((row, i) => i !== c && (m[i] = row.map((x, j) => x - row[c]! * top[j]!)))
  }
  m.slice(k).forEach((row) => row.forEach((x) => expect(Math.abs(x)).toBeLessThan(1e-9)))
  const times = m.slice(0, k).map((row) => row[k]!)
  const todo = (x: number) => (Math.abs(Math.abs(x) - 1) < 1e-9 ? (x > 0 ? 'use' : 'reverse') : x > 0 ? 'multiply' : 'both')
  const total = times.reduce((sum, x, i) => sum + x * heats[i]!, 0)
  return Object.fromEntries([...p.parts.slice(0, k).map((part, i) => [part.id, part.kind === 'choice' ? todo(times[i]!) : times[i]! * heats[i]!]), [p.parts[k]!.id, total]])
})

solveAgain(ENTHALPY, 'he.formation', (p) => {
  const terms = read(p.display![0]!)
  const table = new Map(rowsOf(p).map((r) => [r[0]!, r[1]!]))
  // What the table does not list is an element.
  const value = (t: Term): number => {
    const shown = table.get(t.name)
    if (shown === undefined) expect(t.formula).toMatch(/^(?:[HNO]2|Cl2|[A-Z][a-z]?)$/)
    return Number(shown ?? 0)
  }
  const unknown = terms.find((t) => table.get(t.name) === '?')
  const sum = (sign: number) => terms.filter((t) => Math.sign(t.n) === sign && t !== unknown).reduce((s, t) => s + Math.abs(t.n) * value(t), 0)
  const last = p.parts[p.parts.length - 1]!.id
  const sums = Object.fromEntries(p.parts.slice(0, -1).map((part) => [part.id, sum(part.label === 'Sum for the products' ? 1 : -1)]))
  if (!unknown) return { ...sums, [last]: sum(1) - sum(-1) }
  // Everything on one side of the equals sign, the unknown alone on the other.
  return { ...sums, [last]: (heatIn(p) - (sum(1) - sum(-1))) / unknown.n }
})
