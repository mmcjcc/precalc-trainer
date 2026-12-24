import { describe, expect, it } from 'vitest'
import type { ChartSpec, PlotItem, PlotSpec, XY } from '@/shared/plot'
import { conicCurve, layoutChart, layoutIssues, layoutPlot, numberLabel, piLabel, sampleFunction, type Drawing } from './index'
import { boxAt, crosses, drawingIssues, overlaps, wrapText } from './drawing'

const plane = (items: PlotItem[], more: Partial<PlotSpec> = {}): PlotSpec => ({ x: [-10, 10], y: [-10, 10], items, ariaLabel: 'A figure.', ...more })
const ticks = (d: Drawing) => d.labels.filter((l) => l.role === 'tick').map((l) => l.text)
const roles = (d: Drawing, role: string) => d.shapes.filter((s) => s.role === role)

/** A repeatable stream of numbers for the random figures. */
function stream(seed: number) {
  let s = seed
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648
    return s / 2147483648
  }
}

describe('layoutPlot', () => {
  it('puts a math point where the grid says it is', () => {
    const d = layoutPlot(plane([{ kind: 'point', at: [5, -5] }]))
    const p = roles(d, 'point')[0]!
    if (p.shape !== 'circle') throw new Error('a point is a circle')
    const five = d.shapes.filter((s) => s.role === 'grid' && s.shape === 'line' && s.from[0] === s.to[0])[15]!
    if (five.shape !== 'line') throw new Error('a grid line is a line')
    expect(p.at[0]).toBeCloseTo(five.from[0], 6)
    expect(p.at[1]).toBeCloseTo(d.frame.t + 0.75 * (d.frame.b - d.frame.t), 6)
  })

  it('keeps units equal on both axes unless told not to', () => {
    const unit = (d: Drawing, x: number, y: number) => [(d.frame.r - d.frame.l) / x, (d.frame.b - d.frame.t) / y]
    for (const [x, y] of [[20, 20], [16, 6], [6, 20]] as const) {
      const [ux, uy] = unit(layoutPlot(plane([], { x: [0, x], y: [0, y] })), x, y)
      expect(ux).toBeCloseTo(uy!, 6)
    }
    const [ux, uy] = unit(layoutPlot(plane([], { x: [0, 100], y: [0, 5], square: false })), 100, 5)
    expect(uy! / ux!).toBeGreaterThan(5)
  })

  it('numbers the usual windows in whole units, with room between the lines', () => {
    for (const n of [3, 4, 5, 6, 8, 10]) {
      const spec = plane([], { x: [-n, n], y: [-n, n] })
      expect(layoutIssues(spec)).toEqual([])
      const d = layoutPlot(spec)
      expect(roles(d, 'grid').length, `window ${n}`).toBe(2 * (2 * n + 1))
      expect(ticks(d)).toContain('0')
      expect(ticks(d).every((t) => /^−?\d+$/.test(t))).toBe(true)
    }
  })

  it('writes π ticks the way a textbook does', () => {
    expect([piLabel(0, 6), piLabel(1, 6), piLabel(3, 6), piLabel(-9, 6), piLabel(6, 6), piLabel(12, 6)]).toEqual(['0', 'π/6', 'π/2', '−3π/2', 'π', '2π'])
    const d = layoutPlot(plane([], { x: [0, 2 * Math.PI], y: [-1, 1], square: false, xPi: 2 }))
    expect(ticks(d).filter((t) => t.includes('π'))).toEqual(['π/2', 'π', '3π/2', '2π'])
  })

  it('writes numbers with a true minus sign and separators', () => {
    expect([numberLabel(-3), numberLabel(0.1 + 0.2), numberLabel(-0), numberLabel(12500), numberLabel(1234.5), numberLabel(999)]).toEqual(['−3', '0.3', '0', '12,500', '1,234.5', '999'])
  })

  it('ends an arrow exactly at its point and keeps a short one visible', () => {
    for (const to of [[4, 3], [0.6, 0.2]] as XY[]) {
      const d = layoutPlot(plane([{ kind: 'vector', from: [0, 0], to }, { kind: 'point', at: to }]))
      const head = roles(d, 'vector-head')[0]!
      const dot = roles(d, 'point')[0]!
      if (head.shape !== 'poly' || dot.shape !== 'circle') throw new Error('shapes')
      expect(head.points[0]![0]).toBeCloseTo(dot.at[0], 6)
      expect(head.points[0]![1]).toBeCloseTo(dot.at[1], 6)
    }
  })

  it('points direction arrows the way the points run', () => {
    const d = layoutPlot(plane([{ kind: 'curve', pieces: [[[-8, 2], [8, 2]]], arrows: true }]))
    for (const s of roles(d, 'direction')) {
      if (s.shape !== 'poly') throw new Error('shape')
      expect(s.points[0]![0]).toBeGreaterThan(s.points[1]![0])
    }
    expect(roles(d, 'direction').length).toBeGreaterThan(0)
  })

  it('opens an angle counterclockwise from its first side, through 0° when it must', () => {
    const arc = (fromDeg: number, toDeg: number) => {
      const s = roles(layoutPlot(plane([{ kind: 'angle', at: [0, 0], fromDeg, toDeg }])), 'angle')[0]!
      if (s.shape !== 'poly') throw new Error('shape')
      return s.points
    }
    const quarter = arc(0, 90)
    expect(quarter[0]![0]).toBeGreaterThan(quarter[quarter.length - 1]![0])
    expect(quarter[quarter.length - 1]![1]).toBeLessThan(quarter[0]![1])
    const across = arc(330, 30)
    // It passes the positive x-axis: the middle is the point farthest right.
    expect(Math.max(...across.map((p) => p[0]))).toBeCloseTo(across[Math.round((across.length - 1) / 2)]![0], 1)
  })

  it('draws the axes alone for grid "none", and numbers them when a step is given', () => {
    const bare = layoutPlot(plane([], { grid: 'none' }))
    expect(roles(bare, 'grid')).toEqual([])
    expect(ticks(bare)).toEqual([])
    expect(ticks(layoutPlot(plane([], { grid: 'none', step: { x: 5, y: 5 } })))).toContain('−5')
  })

  it('names polar rays in degrees or radians', () => {
    const polar = (more: Partial<PlotSpec>) => ticks(layoutPlot(plane([], { x: [-4, 4], y: [-4, 4], grid: 'polar', ...more })))
    expect(polar({})).toEqual(expect.arrayContaining(['30°', '330°', '4']))
    expect(polar({ xPi: 6 })).toEqual(expect.arrayContaining(['π/6', '11π/6', '4']))
  })
})

