/** Entropy and free energy: the kit's standard tests, the cases worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import '../equilibrium'
import '../unitConversion'
import { equationText, isBalanced } from '@/content/chemistry/equations'
import { gradePart } from '@/content/parts/grade'
import { VERY_CLOSE_EXACT } from '@/content/parts/number'
import { expectDraft, lessonContract, readNumbers, readPlain, solveAgain } from '@/content/parts/testing'
import type { PartsAnswer, PartsDraft, PartsTemplate } from '@/content/parts/types'
import { makeRng } from '@/content/rng'
import { FREE_ENERGY } from '.'
import { deltaSDraft } from './deltaS'
import { asEquation, asReaction, asSentence, entropyDraft, HAPPENING, PHYSICAL, TOLD, wayOf } from './entropy'
import { equilibriumDraft } from './equilibrium'
import { gibbsDraft } from './gibbs'
import { change, ENTROPY, ROWS, rowOf } from './table'
import { CROSSING, temperatureDraft } from './temperature'

lessonContract(FREE_ENERGY, {
  repeats: { 'gb.gibbs/a': { max: 0.25, reason: 'the temperature comes from sixteen, and only a few of them suit a reaction with liquid water' } },
  cardNumbers: { numbers: [273, 1000], reason: 'K = °C + 273 and 1000 J in a kilojoule are the rules themselves' },
})

const LONG = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.SWEEP === '1'
/** Seeds for the sweeps of this file: a few dozen, and ten times as many in the long run. */
const some = (seeds: number) => (LONG ? 10 * seeds : seeds)

const part = (draft: PartsDraft, id: string) => draft.parts.find((p) => p.id === id)!
const slipsOf = (draft: PartsDraft, id: string) => part(draft, id).traps.map((t) => t.id)
/** What the kit says to an entry: "correct", "invalid" (a note), "wrong", or the name of the slip. */
const verdict = (draft: PartsDraft, id: string, typed: string) => {
  const grade = gradePart(part(draft, id), { [id]: typed })
  return grade.verdict === 'mistake' ? grade.mistake : grade.verdict
}

/** What she reads after an entry. */
const reply = (draft: PartsDraft, id: string, typed: string) => {
  const grade = gradePart(part(draft, id), { [id]: typed })
  return grade.verdict === 'mistake' ? grade.witness : grade.verdict === 'correct' ? (grade.note ?? '') : grade.message
}

/** Raw draws without the kit's gate: cheap, and every problem she can meet is one of them. */
function draws(templateId: string, seeds = some(40)): { seed: number; draft: PartsDraft }[] {
  const template: PartsTemplate = FREE_ENERGY.templates.find((t) => t.id === templateId)!
  return Array.from({ length: seeds }, (_, i) => i + 1).flatMap((seed) => {
    const draft = template.draw(makeRng(seed), seed)
    return draft ? [{ seed, draft }] : []
  })
}
const share = <T>(list: readonly T[], yes: (x: T) => boolean) => list.filter(yes).length / list.length

// --- worked by hand -----------------------------------------------------------------------------------------------------

it('the reactions balance, both ways round', () => {
  expect(ROWS.flatMap((r) => [r.forward, r.back]).filter((r) => !isBalanced(r))).toEqual([])
  expect(ROWS.map((r) => equationText(r.forward))).toEqual([
    'N₂(g) + 3H₂(g) → 2NH₃(g)',
    '2H₂(g) + O₂(g) → 2H₂O(l)',
    '2H₂(g) + O₂(g) → 2H₂O(g)',
    '2CO(g) + O₂(g) → 2CO₂(g)',
    '2C(s) + O₂(g) → 2CO(g)',
    'CH₄(g) + 2O₂(g) → CO₂(g) + 2H₂O(l)',
    'C₂H₄(g) + 3O₂(g) → 2CO₂(g) + 2H₂O(l)',
    '2C₂H₆(g) + 7O₂(g) → 4CO₂(g) + 6H₂O(l)',
    'C₃H₈(g) + 5O₂(g) → 3CO₂(g) + 4H₂O(l)',
    'CaCO₃(s) → CaO(s) + CO₂(g)',
    '2NO₂(g) → N₂O₄(g)',
    '2SO₂(g) + O₂(g) → 2SO₃(g)',
    'S(s) + O₂(g) → SO₂(g)',
    '2Mg(s) + O₂(g) → 2MgO(s)',
    '2Mg(s) + CO₂(g) → 2MgO(s) + C(s)',
    '4Fe(s) + 3O₂(g) → 2Fe₂O₃(s)',
    'C₂H₄(g) + H₂(g) → C₂H₆(g)',
    'H₂(g) + Cl₂(g) → 2HCl(g)',
    'N₂(g) + O₂(g) → 2NO(g)',
    '2NO(g) + O₂(g) → 2NO₂(g)',
    'C(s) + H₂O(g) → CO(g) + H₂(g)',
    'CO(g) + H₂O(g) → CO₂(g) + H₂(g)',
    'C(s) + CO₂(g) → 2CO(g)',
    '4NH₃(g) + 5O₂(g) → 4NO(g) + 6H₂O(g)',
    'CH₄(g) + H₂O(g) → CO(g) + 3H₂(g)',
    '2NO(g) + 2CO(g) → N₂(g) + 2CO₂(g)',
    'Fe₂O₃(s) + 3CO(g) → 2Fe(s) + 3CO₂(g)',
    'Fe₂O₃(s) + 3H₂(g) → 2Fe(s) + 3H₂O(g)',
  ])
})

