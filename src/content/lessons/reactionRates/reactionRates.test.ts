/** Reaction rates: the kit's standard tests, the cases worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { atomCounts, readFormulaText } from '@/content/chemistry/masses'
import { equationText, isBalanced } from '@/content/chemistry/equations'
import { figureTexts } from '@/content/parts/leaks'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, readPlain, solveAgain } from '@/content/parts/testing'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import { makeRng } from '@/content/rng'
import { REACTION_RATES } from '.'
import { energyDraft } from './energy'
import { factorsDraft, type Change } from './factors'
import { mechanismDraft, type Mechanism } from './mechanism'
import { RATE_REACTIONS, rateDraft } from './rate'
import { rateLawDraft, rateTexts, type Trials } from './rateLaw'

lessonContract(REACTION_RATES, {
  repeats: {
    'kr.factors/c': { max: 0.75, reason: 'Only a catalyst moves the barrier, and most problems are about something else.' },
    'kr.rateLaw/a': { max: 0.28, reason: 'There are only seven pairs of orders.' },
  },
})

const part = (draft: PartsDraft, id: string) => draft.parts.find((p) => p.id === id)!
const slipsOf = (draft: PartsDraft, id: string) => part(draft, id).traps.map((t) => t.id)
/** What the kit says to a number typed in a part: "correct", "invalid" (a note), "wrong", or the name of the slip. */
const verdict = (draft: PartsDraft, id: string, typed: string) => {
  const grade = gradePart(part(draft, id), { [id]: typed })
  return grade.verdict === 'mistake' ? grade.mistake : grade.verdict
}

const LONG = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.SWEEP === '1'

/** Raw draws without the kit's gate: cheap, and every problem she can meet is one of them. */
function draws(templateId: string, seeds = 300): { seed: number; draft: PartsDraft }[] {
  const template: PartsTemplate = REACTION_RATES.templates.find((t) => t.id === templateId)!
  return Array.from({ length: seeds }, (_, i) => i + 1).flatMap((seed) => {
    const draft = template.draw(makeRng(seed), seed)
    return draft ? [{ seed, draft }] : []
  })
}

