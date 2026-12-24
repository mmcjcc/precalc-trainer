import { describe, expect, it } from 'vitest'
import { testGolden, testSatItems } from '../../testkit'
import { disagreements, mcItems, near, places, plain, read, templateOf, valueOf } from './advanced.checks'
import type { MathTemplate } from '../../math/kit'
import type { SatMcItem } from '../../types'
import golden from './golden/adv.nonlinear-functions.json'
import def from './adv.nonlinear-functions.items'

testSatItems(def)
testGolden(def, golden)

const figureOf = (item: SatMcItem) => {
  const [s] = item.stimulus
  if (s?.kind !== 'figure') throw new Error(`${item.ref}: no figure`)
  return s.figure
}

describe('worked by hand', () => {
  it('f(x) = 2(x + 3)(x - 5): zeros -3 and 5, turning at x = 1, f(1) = 2 · 4 · (-4) = -32', () => {
    const built = (templateOf(def, 'st.nf-min') as MathTemplate).build({ a: 2, r: -3, s: 5 })!
    expect(plain(built.question)).toBe('The function f is defined by f(x) = 2(x + 3)(x − 5). What is the minimum value of f(x)?')
    expect(built.answer).toBe(-32)
    // The x, f(0), a left out, the sign, no halving, one halving, the 2 squared as well: (2 · 4)^2 = 64.
    expect(built.pool.map((w) => w.value)).toEqual([1, -30, -16, 32, -128, -64, -64])
  })

  it('vertex (2, 3) and the point (4, 1): 1 = 4a + 3, a = -1/2, f(0) = -2 + 3 = 1', () => {
    // That point is the mirror of the y-intercept, so it is refused; (3, 5) gives a = 2 and f(0) = 11.
    const t = templateOf(def, 'st.nf-vertex-point') as MathTemplate
    expect(t.build({ a: t.space.a!.find((v) => plain(JSON.stringify(v)).includes('-1')), h: 2, k: 3, w: 2 })).toBeNull()
    expect(t.build({ a: 2, h: 2, k: 3, w: 1 })!.answer).toEqual({ n: 11, d: 1 })
  })
})