describe('gb.entropy, by hand', () => {
  const told = (words: string) => PHYSICAL.find((p) => p.told.includes(words))!
  const [ice, steam] = [told('Ice cubes'), told('Steam')]
  const [ammonia, lime] = [rowOf('nh3').forward, rowOf('lime').forward]
  it('ice melts; ammonia forms, four gas particles to two', () =>
    expectDraft(entropyDraft(asSentence(ice), asReaction(ammonia)), { a: 'up', b: 'reaction', c: 'down' }, { a: { gb_entropy_backwards: 'down' }, b: { gb_new_substance: 'state' }, c: { gb_entropy_backwards: 'up' } }))
  it('limestone gives a gas; steam condenses', () =>
    expectDraft(entropyDraft(asReaction(lime), asSentence(steam)), { a: 'up', b: 'state', c: 'down' }, { a: { gb_entropy_backwards: 'down' }, b: { gb_new_substance: 'reaction', gb_melt_or_dissolve: 'solution' }, c: { gb_entropy_backwards: 'up' } }))
  it('the same changes printed the other way round: melting as an equation, limestone in words', () => {
    const salt = told('table salt dissolves')
    const inWords = TOLD.find((x) => x.r === lime)!
    expectDraft(entropyDraft(asReaction(lime, inWords.told), asEquation(ice)), { a: 'up', b: 'state', c: 'up' }, { b: { gb_new_substance: 'reaction', gb_melt_or_dissolve: 'solution' }, c: { gb_entropy_backwards: 'down' } })
    expectDraft(entropyDraft(asEquation(ice), asReaction(lime, inWords.told)), { a: 'up', b: 'reaction', c: 'up' }, { b: { gb_new_substance: 'state' } })
    expectDraft(entropyDraft(asReaction(ammonia), asEquation(salt)), { a: 'down', b: 'solution', c: 'up' }, { b: { gb_new_substance: 'reaction', gb_melt_or_dissolve: 'state' } })
  })
  it('the everyday changes, two and more of every clue in each direction', () => {
    const ways = (clue: string) => PHYSICAL.filter((p) => p.clue === clue).map((p) => p.way).sort().join(' ')
    expect(ways('state')).toBe('down down down down up up up up')
    for (const clue of ['solution', 'warmth', 'room']) expect(ways(clue), clue).toBe('down down up up')
  })
  it('the gas count and the entropies of the table agree', () => {
    for (const r of HAPPENING) expect(change(r, ENTROPY) > 0 ? 'up' : 'down', equationText(r)).toBe(wayOf(r))
    expect(HAPPENING.filter((r) => wayOf(r) === 'up').length).toBeGreaterThanOrEqual(6)
    expect(HAPPENING.filter((r) => wayOf(r) === 'down').length).toBeGreaterThanOrEqual(6)
  })
})

