/** Particles, pressure and solids: the kit's standard tests, the cases worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, readPlain, solveAgain, sweep } from '@/content/parts/testing'
import type { PartsDraft } from '@/content/parts/types'
import { STATES_OF_MATTER } from '.'
import { kineticDraft, type Factor, type Gas, type Sample } from './kinetic'
import { pressureDraft } from './pressure'
import { allowed, clueSets, SOLIDS, solidsDraft, type Clue } from './solids'

lessonContract(STATES_OF_MATTER, {
  cardNumbers: { numbers: [273, 760, 101.3], reason: 'the step to kelvins and the two numbers for one atmosphere are the rules themselves' },
})

/** The slips of a part, so that a case can say that a wrong answer has no name. */
const slipsOf = (draft: PartsDraft, id: string) => draft.parts.find((p) => p.id === id)!.traps.map((t) => t.id)

describe('sm.kinetic, by hand', () => {
  const s = (grams: string, gas: Gas, t: number, unit: Sample['unit']): Sample => ({ grams, gas, t, unit })
  const make = (x: Sample, y: Sample, t: number, k: Factor) => kineticDraft(x, y, { gas: 'CO', t }, k)
  it('He at 27 °C and O₂ at 300 K; 27 °C to twice the energy', () => {
    const draft = make(s('10.0', 'He', 27, '°C'), s('50.0', 'O2', 300, 'K'), 27, 2)
    expectDraft(draft, { a: 'same', b: 'X', c: '600' }, { a: { sm_mass_sets_energy: 'Y' }, b: { sm_same_speed: 'same', sm_heavier_faster: 'Y' }, c: { sm_celsius_scaled: '54' } })
    expectDraft(draft, {}, { c: { sm_celsius_scaled: '327' } })
  })
  it('CH₄ at 80 °C and CO₂ at 300 K; −23 °C to twice the energy', () => {
    const draft = make(s('8.0', 'CH4', 80, '°C'), s('8.0', 'CO2', 300, 'K'), -23, 2)
    expectDraft(draft, { a: 'X', b: 'X', c: '500' }, { a: { sm_units_ignored: 'Y' }, b: { sm_heavier_faster: 'Y' }, c: { sm_celsius_scaled: '-46' } })
    expectDraft(draft, {}, { c: { sm_celsius_scaled: '227' } })
    expect(slipsOf(draft, 'b')).toEqual(['sm_heavier_faster'])
  })
  it('Cl₂ at 25 °C and H₂ at 298 K; 127 °C to half the energy', () => {
    const draft = make(s('40.0', 'Cl2', 25, '°C'), s('4.0', 'H2', 298, 'K'), 127, 0.5)
    expectDraft(draft, { a: 'same', b: 'Y', c: '200' }, { a: { sm_mass_sets_energy: 'X', sm_units_ignored: 'Y' }, b: { sm_same_speed: 'same', sm_heavier_faster: 'X' }, c: { sm_celsius_scaled: '63.5' } })
    expectDraft(draft, {}, { c: { sm_celsius_scaled: '336.5' } })
  })
  it('N₂ at 290 K and NH₃ at 90 °C; 17 °C to three times the energy', () => {
    const draft = make(s('5.0', 'N2', 290, 'K'), s('5.0', 'NH3', 90, '°C'), 17, 3)
    expectDraft(draft, { a: 'Y', b: 'Y', c: '870' }, { a: { sm_units_ignored: 'X' }, b: { sm_heavier_faster: 'X' }, c: { sm_celsius_scaled: '51' } })
    expectDraft(draft, {}, { c: { sm_celsius_scaled: '324' } })
  })
  it('the same gas twice: equal speeds at one temperature, whatever the grams', () => {
    const draft = make(s('10.0', 'N2', 27, '°C'), s('4.0', 'N2', 300, 'K'), 27, 2)
    expectDraft(draft, { a: 'same', b: 'same' }, { b: { sm_mass_sets_energy: 'X' } })
    expectDraft(make(s('10.0', 'N2', 27, '°C'), s('4.0', 'N2', 350, 'K'), 27, 2), { a: 'Y', b: 'Y' }, { a: { sm_mass_sets_energy: 'X' } })
  })
  it('speaks of grams, not of particles, when the sample with more grams is picked: 54.0 g of oxygen is fewer particles than 14.5 g of hydrogen', () => {
    const a = make(s('54.0', 'O2', 27, '°C'), s('14.5', 'H2', 300, 'K'), 27, 2).parts[0]!
    const note = a.traps.find((t) => t.id === 'sm_mass_sets_energy')!
    expect(note.answer).toBe('X')
    expect(note.witness).toContain('grams')
    expect(`${note.witness} ${STATES_OF_MATTER.mistakes.sm_mass_sets_energy!.lesson}`).not.toMatch(/more particles/i)
  })
  it('takes the answer worked with 273.15', () => {
    const c = make(s('10.0', 'He', 27, '°C'), s('50.0', 'O2', 300, 'K'), 27, 2).parts[2]!
    for (const typed of ['600.3', '600 K', '600']) expect(gradePart(c, { c: typed }).verdict, typed).toBe('correct')
  })
})

