import { describe, expect, it } from 'vitest'
import { readMath } from './powers'

describe('readMath', () => {
  it.each([
    ['x^2 − 6x + 13', 'x² − 6x + 13'],
    ['3x^12y', '3x¹²y'],
    ['i^(−3) = 1/i^3', 'i⁻³ = 1/i³'],
    ['2^(x + 1) and e^x', '2ˣ⁺¹ and eˣ'],
    ['f^(-1)(x)', 'f⁻¹(x)'],
    ['A = Pe^(rt)', 'A = Peʳᵗ'],
    ['(x + 2)^2(x − 2)', '(x + 2)²(x − 2)'],
    ['A = P(1 + r/n)^(nt)', 'A = P(1 + r/n)ⁿᵗ'],
    ['Ca^2+ and Cl^-, not Ca^2', 'Ca²⁺ and Cl⁻, not Ca²'],
    ['(-inf, 2] {x | x <= 2}', '(−∞, 2] {x | x ≤ 2}'],
    ['increasing (-2, 0) U (3, inf)', 'increasing (−2, 0) ∪ (3, ∞)'],
    ['a < E <= b', 'a < E ≤ b'],
    ['abs(2x + 3) >= 0, abs(x) - 2', '|2x + 3| ≥ 0, |x| − 2'],
    ['a/(x - h) + k at x = -2', 'a/(x − h) + k at x = −2'],
    ['x(y − 2) = xy - 2x', 'x(y − 2) = xy − 2x'],
    ['sqrt(x + 1) and cbrt(-8)', '√(x + 1) and ∛(−8)'],
  ])('%s reads %s', (typed, read) => {
    expect(readMath(typed)).toBe(read)
  })

  it('leaves an exponent it cannot raise, and text without one', () => {
    for (const text of ['x^(1/2)', 'e^0.5', '2^(0.5t)', 'x^sin(x)', 'no powers here', '6^']) expect(readMath(text)).toBe(text)
  })

  it('leaves words, ranges and sentences about typing', () => {
    for (const text of ['Units 9 to 12 - geometry', 'a set-builder form', 'pages 2-5', 'You typed x^2 - 3.', 'Use ^ for powers: x^2.', 'an information box', 'U is a set'])
      expect(readMath(text)).toBe(text)
  })
})