describe('gb.deltaS, by hand', () => {
  const make = (id: string, spare?: string) => deltaSDraft(rowOf(id).forward, spare)
  it('N₂ + 3H₂ → 2NH₃', () =>
    // 385.6 − 583.7; without the parentheses 385.6 − 191.6 + 392.1.
    expectDraft(make('nh3'), { a: '-198.1', b: 'less' }, { a: { gb_start_minus_end: '198.1', gb_coefficients_ignored: '-129.5', gb_element_zero: '385.6', gb_minus_first_only: '586.1' }, b: { gb_sign_backwards: 'more' } }))
  it('CaCO₃ → CaO + CO₂', () => {
    expectDraft(make('lime'), { a: '160.1', b: 'more' }, { a: { gb_start_minus_end: '-160.1' }, b: { gb_sign_backwards: 'less' } })
    expect(slipsOf(make('lime'), 'a')).toEqual(['gb_start_minus_end'])
  })
  it('2H₂ + O₂ → 2H₂O(l), with the row of water vapor beside it', () =>
    // With 188.8 for water: 377.6 − 466.6.
    expectDraft(make('water', 'H2O(g)'), { a: '-326.8' }, { a: { gb_start_minus_end: '326.8', gb_coefficients_ignored: '-266.0', gb_element_zero: '139.8', gb_wrong_state: '-89.0' } }))
  it('2NO₂ → N₂O₄', () => expectDraft(make('no2'), { a: '-175.8' }, { a: { gb_start_minus_end: '175.8', gb_coefficients_ignored: '64.3' } }))
  it('H₂ + Cl₂ → 2HCl', () => expectDraft(make('hcl'), { a: '20.0' }, { a: { gb_start_minus_end: '-20.0', gb_coefficients_ignored: '-166.9', gb_element_zero: '373.8' } }))
  it('takes a true minus sign, a plus sign and the unit', () => {
    for (const typed of ['−198.1', '- 198.1', '-198.1 J/K', '-198.10']) expect(verdict(make('nh3'), 'a', typed), typed).toBe('correct')
    for (const typed of ['+160.1', '160.1 J/K']) expect(verdict(make('lime'), 'a', typed), typed).toBe('correct')
  })
})

describe('gb.gibbs, by hand', () => {
  it('ΔH −91.8, ΔS −198.1, 25 °C', () => {
    const draft = gibbsDraft({ h: -91.8, s: -198.1 }, 25)
    expectDraft(draft, { a: '298', b: '-32.8', c: 'yes' }, { a: { gb_celsius: '25', ms_kelvin_backwards: '-248' }, b: { gb_no_kj: '58942.0', gb_celsius: '-86.8', gb_plus: '-150.8' }, c: { gb_sign_verdict: 'no' } })
    // −32.7662 kJ in joules.
    expectDraft(draft, {}, { b: { gb_no_kj: '-32766' } })
    expect(verdict(draft, 'a', '298.15')).toBe('correct')
    expect(verdict(draft, 'b', '-32.77')).toBe('correct')
    // With 298.15 for T it is −32.736.
    expect(verdict(draft, 'b', '-32.7')).toBe('correct')
  })
  it('ΔH 179.2, ΔS 160.1, 1100 °C', () =>
    expectDraft(gibbsDraft({ h: 179.2, s: 160.1 }, 1100), { a: '1373', b: '-40.6', c: 'yes' }, { b: { gb_no_kj: '-219638.1', gb_celsius: '3.1', gb_plus: '399.0' } }))
  it('ΔH −55.3, ΔS −175.8, 75 °C', () =>
    expectDraft(gibbsDraft({ h: -55.3, s: -175.8 }, 75), { a: '348', b: '5.9', c: 'no' }, { b: { gb_no_kj: '61123.1', gb_celsius: '-42.1', gb_plus: '-116.5' }, c: { gb_sign_verdict: 'yes' } }))
  it('ΔH 125.0, ΔS 90.0, 25 °C', () =>
    expectDraft(gibbsDraft({ h: 125, s: 90 }, 25), { a: '298', b: '98.2', c: 'no' }, { b: { gb_no_kj: '-26695.0', gb_celsius: '122.8', gb_plus: '151.8' } }))
})

