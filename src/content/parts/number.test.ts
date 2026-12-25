/** Slips far from the answer's size, and what may stand behind a number. The tables of the course specs are in grade.test.ts. */
import { describe, expect, it } from 'vitest'
import type { ErrorPatternId } from '@/shared/types'
import { rounded, roundedSlip, type Rounding } from './build'
import { entriesOf, gradePart } from './grade'
import { dropUnit } from './number'
import type { Part } from './types'

const FIGS: Rounding = { figs: 2 }
const base = { id: 'a', label: 'Answer', hint: '', nudge: '', ruleCard: 'any.card', reveal: [], wrongNote: 'Look again.' }
const asked = (value: number, to: Rounding, slack: 0 | 1, slips: Record<string, number>, unit?: string): Part =>
  ({ ...base, ...rounded(value, to), slack, ...(unit ? { unit } : {}), traps: Object.entries(slips).map(([id, v]) => ({ id: id as ErrorPatternId, ...roundedSlip(v, to), witness: `You did ${id}.` })) }) as Part
const says = (part: Part, text: string): string => {
  const g = gradePart(part, entriesOf(part, text))
  return g.verdict === 'mistake' ? g.mistake : g.verdict
}

describe('a slip smaller than the last place asked is compared at its own size', () => {
  it('answer 4.4 × 10⁻⁴, slips 2.3 × 10⁻¹¹ and 2.3 × 10⁻²⁵', () => {
    const part = asked(4.37e-4, FIGS, 1, { other: 2.29e-11, times: 2.29e-25 })
    for (const text of ['4.4e-6', '4.4e-5', '1e-7', '3.1e-11', '2.3e-12', '2.3e-24']) expect(says(part, text), text).toBe('wrong')
    for (const text of ['2.3e-11', '2.29e-11', '2.2e-11']) expect(says(part, text), text).toBe('other')
    for (const text of ['2.3e-25', '2.292e-25']) expect(says(part, text), text).toBe('times')
    expect(gradePart(part, { a: '4.4e-6' })).toMatchObject({ message: expect.stringMatching(/power of ten/) })
  })
  it('answer 1.3 × 10⁻⁸, slip 7.6 × 10⁻²¹', () => {
    const part = asked(1.318e-8, FIGS, 1, { times: 7.586e-21 })
    expect(says(part, '1.3e-9')).toBe('wrong')
    expect(says(part, '7.6e-21')).toBe('times')
  })
  it('a slip that keeps one figure at the place asked takes no neighbor with it', () => {
    const part = asked(4.37e-4, FIGS, 1, { tenth: 2.29e-5 })
    expect(says(part, '2.3e-5')).toBe('tenth')
    for (const text of ['3.4e-5', '1.6e-5', '3e-5']) expect(says(part, text), text).toBe('wrong')
  })
  it('decimal places: a slip that rounds to zero is neither 0.01 nor every small number', () => {
    const part = asked(2.34, { places: 2 }, 1, { tiny: 0.0041 })
    for (const text of ['0.01', '0.003', '-0.01']) expect(says(part, text), text).toBe('wrong')
    expect(says(part, '0.0041')).toBe('tiny')
    expect(says(asked(2.34, { places: 2 }, 1, { small: 0.0113 }), '0.004')).toBe('wrong')
  })
  it('a slip of the answer’s own size keeps the slack of the part', () => {
    const part = asked(7.88, { places: 2 }, 1, { other: 6.12 })
    for (const text of ['6.12', '6.13', '6.121']) expect(says(part, text), text).toBe('other')
    expect(says(part, '6.14')).toBe('wrong')
  })
})

describe('what stands behind the number', () => {
  it('M is mol/L, and nothing else', () => {
    for (const text of ['7.6e-7 M', '7.6e-7M', '7.6e-7 mol/L', '7.6e-7 molar']) expect(dropUnit(text, 'mol/L'), text).toBe('7.6e-7')
    expect(dropUnit('7.6 × 10⁻⁷ M', 'mol/L')).toBe('7.6 × 10⁻⁷')
    expect(dropUnit('7.6 m', 'mol/L')).toBe('7.6 m')
    expect(dropUnit('7.6 mM', 'mol/L')).toBe('7.6 mM')
    expect(dropUnit('7.6 M', 'mol')).toBe('7.6 M')
    expect(says(asked(7.6e-7, FIGS, 0, {}, 'mol/L'), '7.6 x 10^-7 M')).toBe('correct')
  })
  it('a number of times', () => {
    for (const text of ['10000 times', '10000x', '10000 ×', '10000 times as large', '10000 times larger']) expect(dropUnit(text, 'times'), text).toBe('10000')
    expect(dropUnit('1 x 10^4', 'times')).toBe('1 x 10^4')
    expect(dropUnit('10000x', 'cm')).toBe('10000x')
  })
  it('a power that was not worked out is a note about writing, right or wrong', () => {
    const part: Part = { ...base, kind: 'exact', answer: '10000', traps: [] }
    for (const text of ['10^4', '10^3', '10⁴', '10^(4)', '2^5']) expect(gradePart(part, { a: text }), text).toMatchObject({ verdict: 'invalid', message: expect.stringMatching(/power/) })
  })
})

describe('an angle with every digit a calculator shows', () => {
  const angle = (answer: string, unit: 'deg' | 'rad'): Part => ({ ...base, kind: 'exact', answer, angle: unit, oneTurn: true, traps: [] })
  it('is read and answered, however many places it has', () => {
    // The difference from the answer has no exact fraction in whole numbers this size.
    for (const text of ['2.617993877991494', '-7.500000000000007', '2.61799387799', '1.0471975511965976']) {
      expect(gradePart(angle('5π/6', 'rad'), { a: text }).verdict, text).toMatch(/invalid|wrong/)
      expect(gradePart(angle('150', 'deg'), { a: text }).verdict, text).toMatch(/invalid|wrong/)
    }
    expect(gradePart(angle('5π/6', 'rad'), { a: '2.61799387799' })).toMatchObject({ verdict: 'invalid' })
    expect(gradePart(angle('150', 'deg'), { a: '2.61799387799' })).toMatchObject({ verdict: 'invalid' })
  })
})
