import { describe, expect, it } from 'vitest'
import { falseLines, joinedLines, workOut } from './worked'

const TRUE_LINES = [
  '$8 \\div 2 = 4$',
  '$1.8 \\times 235 + 32 = 423 + 32 = 455^\\circ\\text{F}$',
  '$6 \\div \\dfrac{6}{5} = 5$',
  '$\\dfrac{5}{8} \\div \\dfrac{5}{2} = \\dfrac{1}{4}$',
  '$8 \\div 4 \\times \\dfrac{3}{2} = 3$',
  '$r = \\sqrt{(-2)^2 + 2^2} = \\sqrt{8} = 2\\sqrt{2}$',
  '$|\\vec{v}| = \\sqrt{(-15)^2 + 3^2} = \\sqrt{234} = 3\\sqrt{26}$',
  '$\\langle 15, -6\\rangle - \\langle 6, -3\\rangle = \\langle 9, -3\\rangle$',
  '$3\\langle 5, -2\\rangle = \\langle 15, -6\\rangle$',
  '$z = 9\\sqrt{2}\\left(-\\frac{\\sqrt{2}}{2} + \\frac{\\sqrt{2}}{2}i\\right) = -9 + 9i$',
  '$(3 + 2i)(1 - i) = 5 - i$',
  '$i^2 = -1$ and $\\sqrt{-1} = i$',
  '$\\cos 135^\\circ = -\\frac{\\sqrt{2}}{2}$ and $\\sin\\frac{5\\pi}{6} = \\frac{1}{2}$',
  '$\\tan^{-1}\\frac{274.1}{216.5} \\approx 51.7^\\circ$',
  '$\\sin^2 30^\\circ + \\cos^2 30^\\circ = 1$',
  '$\\theta = \\pi - \\frac{\\pi}{4} = \\frac{3\\pi}{4}$',
  '1.31 g ÷ 24.31 g/mol × (1 mol MgCl₂ ÷ 1 mol Mg) × 95.21 g/mol = 5.13 g of MgCl₂.',
  '2.74 g ÷ 2.02 g/mol × (1 mol H₂SO₄ ÷ 1 mol H₂) × 98.08 g/mol = 133 g of H₂SO₄.',
  'Molar masses: FeCl₃ 55.85 + 3 × 35.45 = 162.20 g/mol; Fe(OH)₃ 55.85 + 3 × 16.00 + 3 × 1.01 = 106.88 g/mol.',
  '$1272\\ \\text{cm}^3 \\times \\left(\\frac{1\\ \\text{m}}{100\\ \\text{cm}}\\right)^3 = 0.001272\\ \\text{m}^3$',
  '$0.768\\ \\text{m} \\times \\frac{1\\ \\text{km}}{1000\\ \\text{m}} = 7.68 \\times 10^{-4}\\ \\text{km}$',
  '0.0821 L·atm/(mol·K) × 298 K × 2.00 mol ÷ 1.00 L = 48.9 atm',
  '3.24 g ÷ 5.72 g × 100 = 56.6%',
  '0.409 L/min × (1000 mL)/(1 L) × (1 min)/(60 s) ≈ 6.82 mL/s',
  'The average is (1.065 + 0.959 + 0.967) ÷ 3 = 0.997 mol/L.',
  '$7.87\\ \\frac{\\text{g}}{\\text{cm}^3} \\times 21.7\\ \\text{cm}^3 \\approx 171\\ \\text{g}$',
  '$981\\ \\text{ns} \\times \\frac{1\\ \\text{s}}{10^9\\ \\text{ns}} = 9.81 \\times 10^{-7}\\ \\text{s}$',
  '$1200 \\times 329\\ \\text{mL} \\times \\frac{1\\ \\text{L}}{1000\\ \\text{mL}} \\approx 395\\ \\text{L}$',
  '$\\frac{\\vec{v}}{|\\vec{v}|} \\approx 0.316\\langle 3, -1\\rangle \\approx \\langle 0.95, -0.32\\rangle$',
]

const FALSE_LINES = [
  '$8 \\div 2 = 5$',
  '$6 \\div \\dfrac{6}{5} = \\dfrac{1}{5}$',
  '$-6^2 - 4 \\cdot 13 = -16$',
  '$\\sqrt{234} = 3\\sqrt{25}$',
  '$\\langle 15, -6\\rangle - \\langle 6, -3\\rangle = \\langle 9, -9\\rangle$',
  '$(3 + 2i)(1 - i) = 1 - i$',
  '$\\cos 135^\\circ = \\frac{\\sqrt{2}}{2}$',
  '1.31 g ÷ 24.31 g/mol × (1 mol MgCl₂ ÷ 1 mol Mg) × 95.21 g/mol = 5.31 g of MgCl₂.',
  '2.74 g ÷ 2.02 g/mol × (1 mol H₂SO₄ ÷ 1 mol H₂) × 98.08 g/mol = 134 g of H₂SO₄.',
  '$0.768\\ \\text{m} \\times \\frac{1\\ \\text{km}}{1000\\ \\text{m}} = 7.68 \\times 10^{-3}\\ \\text{km}$',
  // A whole number of a count is not rounded, and ≈ still has to be the right rounding.
  '$7 \\times 14 = 100$',
  '$\\sqrt{10} \\approx 3.17$',
]

/** Nothing to judge: a letter, a statement of what goes with what, words that belong to a number. */
const LEFT_ALONE = [
  '$2x + 3 = 7$',
  '$60 = 10A$',
  '1 mol = 18.02 g and 1 kJ = 1000 J',
  '40% of 50 = 20',
  'CaCl₂ gives 3 ions, so i = 3.',
  'Mn + 4(−2) = −1, so Mn is +7.',
  'Cl + (+1) + 4(−2) = 0, and Cr − 2 = 4',
  'A = 37 = 17 protons + 20 neutrons',
  '$\\tan\\theta = \\frac{3\\sqrt{2}}{-3\\sqrt{2}}$',
  'Two adult tickets at $12 each, and 3 at $7',
]

describe('working out the lines a lesson prints', () => {
  it.each(TRUE_LINES)('is happy with %s', (line) => {
    expect(workOut(line).wrong).toEqual([])
    expect(workOut(line).judged).toBeGreaterThan(0)
  })

  it.each(FALSE_LINES)('finds %s', (line) => {
    expect(workOut(line).wrong).toHaveLength(1)
  })

  it.each(LEFT_ALONE)('leaves %s alone', (line) => {
    expect(workOut(line)).toEqual({ wrong: [], judged: 0 })
  })

  it('reads a line that starts with an equals sign with the one above it', () => {
    expect(joinedLines(['$2 \\times 3$', '$= 7$', 'So 8.'])).toEqual(['2 × 3 = 7', 'So 8.'])
    expect(falseLines(['$2 \\times 3$', '$= 7$'])).toHaveLength(1)
  })

  it('allows the false line that shows there is no solution, when the lines say so', () => {
    expect(falseLines(['Subtract: $0 = -24$.', 'That is never true, so there is no solution.'])).toEqual([])
    expect(falseLines(['Subtract: $0 = -24$.'])).toHaveLength(1)
    expect(falseLines(['$2 + 2 = 5$.', 'So there is no solution.'])).toHaveLength(1)
  })
})