describe('gb.temperature, by hand', () => {
  it('ΔH 179.2, ΔS 160.1; reaction 1 gives off heat and spreads out', () => {
    const draft = temperatureDraft('-+', { h: 179.2, s: 160.1 })
    expectDraft(draft, { a: 'every', b: '1119', c: 'no' }, { a: { gb_sign_verdict: 'never', gb_pull_together: 'low' }, b: { gb_no_kj: '1.12', gb_cross_inverted: '0.893', gb_gave_celsius: '846' }, c: { gb_high_low_swapped: 'yes' } })
    expectDraft(draft, {}, { a: { gb_pull_together: 'high' }, b: { gb_gave_celsius: '1392' } })
  })
  it('ΔH −55.3, ΔS −175.8; reaction 1 the other way in both', () =>
    expectDraft(temperatureDraft('+-', { h: -55.3, s: -175.8 }), { a: 'never', b: '315', c: 'yes' }, { a: { gb_sign_verdict: 'every' }, b: { gb_no_kj: '0.315', gb_cross_inverted: '3.18', gb_gave_celsius: '42' }, c: { gb_high_low_swapped: 'no' } }))
  it('ΔH 40.7, ΔS 109.1; reaction 1 with two minus signs', () =>
    expectDraft(temperatureDraft('--', { h: 40.7, s: 109.1 }), { a: 'low', b: '373', c: 'no' }, { a: { gb_high_low_swapped: 'high', gb_enthalpy_only: 'every', gb_entropy_only: 'never' }, b: { gb_no_kj: '0.373', gb_cross_inverted: '2.68', gb_gave_celsius: '100' } }))
  it('ΔH −91.8, ΔS −198.1; reaction 1 with two plus signs', () =>
    expectDraft(temperatureDraft('++', { h: -91.8, s: -198.1 }), { a: 'high', b: '463', c: 'yes' }, { a: { gb_high_low_swapped: 'low', gb_enthalpy_only: 'never', gb_entropy_only: 'every' }, b: { gb_no_kj: '0.463', gb_cross_inverted: '2.16', gb_gave_celsius: '190' } }))
})

describe('gb.equilibrium, by hand', () => {
  it('K = 1.8 × 10⁻⁵', () =>
    // With 25 for T: 8.314 × 25 × 10.9251 = 2270.8 J.
    expectDraft(equilibriumDraft({ k: '1.8 x 10^-5' }), { a: '27.1', b: 'reactants' }, { a: { gb_sign_dropped: '-27.1', gb_log_for_ln: '11.8', gb_no_kj: '27067.8', gb_celsius: '2.3' }, b: { eq_size_backwards: 'products' } }))
  it('K = 40.0', () => expectDraft(equilibriumDraft({ k: '40.0' }), { a: '-9.1', b: 'products' }, { a: { gb_sign_dropped: '9.1', gb_log_for_ln: '-4.0' }, b: { eq_size_backwards: 'reactants' } }))
  it('ΔG° = −20.0 kJ', () => {
    const draft = equilibriumDraft({ g: -20 })
    expectDraft(draft, { a: '3.2 x 10^3', b: 'products' }, { a: { gb_sign_dropped: '3.1 x 10^-4', gb_log_for_ln: '1.2 x 10^8', gb_no_kj: '1.0' } })
    for (const typed of ['3200', '3205', '3.2e3', '3,200', '3.2 × 10³']) expect(verdict(draft, 'a', typed), typed).toBe('correct')
  })
  it('ΔG° = +16.0 kJ', () => expectDraft(equilibriumDraft({ g: 16 }), { a: '1.6 x 10^-3', b: 'reactants' }, { a: { gb_sign_dropped: '6.4 x 10^2', gb_log_for_ln: '3.5 x 10^-7' } }))
})

// --- solved again from the words, with none of the lesson's code --------------------------------------------------------

/** Copied from a printed table, not from table.ts: S° in J/(mol·K), and ΔHf° in kJ/mol. */
const DATA: Record<string, [number, number]> = {
  'H2(g)': [130.7, 0], 'O2(g)': [205.2, 0], 'N2(g)': [191.6, 0], 'Cl2(g)': [223.1, 0], 'C(s)': [5.7, 0], 'Fe(s)': [27.3, 0], 'Mg(s)': [32.7, 0], 'Al(s)': [28.3, 0], 'S(s)': [32.1, 0],
  'H2O(l)': [69.9, -285.8], 'H2O(g)': [188.8, -241.8], 'CO2(g)': [213.7, -393.5], 'CO(g)': [197.7, -110.5], 'NH3(g)': [192.8, -45.9], 'NO(g)': [210.8, 90.3], 'NO2(g)': [240.1, 33.2], 'N2O4(g)': [304.4, 11.1],
  'HCl(g)': [186.9, -92.3], 'CH4(g)': [186.3, -74.8], 'C2H4(g)': [219.3, 52.4], 'C2H6(g)': [229.2, -84], 'C3H8(g)': [270.3, -103.8], 'SO2(g)': [248.2, -296.8], 'SO3(g)': [256.8, -395.7],
  'CaCO3(s)': [91.7, -1207.6], 'CaO(s)': [38.1, -634.9], 'MgO(s)': [27, -601.6], 'Fe2O3(s)': [87.4, -824.2],
}

