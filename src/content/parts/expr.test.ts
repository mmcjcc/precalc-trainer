import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { evaluateExpr } from '@/engine'
import { compareEquations, compareEx, evalEx, exprTex, readEquation, readExpr, shapeIssue, type Ex } from './expr'

const read = (text: string, vars: string[] | null = null): Ex => {
  const r = readExpr(text, { vars })
  if (!r.ok) throw new Error(`${text}: ${r.message}`)
  return r.node
}
const value = (text: string, env: Record<string, number> = {}) => evalEx(read(text), env).v

describe('reading a formula', () => {
  it.each<[string, Record<string, number>, number]>([
    ['2x + 1', { x: 3 }, 7],
    ['-x^2', { x: 3 }, -9],
    ['(-x)^2', { x: 3 }, 9],
    ['1/2x', { x: 6 }, 3],
    ['1/(2x)', { x: 2 }, 0.25],
    ['2^-1', {}, 0.5],
    ['½x + 1', { x: 6 }, 4],
    ['3⁄4', {}, 0.75],
    ['2x + 1.', { x: 3 }, 7],
    ['1.5.', {}, 1.5],
    ['2^3^2', {}, 512],
    ['x²y³', { x: 2, y: 3 }, 108],
    ['x⁻¹', { x: 4 }, 0.25],
    ['2ⁿ', { n: 5 }, 32],
    ['√9 + √(16)', {}, 7],
    ['∛8', {}, 2],
    ['cbrt(-8)', {}, -2],
    ['(-8)^(1/3)', {}, -2],
    ['(-8)^(2/3)', {}, 4],
    ['root(81, 4)', {}, 3],
    ['|x - 5|', { x: 2 }, 3],
    ['2|x|', { x: -3 }, 6],
    ['|x||y|', { x: -3, y: -2 }, 6],
    ['abs(x)', { x: -3 }, 3],
    ['5!', {}, 120],
    ['n!/(n-2)!', { n: 5 }, 20],
    ['(n+1)!', { n: 3 }, 24],
    ['sin(π/2)', {}, 1],
    ['sin 30°', {}, 0.5],
    ['sin²x + cos²x', { x: 0.7 }, 1],
    ['sin^2(x)', { x: Math.PI / 6 }, 0.25],
    ['sin(x)^2', { x: Math.PI / 6 }, 0.25],
    ['sin⁻¹(1)', {}, Math.PI / 2],
    ['arctan(1)', {}, Math.PI / 4],
    ['sin 2x + 1', { x: Math.PI / 4 }, 2],
    ['3sin x cos x', { x: Math.PI / 4 }, 1.5],
    ['sec(0) + csc(π/2) + cot(π/4)', {}, 3],
    ['ln e', {}, 1],
    ['ln(e^2)', {}, 2],
    ['log 100', {}, 2],
    ['log_2(8)', {}, 3],
    ['log₂(8)', {}, 3],
    ['log2(8)', {}, 3],
    ['log_2 8', {}, 3],
    ['log_{3}(9)', {}, 2],
    ['log(8, 2)', {}, 3],
    ['log_b(b)', { b: 7 }, 1],
    ['xsin(x)', { x: Math.PI / 2 }, Math.PI / 2],
    ['2πr', { r: 1 }, 2 * Math.PI],
    ['2pir', { r: 1 }, 2 * Math.PI],
    ['3·2^(n−1)', { n: 4 }, 24],
    ['3×4÷6', {}, 2],
    ['{2 + [3 - 1]}', {}, 4],
    ['V_1/T_1', { V_1: 6, T_1: 2 }, 3],
    ['½x', { x: 4 }, 2],
    ['4½x', { x: 2 }, 9],
    ['2⅓x', { x: 3 }, 7],
    ['-1½', {}, -1.5],
    ['x^½', { x: 9 }, 3],
    ['3x½', { x: 4 }, 6],
  ])('%s at %o', (text, env, want) => {
    expect(value(text, env)).toBeCloseTo(want, 10)
  })

  it('agrees with the step checker wherever both read a line', () => {
    for (const line of ['2x(x + 3)', '1/2x + 3', '-x^2 + 2x', 'x^3/4 - 2', 'sqrt(x + 5)*2', '(x+1)(x-2)/(x+4)', 'log(x) + ln(x)', '2^x', 'e^(2x)', 'x^(1/3)', 'abs(x - 4)', 'log_2(x)', '2*3^x'])
      for (const x of [0.5, 1.7, 3.2]) expect(value(line, { x }), line).toBeCloseTo(evaluateExpr(line, { x }) as number, 9)
  })

  it('keeps capital letters apart when a lesson uses both, and forgives a phone when it does not', () => {
    expect(evalEx(read('T - t', ['T', 't']), { T: 5, t: 2 }).v).toBe(3)
    expect(evalEx(read('2X + 1', ['x']), { x: 2 }).v).toBe(5)
    expect(evalEx(read('PV/T', ['P', 'V', 'T']), { P: 2, V: 3, T: 6 }).v).toBe(1)
    expect(evalEx(read('asin(b)', ['a', 'b']), { a: 2, b: Math.PI / 2 }).v).toBeCloseTo(2)
  })

  it.each([
    ['2x +', /too early/],
    ['(x + 1', /parenthesis/],
    ['x + 1)', /extra closing/],
    ['2 3', /between 2 and 3/],
    ['x2', /in front of the letter|\^/],
    ['3..2', /number/],
    ['3 1/2 x', /\(7\/2\)|one fraction, in parentheses/],
    ['q + 1', /letter x, not q/],
    ['x ± 1', /±/],
    ['sin', /parentheses/],
    ['ln()', /nothing inside/],
    ['', /Type/],
    ['x < 3', /inequality/],
    ['*x', /missing next to/],
    ['x'.repeat(400), /longer/],
  ])('%s has its own message', (text, message) => {
    const r = readExpr(text, { vars: ['x'] })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.message).toMatch(message)
  })
})

