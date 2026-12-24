import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { parseInterval, rat, ratToLatex, setToLatex } from '.'

describe('fractions as TeX', () => {
  it('writes \\frac, with the sign in front', () => {
    expect(ratToLatex(rat(-7, 4))).toBe('-\\frac{7}{4}')
    expect(ratToLatex(rat(3, 2))).toBe('\\frac{3}{2}')
    expect(ratToLatex(rat(-6, 2))).toBe('-3')
  })

  // The live preview under the answer boxes (components/FinalAnswerCard.tsx) shows these.
  it.each(['(-7/4, 2]', '(-inf, -1/3) U [5/2, inf)'])('the preview of %s is a formula KaTeX can read', (text) => {
    const parsed = parseInterval(text)
    if (!parsed.ok) throw new Error(`${text} should parse`)
    for (const form of ['interval', 'builder'] as const) {
      const tex = setToLatex(parsed.set, form)
      expect(tex).toContain('\\frac{')
      expect(() => katex.renderToString(tex, { throwOnError: true })).not.toThrow()
    }
  })
})
