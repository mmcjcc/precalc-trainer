/** Units, density and temperature: the kit's standard tests, the cases worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, readNumbers, readPlain, solveAgain, sweep } from '@/content/parts/testing'
import type { PartsAnswer } from '@/content/parts/types'
import { UNIT_CONVERSION } from '.'
import { convertDraft, countItem, densityItem, powerItem, rateItem, type CountStory } from './convert'
import { densityDraft, massDraft, MATERIALS, volumeDraft } from './density'
import { errorDraft, type Trials } from './error'
import { prefixDraft } from './prefix'
import { temperatureDraft } from './temperature'

lessonContract(UNIT_CONVERSION, {
  cardNumbers: {
    numbers: [1e6, 1e3, 1e-1, 1e-2, 1e-3, 1e-6, 1e-9, 273, 32, 1.8, 84],
    reason: 'the powers the prefixes stand for and the numbers of the temperature formulas are the rules themselves; the 84 is the calculator’s name',
  },
})

describe('ms.prefix, by hand', () => {
  it('385 mg and 0.0452 km', () =>
    expectDraft(prefixDraft({ text: '385', base: 'g', from: 'm', to: '' }, { text: '0.0452', base: 'm', from: 'k', to: 'c' }), { a: '0.385', b: '4520' }, { a: { ms_factor_inverted: '385000' }, b: { ms_factor_inverted: '4.52 x 10^-7', ms_stopped_at_base: '45.2' } }))
  it('73.4 mL and 6.15 kg', () =>
    expectDraft(prefixDraft({ text: '73.4', base: 'L', from: 'm', to: '' }, { text: '6.15', base: 'g', from: 'k', to: 'm' }), { a: '0.0734', b: '6.15 x 10^6' }, { a: { ms_factor_inverted: '73400' }, b: { ms_factor_inverted: '6.15 x 10^-6', ms_stopped_at_base: '6150' } }))
  it('2.65 µs and 48.5 nm', () =>
    expectDraft(prefixDraft({ text: '2.65', base: 's', from: 'µ', to: '' }, { text: '48.5', base: 'm', from: 'n', to: 'µ' }), { a: '2.65 x 10^-6', b: '0.0485' }, { a: { ms_factor_inverted: '2.65 x 10^6' }, b: { ms_factor_inverted: '48500', ms_stopped_at_base: '4.85 x 10^-8' } }))
  it('9.12 cm and 364 µg', () =>
    expectDraft(prefixDraft({ text: '9.12', base: 'm', from: 'c', to: '' }, { text: '364', base: 'g', from: 'µ', to: 'm' }), { a: '0.0912', b: '0.364' }, { a: { ms_factor_inverted: '912' }, b: { ms_factor_inverted: '364000', ms_stopped_at_base: '3.64 x 10^-4' } }))
  it('one of two steps the wrong way is the same mistake: 0.0452 km is 45.2 m, and that is not 0.452 cm', () =>
    expectDraft(prefixDraft({ text: '385', base: 'g', from: 'm', to: '' }, { text: '0.0452', base: 'm', from: 'k', to: 'c' }), {}, { b: { ms_factor_inverted: '0.452' } }))
})

describe('ms.convert, by hand', () => {
  const TABLETS: CountStory = { sentence: 'A patient takes N tablets a day for S, and each tablet holds E of a medicine.', ask: 'How many grams (g) is that?', unit: 'mg', to: 'g', per: 'tablets' }
  it('88.5 km/h and 45.2 cm²', () => {
    const draft = convertDraft(rateItem('88.5', 'km/h', 'A car drives at V.', 'its speed'), powerItem('45.2', 'cm²', 'A card has an area of V.', 'its area'))
    expectDraft(draft, { a: '24.6', b: '0.00452' }, { a: { ms_one_unit_only: '88500', ms_factor_inverted: '319' }, b: { ms_unit_not_powered: '0.452', ms_factor_inverted: '452000' } })
    expectDraft(draft, {}, { a: { ms_one_unit_only: '0.0246' } })
  })
  it('0.650 L/min and 7.87 g/cm³', () => {
    const draft = convertDraft(rateItem('0.650', 'L/min', 'A pump moves V.', 'its flow'), densityItem('7.87', 'g/cm³', 'Iron has a density of V.', 'its density'))
    expectDraft(draft, { a: '10.8', b: '7870' }, { a: { ms_one_unit_only: '650.', ms_factor_inverted: '0.0390' }, b: { ms_unit_not_powered: '0.787', ms_one_unit_only: '0.00787' } })
    expectDraft(draft, {}, { a: { ms_one_unit_only: '0.0108' }, b: { ms_one_unit_only: '7.87 x 10^6' } })
  })
  it('14.2 m/s and 0.0364 m³', () => {
    const draft = convertDraft(rateItem('14.2', 'm/s', 'The wind blows at V.', 'its speed'), powerItem('0.0364', 'm³', 'A bag holds V.', 'its volume'))
    expectDraft(draft, { a: '51.1', b: '36400' }, { a: { ms_factor_inverted: '3.94', ms_one_unit_only: '0.0142' }, b: { ms_unit_not_powered: '3.64', ms_factor_inverted: '3.64 x 10^-8' } })
    expectDraft(draft, {}, { a: { ms_one_unit_only: '51100' } })
  })
  it('3 tablets a day of 215 mg for 14 days, and 528 mm³', () => {
    const draft = convertDraft(countItem(TABLETS, '215', 3, 14, 'days'), powerItem('528', 'mm³', 'A pill takes up V.', 'its volume'))
    expectDraft(draft, { a: '9.03', b: '0.528' }, { a: { ms_stopped_at_base: '9030' }, b: { ms_unit_not_powered: '52.8', ms_factor_inverted: '528000' } })
  })
  it('the same tablets for 2 weeks: weeks counted as days', () =>
    expectDraft(convertDraft(countItem(TABLETS, '215', 3, 2, 'weeks'), powerItem('528', 'mm³', 'A pill takes up V.', 'its volume')), { a: '9.03' }, { a: { ms_stopped_at_base: '9030', ms_one_unit_only: '1.29' } }))
  it('names an exact factor that was allowed to limit the answer', () => {
    const [part] = convertDraft(powerItem('45.2', 'cm²', 'A card has an area of V.', 'its area'), powerItem('528', 'mm³', 'A pill takes up V.', 'its volume')).parts
    expect(gradePart(part!, { a: '0.005' })).toMatchObject({ verdict: 'mistake', mistake: 'sf_exact_limited' })
  })
})

describe('ms.density, by hand', () => {
  it('49.8 g raises the water from 25.0 to 43.5 mL', () =>
    expectDraft(densityDraft('A piece of metal', '49.8', { by: 'water', before: '25.0', after: '43.5' }, true), { a: '18.5', b: '2.69', c: 'sinks' }, { a: { ms_total_volume: '43.5' }, b: { ms_density_inverted: '0.371', ms_total_volume: '1.14' } }))
  it('35.5 mL of ethanol', () => expectDraft(massDraft(MATERIALS.ethanol, { by: 'given', volume: '35.5' }), { a: '28.0' }, { a: { ms_density_inverted: '45.0' } }))
  it('112 g of iron', () => expectDraft(volumeDraft(MATERIALS.iron, '112'), { a: '14.2' }, { a: { ms_density_inverted: '881' } }))
  it('12.4 g, 2.15 by 3.40 by 1.85 cm', () =>
    expectDraft(densityDraft('A block', '12.4', { by: 'edges', edges: ['2.15', '3.40', '1.85'] }, true), { a: '13.5', b: '0.917', c: 'floats' }, { a: { ms_sides_added: '7.40' }, b: { ms_density_inverted: '1.09', ms_sides_added: '1.68' } }))
  it('a mass from a volume that was found first: 8.96 × 18.5', () =>
    expectDraft(massDraft(MATERIALS.copper, { by: 'water', before: '25.0', after: '43.5' }), { a: '18.5', b: '166' }, { b: { ms_density_inverted: '2.06', ms_total_volume: '390' } }))
})

describe('ms.temperature, by hand', () => {
  it('25 °C', () => expectDraft(temperatureDraft([{ way: 'CK', from: 25 }, { way: 'CF', from: 25 }]), { a: '298', b: '77' }, { a: { ms_kelvin_backwards: '−248' }, b: { ms_fahrenheit_order: '102.6' } }))
  it('−10 °C', () => expectDraft(temperatureDraft([{ way: 'CK', from: -10 }, { way: 'CF', from: -10 }]), { a: '263', b: '14' }, { a: { ms_kelvin_backwards: '−283' }, b: { ms_fahrenheit_order: '39.6' } }))
  it('350 K and 95 °F', () => {
    const draft = temperatureDraft([{ way: 'KC', from: 350 }, { way: 'FC', from: 95 }])
    expectDraft(draft, { a: '77', b: '35' }, { a: { ms_kelvin_backwards: '623' }, b: { ms_fahrenheit_order: '20.8' } })
    expectDraft(draft, {}, { b: { ms_fahrenheit_order: '21' } })
  })
  it('from 18 °C to 53 °C', () => expectDraft(temperatureDraft([{ change: 'K', from: 18, to: 53 }, { change: 'F', from: 18, to: 53 }]), { a: '35', b: '63' }, { a: { ms_change_shifted: '308' }, b: { ms_change_shifted: '95' } }))
  it('takes the unit when she types it', () => {
    const [k, f] = temperatureDraft([{ way: 'CK', from: 25 }, { way: 'CF', from: 25 }]).parts
    for (const text of ['298 K', '298K']) expect(gradePart(k!, { a: text }).verdict, text).toBe('correct')
    for (const text of ['77 °F', '77°F', '77.0']) expect(gradePart(f!, { b: text }).verdict, text).toBe('correct')
    expect(gradePart(temperatureDraft([{ way: 'FC', from: 95 }]).parts[0]!, { a: '35 °C' }).verdict).toBe('correct')
  })
})

describe('ms.error, by hand', () => {
  const density = (accepted: string, trials: Trials['trials'], of: Trials['of']): Trials => ({ what: 'the density', heading: 'Density', unit: 'g/mL', accepted, trials, of })
  it('2.58, 2.57, 2.59 for 2.70', () =>
    expectDraft(errorDraft(density('2.70', ['2.58', '2.57', '2.59'], { trial: 1 }), 'precise'), { a: 'precise', b: '−4.4' }, { a: { ms_accuracy_precision: 'average' }, b: { ms_error_over_measured: '−4.7', ms_error_sign: '4.4' } }))
  it('78.1, 81.3, 75.8 for 78.4', () =>
    expectDraft(errorDraft(density('78.4', ['78.1', '81.3', '75.8'], { trial: 2 }), 'average'), { a: 'average', b: '3.7' }, { a: { ms_accuracy_precision: 'precise' }, b: { ms_error_over_measured: '3.6', ms_error_sign: '−3.7' } }))
  it('8.95, 8.97, 8.96 for 8.96, and a later 8.21', () =>
    expectDraft(errorDraft(density('8.96', ['8.95', '8.97', '8.96'], { later: '8.21' }), 'both'), { a: 'both', b: '−8.4' }, { b: { ms_error_over_measured: '−9.1', ms_error_sign: '8.4' } }))
  it('1.42, 1.93, 1.71 for 1.26', () =>
    expectDraft(errorDraft(density('1.26', ['1.42', '1.93', '1.71'], { trial: 1 }), 'neither'), { a: 'neither', b: '13' }, { b: { ms_error_over_measured: '11', ms_error_sign: '−13' } }))
})

// --- what a wrong answer is told -------------------------------------------------------------------------------------

const problems = (id: string, seeds = 60) => sweep({ cards: UNIT_CONVERSION.cards, mistakes: UNIT_CONVERSION.mistakes }, UNIT_CONVERSION.templates.find((t) => t.id === id)!, seeds).seen

describe('notes that have to be true', () => {
  it('a decimal point in the wrong place is not called a rounding mistake', () => {
    let tried = 0
    for (const id of ['ms.prefix', 'ms.convert', 'ms.density'])
      for (const { seed, draft } of problems(id))
        for (const p of draft.parts) {
          if (p.kind !== 'measured') continue
          const right = Number(p.answer.replace(/ x 10\^/, 'e'))
          for (const by of [10, 100, 1000]) {
            if (right / by < 0.01 || right / by > 1e6) continue
            tried++
            const g = gradePart(p, { [p.id]: String(Number((right / by).toPrecision(6))) })
            expect(g.verdict === 'mistake' && g.mistake, `${id} ${seed} ${p.id} ÷ ${by}`).not.toBe('sf_lost_placeholders')
            expect(g.message, `${id} ${seed} ${p.id} ÷ ${by}`).not.toMatch(/you started from/)
          }
        }
    expect(tried).toBeGreaterThan(200)
  })
  it('the first line of the worked answer from prefix to prefix is always one step short, never upside down', () => {
    const draft = prefixDraft({ text: '385', base: 'g', from: 'm', to: '' }, { text: '4.38', base: 'L', from: 'm', to: 'µ' })
    expectDraft(draft, { b: '4380' }, { b: { ms_stopped_at_base: '0.00438' } })
    expectDraft(prefixDraft({ text: '385', base: 'g', from: 'm', to: '' }, { text: '0.0362', base: 'm', from: 'k', to: 'M' }), {}, { b: { ms_stopped_at_base: '36.2' } })
    for (const { seed, draft: { parts: [, b] } } of problems('ms.prefix')) {
      const m = /Change ([\d.]+) (\S+) to/.exec(readPlain(b!.ask!))!
      const typed = String(Number((Number(m[1]) * inBase(m[2]!)).toPrecision(6)))
      expect(gradePart(b!, { b: typed }), `seed ${seed}: ${typed}`).toMatchObject({ verdict: 'mistake', mistake: 'ms_stopped_at_base' })
    }
  })
  it('32 added first is named with its decimal and as a whole number', () => {
    const [part] = temperatureDraft([{ way: 'CF', from: 235 }]).parts
    for (const text of ['480.6', '481']) expect(gradePart(part!, { a: text }), text).toMatchObject({ verdict: 'mistake', mistake: 'ms_fahrenheit_order' })
  })
  it('says which shift to use for kelvins, and keeps it out of the Fahrenheit parts', () => {
    const [k, c, f] = temperatureDraft([{ way: 'CK', from: 235 }, { way: 'KC', from: 493 }, { way: 'CF', from: 235 }]).parts
    for (const p of [k!, c!]) expect(p.hint).toMatch(/273/)
    expect(f!.hint).not.toMatch(/273/)
    for (const g of [gradePart(k!, { a: '508.15' }), gradePart(c!, { b: '219.85' })]) expect(g).toMatchObject({ verdict: 'wrong', message: expect.stringMatching(/taken as 273 here/) })
  })
  it('a change asks for no minus sign, and says so when she types one', () => {
    for (const change of ['K', 'F'] as const) {
      const [part] = temperatureDraft([{ change, from: 40, to: -22 }]).parts
      expect(part!.hint).not.toMatch(/Put a minus/)
      expect(part!.hint).toMatch(/no minus sign/)
      const right = change === 'K' ? 62 : 111.6
      expect(gradePart(part!, { a: `-${right}` })).toMatchObject({ verdict: 'wrong', message: expect.stringMatching(/no minus sign/) })
    }
  })
  it('speaks of a change of 1.8 degrees, not of a reading', () => {
    const [part] = temperatureDraft([{ change: 'F', from: 18, to: 53 }]).parts
    expect(part!.reveal.join(' ')).toMatch(/A change of one degree Celsius is a change of 1\.8 degrees Fahrenheit/)
  })
})

// --- solved again from the printed words, with plain Math and none of the lesson's code ------------------------------

const ONE: Record<string, number> = { M: 1e6, k: 1e3, '': 1, d: 0.1, c: 0.01, m: 1e-3, µ: 1e-6, μ: 1e-6, n: 1e-9 }

/** How many m, g, L or s one such unit is: "km" is 1000, "m" is 1, "mm" is 0.001. */
function inBase(unit: string): number {
  const base = unit.slice(-1)
  if (!'mgLs'.includes(base)) throw new Error(`no unit ${unit}`)
  return ONE[unit.slice(0, -1)]!
}

