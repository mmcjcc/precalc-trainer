import { describe, expect, it } from 'vitest'
import { dollarsPair, flat, namesChoice, numbersIn, shows, standing, unitOf, valueOf } from './leaks'
import type { Part } from './types'

/** A part with only what the leak checks look at. */
function part(p: Record<string, unknown>): Part {
  return { id: 'a', label: 'L', hint: 'h', nudge: 'n', ruleCard: 'c', reveal: ['r'], wrongNote: 'w', traps: [], ...p } as unknown as Part
}

const exact = (answer: string, more: Record<string, unknown> = {}) => part({ kind: 'exact', answer, ...more })
const values = (s: string) => standing(flat(s)).map((t) => Number(t.value.toPrecision(12)))

it('the zero at the end of an equation is not an answer of 0, a value of zero is', () => {
  const zero = { id: 'a', label: 'A', hint: '', nudge: '', ruleCard: 'c', reveal: [], wrongNote: '', traps: [], kind: 'exact', answer: '0' } as Part
  for (const text of ['ac + bd = 0', 'Solve $x^2 - 9 = 0$.', '$\\vec{u} \\cdot \\vec{v} = 0$']) expect(shows(text, zero), text).toBe(false)
  for (const text of ['x = 0', 'It is 0.', '(3 - 3)/5 = 0', 'so the slope m = 0']) expect(shows(text, zero), text).toBe(true)
})

it('a choice is named without the explanation in brackets', () => {
  const choices = [{ id: 'p', text: 'Perpendicular (orthogonal)' }, { id: 'q', text: 'Parallel' }]
  const part = { id: 'a', label: 'A', hint: '', nudge: '', ruleCard: 'c', reveal: [], wrongNote: '', traps: [], kind: 'choice', answer: 'p', choices } as Part
  expect(shows('They are perpendicular.', part)).toBe(true)
  expect(shows('Are they perpendicular or parallel?', part)).toBe(false)
})

describe('math text as one plain line', () => {
  it.each([
    ['The size is $\\frac{3\\sqrt{11}}{2}$ cm.', 'The size is 3√11/2 cm.'],
    ['$\\frac{x+1}{x-2}$', '(x+1)/(x-2)'],
    ['$\\left\\langle 3, -4 \\right\\rangle$', '⟨3, -4⟩'],
    ['$1{,}024$ and $(1,2)$', '1,024 and (1, 2)'],
    ['$x^{2} + y^{-3}$', 'x^2 + y^(-3)'],
    ['x² − 5', 'x^2 - 5'],
    ['1.51 × 10²⁴', '1.51 × 10^(24)'],
    ['H₂O', 'H2O'],
    ['$\\theta = 40^{\\circ}$', 'θ = 40°'],
    ['$\\mathbf{v} = 3\\mathbf{i} - 4\\mathbf{j}$', 'v = 3i - 4j'],
    ['It costs \\$5.', 'It costs $5.'],
    ['$\\frac{\\sqrt{x+1}}{\\sqrt{2}}$', '(√(x+1))/√2'],
  ])('%s', (text, want) => {
    expect(flat(text)).toBe(want)
  })

  it('reads a matrix as rows', () => {
    expect(numbersIn(flat('$\\begin{bmatrix} 1 & -2 \\\\ 3 & 4 \\end{bmatrix}$')).map((t) => t.value)).toEqual([1, -2, 3, 4])
  })

  it('counts dollar signs, and leaves money alone', () => {
    expect(dollarsPair('$x$ and $y$')).toBe(true)
    expect(dollarsPair('$x and y')).toBe(false)
    expect(dollarsPair('It costs \\$5.')).toBe(true)
  })
})

