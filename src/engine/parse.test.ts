import { describe, expect, it } from 'vitest'
import { insertImplicitMul, parseExpression, parseStatement } from './parse'
import { evalNode } from './math'
import { statementHolds } from './samples'

describe('insertImplicitMul', () => {
  it('turns x(y+2) into a product, not a function call', () => {
    expect(insertImplicitMul('x(y+2)')).toBe('x*(y+2)')
  })
  it('splits xy into x*y', () => {
    expect(insertImplicitMul('xy')).toBe('x*y')
  })
  it('leaves cbrt(...) as a function', () => {
    expect(insertImplicitMul('cbrt(7x+3)')).toBe('cbrt(7*x+3)')
  })
})

describe('parseStatement', () => {
  it('splits on = without handing assignment to math.js', () => {
    const p = parseStatement('(x+1)^3 = 7y+3')
    expect(p.ok).toBe(true)
    if (!p.ok) return
    expect(p.statement.disjuncts).toHaveLength(1)
    expect(p.statement.disjuncts[0]![0]!.op).toBe('=')
  })

  it('parses inequalities including unicode', () => {
    const p = parseStatement('-14 ≤ -14x')
    expect(p.ok).toBe(true)
    if (!p.ok) return
    expect(p.statement.disjuncts[0]![0]!.op).toBe('<=')
  })

  it('expands ± into an or', () => {
    const p = parseStatement('x = ±3')
    expect(p.ok).toBe(true)
    if (!p.ok) return
    expect(p.statement.disjuncts).toHaveLength(2)
    expect(statementHolds(p.statement, { x: 3 })).toBe(true)
    expect(statementHolds(p.statement, { x: -3 })).toBe(true)
    expect(statementHolds(p.statement, { x: 0 })).toBe(false)
  })

  it('parses chained inequalities as AND', () => {
    const p = parseStatement('-3 < 2x+1 <= 7')
    expect(p.ok).toBe(true)
    if (!p.ok) return
    expect(p.statement.disjuncts[0]).toHaveLength(2)
    expect(statementHolds(p.statement, { x: 0 })).toBe(true)
    expect(statementHolds(p.statement, { x: 4 })).toBe(false)
  })

  it('rejects a bare expression', () => {
    const p = parseStatement('cbrt(7x+3)-1')
    expect(p.ok).toBe(false)
  })

  it('evaluates cbrt of a negative', () => {
    const p = parseStatement('y = cbrt(x)')
    expect(p.ok).toBe(true)
    if (!p.ok) return
    const v = evalNode(p.statement.disjuncts[0]![0]!.rhs, { x: -8 })
    expect(v).toBe(-2)
  })

  it('treats (x)^(1/3) like cbrt(x) at x = -8', () => {
    const a = parseStatement('y = cbrt(x)')
    const b = parseStatement('y = (x)^(1/3)')
    expect(a.ok && b.ok).toBe(true)
    if (!a.ok || !b.ok) return
    const va = evalNode(a.statement.disjuncts[0]![0]!.rhs, { x: -8 })
    const vb = evalNode(b.statement.disjuncts[0]![0]!.rhs, { x: -8 })
    expect(va).toBe(-2)
    expect(vb).toBe(-2)
  })
})

