import { describe, expect, it } from 'vitest'
import type { XY } from '@/shared/plot'
import {
  area,
  clipPolyline,
  conicCurve,
  conicPoints,
  halfPlane,
  niceStep,
  polygonClip,
  sampleFunction,
  sampleParametric,
  samplePolar,
  sequencePoints,
  type PlotWindow,
} from './index'

const w10: PlotWindow = { x: [-10, 10], y: [-10, 10] }
const w5: PlotWindow = { x: [-5, 5], y: [-5, 5] }

/** How far the drawn curve strays from the true one, in pixels of a 320 px figure: at the points and halfway between. */
function worstGap(pieces: XY[][], f: (x: number) => number, w: PlotWindow): number {
  const ux = 320 / (w.x[1] - w.x[0])
  const uy = 320 / (w.y[1] - w.y[0])
  let worst = 0
  for (const piece of pieces) {
    for (let i = 1; i < piece.length; i++) {
      const [a, b] = [piece[i - 1]!, piece[i]!]
      for (const t of [0, 0.25, 0.5, 0.75]) {
        const x = a[0] + t * (b[0] - a[0])
        const y = a[1] + t * (b[1] - a[1])
        // Distance to the curve, not only up and down: a steep curve is judged across as well.
        const near = Math.min(...[-2, -1, -0.5, -0.2, 0, 0.2, 0.5, 1, 2].map((d) => Math.hypot(d, (f(x + d / ux) - y) * uy)).filter((d) => !Number.isNaN(d)))
        worst = Math.max(worst, near)
      }
    }
  }
  return worst
}

const xs = (piece: XY[]) => piece.map((p) => p[0])
const endOf = (piece: XY[]) => piece[piece.length - 1]!
const inWindow = (pieces: XY[][], w: PlotWindow) => pieces.flat().every(([x, y]) => x >= w.x[0] && x <= w.x[1] && y >= w.y[0] && y <= w.y[1])

describe('sampleFunction', () => {
  it('draws a straight line with its two ends', () => {
    expect(sampleFunction((x) => x / 2 + 1, w10)).toEqual([[[-10, -4], [10, 6]]])
  })

  it('stays on smooth curves within half a pixel, in few points', () => {
    for (const f of [(x: number) => x * x - 4, Math.sin, (x: number) => x ** 3 / 10 - x, (x: number) => 2 ** x, (x: number) => 3 / (1 + x * x)]) {
      const pieces = sampleFunction(f, w10)
      expect(worstGap(pieces, f, w10)).toBeLessThan(0.5)
      expect(pieces.flat().length).toBeLessThan(260)
      expect(inWindow(pieces, w10)).toBe(true)
    }
  })

  it('keeps an asked point exactly', () => {
    const [piece] = sampleFunction((x) => (x - 1.7) ** 2 - 3, w10, { keep: [1.7] })
    expect(piece).toContainEqual([1.7, -3])
  })

  it.each([
    ['1/x', (x: number) => 1 / x, 0],
    ['a pole between samples', (x: number) => 1 / (x - Math.SQRT2), Math.SQRT2],
    ['a very thin pole', (x: number) => 0.001 / (x - 0.7311), 0.7311],
    ['x/(x² − 1) near 1', (x: number) => (Math.abs(x) < 0.5 ? 0 : x / (x * x - 1)), 1],
  ])('never joins across an asymptote: %s', (_name, f, pole) => {
    for (const options of [{}, { breaks: [pole] }]) {
      const pieces = sampleFunction(f, w10, options)
      expect(pieces.length).toBeGreaterThanOrEqual(2)
      for (const piece of pieces) expect(xs(piece).some((x) => x < pole - 1e-4) && xs(piece).some((x) => x > pole + 1e-4)).toBe(false)
    }
  })

  it('leaves the window at a pole with the same sign on both sides', () => {
    const pieces = sampleFunction((x) => 1 / (x * x), w10)
    expect(pieces).toHaveLength(2)
    expect(endOf(pieces[0]!)[1]).toBe(10)
    expect(pieces[1]![0]![1]).toBe(10)
  })

  it('draws every branch of the tangent and joins none', () => {
    const w: PlotWindow = { x: [-2 * Math.PI, 2 * Math.PI], y: [-3, 3] }
    const pieces = sampleFunction(Math.tan, w)
    expect(pieces).toHaveLength(5)
    for (const piece of pieces) for (let i = 1; i < piece.length; i++) expect(piece[i]![1]).toBeGreaterThan(piece[i - 1]![1])
  })

  it('breaks at a jump, found or announced, and reaches the limit on each side', () => {
    const f = (x: number) => (x < 2 ? x + 1 : -x + 2)
    for (const options of [{}, { breaks: [2] }]) {
      const pieces = sampleFunction(f, w5, options)
      expect(pieces).toHaveLength(2)
      expect(endOf(pieces[0]!)).toEqual([2, 3])
      expect(pieces[1]![0]).toEqual([2, 0])
    }
    // A jump whose middle value is the average of its sides must not pass for a steep line.
    expect(sampleFunction((x) => Math.sign(x), w5)).toHaveLength(2)
    expect(sampleFunction((x) => Math.floor(x), w5).length).toBeGreaterThanOrEqual(10)
    expect(sampleFunction((x) => (x < 1 ? 0 : 0.1), w5)).toHaveLength(2)
  })

  it('does not take a steep curve for a jump', () => {
    expect(sampleFunction((x) => 1000 * x, w10)).toHaveLength(1)
    expect(sampleFunction(Math.cbrt, w10)).toHaveLength(1)
    expect(sampleFunction((x) => Math.atan(200 * x), w5)).toHaveLength(1)
  })

  it('stops where the formula has no value', () => {
    const [root] = sampleFunction((x) => Math.sqrt(x), w10)
    expect(root![0]).toEqual([0, 0])
    const [half] = sampleFunction((x) => Math.sqrt(9 - x * x), w10)
    expect(half![0]).toEqual([-3, 0])
    expect(endOf(half!)).toEqual([3, 0])
    expect(sampleFunction(() => Number.NaN, w10)).toEqual([])
    expect(sampleFunction((x) => Math.log(x), w10)[0]![0]![1]).toBe(-10)
  })

  it('obeys from and to, and an empty range draws nothing', () => {
    expect(sampleFunction((x) => x, w10, { from: -2, to: 3 })).toEqual([[[-2, -2], [3, 3]]])
    expect(sampleFunction((x) => x, w10, { from: 4, to: 4 })).toEqual([])
    expect(sampleFunction((x) => x + 100, w10)).toEqual([])
  })
})