describe('sm.pressure, by hand', () => {
  it('2.35 atm to mmHg; 654 mmHg to kPa', () =>
    expectDraft(pressureDraft({ text: '2.35', from: 'atm', to: 'mmHg' }, { text: '654', from: 'mmHg' }), { a: '1790', b: '87.2' }, { a: { sm_pressure_mixed: '238' }, b: { sm_pressure_inverted: '4910', sm_stopped_at_atm: '0.861' } }))
  it('85.2 kPa to atm; the gas side pushed down 119 mm', () =>
    expectDraft(pressureDraft({ text: '85.2', from: 'kPa', to: 'atm' }, { higher: 'open', height: 119, air: 752 }), { a: '0.841', b: '871' }, { a: { sm_pressure_inverted: '8630', sm_pressure_mixed: '0.112' }, b: { sm_manometer_sign: '633', sm_manometer_h_only: '119' } }))
  it('532 mmHg to atm; 143 kPa to mmHg', () =>
    expectDraft(pressureDraft({ text: '532', from: 'mmHg', to: 'atm' }, { text: '143', from: 'kPa' }), { a: '0.700', b: '1070' }, { a: { sm_pressure_inverted: '404000', sm_pressure_mixed: '5.25' }, b: { sm_pressure_inverted: '19.1', sm_stopped_at_atm: '1.41' } }))
  it('0.482 atm to kPa; the open side pushed down 64 mm', () =>
    expectDraft(pressureDraft({ text: '0.482', from: 'atm', to: 'kPa' }, { higher: 'gas', height: 64, air: 745 }), { a: '48.8', b: '681' }, { a: { sm_pressure_inverted: '0.00476', sm_pressure_mixed: '366' }, b: { sm_manometer_sign: '809', sm_manometer_h_only: '64.0' } }))
  it('takes the difference in heights the way the problem prints it', () => {
    const b = pressureDraft({ text: '0.482', from: 'atm', to: 'kPa' }, { higher: 'gas', height: 64, air: 745 }).parts[1]!
    expect(gradePart(b, { b: '64' })).toMatchObject({ verdict: 'mistake', mistake: 'sm_manometer_h_only' })
  })
})

