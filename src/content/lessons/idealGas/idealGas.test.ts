/** Chapter 14, second part: the kit's standard tests, every case worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
// The slips it shares belong to these two.
import '../gasLaws'
import '../stoichiometry'
import { reaction, speciesIn } from '@/content/chemistry/equations'
import { drawLesson } from '@/content/parts/define'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, solveAgain } from '@/content/parts/testing'
import type { Part, PartsAnswer } from '@/content/parts/types'
import { amounts, equationOf, grams, plain } from '../stoichiometry/solve.testkit'
import { IDEAL_GAS } from '.'
import { overWaterDraft, shareDraft, sumDraft } from './dalton'
import { grahamDraft } from './graham'
import { idealDraft, type IdealCase } from './ideal'
import { densityDraft, unknownDraft } from './molarMass'
import { backDraft, forwardDraft } from './stoich'
import { GASES, gasOf, staysGas } from './write'

lessonContract(IDEAL_GAS, {
  cardNumbers: { numbers: [273, 22.4, 84, 760], reason: '273, 22.4 L/mol and 760 mmHg are the rules themselves, and the TI-84 is a name' },
})

const atm = (text: string) => ({ text, unit: 'atm' as const })
const kPa = (text: string) => ({ text, unit: 'kPa' as const })
const mmHg = (text: string) => ({ text, unit: 'mmHg' as const })

/** A slip whose first dropped digit is a 5 is named too, but it does not stand among the part's traps (`moreTraps` in the kit). */
const namedApart = (part: Part | undefined, text: string, mistake: string) => {
  expect(part!.traps.map((t) => t.answer)).not.toContain(text)
  expect({ text, ...gradePart(part!, { [part!.id]: text }) }).toMatchObject({ text, verdict: 'mistake', mistake })
}

describe('ig.ideal, by hand', () => {
  const draft = (c: IdealCase) => idealDraft(c, 'Worked by hand.')
  it('3.40 L at 1.25 atm and 26 °C: moles?', () =>
    expectDraft(draft({ v: '3.40', p: atm('1.25'), t: '26' }), { a: 'atm', b: '299', c: '0.173' }, { a: { ig_wrong_r: 'kPa' }, c: { ig_wrong_r: '0.00171', gas_celsius_used: '1.99', ig_ideal_inverted: '5.77' } }))
  it('8.80 g of CO₂ at 104 kPa and 41 °C: liters?', () =>
    expectDraft(draft({ n: { text: '8.80', unit: 'g' }, gas: gasOf('CO2'), p: kPa('104'), t: '41' }), { a: 'kPa', b: '0.200', c: '5.02' }, { a: { ig_wrong_r: 'atm' }, b: { mo_molar_mass_inverted: '387' }, c: { ig_wrong_r: '0.0495', gas_celsius_used: '0.655', ig_ideal_inverted: '0.199' } }))
  it('0.0850 mol in 1.75 L at 55 °C: atm?', () =>
    expectDraft(draft({ n: { text: '0.0850', unit: 'mol' }, v: '1.75', t: '55', askedIn: 'atm' }), { a: 'atm', b: '328', c: '1.31' }, { a: { ig_wrong_r: 'kPa' }, b: { gas_kelvin_subtracted: '-218' }, c: { ig_wrong_r: '132', gas_celsius_used: '0.219', ig_ideal_inverted: '0.765' } }))
  it('2.75 L at 684 mmHg and 19 °C: moles?', () => {
    const d = draft({ v: '2.75', p: mmHg('684'), t: '19' })
    expectDraft(d, { a: 'mmHg', c: '0.103' }, { a: { ig_wrong_r: 'kPa', ig_mmhg_with_r: 'atm' }, c: { ig_mmhg_with_r: '78.5', gas_celsius_used: '1.59' } })
  })
  it('0.315 mol in 6.85 L at 1.24 atm: kelvin?', () =>
    expectDraft(draft({ n: { text: '0.315', unit: 'mol' }, v: '6.85', p: atm('1.24') }), { b: '329' }, { b: { ig_wrong_r: '3.24', ig_ideal_inverted: '0.00304' } }))
  it('the same 0.0850 mol, asked in mmHg: 1.3073 atm is 994 mmHg', () =>
    expectDraft(draft({ n: { text: '0.0850', unit: 'mol' }, v: '1.75', t: '55', askedIn: 'mmHg' }), { a: 'mmHg', c: '994' }, { c: { ig_mmhg_with_r: '1.31' } }))
})

