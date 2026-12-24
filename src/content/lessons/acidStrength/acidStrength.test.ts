/** Weak acids and Ka: the kit's standard tests, the cases worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { gradePart, trapEntries } from '@/content/parts/grade'
import { expectDraft, lessonContract, readPlain, solveAgain, sweep } from '@/content/parts/testing'
import type { Part, PartsDraft } from '@/content/parts/types'
// Its mistakes (ph_...) are used here too.
import '../phScale'
import { ACID_STRENGTH } from '.'
import { COMPARE, compareDraft } from './compare'
import { carriesOn, FROM_PH, fromPhDraft } from './fromPh'
import { TO_PH, toPhDraft } from './toPh'

lessonContract(ACID_STRENGTH, {
  cardNumbers: { numbers: [14, 25, 0.77, 0.11], reason: 'pH + pOH = 14.00 at 25 °C is the rule itself, and 0.77 mol/L with its pH is the lesson’s reserved example' },
})

const partOf = (draft: PartsDraft, id: string): Part => draft.parts.find((p) => p.id === id)!
const says = (draft: PartsDraft, id: string, typed: string) => {
  const g = gradePart(partOf(draft, id), { [id]: typed })
  return g.verdict === 'mistake' ? g.mistake : g.verdict
}

describe('ka.fromPh, by hand', () => {
  it.each([
    [0.1, 2.87, { a: '1.3e-3', b: '1.8e-5', c: '1.3' }, { b: { ka_not_squared: '0.013', ka_acid_left_out: '1.8e-6' }, c: { ka_fraction_not_percent: '0.013', ka_percent_no_whole: '0.13', ka_percent_from_ka: '0.018' } }],
    [0.5, 1.8, { a: '1.6e-2', b: '5.2e-4', c: '3.2' }, { b: { ka_not_squared: '0.032' }, c: { ka_fraction_not_percent: '0.032' } }],
    [0.25, 4.7, { a: '2.0e-5', b: '1.6e-9', c: '0.0080' }, { b: { ka_not_squared: '8.0e-5' } }],
    [0.02, 3.25, { a: '5.6e-4', b: '1.6e-5', c: '2.8' }, { b: { ka_not_squared: '0.028' }, c: { ka_fraction_not_percent: '0.028' } }],
  ] as const)('%d M, pH %d', (c, pH, answers, slips) => {
    expectDraft(fromPhDraft(c, pH), answers, slips)
  })
  it('takes the shortcut, and names slips on [H⁺]', () => {
    const draft = fromPhDraft(0.5, 1.8)
    expect(says(draft, 'b', '5.0e-4')).toBe('correct')
    expect(says(draft, 'c', '3.2%')).toBe('correct')
    expectDraft(fromPhDraft(0.1, 2.87), {}, { a: { ph_sign_dropped: '7.4e2', ph_exponent_only: '1e-2', ph_ln_for_log: '0.057' } })
  })
  it('[H⁺] times 100 is never mistaken for the share that has split', () => {
    for (const { seed, draft } of sweep(ACID_STRENGTH, FROM_PH, 200).seen) {
      const x = 10 ** -(draft.params!.pH as number)
      expect(says(draft, 'c', (100 * x).toExponential(1)), `seed ${seed}`).toBe('ka_percent_no_whole')
      expect(says(draft, 'c', (x / (draft.params!.c as number)).toExponential(1)), `seed ${seed}`).toBe('ka_fraction_not_percent')
    }
  })
  it('her rounded [H⁺], carried on, is right in every problem', () => {
    for (const { seed, draft } of sweep(ACID_STRENGTH, FROM_PH, 60).seen) {
      const { c, pH } = draft.params as { c: number; pH: number }
      const x = Number((10 ** -pH).toExponential(1))
      for (const [id, v] of [['b', (x * x) / c], ['b', (x * x) / (c - x)], ['c', (100 * x) / c]] as const) expect(says(draft, id, v.toExponential(1)), `seed ${seed} ${id}`).toBe('correct')
      expect(10 ** -pH / c, 'the shortcut holds').toBeLessThanOrEqual(0.05)
    }
    expect(carriesOn(fromPhDraft(0.1, 2.87), 0.1)).toBe(true)
  })
})

describe('ka.toPh, by hand', () => {
  it.each([
    ['CH3COOH', 0.1, '1.3e-3', '2.87', '2.88', { ka_no_square_root: '1.8e-6' }, { ka_treated_as_strong: '1.00', ka_no_square_root: '5.74', ka_log_of_k: '4.74', ka_step_too_many: '11.13' }],
    ['HCOOH', 0.5, '9.5e-3', '2.02', '2.03', { ka_no_square_root: '9.0e-5' }, { ka_treated_as_strong: '0.30', ka_no_square_root: '4.05' }],
    ['HCN', 0.2, '9.9e-6', '5.00', '5.00', { ka_no_square_root: '9.8e-11', ka_treated_as_strong: '0.20' }, { ka_treated_as_strong: '0.70', ka_no_square_root: '10.01' }],
    ['HClO', 0.04, '3.5e-5', '4.46', '4.46', { ka_no_square_root: '1.2e-9' }, { ka_treated_as_strong: '1.40', ka_no_square_root: '8.92' }],
  ] as const)('%s, %d M', (formula, c, x, pH, full, a, b) => {
    const draft = toPhDraft(formula, c)
    expectDraft(draft, { a: x, b: pH }, { a, b })
    expect(says(draft, 'b', full)).toBe('correct')
  })
  it('0.10 M NH₃ goes by way of the pOH', () => {
    // [OH⁻] = √(1.8 × 10⁻⁶) = 1.34 × 10⁻³, pOH = 2.87, pH = 11.13
    expectDraft(toPhDraft('NH3', 0.1), { a: '1.3e-3', b: '11.13' }, { a: { ka_treated_as_strong: '0.10' }, b: { ph_poh_as_ph: '2.87', ka_treated_as_strong: '13.00', ka_no_square_root: '8.26', ph_ln_for_log: '7.39', ph_sign_dropped: '16.87', ka_log_of_k: '9.26' } })
  })
  it('the log of K, and one step too many, have a name in every problem', () => {
    for (const { seed, draft } of sweep(ACID_STRENGTH, TO_PH, 100).seen) {
      const base = draft.params!.variant === 'base'
      const k = Number(/K_[ab] = ([\d.]+)/.exec(draft.prompt)![1]) * 10 ** Number(/10\^\{(-\d+)\}/.exec(draft.prompt)![1])
      const [log, pH] = [-Math.log10(k), (partOf(draft, 'b') as { value: number }).value]
      // At 1.0 mol/L, K and K × C are the same number, and the note says so.
      expect(says(draft, 'b', (base ? 14 - log : log).toFixed(2)), `seed ${seed}`).toBe(draft.params!.c === 1 ? 'ka_no_square_root' : 'ka_log_of_k')
      expect(says(draft, 'b', (14 - pH).toFixed(2)), `seed ${seed}`).toBe(base ? 'ph_poh_as_ph' : 'ka_step_too_many')
    }
  })
  it('a quarter of the problems is about ammonia, and a pH is never read off without a log', () => {
    const { seen } = sweep(ACID_STRENGTH, TO_PH, 300)
    expect(Math.abs(seen.filter((s) => s.draft.params!.variant === 'base').length / 300 - 0.25)).toBeLessThan(0.08)
    for (const { draft } of seen) expect(draft.params!.formula).not.toBe('C6H5COOH')
  })
})

describe('ka.compare, by hand', () => {
  it.each([
    ['HF', 'CH3COOH', 'HF', 'CH3COO^-', 'F^-'],
    ['HCN', 'HClO', 'HClO', 'CN^-', 'ClO^-'],
    ['HNO2', 'C6H5COOH', 'HNO2', 'C6H5COO^-', 'NO2^-'],
    ['H2CO3', 'HCOOH', 'HCOOH', 'HCO3^-', 'HCOO^-'],
  ])('%s and %s', (x, y, strong, base, slip) => {
    const weak = strong === x ? y : x
    expectDraft(compareDraft(x, y, 0.02), { a: strong, b: `pH ${strong}`, c: base }, { a: { ka_compare_backwards: weak }, b: { ph_scale_backwards: `pH ${weak}` }, c: { ka_strong_strong_pair: slip } })
    expectDraft(compareDraft(x, y, 0.02, 'higher', 'weaker'), { a: strong, b: `pH ${weak}`, c: slip }, { b: { ph_scale_backwards: `pH ${strong}` }, c: { ka_strong_strong_pair: base } })
  })
})

it('every slip of every template grades as itself', () => {
  for (const t of [FROM_PH, TO_PH, COMPARE])
    for (const { seed, answer } of sweep(ACID_STRENGTH, t, 40).seen)
      for (const part of answer.parts)
        for (const trap of part.traps) {
          const grade = gradePart(part, trapEntries(part, trap))
          expect(grade.verdict === 'mistake' ? grade.mistake : grade.verdict, `${t.id} ${seed} ${part.id} ${trap.answer}`).toBe(trap.id)
        }
})

// --- solved again from the words, with plain Math and by another road where there is one ------------------------------

/** "4.9 × 10^(-10)" or "0.025" in a plain line. */
const size = (text: string): number => {
  const m = /([\d.]+)(?: ?× 10\^\(?(-?\d+)\)?)?/.exec(text)!
  return Number(`${m[1]}e${m[2] ?? 0}`)
}

