/**
 * Displays of data, laid out: a ChartSpec becomes shapes and labels in pixels (drawing.ts). Every axis is numbered from
 * its own `min` every `step`; `step: 0` draws an axis without numbers (an energy diagram's "Reaction progress"). The
 * vertical axis's name stands above the graph, written level, because a sideways one is hard to read on a phone.
 */
import type { AxisSpec, ChartSpec, InkColor, XY } from '@/shared/plot'
import {
  boxAt,
  everyNth,
  FULL_WIDTH,
  MIN_TICK_PX,
  numberLabel,
  SMALL_WIDTH,
  textWidth,
  TICK_FACTORS,
  wrapText,
  type Box,
  type Drawing,
  type Ink,
  type PlacedLabel,
  type Shape,
} from './drawing'
import { clipPolyline } from './geometry'
import { alongCurve, aroundPoint, placeLabels, type LabelRequest } from './place'
import { lines, thinned, type LayoutOptions } from './plotLayout'

/** Colours of several series, light and dark in turn so that they differ without colour vision too. */
export const SERIES_COLORS: readonly InkColor[] = ['navy', 'gold', 'teal', 'coral', 'gray']

/** The values an axis is marked at. */
export function axisTicks(a: AxisSpec): number[] {
  if (!(a.step > 0) || !(a.max > a.min)) return []
  const n = Math.floor((a.max - a.min) / a.step + 1e-9)
  return Array.from({ length: Math.min(n, 400) + 1 }, (_, i) => Number((a.min + i * a.step).toPrecision(12)))
}