describe('ig.molarMass, by hand', () => {
  it('2.33 g fills 1.32 L at 0.985 atm and 26 °C', () =>
    expectDraft(unknownDraft({ m: '2.33', v: '1.32', p: atm('0.985'), t: '26' }, gasOf('CO2'), [gasOf('O2'), gasOf('SO2')]), { a: '0.0530', b: '44.0', c: 'CO2' }, { a: { gas_celsius_used: '0.609', ig_wrong_r: '5.23 x 10^-4' }, b: { ig_molar_mass_inverted: '0.0227', gas_celsius_used: '3.82' } }))
  it('1.77 g fills 2.45 L at 1.12 atm and 29 °C', () => {
    const d = unknownDraft({ m: '1.77', v: '2.45', p: atm('1.12'), t: '29' }, gasOf('CH4'), [gasOf('O2'), gasOf('N2')])
    expectDraft(d, { a: '0.111', b: '16.0', c: 'CH4' }, { a: { ig_wrong_r: '0.00109', gas_celsius_used: '1.15' } })
    namedApart(d.parts[1], '0.0626', 'ig_molar_mass_inverted') // 0.06255
    namedApart(d.parts[1], '1.54', 'gas_celsius_used') // 1.535
  })
  it('the density of SO₂ at 1.30 atm and 24 °C', () =>
    expectDraft(densityDraft(gasOf('SO2'), atm('1.30'), '24'), { a: '64.06', b: '3.42' }, { a: { mo_subscripts_ignored: '48.06' }, b: { gas_celsius_used: '42.3', ig_wrong_r: '0.0337' } }))
  it('the density of N₂ at 0.930 atm and 61 °C', () => {
    const d = densityDraft(gasOf('N2'), atm('0.930'), '61')
    expectDraft(d, { a: '28.02', b: '0.951' }, { a: { mo_diatomic_single: '14.01' }, b: { ig_wrong_r: '0.00938' } })
    namedApart(d.parts[1], '5.21', 'gas_celsius_used') // 5.2058
  })
})

describe('ig.stoich, by hand', () => {
  const forward = (id: string, given: string, have: string, want: string, p: string, t: string) => {
    const r = reaction(id)
    return forwardDraft({ r, given, from: 'g', have: speciesIn(r, have), to: 'mol', want: speciesIn(r, want) }, { p: atm(p), t })
  }
  it('12.4 g of KClO₃, O₂ at 23 °C and 0.980 atm', () => {
    const d = forward('d.kclo3', '12.4', 'KClO3', 'O2', '0.980', '23')
    expectDraft(d, { a: '0.152', b: '3.76' }, { a: { sto_ratio_left_out: '0.101' }, b: { mo_stp_misapplied: '3.40', gas_celsius_used: '0.292', ig_wrong_r: '381' } })
    namedApart(d.parts[0], '0.0675', 'sto_ratio_flipped') // 0.06745
  })
  it('15.2 g of CaCO₃, CO₂ at 81 °C and 1.06 atm', () =>
    expectDraft(forward('d.caco3', '15.2', 'CaCO3', 'CO2', '1.06', '81'), { a: '0.152', b: '4.16' }, { a: { mo_molar_mass_inverted: '1520' }, b: { mo_stp_misapplied: '3.40', gas_celsius_used: '0.952', ig_wrong_r: '422' } }))
  it('1.62 g of Al, H₂ at 26 °C and 0.955 atm', () =>
    expectDraft(forward('s.al.hcl', '1.62', 'Al', 'H2', '0.955', '26'), { a: '0.0901', b: '2.31' }, { a: { sto_ratio_flipped: '0.0400', sto_ratio_left_out: '0.0600' }, b: { mo_stp_misapplied: '2.02', gas_celsius_used: '0.201', ig_wrong_r: '234' } }))
  it('4.36 L of O₂ at 28 °C and 1.05 atm back to KClO₃', () => {
    const r = reaction('d.kclo3')
    expectDraft(backDraft(r, speciesIn(r, 'O2'), speciesIn(r, 'KClO3'), '4.36', { p: atm('1.05'), t: '28' }), { a: '0.185', b: '15.1' }, { a: { gas_celsius_used: '1.99', mo_stp_misapplied: '0.195' }, b: { sto_ratio_flipped: '34.1', sto_ratio_left_out: '22.7' } })
  })
})