describe('solved again from the printed question', () => {
  const check = (id: string, holds: Parameters<typeof disagreements>[2]) => expect(disagreements(def, id, holds)).toEqual([])

  it('st.nf-eval: the number put into the printed rule', () => {
    check('st.nf-eval', (choice, item) => {
      const [rule, x] = read(item, /f\(x\) = (.+)\. What is the value of f\((.+)\)\?/)
      return near(valueOf(rule!, { x: valueOf(x!) }), valueOf(choice))
    })
  })

  it('st.nf-expmodel: the right start, and the right percent after one and after two steps', () => {
    check('st.nf-expmodel', (choice, item) => {
      const [start, way, p] = read(item, /(\d[\d,]*).* (grows|falls) by (\d+)%/)
      const [A, step] = [Number(start!.replace(/,/g, '')), 1 + (way === 'grows' ? 1 : -1) * (Number(p) / 100)]
      return [0, 1, 2].every((t) => near(valueOf(choice.replace('f(t) = ', ''), { t }), A * step ** t))
    })
  })

  it('st.nf-expmeaning: only the right sentence is true of the printed function', () => {
    check('st.nf-expmeaning', (choice, item) => {
      const [A, b, n] = read(item, /P\(t\) = (\d+) · (\d)\^\(t\/(\d+)\)/).map(Number)
      const P = (t: number) => A! * b! ** (t / n!)
      const times = /doubles/.test(choice) ? 2 : /triples/.test(choice) ? 3 : Number(/multiplied by (\d+)/.exec(choice)?.[1])
      const every = /every (\d+) /.exec(choice)
      if (/goes up by/.test(choice)) return near(P(Number(every![1])) - P(0), Number(/by (\d+)/.exec(choice)![1]))
      if (every) return near(P(Number(every[1])) / P(0), times)
      return near(P(1) / P(0), times ** Number(/(\d+) times each/.exec(choice)![1]))
    })
  })

  it('st.nf-double: counted one step at a time', () => {
    check('st.nf-double', (choice, item) => {
      const [A, way, h, T] = read(item, /starts with (\d+) cells.* (doubles|triples) every (\d+) hours.* after (\d+) hours/)
      let cells = Number(A)
      for (let t = Number(h); t <= Number(T); t += Number(h)) cells *= way === 'doubles' ? 2 : 3
      return cells === valueOf(choice)
    })
  })

  it('st.nf-vertex-point: a parabola with that vertex and that height at 0 goes through the point', () => {
    check('st.nf-vertex-point', (choice, item) => {
      const [h, k, p, q] = read(item, /vertex at \((.+?), (.+?)\) and passes through \((.+?), (.+?)\)/).map((s) => valueOf(s))
      const a = (valueOf(choice) - k!) / h! ** 2
      return near(a * (p! - h!) ** 2 + k!, q!)
    })
  })

  it('st.nf-parabola: the drawn curve is the right equation, inside its window, and its description fits', () => {
    check('st.nf-parabola', (choice, item) => {
      const figure = figureOf(item)
      if (figure.kind !== 'plot') throw new Error('no plot')
      const { x, y, items, ariaLabel } = figure.spec
      const [curve] = items
      if (curve?.kind !== 'curve') throw new Error('no curve')
      const points = curve.pieces.flat()
      expect(points.length).toBeGreaterThan(20)
      for (const [px, py] of points) expect(px >= x[0] && px <= x[1] && py >= y[0] - 1e-9 && py <= y[1] + 1e-9).toBe(true)
      const f = (at: number) => valueOf(choice.replace('y = ', ''), { x: at })
      const [, r, s, turn, height] = /x-axis at (\S+) and (\S+), and its (?:lowest|highest) point is \((\S+), (\S+)\)/.exec(ariaLabel)!.map((t, i) => (i ? valueOf(t) : 0))
      const drawn = points.every(([px, py]) => Math.abs(f(px) - py) < 1e-9)
      if (drawn) expect(near(f(r!), 0) && near(f(s!), 0) && near(f(turn!), height!) && (r! + s!) / 2 === turn).toBe(true)
      return drawn
    })
  })

  it('st.nf-min: the least of the values at many points', () => {
    check('st.nf-min', (choice, item) => {
      const [rule] = read(item, /f\(x\) = (.+)\. What/)
      return near(Math.min(...Array.from({ length: 81 }, (_, i) => valueOf(rule!, { x: i / 2 - 20 }))), valueOf(choice))
    })
  })

  it('st.nf-shift: every point of f, moved, is on g', () => {
    check('st.nf-shift', (choice, item) => {
      const [rule, across, side, along, way] = read(item, /f\(x\) = (.+?)\. The.* shifted (\d) units? (right|left) and (\d) units? (up|down)/)
      const [h, k] = [Number(across) * (side === 'right' ? 1 : -1), Number(along) * (way === 'up' ? 1 : -1)]
      return [-3, 0, 1, 4].every((x) => near(valueOf(choice.replace('g(x) = ', ''), { x: x + h }), valueOf(rule!, { x }) + k))
    })
  })

  it('st.nf-table-factor: the right factor is 0 at an input with output 0, and the table rules the others out', () => {
    check('st.nf-table-factor', (choice, item) => {
      const figure = figureOf(item)
      if (figure.kind !== 'table') throw new Error('no table')
      const [xs, ys] = [figure.spec.head.slice(1), figure.spec.rows[0]!.slice(1)].map((r) => r.map((v) => valueOf(v)))
      const at = xs!.indexOf(-valueOf(choice, { x: 0 }))
      expect(at).toBeGreaterThanOrEqual(0)
      return ys![at] === 0
    })
  })
})

it('the last step states the answer, and a calculator tip comes before it', () => {
  for (const id of ['st.nf-min']) {
    for (const item of mcItems(def, id, 60)) {
      const steps = item.solution.map(plain)
      expect(steps.slice(0, -1).some((s) => s.includes('graphing calculator')), item.ref).toBe(true)
      expect(steps.at(-1)!.endsWith(` ${plain(item.choices.find((c) => c.right)!.text)}.`), `${item.ref}: ${steps.at(-1)}`).toBe(true)
    }
  }
})

it('st.nf-min: the right answer stands in every place at least 6% of the time', () => {
  expect(Math.min(...places(def, 'st.nf-min'))).toBeGreaterThanOrEqual(6)
})

describe('the right answer stands in no place more than 45% of the time', () => {
  for (const id of ['st.nf-eval', 'st.nf-double', 'st.nf-vertex-point', 'st.nf-min']) {
    it(id, () => expect(Math.max(...places(def, id))).toBeLessThanOrEqual(45))
  }
})
