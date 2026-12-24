/** Chapter 17, first part: the kit's standard tests, every case worked by hand, and each problem type solved again from its words. */
import { describe, expect, it } from 'vitest'
import { drawLesson } from '@/content/parts/define'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, solveAgain } from '@/content/parts/testing'
import type { PartsAnswer } from '@/content/parts/types'
import { HEAT_FLOW } from '.'
import { CARDS } from './cards'
import { dissolveDraft, metalDraft } from './calorimeter'
import { SOLIDS, solidOf, STUFF, stuffOf } from './facts'
import { PHASE, phaseDraft } from './phase'
import { finalDraft, heatDraft, massDraft, materialDraft } from './specific'

lessonContract(HEAT_FLOW, {
  cardNumbers: { numbers: [1000], reason: 'joules to kilojoules is the rule itself' },
})

// A slip whose next digit is a 5 is left without a name by the kit, because it can honestly be written two ways. The spec has four of them
// on its numbers: 4.255 and 0.8126 in th.calorimeter, 86.96 and 4.546 in th.phase. The cases beside them name the same slips.

describe('th.specific, by hand', () => {
  it('245 g of water', () => expectDraft(heatDraft(stuffOf('water'), '245', '22.0', '85.6'), { a: 'absorbs', b: '65.1' }, { a: { th_sign_flipped: 'releases' }, b: { th_sign_flipped: '-65.1', th_joules_for_kj: '65100', th_temperature_for_change: '87.7' } }))
  it('362 g of iron that cools', () => expectDraft(heatDraft(stuffOf('iron'), '362', '98.4', '25.8'), { a: 'releases', b: '-11.8' }, { a: { th_sign_flipped: 'absorbs' }, b: { th_sign_flipped: '11.8', th_joules_for_kj: '-11800', th_temperature_for_change: '4.19' } }))
  it('84.5 g of a metal', () => expectDraft(materialDraft(stuffOf('iron'), '84.5', '1.26', '21.4', '54.6'), { a: 'absorbs', b: '0.449' }, { a: { th_sign_flipped: 'releases' }, b: { th_heat_inverted: '2.23', th_temperature_for_change: '0.273', th_joules_for_kj: '4.49 x 10^-4' } }))
  it('155 g of aluminum, the final temperature', () => expectDraft(finalDraft(stuffOf('aluminum'), '155', '5.27', '23.5', true), { a: 'absorbs', b: '61.4' }, { a: { th_sign_flipped: 'releases' }, b: { th_change_as_final: '37.9' } }))
  it('a copper block, its mass', () => expectDraft(massDraft(stuffOf('copper'), '3.84', '96.5', '24.7'), { a: 'releases', b: '139' }, { a: { th_sign_flipped: 'absorbs' }, b: { th_temperature_for_change: '404', th_joules_for_kj: '0.139' } }))
})

describe('th.calorimeter, by hand', () => {
  it('215 g of silver', () =>
    expectDraft(metalDraft({ metal: '215', hot: '98.6', water: '48.5', cold: '20.4', end: '36.0' }), { a: '3160', b: '62.6', c: '0.235' }, {
      a: { th_temperature_for_change: '7300' },
      b: { th_same_change: '15.6' },
      c: { th_same_change: '0.943', th_temperature_for_change: '0.409' },
    }))
  it('112 g of iron', () =>
    expectDraft(metalDraft({ metal: '112', hot: '99.2', water: '56.1', cold: '21.6', end: '35.3' }), { a: '3210', b: '63.9', c: '0.449' }, {
      a: { th_temperature_for_change: '8280' },
      b: { th_same_change: '13.7' },
      c: { th_same_change: '2.09', th_heat_inverted: '2.23' },
    }))
  it('18.4 g of ammonium nitrate', () =>
    expectDraft(dissolveDraft(solidOf('NH4NO3'), '18.4', '115', '24.6', '14.1'), { a: '-5.85', b: '0.230', c: '25.5' }, {
      a: { th_sign_flipped: '5.85', th_solute_mass_left_out: '-5.05', th_joules_for_kj: '-5850' },
      b: { mo_molar_mass_inverted: '1470' },
      c: { th_sign_flipped: '-25.5', th_per_gram: '0.318' },
    }))
  it('12.7 g of calcium chloride', () =>
    expectDraft(dissolveDraft(solidOf('CaCl2'), '12.7', '135', '21.3', '36.5'), { a: '9.38', b: '0.114', c: '-82.0' }, {
      a: { th_sign_flipped: '-9.38', th_solute_mass_left_out: '8.58', th_joules_for_kj: '9380' },
      b: { mo_molar_mass_inverted: '1410' },
      c: { th_sign_flipped: '82.0', th_per_gram: '-0.739' },
    }))
})