describe('ig.dalton, by hand', () => {
  it('748 mmHg in all, N₂ 412 and O₂ 167', () => expectDraft(sumDraft('748', 'mmHg', [[gasOf('N2'), '412'], [gasOf('O2'), '167']], gasOf('He')), { a: '169' }, { a: { ig_partials_added: '1330' } }))
  it('H₂ over water at 25 °C, 752.4 mmHg, 0.465 L', () => {
    const d = overWaterDraft(gasOf('H2'), '752.4', '25', '0.465')
    expectDraft(d, { a: '728.6', b: '0.0182' }, { a: { ig_water_added: '776.2', ig_water_kept: '752.4' }, b: { ig_water_kept: '0.0188', gas_celsius_used: '0.217' } })
    namedApart(d.parts[1], '13.9', 'ig_mmhg_with_r') // 13.855
  })
  it('H₂ over water at 30 °C, 741.6 mmHg, 1.28 L', () =>
    expectDraft(overWaterDraft(gasOf('H2'), '741.6', '30', '1.28'), { a: '709.8', b: '0.0481' }, { a: { ig_water_added: '773.4' }, b: { ig_water_kept: '0.0502', ig_mmhg_with_r: '36.5', gas_celsius_used: '0.486' } }))
  const share = (f1: string, a1: string, f2: string, a2: string, unit: 'mol' | 'g', total: string) => shareDraft({ gas: gasOf(f1), amount: a1 }, { gas: gasOf(f2), amount: a2 }, unit, atm(total))
  it('0.240 mol of He and 0.560 mol of Ne at 3.10 atm', () => {
    const d = share('He', '0.240', 'Ne', '0.560', 'mol', '3.10')
    expectDraft(d, { a: '0.300', b: '0.930' }, { b: { ig_split_evenly: '1.55' } })
    namedApart(d.parts[0], '0.429', 'ig_fraction_of_other') // 0.42857
  })
  it('1.35 mol of N₂ and 0.450 mol of O₂ at 1.84 atm', () =>
    expectDraft(share('N2', '1.35', 'O2', '0.450', 'mol', '1.84'), { a: '0.750', b: '1.38' }, { a: { ig_fraction_of_other: '3.00' }, b: { ig_split_evenly: '0.920' } }))
  it('2.80 g of N₂ and 6.40 g of O₂ at 1.41 atm', () =>
    expectDraft(share('N2', '2.80', 'O2', '6.40', 'g', '1.41'), { a: '0.333', b: '0.470' }, { a: { ig_fraction_of_other: '0.500', ig_fraction_by_grams: '0.304' }, b: { ig_split_evenly: '0.705' } }))
})

describe('ig.graham, by hand', () => {
  const time = (a: string, b: string, seconds: string) => grahamDraft(gasOf(a), gasOf(b), { kind: 'time', seconds })
  it('He and O₂, 13.5 s', () =>
    expectDraft(time('He', 'O2', '13.5'), { a: 'He', b: '2.83', c: '38.2' }, { a: { ig_graham_flipped: 'O2' }, b: { ig_root_left_out: '8.00', ig_graham_flipped: '0.354' }, c: { ig_graham_flipped: '4.77', ig_root_left_out: '108' } }))
  it('H₂ and Ne, 23.6 s', () =>
    expectDraft(time('H2', 'Ne', '23.6'), { a: 'H2', b: '3.16', c: '74.6' }, { a: { ig_graham_flipped: 'Ne' }, b: { ig_root_left_out: '9.99', ig_graham_flipped: '0.316' }, c: { ig_graham_flipped: '7.47', ig_root_left_out: '236' } }))
  it('CH₄ and SO₂, 12.3 s', () => {
    const d = time('CH4', 'SO2', '12.3')
    expectDraft(d, { a: 'CH4', b: '2.00', c: '24.6' }, { b: { ig_root_left_out: '3.99', ig_graham_flipped: '0.501' }, c: { ig_root_left_out: '49.1' } })
    namedApart(d.parts[2], '6.16', 'ig_graham_flipped') // 6.157, held to the tenth like the answer
  })
  it('an unknown that takes 1.73 times as long as NH₃', () =>
    expectDraft(grahamDraft(gasOf('NH3'), gasOf('O2'), { kind: 'unknown', times: '1.73', known: gasOf('NH3') }), { c: '51.0' }, { c: { ig_root_left_out: '29.5', ig_graham_flipped: '5.69' } }))
})