describe('layoutIssues finds what a student would trip over', () => {
  it('reports what is outside the window', () => {
    expect(layoutIssues(plane([{ kind: 'point', at: [11, 0], label: 'A' }]))).toEqual(['the point A (11, 0) is outside the window'])
    expect(layoutIssues(plane([{ kind: 'vector', from: [0, 0], to: [0, 12] }]))[0]).toMatch(/leaves the window/)
    expect(layoutIssues(plane([{ kind: 'line', through: [0, 30], slope: 0 }]))[0]).toMatch(/misses the window/)
    expect(layoutIssues(plane([{ kind: 'curve', pieces: [[[20, 20], [30, 30]]] }]))[0]).toMatch(/nothing inside/)
    expect(layoutIssues(plane([{ kind: 'vector', from: [1, 1], to: [1, 1] }]))[0]).toMatch(/no length/)
    expect(layoutIssues(plane([{ kind: 'region', points: [] }]))[0]).toMatch(/empty/)
    expect(layoutIssues(plane([], { ariaLabel: ' ' }))[0]).toMatch(/screen reader/)
    expect(layoutIssues(plane([], { x: [3, 3] }))).toEqual(['the window is empty'])
    expect(layoutIssues(plane([{ kind: 'point', at: [Number.NaN, 1] }])).length).toBeGreaterThan(0)
    expect(layoutIssues(plane([{ kind: 'curve', pieces: [[[0, 0], [1, Number.NaN], [2, 0]]] }])).length).toBeGreaterThan(0)
  })

  it('reports ticks that are too close', () => {
    expect(layoutIssues(plane([], { x: [-30, 30], y: [-30, 30], step: { x: 1, y: 5 } })).join()).toMatch(/ticks on the x axis are 4\.\d px apart/)
  })

  it('reports a label that cannot fit anywhere', () => {
    expect(layoutIssues(plane([{ kind: 'point', at: [0, 0], label: 'a label that is far too long to fit inside a graph this narrow' }])).length).toBeGreaterThan(0)
  })

  it('checks the drawing itself, not the placer', () => {
    const d = layoutPlot(plane([{ kind: 'point', at: [2, 2], label: 'A' }, { kind: 'line', through: [0, 0], slope: 0.2 }]))
    expect(drawingIssues(d)).toEqual([])
    const a = d.labels.find((l) => l.text === 'A')!
    const moved = (x: number, y: number): Drawing => ({ ...d, labels: d.labels.map((l) => (l === a ? { ...l, x, y, box: boxAt(x, y, l.text, l.size) } : l)) })
    const dot = d.dots[0]!
    expect(drawingIssues(moved(dot.l, dot.t)).join()).toMatch(/covers a point/)
    const [p, q] = d.strokes[0]!
    expect(drawingIssues(moved((p[0] + 2 * q[0]) / 3, (p[1] + 2 * q[1]) / 3)).join()).toMatch(/sits on a line/)
    expect(drawingIssues(moved(-3, 20)).join()).toMatch(/outside the figure/)
    const tick = d.labels.find((l) => l.role === 'tick')!
    expect(drawingIssues(moved(tick.x, tick.y)).join()).toMatch(/tick .* covers label "A"/)
  })

  const axis = (min: number, max: number, step: number) => ({ label: 'Value', min, max, step })
  it('reports data that a chart cannot show', () => {
    const issues = (spec: object) => layoutIssues({ ariaLabel: 'A chart.', ...spec } as ChartSpec).join(' | ')
    expect(issues({ kind: 'scatter', x: axis(0, 5, 1), y: axis(0, 5, 1), points: [[6, 1]] })).toMatch(/\(6, 1\) is off the axes/)
    expect(issues({ kind: 'line', x: axis(0, 5, 1), y: axis(0, 5, 1), series: [{ label: 'P', points: [[0, 0], [5, 7]] }] })).toMatch(/leaves the axes/)
    expect(issues({ kind: 'bar', y: axis(0, 5, 1), bars: [{ label: 'A', values: [9] }] })).toMatch(/off the axis/)
    expect(issues({ kind: 'bar', y: axis(0, 5, 1), bars: [{ label: 'A', values: [1, 2] }] })).toMatch(/need a name/)
    expect(issues({ kind: 'bar', y: axis(0, 5, 1), bars: Array.from({ length: 7 }, () => ({ label: 'Wednesday', values: [1] })) })).toMatch(/covers/)
    expect(issues({ kind: 'histogram', x: axis(0, 5, 1), y: axis(0, 5, 1), bins: [{ from: 0, to: 9, count: 1 }] })).toMatch(/off the axes/)
    expect(issues({ kind: 'dot', axis: axis(0, 5, 1), values: [2, 2.05] })).toMatch(/run into each other/)
    expect(issues({ kind: 'box', axis: axis(0, 9, 1), plots: [{ min: 1, q1: 4, median: 3, q3: 5, max: 6 }] })).toMatch(/out of order/)
    expect(issues({ kind: 'scatter', x: axis(0, 0, 1), y: axis(0, 5, 1), points: [] })).toMatch(/empty/)
  })
})