describe('the ways a number or a formula is typed', () => {
  const at7 = (text: string) => {
    const p = parseExpression(text, ['x'])
    return p.ok ? evalNode(p.node, { x: 7 }) : p.error.message
  }
  it.each([
    ['1 1/2', 1.5], ['11/2', 5.5], ['1½', 1.5], ['-1 1/2', -1.5], ['1 1/2 x', 10.5], ['1/2 x', 3.5], ['1,200', 1200], ['x² - 1.', 48], ['x⁻¹', 1 / 7], ['x**2', 49],
    ['x^{2}', 49], ['[x - 5]^2', 4], ['2•x', 14], ['x+-3', 4], ['+1', 1], ['+x/x', 1], ['-(+3)', -3], ['√3', Math.sqrt(3)], ['2√3', 2 * Math.sqrt(3)], ['³√(x + 1)', 2],
    ['√x', Math.sqrt(7)], ['4√x + 1', 4 * Math.sqrt(7) + 1], ['∛x', Math.cbrt(7)], ['√π', Math.sqrt(Math.PI)], ['½x', 3.5], ['4½x', 31.5], ['4 ½', 4.5], ['3⁄4', 0.75], ['x^(1 1/2)', 7 ** 1.5],
    ['root(x + 1, 3)', 2], ['root(3)(x + 1)', 2], ['root(x + 2, 2)', 3], ['||x| - 9|', 2], ['|x - 9||x - 6|', 2], ['sin^2(x) + cos^2(x)', 1], ['1.2E3', 1200], ['2e3', 2000], ['≈ 1.5', 1.5],
  ])('%s is %f', (text, value) => expect(at7(text)).toBeCloseTo(value, 9))

  it.each([
    ['1 200', /only a space/], ['3 4/2', /only a space/], ['1,2', /comma/], ['(1,200)', /comma/], ['x ± 3', /two values/], ['≈ ±3', /two values/], ['x^1 1/2', /only a space/], ['1/1 1/2', /only a space/], ['√2x', /√\(/], ['√xy', /./], ['√x(x + 1)', /√\(/], ['x +- 3', /two values/], ['+/-3', /two values/], ['(x + 1', /closing \)/], ['x)', /without a \(/],
    ['x; 2', /do not understand: ;/], ["26'", /do not understand/], ['?', /do not understand/], ['', /first/], ['+', /too early/], ['x = 3', /not an equation/],
  ])('%s is sent back with what is wrong', (text, says) => expect(at7(text)).toMatch(says))

  it.each([
    ['x2 - 4', /^x2 could mean two things\. For a power, type x\^2\. To multiply, type 2x\.$/], ['3x2 + 5x', /type x\^2/], ['X2', /type x\^2/], ['x10', /type x\^10/],
    ['(x - 2)2', /The 2 after the \) .* type \)\^2/], ['(x-2)2(x+3)', /type \)\^2/], ['-4(x-1)3 + 2', /type \)\^3/], ['e2x', /type e\^\(2x\)/],
    ['x1', /write just x/],
  ])('%s: a power typed without its ^ is asked about, not read as a product', (text, says) => expect(at7(text)).toMatch(says))
  it.each([['(x + 1)2x', 112], ['log2(8)', 3], ['2x', 14], ['(3)(2)', 6], ['x * 2', 14], ['x^2(3)', 147], ['(1/2)3^x', 1093.5], ['-(1/2)2^(x - 1) + 3', -29], ['x2^x', 896]])('%s has no lost ^', (text, value) => expect(at7(text)).toBeCloseTo(value, 9))

  it('what only looks like a cube root or a power of ten is something else', () => {
    expect(at7('x³√(4)')).toBe(686)
    expect(at7('2e-3')).toBeCloseTo(2 * Math.E - 3, 9)
    expect(at7('root(x + 1, 5)')).toBeCloseTo(8 ** 0.2, 9)
  })
})

describe('the ways a line with two answers is typed', () => {
  const holds = (text: string) => {
    const p = parseStatement(text)
    return p.ok ? [-3, 2, 3, 6].filter((x) => statementHolds(p.statement, { x })) : p.error.message
  }
  it.each(['x = 2 or x = -3', 'x = 2 OR x = -3', 'x = 2, x = -3', 'x = 2; x = -3', 'x = 2, -3', 'x = 2 and x = -3', 'x = 2 or -3', 'x = {2, -3}', 'x = -3, x = 2, x = 2.'])('%s', (text) => expect(holds(text)).toEqual([-3, 2]))
  it.each([['x = 2', [2]], ['x = 2, 3', [2, 3]], ['x => 3', [3, 6]], ['x =< 2', [-3, 2]], ['x < = 2', [-3, 2]], ['x ⩾ 3', [3, 6]], ['x > 2 and x < 6', [3]], ['x = +-3', [-3, 3]], ['x = ±3', [-3, 3]], ['x = +3', [3]]] as const)('%s', (text, right) =>
    expect(holds(text)).toEqual(right),
  )
  it.each([['x < 2, x > 5', /“and” or “or”/], ['x = 2, y = 3', /one equation/], ['x = (2, 3)', /comma/], ['x', /both sides/], ['x = ', /empty/], ['2(x + 1 = 6', /closing \)/]])('%s is sent back', (text, says) => expect(holds(text)).toMatch(says))
})