// --- solved again from the printed words, with plain Math and none of the lesson's code ------------------------------

/** Typed here by hand; the test kit of chapter 12 has the others. */
const gm = (f: string): number => ({ He: 4.0, Ne: 20.18 })[f] ?? grams(f)

/** The first number in front of a unit. */
function read(text: string, unit: string): number | undefined {
  const m = new RegExp(`([−-]?\\d+(?:\\.\\d+)?) ${unit}(?![A-Za-z])`).exec(text)
  return m ? Number(m[1]!.replace('−', '-')) : undefined
}
/** "0.315 mol of nitrogen (N₂)": every amount with its formula. */
const named = (text: string) => [...plain(text).matchAll(/(\d+(?:\.\d+)?) (mol|g) of [a-z ]+ \(([A-Za-z0-9]+)\)/g)].map((m) => ({ x: Number(m[1]), unit: m[2]!, f: m[3]! }))
const formulas = (text: string) => [...plain(text).matchAll(/\(([A-Z][A-Za-z0-9]*)\)/g)].map((m) => m[1]!)

interface Pressure {
  /** In the unit of `R`. */
  p?: number
  R: number
  /** What one unit of p is in the unit printed. */
  back: number
}
function pressure(text: string): Pressure {
  for (const [unit, R, back] of [['atm', 0.08206, 1], ['kPa', 8.314, 1], ['mmHg', 0.08206, 760]] as const) {
    const p = read(text, unit)
    if (p !== undefined) return { p: p / back, R, back }
  }
  return { R: 0, back: 1 }
}

solveAgain(IDEAL_GAS, 'ig.ideal', (p) => {
  const last = p.parts.at(-1)!
  const { p: given, R: known, back: factor } = pressure(p.prompt)
  const unit = given === undefined ? /in (atm|kPa|mmHg)\?/.exec(last.ask!)![1]! : /\d (atm|kPa|mmHg)\b/.exec(p.prompt)![1]!
  const [R, back] = given === undefined ? { atm: [0.08206, 1], kPa: [8.314, 1], mmHg: [0.08206, 760] }[unit]! : [known, factor]
  const V = read(p.prompt, 'L')
  const t = read(p.prompt, '°C')
  const [gas] = named(p.prompt)
  const n = gas && (gas.unit === 'g' ? gas.x / gm(gas.f) : gas.x)
  const T = t === undefined ? undefined : t + 273
  const answer = n === undefined ? (given! * V!) / (R! * T!) : V === undefined ? (n * R! * T!) / given! : given === undefined ? ((n * R! * T!) / V) * back! : (given * V) / (n * R!)
  const choice = p.parts[0]!
  if (choice.kind !== 'choice') throw new Error('expected a choice')
  const right = choice.choices.find((c) => (unit === 'mmHg' ? c.text.includes('mmHg') : c.text.startsWith(String(R)) && !c.text.includes('mmHg')))!
  return Object.fromEntries(p.parts.map((part) => [part.id, part === choice ? right.id : part === last ? answer : part.unit === 'K' ? T! : n!]))
})

const solveMolarMass = (p: PartsAnswer) => {
  const { p: P, R } = pressure(p.prompt)
  const T = read(p.prompt, '°C')! + 273
  const [f] = formulas(p.prompt)
  // Grams in one liter are the moles in one liter times the grams in each.
  if (f) return { a: gm(f), b: (P! / (R * T)) * gm(f) }
  const n = (P! * read(p.prompt, 'L')!) / (R * T)
  const mass = read(p.prompt, 'g')! / n
  const choice = p.parts[2]!
  if (choice.kind !== 'choice') throw new Error('expected a choice')
  const off = (text: string) => Math.abs(read(text, 'g/mol')! - mass)
  const nearest = [...choice.choices].sort((a, b) => off(a.text) - off(b.text))[0]!
  return { a: n, b: mass, c: nearest.id }
}
solveAgain(IDEAL_GAS, 'ig.molarMass', solveMolarMass)

const solveStoich = (p: PartsAnswer) => {
  const eq = equationOf(plain(p.display![0]!))
  const text = plain(p.prompt)
  const [[x, unit, have]] = amounts(text) as [[number, string, string]]
  const { p: P, R } = pressure(text)
  const T = read(text, '°C')! + 273
  if (unit === 'g') {
    const gas = /(?:All the|The) (\S+) (?:that formed|went into|pushed)/.exec(text)![1]!
    const n = ((x / grams(have)) * eq.get(gas)!) / eq.get(have)!
    return { a: n, b: (n * R * T) / P! }
  }
  const solid = /how much (\S+) was used up/.exec(text)![1]!
  const n = (P! * x) / (R * T)
  return { a: n, b: ((n * eq.get(solid)!) / eq.get(have)!) * grams(solid) }
}
solveAgain(IDEAL_GAS, 'ig.stoich', solveStoich)