describe('sm.solids, by hand', () => {
  const solid = (formula: string) => SOLIDS.find((x) => x.name.includes(formula))!
  it('melts above 700 °C, conducts only when melted', () => expectDraft(solidsDraft(solid('NaCl'), ['high', 'solidNo', 'meltedYes']), { a: 'ionic', b: 'ionic' }, { a: { sm_ionic_metallic: 'metallic' }, b: { sm_ionic_metallic: 'metallic' } }))
  it('soft, melts below 200 °C, does not conduct', () => expectDraft(solidsDraft(solid('sucrose'), ['soft', 'low', 'solidNo']), { a: 'molecular', b: 'molecular' }, { a: { sm_network_molecular: 'network' }, b: { sm_network_molecular: 'network' } }))
  it('very hard, melts above 1500 °C, does not conduct even when melted', () => expectDraft(solidsDraft(solid('quartz'), ['scratches', 'veryHigh', 'meltedNo']), { a: 'network', b: 'network' }, { a: { sm_network_molecular: 'molecular' }, b: { sm_network_molecular: 'molecular' } }))
  it('bends, conducts as a solid, melts high', () => expectDraft(solidsDraft(solid('copper'), ['bends', 'solidYes', 'high']), { a: 'metallic', b: 'metallic' }, { a: { sm_ionic_metallic: 'ionic' }, b: { sm_ionic_metallic: 'ionic' } }))

  it('three clues always leave one kind, and every solid has several sets', () => {
    for (const s of SOLIDS) {
      const sets = clueSets(s)
      // Ice is as hard and brittle as a salt, so only its melting point tells it from the others.
      if (s.name.startsWith('ice')) expect(sets).toEqual([['solidNo', 'low', 'neutral']])
      else expect(sets.length, s.name).toBeGreaterThanOrEqual(3)
      expect(sets.some((set) => set.every((c) => allowed([c]).length > 1)), s.name).toBe(true)
      for (const set of sets) expect(allowed(set), `${s.name}: ${set.join(', ')}`).toEqual([s.kind])
    }
  })
  it('a brittle solid may still be molecular, as ice is, so that clue never rules the kind out', () => {
    expect(allowed(['brittle', 'solidNo', 'neutral'])).toEqual(['molecular', 'network'])
  })
  it('says only what is true of the substance: the facts, pinned', () => {
    const has = (clue: Clue) => SOLIDS.filter((s) => s.clues.includes(clue)).map((s) => /\(([^)]*)\)/.exec(s.name)![1]!.split(' ').pop())
    expect(SOLIDS.map((s) => s.kind)).toEqual([...Array(3).fill('ionic'), ...Array(4).fill('molecular'), ...Array(3).fill('network'), ...Array(2).fill('metallic')])
    expect(has('meltedNo')).toEqual(['SiO₂'])
    expect(has('waterYes')).toEqual(['NaCl'])
    expect(has('waterNo')).toEqual(['C₁₂H₂₂O₁₁'])
    expect(has('solidYes')).toEqual(['Fe', 'Cu'])
    expect(has('veryHigh')).toEqual(['MgO', 'C', 'SiO₂', 'SiC', 'Fe'])
    expect(has('scratches')).toEqual(['C', 'SiO₂', 'SiC'])
    expect(has('soft')).toEqual(['I₂', 'CO₂', 'C₁₂H₂₂O₁₁'])
    // Silicon carbide conducts a little, so nothing is said about it.
    expect(has('solidNo')).not.toContain('SiC')
  })
})

// --- solved again from the printed words, with plain Math and none of the lesson's code ------------------------------

/** Grams per mole, from the periodic table on the classroom wall. */
const MASS: Record<string, number> = { He: 4, H2: 2, N2: 28, O2: 32, F2: 38, CO: 28, CH4: 16, C2H6: 30, CO2: 44, Cl2: 71, NH3: 17, C3H8: 44, SO2: 64 }