/** "N2(g) + 3H2(g) → 2NH3(g)" as signed amounts: products count up, reactants down. */
function amounts(line: string): [string, number][] {
  const sides = readPlain(line).replace(/^(?:Change|Reaction) \d: /, '').split('→')
  if (sides.length !== 2) throw new Error(`“${line}” is not an equation`)
  return sides.flatMap((side, i) =>
    side.split(' + ').map((piece): [string, number] => {
      const m = /^(\d*)([A-Z][A-Za-z0-9]*\([gls]\))$/.exec(piece.trim())
      if (!m) throw new Error(`cannot read “${piece}”`)
      return [m[2]!, (i === 0 ? -1 : 1) * Number(m[1] || 1)]
    }),
  )
}
/** Tenths added as whole numbers. */
const dot = (terms: [string, number][], of: (key: string) => number) => terms.reduce((sum, [key, n]) => sum + n * Math.round(10 * of(key)), 0) / 10
const isEquation = (line: string) => line.includes('→')

/** Each reaction told in words, by a word only it has: gas particles before and after, counted by hand from the sentence. */
const IN_WORDS: readonly [RegExp, number, number][] = [
  [/spark/, 3, 0], [/electric current/, 0, 3], [/kiln/, 0, 1], [/lime takes up/, 1, 0], [/magnesium burns/, 1, 0], [/Iron powder/, 3, 0], [/ammonia/, 4, 2], [/Steam is blown/, 1, 2], [/glowing charcoal/, 1, 2],
]

solveAgain(FREE_ENERGY, 'gb.entropy', (p) => {
  const lines = p.display!.map((l) => l.replace(/^Change \d: /, ''))
  /** The two sides of a printed equation: the formulas without their states, and the states. */
  const sides = (line: string) => line.split(' → ').map((side) => side.split(' + ').map((x) => /^(.*)\((s|l|g|aq)\)$/.exec(x)!.slice(1) as [string, string]))
  const clue = (line: string) => {
    if (isEquation(line)) {
      const [left, right] = sides(line) as [[string, string][], [string, string][]]
      if ([...left, ...right].some(([, state]) => state === 'aq')) return 'solution'
      return left.map(([x]) => x).join() === right.map(([x]) => x).join() ? 'state' : 'reaction'
    }
    const found = Object.entries({ reaction: IN_WORDS.map(([w]) => w.source).join('|'), state: 'melt|boils|purple vapor|dry ice|condenses|freezes|Frost|Melted', solution: 'dissolves|syrup|brine', warmth: 'heats up|cools', room: 'valve|piston|pumped' }).filter(([, words]) => new RegExp(words).test(line))
    if (found.length !== 1) throw new Error(`${found.length} clues in “${line}”`)
    return found[0]![0]
  }
  const up = (line: string) => {
    const kind = clue(line)
    if (isEquation(line)) {
      if (kind === 'reaction') return dot(amounts(line), (k) => DATA[k]![0]) > 0
      const order = ['s', 'l', 'aq', 'g']
      const [left, right] = sides(line).map((side) => order.indexOf(side[0]![1])) as [number, number]
      return right > left
    }
    if (kind === 'reaction') {
      const [, before, after] = IN_WORDS.find(([w]) => w.test(line))!
      return after > before
    }
    const rises = /melt in|boils away|into a purple vapor|dry ice|dissolves|heats up|second flask as well|pulled out/.test(line)
    const falls = /condenses|freezes|Frost|hardens|Rock candy|settle out|cools|pushed in|pumped/.test(line)
    if (rises === falls) throw new Error(`cannot judge “${line}”`)
    return rises
  }
  const say = (line: string) => (up(line) ? 'up' : 'down')
  return { a: say(lines[0]!), b: clue(lines[1]!), c: say(lines[1]!) }
})

solveAgain(FREE_ENERGY, 'gb.deltaS', (p) => {
  const figure = p.figures![0]!
  if (figure.kind !== 'table') throw new Error('no table')
  const printed = new Map(figure.spec.rows.map(([name, s]) => [readPlain(name!).replace(', graphite', ''), Number(s)]))
  const terms = amounts(p.display![0]!)
  expect(printed.size).toBe(terms.length + 1)
  for (const [key, s] of printed) expect(s, key).toBe(DATA[key]![0])
  const ds = dot(terms, (key) => printed.get(key)!)
  return { a: ds, b: ds > 0 ? 'more' : 'less' }
})