describe('the numbers that stand on their own', () => {
  it.each<[string, number[]]>([
    ['6√2 and 6', [8.48528137424, 6]],
    ['3x + 2', [2]],
    ['$x^2 + 7$', [7]],
    ['x₁ = 5, H₂O, C6H12', [5]],
    ['x = −5', [-5]],
    ['x − 5', [5]],
    ['⟨3, −4⟩', [3, -4]],
    ['between -3 and 5', [-3, 5]],
    ['12/4 = 3', [3]],
    ['−3/4', [-0.75]],
    ['$\\frac{5\\pi}{6}$', [2.61799387799]],
    ['(−3√11)/2', [-4.97493718553]],
    ['1,024 apples', [1024]],
    ['1.51 × 10²⁴ atoms', [1.51e24]],
    ['10^-3', [0.001]],
    ['1.8 x 10^-5', [1.8e-5]],
    ['40° and 25%', [40, 25]],
    ['6/x', []],
    ['3(x + 7)', [7]],
    ['2^3 = 8', [2, 3, 8]],
    ['It is 6.', [6]],
    ['6.5', [6.5]],
  ])('%s', (text, want) => {
    expect(values(text)).toEqual(want)
  })

  it.each<[string, number | null]>([
    ['-7/3', -7 / 3],
    ['(3√11)/2', (3 * Math.sqrt(11)) / 2],
    ['4π - 8', 4 * Math.PI - 8],
    ['3 + √5', 3 + Math.sqrt(5)],
    ['−2', -2],
    ['0', 0],
    ['1.8e-5', 1.8e-5],
    ['1.51 x 10^24', 1.51e24],
    ['120°', 120],
    ['20.', 20],
    ['3x', null],
    ['3 4', null],
    ['no solution', null],
    ['', null],
  ])('the value of %s', (text, want) => {
    const v = valueOf(text)
    if (want === null) expect(v).toBeNull()
    else expect(v).toBeCloseTo(want, 10)
  })

  it('knows the last place written', () => {
    expect(unitOf('4.50')).toBeCloseTo(0.01, 12)
    expect(unitOf('870')).toBe(1)
    expect(unitOf('1.51 × 10^24')).toBeCloseTo(1e22, -10)
    expect(unitOf('1.8e-5')).toBeCloseTo(1e-6, 15)
  })
})

describe('a number that gives the answer away', () => {
  it.each<[string, Part, boolean]>([
    ['A side of 6 cm.', exact('6'), true],
    ['A side of $6\\sqrt{2}$ cm.', exact('6'), false],
    ['A side of $6\\sqrt{2}$ cm.', exact('6√2'), true],
    ['Half is 0.5.', exact('1/2'), true],
    ['Simplify $\\frac{6}{8}$.', exact('3/4'), false],
    ['The line $y = 3x + 2$.', exact('3'), false],
    ['The line $y = 3x + 2$.', exact('2'), true],
    ['It is −5.', exact('5'), false],
    ['It is −5.', exact('-5'), true],
    ['Use $x^2$.', exact('2'), false],
    ['The ratio is 4:6.', exact('2:3', { ratio: true }), true],
    ['The ratio is 4:7.', exact('2:3', { ratio: true }), false],
    ['Some limits do not exist, or it does not exist.', exact('does not exist', { words: ['does not exist'] }), false],
  ])('%s', (text, p, want) => {
    expect(shows(text, p)).toBe(want)
  })

  it('takes the unrounded value of a rounded answer as the answer', () => {
    const p = part({ kind: 'decimal', answer: '12.3', value: 12.287, places: 1 })
    expect(shows('Keep 12.287 on the screen.', p)).toBe(true)
    expect(shows('Keep 12.3 on the screen.', p)).toBe(true)
    expect(shows('Keep 12 on the screen.', p)).toBe(false)
    const small = part({ kind: 'decimal', answer: '1.8e-5', value: 1.8446e-5, figs: 2 })
    expect(shows('It is 1.8446 × 10⁻⁵.', small)).toBe(true)
    expect(shows('It is 1.9 × 10⁻⁵.', small)).toBe(false)
  })

  it('takes anything within the tolerance of a reading', () => {
    const p = part({ kind: 'reading', answer: '64', value: 64, tol: 2 })
    expect(shows('about 65 g', p)).toBe(true)
    expect(shows('about 61 g', p)).toBe(false)
  })

  it('finds a measured answer in any notation', () => {
    const p = part({ kind: 'measured', answer: '1.51 x 10^24' })
    expect(shows('That is $1.51\\times 10^{24}$ molecules.', p)).toBe(true)
    expect(shows('That is 1.5 mol.', p)).toBe(false)
  })
})

describe('an answer of several numbers', () => {
  const v = part({ kind: 'point', as: 'vector', answer: ['3', '-4'] })
  const pair = part({ kind: 'values', what: 'solutions', answer: ['2', '5'] })
  it.each<[string, Part, boolean]>([
    ['So $\\langle 3, -4\\rangle$.', v, true],
    ['So $x = 3$ and $y = -4$.', v, true],
    ['So $\\langle -4, 3\\rangle$.', v, false],
    ['So $\\langle 3, -4, 7\\rangle$.', v, false],
    ['A 3 stands far from the −4.', v, false],
    ['x = 5 or x = 2', pair, true],
    ['5, 2', pair, true],
    ['1, 2, 5', pair, false],
    ['It has a 2 in it.', pair, false],
    ['3 ± √5', part({ kind: 'values', what: 'solutions', answer: ['3 + √5', '3 - √5'] }), true],
    ['2, 5', part({ kind: 'values', what: 'terms', answer: ['5', '2'], ordered: true }), false],
    ['x = 1, y = 0', part({ kind: 'boxes', answer: '1; 0', layout: 'row', boxes: [] }), true],
    ['only 7 here', part({ kind: 'boxes', answer: '7', layout: 'row', boxes: [] }), true],
  ])('%s', (text, p, want) => {
    expect(shows(text, p)).toBe(want)
  })
})