describe('kr.rate, by hand', () => {
  const r = (id: string) => RATE_REACTIONS.find((x) => x.id === id)!
  it('its reactions balance', () => {
    expect(RATE_REACTIONS.filter((x) => !isBalanced(x))).toEqual([])
    expect(RATE_REACTIONS.map((x) => equationText(x, { states: false }))).toEqual([
      '2N₂O₅ → 4NO₂ + O₂',
      '2H₂O₂ → 2H₂O + O₂',
      'N₂ + 3H₂ → 2NH₃',
      '2SO₂ + O₂ → 2SO₃',
      '2NO₂ → 2NO + O₂',
      '4NH₃ + 5O₂ → 4NO + 6H₂O',
      '2HI → H₂ + I₂',
      '2O₃ → 3O₂',
      '4PH₃ → P₄ + 6H₂',
    ])
  })
  it('N₂O₅ from 0.500 to 0.380 in 40 s, then NO₂', () =>
    expectDraft(rateDraft(r('kr.n2o5'), 'N2O5', 'NO2', { from: 0.5, to: 0.38, seconds: 40 }), { a: '0.0030', b: '0.0060' }, { a: { kr_rate_negative: '-0.0030', kr_rate_no_time: '0.12', kr_rate_not_change: '0.0095' }, b: { kr_rate_ratio_flipped: '0.0015', kr_rate_ratio_ignored: '0.0030' } }))
  it('H₂ from 0.900 to 0.600 in 50 s, then NH₃', () =>
    expectDraft(rateDraft(r('kr.nh3'), 'H2', 'NH3', { from: 0.9, to: 0.6, seconds: 50 }), { a: '0.0060', b: '0.0040' }, { a: { kr_rate_negative: '-0.0060', kr_rate_no_time: '0.30', kr_rate_not_change: '0.012' }, b: { kr_rate_ratio_flipped: '0.0090', kr_rate_ratio_ignored: '0.0060' } }))
  it('H₂O₂ from 1.000 to 0.640 in 120 s, then O₂', () =>
    expectDraft(rateDraft(r('kr.h2o2'), 'H2O2', 'O2', { from: 1, to: 0.64, seconds: 120 }), { a: '0.0030', b: '0.0015' }, { a: { kr_rate_no_time: '0.36', kr_rate_not_change: '0.0053' }, b: { kr_rate_ratio_flipped: '0.0060', kr_rate_ratio_ignored: '0.0030' } }))
  it('O₂ from 0.250 to 0.130 in 60 s, then SO₃', () => {
    const draft = rateDraft(r('kr.so3'), 'O2', 'SO3', { from: 0.25, to: 0.13, seconds: 60 })
    expectDraft(draft, { a: '0.0020', b: '0.0040' }, { a: { kr_rate_no_time: '0.12' }, b: { kr_rate_ratio_flipped: '0.0010', kr_rate_ratio_ignored: '0.0020' } })
    // The last reading over the time gives 0.0022: too near 0.0020 for the kit to call it a slip. The draw avoids such readings.
    expect(slipsOf(draft, 'a')).toEqual(['kr_rate_negative', 'kr_rate_no_time'])
  })
  it('the rate of the first substance is never taken for the second one', () => {
    // 0.0085 × 6/5 = 0.0102: less than two units of the last figure apart.
    const water = rateDraft(r('kr.no'), 'O2', 'H2O', { from: 0.7, to: 0.275, seconds: 50 })
    expect([verdict(water, 'a', '0.0085'), verdict(water, 'b', '0.010'), verdict(water, 'b', '0.0102')]).toEqual(['correct', 'correct', 'correct'])
    expect(verdict(water, 'b', '0.0085')).not.toBe('correct')
  })
  it('an answer that comes out exactly has no right neighbors', () => {
    const oxygen = rateDraft(r('kr.h2o2'), 'H2O2', 'O2', { from: 1, to: 0.64, seconds: 120 })
    expect(['0.0014', '0.0015', '0.0016'].map((t) => verdict(oxygen, 'b', t))).toEqual(['wrong', 'correct', 'wrong'])
  })
  it('a third rounded too early gets a note, not a wrong answer and not a right one', () => {
    // 0.0080 ÷ 3 is 0.0027, but 0.0080 × 0.33 is 0.0026; 0.0085 × 2/3 is 0.0057, but twice 0.0028 is 0.0056.
    const nitrogen = rateDraft(r('kr.nh3'), 'H2', 'N2', { from: 0.9, to: 0.5, seconds: 50 })
    expect(['0.0027', '0.0026', '0.0028', '0.0025'].map((t) => verdict(nitrogen, 'b', t))).toEqual(['correct', 'invalid', 'invalid', 'wrong'])
    const ammonia = rateDraft(r('kr.nh3'), 'H2', 'NH3', { from: 0.9, to: 0.475, seconds: 50 })
    expect(['0.0057', '0.0056'].map((t) => verdict(ammonia, 'b', t))).toEqual(['correct', 'invalid'])
  })
})

describe('kr.energy, by hand', () => {
  const make = (reactants: number, peak: number, products: number, drop: number) => energyDraft({ reactants, peak, products }, drop)
  it('50, 130, 20; the top comes down by 25', () =>
    expectDraft(make(50, 130, 20, 25), { a: '80', b: '-30', c: '110', d: '55' }, { a: { kr_peak_as_barrier: '130' }, b: { kr_dh_backwards: '30' }, c: { kr_peak_as_barrier: '130', kr_barriers_swapped: '80' }, d: { kr_drop_as_barrier: '25', kr_peak_as_barrier: '105' } }))
  it('20, 95, 60; 25', () =>
    expectDraft(make(20, 95, 60, 25), { a: '75', b: '40', c: '35', d: '50' }, { a: { kr_peak_as_barrier: '95' }, b: { kr_dh_backwards: '-40' }, c: { kr_barriers_swapped: '75' }, d: { kr_drop_as_barrier: '25', kr_peak_as_barrier: '70' } }))
  it('80, 200, 35; 50', () =>
    expectDraft(make(80, 200, 35, 50), { a: '120', b: '-45', c: '165', d: '70' }, { a: { kr_peak_as_barrier: '200' }, b: { kr_dh_backwards: '45' }, c: { kr_barriers_swapped: '120' }, d: { kr_drop_as_barrier: '50' } }))
  it('30, 180, 110; 45', () =>
    expectDraft(make(30, 180, 110, 45), { a: '150', b: '80', c: '70', d: '105' }, { a: { kr_peak_as_barrier: '180' }, b: { kr_dh_backwards: '-80' }, c: { kr_barriers_swapped: '150' }, d: { kr_drop_as_barrier: '45' } }))
})