/** ΔH in kJ and ΔS in J/K as they are printed; the equation, if there is one, has to give the same values. */
function valuesIn(p: PartsAnswer): { h: number; s: number } {
  const all = p.display!.map(readPlain)
  const line = all.join(' ')
  const h = Number(/ΔH = ([+-][\d.]+) kJ(?!\/)/.exec(line)![1])
  const s = Number(/ΔS = ([+-][\d.]+) J\/K/.exec(line)![1])
  const equation = p.display!.find(isEquation)
  if (equation) expect([dot(amounts(equation), (k) => DATA[k]![1]), dot(amounts(equation), (k) => DATA[k]![0])], equation).toEqual([h, s])
  return { h, s }
}
const tidy = (x: number) => Number(x.toPrecision(11))

solveAgain(FREE_ENERGY, 'gb.gibbs', (p) => {
  const { h, s } = valuesIn(p)
  const celsius = Number(/(\d+) °C/.exec(readPlain(p.prompt))![1])
  const kelvins = celsius + 273
  // In joules all the way, and into kilojoules at the end.
  const joules = 1000 * h - kelvins * s
  return { a: kelvins, b: tidy(joules / 1000), c: joules < 0 ? 'yes' : 'no' }
})

solveAgain(FREE_ENERGY, 'gb.temperature', (p) => {
  const [, dh, ds] = /ΔH (\w+), ΔS (\w+)/.exec(p.display![0]!)!
  const sign = (w: string | undefined) => (w === 'positive' ? 1 : -1)
  const free = (t: number) => sign(dh) - t * sign(ds) < 0
  const a = free(0.01) ? (free(100) ? 'every' : 'low') : free(100) ? 'high' : 'never'
  const { h, s } = valuesIn(p)
  const g = (t: number) => h - (t * s) / 1000
  // By halving: the temperature where g changes its sign.
  let [lo, hi] = [1, 5000]
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2
    if (g(mid) < 0 === g(1) < 0) lo = mid
    else hi = mid
  }
  return { a, b: tidy(lo), c: g(0.9 * lo) < 0 ? 'yes' : 'no' }
})

solveAgain(FREE_ENERGY, 'gb.equilibrium', (p) => {
  const words = readPlain(p.prompt)
  expect(p.givens!.map(readPlain).join(' ')).toContain('R = 8.314 J/(mol·K)')
  expect(readNumbers(p.prompt)).toContain(25)
  const k = /K = (\d+(?:\.\d+)?)(?: ?× ?10\^\(?(-?\d+)\)?)?/.exec(words)
  if (k) {
    // log K from its two pieces, and ln K from that.
    const ln = (Math.log10(Number(k[1])) + Number(k[2] ?? 0)) * Math.LN10
    return { a: tidy(-0.008314 * 298 * ln), b: ln > 0 ? 'products' : 'reactants' }
  }
  const g = Number(/([+-][\d.]+) kJ/.exec(words)![1])
  return { a: 10 ** (-g / (0.008314 * 298) / Math.LN10), b: g < 0 ? 'products' : 'reactants' }
})

// --- what the kit does not look at --------------------------------------------------------------------------------------

it('every wrong button of a choice has a name, except where the clue is simply another one', () => {
  for (const { seed, draft } of draws('gb.temperature')) expect([slipsOf(draft, 'a').length, slipsOf(draft, 'c').length], `seed ${seed}`).toEqual([3, 1])
  for (const { seed, draft } of draws('gb.entropy')) expect(slipsOf(draft, 'b').length, `seed ${seed}`).toBeGreaterThanOrEqual(1)
})

it('no single thing she can see settles a choice', () => {
  const gibbs = draws('gb.gibbs', some(80)).map(({ draft }) => ({ ...(draft.params as { h: number; s: number }), free: part(draft, 'c').answer === 'yes' }))
  // Neither the sign of ΔH nor the sign of ΔS says how it ends.
  for (const guess of [(x: { h: number }) => x.h < 0, (x: { s: number }) => x.s > 0]) {
    const right = share(gibbs, (x) => guess(x) === x.free)
    expect(right).toBeGreaterThan(0.35)
    expect(right).toBeLessThan(0.75)
  }
  const flips = draws('gb.temperature', some(60)).map(({ draft }) => ({ a: part(draft, 'a').answer as string, c: part(draft, 'c').answer as string }))
  for (const these of [flips, flips.filter((x) => x.a === 'every' || x.a === 'never')]) {
    expect(share(these, (x) => x.c === 'yes')).toBeGreaterThan(0.3)
    expect(share(these, (x) => x.c === 'yes')).toBeLessThan(0.7)
  }
})

