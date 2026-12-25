import { describe, expect, it } from 'vitest'
import { cutAtSign, cutUnit, dropFinalStop, isAnswerName, mixedNumberAt } from './typed'

describe('what she types around an answer', () => {
  it('drops one final full stop, and never the dots of "and so on"', () => {
    expect(['√29.', ' 3 . ', '49.4°.', '[1, 5].', '3.', '±2, ...', '.', '0.5'].map(dropFinalStop)).toEqual(['√29', '3', '49.4°', '[1, 5]', '3', '±2, ...', '.', '0.5'])
  })

  it('knows the name of an answer from something that changes its value', () => {
    for (const name of ['x', 'θ', 'x1', 'x_1', 'B₁', '∠C', 'm∠ABC', 'm<C', 'angle C', 'side a', 'Arc length', 'the area', 'T(8)', 'theta', 'Third side']) expect(isAnswerName(name), name).toBe(true)
    for (const other of ['2x', '-x', 'x²', 'x^2', '1/x', 'x/2', 'twice x', 'not x', 'x(3)', 'a + b', 'half the area', '3', 'x !', '']) expect(isAnswerName(other), other).toBe(false)
  })

  it('cuts at a sign, at "is" and at a colon after a name', () => {
    expect(cutAtSign('A ≈ 42.9')).toEqual(['A', '42.9'])
    expect(cutAtSign('A = ≈ 42.9')).toEqual(['A', '42.9'])
    expect(cutAtSign('y is 3')).toEqual(['y', '3'])
    expect(cutAtSign('Area: 194')).toEqual(['Area', '194'])
    expect(cutAtSign('3:4')).toEqual(['3:4'])
    expect(cutAtSign('x = 3 = y')).toHaveLength(3)
  })

  it('drops the unit of the answer in every spelling, and reports another one', () => {
    for (const t of ['194 ft²', '194 ft^2', '194 ft2', '194 sq ft', '194 sq. ft.', '194 square feet', '194feet²', '194 ft squared']) expect(cutUnit(t, ['ft²']), t).toEqual({ text: '194', wrongUnit: null })
    for (const t of ['194 ft', '194 cm²', '194 square inches', '194 units']) expect(cutUnit(t, ['ft²']).wrongUnit, t).toBe(t.slice(4))
    expect(cutUnit('4π units', ['units']).text).toBe('4π')
    expect(cutUnit('85.5 degrees Fahrenheit', ['°F', 'degrees']).text).toBe('85.5')
    // Not a unit: the readers say what they think of it.
    for (const t of ['59°', '59 degrees', '5π', '3 right', '4 1/2', '√29']) expect(cutUnit(t, []), t).toEqual({ text: t, wrongUnit: null })
  })

  it('reads a mixed number only where nothing else is meant', () => {
    expect(mixedNumberAt('4 1/2', 0)).toMatchObject({ whole: 4, top: 1, bottom: 2 })
    expect(mixedNumberAt('-1 2/3 π', 1)).toMatchObject({ whole: 1, top: 2, bottom: 3 })
    for (const [t, at] of [['4 3/2', 0], ['√3 1/2', 1], ['1/2 1/2', 2], ['2^3 1/2', 2], ['4 1/2.5', 0], ['2.5 1/2', 2]] as const) expect(mixedNumberAt(t, at), t).toBeNull()
  })
})
