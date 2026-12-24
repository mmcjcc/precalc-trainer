import { describe, expect, it } from 'vitest'
import { makeRng } from '../../rng'
import { coef, dec, isWhole, lin, mathTemplate, money, num, paren, point, quad, range, rat, say, sayDec, terms } from './kit'

describe('numbers and formulas', () => {
  it('writes TeX', () => {
    expect(num(rat(-7, 2))).toBe('-\\frac{7}{2}')
    expect(dec(rat(135, 4))).toBe('33.75')
    expect(dec(rat(1, 3))).toBe('\\frac{1}{3}')
    expect(paren(-3)).toBe('(-3)')
    expect([coef(1, 'x'), coef(-1, 'x'), coef(rat(3, 2), 'x')]).toEqual(['x', '-x', '\\frac{3}{2}x'])
    expect(quad(3, -5, 2)).toBe('3x^2 - 5x + 2')
    expect(lin(-1, 0)).toBe('-x')
    expect(terms([0, 'x'], [-2, 'y'], [rat(1, 2), ''])).toBe('-2y + \\frac{1}{2}')
    expect(terms([0, 'x'])).toBe('0')
    expect(point(-3, 4)).toBe('(-3, 4)')
  })

  it('writes sentences', () => {
    expect([say(-5), say(1200), say(1200, { commas: true }), say(rat(-1, 2)), sayDec(rat(-1, 2))]).toEqual(['−5', '1200', '1,200', '$-\\frac{1}{2}$', '−0.5'])
    expect([money(16), money(rat(25, 2)), money(12500)]).toEqual(['{$}16', '{$}12.50', '{$}12,500'])
    expect(range(2, 8, 3)).toEqual([2, 5, 8])
    expect(isWhole(rat(6, 3))).toBe(true)
  })
})

describe('mathTemplate', () => {
  const wrong = (value: number) => ({ value, slip: 'st_other_question', why: 'No.' })
  const t = mathTemplate({
    id: 'st.x',
    version: 1,
    title: 'x',
    level: 1,
    space: { n: range(10, 60) },
    first: { n: 10 },
    // One below the answer and four above: always the smallest or the second, unless the place is drawn first.
    build: ({ n }) => ({ question: `${n}?`, answer: n, pool: [n - 1, n + 1, n + 2, n + 3, n, n + 1].map(wrong), solution: ['a', 'b'] }),
  })

  it('draws the place of the right answer first, so it is not always the same', () => {
    const places = [0, 0, 0, 0]
    for (let seed = 1; seed <= 300; seed++) {
      const d = t.make(makeRng(seed), 1, 'mc', 'practice')
      if (d.format !== 'mc') throw new Error('mc')
      const values = d.wrong.map((w) => Number(w.text.replace(/\$/g, '')))
      const right = Number(d.right.text.replace(/\$/g, ''))
      expect(new Set([...values, right]).size).toBe(4)
      places[values.filter((v) => v < right).length]! += 1
    }
    expect(places[0]).toBeGreaterThan(100)
    expect(places[1]).toBeGreaterThan(100)
  })

  it('makes the typed form with up to four traps she can type', () => {
    const d = t.make(makeRng(3), 1, 'typed', 'practice')
    if (d.format !== 'typed') throw new Error('typed')
    expect(d.accept).toHaveLength(1)
    expect(d.traps).toHaveLength(4)
    const big = mathTemplate({ id: 'st.y', version: 1, title: 'y', level: 1, space: { n: [1] }, first: { n: 1 }, build: () => ({ question: '?', answer: 7, pool: [wrong(8), wrong(126000), wrong(7)], solution: ['a', 'b'] }) })
    const e = big.make(makeRng(1), 1, 'typed', 'practice')
    expect(e.format === 'typed' && e.traps.map((x) => x.value)).toEqual(['8'])
  })

  it('redraws what breaks a rule, falls back to `first`, and says so when that fails too', () => {
    const picky = mathTemplate({ id: 'st.z', version: 1, title: 'z', level: 1, space: { n: range(1, 50) }, first: { n: 99 }, build: ({ n }) => (n === 99 ? { question: '99?', answer: 9, pool: [1, 2, 3].map(wrong), solution: ['a', 'b'] } : null) })
    expect(picky.make(makeRng(1), 1, 'mc', 'practice').question).toBe('99?')
    const never = mathTemplate({ id: 'st.n', version: 1, title: 'n', level: 1, space: { n: [1] }, first: { n: 1 }, build: () => null })
    expect(() => never.make(makeRng(1), 1, 'mc', 'practice')).toThrow(/st\.n: the parameters in `first`/)
  })
})