describe('an answer that is not a number', () => {
  const law = part({
    kind: 'choice',
    answer: 's',
    choices: [
      { id: 's', text: 'Law of sines' },
      { id: 'c', text: 'Law of cosines' },
    ],
  })
  it('naming every option teaches, naming only the right one tells', () => {
    expect(shows('Use the law of sines here.', law)).toBe(true)
    expect(shows('The law of sines needs a pair; the law of cosines does not.', law)).toBe(false)
    expect(shows('Use the law of cosines here.', law)).toBe(false)
  })

  it('does not take ordinary words for a choice', () => {
    expect(namesChoice('There is no such side.', { id: 'n', text: 'No' })).toBe(false)
    expect(namesChoice('Graph a line.', { id: 'a', text: 'Graph A' })).toBe(false)
    expect(namesChoice('Look at graph A.', { id: 'a', text: 'Graph A' })).toBe(true)
  })

  it.each<[string, Part, boolean]>([
    ['Then NH₃ + H⁺ forms.', part({ kind: 'formula', answer: 'NH3' }), true],
    ['Then 2 NH₃ forms.', part({ kind: 'formula', answer: 'NH3' }), true],
    ['Then 2NH₃ forms.', part({ kind: 'formula', answer: 'NH3' }), true],
    ['Burn CO₂ now.', part({ kind: 'formula', answer: 'O2' }), false],
    ['The ion SO₄²⁻ stays.', part({ kind: 'formula', answer: 'SO4^2-', ion: true }), true],
    ['The ion $\\mathrm{SO_4^{2-}}$ stays.', part({ kind: 'formula', answer: 'SO4^2-', ion: true }), true],
    ['So $x \\ge 3$, or [3, ∞).', part({ kind: 'interval', answer: '[3, ∞)' }), true],
    ['It is 2√3 + 2i.', part({ kind: 'complex', answer: ['2√3 + 2i'] }), true],
    ['It is 2√3 − 2i.', part({ kind: 'complex', answer: ['2√3 + 2i'] }), false],
    ['$K = \\frac{[NH_3]^2}{[N_2][H_2]^3}$', part({ kind: 'fraction', symbol: 'K', species: [], answer: 'N2=b1;H2=b3;NH3=t2;C=o' }), true],
    ['$K = \\frac{[N_2][H_2]^3}{[NH_3]^2}$', part({ kind: 'fraction', symbol: 'K', species: [], answer: 'N2=b1;H2=b3;NH3=t2;C=o' }), false],
    ['rate = k[A]²[B]', part({ kind: 'fraction', symbol: 'k', topOnly: true, species: [], answer: 'A=t2;B=t1' }), true],
  ])('%s', (text, p, want) => {
    expect(shows(text, p)).toBe(want)
  })

  it('finds a formula that stands alone, not inside a longer one', () => {
    const p = part({ kind: 'expression', answer: '3n + 2', vars: ['n'] })
    expect(shows('So $a_n = 3n + 2$.', p)).toBe(true)
    expect(shows('Look at $n^2 + 3n + 2$.', p)).toBe(false)
  })

  it('finds the right order only', () => {
    const items = [
      { id: 'x', text: 'NaCl' },
      { id: 'y', text: 'H₂O' },
      { id: 'z', text: 'CH₄' },
    ]
    const p = part({ kind: 'order', answer: ['z', 'y', 'x'], items })
    expect(shows('CH₄ < H₂O < NaCl', p)).toBe(true)
    expect(shows('NaCl, H₂O and CH₄', p)).toBe(false)
  })
})

// --- found by review ----------------------------------------------------------------------------------------