describe('th.phase, by hand', () => {
  it('38.5 g of ice at 0 °C to water', () =>
    expectDraft(phaseDraft({ mass: '38.5', steps: ['melt', 'water'], from: '0', to: '52.0' }), { a: '12.8', b: '8.37', c: '21.2' }, {
      a: { mo_stopped_at_moles: '2.14' },
      b: { th_joules_for_kj: '8370' },
      c: { th_phase_step_left_out: '12.8', th_joules_for_kj: '8380' },
    }))
  it('56.3 g of water to steam', () =>
    expectDraft(phaseDraft({ mass: '56.3', steps: ['water', 'boil'], from: '28.0', to: '100' }), { a: '16.9', b: '127', c: '144' }, {
      a: { th_joules_for_kj: '16900', th_temperature_for_change: '23.5' },
      b: { th_fusion_vapor_swapped: '18.8' },
      c: { th_phase_step_left_out: '127', th_joules_for_kj: '17100' },
    }))
  it('72.5 g of cold ice to water', () =>
    expectDraft(phaseDraft({ mass: '72.5', steps: ['ice', 'melt'], from: '-15.0', to: '0' }), { a: '2.24', b: '24.2', c: '26.4' }, {
      a: { th_joules_for_kj: '2240' },
      b: { th_fusion_vapor_swapped: '164' },
      c: { th_phase_step_left_out: '24.2' },
    }))
  it('16.3 g of steam to water', () =>
    expectDraft(phaseDraft({ mass: '16.3', steps: ['boil', 'water'], from: '100', to: '35.0' }), { a: '-36.8', b: '-4.43', c: '-41.2' }, {
      a: { th_sign_flipped: '36.8', th_fusion_vapor_swapped: '-5.44' },
      b: { th_sign_flipped: '4.43', th_joules_for_kj: '-4430' },
      c: { th_sign_flipped: '41.2', th_phase_step_left_out: '-36.8' },
    }))
})

