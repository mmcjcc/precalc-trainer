import { all, create } from 'mathjs'
import { describe, expect, it } from 'vitest'
import { compileExpression, evalNode, math, realPow } from './math'

/** math.js as it comes, with the app's one setting: the rule for powers that `realPow` keeps. */
const library = create(all, { predictable: true })

describe('powers of real numbers', () => {
  it.each([
    [-8, 1 / 3, -2],
    [-8, 2 / 3, 4],
    [-8, -1 / 3, -0.5],
    [-32, 0.2, -2],
    [-32, 0.4, 4],
    [-2, 3, -8],
    [-2, -2, 0.25],
    [4, 0.5, 2],
    [0, 0, 1],
  ])('(%d)^%d is %d', (x, y, value) => expect(realPow(x, y)).toBeCloseTo(value, 12))

  it('a negative number to an even root, or to a number that is no fraction, has no real value', () => {
    for (const y of [0.5, 0.25, 0.3, 1.5, Math.SQRT2, Math.PI, 1e-7, 0.1 + 1e-9, 2.0000001]) expect(realPow(-2, y), String(y)).toBeNaN()
  })

  it('agrees with the library on whole numbers, fractions and infinite exponents', () => {
    const exponents = [Infinity, -Infinity, 0]
    for (let q = 1; q <= 12; q++) for (let p = -25; p <= 25; p++) exponents.push(p / q)
    for (const x of [-9, -8, -2.5, -1, -0.5, 0, 0.5, 1, 3, 10])
      for (const y of exponents) expect(realPow(x, y), `${x}^${y}`).toEqual(library.pow(x, y))
  })

  it('is what an expression uses, and is quick for every exponent', () => {
    expect(evalNode(math.parse('x^(1/3)'), { x: -27 })).toBeCloseTo(-3, 12)
    // The library takes minutes for these: a decimal with a rounding error is almost, but not quite, a short fraction.
    const power = math.parse('(-2)^x')
    for (let k = 1; k <= 20_000; k++) evalNode(power, { x: k * 0.1 + 1e-12 })
  })
})

describe('the value of a line', () => {
  const lines = [
    '2x + 3y - 7', '-(x - y)^2 / 4', '-x^2', '(-x)^2', '3(x - 1)(y + 2)', 'x/y/2', '1/(x - 1)', 'x^-2', '2^-x', 'x^y', '(x^2 - 4)/(x - 2)',
    'x^(1/3)', 'x^(2/3)', 'x^(3/2)', 'x^0.3', '(-8)^(x/3)', 'sqrt(x)', 'sqrt(x^2 - y)', 'cbrt(x)', 'nthRoot(x, 3)', 'nthRoot(x, 4)', 'abs(x - 3)',
    'log(x)', 'log(x, 2)', 'log(x, y)', 'log(243, 3)', 'ln(x)', 'ln(e^x)', 'log10(x)', 'log2(x)', 'exp(-x)', '10^x', 'e^(2x)',
    'sin(x)', 'cos(pi x / 6)', 'tan(x)', 'sec(x)', 'csc(x)', 'cot(x)', 'asin(x)', 'acos(x)', 'atan(x)', 'sin(x)^2 + cos(x)^2',
    'floor(x)', 'ceil(x)', 'round(x)', 'sign(x)', 'min(x, y)', 'max(x, y, 2)', 'x!', 'mod(x, 3)', '5 % 3', 'x > 2', 'x = 2', '+x', '--x',
    'pi', 'e', 'i', '2i', 'sqrt(-4)', 'z + 1', '0 * z', 'z^0', '3 cm', 'Infinity', '1/Infinity', '0/0', '1/0', 'x^0', '0^x', '[x, y]', 'true', '"x"',
    '1e200 * 1e200 * x', '2^(1000x)', 'cos(x', 'nothing(x)',
  ]
  const at = [-1000, -9, -8, -2.5, -1, -0.5, -0, 0, 1e-9, 1 / 3, 0.5, 1, 2, 3, 8, 10, 27, 1e6]

  it('is what math.js says, everywhere', () => {
    const different: string[] = []
    for (const line of lines) {
      for (const read of [math.parse.bind(math), compileExpression]) {
        let node
        try {
          node = read(line)
        } catch {
          continue // not a line at all
        }
        const compiled = node.compile()
        for (const x of at)
          for (const y of [-3, -0, 0.5, 2, 3]) {
            let value: unknown
            try {
              value = compiled.evaluate({ x, y })
            } catch {
              value = 'undef'
            }
            const expected = typeof value === 'number' && Number.isFinite(value) ? value : 'undef'
            const found = evalNode(node, { x, y })
            if (!Object.is(found, expected)) different.push(`${line} at (${x}, ${y}): ${found}, math.js says ${expected}`)
          }
      }
    }
    expect(different).toEqual([])
  })
})