const solveDalton = (p: PartsAnswer): Record<string, number> => {
  const text = p.prompt
  const all = [...text.matchAll(/(\d+(?:\.\d+)?) (atm|kPa|mmHg)/g)].map((m) => Number(m[1]))
  if (/three gases|Three gases/.test(text)) return { a: all[0]! - all[1]! - all[2]! }
  if (/vapor pressure/.test(text)) {
    const dry = all[0]! - all[1]!
    return { a: dry, b: ((dry / 760) * read(text, 'L')!) / (0.08206 * (read(text, '°C')! + 273)) }
  }
  const moles = named(text).map((g) => (g.unit === 'g' ? g.x / gm(g.f) : g.x))
  const share = moles[0]! / (moles[0]! + moles[1]!)
  return { a: share, b: share * all[0]! }
}
solveAgain(IDEAL_GAS, 'ig.dalton', solveDalton)

solveAgain(IDEAL_GAS, 'ig.graham', (p) => {
  const [one, two] = formulas(p.prompt) as [string, string]
  const [light, heavy] = gm(one) < gm(two) ? [one, two] : [two, one]
  // The same energy: m v² is the same for both.
  const speed = (f: string) => Math.sqrt(1 / gm(f))
  const last = plain(p.parts[2]!.ask!)
  const seconds = read(last, 's')
  const known = /as long as (\S+)/.exec(last)?.[1]
  const longer = Number(/takes ([\d.]+) times/.exec(last)?.[1])
  return { a: light, b: speed(light) / speed(heavy), c: seconds !== undefined ? (seconds * speed(light)) / speed(heavy) : gm(known!) * longer ** 2 }
})

// --- the same problems once more (they are drawn only once): what every one of them has to keep ---------------------

const slipOf = (part: Part, typed: string) => {
  const grade = gradePart(part, { [part.id]: typed })
  return grade.verdict === 'mistake' ? grade.mistake : grade.verdict
}
const has = (part: Part, id: string) => part.traps.some((t) => t.id === id)

describe('always knows the pressure split in two halves', () => {
  solveAgain(IDEAL_GAS, 'ig.dalton', (p) => {
    const b = p.parts[1]
    if (b && !/vapor pressure/.test(p.prompt)) {
      const half = String(Number((Number(/total pressure is ([\d.]+)/.exec(p.prompt)![1]) / 2).toPrecision(6)))
      expect({ prompt: p.prompt, half, slip: slipOf(b, half) }).toEqual({ prompt: p.prompt, half, slip: 'ig_split_evenly' })
    }
    return solveDalton(p)
  })
})

describe('always knows grams in the mole ratio and 22.4 L/mol, and neither one leads to the right answer', () => {
  solveAgain(IDEAL_GAS, 'ig.stoich', (p) => {
    const text = plain(p.prompt)
    const forward = / g of /.test(text)
    const { p: P, R } = pressure(text)
    const [a, b] = p.parts as [Part, Part]
    expect(Math.abs((R * (read(text, '°C')! + 273)) / P! / 22.4 - 1), text).toBeGreaterThanOrEqual(0.02)
    expect({ text, named: has(forward ? b : a, 'mo_stp_misapplied') }).toEqual({ text, named: true })
    if (forward) expect({ text, named: has(a, 'sto_grams_in_ratio') }).toEqual({ text, named: true })
    return solveStoich(p)
  })
})

describe('asks nothing in the story of a density that no part takes up', () => {
  solveAgain(IDEAL_GAS, 'ig.molarMass', (p) => {
    expect(p.prompt).not.toContain('?')
    return solveMolarMass(p)
  })
})

// --- what the spec promises about the draws --------------------------------------------------------------------------