describe('kr.rateLaw, by hand', () => {
  const make = (coefficients: Trials['coefficients'], orders: Trials['orders'], first: Trials['first'], times: Trials['times'], k: number, at: Trials['at']) => rateLawDraft({ coefficients, orders, first, times, k, at })
  const rates = (draft: PartsDraft) => {
    const f = draft.figures![0]!
    return f.kind === 'table' ? f.spec.rows.map((row) => Number(row[3])) : []
  }
  it('A + 3B → D, orders 1 and 2', () => {
    const draft = make([1, 3, 1], [1, 2], [0.1, 0.1], [2, 3], 5, [0.2, 0.3])
    expect(rates(draft)).toEqual([0.005, 0.01, 0.045])
    expectDraft(draft, { a: '1; 2', b: '5.0', c: 'third', d: '0.090' }, { a: { kr_factor_as_order: '2; 9', kr_order_from_coefficients: '1; 3' }, b: { kr_k_no_powers: '0.50', kr_k_inverted: '0.20' }, c: { kr_k_units: 'rate' }, d: { kr_rate_no_powers: '0.30' } })
    expectDraft(draft, {}, { a: { kr_factor_as_order: '1; 9' }, b: { kr_k_no_powers: '1.5' } })
  })
  it('A + 2B → D, orders 2 and 0', () => {
    const draft = make([1, 2, 1], [2, 0], [0.2, 0.1], [2, 3], 3, [0.3, 0.2])
    expect(rates(draft)).toEqual([0.12, 0.48, 0.12])
    expectDraft(draft, { a: '2; 0', b: '3.0', c: 'second', d: '0.27' }, { a: { kr_factor_as_order: '4; 1', kr_order_from_coefficients: '1; 2' }, b: { kr_k_no_powers: '6.0', kr_k_inverted: '0.33' }, c: { kr_k_units: 'first' }, d: { kr_rate_no_powers: '0.18' } })
  })
  it('2A + B → D, orders 1 and 1', () => {
    const draft = make([2, 1, 1], [1, 1], [0.1, 0.2], [3, 2], 0.4, [0.2, 0.5])
    expect(rates(draft)).toEqual([0.008, 0.024, 0.016])
    expectDraft(draft, { a: '1; 1', b: '0.40', c: 'second', d: '0.040' }, { a: { kr_factor_as_order: '3; 2', kr_order_from_coefficients: '2; 1' }, b: { kr_k_inverted: '2.5' }, c: { kr_k_units: 'third' } })
    expect([slipsOf(draft, 'b'), slipsOf(draft, 'd')]).toEqual([['kr_k_inverted'], []])
  })
  it('A + 3B → 2D, orders 2 and 1', () => {
    const draft = make([1, 3, 2], [2, 1], [0.1, 0.1], [2, 2], 12, [0.2, 0.3])
    expect(rates(draft)).toEqual([0.012, 0.048, 0.024])
    expectDraft(draft, { a: '2; 1', b: '12', c: 'third', d: '0.14' }, { a: { kr_factor_as_order: '4; 2', kr_order_from_coefficients: '1; 3' }, b: { kr_k_no_powers: '1.2', kr_k_inverted: '0.083' }, d: { kr_rate_no_powers: '0.72' } })
  })
  it('writes the rates of one table alike', () => {
    expect(rateTexts([0.005, 0.01, 0.045])).toEqual(['0.0050', '0.010', '0.045'])
    expect(rateTexts([0.0625, 0.125, 1.5])).toEqual(['0.0625', '0.125', '1.50'])
    expect(rateTexts([0.00012, 0.00048, 0.0012])).toEqual(['1.2 x 10^-4', '4.8 x 10^-4', '1.2 x 10^-3'])
  })
})