/** To so many significant figures, as a book rounds. */
const figures = (x: number, n: number): number => Number(x.toPrecision(n))
/** The figures a printed number shows. It never ends in a zero without a decimal point here. */
const shown = (text: string): number => text.replace('.', '').replace(/^0+/, '').length
const number = (text: string): number => Number(text)

solveAgain(UNIT_CONVERSION, 'ms.prefix', (p) => {
  const solve = (ask: string) => {
    const m = /Change ([\d.]+) (\S+) to .*\((\S+)\)/.exec(readPlain(ask))!
    return figures((number(m[1]!) * inBase(m[2]!)) / inBase(m[3]!), shown(m[1]!))
  }
  return { a: solve(p.parts[0]!.ask!), b: solve(p.parts[1]!.ask!) }
})

/** Each unit in m, m², m³, s, kg or L, so that a conversion is one division whatever its kind. */
const SI: Record<string, number> = { m: 1, km: 1000, cm: 0.01, mm: 0.001, s: 1, h: 3600, min: 60, g: 0.001, kg: 1, L: 1, mL: 0.001 }
function size(unit: string): number {
  const [top, bottom] = unit.split('/')
  const one = (u: string) => SI[u.replace(/\^\d$/, '')]! ** Number(/\^(\d)$/.exec(u)?.[1] ?? 1)
  return bottom === undefined ? one(top!) : one(top!) / one(bottom)
}

