// @vitest-environment jsdom
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import type { GeoFigureSpec, ModuleId } from '@/shared/types'
import { GeoFigure } from './GeoFigure'

type Box = { l: number; t: number; r: number; b: number }

/** Every figure inside a problem: the one with the question and the ones shown later. */
function figuresIn(value: unknown, out: GeoFigureSpec[] = [], seen = new Set<unknown>()): GeoFigureSpec[] {
  if (!value || typeof value !== 'object' || seen.has(value)) return out
  seen.add(value)
  const spec = value as GeoFigureSpec
  if (Array.isArray(spec.points) && spec.points[0]?.id !== undefined && spec.ariaLabel) out.push(spec)
  else for (const part of Object.values(value)) figuresIn(part, out, seen)
  return out
}

const num = (el: Element, name: string) => Number(el.getAttribute(name))

/** The ink of a drawn text: digits and letters about 7 px wide at 13 px, 10 px high. */
function inkOf(el: Element): Box {
  const size = num(el, 'font-size')
  const w = [...(el.textContent ?? '')].reduce((sum, c) => sum + (' .,'.includes(c) ? 0.28 : 0.55) * size, 0)
  const anchor = el.getAttribute('text-anchor')
  const l = num(el, 'x') - (anchor === 'middle' ? w / 2 : anchor === 'end' ? w : 0)
  // Without dominant-baseline the y is the baseline.
  const middle = num(el, 'y') - (el.getAttribute('dominant-baseline') === 'middle' ? 0 : size * 0.3)
  return { l, t: middle - size * 0.36, r: l + w, b: middle + size * 0.36 }
}

function crosses(line: Element, box: Box): boolean {
  const [x1, y1] = [num(line, 'x1'), num(line, 'y1')]
  const [dx, dy] = [num(line, 'x2') - x1, num(line, 'y2') - y1]
  let lo = 0
  let hi = 1
  for (const [p, q] of [[-dx, x1 - box.l], [dx, box.r - x1], [-dy, y1 - box.t], [dy, box.b - y1]] as const) {
    if (p === 0) {
      if (q < 0) return false
    } else if (p < 0) lo = Math.max(lo, q / p)
    else hi = Math.min(hi, q / p)
  }
  // A corner that is only grazed does not count.
  return (hi - lo) * Math.hypot(dx, dy) > 3
}

/** Do two drawn lines cross? Touching at an end does not count. */
function cut(p: Element, q: Element): boolean {
  const [a, b, c, d] = [p, q].flatMap((line) => [[num(line, 'x1'), num(line, 'y1')], [num(line, 'x2'), num(line, 'y2')]]) as [number, number][] as [[number, number], [number, number], [number, number], [number, number]]
  const side = (u: [number, number], v: [number, number], w: [number, number]) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0])
  return side(a, b, c) * side(a, b, d) < -1 && side(c, d, a) * side(c, d, b) < -1
}

/** What a reader would see: a label on a line, on another label's leader line, on another text, or outside the figure; a dimension line across a side. */
function flaws(spec: GeoFigureSpec): string[] {
  const { container, unmount } = render(<GeoFigure spec={spec} />)
  const svg = container.querySelector('svg')!
  const [, , width, height] = svg.getAttribute('viewBox')!.split(' ').map(Number) as [number, number, number, number]
  const lines = [...svg.querySelectorAll('[data-geo="segment"] > line, [data-geo="line"], [data-geo="ray"]')]
  const leaders = [...svg.querySelectorAll('[data-geo="leader"]')]
  const texts = [...svg.querySelectorAll('text')].map((el) => ({ el, name: el.textContent ?? '', box: inkOf(el) }))
  const out: string[] = []
  for (const line of svg.querySelectorAll('[data-geo="dimension"] > line')) if (lines.some((side) => cut(line, side))) out.push(`the dimension line of ${line.parentElement!.textContent} crosses a side`)
  texts.forEach(({ el, name, box }, i) => {
    if (lines.some((line) => crosses(line, box))) out.push(`${name} is on a line`)
    if (leaders.some((line) => line.parentElement !== el.parentElement && crosses(line, box))) out.push(`${name} is on a leader line`)
    for (const other of texts.slice(i + 1)) if (box.l < other.box.r && other.box.l < box.r && box.t < other.box.b && other.box.t < box.b) out.push(`${name} is on ${other.name}`)
    if (box.l < 0 || box.t < 0 || box.r > width || box.b > height) out.push(`${name} is outside`)
  })
  unmount()
  return out
}

const TYPES: [ModuleId, string][] = [
  ['geoIsosceles', 'gi.solve'],
  ['geoCongruence', 'gc.solve'],
  ['obliqueTriangles', 'ot.sines'],
  ['obliqueTriangles', 'ot.cosines'],
  ['obliqueTriangles', 'ot.ambiguous'],
  ['obliqueTriangles', 'ot.area'],
  ['obliqueTriangles', 'ot.choose'],
  ['geoCoordinate', 'cg.classify'],
  ['geoParallelograms', 'gq.coords'],
  ['geoSegments', 'gs.coord'],
]

