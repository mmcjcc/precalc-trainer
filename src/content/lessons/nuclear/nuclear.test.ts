/** Nuclear chemistry: the kit's standard tests, the cases worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { gradePart } from '@/content/parts/grade'
import { problemsOf } from '@/content/parts/check'
import { assemble } from '@/content/parts/define'
import { entriesFor, expectDraft, lessonContract, readPlain, solveAgain, sweep } from '@/content/parts/testing'
import type { PartsAnswer, PartsDraft } from '@/content/parts/types'
import { ERROR_PATTERNS } from '@/engine'
import { ELEMENTS } from '@/engine/chem/elements'
import { NUCLEAR } from '.'
import { ageDraft, SOURCES, unknownDraft, type Shown } from './age'
import { equationTex, isBalanced, missingOf, type Equation, type Gap } from './balance'
import { CARDS } from './cards'
import { decayDraft, decayEquation } from './decay'
import { daughterOf, DECAYS, HEAVY, ISOTOPES, nuclide, PARTICLE, zOfSymbol, type Mode } from './facts'
import { halfLifeDraft, SAMPLES } from './halfLife'
import { startsFor } from './halving'
import { CLUES, radiationDraft, TOPICS, type Ray, type Topic } from './radiation'
import { reactionDraft, splitDraft } from './reaction'
import { BOMBARDMENTS, FUSIONS, gapsOf, splitEquation, SPLITS, type Split } from './reactions'

lessonContract(NUCLEAR, {
  repeats: {
    'nu.halflife/a': { max: 0.35, reason: 'Only two to six half-lives keep three clean figures, so there are five answers.' },
    'nu.halflife/c': { max: 0.35, reason: 'The same five counts give five fractions.' },
    'nu.age/a': { max: 0.4, reason: 'Two to five half-lives: four answers.' },
    'nu.reaction/b': { max: 0.2, reason: 'Three of the light nuclei are hydrogen.' },
    'nu.reaction/c': { max: 0.2, reason: 'A split sets two, three or four neutrons free, and the total for uranium-235 is the same every time.' },
  },
})

const part = (draft: PartsDraft, id: string) => draft.parts.find((p) => p.id === id)!
const slipsOf = (draft: PartsDraft, id: string) => part(draft, id).traps.map((t) => `${t.id} ${t.answer}`)
/** What the kit says to an entry: "correct", "invalid" (a note), "wrong", or the name of the slip. */
const verdict = (draft: PartsDraft, id: string, typed: string) => {
  const grade = gradePart(part(draft, id), { [id]: typed })
  return grade.verdict === 'mistake' ? grade.mistake : grade.verdict
}
const nuc = (text: string) => nuclide(text.split('-')[0]!, Number(text.split('-')[1]))
/** "Th-234" as the two boxes and the symbol. */
const draftName = (eq: Equation, g: Gap) => equationTex(eq, g)
const boxes = (text: string) => `${nuc(text).a}; ${nuc(text).z}`

describe('nu.decay, by hand', () => {
  const daughter = (text: string, mode: Mode) => decayDraft(nuc(text), mode, 'daughter')
  it.each<[string, Mode, string, Record<string, string>]>([
    ['U-238', 'alpha', 'Th-234', { nu_alpha_mass_only: 'U-234', nu_alpha_wrong_way: 'Pu-242' }],
    ['C-14', 'beta', 'N-14', { nu_beta_backwards: 'B-14', nu_element_kept: 'C-14' }],
    ['Po-210', 'alpha', 'Pb-206', { nu_alpha_mass_only: 'Po-206', nu_alpha_wrong_way: 'Rn-214' }],
    ['Na-22', 'positron', 'Ne-22', { nu_beta_backwards: 'Mg-22', nu_element_kept: 'Na-22' }],
    ['K-40', 'capture', 'Ar-40', { nu_beta_backwards: 'Ca-40', nu_element_kept: 'K-40' }],
    ['I-131', 'beta', 'Xe-131', { nu_beta_backwards: 'Te-131', nu_element_kept: 'I-131' }],
  ])('%s, %s', (parent, mode, d, slips) => {
    expectDraft(daughter(parent, mode), { a: boxes(d), b: d.split('-')[0]!, c: mode }, { a: Object.fromEntries(Object.entries(slips).map(([id, text]) => [id, boxes(text)])) })
    expect(verdict(daughter(parent, mode), 'a', '')).toBe('invalid')
  })
  it('numbers in each other’s boxes, and the symbols of the slips', () => {
    expectDraft(daughter('U-238', 'alpha'), {}, { a: { at_swapped_a_z: '90; 234' }, b: { nu_element_kept: 'U', nu_alpha_wrong_way: 'Pu' } })
    // Two off the mass and four off the protons.
    expectDraft(daughter('U-238', 'alpha'), {}, { a: { at_swapped_a_z: '236; 88' } })
    expectDraft(daughter('C-14', 'beta'), {}, { a: { nu_mass_changed: '13; 7' }, b: { nu_beta_backwards: 'B', nu_element_kept: 'C', at_swapped_a_z: 'Si' } })
  })
  it('a missing parent: the same wrong step, run on the daughter', () => {
    // Pu-239 → U-235 + He-4; the box is plutonium, which the element table does not reach.
    expectDraft(decayDraft(nuc('Pu-239'), 'alpha', 'parent'), { a: '239; 94', b: 'Pu', c: 'alpha' }, { a: { nu_alpha_mass_only: '239; 92', nu_alpha_wrong_way: '231; 90' }, b: { nu_element_kept: 'U', nu_alpha_wrong_way: 'Th' } })
    // Cs-137 → Ba-137 + e
    expectDraft(decayDraft(nuc('Cs-137'), 'beta', 'parent'), { a: '137; 55', b: 'Cs' }, { a: { nu_beta_backwards: '137; 57', nu_element_kept: '137; 56' } })
    // Fe-55 + e → Mn-55
    expectDraft(decayDraft(nuc('Fe-55'), 'capture', 'parent'), { a: '55; 26', b: 'Fe' }, { a: { nu_beta_backwards: '55; 24' } })
  })
  it('a missing particle', () => {
    expectDraft(decayDraft(nuc('Ra-226'), 'alpha', 'particle'), { a: '4; 2', b: 'helium', c: 'alpha' }, { a: { at_swapped_a_z: '2; 4', nu_alpha_mass_only: '4; 0', nu_alpha_wrong_way: '-4; -2' }, b: { nu_particle_mixed: 'electron' } })
    expectDraft(decayDraft(nuc('S-35'), 'beta', 'particle'), { a: '0; -1', b: 'electron', c: 'beta' }, { a: { nu_beta_backwards: '0; 1', at_swapped_a_z: '-1; 0' }, c: { nu_particle_mixed: 'capture' } })
    expectDraft(decayDraft(nuc('F-18'), 'positron', 'particle'), { a: '0; 1', b: 'positron', c: 'positron' }, { a: { nu_beta_backwards: '0; -1', nu_mass_changed: '1; 0' } })
    expectDraft(decayDraft(nuc('Be-7'), 'capture', 'particle'), { a: '0; -1', b: 'electron', c: 'capture' }, { a: { nu_beta_backwards: '0; 1' }, c: { nu_particle_mixed: 'beta' } })
  })
})