solveAgain(STATES_OF_MATTER, 'sm.kinetic', (p) => {
  const words = readPlain(p.prompt)
  const [x, y] = [...words.matchAll(/([\d.]+) g of [a-z ]+ \((\w+)\) at (-?\d+) (°C|K)/g)].map((m) => ({ mass: MASS[m[2]!]!, T: Number(m[3]) + (m[4] === 'K' ? 0 : 273) }))
  const t = Number(/A third sample, of [a-z ]+, is at (-?\d+) °C/.exec(words)![1])
  const k = { twice: 2, 'three times': 3, half: 0.5 }[/have (twice|three times|half) the average/.exec(p.parts[2]!.ask!)![1] as 'twice']
  // Mean speed squared goes as T/M.
  const [vx, vy] = [x!.T / x!.mass, y!.T / y!.mass]
  const which = (a: number, b: number) => (a === b ? 'same' : a > b ? 'X' : 'Y')
  return { a: which(x!.T, y!.T), b: which(vx, vy), c: k * (t + 273) }
})

/** One atmosphere in each unit. */
const ONE: Record<string, number> = { atm: 1, mmHg: 760, kPa: 101.3 }
solveAgain(STATES_OF_MATTER, 'sm.pressure', (p) => {
  const words = readPlain(p.prompt)
  const convert = (ask: string) => {
    const m = /Change ([\d.]+) (\w+) to .*\((\w+)\)/.exec(readPlain(ask))!
    const figs = m[1]!.replace('.', '').replace(/^0+/, '').length
    // 101.3 is good to four figures itself.
    return Number(((Number(m[1]) * ONE[m[3]!]!) / ONE[m[2]!]!).toPrecision(Math.min(figs, 4)))
  }
  const tube = /The mercury stands (\d+) mm higher on the (open side|side of the flask), and the air pressure is (\d+) mmHg/.exec(words)
  const b = tube ? Number(tube[3]) + (tube[2] === 'open side' ? 1 : -1) * Number(tube[1]) : convert(p.parts[1]!.ask!)
  return { a: convert(p.parts[0]!.ask!), b }
})

solveAgain(STATES_OF_MATTER, 'sm.solids', (p) => {
  const words = readPlain(p.prompt)
  const named = /crystal of (.*)\.$/.exec(words)
  const metals = /\b(Na|Mg|Ca|Fe|Cu)/
  if (named) {
    const formula = named[1]!
    const kind = metals.test(formula) ? (/\((Fe|Cu)\)/.test(formula) ? 'metallic' : 'ionic') : /diamond|Si/.test(formula) ? 'network' : 'molecular'
    return { a: kind, b: kind }
  }
  // Each kind described by hand; a kind is out as soon as one sentence contradicts it.
  const against: Record<string, RegExp> = {
    ionic: /conducts electricity as a solid|does not conduct electricity even|solution does not conduct|below 200|soft|can be bent|carry no charge/,
    molecular: /conducts electricity as a solid|conducts electricity when it is melted|does not melt below|scratch glass|carry a charge/,
    network: /conducts electricity as a solid|conducts electricity when it is melted|dissolves|below 200|soft|can be bent|carry a charge/,
    metallic: /does not conduct electricity|dissolves|shatters|carry no charge/,
  }
  const left = Object.keys(against).filter((k) => !against[k]!.test(words))
  expect(left, words).toHaveLength(1)
  return { a: left[0]!, b: left[0]! }
})

// --- what the choices alone may not tell -------------------------------------------------------------------------------

it('every wrong button of the first two kinetic parts has a named reason in most problems', () => {
  const { seen } = sweep(STATES_OF_MATTER, STATES_OF_MATTER.templates[0]!, 60)
  const named = seen.filter((s) => s.draft.parts[0]!.traps.length > 0 && s.draft.parts[1]!.traps.length > 0)
  expect(named.length).toBeGreaterThan(0.75 * seen.length)
})

it('the right choice of the last solids part stands in every place', () => {
  const { seen } = sweep(STATES_OF_MATTER, STATES_OF_MATTER.templates[2]!, 60)
  const places = seen.map(({ answer }) => {
    const b = answer.parts[1]!
    return b.kind === 'choice' ? b.choices.findIndex((c) => c.id === b.answer) : -1
  })
  expect(new Set(places)).toEqual(new Set([0, 1, 2, 3]))
})