describe('labels in a drawn figure', () => {
  it.each(TYPES)('%s %s: no label on a line or on another label', (module, template) => {
    const found: string[] = []
    let figures = 0
    for (let seed = 1; seed <= 80; seed++) {
      for (const spec of figuresIn(generateProblem(module, template, seed))) {
        figures++
        for (const flaw of flaws(spec)) found.push(`${seed}: ${flaw}`)
      }
    }
    expect(figures).toBeGreaterThan(0)
    expect(found).toEqual([])
  }, 60_000)

  /** Where a segment's label is drawn, measured across the segment: above it is positive. */
  const above = (spec: GeoFigureSpec, text: string) => {
    const { container, unmount } = render(<GeoFigure spec={spec} />)
    const label = [...container.querySelectorAll('[data-geo="seg-label"]')].find((el) => el.textContent === text)!
    const line = label.parentElement!.querySelector('line')!
    unmount()
    const mid = [(num(line, 'x1') + num(line, 'x2')) / 2, (num(line, 'y1') + num(line, 'y2')) / 2] as const
    return { up: mid[1] - num(label, 'y'), off: Math.hypot(num(label, 'x') - mid[0], num(label, 'y') - mid[1]) }
  }
  const triangle = (label: string, apex: [number, number]): GeoFigureSpec => ({
    ariaLabel: 'A triangle.',
    points: [{ id: 'A', x: 0, y: 0, label: 'A', labelSide: 'left' }, { id: 'B', x: 4, y: 0, label: 'B', labelSide: 'below' }, { id: 'C', x: apex[0], y: apex[1], label: 'C', labelSide: 'above' }],
    segments: [{ from: 'A', to: 'B', label, labelSide: 'above' }, { from: 'B', to: 'C' }, { from: 'C', to: 'A' }],
  })

  it('a label with room stays 14 px above its side', () => {
    expect(above(triangle('12', [2, 8]), '12')).toEqual({ up: 14, off: 14 })
  })

  it('a label inside a narrow corner goes to the other side of its side', () => {
    const { up, off } = above(triangle('3x − 28', [14, 9]), '3x − 28')
    expect(up).toBeLessThan(0)
    expect(off).toBeLessThan(20)
  })

  it('a long label on a slanted side moves out until it is clear of it', () => {
    const slanted: GeoFigureSpec = { ariaLabel: 'A segment.', points: [{ id: 'A', x: 0, y: 0, label: 'A' }, { id: 'B', x: 4, y: 8, label: 'B' }], segments: [{ from: 'A', to: 'B', label: '12x − 104' }] }
    expect(above(slanted, '12x − 104').off).toBeGreaterThan(20)
    expect(flaws(slanted)).toEqual([])
  })

  it('no grid line is drawn over an axis', () => {
    const spec: GeoFigureSpec = { ariaLabel: 'A point on a grid.', points: [{ id: 'P', x: 1, y: 2 }], grid: { xMin: -3, xMax: 3, yMin: -3, yMax: 3 } }
    const { container } = render(<GeoFigure spec={spec} />)
    const strokes = [...container.querySelectorAll('[data-geo=grid] line')].map((l) => l.getAttribute('stroke'))
    expect(strokes).toHaveLength(14)
    expect(new Set(strokes.slice(-2)).size).toBe(1)
    expect(strokes.slice(0, -2)).not.toContain(strokes.at(-1))
  })

  it('a labeled segment without a length is drawn, too', () => {
    const spec: GeoFigureSpec = { ariaLabel: 'A point.', points: [{ id: 'A', x: 1, y: 1 }, { id: 'B', x: 1, y: 1 }, { id: 'C', x: 4, y: 2 }], segments: [{ from: 'A', to: 'B', label: '0' }] }
    expect(above(spec, '0').off).toBe(0)
  })

  it('a named piece of a line is no thicker than the line', () => {
    const spec: GeoFigureSpec = {
      ariaLabel: 'A line and a segment.',
      points: [{ id: 'A', x: 0, y: 0 }, { id: 'B', x: 8, y: 4 }, { id: 'C', x: 2, y: 1 }, { id: 'D', x: 5, y: 0 }],
      lines: [{ through: ['A', 'B'] }],
      segments: [{ from: 'A', to: 'C', label: 'p' }, { from: 'C', to: 'D' }],
    }
    const { container, unmount } = render(<GeoFigure spec={spec} />)
    const widths = [...container.querySelectorAll('[data-geo="line"], [data-geo="segment"] > line')].map((el) => num(el, 'stroke-width'))
    unmount()
    expect(widths).toEqual([2, 2, 2.5])
  })

  it('the name of an axis steps aside for a point’s letter', () => {
    const at = (x: number, y: number): GeoFigureSpec => ({ ariaLabel: 'A point.', points: [{ id: 'Q', x, y, label: 'Q', labelSide: 'above' }], grid: { xMin: -8, xMax: 8, yMin: -8, yMax: 8 } })
    for (const [x, y] of [[0, 7], [1, 7], [-1, 7], [7, 0], [7, 1], [7, -1]] as const) expect(flaws(at(x, y))).toEqual([])
  })
})