describe('the symbol she types', () => {
  const thorium = decayDraft(nuc('U-238'), 'alpha', 'daughter')
  it.each([
    ['Th', 'correct'], [' Th ', 'correct'], ['Th-234', 'correct'], ['234Th', 'correct'], ['²³⁴₉₀Th', 'correct'],
    ['th', 'invalid'], ['TH', 'invalid'], ['thorium', 'invalid'], ['Th-230', 'invalid'], ['234', 'invalid'], ['Xx', 'invalid'], ['?', 'invalid'],
    ['uranium', 'nu_element_kept'], ['u', 'nu_element_kept'], ['Ra', 'wrong'],
  ])('thorium-234 typed as “%s”: %s', (typed, want) => expect(verdict(thorium, 'b', typed)).toBe(want))
  const gap = (side: Gap['side'], index: number): Gap => ({ side, index })
  const neutron = reactionDraft('fusion', FUSIONS[0]!, gap('right', 1), 'total')
  it.each([
    ['n', 'correct'], ['neutron', 'correct'], ['¹₀n', 'correct'], ['1n', 'correct'], ['N', 'invalid'], ['H', 'at_swapped_a_z'], ['He', 'nu_element_kept'], ['p', 'at_swapped_a_z'],
  ])('a neutron typed as “%s”: %s', (typed, want) => expect(verdict(neutron, 'b', typed)).toBe(want))
  const proton = reactionDraft('bombardment', BOMBARDMENTS[0]!, gap('right', 1), 'total')
  it.each([['H', 'correct'], ['p', 'correct'], ['proton', 'correct'], ['hydrogen', 'invalid'], ['h', 'invalid'], ['n', 'nu_neutron_no_charge'], ['P', 'wrong']])('a proton typed as “%s”: %s', (typed, want) => expect(verdict(proton, 'b', typed)).toBe(want))
  const deuterium = reactionDraft('fusion', FUSIONS[0]!, gap('left', 0), 'total')
  it.each([['H', 'correct'], ['D', 'correct'], ['p', 'invalid'], ['proton', 'invalid'], ['P', 'wrong']])('hydrogen-2 typed as “%s”: %s', (typed, want) => expect(verdict(deuterium, 'b', typed)).toBe(want))
  it('p for hydrogen-2 is told what p is', () => expect(gradePart(part(deuterium, 'b'), { b: 'p' })).toMatchObject({ message: expect.stringContaining('single proton') }))
  const helium = reactionDraft('fusion', FUSIONS[0]!, gap('right', 0), 'total')
  it.each([['He', 'correct'], ['α', 'correct'], ['alpha', 'correct'], ['HE', 'invalid'], ['Be', 'at_swapped_a_z']])('helium-4 typed as “%s”: %s', (typed, want) => expect(verdict(helium, 'b', typed)).toBe(want))
  it('nitrogen is a capital N', () => {
    const nitrogen = decayDraft(nuc('C-14'), 'beta', 'daughter')
    expect(verdict(nitrogen, 'b', 'N')).toBe('correct')
    expect(verdict(nitrogen, 'b', 'n')).toBe('invalid')
  })
})

