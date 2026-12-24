/** The value beside a row of plain numbers: the calculator half of the grapher. */
import { describe, expect, it } from 'vitest'
import { valueText } from './format'
import { buildModel } from './model'

const values = (...texts: string[]) => {
  const model = buildModel(texts.map((text, i) => ({ id: `r${i}`, text })))
  return texts.map((_, i) => model.value(i))
}

describe('a row of plain numbers', () => {
  it('has a value; a row with x, y or a slider letter has none', () => {
    expect(values('12*3.5')).toEqual([42])
    expect(values('(7-1)/4')).toEqual([1.5])
    expect(values('x+1')).toEqual([null])
    expect(values('y=42')).toEqual([null])
    expect(values('a+2')).toEqual([null])
    expect(values('')).toEqual([null])
    expect(values('2x*0')).toEqual([null])
  })
  it('works out one of her own functions at a number', () => {
    expect(values('f(x)=x^2+1', 'f(3)')[1]).toBe(10)
  })
  it('has none where there is no number', () => {
    expect(values('1/0')).toEqual([null])
    expect(values('sqrt(-1)')).toEqual([null])
  })
})

it.each([
  [42, '= 42'],
  [-1.5, '= −1.5'],
  [0, '= 0'],
  [0.1 + 0.2, '= 0.3'],
  [1 / 3, '≈ 0.3333333333'],
  [Math.sin(Math.PI), '≈ 0'],
])('%s reads %s', (v, text) => expect(valueText(v)).toBe(text))