describe('a number written another way is still that number', () => {
  it.each<[string, Part, boolean]>([
    // A root without braces.
    ['It is $3\\sqrt5$ long.', exact('3√5'), true],
    ['It is $3\\sqrt 5$ long.', exact('3√5'), true],
    ['It is $\\frac{\\sqrt3}{2}$.', exact('√3/2'), true],
    // A space or a dot before the root or the π.
    ['It is $3 \\cdot \\sqrt{11}$.', exact('3√11'), true],
    ['It is $3\\,\\sqrt{11}$.', exact('3√11'), true],
    ['It is 3 √11.', exact('3√11'), true],
    ['It is 3·√11.', exact('3'), false],
    // The π beside the fraction, or under it.
    ['It is $\\frac{5}{6}\\pi$.', exact('5π/6'), true],
    ['It is $\\frac{5}{6\\pi}$.', exact('5π/6'), false],
    ['It is $\\frac{5}{6\\pi}$.', exact('5/(6π)'), true],
    ['It is $\\frac{1}{2}\\sqrt{3}$.', exact('√3/2'), true],
    ['Simplify $\\frac{6}{\\sqrt{2}}$.', exact('3√2'), false],
    // Every fraction that has a character of its own.
    ['It is ⅜.', exact('3/8'), true],
    ['It is ⅝ of it.', exact('5/8'), true],
    ['It is 2½.', exact('5/2'), true],
    ['It is 2½.', exact('21/2'), false],
    // Division and ratio signs.
    ['It is $3 \\div 8$.', exact('3/8'), true],
    ['It is 3 : 8.', exact('3/8'), true],
    ['Work out 8 ÷ 2.', exact('4'), false],
    // A unit right behind it.
    ['It is 12cm long.', exact('12'), true],
    ['It is $12\\text{cm}$ long.', exact('12'), true],
    ['It is $12\\mathrm{m}$ long.', exact('12'), true],
    ['It is 12m tall.', exact('12'), true],
    ['It is 12m/s.', exact('12'), true],
    ['Solve 12m + 5 = 29.', exact('12'), false],
    ['Solve $12m = 36$.', exact('12'), false],
    ['There are $2\\mathrm{N_2}$ of them.', exact('2'), false],
  ])('%s', (text, p, want) => {
    expect(shows(text, p)).toBe(want)
  })

  it('percent and the other unit for an angle, in a hint only', () => {
    const share = exact('0.375')
    const angle = exact('5π/6', { angle: 'rad' })
    for (const [text, p] of [['That is 37.5%.', share], ['That is 150°.', angle], ['That is 5π/6.', exact('150', { angle: 'deg', unit: '°' })], ['That is 0.375.', exact('37.5', { unit: '%' })]] as const) {
      expect(shows(text, p), text).toBe(false)
      expect(shows(text, p, true), text).toBe(true)
    }
    expect(shows('That is 140°.', angle, true)).toBe(false)
  })
})

describe('an answer inside a plain sentence', () => {
  const line = part({ kind: 'equation', answer: 'y = 3x + 2', vars: ['x', 'y'] })
  const poly = part({ kind: 'expression', answer: '3x^2 + 6x', vars: ['x'], form: 'expanded' })
  it.each<[string, Part, boolean]>([
    ['The line is y − 2 = 3x, so draw it.', line, true],
    ['The line is y = 2 + 3x.', line, true],
    ['The line is y = 3x − 2.', line, false],
    ['It simplifies to 6x + 3x², as you see.', poly, true],
    ['Expand 3x(x + 2) now.', poly, false],
    ['Here f(x) = 6x + 3x² holds.', poly, true],
    ['The numbers are 2i + 2√3 and its partner.', part({ kind: 'complex', answer: ['2√3 + 2i'] }), true],
    ['So t < 3 or t > 5 works.', part({ kind: 'interval', answer: '(-∞, 3) ∪ (5, ∞)' }), true],
    ['So (x > 5, or x < 3).', part({ kind: 'interval', answer: '(-∞, 3) ∪ (5, ∞)' }), true],
    ['So t < 3 works.', part({ kind: 'interval', answer: '(-∞, 3) ∪ (5, ∞)' }), false],
    ['The sum is −4j + 3i, as drawn.', part({ kind: 'point', as: 'vector', answer: ['3', '-4'] }), true],
    ['So x is 3 and y is −4.', part({ kind: 'point', as: 'point', answer: ['3', '-4'] }), true],
  ])('%s', (text, p, want) => {
    expect(shows(text, p)).toBe(want)
  })

  it('a choice in any capitals', () => {
    const of = (text: string) => ({ id: 'a', text })
    expect(namesChoice('Use the law of sines.', of('Law of Sines'))).toBe(true)
    expect(namesChoice('Use the Law Of Sines.', of('Law of sines'))).toBe(false)
    expect(namesChoice('THE LAW: use Sines.', of('Law of sines'))).toBe(false)
    expect(namesChoice('It is AN ELLIPSE.', of('Ellipse'))).toBe(true)
  })
})

it('reads a text it has read before the same way again, whatever was done with the first list of numbers', () => {
  const text = '$x = \\frac{3}{4}$ and $y = -5$'
  const read = () => numbersIn(flat(text)).map((t) => t.value)
  expect(read()).toEqual([3 / 4, -5])
  numbersIn(flat(text)).reverse().pop()
  expect(read()).toEqual([3 / 4, -5])
  // More texts than it keeps.
  for (let i = 0; i < 1500; i++) expect(numbersIn(flat(`$${i}$ apples`)).map((t) => t.value)).toEqual([i])
  expect(read()).toEqual([3 / 4, -5])
})