describe('nu.halflife, by hand', () => {
  it('80.0 g, half-life 8.0 days, 24 days', () => {
    const draft = halfLifeDraft(ISOTOPES.I131, 3, 80, 'g')
    expect(draft.prompt).toContain('24 days')
    expectDraft(draft, { a: '3', b: '10.0', c: '1/8' }, { a: { exp_halflife_inverted: '1/3', nu_miscounted_halvings: '4', nu_count_upside_down: '192' }, b: { nu_linear_decay: '13.3', exp_halflife_decayed: '70.0', exp_halflife_inverted: '63.5', nu_one_halving: '40.0', nu_miscounted_halvings: '20.0' }, c: { nu_linear_decay: '1/6', exp_halflife_decayed: '7/8' } })
    // 80.0 ÷ 3, and the same 40 g lost each time.
    expectDraft(draft, {}, { b: { nu_linear_decay: '26.7', nu_miscounted_halvings: '5.00' } })
    expect(verdict(draft, 'b', '0')).toBe('nu_linear_decay')
  })
  it('96.0 g, 5.3 years, 21.2 years', () =>
    expectDraft(halfLifeDraft(ISOTOPES.Co60, 4, 96, 'g'), { a: '4', b: '6.00', c: '1/16' }, { b: { nu_linear_decay: '12.0', exp_halflife_decayed: '90.0', exp_halflife_inverted: '80.7', nu_one_halving: '48.0' } }))
  it('120 mg, 6.0 hours, 30 hours', () =>
    expectDraft(halfLifeDraft(ISOTOPES.Tc99m, 5, 120, 'mg'), { a: '5', b: '3.75', c: '1/32' }, { b: { nu_linear_decay: '12.0', exp_halflife_decayed: '116', exp_halflife_inverted: '104', nu_one_halving: '60.0' } }))
  it('64.0 g, 14.3 days, 28.6 days: the linear slip gives the right amount here and has no name', () => {
    const draft = halfLifeDraft(ISOTOPES.P32, 2, 64, 'g')
    expect(draft.prompt).toContain('28.6 days')
    expectDraft(draft, { a: '2', b: '16.0', c: '1/4' }, { b: { exp_halflife_decayed: '48.0', exp_halflife_inverted: '45.3', nu_one_halving: '32.0' } })
    // The start over two is the single halving already.
    expect(slipsOf(draft, 'b').filter((s) => s.startsWith('nu_linear_decay'))).toEqual(['nu_linear_decay 0'])
  })
  it('takes the usual ways to write the answers', () => {
    const draft = halfLifeDraft(ISOTOPES.I131, 3, 80, 'g')
    for (const typed of ['10.0', '10', '10.0 g']) expect(verdict(draft, 'b', typed), typed).toBe('correct')
    for (const typed of ['0.125', '1/8']) expect(verdict(draft, 'c', typed), typed).toBe('correct')
    for (const typed of ['12.5%', '2/16']) expect(verdict(draft, 'c', typed), typed).toBe('invalid')
    for (const typed of ['3', '3.0', '3 half-lives']) expect(verdict(draft, 'a', typed), typed).toBe('correct')
  })
})

describe('nu.halflife, the notes', () => {
  it('four half-lives: a quarter is also what two halvings leave', () => {
    const draft = halfLifeDraft(ISOTOPES.Co60, 4, 124, 'mg')
    for (const [id, typed] of [['b', '31.0'], ['c', '1/4']] as const) expect(gradePart(part(draft, id), { [id]: typed })).toMatchObject({ verdict: 'mistake', mistake: 'nu_linear_decay', witness: expect.stringMatching(/after two half-lives|after two halvings/) })
  })
  it('every isotope with every count can be drawn, and none of them by the gram', () => {
    for (const isotope of SAMPLES) {
      expect(isotope.masses).not.toContain('g')
      for (const n of [2, 3, 4, 5, 6]) {
        // Six half-lives of 6.0 hours: the count would be printed.
        if (n === Number(isotope.half)) continue
        const good = startsFor(n).slice(0, 12).filter((start) => {
          const draft = halfLifeDraft(isotope, n, start, 'mg')
          return problemsOf(assemble(draft, NUCLEAR, 1), NUCLEAR, draft).length === 0
        })
        expect(good.length, `${isotope.nuclide.symbol}, ${n}`).toBeGreaterThan(5)
      }
    }
  })
})