describe('kr.mechanism, by hand', () => {
  const steps = (slow: Mechanism['slow'], fast: Mechanism['fast']) => mechanismDraft({ slow, fast })
  const overall = (draft: PartsDraft) => draft.display![2]
  it('NO₂ + NO₂, then NO₃ + CO', () => {
    const draft = steps([['NO2', 'NO2'], ['NO3', 'NO']], [['NO3', 'CO'], ['NO2', 'CO2']])
    expect(overall(draft)).toBe('Overall: NO₂ + CO → NO + CO₂')
    expectDraft(draft, { a: 'NO3', b: 'none', c: 'NO2=t2;NO3=o;CO=o' }, { b: { kr_intermediate_catalyst: 'NO3' }, c: { kr_law_from_overall: 'NO2=t1;NO3=o;CO=t1' } })
  })
  it('H₂O₂ + I⁻, then IO⁻ + H₂O₂', () => {
    const draft = steps([['H2O2', 'I^-'], ['H2O', 'IO^-']], [['IO^-', 'H2O2'], ['H2O', 'O2', 'I^-']])
    expect(overall(draft)).toBe('Overall: 2H₂O₂ → 2H₂O + O₂')
    expectDraft(draft, { a: 'IO^-', b: 'I^-', c: 'H2O2=t1;I^-=t1;IO^-=o' }, { b: { kr_intermediate_catalyst: 'IO^-' }, c: { kr_law_from_overall: 'H2O2=t2;I^-=o;IO^-=o' } })
  })
  it('NO₂ + F₂, then F + NO₂', () => {
    const draft = steps([['NO2', 'F2'], ['NO2F', 'F']], [['F', 'NO2'], ['NO2F']])
    expect(overall(draft)).toBe('Overall: 2NO₂ + F₂ → 2NO₂F')
    expectDraft(draft, { a: 'F', b: 'none', c: 'NO2=t1;F2=t1;F=o' }, { b: { kr_intermediate_catalyst: 'F' }, c: { kr_law_from_overall: 'NO2=t2;F2=t1;F=o' } })
  })
  it('Cl + O₃, then ClO + O', () => {
    const draft = steps([['Cl', 'O3'], ['ClO', 'O2']], [['ClO', 'O'], ['Cl', 'O2']])
    expect(overall(draft)).toBe('Overall: O₃ + O → 2O₂')
    expectDraft(draft, { a: 'ClO', b: 'Cl', c: 'Cl=t1;O3=t1;ClO=o;O=o' }, { b: { kr_intermediate_catalyst: 'ClO' }, c: { kr_law_from_overall: 'Cl=o;O3=t1;ClO=o;O=t1' } })
  })
})

describe('kr.factors, by hand', () => {
  const make = (lever: Change['lever'], faster: boolean) => factorsDraft({ setting: 'A reaction.', change: 'one thing is new', lever, faster, why: 'This is why.' })
  it('marble ground to a powder', () =>
    expectDraft(make('surface', true), { a: 'faster', b: 'often', c: 'no' }, { a: { kr_direction: 'slower' }, b: { kr_energy_for_collisions: 'hard', kr_barrier_for_hits: 'lower', kr_direction: 'seldom' }, c: { kr_barrier_changes: 'yes' } }))
  it('milk put into a refrigerator', () =>
    expectDraft(make('heat', false), { a: 'slower', b: 'soft', c: 'no' }, { a: { kr_direction: 'faster' }, b: { kr_collisions_for_energy: 'seldom', kr_barrier_for_hits: 'higher', kr_direction: 'hard' }, c: { kr_barrier_changes: 'yes' } }))
  it('manganese dioxide in hydrogen peroxide', () =>
    expectDraft(make('catalyst', true), { a: 'faster', b: 'lower', c: 'yes' }, { a: { kr_direction: 'slower' }, b: { kr_catalyst_adds_energy: 'hard', kr_direction: 'higher' }, c: { kr_catalyst_same_barrier: 'no' } }))
  it('a gas mixture let expand', () =>
    expectDraft(make('volume', false), { a: 'slower', b: 'seldom', c: 'no' }, { a: { kr_direction: 'faster' }, b: { kr_energy_for_collisions: 'soft', kr_direction: 'often' }, c: { kr_barrier_changes: 'yes' } }))
  it('every wrong reason has a name', () => {
    for (const lever of ['heat', 'concentration', 'surface', 'volume', 'catalyst'] as const) {
      for (const faster of lever === 'catalyst' ? [true] : [true, false]) expect(part(make(lever, faster), 'b').traps.map((t) => t.answer).sort(), `${lever} ${faster}`).toHaveLength(5)
    }
  })
  it('nothing a wrong reason opens says whether the barrier moves', () => {
    const { mistakes, cards } = REACTION_RATES
    for (const lever of ['heat', 'concentration', 'surface', 'volume'] as const) {
      for (const faster of [true, false]) {
        const reason = part(make(lever, faster), 'b')
        for (const t of reason.traps) {
          const { title, lesson, example, card } = mistakes[t.id]!
          const opened = cards.find((c) => c.id === (card ?? reason.ruleCard))!
          for (const text of [reason.nudge, reason.wrongNote, t.witness, title, lesson, example, opened.body]) {
            expect(text, `${lever} ${faster}, ${t.id}`).not.toMatch(/same (?:path|barrier|hill)|barrier (?:moved|belongs)|not change the hill|only changes|only a catalyst|nothing else/i)
          }
        }
      }
    }
  })
})