solveAgain(UNIT_CONVERSION, 'ms.convert', (p) => {
  const sentences = readPlain(p.prompt).split(/(?<=[a-z\d³²]\.) (?=[A-Z])/)
  expect(sentences).toHaveLength(2)
  const solve = (sentence: string, ask: string) => {
    const to = /\((\S+)\)/.exec(readPlain(ask))![1]!
    const many = /(\d+) (?:tablets|drinks|meals|bottles) a (?:day|minute) for (\d+) (days|weeks|hours)/.exec(sentence)
    if (many) {
      const each = /([\d.]+) (mg|mL|g) of|mass of ([\d.]+) (g)/.exec(sentence)!
      const [text, unit] = [each[1] ?? each[3]!, each[2] ?? each[4]!]
      const total = number(text) * Number(many[1]) * Number(many[2]) * { days: 1, weeks: 7, hours: 60 }[many[3] as 'days']
      return figures({ mg: 1e-3, mL: 1e-3, g: 1 }[unit as 'mg']! * total * (to === 'kg' ? 1e-3 : 1), shown(text))
    }
    const m = /([\d.]*\d) (\S+?)\.?$/.exec(sentence)!
    return figures((number(m[1]!) * size(m[2]!)) / size(to), shown(m[1]!))
  }
  return { a: solve(sentences[0]!, p.parts[0]!.ask!), b: solve(sentences[1]!, p.parts[1]!.ask!) }
})