describe('nu.age, by hand', () => {
  const age = (key: string, n: number, how: Shown = { as: 'fraction' }) => ageDraft(SOURCES[key]!, n, how)
  it('carbon-14, 1/8 left', () => {
    expectDraft(age('C14', 3), { a: '3', b: '17190' }, { a: { nu_denominator_as_count: '8', nu_miscounted_halvings: '2' }, b: { nu_denominator_as_count: '45840', nu_miscounted_halvings: '11460', nu_count_upside_down: '1910' } })
    // With a comma, with its unit, and to the three figures of 5730.
    for (const typed of ['17,190', '17190 years', '17200', '17,200']) expect(verdict(age('C14', 3), 'b', typed), typed).toBe('correct')
  })
  it('iodine-131, 1/16 left', () => expectDraft(age('I131', 4), { a: '4', b: '32' }, { a: { nu_denominator_as_count: '16' }, b: { nu_denominator_as_count: '128' } }))
  it('cobalt-60, 1/4 left', () => expectDraft(age('Co60', 2, { as: 'percent' }), { a: '2', b: '10.6' }, { a: { nu_denominator_as_count: '4' }, b: { nu_denominator_as_count: '21.2' } }))
  it('radium-226, 1/32 left', () => expectDraft(age('Ra226', 5, { as: 'mass', start: 160, unit: 'mg' }), { a: '5', b: '8000' }, { a: { nu_denominator_as_count: '32' }, b: { nu_denominator_as_count: '51200' } }))
  it('potassium-40 in billions of years', () => {
    const rock = age('K40', 3)
    expectDraft(rock, { a: '3', b: '3.75' }, { b: { nu_denominator_as_count: '10.00', nu_miscounted_halvings: '2.50' } })
    for (const typed of ['3.75 billion years', '3.75 billion', '3.75']) expect(verdict(rock, 'b', typed), typed).toBe('correct')
    // The same age, or a wrong one, written out in full is no attempt.
    for (const typed of ['3750000000', '3,750,000,000', '3,750,000,000 years', '3.75x10^9', '3.75x10^9 years', '2500000000']) {
      expect(gradePart(part(rock, 'b'), { b: typed }), typed).toMatchObject({ verdict: 'invalid', message: expect.stringContaining('billions') })
    }
  })
  it('two half-lives, the easiest case', () => {
    expectDraft(age('C14', 2), { a: '2', b: '11460' }, { a: { nu_denominator_as_count: '4', nu_miscounted_halvings: '1' }, b: { nu_miscounted_halvings: '5730', nu_denominator_as_count: '22920' } })
    expectDraft(unknownDraft(20, 'days', 2, 96, 'mg'), { a: '2', b: '20' }, { b: { nu_miscounted_halvings: '40', nu_denominator_as_count: '10', nu_count_upside_down: '80' } })
  })
  it('the half-life times the part that is left', () => {
    for (const [draft, typed] of [[age('C14', 3), '716'], [age('C14', 3), '716.25'], [age('Co60', 3), '0.66'], [age('C14', 4, { as: 'percent' }), '358'], [age('I131', 4), '0.5']] as const) {
      expect(gradePart(part(draft, 'b'), { b: typed }), typed).toMatchObject({ verdict: 'mistake', mistake: 'nu_count_upside_down', witness: expect.stringContaining('that part of one half-life') })
    }
  })
  it('a count that is also the printed half-life is told so', () => {
    for (const [draft, typed, id] of [[age('I131', 3), '8', 'nu_denominator_as_count'], [age('I131', 4), '8', 'nu_denominator_as_count'], [age('Tc99m', 5), '6', 'nu_miscounted_halvings']] as const) {
      expect(gradePart(part(draft, 'a'), { a: typed })).toMatchObject({ verdict: 'mistake', mistake: id, witness: expect.stringContaining('the length of one half-life') })
    }
  })
  it('every isotope, every count and every way to tell it can be drawn', () => {
    const passes = (draft: PartsDraft) => problemsOf(assemble(draft, NUCLEAR, 1), NUCLEAR, draft)
    for (const [key, source] of Object.entries(SOURCES)) {
      for (const n of source.counts) {
        for (const how of ['fraction', 'percent'] as const) expect(passes(age(key, n, { as: how })), `${key}, ${n}, ${how}`).toEqual([])
        if (key === 'C14' || key === 'K40') continue
        // An amount may land on another number by accident; most of them do not.
        const starts = startsFor(n).slice(0, 12)
        expect(starts.filter((start) => passes(age(key, n, { as: 'mass', start, unit: 'mg' })).length === 0).length, `${key}, ${n}, mass`).toBeGreaterThan(5)
      }
    }
  })
  it('an unknown half-life: 96.0 mg to 12.0 mg in 60 days', () => {
    const draft = unknownDraft(20, 'days', 3, 96, 'mg')
    expectDraft(draft, { a: '3', b: '20' }, { a: { nu_denominator_as_count: '8', nu_miscounted_halvings: '4' }, b: { nu_denominator_as_count: '7.5', nu_one_halving: '30', nu_miscounted_halvings: '15', nu_count_upside_down: '180' } })
  })
})