// --- solved again from the words, with none of the lesson's code --------------------------------------------------------

/** "2N2O5(g) + O2(g)" as formulas with their coefficients. */
function readSide(text: string): Map<string, number> {
  const out = new Map<string, number>()
  for (const piece of text.split(' + ')) {
    const m = /^(\d*)([A-Z][A-Za-z0-9]*(?:\^\(?[-+]\)?)?)(?:\((?:g|l|s|aq)\))?$/.exec(piece.trim())
    if (!m) throw new Error(`cannot read “${piece}”`)
    out.set(m[2]!, (out.get(m[2]!) ?? 0) + Number(m[1] || 1))
  }
  return out
}
const readSides = (line: string): [Map<string, number>, Map<string, number>] => {
  const [l, r] = readPlain(line).replace(/^(?:Step \d \((?:slow|fast)\)|Overall): /, '').split(/\s*(?:→|->)\s*/)
  return [readSide(l!), readSide(r!)]
}

solveAgain(REACTION_RATES, 'kr.rate', (p) => {
  const words = readPlain(p.prompt)
  const [from, to] = [...words.matchAll(/(\d\.\d+) mol\/L/g)].map((m) => Number(m[1])) as [number, number]
  const seconds = Number(/(\d+) s\b/.exec(words)![1])
  const [left, right] = readSides(p.display![0]!)
  const coefficient = (ask: string) => {
    const formula = /at which (\w+) /.exec(readPlain(ask))![1]!
    return left.get(formula) ?? right.get(formula)!
  }
  // By extent of reaction: how fast the whole equation runs, then each substance from that.
  const runs = (from - to) / seconds / coefficient(p.parts[0]!.ask!)
  return { a: (from - to) / seconds, b: runs * coefficient(p.parts[1]!.ask!) }
})

solveAgain(REACTION_RATES, 'kr.energy', (p) => {
  const said = figureTexts(p.figures![0]!)[0]!
  const [start, top, end] = [/level at (\d+)/, /top at (\d+)/, /down to (\d+)/].map((re) => Number(re.exec(said)![1])) as [number, number, number]
  const lower = Number(/by (\d+) kJ/.exec(readPlain(p.prompt))![1])
  const forward = top - start
  const change = end - start
  return { a: forward, b: change, c: forward - change, d: forward - lower }
})

solveAgain(REACTION_RATES, 'kr.factors', (p) => {
  const words = readPlain(p.prompt)
  if (/is still there at the end/.test(words)) return { a: 'faster', b: 'lower', c: 'yes' }
  const [now, before] = [...words.matchAll(/([\d.]+)(?:%| °C| mol\/L| L| mL)/g)].map((m) => Number(m[1]))
  const up = now! > before!
  if (words.includes('°C')) return { a: up ? 'faster' : 'slower', b: up ? 'hard' : 'soft', c: 'no' }
  const crowded = /same amount of gas/.test(words) ? !up : before !== undefined ? up : /powder/.test(words)
  return { a: crowded ? 'faster' : 'slower', b: crowded ? 'often' : 'seldom', c: 'no' }
})

solveAgain(REACTION_RATES, 'kr.rateLaw', (p) => {
  const f = p.figures![0]!
  if (f.kind !== 'table') throw new Error('no table')
  const number = (t: string) => {
    const [d, e] = readPlain(t).split(' × 10^')
    return Number(d) * 10 ** Number((e ?? '0').replace(/[()]/g, ''))
  }
  const rows = f.spec.rows.map((row) => row.slice(1).map(number)) as [number, number, number][]
  const order = (trial: number, column: 0 | 1) => Math.round(Math.log(rows[trial]![2] / rows[0]![2]) / Math.log(rows[trial]![column] / rows[0]![column]))
  const [m, n] = [order(1, 0), order(2, 1)]
  // k from the last trial: the lesson shows the first.
  const [a, b, rate] = rows[2]!
  const k = rate / (a ** m * b ** n)
  const [x, y] = [...readPlain(p.parts[3]!.ask!).matchAll(/= ([\d.]+) mol/g)].map((q) => Number(q[1])) as [number, number]
  const c = p.parts[2]!
  const unit = ['1/s', 'L/(mol·s)', 'L²/(mol²·s)'][m + n - 1]
  return { a: [m, n], b: Number(k.toPrecision(10)), c: c.kind === 'choice' ? c.choices.find((q) => q.text === unit)!.id : '', d: Number((k * x ** m * y ** n).toPrecision(10)) }
})