describe('sampleParametric and samplePolar', () => {
  it('runs in the direction of the parameter', () => {
    const [piece] = sampleParametric((t) => t * t - 1, (t) => 2 * t, [-2, 2], w5, { keep: [0] })
    expect(piece![0]).toEqual([3, -4])
    expect(piece).toContainEqual([-1, 0])
    expect(endOf(piece!)).toEqual([3, 4])
  })

  it('closes a circle and stays on it', () => {
    const [piece] = samplePolar(() => 4, w5)
    expect(piece![0]).toEqual([4, 0])
    expect(endOf(piece!)).toEqual([4, 0])
    for (const [x, y] of piece!) expect(Math.hypot(x, y)).toBeCloseTo(4, 3)
  })

  it('puts a negative r on the opposite ray', () => {
    // r = 4 cos θ from 0 to π goes round its circle once; the second half has negative r.
    const [piece] = samplePolar((t) => 4 * Math.cos(t), w5, [0, Math.PI])
    for (const [x, y] of piece!) expect(Math.hypot(x - 2, y)).toBeCloseTo(2, 3)
    expect(Math.min(...piece!.map((p) => p[1]))).toBeCloseTo(-2, 2)
  })

  it('separates the branches of a polar hyperbola', () => {
    const pieces = samplePolar((t) => 3 / (1 + 2 * Math.cos(t)), w10)
    expect(pieces.length).toBeGreaterThanOrEqual(2)
    // Its Cartesian form: (x − 2)² − y²/3 = 1.
    for (const [x, y] of pieces.flat()) if (Math.abs(x) < 9.9 && Math.abs(y) < 9.9) expect(Math.abs((x - 2) ** 2 - (y * y) / 3 - 1)).toBeLessThan(0.05)
  })
})

