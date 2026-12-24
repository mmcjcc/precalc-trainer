/**
 * The app reads her typing with a small build of math.js (numberMath.ts). Here everything is read twice, with that build
 * and with the whole library in its place, and both have to say the same: the tree, its printed form, its values.
 */
import { all, create } from 'mathjs'
import { beforeAll, expect, it, vi } from 'vitest'
import { math as small, realPow } from './numberMath'

const whole = create(all, { predictable: true })

type Reader = { m: typeof import('./math'); p: typeof import('./parse') }
let ours: Reader
let full: Reader

beforeAll(async () => {
  const load = async (): Promise<Reader> => ({ m: await import('./math'), p: await import('./parse') })
  ours = await load()
  vi.resetModules()
  // The app's own rule for powers in both: the whole library takes some exponents that are no fraction at all, the square
  // root of 7 for one, for a fraction with an odd bottom of millions, and then a negative number has such a power.
  vi.doMock('./numberMath', () => ({ math: create(all, { predictable: true }), realPow }))
  full = await load()
  vi.doUnmock('./numberMath')
  vi.resetModules()
  expect(full.m.math).not.toBe(ours.m.math)
}, 120_000)

const POINTS = [-8, -2.5, -1, -0.3, 0, 0.5, 1, 2, 3, 7.25]

/** All the app can learn from a typed expression: what it is read as, or what is wrong with it, and its value everywhere. */
function reading({ m, p }: Reader, text: string, vars: readonly string[]) {
  const r = p.parseExpression(text, vars)
  if (!r.ok) return { error: r.error }
  const values = POINTS.map((x) => m.evalNode(r.node, Object.fromEntries(vars.map((v, i) => [v, i === 0 ? x : x / (i + 1) + 0.75]))))
  return { text: r.text, tree: r.node.toString(), vars: m.collectVars(r.node), constant: m.tryConst(r.node), values }
}

function same(text: string, vars: readonly string[]): void {
  expect(reading(ours, text, vars), `${text}, letters ${vars.join(' ')}`).toEqual(reading(full, text, vars))
}

it('arithmetic with plain numbers', () => {
  const xs = [0, -0, 1, -1, 2, -2, 3, -3, 0.5, -0.5, 1 / 3, -1 / 3, 2 / 3, 1.5, -2.5, 2.4999999999999996, 0.1 + 0.2, 1e-13, -1e-16, 8, -8, -27, 32, 1e10, 123456.789, 7 / 13, -5 / 17, 1 / 99, 0.0101, Math.PI, Math.E, Infinity, -Infinity, Number.NaN]
  const one = ['sqrt', 'cbrt', 'abs', 'nthRoot', 'log10', 'log2', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'exp', 'min', 'max', 'floor', 'ceil', 'round', 'sign', 'factorial', 'unaryMinus', 'unaryPlus', 'bitNot', 'ctranspose']
  const pair = ['add', 'subtract', 'multiply', 'divide', 'pow', 'mod', 'nthRoot', 'min', 'max', 'round', 'floor', 'ceil', 'dotMultiply', 'dotDivide', 'dotPow', 'bitAnd', 'bitOr', 'bitXor', 'leftShift', 'rightArithShift', 'rightLogShift']
  const call = (m: unknown, fn: string, args: number[]) => {
    try {
      return (m as Record<string, (...a: number[]) => unknown>)[fn]!(...args)
    } catch {
      return 'error'
    }
  }
  const differ: string[] = []
  const compare = (fn: string, args: number[]) => {
    const [a, b] = [call(small, fn, args), call(whole, fn, args)]
    // -0 and 0 are the same number to the app.
    if (a !== b && !(Number.isNaN(a) && Number.isNaN(b))) differ.push(`${fn}(${args.join(', ')}): ${String(a)}, not ${String(b)}`)
  }
  for (const fn of one) for (const x of xs) compare(fn, [x])
  // The whole library needs seconds for a tiny power of a negative number, so not each of them.
  const slow = (fn: string, x: number, y: number) => x < 0 && y !== 0 && Math.abs(y) < 1e-6 && fn.toLowerCase().endsWith('pow')
  // The square root of -Infinity is Infinity there. Here it has none, like that of any other negative number.
  const noRoot = (fn: string, x: number, y: number) => x === -Infinity && fn.toLowerCase().endsWith('pow') && Number.isNaN(call(small, fn, [-2, y]))
  for (const fn of pair) {
    for (const x of xs) {
      for (const y of xs) {
        if (noRoot(fn, x, y)) expect(call(small, fn, [x, y]), `${fn}(${x}, ${y})`).toBeNaN()
        else if (!slow(fn, x, y)) compare(fn, [x, y])
      }
    }
  }
  // Every small fraction as an exponent, a decimal of it cut short too.
  for (let d = 2; d <= 40; d++) for (let n = -20; n <= 20; n++) for (const y of [n / d, Number((n / d).toFixed(6))]) compare('pow', [-2, y])
  expect(differ).toEqual([])
})