describe('nu.reaction, by hand', () => {
  const split = (fuel: string, printed: string, second: string): Split => {
    const [a, b] = [nuc(printed), nuc(second)]
    const target = nuc(fuel)
    return { target, heavy: a, light: b, neutrons: target.a + 1 - a.a - b.a }
  }
  it.each([
    ['U-235', 'Ba-141', 'Kr-92', '3', '2'],
    ['U-235', 'Xe-140', 'Sr-94', '2', '1'],
    ['U-235', 'Sb-133', 'Nb-99', '4', '3'],
    ['Pu-239', 'Ce-144', 'Kr-94', '2', '1'],
  ])('n + %s → %s + %s', (fuel, first, second, neutrons, forgotten) => {
    const s = split(fuel, first, second)
    expect(isBalanced(splitEquation(s))).toBe(true)
    expect(SPLITS).toContainEqual(s)
    expectDraft(splitDraft(s, 'light'), { a: String(nuc(second).z), b: second.split('-')[0]!, c: neutrons, d: 'fission' }, { a: { nu_neutron_no_charge: String(nuc(second).z + 1) }, c: { nu_neutron_in_forgotten: forgotten }, d: { nu_fission_fusion_swapped: 'fusion', nu_reaction_kind: 'decay' } })
    // The same split with the neutrons counted and both numbers of the fragment asked for.
    expectDraft(reactionDraft('fission', splitEquation(s), { side: 'right', index: 1 }, 'neutrons'), { a: boxes(second), b: second.split('-')[0]!, c: String(nuc(second).a - nuc(second).z), d: 'fission' }, { a: { nu_neutron_in_forgotten: `${nuc(second).a - 1}; ${nuc(second).z}`, at_swapped_a_z: `${nuc(second).z}; ${nuc(second).a}` } })
  })
  it('the total of a split: 235 + 1', () => {
    const draft = reactionDraft('fission', splitEquation(split('U-235', 'Ba-141', 'Kr-92')), { side: 'right', index: 0 }, 'total')
    // 95 is what is left when no neutron is counted anywhere; 144 when none that comes out is.
    expectDraft(draft, { a: '141; 56', b: 'Ba', c: '236' }, { a: { nu_particle_left_out: '144; 56', nu_neutron_no_charge: '141; 53' }, c: { nu_neutron_in_forgotten: '235', at_swapped_a_z: '92', nu_particle_left_out: '234' } })
    expectDraft(draft, {}, { a: { nu_particle_left_out: '143; 56' } })
  })
  it.each([
    ['N-14 and an alpha particle', 'bombardment', BOMBARDMENTS[0]!, 1, '1; 1', 'H', '18'],
    ['Al-27 and an alpha particle', 'bombardment', BOMBARDMENTS[1]!, 1, '1; 0', 'n', '31'],
    ['H-2 and H-3', 'fusion', FUSIONS[0]!, 1, '1; 0', 'n', '5'],
    ['Be-9 and an alpha particle', 'bombardment', BOMBARDMENTS[2]!, 0, '12; 6', 'C', '13'],
  ] as const)('%s, %s', (_, kind, eq, index, numbers, symbol, total) =>
    expectDraft(reactionDraft(kind, eq, { side: 'right', index }, 'total'), { a: numbers, b: symbol, c: total, d: kind }, { d: { [kind === 'fusion' ? 'nu_fission_fusion_swapped' : 'nu_reaction_kind']: 'fission' } }))
  it('two helium-3 nuclei: the number in front counts', () =>
    expectDraft(reactionDraft('fusion', FUSIONS[4]!, { side: 'right', index: 0 }, 'total'), { a: '4; 2', b: 'He', c: '6' }, { a: { nu_particle_left_out: '5; 3', at_swapped_a_z: '2; 4' } }))
})

describe('nu.radiation, by hand', () => {
  const clue = (text: string): { topic: Topic; ray: Ray } => {
    for (const topic of TOPICS) for (const ray of ['alpha', 'beta', 'gamma'] as const) if (CLUES[topic][ray].clue.includes(text)) return { topic, ray }
    throw new Error(`no clue says ${text}`)
  }
  it('clues and order', () => {
    const one = radiationDraft(clue('two protons and two neutrons'), clue('toward the positive plate'), 'easiest')
    expectDraft(one, { a: 'alpha', b: 'beta', c: 'alpha-beta-gamma' }, { a: { nu_particle_mixed: 'gamma' }, c: { nu_stop_order: 'gamma-beta-alpha' } })
    const two = radiationDraft(clue('keeps both its mass number'), clue('A sheet of paper'), 'hardest')
    expectDraft(two, { a: 'gamma', b: 'alpha', c: 'gamma-beta-alpha' }, { c: { nu_stop_order: 'alpha-beta-gamma' } })
  })
})

describe('the facts', () => {
  it('the decay pool is balanced and has the daughters of the reference list', () => {
    const want: Record<Mode, string> = {
      alpha: 'Th-234 Th-231 Rn-222 Po-218 Pb-206 Pb-214 Ra-228 Ra-226 Np-237 U-235',
      beta: 'He-3 N-14 Mg-24 S-32 Cl-35 Ca-42 Co-59 Ni-60 Y-90 Xe-131 Ba-137 Hg-198 Bi-214 Po-214 Ac-228 Pa-234',
      positron: 'B-11 C-13 N-15 O-18 Ne-22',
      capture: 'Li-7 Ar-40 V-51 Mn-55',
    }
    for (const mode of Object.keys(DECAYS) as Mode[]) {
      expect(DECAYS[mode].map((p) => daughterOf(p, mode)).map((d) => `${d.symbol}-${d.a}`).join(' ')).toBe(want[mode])
      for (const p of DECAYS[mode]) expect(isBalanced(decayEquation(p, mode))).toBe(true)
    }
    expect(Object.values(DECAYS).flat()).toHaveLength(35)
    expect(Object.keys(PARTICLE)).toHaveLength(4)
  })
  it('goes four elements past the table, and finds the same numbers in it', () => {
    expect(ELEMENTS.at(-1)!.symbol).toBe('U')
    expect(HEAVY.map((e) => zOfSymbol(e.symbol))).toEqual([93, 94, 95, 96])
    for (const e of ELEMENTS) expect(zOfSymbol(e.symbol)).toBe(e.z)
  })
  it('every reaction and every gap in it can be drawn', () => {
    for (const [kind, eqs] of [['fusion', FUSIONS], ['bombardment', BOMBARDMENTS]] as const) {
      for (const eq of eqs) {
        for (const g of gapsOf(eq, kind)) {
          // As in the draw: the neutrons are asked for only when the missing nucleus is larger than helium.
          const good = (missingOf(eq, g).a > 4 ? (['total', 'neutrons'] as const) : (['total'] as const)).filter((count) => {
            const draft = reactionDraft(kind, eq, g, count)
            return problemsOf(assemble(draft, NUCLEAR, 1), NUCLEAR, draft).length === 0
          })
          expect(good, draftName(eq, g)).not.toEqual([])
        }
      }
    }
  })
  it('an artificial transmutation makes one nucleus of another element', () => {
    for (const eq of BOMBARDMENTS) {
      const heavy = (side: Equation['left']) => side.filter((t) => t.species.a > 4)
      expect(heavy(eq.right)).toHaveLength(1)
      expect(heavy(eq.right)[0]!.species.z).not.toBe(heavy(eq.left)[0]!.species.z)
      expect(Math.abs(heavy(eq.right)[0]!.species.a - heavy(eq.left)[0]!.species.a)).toBeLessThan(5)
    }
  })
  it('every reaction balances, and none can lose the thing that names it', () => {
    for (const eq of [...FUSIONS, ...BOMBARDMENTS, ...SPLITS.map(splitEquation)]) expect(isBalanced(eq)).toBe(true)
    for (const eq of BOMBARDMENTS) expect(gapsOf(eq, 'bombardment')).not.toContainEqual({ side: 'left', index: 1 })
    for (const n of [2, 3, 4]) for (const fuel of ['U', 'Pu']) expect(SPLITS.filter((s) => s.neutrons === n && s.target.symbol === fuel).length, `${fuel}, ${n}`).toBeGreaterThan(15)
  })
  it('has enough clean starting amounts for every count', () => {
    for (const n of [2, 3, 4, 5, 6]) expect(startsFor(n).length, String(n)).toBeGreaterThan(20)
  })
})