it('the reactions keep the states of their equations at the temperature they are asked at', () => {
  for (const { seed, draft } of draws('gb.gibbs', some(80))) {
    const { reaction, celsius } = draft.params as { reaction: string; celsius: number }
    if (!reaction) continue
    const equation = draft.display![0]!
    if (/H₂O\(l\)/.test(equation)) expect(celsius, `seed ${seed}`).toBeLessThan(100)
    // Below these a gas of the equation would be a liquid at 1 atm: N₂O₄ boils at 21 °C, SO₃ at 45 °C, water at 100 °C.
    if (/N₂O₄/.test(equation)) expect(celsius, `seed ${seed}`).toBeGreaterThanOrEqual(25)
    if (/SO₃/.test(equation)) expect(celsius, `seed ${seed}`).toBeGreaterThanOrEqual(50)
    if (/H₂O\(g\)/.test(equation)) expect(celsius, `seed ${seed}`).toBeGreaterThanOrEqual(100)
  }
  for (const { h, s, r } of CROSSING) if (/H₂O\(l\)/.test(equationText(r!))) expect((1000 * h) / s, equationText(r!)).toBeLessThan(373)
  expect(CROSSING.filter((v) => v.h < 0).length).toBeGreaterThanOrEqual(5)
  expect(CROSSING.filter((v) => v.h > 0).length).toBeGreaterThanOrEqual(5)
})

it('at least four of five reactions in gb.deltaS have a coefficient above one', () => {
  expect(share(draws('gb.deltaS', some(80)), ({ draft }) => draft.params!.variant === 'with coefficients')).toBeGreaterThanOrEqual(0.8)
})

// --- what the checker found ---------------------------------------------------------------------------------------------

const BOTH_WAYS_ROUND = /units/
it('gb.temperature b: a number about a thousand times too small is never blamed on a thought she may not have had', () => {
  // ΔH/ΔS = 0.979 is 1 as a whole number, and ΔS/ΔH = 1.022 is as well.
  const shift = temperatureDraft('-+', { h: 41.2, s: 42.1 })
  for (const typed of ['1', '1.0', '0.979', '0.98', '1.02', '1.022']) expect([verdict(shift, 'b', typed), reply(shift, 'b', typed)], typed).toEqual(['gb_no_kj', expect.stringMatching(BOTH_WAYS_ROUND)])
  const near = temperatureDraft('-+', { h: -136.8, s: -137.1 })
  for (const typed of ['1', '1.002', '0.998']) expect([verdict(near, 'b', typed), reply(near, 'b', typed)], typed).toEqual(['gb_no_kj', expect.stringMatching(BOTH_WAYS_ROUND)])
  for (const { seed, draft } of draws('gb.temperature')) {
    const { h, s } = draft.params as { h: number; s: number }
    const [plain, inverted] = [Math.round(h / s), Math.round(s / h)]
    if (plain > 0) expect(verdict(draft, 'b', `${plain}`), `seed ${seed}`).toBe('gb_no_kj')
    if (inverted > 0 && inverted !== plain) expect(verdict(draft, 'b', `${inverted}`), `seed ${seed}`).toBe('gb_cross_inverted')
    if (inverted === plain) expect(reply(draft, 'b', `${plain}`), `seed ${seed}`).toMatch(BOTH_WAYS_ROUND)
  }
})

it('gb.temperature b: 273.15 taken off or added at the end is the same slip as 273', () => {
  for (const { seed, draft } of draws('gb.temperature')) {
    const { h, s } = draft.params as { h: number; s: number }
    const t = (1000 * h) / s
    for (const v of [t - 273.15, t + 273.15]) if (Math.abs(v) >= 10) expect(verdict(draft, 'b', v.toFixed(0)), `seed ${seed}`).toBe('gb_gave_celsius')
  }
})

it('gb.temperature: part a never says in so many words what part c asks', () => {
  for (const { seed, draft } of draws('gb.temperature')) {
    const { signs, h } = draft.params as { signs: string; h: number }
    if (signs === '--') expect(h, `seed ${seed}`).toBeGreaterThan(0)
    if (signs === '++') expect(h, `seed ${seed}`).toBeLessThan(0)
  }
})