solveAgain(UNIT_CONVERSION, 'ms.density', (p) => {
  const s = readPlain(p.prompt)
  const given = (pattern: RegExp) => {
    const m = pattern.exec(s)
    return m ? m.slice(1).map(Number) : null
  }
  const level = given(/from ([\d.]+) mL to ([\d.]+) mL/)
  const box = given(/([\d.]+) cm by ([\d.]+) cm by ([\d.]+) cm/)
  const volume = level ? level[1]! - level[0]! : box ? box.reduce((x, y) => x * y) : given(/have ([\d.]+) (?:mL|cm\^3) of it/)?.[0]
  const mass = given(/([\d.]+) g(?: of it)?\./)?.[0]
  const density = given(/density of ([\d.]+) g/)?.[0]
  const found = level || box ? { a: figures(volume!, 3) } : {}
  if (density === undefined) {
    const d = figures(mass! / volume!, 3)
    return { ...found, b: d, c: d < 1 ? 'floats' : 'sinks' }
  }
  const answer = figures(volume === undefined ? mass! / density : density * volume, 3)
  return level || box ? { ...found, b: answer } : { a: answer }
})

solveAgain(UNIT_CONVERSION, 'ms.temperature', (p) => {
  const solve = (ask: string): number => {
    const s = readPlain(ask)
    const m = /Write (-?\d+) ?(°C|K|°F) in .*\((°C|K|°F)\)/.exec(s)
    if (m) {
      const t = Number(m[1])
      const kelvin = { '°C': t + 273, K: t, '°F': (t + 459.4) / 1.8 }[m[2] as 'K']
      return Math.round({ '°C': kelvin - 273, K: kelvin, '°F': kelvin * 1.8 - 459.4 }[m[3] as 'K'])
    }
    const [from, to] = readNumbers(/(?:warms|cools) from .*/.exec(readPlain(p.prompt))![0]) as [number, number]
    const size = Math.abs(to - from)
    return s.includes('kelvins') ? size : Math.round(size * 1.8)
  }
  return Object.fromEntries(p.parts.map((part) => [part.id, solve(part.ask!)]))
})