solveAgain(REACTION_RATES, 'kr.mechanism', (p) => {
  const [slow, fast, whole] = p.display!.map(readSides) as [ReturnType<typeof readSides>, ReturnType<typeof readSides>, ReturnType<typeof readSides>]
  const hidden = [...new Set([...slow, ...fast].flatMap((s) => [...s.keys()]))].filter((s) => !whole[0].has(s) && !whole[1].has(s))
  const made = hidden.filter((s) => slow[1].has(s) && fast[0].has(s))
  const back = hidden.filter((s) => slow[0].has(s) && fast[1].has(s))
  expect([made.length, back.length <= 1, hidden.length]).toEqual([1, true, made.length + back.length])
  const plain = (text: string) => readPlain(text).replace(/^\[|\]$/g, '')
  const idIn = (i: 0 | 1, s: string) => {
    const q = p.parts[i]!
    return q.kind === 'choice' ? q.choices.find((c) => plain(c.text) === s)!.id : ''
  }
  const c = p.parts[2]!
  const law = c.kind === 'fraction' ? c.species.map((s) => `${s.id}=${slow[0].has(plain(s.text)) ? `t${slow[0].get(plain(s.text))}` : 'o'}`).join(';') : ''
  return { a: idIn(0, made[0]!), b: back.length === 0 ? 'none' : idIn(1, back[0]!), c: law }
})

// --- what the kit does not look at --------------------------------------------------------------------------------------

it('the steps of every mechanism balance, and add up to the overall equation', () => {
  for (const { seed, draft } of draws('kr.mechanism')) {
    const sides = draft.display!.map(readSides)
    const net = (list: typeof sides) => {
      const out = new Map<string, number>()
      for (const [l, r] of list) for (const [side, sign] of [[l, 1], [r, -1]] as const) for (const [s, n] of side) out.set(s, (out.get(s) ?? 0) + sign * n)
      return [...out].filter(([, n]) => n !== 0).map(([s, n]) => `${s} ${n}`).sort()
    }
    expect(net(sides.slice(0, 2)), `seed ${seed}`).toEqual(net(sides.slice(2)))
    // The letters stand for anything; only real formulas have atoms to count.
    if (!String(draft.params!.variant).startsWith('real')) continue
    for (const step of String(draft.params!.steps).split(', ')) {
      const total = (side: string) => {
        const atoms = new Map<string, number>()
        for (const s of side.split(/\+(?!$|\+)/)) {
          for (const [e, n] of atomCounts(s)) atoms.set(e, (atoms.get(e) ?? 0) + n)
          atoms.set('charge', (atoms.get('charge') ?? 0) + readFormulaText(s).charge)
        }
        return [...atoms].sort()
      }
      const [l, r] = step.split('>') as [string, string]
      expect(total(l), `seed ${seed}: ${step}`).toEqual(total(r))
    }
  }
})

it('the readings always leave a fifth, never a half, and every slip of both rates is kept', () => {
  for (const { seed, draft } of draws('kr.rate', LONG ? 3000 : 300)) {
    const { from, to } = draft.params as { from: number; to: number }
    expect(to / from, `seed ${seed}`).toBeGreaterThanOrEqual(0.2 - 1e-9)
    expect(Math.abs(to / from - 0.5), `seed ${seed}`).toBeGreaterThan(1e-9)
    expect(slipsOf(draft, 'a'), `seed ${seed}`).toEqual(['kr_rate_negative', 'kr_rate_no_time', 'kr_rate_not_change'])
    expect(slipsOf(draft, 'b'), `seed ${seed}`).toEqual(['kr_rate_ratio_flipped', 'kr_rate_ratio_ignored'])
    // The rate just found, typed again.
    expect(verdict(draft, 'b', String(part(draft, 'a').answer)), `seed ${seed}`).toBe('kr_rate_ratio_ignored')
  }
})

it('the equation of a rate law never shows its orders', () => {
  for (const { seed, draft } of draws('kr.rateLaw')) {
    const [left] = readSides(draft.display![0]!)
    expect(`${left.get('A')}; ${left.get('B')}`, `seed ${seed}`).not.toBe(part(draft, 'a').answer)
  }
})