it('a miss in plain adding is counted, and is not called rounding', () => {
  for (const { seed, draft } of draws('gb.gibbs')) {
    const kelvins = Number(part(draft, 'a').answer)
    // 300 for 298 may well be rounded, and is told so.
    for (const off of [-2, -1, 1, 2].filter((x) => (kelvins + x) % 10 !== 0)) expect([verdict(draft, 'a', `${kelvins + off}`), reply(draft, 'a', `${kelvins + off}`)], `seed ${seed}`).toEqual(['wrong', VERY_CLOSE_EXACT])
    expect(verdict(draft, 'a', `${kelvins}.15`), `seed ${seed}`).toBe('correct')
  }
  for (const { seed, draft } of draws('gb.deltaS')) {
    const ds = Number(part(draft, 'a').answer)
    for (const off of [-0.2, -0.1, 0.1, 0.2]) expect([verdict(draft, 'a', (ds + off).toFixed(1)), reply(draft, 'a', (ds + off).toFixed(1))], `seed ${seed}`).toEqual(['wrong', VERY_CLOSE_EXACT])
  }
})

it('a note about a lost sign speaks only of signs that are there', () => {
  const either = /, or /
  for (const { seed, draft } of draws('gb.gibbs')) {
    const plus = part(draft, 'b').traps.find((t) => t.id === 'gb_plus')
    if (plus) expect(either.test(plus.witness), `seed ${seed}`).toBe((draft.params as { s: number }).s < 0)
  }
  for (const { seed, draft } of draws('gb.equilibrium')) {
    const { k, variant } = draft.params as { k: number; variant: string }
    const lost = part(draft, 'a').traps.find((t) => t.id === 'gb_sign_dropped')!
    // ln K is negative with K below one; ΔG° is negative with K above one.
    expect(either.test(lost.witness), `seed ${seed}`).toBe(variant === 'ΔG° from K' ? k < 1 : k > 1)
  }
})

it('gb.equilibrium a: joules, 25 for T and ln K have their names as she would round them', () => {
  for (const { seed, draft } of draws('gb.equilibrium', some(60))) {
    const { k, variant, given } = draft.params as { k: number; variant: string; given: number }
    const ln = Math.log(k)
    if (variant === 'ΔG° from K') {
      for (const places of [1, 2, 3, 4]) expect(verdict(draft, 'a', (-8.314 * 298 * Number(ln.toFixed(places))).toFixed(0)), `seed ${seed}, ln K to ${places} places`).toBe('gb_no_kj')
      expect(verdict(draft, 'a', `${Number((-8.314 * 298 * ln).toPrecision(3))}`), `seed ${seed}`).toBe('gb_no_kj')
      const cold = (-8.314 * 25 * ln) / 1000
      for (const typed of [cold.toFixed(1), cold.toFixed(2)]) expect(verdict(draft, 'a', typed), `seed ${seed}, ${typed}`).toBe('gb_celsius')
    } else {
      const x = (-1000 * given) / (8.314 * 298)
      for (const typed of [x.toFixed(1), x.toFixed(2), x.toFixed(4)]) expect(verdict(draft, 'a', typed), `seed ${seed}, ${typed}`).toBe('gb_stopped_at_ln')
    }
  }
})

it('gb.entropy: the note after a wrong direction names what is different in that change', () => {
  const seen = new Set<string>()
  for (const { seed, draft } of draws('gb.entropy', some(60))) {
    const clue = part(draft, 'b').answer as string
    seen.add(clue)
    const note = part(draft, 'c').traps[0]!.witness
    const want = { reaction: /gas particles/, state: /how freely/, solution: /how freely/, warmth: /how much energy/, room: /how much space/ }[clue]!
    expect(note, `seed ${seed}, ${clue}`).toMatch(want)
    expect(part(draft, 'c').wrongNote, `seed ${seed}, ${clue}`).toMatch(want)
  }
  expect(seen.size).toBe(5)
})

it('gb.entropy b: an arrow does not say that it is a reaction, and a sentence does not say that it is none', () => {
  const second = draws('gb.entropy', some(100)).map(({ draft }) => ({ line: draft.display![1]!, reaction: part(draft, 'b').answer === 'reaction' }))
  for (const these of [second.filter((x) => isEquation(x.line)), second.filter((x) => !isEquation(x.line))]) {
    expect(these.length).toBeGreaterThan(second.length / 4)
    expect(share(these, (x) => x.reaction)).toBeGreaterThan(0.3)
    expect(share(these, (x) => x.reaction)).toBeLessThan(0.65)
  }
})
