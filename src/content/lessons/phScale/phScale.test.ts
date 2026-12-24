/** The pH scale: the kit's standard tests, the cases worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { gradePart, trapEntries } from '@/content/parts/grade'
import { expectDraft, lessonContract, readNumbers, solveAgain, sweep } from '@/content/parts/testing'
import type { Part, PartsDraft } from '@/content/parts/types'
import { PH_SCALE } from '.'
import { carriesOn, CONVERT, convertDraft, isIon, type Start } from './convert'
import { SOLUTION, solutionDraft } from './solution'
import { STEPS, stepsDraft } from './steps'

lessonContract(PH_SCALE, {
  repeats: { 'ph.scale/b': { max: 0.32, reason: 'the factor is ten to the difference of two whole pH values, so it is one of five powers of ten' } },
  cardNumbers: { numbers: [14, 25, 0.77, 0.11, 7.7, 6.3, 6.7], reason: 'pH + pOH = 14.00 at 25 °C is the rule itself, and the other numbers are the lesson’s reserved example, 0.77 mol/L and pH 7.7' },
})

const partOf = (draft: PartsDraft, id: string): Part => draft.parts.find((p) => p.id === id)!
const slipsOf = (draft: PartsDraft, id: string) => partOf(draft, id).traps.map((t) => `${t.id} ${t.answer}`)
const says = (draft: PartsDraft, id: string, typed: string) => {
  const g = gradePart(partOf(draft, id), { [id]: typed })
  return g.verdict === 'mistake' ? g.mistake : g.verdict
}

describe('ph.convert, by hand', () => {
  it('[H⁺] = 3.2 × 10⁻⁴', () => {
    const draft = convertDraft('H⁺', 3.2e-4)
    expect(draft.prompt).toContain('[H⁺] = 3.2 × 10⁻⁴ mol/L')
    expectDraft(
      draft,
      { a: '3.49', b: '10.51', c: '3.1e-11', d: 'acidic' },
      {
        a: { ph_ln_for_log: '8.05', ph_sign_dropped: '-3.49', ph_exponent_only: '4' },
        b: { ph_h_oh_swapped: '3.49' },
        c: { ph_times_kw: '3.2e-18', ph_h_oh_swapped: '3.2e-4', ph_sign_dropped: '3.2e10', ph_exponent_only: '1e-10' },
        d: { ph_scale_backwards: 'basic' },
      },
    )
  })
  it('pH = 8.25', () => {
    const draft = convertDraft('pH', 8.25)
    expectDraft(draft, { a: '5.6e-9', b: '5.75', c: '1.8e-6', d: 'basic' }, { a: { ph_sign_dropped: '1.8e8', ph_ln_for_log: '2.6e-4', ph_exponent_only: '1.0e-8' }, b: { ph_h_oh_swapped: '8.25' }, c: { ph_h_oh_swapped: '5.6e-9' } })
  })
  it('[OH⁻] = 4.5 × 10⁻³', () =>
    expectDraft(convertDraft('OH⁻', 4.5e-3), { a: '2.35', b: '11.65', c: '2.2e-12', d: 'basic' }, { a: { ph_ln_for_log: '5.40' }, b: { ph_h_oh_swapped: '2.35' } }))
  it('pOH = 3.80', () => {
    const draft = convertDraft('pOH', 3.8)
    expect(draft.parts.map((p) => p.label)).toEqual(['[OH⁻]', 'pH', '[H⁺]', 'Acidic or basic'])
    expectDraft(draft, { a: '1.6e-4', b: '10.20', c: '6.3e-11', d: 'basic' }, { c: { ph_h_oh_swapped: '1.6e-4' } })
  })
  it('reads a small number in the ways a student types it', () => {
    const draft = convertDraft('pH', 8.25)
    for (const text of ['5.6 x 10^-9', '5.6×10⁻⁹', '5.6*10^-9', '5.6E-9', '0.0000000056', '5.6e-9 mol/L']) expect(says(draft, 'a', text), text).toBe('correct')
    // The power left standing is no number yet, and one digit is rounded too far.
    expect(says(draft, 'a', '10^-8.25')).toBe('invalid')
    expect(says(draft, 'a', '6e-9')).toBe('invalid')
    expect(says(draft, 'a', '5.6e9')).toBe('wrong')
  })
  it('a rounded number carried on by either road is right on the next part', () => {
    const honest = (x: number) => x.toExponential(1)
    for (const { seed, draft } of sweep(PH_SCALE, CONVERT, 150).seen) {
      const [a, b, c] = draft.parts as [Part, Part, Part, Part]
      const v = Number(draft.params!.value)
      const fromIon = a.label.startsWith('p')
      const first = fromIon ? (-Math.log10(v)).toFixed(2) : honest(10 ** -v)
      const second = (14 - (fromIon ? Number(first) : v)).toFixed(2)
      const typed: [Part, string][] = [[a, first], [b, second], [c, honest(10 ** -Number(second))], [c, honest(1e-14 / (fromIon ? v : Number(first)))]]
      for (const [part, text] of typed) expect(gradePart(part, { [part.id]: text }).verdict, `seed ${seed}, ${part.id}: ${text} for ${draft.prompt}`).toBe('correct')
    }
  })
  it('one exact subtraction has no slack, and the road through Kw gets a note', () => {
    expect(says(convertDraft('pH', 6.12), 'b', '7.88')).toBe('correct')
    for (const text of ['7.87', '7.89']) expect(says(convertDraft('pH', 6.12), 'b', text), text).not.toBe('correct')
    expect(says(convertDraft('pOH', 10.64), 'b', '3.37')).not.toBe('correct')
    let roads = 0
    for (const { seed, draft } of sweep(PH_SCALE, CONVERT, 150).seen) {
      const b = partOf(draft, 'b') as Extract<Part, { kind: 'decimal' }>
      for (const off of [-0.01, 0.01]) expect(gradePart(b, { b: (Number(b.answer) + off).toFixed(2) }).verdict, `seed ${seed}`).not.toBe('correct')
      // From the rounded concentration, by its log: never a cross.
      const own = Number((isIon(draft.params!.start as Start) ? Number(draft.params!.value) : 10 ** -Number(draft.params!.value)).toExponential(1))
      for (const road of [14 + Math.log10(own), -Math.log10(Number((1e-14 / own).toExponential(1)))]) {
        const g = gradePart(b, { b: road.toFixed(2) })
        if (road.toFixed(2) !== b.answer) roads++
        expect(g.verdict, `seed ${seed}: ${road} for ${b.answer}`).toBe(road.toFixed(2) === b.answer ? 'correct' : 'invalid')
      }
    }
    expect(roads).toBeGreaterThan(5)
  })
  it('an exponent that is off is about the size, and never another slip', () => {
    const draft = convertDraft('pH', 6.12)
    for (const text of ['1.3e-9', '1.3e-10']) expect(gradePart(partOf(draft, 'c'), { c: text }), text).toMatchObject({ verdict: 'wrong', message: expect.stringMatching(/power of ten/) })
    expect(says(draft, 'c', '7.6e-21')).toBe('ph_times_kw')
    expect(says(convertDraft('pOH', 10.64), 'c', '2.3e-25')).toBe('ph_times_kw')
    for (const { seed, draft: d } of sweep(PH_SCALE, CONVERT, 60).seen) {
      const c = partOf(d, 'c')
      expect(c.traps.some((t) => t.id === 'ph_times_kw'), `seed ${seed}`).toBe(true)
      const value = (c as Extract<Part, { kind: 'decimal' }>).value
      for (const k of [1, 2]) {
        const text = (value / 10 ** k).toExponential(1)
        // Only where that number really is what a slip gives.
        if (c.traps.some((t) => Math.abs(t.value! / Number(text) - 1) < 0.12)) continue
        expect(gradePart(c, { c: text }).verdict, `seed ${seed}: ${text}`).toBe('wrong')
      }
    }
    for (const { seed, draft: d } of sweep(PH_SCALE, SOLUTION, 60).seen) expect(says(d, 'a', '1e-7'), `seed ${seed}`).toBe('wrong')
    expect(gradePart(partOf(solutionDraft('HClO4', 0.0038), 'a'), { a: '3.8e-5' }).verdict).toBe('wrong')
  })
  it('M is read as mol/L', () => {
    expect(says(convertDraft('pH', 6.12), 'a', '7.6e-7 M')).toBe('correct')
    expect(says(solutionDraft('HCl', 0.025), 'a', '0.025 M')).toBe('correct')
  })
  it('turns numbers down where that would not hold', () => {
    // [H⁺] = 1.05 × 10⁻⁹ is written 1.0 or 1.1, and Kw divided by either is far from the full value.
    expect(carriesOn(convertDraft('pH', 8.98))).toBe(false)
    expect(carriesOn(convertDraft('pH', 8.25))).toBe(true)
  })
  it('starts from each of the four in a quarter of the problems', () => {
    const { seen } = sweep(PH_SCALE, CONVERT, 300)
    for (const start of ['H⁺', 'OH⁻', 'pH', 'pOH']) expect(Math.abs(seen.filter((s) => s.draft.params!.start === start).length / 300 - 0.25), start).toBeLessThan(0.08)
  })
})

describe('ph.solution, by hand', () => {
  it('0.025 M HNO₃', () => {
    const draft = solutionDraft('HNO3', 0.025)
    expectDraft(draft, { a: '0.025', b: '1.60', c: 'acidic' }, { b: { ph_ln_for_log: '3.69', ph_h_oh_swapped: '12.40', ph_sign_dropped: '-1.60', ph_exponent_only: '2.00' }, c: { ph_scale_backwards: 'basic' } })
  })
  it('0.0030 M Ba(OH)₂', () => {
    const draft = solutionDraft('Ba(OH)2', 0.003)
    expect(draft.prompt).toContain('A 0.0030 M solution of barium hydroxide, Ba(OH)₂')
    expectDraft(draft, { a: '0.0060', b: '11.78', c: 'basic' }, { a: { ph_one_hydroxide: '0.0030' }, b: { ph_poh_as_ph: '2.22', ph_one_hydroxide: '11.48', ph_ln_for_log: '8.88', ph_sign_dropped: '16.22', ph_exponent_only: '11' } })
    expect(slipsOf(draft, 'a')[0]).toBe('ph_one_hydroxide 0.0030')
  })
  it('0.0045 M NaOH', () => expectDraft(solutionDraft('NaOH', 0.0045), { a: '0.0045', b: '11.65', c: 'basic' }, { a: { ph_h_oh_swapped: '2.2e-12' }, b: { ph_poh_as_ph: '2.35' } }))
  it('0.00080 M HCl', () => {
    const draft = solutionDraft('HCl', 0.0008)
    expect(draft.prompt).toContain('A 0.00080 M solution of hydrochloric acid, HCl')
    expectDraft(draft, { a: '0.00080', b: '3.10', c: 'acidic' }, { b: { ph_ln_for_log: '7.13' } })
  })
  it('the pH has no slack, and the note about a pH above 14 is true of both roads', () => {
    expect(says(solutionDraft('HClO4', 0.0038), 'b', '2.42')).toBe('correct')
    expect(says(solutionDraft('HClO4', 0.0038), 'b', '2.43')).not.toBe('correct')
    const draft = solutionDraft('LiOH', 0.056)
    expect(gradePart(partOf(draft, 'b'), { b: '15.25' })).toMatchObject({ mistake: 'ph_sign_dropped', witness: expect.stringMatching(/Either you added, or your pOH was negative/) })
    for (const { seed, draft: d } of sweep(PH_SCALE, SOLUTION, 150).seen) {
      const b = partOf(d, 'b') as Extract<Part, { kind: 'decimal' }>
      for (const off of [-0.01, 0.01]) expect(gradePart(b, { b: (Number(b.answer) + off).toFixed(2) }).verdict, `seed ${seed}`).not.toBe('correct')
      if (d.params!.variant === 'acid') continue
      const ion = (partOf(d, 'a') as Extract<Part, { kind: 'decimal' }>).value
      // The pOH rounded first, and the road through a rounded [H⁺].
      expect(gradePart(b, { b: (14 - Number((-Math.log10(ion)).toFixed(2))).toFixed(2) }).verdict, `seed ${seed}`).toBe('correct')
      const byKw = (-Math.log10(Number((1e-14 / ion).toExponential(1)))).toFixed(2)
      expect(gradePart(b, { b: byKw }).verdict, `seed ${seed}: ${byKw} for ${b.answer}`).toBe(byKw === b.answer ? 'correct' : 'invalid')
    }
  })
  it('nothing around the first part says which ion it is', () => {
    const [acid, base] = [solutionDraft('HBr', 0.02), solutionDraft('KOH', 0.02)]
    for (const key of ['label', 'hint', 'nudge', 'wrongNote', 'ruleCard'] as const) expect(partOf(acid, 'a')[key]).toBe(partOf(base, 'a')[key])
    expect(acid.title).toBe(base.title)
  })
  it('acids, single bases and double bases keep their shares', () => {
    const { seen } = sweep(PH_SCALE, SOLUTION, 300)
    const share = (v: string) => seen.filter((s) => s.draft.params!.variant === v).length / 300
    expect(Math.abs(share('acid') - 0.45)).toBeLessThan(0.09)
    expect(Math.abs(share('two OH⁻') - 0.3)).toBeLessThan(0.09)
  })
})

describe('ph.scale, by hand', () => {
  it.each([
    [3, 5, 'P', '100', { ph_linear_scale: '2', ph_factor_ten_each: '20', ph_scale_backwards: '1/100' }],
    [9, 6, 'Q', '1000', { ph_linear_scale: '3', ph_factor_ten_each: '30' }],
    [11, 7, 'Q', '10000', { ph_linear_scale: '4', ph_factor_ten_each: '40' }],
    [2, 3, 'P', '10', { ph_linear_scale: '1' }],
  ] as const)('pH %i and pH %i', (p, q, acidic, factor, slips) => {
    const draft = stepsDraft(p, q)
    const other = acidic === 'P' ? 'Q' : 'P'
    expectDraft(draft, { a: acidic, b: factor, c: other }, { a: { ph_scale_backwards: other }, b: slips, c: { ph_h_oh_swapped: acidic } })
    expectDraft(stepsDraft(p, q, 'pOH'), { c: acidic }, { c: { ph_h_oh_swapped: other } })
  })
  it('reads a factor with a comma or as a power of ten, and names a divided pH', () => {
    const draft = stepsDraft(11, 7)
    for (const text of ['10,000', '10000', '1 x 10^4', '1e4', '10000 times', '10000x', '10,000 times as large']) expect(says(draft, 'b', text), text).toBe('correct')
    // A power that is not worked out is not counted, whether it is the right one or not.
    for (const text of ['10^4', '10^3']) expect(gradePart(partOf(draft, 'b'), { b: text }), text).toMatchObject({ verdict: 'invalid', message: expect.stringMatching(/still a power/) })
    expect(says(stepsDraft(9, 6), 'b', '1.5')).toBe('ph_linear_scale')
    expect(says(stepsDraft(5, 3), 'b', '1.67')).toBe('ph_linear_scale')
    expect(says(stepsDraft(3, 5), 'b', '0.01')).toBe('ph_scale_backwards')
  })
  it('the last part is not always the other solution', () => {
    const { seen } = sweep(PH_SCALE, STEPS, 300)
    const again = seen.filter((s) => (partOf(s.draft, 'a') as { answer: string }).answer === (partOf(s.draft, 'c') as { answer: string }).answer).length / 300
    expect(Math.abs(again - 0.5)).toBeLessThan(0.1)
  })
})

it('every slip of every template grades as itself', () => {
  for (const t of PH_SCALE.templates)
    for (const { seed, answer } of sweep(PH_SCALE, t, 40).seen)
      for (const part of answer.parts)
        for (const trap of part.traps) {
          const grade = gradePart(part, trapEntries(part, trap))
          expect(grade.verdict === 'mistake' ? grade.mistake : grade.verdict, `${t.id} ${seed} ${part.id} ${trap.answer}`).toBe(trap.id)
        }
})

// --- solved again from the words, with plain Math and by the other road where there is one -----------------------------------

const UP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
/** "3.2 × 10⁻⁴" or "0.025". */
function readSize(text: string): number {
  const m = /([\d.]+)(?: × 10(⁻?)([⁰¹²³⁴-⁹]+))?/.exec(text)!
  return Number(`${m[1]}e${m[3] ? `${m[2] ? '-' : ''}${[...m[3]].map((c) => UP.indexOf(c)).join('')}` : '0'}`)
}

