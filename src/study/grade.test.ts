import { describe, expect, it } from 'vitest'
import { mulberry32 } from '@/content/rng'
import { allStarterDecks } from './starterDecks'
import { gradeStudyAnswer, normalizeStudyAnswer, pickTestCards, studyAnswersMatch, testAnswerSide } from './grade'

describe('a typed answer', () => {
  it.each([
    ['power house', 'power house', true],
    ['  POWER   house ', 'power house', true],
    ['Power\nHouse', 'power house', true],
    ['power\thouse', 'power house', true],
    ['  power   house  ', 'POWER house', true],
    ['nope', 'power house', false],
    ['', 'power house', false],
    ['Power House', 'power  house', true],
  ])('%j matches %j: %s', (given, expected, right) => {
    expect(studyAnswersMatch(given, expected)).toBe(right)
  })

  it('trims, collapses inner whitespace and ignores case', () => {
    expect(normalizeStudyAnswer('  A \n B\tC  ')).toBe('a b c')
  })

  it.each([
    ['sine and cosecant only.', 'Sine and cosecant only', 'closing punctuation'],
    ['pauli exclusion principle', 'The Pauli exclusion principle', 'a leading article'],
    ['wavelength', 'Wavelength (λ)', 'a bracketed aside left off'],
    ['wavelength (λ)', 'Wavelength (λ)', 'a bracketed aside typed'],
    ['wave particle duality', 'Wave-particle duality', 'a hyphen inside a word'],
    ['hunds rule', "Hund's rule", 'an apostrophe'],
  ])('%j is right for %j (%s)', (given, expected) => {
    expect(gradeStudyAnswer(given, expected)).toBe('right')
  })

  it.each([
    ['mitochondira', 'mitochondria'],
    ['powerhouse', 'power house'],
    ['heisenburg uncertainty principle', 'Heisenberg uncertainty principle'],
    ['ionic bonds', 'Ionic bond'],
  ])('%j is close for %j: it counts, and she is shown the spelling', (given, expected) => {
    expect(gradeStudyAnswer(given, expected)).toBe('close')
    expect(studyAnswersMatch(given, expected)).toBe(true)
  })

  it.each([
    ['1', '-1', 'a sign'],
    ['1/2', '√3/2', 'a different value'],
    ['3/2', '√3/2', 'a dropped root'],
    ['sin 20', 'sin 2θ', 'a formula one character off'],
    ['anion', 'cation', 'a different short word'],
    ['meiosis', 'mitosis', 'two letters off in a short word'],
    ['cos', 'sin', 'a short word'],
    ['()', 'Wavelength (λ)', 'nothing but brackets'],
  ])('%j is wrong for %j (%s)', (given, expected) => {
    expect(gradeStudyAnswer(given, expected)).toBe('wrong')
  })

  it('she types the shorter side of the cards; a tie is the term', () => {
    expect(testAnswerSide([{ term: 'Photon', definition: 'A particle of light that carries one quantum of energy.' }])).toBe('term')
    expect(testAnswerSide([{ term: 'sin 30° (π/6)', definition: '1/2' }])).toBe('definition')
    expect(testAnswerSide([{ term: 't1', definition: 'd1' }])).toBe('term')
    expect(testAnswerSide([])).toBe('term')
  })

  it('a bigger set is 10 cards; a smaller set is the whole set', () => {
    const dozen = Array.from({ length: 12 }, (_, i) => i)
    const picked = pickTestCards(dozen, mulberry32(1))
    expect(picked).toHaveLength(10)
    expect(new Set(picked).size).toBe(10)
    expect(picked.every((n) => dozen.includes(n))).toBe(true)
    expect(pickTestCards([1, 2, 3], () => 0).slice().sort()).toEqual([1, 2, 3])
    expect(pickTestCards([], () => 0)).toEqual([])
  })
})