describe('charts are true to their numbers', () => {
  it('gives a bar and a bin the height of its value', () => {
    const d = layoutChart({
      kind: 'histogram',
      ariaLabel: 'Counts.',
      x: { label: '', min: 0, max: 30, step: 10 },
      y: { label: '', min: 0, max: 10, step: 2 },
      bins: [{ from: 0, to: 10, count: 5 }, { from: 10, to: 30, count: 10 }],
    })
    const [a, b] = roles(d, 'bar').map((s) => (s.shape === 'rect' ? s.box : null))
    const h = d.frame.b - d.frame.t
    expect(a!.b - a!.t).toBeCloseTo(h / 2, 6)
    expect(b!.b - b!.t).toBeCloseTo(h, 6)
    expect(b!.r - b!.l).toBeCloseTo(2 * (a!.r - a!.l), 6)
  })

  it('hangs a negative bar below zero', () => {
    const d = layoutChart({ kind: 'bar', ariaLabel: 'Changes.', y: { label: '', min: -10, max: 10, step: 5 }, bars: [{ label: 'A', values: [-10] }] })
    const bar = roles(d, 'bar')[0]!
    if (bar.shape !== 'rect') throw new Error('shape')
    expect(bar.box.t).toBeCloseTo((d.frame.t + d.frame.b) / 2, 6)
    expect(bar.box.b).toBeCloseTo(d.frame.b, 6)
  })

  it('stacks one dot for every value', () => {
    const d = layoutChart({ kind: 'dot', ariaLabel: 'Dots.', axis: { label: '', min: 0, max: 5, step: 1 }, values: [1, 1, 1, 4] })
    expect(roles(d, 'point')).toHaveLength(4)
    expect(new Set(roles(d, 'point').map((s) => (s.shape === 'circle' ? `${s.at[0]},${s.at[1]}` : ''))).size).toBe(4)
  })

  it('leaves out the numbers of an axis with step 0', () => {
    const d = layoutChart({ kind: 'line', ariaLabel: 'Energy.', x: { label: 'Reaction progress', min: 0, max: 10, step: 0 }, y: { label: 'Energy (kJ)', min: 0, max: 40, step: 10 }, series: [{ points: [[0, 5], [10, 20]] }] })
    expect(ticks(d)).toEqual(['0', '10', '20', '30', '40'])
    expect(drawingIssues(d)).toEqual([])
  })

  it('starts the numbers of an axis at its own minimum', () => {
    const d = layoutChart({ kind: 'dot', ariaLabel: 'Dots.', axis: { label: '', min: 5, max: 25, step: 10 }, values: [15] })
    expect(ticks(d)).toEqual(['5', '15', '25'])
  })

  it('wraps a long name at its spaces', () => {
    expect(wrapText('Solubility (g per 100 g of water)', 120, 12).length).toBeGreaterThan(1)
    expect(wrapText('Solubility (g per 100 g of water)', 120, 12).join(' ')).toBe('Solubility (g per 100 g of water)')
  })
})