describe('comparing', () => {
  const cmp = (a: string, b: string, vars = ['x'], more = {}) => compareEx(read(a, vars), read(b, vars), { vars, ...more })
  it.each([
    ['(x^2 - 1)/(x - 1)', 'x + 1', 'same'],
    ['sqrt(x^2)', 'x', 'different'],
    ['|x|', 'x', 'different'],
    ['2ln(x)', 'ln(x^2)', 'same'],
    ['sin(2x)', '2sin x cos x', 'same'],
    ['tan x', 'sin(x)/cos(x)', 'same'],
    ['1/(x - 1)', '1/(x - 1.0001)', 'near'],
    ['sqrt(-1 - x^2)', '2x', 'different'],
    ['x + 0.0000001', 'x', 'near'],
    ['1000000x + 1', '1000000x', 'near'],
    ['(x + 1)^3 - x^3', '3x^2 + 3x + 1', 'same'],
    ['0', 'sin(x)^2 + cos(x)^2 - 1', 'same'],
    ['0.333333x', 'x/3', 'near'],
    ['2.72^x', 'e^x', 'near'],
    ['7', '7', 'same'],
    ['7', '8', 'different'],
    ['x^(2/3)', 'cbrt(x)^2', 'same'],
    ['1/x + 1/(x - 2)', '(2x - 2)/(x(x - 2))', 'same'],
  ])('%s and %s: %s', (a, b, want) => {
    expect(cmp(a, b)).toBe(want)
  })
  it('counts in whole numbers for a formula in n', () => {
    expect(cmp('(-1)^n', 'cos(πn)', ['n'], { integers: true })).toBe('same')
    expect(cmp('n!', 'n(n-1)!', ['n'], { integers: true })).toBe('same')
    expect(cmp('n(n+1)/2', 'n^2', ['n'], { integers: true })).toBe('different')
    expect(cmp('(-1)^(n+1)', '(-1)^(n-1)', ['n'], { integers: true })).toBe('same')
  })
  it('uses the ranges a lesson gives', () => {
    expect(cmp('|x|', 'x', ['x'], { sample: { x: [1, 9] } })).toBe('same')
    expect(cmp('sqrt(x - 700)', 'sqrt(x - 701)', ['x'], { sample: { x: [702, 900] } })).not.toBe('same')
    expect(() => cmp('x', 'sqrt(-1 - x^2)')).toThrow(/sample/)
  })
  it('never lets a tiny difference through in any letter', () => {
    expect(cmp('PV/T + 0.001V', 'PV/T', ['P', 'V', 'T'])).not.toBe('same')
    expect(cmp('0.00001x', '0.00002x')).toBe('different')
  })
})