describe('the numbers the problems are made from', () => {
  it('has one specific heat for each material, and a heat of solution for each solid', () => {
    expect(Object.fromEntries(STUFF.map((s) => [s.name, s.c]))).toEqual({
      water: '4.18', ethanol: '2.44', magnesium: '1.02', aluminum: '0.897', iron: '0.449', nickel: '0.444', zinc: '0.388', copper: '0.385', silver: '0.235', tin: '0.227', lead: '0.129', gold: '0.129',
    })
    expect(Object.fromEntries(SOLIDS.map((s) => [s.formula, s.heat]))).toEqual({ NH4NO3: 25.7, KCl: 17.2, KNO3: 34.9, NaNO3: 20.5, NH4Cl: 14.8, CaCl2: -82, NaOH: -44.5, KOH: -57.6 })
  })
  it('points at the other heat when the melting step takes the wrong one and boiling is still to come', () => {
    const d = phaseDraft({ mass: '38.5', steps: ['melt', 'water', 'boil'], from: '0', to: '100' })
    // 38.5 ÷ 18.02 × 40.7 = 86.96 is the answer of the third step.
    expect(gradePart(d.parts[0]!, { a: '87.0' })).toMatchObject({ verdict: 'wrong', message: expect.stringContaining('two such heats') })
    expect(gradePart(d.parts[2]!, { c: '12.8' })).toMatchObject({ mistake: 'th_fusion_vapor_swapped' })
  })
  it('draws the path on the curve: from start to end, up or down', () => {
    const marks = (p: Parameters<typeof phaseDraft>[0]) => {
      const f = phaseDraft(p).figures![0]!
      if (f.kind !== 'chart' || f.spec.kind !== 'line') throw new Error('no curve')
      return { ys: f.spec.series[1]!.points.map(([, y]) => y), rising: f.spec.series[1]!.points.every(([x], i, all) => i === 0 || x > all[i - 1]![0]), alt: f.spec.ariaLabel }
    }
    expect(marks({ mass: '20.5', steps: ['ice', 'melt', 'water'], from: '-12.0', to: '40.0' })).toMatchObject({ ys: [-12, 0, 0, 40], rising: true, alt: expect.stringContaining('starts at −12.0 °C and ends at 40.0 °C') })
    expect(marks({ mass: '20.5', steps: ['steam', 'boil'], from: '120.0', to: '100' })).toMatchObject({ ys: [120, 100, 100], rising: true, alt: expect.stringContaining('removed') })
    expect(marks({ mass: '20.5', steps: ['melt', 'ice'], from: '0', to: '-20.0' })).toMatchObject({ ys: [0, 0, -20], rising: true })
  })
})

describe('what she reads and what she may write down on the way', () => {
  it('th.phase: moles written down with the figures of the mass, or with one more, lead to the same heat', () => {
    const off: string[] = []
    for (let seed = 1; seed <= 60; seed++) {
      const p = drawLesson(PHASE, HEAT_FLOW, seed).drawn!.answer
      const mass = Number(/([\d.]+) g of/.exec(p.prompt)![1])
      for (const part of p.parts) {
        const perMole = /at 0 °C\. What/.test(part.ask!) && /melts|freezes/.test(part.ask!) ? 6.01 : /at 100 °C\. What/.test(part.ask!) && /steam|condenses/.test(part.ask!) ? 40.7 : 0
        if (perMole === 0) continue
        for (const figs of [3, 4]) {
          const heat = Number((mass / 18.02).toPrecision(figs)) * perMole
          if (heat.toPrecision(3) !== Math.abs(Number(part.answer)).toPrecision(3)) off.push(`seed ${seed}, ${part.id}: ${heat} for ${String(part.answer)}`)
        }
      }
    }
    expect(off).toEqual([])
  })
  it('never sets “heat of the solution” beside “heat of solution”', () => {
    const d = dissolveDraft(solidOf('NH4NO3'), '18.4', '115', '24.6', '14.1')
    const words = JSON.stringify([d, CARDS])
    expect(words).not.toMatch(/heat of (?:the )?solution/i)
    expect(d.parts.map((x) => x.label)).toEqual(['q of the liquid in the cup', 'Moles of NH₄NO₃', 'ΔH of dissolving'])
  })
  it('asks which way heat goes, not how much of it a sample has', () => {
    const [a] = heatDraft(stuffOf('zinc'), '245', '22.0', '85.6').parts
    expect(`${a!.ask} ${a!.nudge}`).not.toMatch(/its heat|more heat|less heat/)
  })
})

// --- solved again from the printed words, with atomic masses of its own and plain Math --------------------------------

/** Typed here by hand from a periodic table. */
const MASS: Record<string, number> = { H: 1.01, C: 12.01, N: 14.01, O: 16, Na: 22.99, Cl: 35.45, K: 39.1, Ca: 40.08 }
const plain = (text: string): string => text.replace(/[₀-₉]/g, (d) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(d))).replace(/−/g, '-')
const all = (text: string, unit: RegExp): number[] => [...plain(text).matchAll(new RegExp(`(-?[\\d.]+) (?:${unit.source})`, 'g'))].map((m) => Number(m[1]))
const given = (p: PartsAnswer, name: RegExp): number => {
  const line = p.givens!.map(plain).find((g) => name.test(g))
  if (!line) throw new Error(`no ${name.source} among the givens`)
  return Number(/= ([\d.]+)/.exec(line)![1])
}