describe('labels find room on random figures', () => {
  const pick = (r: () => number, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1))
  const trouble = (make: (r: () => number) => PlotSpec, count = 150) => {
    const bad: string[] = []
    for (let seed = 1; seed <= count; seed++) {
      const r = stream(seed * 7919)
      for (let k = 0; k < 3; k++) r()
      const issues = layoutIssues(make(r))
      if (issues.length) bad.push(`${seed}: ${issues.join('; ')}`)
    }
    return bad
  }

  it('two vectors, their sum and its angle', () => {
    const vec = (r: () => number): XY => {
      const v: XY = [pick(r, -4, 4), pick(r, -4, 4)]
      return Math.hypot(...v) < 2 ? [3, 4] : v
    }
    const bad = trouble((r) => {
      const u = vec(r)
      let v = vec(r)
      // Parallel or opposite vectors lie on top of each other, which no lesson would draw.
      if (Math.abs(u[0] * v[1] - u[1] * v[0]) < 4) v = [-u[1], u[0]]
      const sum: XY = [u[0] + v[0], u[1] + v[1]]
      return plane([
        { kind: 'vector', from: [0, 0], to: u, label: 'u' },
        { kind: 'vector', from: u, to: sum, label: 'v', color: 'teal' },
        { kind: 'vector', from: [0, 0], to: sum, label: 'u + v', color: 'coral' },
      ])
    })
    expect(bad).toEqual([])
  })

  it('an ellipse with its center, vertices and foci named', () => {
    const bad = trouble((r) => {
      const h = pick(r, -2, 2)
      const k = pick(r, -2, 2)
      const a = pick(r, 5, 7)
      const b = pick(r, 2, 4)
      const c = Math.sqrt(a * a - b * b)
      return plane([
        { kind: 'curve', pieces: conicCurve({ kind: 'ellipse', center: [h, k], a, b, axis: 'x' }, { x: [-10, 10], y: [-10, 10] }) },
        { kind: 'point', at: [h, k], label: 'C' },
        { kind: 'point', at: [h - a, k], label: 'V₁' },
        { kind: 'point', at: [h + a, k], label: 'V₂' },
        { kind: 'point', at: [h - c, k], label: 'F₁', color: 'coral' },
        { kind: 'point', at: [h + c, k], label: 'F₂', color: 'coral' },
      ])
    })
    expect(bad).toEqual([])
  })

  it('a parabola and a line with their coordinates written out', () => {
    const bad = trouble((r) => {
      const h = pick(r, -4, 4)
      const k = pick(r, -8, -1)
      const p = pick(r, -3, 1)
      const q = p + pick(r, 2, 4)
      const f = (x: number) => (x - h) ** 2 / 2 + k
      const w = { x: [-10, 10] as [number, number], y: [-10, 10] as [number, number] }
      const points = [h + p, h + q].filter((x) => Math.abs(f(x)) <= 10 && Math.abs(x) <= 10)
      return plane([
        { kind: 'curve', pieces: sampleFunction(f, w), label: 'f' },
        { kind: 'line', through: [h + p, f(h + p)], slope: (f(h + q) - f(h + p)) / (q - p), color: 'coral' },
        ...points.map((x): PlotItem => ({ kind: 'point', at: [x, f(x)], label: `(${numberLabel(x)}, ${numberLabel(f(x))})` })),
      ])
    })
    expect(bad).toEqual([])
  })

  it('never puts a label on a point or on another label, small or full size', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const r = stream(seed * 104729)
      const at = (): XY => [pick(r, -9, 9), pick(r, -9, 9)]
      const spec = plane(Array.from({ length: 6 }, (_, i): PlotItem => ({ kind: 'point', at: at(), label: 'ABCDEF'[i]! })))
      const places = new Set(spec.items.map((i) => (i.kind === 'point' ? i.at.join() : '')))
      if (places.size < 6) continue
      for (const small of [false, true]) {
        const d = layoutPlot(spec, { small })
        const named = d.labels.filter((l) => l.role === 'label')
        expect(named).toHaveLength(6)
        for (const l of named) {
          expect(d.dots.some((dot) => overlaps(dot, l.box)), `seed ${seed}`).toBe(false)
          expect(named.some((o) => o !== l && overlaps(o.box, l.box)), `seed ${seed}`).toBe(false)
          expect(d.strokes.some((s) => crosses(s, l.box))).toBe(false)
        }
      }
    }
  })
})
