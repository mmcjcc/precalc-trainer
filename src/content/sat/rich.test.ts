import { describe, expect, it } from 'vitest'
import { choiceValue, parseRich, plainToRich, richToPlain, sameTextKey, tallFractions, texToPlain } from './rich'

describe('parseRich', () => {
  it('reads math, underline, italics, the gap and a dollar sign', () => {
    expect(parseRich('It cost {$}5. {u}Solve $x^2 = 4${/u} in {i}Mules and Men{/i}: {blank}')).toEqual({
      parts: [
        { kind: 'text', text: 'It cost $5. ' },
        { kind: 'text', text: 'Solve ', u: true },
        { kind: 'math', tex: 'x^2 = 4', u: true },
        { kind: 'text', text: ' in ' },
        { kind: 'text', text: 'Mules and Men', i: true },
        { kind: 'text', text: ': ' },
        { kind: 'blank' },
      ],
      problems: [],
    })
  })

  it('says what is wrong', () => {
    expect(parseRich('costs $5').problems[0]).toMatch(/no partner.*\{\$\}/)
    expect(parseRich('{b}bold{/b}').problems[0]).toMatch(/unknown markup/)
    expect(parseRich('{u}open').problems).toEqual(['{u} is never closed'])
    expect(parseRich('shut{/i}').problems[0]).toMatch(/closes nothing/)
    expect(parseRich('$\\frac{1}{2}$ and $50\\$$').problems).toEqual([])
  })

  it('takes any plain text', () => {
    expect(richToPlain(plainToRich('a $5 {fee}'))).toBe('a $5 fee')
  })
})

describe('plain text', () => {
  it('reads TeX as a line', () => {
    const lines: [string, string][] = [
      ['3x^2 - 5x + 2', '3x² − 5x + 2'],
      ['\\frac{7}{2}', '7/2'],
      ['-\\frac{3}{2}x + 1', '−(3/2)x + 1'],
      ['\\frac{x + 1}{2}', '(x + 1)/2'],
      ['81\\sqrt{3}', '81√3'],
      ['\\frac{7}{2}\\pi', '(7/2)π'],
      ['6 \\cdot 2 \\ne 4', '6 · 2 ≠ 4'],
      ['30^\\circ', '30°'],
      ['300(1.12)^t', '300(1.12)ᵗ'],
      ['x \\le 5', 'x ≤ 5'],
      ['2^{t/5}', '2^(t/5)'],
      ['1{,}200', '1,200'],
      ['\\sqrt[3]{x^2}', '∛(x²)'],
      ['\\sqrt[5]{x^8y^{12}}', '⁵√(x⁸y¹²)'],
      ['3\\frac{1}{2}', '3 1/2'],
      ['\\sqrt{x^2} + \\sqrt{12}', '√(x²) + √12'],
    ]
    for (const [tex, plain] of lines) expect(texToPlain(tex)).toBe(plain)
  })

  it('compares two choices without their spaces and minus signs', () => {
    expect(sameTextKey('$x - 5$')).toBe(sameTextKey('x −5'))
    expect(sameTextKey('its  own')).toBe(sameTextKey('its own '))
    expect(sameTextKey('every day')).not.toBe(sameTextKey('everyday'))
  })

  it('finds the number in a choice', () => {
    const values: [string, number | null][] = [
      ['$-5$', -5],
      ['−5', -5],
      ['$\\frac{7}{2}$', 3.5],
      ['{$}1,200', 1200],
      ['{$}12.50', 12.5],
      ['$684\\pi$', 684 * Math.PI],
      ['$\\frac{7}{2}\\pi$', 3.5 * Math.PI],
      ['$81\\sqrt{3}$', 81 * Math.sqrt(3)],
      ['40%', 40],
      ['16 square inches', 16],
      ['$x = 3$', null],
      ['$3x$', null],
      ['never', null],
    ]
    for (const [text, value] of values) {
      if (value === null) expect(choiceValue(text), text).toBeNull()
      else expect(choiceValue(text), text).toBeCloseTo(value, 9)
    }
  })
})

describe('tallFractions', () => {
  it.each([
    [String.raw`\frac{20}{29}`, String.raw`\dfrac{20}{29}`],
    [String.raw`y = -\frac{3}{4}x + 8`, String.raw`y = -\dfrac{3}{4}x + 8`],
    [String.raw`x^{\frac{1}{2}} + \sqrt{\frac{1}{4}}`, String.raw`x^{\frac{1}{2}} + \sqrt{\frac{1}{4}}`],
    [String.raw`x^\frac{1}{2}`, String.raw`x^\frac{1}{2}`],
    [String.raw`\frac{\frac{1}{2}}{3} \{`, String.raw`\dfrac{\frac{1}{2}}{3} \{`],
    [String.raw`\dfrac{1}{2}`, String.raw`\dfrac{1}{2}`],
  ])('%s', (tex, want) => {
    expect(tallFractions(tex)).toBe(want)
  })
})
