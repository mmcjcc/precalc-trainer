import { describe, expect, it } from 'vitest'
import { mathPieces } from './mathText'
import { keepPairs, keepUnits, ties, type TieInput } from './tie'

const of = (s: string): TieInput[] => mathPieces(s).map((p) => (p.tex ? { tex: p.text, text: '' } : { tex: null, text: p.text }))

/** What is kept together, in ‹ ›. */
const shown = (s: string) => {
  const parts = of(s)
  return ties(parts)
    .map((t, i) => {
      const tex = parts[i]!.tex
      if (tex === null) return t.text
      return t.lead || t.tail ? `‹${t.lead}${tex}${t.tail}›` : tex
    })
    .join('')
}

describe('ties: marks that stay on the line of their formula', () => {
  it.each([
    ['days since planting ($x$) and height ($y$).', 'days since planting ‹(x)› and height ‹(y).›'],
    ['What $y$-value is there for $x = 3$?', 'What ‹y-value› is there for ‹x = 3?›'],
    ['the $x$-axis, then $a$, $b$ and $c$', 'the ‹x-axis,› then ‹a,› b and c'],
    ['no marks: $x$ and $y$ here', 'no marks: x and y here'],
    ['$a$,$b$', '‹a,›b'],
  ])('%s', (text, want) => {
    expect(shown(text)).toBe(want)
  })

  it('leaves a long formula free to break, and loses no character', () => {
    const long = 'so ($y = \\frac{3}{4}x + 12x^2 - 7x + 100000$).'
    expect(ties(of(long)).every((t) => t.lead === '' && t.tail === '')).toBe(true)
    for (const s of [long, 'planting ($x$), then "$y$"-shaped (or $z$)!', '$x$', '($x$)($y$)']) {
      const parts = of(s)
      const text = ties(parts)
        .map((t, i) => (parts[i]!.tex === null ? t.text : `${t.lead}$${parts[i]!.tex}$${t.tail}`))
        .join('')
      expect(text).toBe(s)
    }
  })

  it('does not tie an underlined formula to plain words', () => {
    const parts: TieInput[] = [
      { tex: null, text: '(', look: '' },
      { tex: 'x', text: '', look: 'u' },
      { tex: null, text: ')', look: '' },
    ]
    expect(ties(parts).map((t) => t.text)).toEqual(['(', '', ')'])
  })
})

describe('a number and its unit', () => {
  it.each([
    ['A pump moves $1.75$ L/min. It', 'A pump moves ‹1.75 L/min.› It'],
    ['holds $793$ mg of a medicine', 'holds ‹793 mg› of a medicine'],
    ['about $3.0 \\times 10^{5}$ km away', 'about ‹3.0 \\times 10^{5} km› away'],
    ['takes $2$ tablets', 'takes 2 tablets'],
    ['the side $x$ m long', 'the side x m long'],
  ])('drawn as a formula: %s', (text, want) => {
    expect(shown(text)).toBe(want)
  })

  it.each([
    ['at 1.87 atm and 28 °C. Later', 'at 1.87~atm and 28~°C. Later'],
    ['0.112 mol of carbon dioxide weighs 4.93 g.', '0.112~mol of carbon dioxide weighs 4.93~g.'],
    ['8.31 J/(mol·K) or 207.2 g/mol', '8.31~J/(mol·K) or 207.2~g/mol'],
    ['Make 3 groups of 12 hats, 2 kinds each', 'Make 3 groups of 12 hats, 2 kinds each'],
  ])('%s', (text, want) => {
    expect(keepUnits(text).replace(/\u00a0/g, '~')).toBe(want)
  })
})

describe('short intervals and points', () => {
  it.each([
    ['Domain: (−∞, −2) ∪ (−2, 0) ∪ (5, ∞).', 'Domain: (−∞,~−2) ∪ (−2,~0) ∪ (5,~∞).'],
    ['The hole is (4/3, 11/56), not on the graph.', 'The hole is (4/3,~11/56), not on the graph.'],
    ['[−2, 3/4) and ⟨1, −7⟩', '[−2,~3/4) and ⟨1,~−7⟩'],
    ['a long list (first, second, and third) may break', 'a long list (first, second, and third) may break'],
    ['x = −2, x = 5', 'x = −2, x = 5'],
  ])('%s', (text, want) => {
    expect(keepPairs(text).replace(/\u00a0/g, '~')).toBe(want)
  })
})
