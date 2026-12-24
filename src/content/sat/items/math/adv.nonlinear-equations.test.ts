import { describe, expect, it } from 'vitest'
import { testGolden, testSatItems } from '../../testkit'
import { disagreements, mcItems, near, places, plain, read, templateOf, valueOf } from './advanced.checks'
import type { MathTemplate } from '../../math/kit'
import golden from './golden/adv.nonlinear-equations.json'
import def from './adv.nonlinear-equations.items'

testSatItems(def)
testGolden(def, golden)

describe('worked by hand', () => {
  it('3x^2 + 12x + c touches the axis at x = -2: 12 - 24 + c = 0, c = 12', () => {
    const built = (templateOf(def, 'st.ne-disc') as MathTemplate).build({ a: 3, b: 12 })!
    expect(built.answer).toEqual({ n: 12, d: 1 })
    // 144/3, the x itself, the sign, 12/12 for b not squared, 144/6, 144 not divided at all.
    expect(built.pool.map((w) => w.value)).toEqual([...[48, -2, -12, 1, 24].map((n) => ({ n, d: 1 })), 144])
  })

  it('the root of 2x + 3 is x: x^2 - 2x - 3 = 0 gives 3, and -1 does not work', () => {
    // Not a draw of the template (its right side always has a constant); the same with x - 2: sqrt(2x - 1) = x - 2 gives 5 and 1.
    const built = (templateOf(def, 'st.ne-radical') as MathTemplate).build({ c: 2, u: 3, v: 1 })!
    expect(plain(built.question)).toBe('What is the solution of √(2x − 1) = x − 2?')
    expect(built.answer).toBe(5)
  })
})

describe('solved again from the printed question', () => {
  const check = (id: string, holds: Parameters<typeof disagreements>[2]) => expect(disagreements(def, id, holds)).toEqual([])
  const isZero = (v: number) => Math.abs(v) < 1e-8

  it('st.ne-factor: only the right choice is positive and solves the equation', () => {
    check('st.ne-factor', (choice, item) => {
      const [left] = read(item, /solution of (.+) = 0\?/)
      const x = valueOf(choice)
      return x > 0 && isZero(valueOf(left!, { x }))
    })
  })

  it('st.ne-formula: only the right choice solves the equation', () => {
    check('st.ne-formula', (choice, item) => isZero(valueOf(read(item, /solution of (.+) = 0\?/)[0]!, { x: valueOf(choice) })))
  })

  it('st.ne-disc: only with the right c do the two solutions fall together', () => {
    check('st.ne-disc', (choice, item) => {
      const [left] = read(item, /The equation (.+) = 0 has/)
      const f = (x: number) => valueOf(left!, { x, c: valueOf(choice) })
      const [c, up, down] = [f(0), f(1), f(-1)]
      const [a, b] = [(up + down) / 2 - c, (up - down) / 2]
      return isZero(b * b - 4 * a * c)
    })
  })

  it('st.ne-linquad: at the right height the two graphs meet right of the y-axis', () => {
    check('st.ne-linquad', (choice, item) => {
      const [curve, line] = read(item, /graphs of y = (.+) and y = (.+) cross/)
      const start = valueOf(line!, { x: 0 })
      const x = (valueOf(choice) - start) / (valueOf(line!, { x: 1 }) - start)
      return x > 0 && isZero(valueOf(curve!, { x }) - valueOf(line!, { x }))
    })
  })

  it('st.ne-radical: only the right choice makes the first equation true', () => {
    check('st.ne-radical', (choice, item) => {
      const [left, right] = read(item, /solution of (.+) = (.+)\?/)
      const x = valueOf(choice)
      return near(valueOf(left!, { x }), valueOf(right!, { x }))
    })
  })

  it('st.ne-abs: the two solutions, found by trying whole numbers, have the right sum', () => {
    check('st.ne-abs', (choice, item) => {
      const [left, right] = read(item, /solutions of (.+) = (\d+)\?/)
      const found = Array.from({ length: 121 }, (_, i) => i - 60).filter((x) => near(valueOf(left!, { x }), Number(right)))
      expect(found).toHaveLength(2)
      return near(found[0]! + found[1]!, valueOf(choice))
    })
  })

  it('st.ne-literal: with numbers for the letters, only the right choice gives the letter back', () => {
    check('st.ne-literal', (choice, item) => {
      const [whole, outside, first, times, wanted] = read(item, /formula ([A-Z]) = ([a-z])\(([a-z]) \+ (\d+)([a-z])\)/)
      const env = { [outside!]: 3, [first!]: 5, [wanted!]: 7, [whole!]: 3 * (5 + Number(times) * 7) }
      return choice.startsWith(`${wanted!} = `) && near(valueOf(choice.slice(4), env), 7)
    })
  })

  it('st.ne-tangent: only the right height is reached once', () => {
    check('st.ne-tangent', (choice, item) => {
      const [curve] = read(item, /graph of y = (.+) at exactly one point/)
      const f = (x: number) => valueOf(curve!, { x }) - valueOf(choice)
      const [c, up, down] = [f(0), f(1), f(-1)]
      return isZero(((up - down) / 2) ** 2 - 4 * ((up + down) / 2 - c) * c)
    })
  })
})

it('the last step states the answer, and a calculator tip comes before it', () => {
  for (const id of ['st.ne-disc', 'st.ne-tangent']) {
    for (const item of mcItems(def, id, 60)) {
      const steps = item.solution.map(plain)
      expect(steps.slice(0, -1).some((s) => s.includes('graphing calculator')), item.ref).toBe(true)
      expect(steps.at(-1)!.endsWith(` ${plain(item.choices.find((c) => c.right)!.text)}.`), `${item.ref}: ${steps.at(-1)}`).toBe(true)
    }
  }
})

it('st.ne-disc: the right answer stands in every place at least 8% of the time', () => {
  expect(Math.min(...places(def, 'st.ne-disc'))).toBeGreaterThanOrEqual(8)
})

describe('the right answer stands in no place more than 45% of the time', () => {
  for (const id of ['st.ne-factor', 'st.ne-disc', 'st.ne-linquad', 'st.ne-radical', 'st.ne-abs', 'st.ne-tangent']) {
    it(id, () => expect(Math.max(...places(def, id))).toBeLessThanOrEqual(45))
  }
})