solveAgain(HEAT_FLOW, 'th.specific', (p) => {
  const text = p.prompt
  const [from, to] = all(text, /°C/)
  const [m] = all(text, /g of|g\./)
  const [kJ] = all(text, /kJ/)
  const label = p.parts[1]!.label
  if (label === 'Final temperature') {
    const into = /passes [\d.]+ kJ of heat to it|from the lamp into it/.test(text)
    const out = /to the air|from it into the ice/.test(text)
    expect(into).not.toBe(out)
    const step = (kJ! * 1000) / (m! * given(p, /Specific heat/))
    return { a: into ? 'absorbs' : 'releases', b: into ? from! + step : from! - step }
  }
  const a = to! > from! ? 'absorbs' : 'releases'
  if (label === 'Heat q') return { a, b: (m! * given(p, /Specific heat/) * (to! - from!)) / 1000 }
  const perDegree = (kJ! * 1000) / Math.abs(to! - from!)
  return { a, b: label === 'Mass' ? perDegree / given(p, /Specific heat/) : perDegree / m! }
})

solveAgain(HEAT_FLOW, 'th.calorimeter', (p) => {
  const text = plain(p.prompt)
  const temperatures = all(text, /°C/)
  const [water] = all(text, /g of water/)
  if (p.parts[0]!.unit === 'J') {
    const [cold, end, hot] = [...temperatures].sort((x, y) => x - y) as [number, number, number]
    const metal = all(text, /g(?! of water)/)[0]!
    // An energy balance: what each gram and degree of the metal gives makes up for what the water takes.
    const heat = water! * 4.18 * (end - cold)
    // 2740 J for three figures: the check compares to the last digit written.
    return { a: Number(heat.toPrecision(3)), b: hot - end, c: heat / (metal * (hot - end)) }
  }
  const [, solid, formula] = /([\d.]+) g of [a-z ]+, ([A-Za-z0-9]+),/.exec(text)!
  const M = [...formula!.matchAll(/([A-Z][a-z]?)(\d*)/g)].reduce((sum, [, el, n]) => sum + MASS[el!]! * Number(n || 1), 0)
  const [from, to] = temperatures as [number, number]
  const heat = ((water! + Number(solid)) * 4.18 * (to - from)) / 1000
  return { a: heat, b: Number(solid) / M, c: (-heat * M) / Number(solid) }
})

solveAgain(HEAT_FLOW, 'th.phase', (p) => {
  const text = plain(p.prompt)
  const m = all(text, /g of/)[0]!
  const [[, first, from], [, last, to]] = [...text.matchAll(/(ice|water|steam) at (-?[\d.]+) °C/g)] as unknown as [[string, string, string], [string, string, string]]
  // Heat content above ice at 0 °C, piece by piece: the total is a difference of two of them.
  const n = m / 18.02
  const [ice, water, steam] = [2.06, 4.18, 1.87].map((c) => (m * c) / 1000) as [number, number, number]
  const content = (state: string, t: number) => (state === 'ice' ? ice * t : state === 'water' ? n * 6.01 + water * t : n * 6.01 + water * 100 + n * 40.7 + steam * (t - 100))
  // The steps, in the order of the path, as the pieces between the corners that lie on the way.
  const corners = [content('ice', 0), content('water', 0), content('water', 100), content('steam', 100)]
  const [a, b] = [content(first, Number(from)), content(last, Number(to))]
  const between = corners.filter((h) => h > Math.min(a, b) + 1e-9 && h < Math.max(a, b) - 1e-9).sort((x, y) => (a < b ? x - y : y - x))
  const stops = [a, ...between, b]
  const steps = stops.slice(1).map((h, i) => h - stops[i]!)
  expect(steps).toHaveLength(p.parts.length - 1)
  return Object.fromEntries([...steps, b - a].map((q, i) => [String.fromCharCode(97 + i), q]))
})
