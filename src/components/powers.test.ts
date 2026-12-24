import { describe, expect, it } from 'vitest'
import { raisePowers } from './powers'

describe('raisePowers', () => {
  it.each([
    ['x^2 − 6x + 13', 'x² − 6x + 13'],
    ['3x^12y', '3x¹²y'],
    ['i^(−3) = 1/i^3', 'i⁻³ = 1/i³'],
    ['2^(x + 1) and e^x', '2ˣ⁺¹ and eˣ'],
    ['f^(-1)(x)', 'f⁻¹(x)'],
    ['A = Pe^(rt)', 'A = Peʳᵗ'],
    ['(x + 2)^2(x − 2)', '(x + 2)²(x − 2)'],
  ])('%s reads %s', (typed, read) => {
    expect(raisePowers(typed)).toBe(read)
  })

  it('leaves an exponent it cannot raise, and text without one', () => {
    for (const text of ['x^(1/2)', 'e^0.5', '2^(0.5t)', 'x^sin(x)', 'no powers here', '6^']) expect(raisePowers(text)).toBe(text)
  })
})
