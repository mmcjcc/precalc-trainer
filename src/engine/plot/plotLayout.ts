/**
 * The coordinate plane, laid out: a PlotSpec in math units becomes shapes and labels in pixels (drawing.ts).
 *
 * Decisions a lesson can rely on:
 * - Tick numbers stand along the bottom and left edge of the grid, not along the axes, so no curve runs through them.
 * - Axes named with one to three letters (x, y, t) or on a square plane (Real, Imaginary) cross at the origin, with their
 *   names at the ends. On a plane that is not square, longer names (Temperature (°C)) make it a graph of quantities: the
 *   axes are the left and bottom edges and the names are written along them.
 * - grid 'none' draws the axes alone; numbers come back when `step` or `xPi` is given.
 * - grid 'polar' has rings every `step.x` and rays every 30°, named in degrees, or in radians when `xPi` is given.
 * - `arrows` on a curve shows its direction: the order its points are listed in.
 */
import type { InkColor, PlotItem, PlotSpec, XY } from '@/shared/plot'
import {
  arrowHead,
  boxAt,
  boxOf,
  everyNth,
  FULL_WIDTH,
  MIN_TICK_PX,
  numberLabel,
  overlaps,
  crosses,
  piLabel,
  SMALL_WIDTH,
  textWidth,
  wrapText,
  type Box,
  type Drawing,
  type Ink,
  type PlacedLabel,
  type Shape,
} from './drawing'
import { clipPolyline, clipSegment, niceStep, polygonClip, type PlotWindow } from './geometry'
import { alongCurve, alongSegment, aroundPoint, besideArc, nearSpot, pathLength, placeLabels, pointAlong, type LabelRequest } from './place'

export interface LayoutOptions {
  /** Drawn inside a choice button, about 160 px wide. */
  small?: boolean
}

const DOT_R = 4

/** Which ticks get a number: every one if they fit, else every 2nd, 5th ... counted from zero. */
export function thinned(count: readonly number[], fits: (chosen: number[]) => boolean, factors: readonly number[]): number[] {
  for (const m of factors) {
    const chosen = count.filter((j) => j % m === 0)
    // One number alone gives no scale, unless there is only one to give.
    if (chosen.length >= Math.min(2, count.length) && fits(chosen)) return chosen
  }
  const ends = [count[0]!, count[count.length - 1]!]
  return count.length > 1 && fits(ends) ? ends : count.slice(0, 1)
}

const PLAIN = [1, 2, 5, 10, 20, 50, 100]

function autoStep(span: number, px: number): number {
  const fine = niceStep(span, Math.max(1, Math.floor(px / (MIN_TICK_PX + 0.2))))
  if (fine >= 1) return fine
  // Whole units read better than tenths unless the window is really small, and halves better than fifths.
  if (span >= 4 && px / span >= MIN_TICK_PX) return 1
  return niceStep(span, Math.max(1, Math.floor(px / 24)))
}

function indexRange(lo: number, hi: number, step: number): number[] {
  const out: number[] = []
  if (!(step > 0)) return out
  const last = Math.floor(hi / step + 1e-9)
  for (let j = Math.ceil(lo / step - 1e-9); j <= last && out.length < 400; j++) out.push(j)
  return out
}

/** Several lines of centred text, as one label each. */
export function lines(texts: readonly string[], x: number, top: number, size: number, role: PlacedLabel['role'], align: 'middle' | 'start' | 'end' = 'middle', ink: Ink = 'ink'): PlacedLabel[] {
  return texts.map((text, i) => {
    const w = textWidth(text, size)
    const cx = align === 'middle' ? x : align === 'start' ? x + w / 2 : x - w / 2
    const y = top + i * (size + 2) + size / 2
    // The box is a generous guess at the width, so text that must start or end somewhere is drawn from that end.
    const place = align === 'middle' ? { x: cx } : { x, align }
    return { text, ...place, y, size, ink, bold: role !== 'tick', box: boxAt(cx, y, text, size), role }
  })
}

const colored = (c: InkColor | undefined, usual: InkColor): InkColor => c ?? usual

