// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { proseMath } from './proseMath'

afterEach(cleanup)

const html = (text: string) => render(<p>{proseMath(text)}</p>).container.querySelector('p')!

describe('proseMath', () => {
  it.each([
    ['A = A₀(1/2)^(t/h), h the half-life', 'sup', ['t/h'], 'A = A₀(1/2)^(t/h), h the half-life'],
    ['log_b A = C means A = b^C', 'sub', ['b'], 'log_b A = C means A = b^C'],
    ['A = Pe^(r/100 · t)', 'sup', ['r/100 · t'], 'A = Pe^(r/100 · t)'],
    ['(1/2)^(ln(5)/2) and e^0.5', 'sup', ['ln(5)/2', '0.5'], '(1/2)^(ln(5)/2) and e^0.5'],
    ['log_(1/2)(8) = −3', 'sub', ['1/2'], 'log_(1/2)(8) = −3'],
    ['m_A ÷ M_A × p ÷ a × M_P, then ENTER', 'sub', ['A', 'A', 'P'], 'm_A ÷ M_A × p ÷ a × M_P, then ENTER'],
  ])('%s', (typed, tag, parts, copied) => {
    const p = html(typed)
    // The part itself, without the typed signs that stay for a screen reader.
    const shown = [...p.querySelectorAll(tag)].map((el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(''))
    expect(shown).toEqual(parts)
    expect(p.textContent).toBe(copied)
  })

  it('keeps one string where characters do', () => {
    for (const text of ['x^2 − 6x + 13', 'no math here', '(-inf, 3]', 'It costs $5^2.', 'Type log_2(8).', 'Use ^ for powers: 2^(1/2).'])
      expect(html(text).children).toHaveLength(0)
    expect(html('a^2 − b^2 = (a + b)(a − b)').textContent).toBe('a² − b² = (a + b)(a − b)')
  })
})