// --- solved again from the words, with tables and arithmetic of the test's own ---------------------------------

/** The periodic table as a string: the atomic number is the place in it. */
const TABLE = 'n H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm'.split(' ')

interface Printed { count: number; a: number; z: number; symbol: string }
/** The printed equation, read back from its KaTeX. A gap is null; a missing count is 0. */
function readEquation(answer: PartsAnswer): { left: (Printed | null)[]; right: (Printed | null)[]; topOfGap: number | null } {
  const [left, right] = answer.display![0]!.replace(/\$/g, '').split('\\to').map((side) => side.split(' + ').map((t) => t.trim()))
  let topOfGap: number | null = null
  const read = (t: string): Printed | null => {
    if (t === '\\boxed{?}') return null
    const half = /^\{\}\^\{(\d+)\}_\{\\,\?\}\\boxed\{\?\}$/.exec(t)
    if (half) {
      topOfGap = Number(half[1])
      return null
    }
    const m = /^(?:(\d+|\\boxed\{\?\})\\,)?\{\}\^\{(\d+)\}_\{([+-]?\d+)\}\\mathrm\{([A-Za-z]+)\}$/.exec(t)
    if (!m) throw new Error(`cannot read ${t}`)
    const symbol = m[4]!
    const z = Number(m[3])
    if (symbol !== 'e' && TABLE[z] !== symbol) throw new Error(`${symbol} is not element ${z}`)
    return { count: m[1] === undefined ? 1 : m[1].startsWith('\\') ? 0 : Number(m[1]), a: Number(m[2]), z, symbol }
  }
  return { left: left!.map(read), right: right!.map(read), topOfGap }
}
const sum = (side: (Printed | null)[], row: 'a' | 'z') => side.reduce((s, t) => s + (t ? t.count * t[row] : 0), 0)

solveAgain(NUCLEAR, 'nu.decay', (answer) => {
  const { left, right } = readEquation(answer)
  const onLeft = left.includes(null)
  const fill = (row: 'a' | 'z') => (sum(right, row) - sum(left, row)) * (onLeft ? 1 : -1)
  const gap = { count: 1, a: fill('a'), z: fill('z'), symbol: '?' }
  const small = [...left, ...right].map((t) => t ?? gap).find((t) => t.a === 0 || (t.a === 4 && t.z === 2))!
  const before = [...left, ...right].filter((t) => t !== null && t !== small).length
  expect(before).toBe(small === gap ? 2 : 1)
  const inside = left.map((t) => t ?? gap).includes(small)
  const isSmall = gap === small
  return {
    a: [gap.a, gap.z],
    b: isSmall ? (gap.a === 4 ? 'helium' : gap.z < 0 ? 'electron' : 'positron') : TABLE[gap.z],
    c: small.a === 4 ? 'alpha' : small.z > 0 ? 'positron' : inside ? 'capture' : 'beta',
  }
})

/** Facts of the three kinds, written down again: charge, mass in protons, what stops it, what the nucleus loses. */
solveAgain(NUCLEAR, 'nu.radiation', (answer) => {
  const [, one, two] = answer.prompt.split(/\nClue \d: /)
  const kindOf = (clue: string): string => {
    const words: Record<string, RegExp> = {
      alpha: /two protons and two neutrons|2\+|sheet of paper is enough|heaviest|toward the negative/,
      beta: /electron|1−|right through paper|goes up by one|thousand times less|toward the positive/,
      gamma: /burst of energy|no charge|thick lead|keeps both|no mass|straight on/,
    }
    const fits = Object.keys(words).filter((k) => words[k]!.test(clue))
    expect(fits, clue).toHaveLength(1)
    return fits[0]!
  }
  return { a: kindOf(one!), b: kindOf(two!), c: answer.parts[2]!.ask!.includes('easiest') ? 'alpha-beta-gamma' : 'gamma-beta-alpha' }
})

const numeral = (text: string) => Number(text.replace(/,/g, ''))
const TIME = /([\d,.]+) (minutes|hours|days|years|billion years)/g
const MASS = /([\d.]+) (g|mg|µg)(?![A-Za-z])/g