export function layoutChart(spec: ChartSpec, { small = false }: LayoutOptions = {}): Drawing {
  const W = small ? SMALL_WIDTH : FULL_WIDTH
  const tickSize = small ? 10 : 11
  const nameSize = small ? 11 : 12
  const labelSize = small ? 11 : 13
  const notes: string[] = []
  const shapes: Shape[] = []
  const labels: PlacedLabel[] = []
  const strokes: [XY, XY][] = []
  const dots: Box[] = []
  const tickGaps: Drawing['tickGaps'] = []
  const thick = small ? 2 : 2.5
  if (!spec.ariaLabel.trim()) notes.push('the figure has no words for a screen reader')

  const thin = (a: AxisSpec, px: number): AxisSpec => ({ ...a, step: a.step * everyNth(small && a.step > 0, (a.step / (a.max - a.min)) * px) })
  const across: AxisSpec | null = 'axis' in spec ? thin(spec.axis, W - 24) : 'x' in spec ? thin(spec.x, W - 44) : null
  const up: AxisSpec | null = 'y' in spec ? thin(spec.y, (W - 52) * 0.85) : null
  for (const a of [across, up]) {
    if (a && !(a.max > a.min)) return { width: W, height: 40, frame: { l: 0, t: 0, r: W, b: 40 }, shapes, labels, strokes, dots, tickGaps, notes: [`the axis "${a.label}" is empty`] }
  }

  // ---- the room above and to the left ----
  const yTicks = up ? axisTicks(up) : []
  const yWide = Math.max(0, ...yTicks.map((v) => textWidth(numberLabel(v), tickSize)))
  const xTicks = across ? axisTicks(across) : []
  const xText = (i: number) => numberLabel(xTicks[i]!)
  const firstHalf = xTicks.length ? textWidth(xText(0), tickSize) / 2 : 0
  const lastHalf = xTicks.length ? textWidth(xText(xTicks.length - 1), tickSize) / 2 : 0
  const left = Math.max(up ? yWide + 9 : 0, firstHalf + 2, 10)
  const right = Math.max(lastHalf + 2, 8)
  let top = 9
  if (up?.label) {
    const title = wrapText(up.label, W - 8, nameSize)
    labels.push(...lines(title, 2, 3, nameSize, 'axis', 'start'))
    top = 3 + title.length * (nameSize + 2) + 9
  }
  const frame: Box = { l: left, r: W - right, t: top, b: top + 1 }

  // The colour key of grouped bars.
  const names = spec.kind === 'bar' ? (spec.series ?? []) : []
  if (names.length) {
    let x = frame.l
    let y = top - 3
    names.forEach((name, i) => {
      const w = 14 + textWidth(name, nameSize)
      if (x > frame.l && x + w > W - 2) {
        x = frame.l
        y += nameSize + 5
      }
      shapes.push({ shape: 'rect', box: { l: x, r: x + 10, t: y, b: y + 10 }, role: 'key', ...barPaint(i) })
      labels.push(...lines([name], x + 14, y + 5 - nameSize / 2, nameSize, 'legend', 'start'))
      x += w + 12
    })
    frame.t = y + nameSize + 12
  }

  // ---- the plotting area ----
  if (spec.kind === 'dot') {
    const most = Math.max(1, ...[...tally(spec.values).values()])
    const gap = xTicks.length > 1 ? (frame.r - frame.l) / ((spec.axis.max - spec.axis.min) / spec.axis.step) : 20
    const r = Math.min(small ? 4 : 6, gap * 0.45, 150 / (2 * most))
    if (r < 2.5) notes.push('the dots of the dot plot are too small to count')
    frame.b = frame.t + Math.max(small ? 40 : 60, (2 * r + 1) * most + r + 6)
    dotPlot(spec.axis, spec.values, r)
  } else if (spec.kind === 'box') {
    const row = small ? 34 : 46
    frame.b = frame.t + spec.plots.length * row + 6
  } else frame.b = frame.t + Math.round((frame.r - frame.l) * (small ? 0.85 : 0.72))

  const sx = (v: number) => frame.l + ((v - across!.min) / (across!.max - across!.min)) * (frame.r - frame.l)
  const sy = (v: number) => frame.b - ((v - up!.min) / (up!.max - up!.min)) * (frame.b - frame.t)

  // ---- grid and numbers ----
  const grid: Shape[] = []
  const axis = { role: 'axis', stroke: 'axis' as const, width: 1.4 }
  if (up) {
    if (up.step > 0) tickGaps.push({ axis: up.label || 'y', px: (up.step / (up.max - up.min)) * (frame.b - frame.t) })
    for (const v of yTicks) grid.push({ shape: 'line', from: [frame.l, sy(v)], to: [frame.r, sy(v)], role: 'grid', stroke: 'grid', width: 1 })
    const chosen = thinned(yTicks.map((_, i) => i), (c) => c.length < 2 || sy(yTicks[c[0]!]!) - sy(yTicks[c[1]!]!) >= MIN_TICK_PX, TICK_FACTORS)
    for (const i of chosen) labels.push(...lines([numberLabel(yTicks[i]!)], frame.l - 5, sy(yTicks[i]!) - tickSize / 2, tickSize, 'tick', 'end'))
  }
  let under = frame.b
  if (across) {
    // Bars' edges and boxes' ends are read off the bottom axis, so its lines run up through a scatter, line or box plot.
    const upright = spec.kind === 'scatter' || spec.kind === 'line' || spec.kind === 'box'
    if (across.step > 0) tickGaps.push({ axis: across.label || 'x', px: (across.step / (across.max - across.min)) * (frame.r - frame.l) })
    for (const v of xTicks) {
      if (upright) grid.push({ shape: 'line', from: [sx(v), frame.t], to: [sx(v), frame.b], role: 'grid', stroke: 'grid', width: 1 })
      grid.push({ shape: 'line', from: [sx(v), frame.b], to: [sx(v), frame.b + 4], role: 'tick', stroke: 'axis', width: 1 })
    }
    const row = frame.b + 7 + tickSize / 2
    const box = (i: number) => boxAt(sx(xTicks[i]!), row, xText(i), tickSize)
    const chosen = thinned(xTicks.map((_, i) => i), (c) => c.every((j, k) => k === 0 || box(j).l - box(c[k - 1]!).r >= 5), TICK_FACTORS)
    for (const i of chosen) labels.push({ text: xText(i), x: sx(xTicks[i]!), y: row, size: tickSize, ink: 'ink', bold: false, box: box(i), role: 'tick' })
    under = xTicks.length ? frame.b + tickSize + 11 : frame.b + 5
  }
  shapes.unshift(...grid)

  // ---- the data ----
  const requests: LabelRequest[] = []
  const view = across && up ? { x: [across.min, across.max] as const, y: [up.min, up.max] as const } : null
  const px = (p: XY): XY => [sx(p[0]), sy(p[1])]
  const curve = (points: readonly XY[], color: InkColor, dashed: boolean, role: string): XY[][] => {
    const pieces = clipPolyline(points, view!).map((piece) => piece.map(px))
    for (const piece of pieces) {
      shapes.push({ shape: 'poly', points: piece, role, stroke: color, width: dashed ? 2 : thick, dashed })
      for (let i = 1; i < piece.length; i++) strokes.push([piece[i - 1]!, piece[i]!])
    }
    return pieces
  }

  if (spec.kind === 'scatter') {
    if (spec.fit) {
      const { fit } = spec
      const pts: readonly XY[] =
        'curve' in fit
          ? fit.curve
          : [
              [spec.x.min, fit.m * spec.x.min + fit.b],
              [spec.x.max, fit.m * spec.x.max + fit.b],
            ]
      if (!curve(pts, 'coral', false, 'fit').length) notes.push('the line of best fit misses the graph')
    }
    for (const p of spec.points) {
      if (!on(p[0], spec.x) || !on(p[1], spec.y)) notes.push(`the point (${numberLabel(p[0])}, ${numberLabel(p[1])}) is off the axes`)
      else shapes.push({ shape: 'circle', at: px(p), r: small ? 2.6 : 3.6, role: 'point', fill: 'navy', stroke: 'white', width: 0.75 })
    }
  } else if (spec.kind === 'line') {
    spec.series.forEach((s, i) => {
      const color = s.color ?? (['navy', 'coral', 'teal', 'gold', 'gray'] as const)[i % 5]!
      const stray = s.points.find((p) => !on(p[0], spec.x) || !on(p[1], spec.y))
      if (stray) notes.push(`the ${s.label ? `"${s.label}" ` : ''}line leaves the axes at (${numberLabel(stray[0])}, ${numberLabel(stray[1])})`)
      const pieces = curve(s.points, color, s.dashed ?? false, 'series')
      if (!pieces.length) notes.push('a line of the graph has nothing to draw')
      else if (s.label?.trim()) requests.push({ text: s.label, size: labelSize, ink: color, spots: alongCurve(pieces) })
    })
    const marks: LabelRequest[] = []
    for (const m of spec.marks ?? []) {
      if (!on(m.at[0], spec.x) || !on(m.at[1], spec.y)) {
        notes.push(`the mark "${m.label}" is off the axes`)
        continue
      }
      const at = px(m.at)
      shapes.push({ shape: 'circle', at, r: 4, role: 'mark', fill: 'coral', stroke: 'white', width: 1 })
      dots.push({ l: at[0] - 5, r: at[0] + 5, t: at[1] - 5, b: at[1] + 5 })
      if (m.label.trim()) marks.push({ text: m.label, size: labelSize, ink: 'ink', spots: aroundPoint(at, 4) })
    }
    // A mark's letter has only its own dot to sit by; a line's name can go anywhere along it.
    requests.unshift(...marks)
  } else if (spec.kind === 'histogram') {
    for (const b of spec.bins) {
      if (!(b.to > b.from) || !on(b.from, spec.x) || !on(b.to, spec.x) || !on(b.count, spec.y)) notes.push(`the bar from ${numberLabel(b.from)} to ${numberLabel(b.to)} is off the axes`)
      else if (b.count > spec.y.min) shapes.push({ shape: 'rect', box: { l: sx(b.from), r: sx(b.to), t: sy(b.count), b: frame.b }, role: 'bar', fill: 'navy', opacity: 0.82, stroke: 'white', width: 1.5 })
    }
  } else if (spec.kind === 'bar') under = barChart(spec)
  else if (spec.kind === 'box') boxPlots(spec)

  if (across && up?.min !== undefined && up.min < 0 && up.max > 0) shapes.push({ shape: 'line', from: [frame.l, sy(0)], to: [frame.r, sy(0)], role: 'zero', stroke: 'axis', width: 1, opacity: 0.5 })
  shapes.push({ shape: 'line', from: [frame.l, frame.b], to: [frame.r, frame.b], ...axis })
  if (up) shapes.push({ shape: 'line', from: [frame.l, frame.t], to: [frame.l, frame.b], ...axis })
  labels.push(...placeLabels(requests, { frame, strokes, dots, soft: [], fixed: [] }))

  if (across?.label) {
    const title = wrapText(across.label, W - 12, nameSize)
    const half = Math.max(...title.map((t) => textWidth(t, nameSize))) / 2
    labels.push(...lines(title, Math.min(W - half - 1, Math.max(half + 1, (frame.l + frame.r) / 2)), under + 1, nameSize, 'axis'))
    under += title.length * (nameSize + 2) + 2
  }
  return { width: W, height: Math.ceil(under + 3), frame, shapes, labels, strokes, dots, tickGaps, notes }

  function barPaint(i: number): { fill: Ink; stroke: Ink; width: number; opacity?: number } {
    const color = SERIES_COLORS[i % SERIES_COLORS.length]!
    // The app's gold is pale: its bars get a dark edge.
    return { fill: color, stroke: color === 'gold' ? 'gold' : 'white', width: 1 }
  }

  function barChart(s: Extract<ChartSpec, { kind: 'bar' }>): number {
    const slot = (frame.r - frame.l) / Math.max(1, s.bars.length)
    const zero = sy(Math.min(s.y.max, Math.max(s.y.min, 0)))
    let low = 0
    s.bars.forEach((b, i) => {
      const middle = frame.l + slot * (i + 0.5)
      const wide = Math.min(b.values.length > 1 ? slot * 0.8 : slot * 0.62, 64)
      const each = wide / Math.max(1, b.values.length)
      if (each < 4) notes.push('the bars are too thin to read')
      if (s.series && s.series.length !== b.values.length) notes.push(`the bars of "${b.label}" do not match the names of the series`)
      if (!s.series && b.values.length > 1) notes.push('grouped bars need a name for each colour')
      b.values.forEach((v, k) => {
        if (!on(v, s.y)) {
          notes.push(`the bar "${b.label}" is off the axis`)
          return
        }
        const y = sy(v)
        const l = middle - wide / 2 + k * each
        shapes.push({ shape: 'rect', box: { l, r: l + each, t: Math.min(y, zero), b: Math.max(y, zero) }, role: 'bar', ...barPaint(s.series ? k : 0) })
      })
      const text = wrapText(b.label, slot - 4, tickSize)
      labels.push(...lines(text, middle, frame.b + 7, tickSize, 'tick'))
      low = Math.max(low, text.length)
    })
    return frame.b + 7 + low * (tickSize + 2)
  }

  function dotPlot(a: AxisSpec, values: readonly number[], r: number) {
    const place = (v: number) => frame.l + ((v - a.min) / (a.max - a.min)) * (frame.r - frame.l)
    const counts = [...tally(values)].sort((p, q) => p[0] - q[0])
    counts.forEach(([v, n], i) => {
      if (!on(v, a)) {
        notes.push(`the value ${numberLabel(v)} is off the axis`)
        return
      }
      const before = counts[i - 1]
      if (before && place(v) - place(before[0]) < 2 * r - 0.01) notes.push(`the dots at ${numberLabel(before[0])} and ${numberLabel(v)} run into each other`)
      for (let k = 0; k < n; k++) shapes.push({ shape: 'circle', at: [place(v), frame.b - 3 - r - k * (2 * r + 1)], r, role: 'point', fill: 'navy' })
    })
  }

  function boxPlots(s: Extract<ChartSpec, { kind: 'box' }>) {
    const row = (frame.b - frame.t - 6) / s.plots.length
    const tall = small ? 14 : 20
    s.plots.forEach((p, i) => {
      const five = [p.min, p.q1, p.median, p.q3, p.max]
      if (five.some((v, k) => k > 0 && v < five[k - 1]!)) notes.push(`the box plot${p.label ? ` "${p.label}"` : ''} is out of order`)
      if (five.some((v) => !on(v, s.axis))) {
        notes.push(`the box plot${p.label ? ` "${p.label}"` : ''} is off the axis`)
        return
      }
      const y = frame.t + row * (i + 1) - tall / 2 - 4
      const color = SERIES_COLORS[0]!
      const ink = { stroke: color, width: 2 }
      const cap = tall * 0.32
      shapes.push(
        { shape: 'line', from: [sx(p.min), y], to: [sx(p.q1), y], role: 'whisker', ...ink },
        { shape: 'line', from: [sx(p.q3), y], to: [sx(p.max), y], role: 'whisker', ...ink },
        { shape: 'line', from: [sx(p.min), y - cap], to: [sx(p.min), y + cap], role: 'whisker', ...ink },
        { shape: 'line', from: [sx(p.max), y - cap], to: [sx(p.max), y + cap], role: 'whisker', ...ink },
        { shape: 'rect', box: { l: sx(p.q1), r: sx(p.q3), t: y - tall / 2, b: y + tall / 2 }, role: 'box', fill: color, opacity: 0.15, ...ink },
        { shape: 'line', from: [sx(p.median), y - tall / 2], to: [sx(p.median), y + tall / 2], role: 'median', stroke: 'coral', width: 3 },
      )
      const edge = { t: y - tall / 2, b: y + tall / 2 }
      strokes.push([[sx(p.min), y], [sx(p.max), y]], [[sx(p.q1), edge.t], [sx(p.q3), edge.t]], [[sx(p.q1), edge.b], [sx(p.q3), edge.b]])
      if (p.label) labels.push(...lines([p.label], frame.l + 2, edge.t - nameSize - 4, nameSize, 'label', 'start'))
    })
  }
}

const on = (v: number, a: AxisSpec) => v >= a.min - 1e-9 * (a.max - a.min) && v <= a.max + 1e-9 * (a.max - a.min)

/** How many times each value comes up. */
function tally(values: readonly number[]): Map<number, number> {
  const out = new Map<number, number>()
  for (const v of values) out.set(v, (out.get(v) ?? 0) + 1)
  return out
}