describe('equations', () => {
  const vars = ['x', 'y']
  const eq = (t: string) => {
    const r = readEquation(t, { vars })
    if (!r.ok) throw new Error(r.message)
    return r.eq
  }
  it.each([
    ['y = x^2', 'x^2 = y', true],
    ['(y - 2)/(x - 1) = 3', 'y = 3x - 1', true],
    ['y = ln(x)', 'x = e^y', true],
    ['y = sqrt(x)', 'y^2 = x', false],
    ['sqrt(y) = x', 'y = x^2', false],
    ['x^2 = xy', 'x = y', false],
    ['x = y', 'x^2 = xy', false],
    ['y^2 = x^2', 'y = x', false],
    ['(x-1)^2/9 - (y+2)^2/16 = 1', '16(x-1)^2 - 9(y+2)^2 = 144', true],
    ['(x-1)^2/16 - (y+2)^2/9 = 1', '16(x-1)^2 - 9(y+2)^2 = 144', false],
    ['x^2 + y^2 = 25', 'x^2 + y^2 = 25.01', false],
    ['x = 3', '2x = 6', true],
    ['x = 3', 'y = 3', false],
    ['x^2 + y^2 = -1', 'x^2 + y^2 = -4', false],
  ])('%s and %s', (a, b, same) => {
    expect(compareEquations(eq(a), eq(b), { vars }) === 'same').toBe(same)
  })
})

describe('shape', () => {
  it.each<[string, string, 'expanded' | 'factored' | 'simplified', string | null]>([
    ['2(x + 1)', '2x + 2', 'expanded', 'product left'],
    ['-(x + 1)', '-x - 1', 'expanded', null],
    ['(x + 1)/2', 'x/2 + 1/2', 'expanded', null],
    ['6x/2 + 1', '3x + 1', 'expanded', 'arithmetic'],
    ['x^2 + 2^2', 'x^2 + 4', 'expanded', 'arithmetic'],
    ['(x - 1)(x^2 - 4)', '(x - 1)(x - 2)(x + 2)', 'factored', 'factor further'],
    ['(x - 1)^2(x + 2)', '(x + 2)(x - 1)^2', 'factored', null],
    ['3x + 1', '3x + 1', 'simplified', null],
    ['√3 x + x', '√3 x + x', 'simplified', null],
    ['xy + yx', '2xy', 'simplified', 'like terms'],
  ])('%s for %s, %s: %s', (hers, answer, form, want) => {
    expect(shapeIssue(read(hers), read(answer), form)).toBe(want)
  })
})

describe('KaTeX', () => {
  it.each([
    ['-7/3', '-\\frac{7}{3}'],
    ['(3√11)/2', '\\frac{3\\sqrt{11}}{2}'],
    ['x^2 - 5x + 6', 'x^{2}-5x+6'],
    ['4cos θ', '4\\cos \\theta '],
    ['2*3', '2\\cdot 3'],
    ['x(y + 1)', 'x\\left(y+1\\right)'],
    ['a_n', 'a_{n}'],
    ['e^(2x)', 'e^{2x}'],
    ['sin^2(x)', '\\sin^{2} x'],
    ['(x+1)^2', '\\left(x+1\\right)^{2}'],
    ['5 - (x + 1)', '5-\\left(x+1\\right)'],
    ['3(-2)', '3\\left(-2\\right)'],
    ['(7/3)x', '\\frac{7}{3}x'],
    ['2^(1/2)', '2^{\\frac{1}{2}}'],
  ])('%s', (text, want) => {
    expect(exprTex(read(text))).toBe(want)
  })
  it('always draws, and draws the value it was given', () => {
    for (const t of ['-(x+1)/2', '2·(1/3)', '√(x^2+1)', '|x-2|', '∛(2x)', 'log_2(x)', 'ln(x+1)', '(-2)^3', '-2^2', 'n!', '(n+1)!', '30°', '1/(1+1/x)', '2^3^x', 'sin⁻¹(x)', '-(-3)', '2(-x)', 'root(x, 4)', 'x/y/z', 'x/(y/z)'])
      expect(() => katex.renderToString(exprTex(read(t)), { throwOnError: true, strict: 'error' }), t).not.toThrow()
  })
})