describe('conics', () => {
  it('gives the key points of each kind', () => {
    expect(conicPoints({ kind: 'ellipse', center: [1, 2], a: 5, b: 3, axis: 'y' })).toMatchObject({ vertices: [[1, -3], [1, 7]], foci: [[1, -2], [1, 6]], covertices: [[-2, 2], [4, 2]] })
    const h = conicPoints({ kind: 'hyperbola', center: [0, 0], a: 3, b: 4, axis: 'x' })
    expect(h.foci).toEqual([[-5, 0], [5, 0]])
    expect(h.asymptotes[0]).toBeCloseTo(4 / 3)
    expect(conicPoints({ kind: 'hyperbola', center: [0, 0], a: 3, b: 4, axis: 'y' }).asymptotes[0]).toBeCloseTo(3 / 4)
    expect(conicPoints({ kind: 'parabola', vertex: [1, 1], p: -2, axis: 'y' })).toMatchObject({ foci: [[1, -1]], directrix: { y: 3 } })
    expect(conicPoints({ kind: 'parabola', focus: [3, 1], p: 2, axis: 'x' })).toMatchObject({ vertices: [[1, 1]], directrix: { x: -1 } })
  })

  it('draws curves that satisfy their equations and pass through their vertices', () => {
    const [ellipse] = conicCurve({ kind: 'ellipse', center: [1, 2], a: 5, b: 3, axis: 'y' }, w10)
    for (const [x, y] of ellipse!) expect((x - 1) ** 2 / 9 + (y - 2) ** 2 / 25).toBeCloseTo(1, 3)
    expect(ellipse).toContainEqual([1, 7])
    const branches = conicCurve({ kind: 'hyperbola', center: [0, 0], a: 3, b: 2, axis: 'x' }, w10)
    expect(branches).toHaveLength(2)
    for (const [x, y] of branches.flat()) expect(x ** 2 / 9 - y ** 2 / 4).toBeCloseTo(1, 1)
    expect(branches[0]).toContainEqual([-3, 0])
    expect(branches[1]).toContainEqual([3, 0])
    const [parabola] = conicCurve({ kind: 'parabola', focus: [1, 1], p: -1, axis: 'x' }, w10)
    for (const [x, y] of parabola!) expect((y - 1) ** 2).toBeCloseTo(-4 * (x - 2), 1)
    expect(parabola).toContainEqual([2, 1])
  })

  it('cuts a conic that is larger than the window into pieces inside it', () => {
    const pieces = conicCurve({ kind: 'circle', center: [0, 0], r: 6 }, w5)
    expect(pieces.length).toBeGreaterThanOrEqual(4)
    expect(inWindow(pieces, w5)).toBe(true)
  })
})

describe('clipping, regions, steps', () => {
  it('cuts a polyline at the edges, one piece for each stretch inside', () => {
    expect(clipPolyline([[-10, 0], [10, 0]], w5)).toEqual([[[-5, 0], [5, 0]]])
    expect(clipPolyline([[0, 0], [0, 10], [2, 10], [2, 0]], w5)).toEqual([[[0, 0], [0, 5]], [[2, 5], [2, 0]]])
    expect(clipPolyline([[6, 6], [9, 9]], w5)).toEqual([])
  })

  it('shades the right side of a line', () => {
    // y > x/2 − 2 is x − 2y < 4.
    const region = halfPlane({ a: 1, b: -2, c: 4, op: '<' }, w10)
    for (const [x, y] of region) expect(x - 2 * y).toBeLessThanOrEqual(4 + 1e-9)
    expect(region).toContainEqual([-10, 10])
    expect(area(region) + area(halfPlane({ a: 1, b: -2, c: 4, op: '>' }, w10))).toBeCloseTo(400)
    expect(halfPlane({ a: 1, b: 0, c: 50, op: '<' }, w10)).toHaveLength(4)
    expect(halfPlane({ a: 1, b: 0, c: -50, op: '<' }, w10)).toEqual([])
  })

  it('finds the feasible region of a system', () => {
    const corners = halfPlane(
      [
        { a: 1, b: 1, c: 7, op: '<=' },
        { a: 2, b: 1, c: 10, op: '<=' },
        { a: 1, b: 0, c: 0, op: '>=' },
        { a: 0, b: 1, c: 0, op: '>=' },
      ],
      { x: [-1, 9], y: [-1, 9] },
    )
    expect(corners.map(([x, y]) => `${x + 0},${y + 0}`).sort()).toEqual(['0,0', '0,7', '3,4', '5,0'])
  })

  it('clips a polygon to the window', () => {
    expect(area(polygonClip([[-20, -20], [20, -20], [20, 0], [-20, 0]], w10))).toBeCloseTo(200)
    expect(polygonClip([[11, 11], [12, 11], [12, 12]], w10)).toEqual([])
  })

  it('rules an axis with 1, 2 or 5 times a power of ten', () => {
    expect([niceStep(20, 10), niceStep(20, 20), niceStep(12, 5), niceStep(0.03, 6), niceStep(700, 7), niceStep(1000, 3)]).toEqual([2, 1, 5, 0.005, 100, 500])
    for (const span of [0.004, 0.7, 3, 19, 250, 8e6]) for (const n of [3, 5, 8, 20]) expect(span / niceStep(span, n)).toBeLessThanOrEqual(n + 1e-6)
  })

  it('lists the points of a sequence that are in the window', () => {
    expect(sequencePoints((n) => 2 * n, { x: [0, 10], y: [0, 7] })).toEqual([[1, 2], [2, 4], [3, 6]])
    expect(sequencePoints((n) => n, { x: [0, 2], y: [0, 7] }, 0)).toEqual([[0, 0], [1, 1], [2, 2]])
  })
})