it('letters that are units or constants in the whole library', () => {
  // m, g, s, h, b, l, i, e, j, k, n, t, u, w... are metre, gram, second, hour, bit, litre, the imaginary unit...
  const letters = 'abcdefghijklmnopqrstuvwxyz'.split('')
  for (const c of letters) {
    for (const text of [c, `5${c}`, `2${c}^2 - 3`, `(${c}+1)/${c}`, `sqrt(${c})`, `x + 3${c}`, `x^${c}`, `2^(${c}/3)`]) {
      // Hers to use, and not: the message about an unknown letter is the same too.
      same(text, ['x', c])
      same(text, ['x'])
    }
  }
  for (const text of ['5m', '2i', '3g', 'e', 'i', 'pi', 'tau', '2e', 'e^2', '3pi/2', 'phi', 'E', 'PI', 'Pi', 'cm', '5 cm', '3 kg', '60 mph', 'min', 'deg', '30 deg', '5 to m', '2 in', 'inf', 'infinity', 'NaN', 'true', 'null', 'version', 'gravity', 'i^2', '2i*3i', 'log(e)', 'ln(e)', 'e^(i pi)']) {
    same(text, ['x'])
    same(text, ['x', 'm', 'g', 'i'])
    same(text, 'abcdefghijklmnopqrstuvwxyz'.split(''))
  }
})

it('what she may type by mistake or out of habit', () => {
  // Left out: a box taken from a list of boxes, "[3][1]", which the whole library reads as 3.
  const texts = [
    '2./3', '2.*x', 'x.^2', '3.x', '.5x', '5!', '(x+1)!', '50%', '50%*x', '7%3', "x'", "x'+1", '2[x+1]', '[x+1]*2', '{x}', '2;3', 'x#2', '"5"*2', '5&3', '5|3', '~x', 'x ? 1 : 2', '1:3', 'x_1',
    'x**2', 'x^^2', '2^-1', '2^-x', '-x^2', '--x', '+x', '+-3', '1/0', '0/0', '0^0', '(-8)^(1/3)', '(-8)^(2/3)', '(-8)^(1/13)', '(-8)^(3/17)', '(-8)^0.2', '(-8)^0.33', '(-32)^(-1/5)', 'x^(1/13)', 'x^(-4/15)', 'x^x', '(-2)^x',
    'round(2.5)', 'round(-2.5)', 'round(2.4999999999999996)', 'round(3.14159, 2)', 'floor(-0.5)', 'ceil(x)', 'sign(x)', 'max(1, 2, x)', 'min(x, 2)', 'nthroot(x, 3)', 'root(x, 5)', 'cbrt(x)', 'sqrt(-4)', 'sqrt(x)', '√(x)', '∛(x)',
    'log(x)', 'ln(x)', 'log_2(x)', 'log2(8)', 'log(8, 2)', 'log(100)', 'log10(x)', 'ln(e^2)', 'exp(1)', 'sin(x)', 'cos(pi)', 'tan(pi/2)', 'asin(2)', 'acos(x)', 'atan(x)', 'sinx', 'sin x', 'sin^2(x)', 'sec(x)', 'csc(x)', 'cot(x)', 'sinh(x)', 'abs(x)', '|x - 2|', 'abs(i)', 'mod(7, 3)', 'gcd(4, 6)', 'factorial(4)', 'mean(1, 2)', 'x(x+1)', '(x+1)(x-1)', '2(3)', '1e5', '0x1F', '1.2.3', '1,000', '', ' ', ')', '(', '(x', 'x+', '*x', 'x=2', '²', 'x²', '30°', 'τ', 'π', '∞', '½',
  ]
  for (const text of texts) {
    same(text, ['x'])
    same(text, ['x', 'y'])
  }
})

it('made-up expressions, three thousand of them', () => {
  let s = 20261224
  const next = () => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff
    return s / 0x7fffffff
  }
  const of = <T>(list: readonly T[]) => list[Math.floor(next() * list.length)]!
  const build = (depth: number): string => {
    if (depth === 0 || next() < 0.2) return of(['x', 'h', 'x', String(Math.floor(next() * 12)), (next() * 9).toFixed(1), 'e', 'pi', `${Math.floor(next() * 9) + 1}/${Math.floor(next() * 17) + 1}`])
    const a = build(depth - 1)
    const b = build(depth - 1)
    return of([`(${a}) + ${b}`, `${a} - (${b})`, `(${a})(${b})`, `(${a})/(${b})`, `(${a})^(${b})`, `-(${a})`, `sqrt(${a})`, `cbrt(${a})`, `log(${a})`, `ln(${a})`, `|${a}|`, `sin(${a})`, `root(${a}, ${Math.floor(next() * 7) + 2})`, `(${a})^(${Math.floor(next() * 9) - 4}/${Math.floor(next() * 15) + 1})`])
  }
  // h is an hour in the whole library, where h/h is the number 1 before h has a value. Nothing with x is.
  const cancels = (text: string) => {
    const r = ours.p.parseExpression(text, ['x', 'h'])
    return r.ok && ours.m.tryConst(r.node) === null && full.m.tryConst(full.m.compileExpression(r.text)) !== null
  }
  let left = 0
  for (let i = 0; i < 3000; i++) {
    const text = build(3)
    if (cancels(text)) left++
    else same(text, ['x', 'h'])
  }
  expect(left).toBeLessThan(30)
}, 120_000)