function trials(p: PartsAnswer): { accepted: number; values: number[]; places: number } {
  const figure = p.figures![0]!
  if (figure.kind !== 'table') throw new Error('expected the table of trials')
  const cells = figure.spec.rows.map((r) => r[1]!)
  return { accepted: readNumbers(p.prompt)[0]!, values: cells.map(Number), places: cells[0]!.split('.')[1]!.length }
}

solveAgain(UNIT_CONVERSION, 'ms.error', (p) => {
  const { accepted, values, places } = trials(p)
  const average = values.reduce((x, y) => x + y) / 3
  const together = (Math.max(...values) - Math.min(...values)) / accepted
  const off = Math.abs(average - accepted) / accepted
  // Nobody can argue: everything is either within one percent or at least five away.
  for (const x of [together, off]) expect(x < 0.01 || x > 0.049, `${p.prompt} ${values.join(', ')}`).toBe(true)
  const ask = readPlain(p.parts[1]!.ask!)
  const trial = /error of trial (\d)/.exec(ask)
  const measured = trial ? values[Number(trial[1]) - 1]! : /average/.test(ask) ? average : Number(/gives ([\d.]+)/.exec(ask)![1])
  const difference = Number((measured - accepted).toFixed(places))
  const kept = shown(Math.abs(difference).toFixed(places))
  return {
    a: together < 0.01 ? (off < 0.01 ? 'both' : 'precise') : off < 0.01 ? 'average' : 'neither',
    b: figures((difference / accepted) * 100, kept),
  }
})