solveAgain(ACID_STRENGTH, 'ka.fromPh', (p) => {
  const text = readPlain(p.prompt)
  const C = Number(/([\d.]+) M\b/.exec(text)![1])
  const pH = Number(/(\d+\.\d\d)(?:\.$| at 25)/.exec(text)![1])
  const h = Math.exp(-pH * Math.LN10)
  const share = h / C
  // Ostwald: K = C·α²/(1 − α)
  return { a: h, b: (C * share * share) / (1 - share), c: 100 * share }
})

solveAgain(ACID_STRENGTH, 'ka.toPh', (p) => {
  const text = readPlain(p.prompt)
  const K = size(/= ([^,]+?)\. /.exec(text)![1]!)
  const C = Number(/([\d.]+) M\b/.exec(text)![1])
  const pX = (-Math.log(K) - Math.log(C)) / 2 / Math.LN10
  return { a: Math.exp(-pX * Math.LN10), b: text.includes('weak base') ? 14 - pX : pX }
})

solveAgain(ACID_STRENGTH, 'ka.compare', (p) => {
  const [one, two] = p.display!.map((line) => {
    const m = /^(\S+?)(?: \(first step\))?: .*= (.+)$/.exec(readPlain(line))!
    return { formula: m[1]!, k: size(m[2]!) }
  }) as [{ formula: string; k: number }, { formula: string; k: number }]
  const [strong, weak] = one.k > two.k ? [one, two] : [two, one]
  const pH = readPlain(p.parts[1]!.ask!).includes('lower') ? strong : weak
  const ion = readPlain(p.parts[2]!.ask!).includes('stronger base') ? weak : strong
  // One H less at the front of an oxygen acid, or behind COO.
  const bare = ion.formula.endsWith('COOH') ? ion.formula.slice(0, -1) : ion.formula.replace(/^H2/, 'H,').replace(/^H(?!,)/, '').replace(',', '')
  return { a: strong.formula, b: `pH ${pH.formula}`, c: `${bare}^-` }
})