solveAgain(NUCLEAR, 'nu.halflife', (answer) => {
  const times = [...answer.prompt.matchAll(TIME)].map((m) => ({ value: numeral(m[1]!), unit: m[2] }))
  const masses = [...answer.prompt.matchAll(MASS)].map((m) => numeral(m[1]!))
  expect(times).toHaveLength(2)
  expect(masses).toHaveLength(1)
  expect(times[0]!.unit).toBe(times[1]!.unit)
  // Let the clock run, half-life by half-life. The shorter time is the half-life in every story.
  const [half, all] = times.map((t) => t.value).sort((x, y) => x - y)
  let [clock, left, steps] = [0, masses[0]!, 0]
  while (clock + half! <= all! + 1e-6) {
    clock += half!
    left -= left / 2
    steps++
  }
  expect(Math.abs(clock - all!)).toBeLessThan(1e-6)
  return { a: steps, b: left, c: left / masses[0]! }
})

solveAgain(NUCLEAR, 'nu.age', (answer) => {
  const text = readPlain(answer.prompt)
  const masses = [...answer.prompt.matchAll(MASS)].map((m) => numeral(m[1]!))
  const share = masses.length === 2 ? Math.min(...masses) / Math.max(...masses) : /%/.test(text) ? numeral(/([\d.]+)%/.exec(text)![1]!) / 100 : 1 / Number(/1\/(\d+)/.exec(text)![1])
  const count = Math.log(share) / Math.log(0.5)
  expect(Math.abs(count - Math.round(count))).toBeLessThan(1e-9)
  const times = [...answer.prompt.matchAll(TIME)].map((m) => numeral(m[1]!))
  expect(times).toHaveLength(1)
  const n = Math.round(count)
  // The kit's comparison knows no part with a checker of its own, so an age in billions of years is typed in.
  const b = /The half-life of/.test(text) ? n * times[0]! : times[0]! / n
  return { a: n, b: /billion/.test(text) ? String(b) : b }
})

solveAgain(NUCLEAR, 'nu.reaction', (answer) => {
  const { left, right, topOfGap } = readEquation(answer)
  const unknownCount = right.find((t) => t?.count === 0)
  const onLeft = left.includes(null)
  const fill = (row: 'a' | 'z') => (sum(right, row) - sum(left, row)) * (onLeft ? 1 : -1)
  const gap = { count: 1, a: topOfGap ?? fill('a'), z: fill('z'), symbol: '?' }
  const neutrons = unknownCount ? sum(left, 'a') - sum(right, 'a') - gap.a : 0
  const whole = (side: (Printed | null)[]) => side.map((t) => t ?? gap)
  const [ins, outs] = [whole(left), whole(right)]
  expect(ins.reduce((s, t) => s + t.a * t.count, 0)).toBe(outs.reduce((s, t) => s + t.a * t.count, 0) + neutrons)
  const biggest = (side: Printed[]) => Math.max(...side.map((t) => t.a))
  const kind = ins.length === 1 ? 'decay' : biggest(ins) > 200 && biggest(outs) < 0.7 * biggest(ins) ? 'fission' : /degrees|hotter/.test(answer.prompt) ? 'fusion' : 'bombardment'
  const c = answer.parts[2]!
  return {
    a: topOfGap === null ? [gap.a, gap.z] : gap.z,
    b: TABLE[gap.z],
    c: unknownCount ? neutrons : /How many neutrons/.test(c.ask!) ? gap.a - gap.z : ins.reduce((s, t) => s + t.a * t.count, 0),
    d: kind,
  }
})

const kept = new Map<string, ReturnType<typeof sweep>['seen']>()
/** Thirty problems of a template, drawn once for all of the lesson's own checks. */
function problems(id: string) {
  const seen = kept.get(id) ?? sweep(NUCLEAR, NUCLEAR.templates.find((t) => t.id === id)!, 30).seen
  kept.set(id, seen)
  return seen
}