describe('an answer typed on a plain keyboard', () => {
  it.each([
    ['NH₄⁺', 'NH4+', 'NH4^+', 'nh4+', 'NH_4^+', 'NH4 +', 'NH₄+'],
    ['SO₄²⁻', 'SO4^2-', 'SO42-', 'SO4 2-', 'SO4^(2-)', 'SO4^{2-}', 'SO4-2', 'so4^-2', 'SO₄2−'],
    ['Ca²⁺', 'Ca2+', 'Ca^2+', 'Ca+2', 'Ca++'],
    ['CO₂', 'CO2', 'co2'],
    ['(NH₄)₂S', '(NH4)2S'],
    ['1s² 2s² 2p⁴', '1s2 2s2 2p4', '1s^2 2s^2 2p^4', '1s²2s²2p⁴', '1s22s22p4'],
    ['[Ar] 4s² 3d⁶', '[ar]4s2 3d6', '[Ar] 3d6 4s2', '[Ar]4s^23d^6'],
    ['√2/2', 'sqrt(2)/2', '√(2)/2', 'sqrt2/2', '(√2)/2', '√2 / 2'],
    ['3π/2', '3pi/2', '3 pi / 2', '3*pi/2', '(3/2)π', '3/2 pi', '3Π/2'],
    ['π/4', 'pi/4', 'Pi / 4', '1/4 pi'],
    ['1/2', '1 / 2', '½', '1÷2', '1/2.'],
    ['0.5', '.5'],
    ['-1', '−1', '–1', '- 1'],
    ['x⁰', 'x^0', 'x**0'],
    ['x⁻ⁿ', 'x^-n', 'x^(-n)'],
    ['x^(1/n)', 'x^(1/n)', 'x ^ (1/n)'],
    ['logₐ(xy)', 'log_a(xy)', 'log_a (xy)', 'loga(xy)'],
    ['log₂ 8', 'log_2 8', 'log2(8)', 'log_2(8)'],
    ['logₐ x + logₐ y', 'log_a(x) + log_a(y)'],
    ['2 sin θ cos θ', '2sin(θ)cos(θ)', '2 sin theta cos theta', '2·sinθ·cosθ'],
    ['λ', 'lambda'],
    ['Δ', 'delta'],
    ['θ', 'theta'],
    ['lambda', 'λ'],
    ['∞', 'infinity', 'inf'],
    ['-∞', 'negative infinity', '-infinity', 'minus infinity'],
    ['c = λν', 'c=λν', 'c = lambda nu', 'c = λ·ν'],
    ['360°', '360 degrees', '360 deg', '360º'],
    ['3.00 × 10⁸', '3.00*10^8', '3.00 x 10^8'],
    ['x ≥ 2', 'x>=2', 'x => 2'],
    ['(2, 3)', '(2,3)', '( 2 , 3 )'],
    ['1,200', '1200'],
    ['1 1/2', '1½', '1 1/2'],
    ["f'(x)", "f’(x)"],
    ['iron(III) chloride', 'iron (III) chloride', 'Iron(iii) Chloride'],
  ])('%s', (expected, ...given) => {
    for (const g of given) expect(gradeStudyAnswer(g, expected), g).toBe('right')
  })

  it.each([
    ['NH₄⁺', 'NH4', 'NH4-', 'NH3+', 'NH4^2+'],
    ['SO₄²⁻', 'SO3^2-', 'SO4^2+', 'SO4-', 'SO4^3-', 'SO4'],
    ['NO₂⁻', 'NO-2', 'NO2', 'NO3-'],
    ['Ca²⁺', 'Ca^2-', 'Ca', 'Ca+', 'Ca2'],
    ['1s² 2s² 2p⁴', '1s2 2s2 2p6', '1s2 2s2', '1s2 2s4 2p2'],
    ['√2/2', '2/2', 'sqrt(2)', '√3/2', '-√2/2', 'sqrt(2/2)', '2√2'],
    ['3π/2', '3/2', '2pi/3', '3pi2', '-3pi/2', '3/(2pi)'],
    ['1/2', '12', '2/1', '1 2', '1/2x', '1/20'],
    ['1 1/2', '11/2', '1/2'],
    ['x²', 'x2', 'x_2', '2x', 'x^3'],
    ['x₁', 'x^1', 'x²'],
    ['x^(a+b)', 'x^a+b', 'x^(a-b)', 'x^(ab)'],
    ['log₂ 8', 'log 28', 'log 8', 'log_8 2'],
    ['2·3', '23'],
    ['λ', 'l', 'delta', 'lamb'],
    ['-∞', 'infinity', 'positive infinity'],
    ['∞', 'negative infinity'],
    ['n!', 'n'],
    ["f'(x)", 'f(x)', "f''(x)"],
    ['x-y', 'x y', 'xy', 'x+y'],
    ['sin(A + B)', 'sin', 'sin A', 'sin A + B'],
    ['2 (x + 3)', '2'],
    ['a sin x', 'sin x'],
    ['iron (III) chloride', 'iron chloride', 'iron(II) chloride'],
    ['copper (I)', 'copper'],
    ['HCl (aq)', 'HCl'],
    ['360°', '360'],
  ])('%s is not anything else', (expected, ...given) => {
    for (const g of given) expect(gradeStudyAnswer(g, expected), g).toBe('wrong')
  })
})