export function layoutPlot(spec: PlotSpec, { small = false }: LayoutOptions = {}): Drawing {
  const W = small ? SMALL_WIDTH : FULL_WIDTH
  const maxH = small ? 170 : 340
  const tickSize = small ? 10 : 11
  const labelSize = small ? 11 : 13
  const [x0, x1] = spec.x
  const [y0, y1] = spec.y
  const notes: string[] = []
  const xSpan = x1 - x0
  const ySpan = y1 - y0
  if (!(xSpan > 0) || !(ySpan > 0)) {
    return { width: W, height: 40, frame: { l: 0, t: 0, r: W, b: 40 }, shapes: [], labels: [], strokes: [], dots: [], tickGaps: [], notes: ['the window is empty'] }
  }
  if (!spec.ariaLabel.trim()) notes.push('the figure has no words for a screen reader')

  const square = spec.square !== false
  const polar = spec.grid === 'polar'
  const bare = spec.grid === 'none'
  const xName = spec.axes?.x ?? (polar ? '' : 'x')
  const yName = spec.axes?.y ?? (polar ? '' : 'y')
  const quantities = !square && !polar && (xName.length > 3 || yName.length > 3)
  const numbered = !polar && (!bare || spec.step !== undefined || spec.xPi !== undefined)

  // ---- margins ----
  const yTexts = (step: number) => indexRange(y0, y1, step).map((j) => numberLabel(j * step))
  const shape = small ? 0.85 : 0.75
  // Room for the numbers and names is not known yet, but it is close to this.
  const estRoom = W - 54
  const estH = Math.min(maxH, square ? (estRoom * ySpan) / xSpan : estRoom * shape)
  const estW = square ? (estH * xSpan) / ySpan : estRoom
  // On a square plane both axes get the same spacing, or the grid would not be squares.
  const autoX = autoStep(xSpan, estW)
  const autoY = autoStep(ySpan, estH)
  const shared = square && !spec.xPi && spec.step?.x === undefined && spec.step?.y === undefined ? Math.max(autoX, autoY) : 0
  const xStep = spec.xPi ? Math.PI / spec.xPi : (spec.step?.x ?? (shared || autoX))
  const yStep = spec.step?.y ?? (shared || autoY)
  const yWide = numbered ? Math.max(0, ...yTexts(yStep).map((t) => textWidth(t, tickSize))) : 0
  const xNameRight = !quantities && xName !== '' && textWidth(xName, labelSize) <= 40
  const xTitle = !xName || xNameRight ? [] : wrapText(xName, W - yWide - 20, labelSize)
  const yTitle = quantities && yName ? wrapText(yName, W - 8, labelSize) : []
  const rim = polar ? textWidth(spec.xPi ? 'π' : '180°', tickSize) + 12 : 0
  const left = polar ? rim : numbered ? yWide + 9 : 8
  // The last x number is centred under the right edge, so half of it needs room there too.
  const right = polar ? rim : Math.max(xNameRight ? textWidth(xName, labelSize) + 13 : 9, numbered ? 14 : 0)
  const top = polar ? 20 : quantities ? yTitle.length * (labelSize + 2) + 9 : yName ? labelSize + 11 : 9
  const bottom = polar ? 20 : (numbered ? tickSize + 11 : 8) + (xTitle.length ? xTitle.length * (labelSize + 2) + 3 : 0)

  // ---- the plotting area ----
  const room = W - left - right
  let pw = room
  let ph = square ? (room * ySpan) / xSpan : Math.round(room * shape)
  if (ph > maxH) {
    pw = (room * maxH) / ph
    ph = maxH
  }
  if (Math.min(pw, ph) < 50) notes.push('the window is too narrow to read: use square: false or another window')
  const frame: Box = { l: left + (room - pw) / 2, t: top, r: left + (room + pw) / 2, b: top + ph }
  const height = Math.ceil(frame.b + bottom)
  const sx = (x: number) => frame.l + ((x - x0) / xSpan) * pw
  const sy = (y: number) => frame.t + ((y1 - y) / ySpan) * ph
  const px = (p: XY): XY => [sx(p[0]), sy(p[1])]
  const view: PlotWindow = { x: [x0, x1], y: [y0, y1] }
  const slack = 1e-9
  const inView = ([x, y]: XY) => x >= x0 - slack * xSpan && x <= x1 + slack * xSpan && y >= y0 - slack * ySpan && y <= y1 + slack * ySpan
  const show = ([x, y]: XY) => `(${numberLabel(x)}, ${numberLabel(y)})`

  const shapes: Shape[] = []
  const labels: PlacedLabel[] = []
  const strokes: [XY, XY][] = []
  const dots: Box[] = []
  const soft: [XY, XY][] = []
  const tickGaps: Drawing['tickGaps'] = []

  // Shaded regions go under everything, the grid included.
  for (const item of spec.items) {
    if (item.kind !== 'region') continue
    const points = polygonClip(item.points, view)
    if (points.length < 3) notes.push('a shaded region is empty or outside the window')
    else shapes.push({ shape: 'poly', points: points.map(px), closed: true, role: 'region', fill: colored(item.color, 'navy'), opacity: 0.15 })
  }

  // ---- grid, ticks and numbers ----
  const hasX = y0 <= 0 && y1 >= 0
  const hasY = x0 <= 0 && x1 >= 0
  if (polar) polarGrid()
  else {
    const piFactors = [1, 2, 3, 4, 6, 8, 12, 24].filter((m) => spec.xPi && (m % spec.xPi === 0 || spec.xPi % m === 0))
    const xGap = (xStep / xSpan) * pw
    const yGap = (yStep / ySpan) * ph
    const xEvery = everyNth(small, xGap, spec.xPi ? piFactors : PLAIN)
    const yEvery = everyNth(small, yGap, PLAIN)
    const xs = indexRange(x0, x1, xStep).filter((j) => j % xEvery === 0)
    const ys = indexRange(y0, y1, yStep).filter((j) => j % yEvery === 0)
    if (numbered) {
      tickGaps.push({ axis: xName || 'x', px: xGap * xEvery }, { axis: yName || 'y', px: yGap * yEvery })
      for (const j of xs) {
        const X = sx(j * xStep)
        if (!bare) shapes.push({ shape: 'line', from: [X, frame.t], to: [X, frame.b], role: 'grid', stroke: 'grid', width: 1 })
        else shapes.push({ shape: 'line', from: [X, hasX ? sy(0) - 3 : frame.b], to: [X, hasX ? sy(0) + 3 : frame.b + 4], role: 'tick', stroke: 'axis', width: 1 })
      }
      for (const j of ys) {
        const Y = sy(j * yStep)
        if (!bare) shapes.push({ shape: 'line', from: [frame.l, Y], to: [frame.r, Y], role: 'grid', stroke: 'grid', width: 1 })
        else shapes.push({ shape: 'line', from: [hasY ? sx(0) - 3 : frame.l - 4, Y], to: [hasY ? sx(0) + 3 : frame.l, Y], role: 'tick', stroke: 'axis', width: 1 })
      }
      const k = spec.xPi
      const xText = (j: number) => (k ? piLabel(j, k) : numberLabel(j * xStep))
      const xRow = frame.b + 7 + tickSize / 2
      const xBox = (j: number) => boxAt(sx(j * xStep), xRow, xText(j), tickSize)
      const factors = k ? piFactors : PLAIN
      const limit = small ? 7 : 9
      const chosenX = thinned(xs, (c) => c.length <= limit && c.every((j, i) => i === 0 || xBox(j).l - xBox(c[i - 1]!).r >= 5) && c.every((j) => xBox(j).l >= 0 && xBox(j).r <= W), factors)
      for (const j of chosenX) labels.push({ text: xText(j), x: sx(j * xStep), y: xRow, size: tickSize, ink: 'ink', bold: false, box: xBox(j), role: 'tick' })
      const chosenY = thinned(ys, (c) => c.length <= limit && (c.length < 2 || ((c[1]! - c[0]!) * yStep * ph) / ySpan >= MIN_TICK_PX), PLAIN)
      for (const j of chosenY) {
        const text = numberLabel(j * yStep)
        labels.push(...lines([text], frame.l - 5, sy(j * yStep) - tickSize / 2, tickSize, 'tick', 'end'))
      }
    }
    axes()
  }

  function axes() {
    const style = { role: 'axis', stroke: 'axis' as const, width: 1.4 }
    const Y = quantities || !hasX ? frame.b : sy(0)
    const X = quantities || !hasY ? frame.l : sx(0)
    if (quantities) {
      shapes.push({ shape: 'line', from: [frame.l, frame.b], to: [frame.r, frame.b], ...style }, { shape: 'line', from: [frame.l, frame.b], to: [frame.l, frame.t], ...style })
      // Zero still matters when a quantity goes below it, but it is a gridline there, not an axis.
      if (hasX && y0 < 0) shapes.push({ shape: 'line', from: [frame.l, sy(0)], to: [frame.r, sy(0)], role: 'zero', stroke: 'axis', width: 1, opacity: 0.5 })
    } else {
      for (const [from, to] of [
        [[frame.l, Y], [frame.r + 7, Y]],
        [[X, frame.b], [X, frame.t - 7]],
      ] as [XY, XY][]) {
        const { head, neck } = arrowHead(from, to, 7)
        shapes.push({ shape: 'line', from, to: neck, ...style }, { shape: 'poly', points: head, closed: true, role: 'axis-arrow', fill: 'axis' })
        soft.push([from, to])
      }
    }
    if (quantities) labels.push(...lines(yTitle, 2, 2, labelSize, 'axis', 'start'))
    else if (yName) {
      const half = textWidth(yName, labelSize) / 2
      labels.push(...lines([yName], Math.min(W - half - 1, Math.max(half + 1, X)), 1, labelSize, 'axis'))
    }
    if (xNameRight) labels.push(...lines([xName], frame.r + 10, Math.min(Y, frame.b - 5) - labelSize / 2, labelSize, 'axis', 'start'))
    const mid = (frame.l + frame.r) / 2
    const widest = Math.max(0, ...xTitle.map((t) => textWidth(t, labelSize))) / 2
    labels.push(...lines(xTitle, Math.min(W - widest - 1, Math.max(widest + 1, mid)), frame.b + (numbered ? tickSize + 12 : 8), labelSize, 'axis'))
  }

  function ringStep(reach: number): number {
    const step = spec.step?.x ?? niceStep(reach, small ? 3 : 5)
    return step * everyNth(small, (step * pw) / xSpan, PLAIN)
  }

  function polarGrid() {
    const reach = Math.min(x1, -x0, y1, -y0)
    if (!(reach > 0)) {
      notes.push('a polar grid needs the pole inside the window')
      return
    }
    const step = ringStep(reach)
    const rings = indexRange(step, reach, step)
    const pole: XY = [sx(0), sy(0)]
    const scale = pw / xSpan
    tickGaps.push({ axis: 'r', px: step * scale })
    const outer = rings.length ? rings[rings.length - 1]! * step : reach
    for (const j of rings) shapes.push({ shape: 'circle', at: pole, r: j * step * scale, role: 'grid', stroke: 'grid', width: 1 })
    for (let deg = 0; deg < 360; deg += 30) {
      const t = (deg * Math.PI) / 180
      const tip: XY = [sx(outer * Math.cos(t)), sy(outer * Math.sin(t))]
      shapes.push({ shape: 'line', from: pole, to: tip, role: deg % 90 === 0 ? 'axis' : 'grid', stroke: deg % 90 === 0 ? 'axis' : 'grid', width: 1, ...(deg % 90 === 0 ? { opacity: 0.55 } : {}) })
      const text = spec.xPi ? piLabel(deg / 30, 6) : `${deg}°`
      // Small figures name the quarter turns only.
      if (small && deg % 90 !== 0) continue
      const hw = textWidth(text, tickSize) / 2
      const c = Math.cos(t)
      const s = Math.sin(t)
      const off = 5 + Math.abs(c) * hw + Math.abs(s) * (tickSize / 2)
      const at: XY = [tip[0] + c * off, tip[1] - s * off]
      labels.push({ text, x: at[0], y: at[1], size: tickSize, ink: 'ink', bold: false, box: boxAt(at[0], at[1], text, tickSize), role: 'tick' })
    }
  }

  // ---- what is drawn ----
  const requests: (LabelRequest & { rank: number })[] = []
  const want = (rank: number, text: string | undefined, ink: Ink, spots: LabelRequest['spots']) => {
    if (text?.trim()) requests.push({ rank, text, size: labelSize, ink, spots })
  }
  const stroke = (item: { color?: InkColor; dashed?: boolean }, usual: InkColor) => ({ stroke: colored(item.color, usual), dashed: item.dashed ?? false })
  const track = (points: readonly XY[]) => {
    for (let i = 1; i < points.length; i++) strokes.push([points[i - 1]!, points[i]!])
  }
  const thick = small ? 2 : 2.5
  const pointsAt = spec.items.filter((i): i is Extract<PlotItem, { kind: 'point' }> => i.kind === 'point').map((i) => px(i.at))

  for (const item of spec.items) {
    if (item.kind === 'curve') {
      const pieces = item.pieces.flatMap((piece) => clipPolyline(piece, view)).map((piece) => piece.map(px))
      if (!pieces.length) {
        notes.push(`a curve${item.label ? ` (${item.label})` : ''} has nothing inside the window`)
        continue
      }
      for (const piece of pieces) {
        shapes.push({ shape: 'poly', points: piece, role: 'curve', width: thick, ...stroke(item, 'navy') })
        track(piece)
        if (item.arrows) directions(piece, colored(item.color, 'navy'))
      }
      want(5, item.label, colored(item.color, 'navy'), alongCurve(pieces))
    } else if (item.kind === 'line') {
      const [a, b] = item.through
      const far = xSpan + Math.abs(a - x0) + Math.abs(a - x1)
      const ends: [XY, XY] =
        item.slope === 'vertical'
          ? [
              [a, y0],
              [a, y1],
            ]
          : [
              [a - far, b - item.slope * far],
              [a + far, b + item.slope * far],
            ]
      const seg = clipSegment(ends[0], ends[1], view)
      if (!seg || (seg[0][0] === seg[1][0] && seg[0][1] === seg[1][1])) {
        notes.push(`a line${item.label ? ` (${item.label})` : ''} misses the window`)
        continue
      }
      const pts = seg.map(px)
      shapes.push({ shape: 'line', from: pts[0]!, to: pts[1]!, role: item.dashed ? 'dashed-line' : 'line', width: item.dashed ? 1.75 : thick, ...stroke(item, item.dashed ? 'gray' : 'navy') })
      track(pts)
      want(4, item.label, colored(item.color, item.dashed ? 'gray' : 'navy'), alongCurve([pts]))
    } else if (item.kind === 'segment' || item.kind === 'vector') {
      const what = `the ${item.kind} from ${show(item.from)} to ${show(item.to)}`
      if (!inView(item.from) || !inView(item.to)) notes.push(`${what} leaves the window`)
      const seg = clipSegment(item.from, item.to, view)
      if (!seg) continue
      const from = px(seg[0])
      const to = px(seg[1])
      const len = Math.hypot(to[0] - from[0], to[1] - from[1])
      if (len < 1) {
        notes.push(`${what} has no length`)
        continue
      }
      const paint = { role: item.kind, width: thick, ...stroke(item, 'navy') }
      if (item.kind === 'vector' && inView(item.to)) {
        const { head, neck } = arrowHead(from, to, small ? 8 : 11)
        shapes.push({ shape: 'line', from, to: neck, ...paint }, { shape: 'poly', points: head, closed: true, role: 'vector-head', fill: colored(item.color, 'navy') })
        for (const [i, p] of head.entries()) strokes.push([p, head[(i + 1) % 3]!])
      } else shapes.push({ shape: 'line', from, to, ...paint })
      track([from, to])
      want(2, item.label, colored(item.color, 'navy'), alongSegment(from, to))
    }
  }

  // Angles at the same corner get wider and wider arcs, the smallest angle innermost.
  const sweepOf = (a: { fromDeg: number; toDeg: number }) => (a.toDeg - a.fromDeg >= 360 ? 360 : (((a.toDeg - a.fromDeg) % 360) + 360) % 360)
  const angles = spec.items.filter((i): i is Extract<PlotItem, { kind: 'angle' }> => i.kind === 'angle').sort((a, b) => sweepOf(a) - sweepOf(b))
  angles.forEach((item, i) => {
    if (!inView(item.at)) {
      notes.push(`the angle at ${show(item.at)} is outside the window`)
      return
    }
    const sweep = sweepOf(item)
    if (sweep === 0) {
      notes.push(`the angle at ${show(item.at)} has no opening`)
      return
    }
    const inside = angles.slice(0, i).filter((o) => o.at[0] === item.at[0] && o.at[1] === item.at[1]).length
    const r = (small ? 13 : 20) + inside * 9
    const at = px(item.at)
    const n = Math.max(6, Math.ceil(sweep / 8))
    // Directions are the ones on the drawing, so on a stretched plane the arc still meets its two sides.
    const pts = Array.from({ length: n + 1 }, (_, k): XY => {
      const t = ((item.fromDeg + (sweep * k) / n) * Math.PI) / 180
      const dx = Math.cos(t) * (pw / xSpan)
      const dy = -Math.sin(t) * (ph / ySpan)
      const len = Math.hypot(dx, dy)
      return [at[0] + (dx / len) * r, at[1] + (dy / len) * r]
    })
    shapes.push({ shape: 'poly', points: pts, role: 'angle', stroke: 'ink', width: 1.5 })
    track(pts)
    const mid = pts[Math.round(n / 2)]!
    want(3, item.label, 'ink', besideArc(at, r, (-Math.atan2(mid[1] - at[1], mid[0] - at[0]) * 180) / Math.PI, sweep))
  })

  for (const item of spec.items) {
    if (item.kind === 'point') {
      if (!inView(item.at)) {
        notes.push(`the point ${item.label ? `${item.label} ` : ''}${show(item.at)} is outside the window`)
        continue
      }
      const at = px(item.at)
      const color = colored(item.color, 'navy')
      const r = small ? 3.2 : DOT_R
      shapes.push(
        item.open
          ? { shape: 'circle', at, r: r + 0.3, role: 'open-point', fill: 'white', stroke: color, width: 2 }
          : { shape: 'circle', at, r, role: 'point', fill: color, stroke: 'white', width: 1 },
      )
      dots.push({ l: at[0] - r - 1, r: at[0] + r + 1, t: at[1] - r - 1, b: at[1] + r + 1 })
      want(1, item.label, color, aroundPoint(at, r))
    } else if (item.kind === 'text') {
      if (!inView(item.at)) {
        notes.push(`the text "${item.text}" is outside the window`)
        continue
      }
      want(0, item.text, 'ink', nearSpot(px(item.at)))
    }
  }

  const ringNumbers = polar ? ringLabels() : []
  requests.sort((a, b) => a.rank - b.rank)
  labels.push(...placeLabels(requests, { frame, strokes, dots, soft, fixed: ringNumbers.map((l) => l.box) }), ...ringNumbers)
  return { width: W, height, frame, shapes, labels, strokes, dots, tickGaps, notes }

  /**
   * Ring numbers stand between two rays, just under the polar axis as in a textbook, or in the first other gap where the
   * drawing leaves more of them readable. A number with no room is left out: the rings are evenly spaced.
   */
  function ringLabels(): PlacedLabel[] {
    const reach = Math.min(x1, -x0, y1, -y0)
    if (!(reach > 0)) return []
    const step = ringStep(reach)
    const scale = pw / xSpan
    const rings = indexRange(step, reach, step)
    let best: PlacedLabel[] = []
    for (const deg of [-15, 15, 165, -165, 75, -75, 105, -105, 45, -45, 135, -135]) {
      const t = (deg * Math.PI) / 180
      const got: PlacedLabel[] = []
      for (const j of rings) {
        const R = j * step * scale
        const x = sx(0) + R * Math.cos(t)
        const y = sy(0) - R * Math.sin(t)
        const text = numberLabel(j * step)
        const box = boxAt(x, y, text, tickSize - 1)
        const blocked = strokes.some((s) => crosses(s, box)) || dots.some((d) => overlaps(d, box)) || got.some((g) => overlaps(g.box, box)) || labels.some((l) => overlaps(l.box, box))
        if (!blocked) got.push({ text, x, y, size: tickSize - 1, ink: 'ink', bold: false, box, role: 'tick' })
      }
      if (got.length > best.length) best = got
    }
    return best
  }

  /** Arrowheads along a curve, one or two to a piece, kept off the marked points. */
  function directions(piece: XY[], color: InkColor) {
    const len = pathLength(piece)
    const wanted = len > 170 ? [0.3, 0.72] : [0.55]
    for (const k of wanted) {
      for (const shift of [0, 0.06, -0.06, 0.12, -0.12, 0.18, -0.18]) {
        const spot = pointAlong(piece, k + shift)
        if (!spot || pointsAt.some((p) => Math.hypot(p[0] - spot.at[0], p[1] - spot.at[1]) < 14)) continue
        const d = Math.hypot(spot.dir[0], spot.dir[1])
        const tail: XY = [spot.at[0] - (spot.dir[0] / d) * 20, spot.at[1] - (spot.dir[1] / d) * 20]
        const { head } = arrowHead(tail, spot.at, small ? 8 : 10)
        shapes.push({ shape: 'poly', points: head, closed: true, role: 'direction', fill: color })
        dots.push(boxOf(head, 1))
        break
      }
    }
  }
}
