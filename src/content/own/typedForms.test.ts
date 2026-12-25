/** "Check my own problem", typed the way it is printed or the way a phone writes it. */
import { describe, expect, it } from 'vitest'
import { buildOwnProblem, logBaseHelp, partsText } from '@/content/own'

const MODULES = { ineq: ['inequalities', 'solve'], ee: ['expLogEquations', 'solve'], inv: ['inverses', 'inverse'], quad: ['quadratics', 'form'], dq: ['diffQuotient', 'dq'], expand: ['logProperties', 'expand'], condense: ['logProperties', 'condense'] } as const
const build = (kind: keyof typeof MODULES, text: string) => buildOwnProblem(MODULES[kind][0], MODULES[kind][1], text)

describe('read as she means it', () => {
  it.each([
    ['ineq', '1 1/2 x > 3', '(3/2) x > 3', 'x > 2'],
    ['ineq', '1½x + 3 < 5', '(3/2)x + 3 < 5', 'x < 4/3'],
    ['ineq', '2x + 1 ≤ 3 1/2', '2x + 1 <= (7/2)', 'x <= 5/4'],
    ['ineq', '2x + 3 => 7', '2x + 3 >= 7', 'x >= 2'],
    ['ineq', '2x + 3 =< 7', '2x + 3 <= 7', 'x <= 2'],
    ['ineq', '2x > 4 OR 3x < -9', '2x > 4 or 3x < -9', 'x > 2 or x < -3'],
    ['ee', '1,000(1.05)^x = 2,000', '1000(1.05)^x = 2000', 'x = log(2)/log(1.05)'],
    ['ee', '2ˣ = 8', '2^x = 8', 'x = 3'],
    ['ee', 'log₂(8x) = 5', 'log_2(8x) = 5', 'x = 4'],
    ['ee', 'log_2(1 1/2 x) = 3', 'log_2((3/2) x) = 3', 'x = 16/3'],
    ['expand', 'ln(x²√y)', 'ln(x^2sqrt(y))', '2ln(x) + (1/2)ln(y)'],
    ['expand', 'ln(x²√(y))', 'ln(x^2sqrt(y))', '2ln(x) + (1/2)ln(y)'],
    ['condense', '2(log(x) + log(y))', '2(log(x) + log(y))', 'log(x^2y^2)'],
    ['condense', '2(log x + log y) - 3 log n', '2(log x + log y) - 3 log n', 'log(x^2y^2/n^3)'],
    ['condense', 'log(x)/2 + log(y)', 'log(x)/2 + log(y)', 'log(sqrt(x)y)'],
    ['condense', '-(log(x) - 2(log(y) + log(n)))', '-(log(x) - 2(log(y) + log(n)))', 'log(y^2n^2/x)'],
  ] as const)('%s: %s', (kind, text, own, last) => {
    const r = build(kind, text)
    expect(r.ok, r.ok ? '' : partsText(r.reason.parts)).toBe(true)
    if (r.ok) expect([r.instance.own, r.instance.canonical.at(-1)?.text]).toEqual([own, last])
  })

  // The id is made of the statement: a problem saved before opens with its lines.
  it.each([
    ['ineq', '1/2 x + 3 < 5', '1/2 x + 3 < 5'],
    ['ineq', '−3 < 2x+1≤7', '-3 < 2x+1<=7'],
    ['ee', 'log(x, 2) = 3', 'log(x, 2) = 3'],
    ['ee', 'log2(x) + log_2(x - 2) = 3', 'log2(x) + log_2(x - 2) = 3'],
    ['quad', '5 + 6x + x^2.', '5 + 6x + x^2.'],
  ] as const)('%s: %s keeps its statement', (kind, text, own) => {
    const r = build(kind, text)
    expect(r.ok && r.instance.own).toBe(own)
  })
})

describe('sent back with what to type', () => {
  it.each([
    ['ineq', '1. 2x + 3 > 7', 'problem_number', /number at the start/],
    ['ineq', '3) 2x + 3 > 7', 'problem_number', /number at the start/],
    ['ineq', '2x > 4, 3x < 9', 'joiner', /“and” or “or”/],
    ['ineq', '2x > 4; 3x < 9', 'joiner', /“and” or “or”/],
    ['ineq', '2 3x > 5', 'two_numbers', /only a space between them/],
    ['ineq', '3(x+2 >= 2x', 'parenthesis', /closing parenthesis/],
    ['ineq', '2[x+1] > 4', 'bracket', /parentheses \( \)/],
    ['ee', '2^(x+1 = 8', 'parenthesis', /closing parenthesis/],
    ['ee', 'e^2x = 5', 'exponent_parentheses', /e\^\(2x\)/],
    ['ee', '2^3x = 16', 'exponent_parentheses', /2\^\(3x\)/],
    ['ee', 'e^2x - 3e^x + 2 = 0', 'exponent_parentheses', /e\^\(2x\)/],
    ['ee', 'log2 x = 3', 'log_base', /log_2\(x\)/],
    ['ee', '2^x = 8, 3^x = 9', 'joiner', /one problem at a time/],
    ['inv', 'f(x) = √x(x + 3)', null, /√\(x\)/],
    ['ee', 'log_2 1/2 x = 3', null, /log_2\(/],
    ['ee', 'log_3 1/2 (x + 1) = 2', null, /log_3\(/],
    ['ee', 'log2 1/2 x = 3', null, /log_2\(/],
    ['condense', 'log(x)/2 + ln(y)', 'cannot_condense', /same base/],
  ] as const)('%s: %s', (kind, text, code, words) => {
    const r = build(kind, text)
    expect(r.ok).toBe(false)
    if (!r.ok) {
      if (code) expect(r.reason.code).toBe(code)
      expect(partsText(r.reason.parts)).toMatch(words)
    }
  })

  it('a log followed by a number and a letter: both readings, and nothing for another log', () => {
    expect(logBaseHelp('log 2 x = 3')).toBe('For log base 2 type log_2(x); for the log of 2x type log(2x).')
    expect(logBaseHelp('log(2x) = 3')).toBeNull()
  })
})