describe('the draws', () => {
  const drawn = (id: string, seeds: number): PartsAnswer[] => {
    const t = IDEAL_GAS.templates.find((x) => x.id === id)!
    return Array.from({ length: seeds }, (_, i) => drawLesson(t, IDEAL_GAS, i + 1).drawn!.answer)
  }

  it('knows the twelve gases, without fluorine', () => {
    expect(GASES.map((g) => g.formula).sort().join(' ')).toBe('C2H6 C3H8 CH4 CO CO2 Cl2 H2 He N2 NH3 O2 SO2')
  })

  it('asks for the density of no helium, and never offers two gases that weigh the same', () => {
    for (const p of drawn('ig.molarMass', 60)) {
      const [f] = formulas(p.prompt)
      expect(f).not.toBe('He')
      const c = p.parts[2]
      if (c?.kind !== 'choice') continue
      const masses = c.choices.map((x) => gm(x.id)).sort((a, b) => a - b)
      for (const i of [1, 2]) expect(masses[i]! / masses[i - 1]!).toBeGreaterThan(1.1)
      const truth = gm(c.answer as string)
      expect(Math.abs(Number(p.parts[1]!.answer) / truth - 1)).toBeLessThanOrEqual(0.005)
    }
  })

  it('never cools or squeezes a gas into a liquid', () => {
    // Boiling points at 1 atm: propane -42 °C, chlorine -34 °C, ammonia -33 °C, sulfur dioxide -10 °C.
    for (const f of ['C3H8', 'Cl2', 'NH3', 'SO2']) {
      expect(staysGas(gasOf(f), 5, 20)).toBe(false)
      expect(staysGas(gasOf(f), 1.2, -40)).toBe(false)
      expect(staysGas(gasOf(f), 1.2, 20)).toBe(true)
    }
    expect(staysGas(gasOf('N2'), 9, -30)).toBe(true)
  })

  it('says in which unit a pressure is wanted before it asks for the R', () => {
    for (const p of drawn('ig.ideal', 40)) {
      const asked = p.parts.at(-1)!.unit
      if (asked === 'atm' || asked === 'kPa' || asked === 'mmHg') expect(p.prompt).toContain(`You are looking for its pressure in ${asked}.`)
      else expect(p.prompt).not.toContain('You are looking for')
    }
  })

  it('collects no water vapor and nothing at STP', () => {
    for (const p of drawn('ig.stoich', 60)) {
      const said = [p.prompt, ...p.parts.map((x) => `${x.label} ${x.ask}`)].join(' ')
      expect(said).not.toMatch(/(?:Volume of|Moles of|All the) (?:H₂O|SO₃)/)
      expect(read(p.prompt, '°C')).toBeGreaterThan(10)
    }
  })

  it('compares the faster gas with the slower one in plain words', () => {
    for (const p of drawn('ig.graham', 20)) {
      expect(p.parts[1]!.ask).toContain('How many times as fast as the slower gas is the faster one?')
      expect(p.prompt).not.toContain('just alike')
    }
  })

  it('uses the vapor pressures of the table, and never a share near one half', () => {
    const table: Record<number, number> = { 20: 17.5, 22: 19.8, 24: 22.4, 25: 23.8, 27: 26.7, 30: 31.8 }
    for (const p of drawn('ig.dalton', 80)) {
      if (/vapor pressure/.test(p.prompt)) {
        const all = [...p.prompt.matchAll(/([\d.]+) mmHg/g)].map((m) => Number(m[1]))
        expect(all[1]).toBe(table[read(p.prompt, '°C')!])
        expect(p.prompt).toMatch(/\((?:H₂|O₂|N₂)\)/)
      } else if (p.parts.length === 2) {
        const x = Number(p.parts[0]!.answer)
        expect(x < 0.45 || x > 0.55).toBe(true)
      }
    }
  })

  it('prints both values of R wherever PV = nRT is needed', () => {
    for (const id of ['ig.ideal', 'ig.molarMass', 'ig.stoich']) for (const p of drawn(id, 20)) expect(p.givens!.slice(0, 2)).toEqual(['R = 0.08206 L·atm/(mol·K)', 'R = 8.314 L·kPa/(mol·K)'])
  })

  it('has no name for the slip of a student who changed units another way: 8.314 with the pressure turned into kPa is right', () => {
    // 684 mmHg is 91.17 kPa: 91.17 × 2.75 ÷ (8.314 × 292) = 0.1033.
    const c = idealDraft({ v: '2.75', p: mmHg('684'), t: '19' }, 'x').parts[2]!
    expect(gradePart(c, { c: ((684 / 760) * 101.3 * 2.75 / (8.314 * 292)).toFixed(3) }).verdict).toBe('correct')
  })
})