describe('what she can read before she answers', () => {
  /** Everything on the page up to and with part `k`, its hints and notes too, but no choice buttons. */
  const before = (answer: PartsAnswer, k: number): string =>
    [answer.prompt, ...answer.parts.slice(0, k + 1).flatMap((p, i) => [p.label, p.ask ?? '', p.nudge, ...(i < k ? [...p.reveal, p.wrongNote, ...p.traps.flatMap((t) => [t.witness, ERROR_PATTERNS[t.id].title, ERROR_PATTERNS[t.id].lesson])] : [])])].join('\n')
  it('nu.decay never names the kind of change before part c', () => {
    for (const { seed, draft, answer } of problems('nu.decay')) expect(`${draft.title}\n${before(answer, 2)}`, `seed ${seed}`).not.toMatch(/alpha|beta|positron emission|electron capture|decay|emission/i)
  })
  it('nu.reaction never names the kind of reaction before part d', () => {
    for (const { seed, draft, answer } of problems('nu.reaction')) expect(`${draft.title}\n${before(answer, 3)}`, `seed ${seed}`).not.toMatch(/fission|fusion|bombard|transmut|decay|radioactive|splits?\b/i)
  })
  it('nu.radiation never tells what stops the other kinds before part c', () => {
    const cards = new Map(CARDS.map((c) => [c.id, `${c.title} ${c.body} ${c.example}`]))
    for (const { seed, answer } of problems('nu.radiation')) {
      const read = [...answer.parts.slice(0, 2).flatMap((p) => [...p.reveal, p.nudge, p.wrongNote, ...p.traps.map((t) => t.witness)]), ...answer.ruleCards.map((id) => cards.get(id)!)]
      for (const text of read) expect(['paper', 'metal', 'lead'].filter((w) => new RegExp(`\\b${w}\\b`).test(text)).length, `seed ${seed}: ${text}`).toBeLessThan(text.startsWith('Beta is a light electron') ? 3 : 2)
    }
  })
  it('the first clue of nu.radiation does not settle the second', () => {
    const groups: readonly Topic[][] = [['made', 'nucleus', 'mass'], ['charge', 'plates'], ['stop']]
    for (const { seed, draft, answer } of problems('nu.radiation')) {
      const [one, two] = [draft.params!.first, draft.params!.second].map((t) => String(t).split(' ')[0] as Topic)
      expect(groups.find((g) => g.includes(one!)), `seed ${seed}`).not.toContain(two)
      // A line that names one kind only would be the answer to a second clue about the same kind.
      if (one === 'stop') expect(answer.parts[0]!.answer, `seed ${seed}`).not.toBe(answer.parts[1]!.answer)
    }
  })
  it('the lessons of these mistakes hold in both directions', () => {
    // The numbers of the step she took are never the ones shown as right: no line names a direction.
    for (const id of ['nu_beta_backwards', 'nu_alpha_wrong_way', 'nu_mass_changed', 'nu_miscounted_halvings'] as const) {
      expect(`${ERROR_PATTERNS[id].lesson} ${ERROR_PATTERNS[id].example}`, id).not.toMatch(/Z [+−] 1|A [+−] 1|whole − |larger atomic|smaller one|one step fewer/)
    }
    // “The mass number is the bigger one”: never said about a positron.
    for (const p of DECAYS.positron) expect(slipsOf(decayDraft(p, 'positron', 'particle'), 'a').join()).not.toContain('at_swapped_a_z')
    for (const p of DECAYS.capture) for (const story of [0, 1, 2]) expect(decayDraft(p, 'capture', 'daughter', story).prompt).not.toMatch(/each of them/)
  })
  it('the cards name every kind, or none', () => {
    const texts = CARDS.map((c) => `${c.title} ${c.body} ${c.example}`)
    for (const names of [['Alpha decay', 'Beta decay', 'Positron emission', 'Electron capture'], ['Nuclear fission', 'Nuclear fusion', 'Artificial transmutation', 'Radioactive decay'], ['alpha', 'beta', 'gamma']]) {
      for (const text of texts) {
        const said = names.filter((n) => text.toLowerCase().includes(n.toLowerCase())).length
        // The card of the four decays also says alpha and beta, and no gamma: it belongs to equations without one.
        if (!(names.includes('gamma') && text.startsWith('Four ways'))) expect([0, names.length], text.slice(0, 40)).toContain(said)
      }
    }
  })
  it('never prints a number with a bare point behind it, and no example nuclide of the cards', () => {
    for (const t of NUCLEAR.templates) {
      for (const { seed, answer } of problems(t.id)) {
        const text = JSON.stringify([answer.prompt, answer.display, answer.parts.map((p) => [p.answer, p.reveal, p.figureAfter])])
        for (const p of answer.parts) if (typeof p.answer === 'string') expect(p.answer).not.toMatch(/\.$/)
        expect(text, `seed ${seed}`).not.toMatch(/\d\. (?:→|(?:g|mg|µg)\b)|Tl|thallium|bismuth-212/)
      }
    }
  })
})

describe('the slips hold for every seed', () => {
  it('nu.radiation has two clues about the same kind about once in three problems', () => {
    const twice = problems('nu.radiation').filter(({ answer }) => answer.parts[0]!.answer === answer.parts[1]!.answer).length
    expect(twice).toBeGreaterThan(4)
    expect(twice).toBeLessThan(18)
  })
  it('no two choices or notes of a part repeat the right answer, and every wrong button has a reason', () => {
    for (const t of NUCLEAR.templates) {
      for (const { seed, answer } of problems(t.id)) {
        for (const p of answer.parts) {
          if (p.kind === 'choice') expect(p.traps.map((x) => x.answer).sort(), `${t.id}, seed ${seed}, ${p.id}`).toEqual(p.choices.map((c) => c.id).filter((id) => id !== p.answer).sort())
          for (const x of p.traps) if (!x.answer.includes('*')) expect(gradePart(p, entriesFor(p, x.answer)), `${t.id}, seed ${seed}, ${p.id}: ${x.answer}`).toMatchObject({ verdict: 'mistake', mistake: x.id })
        }
      }
    }
  })
  it('the table after nu.halflife ends at the answer, and nothing shows it before', () => {
    for (const { answer } of problems('nu.halflife')) {
      expect(answer.figures).toBeUndefined()
      const table = answer.parts[1]!.figureAfter!
      if (table.kind !== 'table') throw new Error('not a table')
      expect(table.spec.rows).toHaveLength(Number(answer.parts[0]!.answer) + 1)
      expect(Number(table.spec.rows.at(-1)![1]!.split(' ')[0])).toBe(Number(answer.parts[1]!.answer))
    }
  })
  it('no sample is older than the earth, and carbon-14 is used only for what was alive', () => {
    for (const { answer } of problems('nu.age')) {
      if (/billion/.test(answer.prompt)) expect(Number(answer.parts[1]!.answer)).toBeLessThan(4.5)
      if (/carbon-14/.test(answer.prompt)) expect(answer.prompt).toMatch(/living tree|animal was alive/)
      expect(answer.prompt).not.toMatch(/cave bear/)
    }
  })
})