solveAgain(PH_SCALE, 'ph.convert', (p) => {
  const [, name, size] = /(\[H⁺\]|\[OH⁻\]|pOH|pH) = ((?:[\d.]*\d)(?: × 10⁻[⁰¹²³⁴-⁹]+)?)/.exec(p.prompt)!
  const n = readSize(size!)
  const H = name === '[H⁺]' ? n : name === '[OH⁻]' ? 1e-14 / n : name === 'pH' ? Math.exp(-n * Math.LN10) : 1e-14 * Math.exp(n * Math.LN10)
  const all: Record<string, number | string> = { '[H⁺]': H, '[OH⁻]': 1e-14 / H, pH: -Math.log(H) / Math.LN10, pOH: 14 + Math.log(H) / Math.LN10, 'Acidic or basic': H > 1e-7 ? 'acidic' : 'basic' }
  expect(p.parts.map((q) => q.label)).not.toContain(name)
  return Object.fromEntries(p.parts.map((q) => [q.id, all[q.label]]))
})

solveAgain(PH_SCALE, 'ph.solution', (p) => {
  const molarity = readSize(/([\d.]+) M\b/.exec(p.prompt)![1]!)
  const formula = /, ([A-Z][^\s,.]*),/.exec(p.prompt)![1]!
  const base = formula.includes('OH')
  const ion = molarity * (formula.endsWith('₂') ? 2 : 1)
  return { a: ion, b: base ? -Math.log(1e-14 / ion) / Math.LN10 : -Math.log(ion) / Math.LN10, c: base ? 'basic' : 'acidic' }
})

solveAgain(PH_SCALE, 'ph.scale', (p) => {
  const [P, Q] = readNumbers(p.prompt) as [number, number]
  const [hP, hQ] = [10 ** -P, 10 ** -Q]
  const moreH = hP > hQ ? 'P' : 'Q'
  const moreOH = 1e-14 / hP > 1e-14 / hQ ? 'P' : 'Q'
  return { a: moreH, b: Math.round(Math.max(hP, hQ) / Math.min(hP, hQ)), c: p.parts[2]!.ask!.includes('OH⁻') ? moreOH : 14 - P > 14 - Q ? 'P' : 'Q' }
})