describe('the note on a card', () => {
  it.each([
    ['logₐ(xy) - product rule', 'logₐ(xy)'],
    ['logₐ(xy) – product rule', 'log_a(xy)'],
    ['0, because a⁰ = 1', '0'],
    ['x > 0: only positive numbers have logs', 'x>0'],
    ['x - the log undoes the exponential', 'x'],
    ['x = logₐ y - a logarithm is an exponent', 'x = log_a y'],
    ['Undefined - aˣ is never 0', 'undefined'],
    ['±√((1 - cos θ)/2), sign from the quadrant of θ/2', '+-sqrt((1-cos(theta))/2)'],
    ['-sin θ (sine is odd)', '-sin(θ)'],
    ['1 (for x ≠ 0)', '1'],
    ['360° (2π)', '360°'],
    ['360° (2π)', '2pi'],
    ['ln x / ln a (or log x / log a)', 'log(x)/log(a)'],
    ['csc θ (reciprocal identity)', 'csc theta'],
    ['sin(90° - θ) (cofunction)', 'sin(90° - θ)'],
    ['Consecutive (same-side) interior angles', 'consecutive interior angles'],
  ])('%s takes %s', (expected, given) => {
    expect(gradeStudyAnswer(given, expected)).toBe('right')
  })

  it.each([
    ['cos²θ - sin²θ', 'cos²θ'],
    ['x - 3', 'x'],
    ['work = force - friction loss', 'work = force'],
    ['Pythagorean identity, tan form', 'Pythagorean identity'],
    ['s, p, d, f: how many orbitals', 's, p, d, f'],
    ['s, p, d, f: how many orbitals', 's'],
    ['logₐ(xy) - product rule', 'product rule'],
    ['C₂H₃O₂⁻ (also called ethanoate)', 'ethanoate'],
    ['1914 - 1918', '1914'],
  ])('%s does not take %s', (expected, given) => {
    expect(gradeStudyAnswer(given, expected)).toBe('wrong')
  })
})

describe('a slip in the spelling, or another word', () => {
  it.each([
    ['Nitrate', 'nitrite nitride nitrogen nitrete'],
    ['Sulfate', 'sulfite sulfide'],
    ['Sulfite', 'sulfate sulfide'],
    ['Chlorate', 'chlorite chloride'],
    ['Phosphate', 'phosphite phosphide'],
    ['Ammonium', 'ammonia'],
    ['Alkane', 'alkene alkyne'],
    ['Complementary angles', 'supplementary angles'],
    ['Alternate interior angles theorem', 'alternate exterior angles theorem'],
    ['Sine and cosecant only', 'sine and secant only;cosine and cosecant only'],
    ['Converse of the Pythagorean theorem', 'inverse of the Pythagorean theorem'],
    ['Sulfur dioxide', 'sulfur trioxide'],
    ['Nitrous acid', 'nitric acid'],
    ['AA similarity', 'SA similarity;AAS similarity'],
    ['Absolute maximum', 'absolute minimum'],
    ['Congruent', 'incongruent'],
    ['Polyatomic cation', 'polyatomic anion'],
  ])('%s is not %s', (expected, given) => {
    for (const g of given.includes(';') || expected.includes(' ') ? given.split(';') : given.split(' ')) expect(gradeStudyAnswer(g, expected), g).toBe('wrong')
  })

  it.each([
    ['Nitrate', 'nitrat'],
    ['Alternate interior angles theorem', 'alternate intereor angles theorm'],
    ['Complementary angles', 'complimentary angles'],
    ['Supplementary angles', 'suplementary angles'],
    ['Indefinite', 'indefinate'],
    ['Interior', 'nterior'],
    ['Isosceles triangle', 'isoceles triangle'],
    ['Hypotenuse', 'hypotenus'],
    ['The Pauli exclusion principle', 'pauli exclusion princaple'],
  ])('%s takes %s, and shows the spelling', (expected, given) => {
    expect(gradeStudyAnswer(given, expected)).toBe('close')
  })

  it('a word that is another answer of the set, or as near to one, is no slip', () => {
    expect(gradeStudyAnswer('conduction', 'convection')).toBe('wrong')
    expect(gradeStudyAnswer('prophase', 'Anaphase', ['Anaphase', 'Prophase'])).toBe('wrong')
    expect(gradeStudyAnswer('plasmid', 'Plastid')).toBe('close')
    expect(gradeStudyAnswer('plasmid', 'Plastid', ['Plastid', 'Plasmid'])).toBe('wrong')
    expect(gradeStudyAnswer('plastd', 'Plastid', ['Plastid', 'Plasmid'])).toBe('close')
  })
})

describe('the starter decks', () => {
  it.each(allStarterDecks().map((d) => [d.id, d] as const))('%s: every card takes its own answer and no other card’s', (_, deck) => {
    const side = testAnswerSide(deck.cards)
    const answers = deck.cards.map((c) => c[side])
    const bad: string[] = []
    answers.forEach((expected) => {
      if (gradeStudyAnswer(expected, expected, answers) !== 'right') bad.push(`${expected} refused`)
      for (const other of answers) {
        if (other === expected || gradeStudyAnswer(other, expected, answers) === 'wrong') continue
        bad.push(`${expected} takes ${other}`)
      }
    })
    expect(bad).toEqual([])
  })
})
