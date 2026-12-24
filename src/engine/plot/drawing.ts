/**
 * What a laid-out drawing is made of: plain shapes and placed labels, in the units of its viewBox. plotLayout.ts and
 * chartLayout.ts produce one, components/figures/Drawing.tsx draws it, and `drawingIssues` checks it, so what a test
 * checks is exactly what a student sees.
 */
import type { InkColor, XY } from '@/shared/plot'
import { clipSegment } from './geometry'

/** One unit is a pixel when the figure is this wide: a 375 px phone less the page's side margins, as TrigGraph has it. */
export const FULL_WIDTH = 340
/** The same for a graph inside a choice button, two to a row on a phone. */
export const SMALL_WIDTH = 160

export type Ink = InkColor | 'ink' | 'axis' | 'grid' | 'white'

export interface Box {
  l: number
  t: number
  r: number
  b: number
}

interface Paint {
  /** What it is, for the tests and for a data attribute: "grid", "curve", "vector" ... */
  role: string
  stroke?: Ink
  width?: number
  dashed?: boolean
  fill?: Ink
  /** Opacity of the fill, or of the stroke when there is no fill. */
  opacity?: number
}

export type Shape =
  | ({ shape: 'line'; from: XY; to: XY } & Paint)
  | ({ shape: 'poly'; points: XY[]; closed?: boolean } & Paint)
  | ({ shape: 'circle'; at: XY; r: number } & Paint)
  | ({ shape: 'rect'; box: Box } & Paint)

export interface PlacedLabel {
  text: string
  /** The middle of the text, unless `align` says that x is its left or right end. */
  x: number
  y: number
  align?: 'start' | 'end'
  size: number
  ink: Ink
  bold: boolean
  box: Box
  /** "tick", "axis", "legend" sit outside the drawing; "label" is inside it and must keep off everything drawn. */
  role: 'tick' | 'axis' | 'legend' | 'label'
  /** From the thing it names to the label, when it could not sit beside it. */
  leader?: [XY, XY]
  /** It stands across an axis: a white patch behind it keeps the axis from striking it through. */
  patch?: boolean
}

export interface Drawing {
  width: number
  height: number
  /** The plotting area. */
  frame: Box
  /** In drawing order. */
  shapes: Shape[]
  labels: PlacedLabel[]
  /** What no label may cover: every line that carries meaning, and the dots and arrowheads. */
  strokes: [XY, XY][]
  dots: Box[]
  /** Distance between neighbouring ticks on each axis. */
  tickGaps: { axis: string; px: number }[]
  /** What the layout already knows is wrong: a point outside the window, a bin off the axis. */
  notes: string[]
}

export const overlaps = (p: Box, q: Box): boolean => p.l < q.r && q.l < p.r && p.t < q.b && q.t < p.b
export const grow = (b: Box, d: number): Box => ({ l: b.l - d, t: b.t - d, r: b.r + d, b: b.b + d })
export const within = (inner: Box, outer: Box): boolean => inner.l >= outer.l && inner.r <= outer.r && inner.t >= outer.t && inner.b <= outer.b
/** Does a segment touch the box? Most are nowhere near it, and that is quick to see. */
export const crosses = ([a, b]: readonly [XY, XY], box: Box): boolean =>
  !((a[0] < box.l && b[0] < box.l) || (a[0] > box.r && b[0] > box.r) || (a[1] < box.t && b[1] < box.t) || (a[1] > box.b && b[1] > box.b)) &&
  clipSegment(a, b, { x: [box.l, box.r], y: [box.t, box.b] }) !== null

/** Widths of Inter's letters as a share of the font size, on the generous side: a label that fits here fits on screen. */
export function textWidth(text: string, size: number): number {
  let w = 0
  for (const ch of text.normalize('NFC')) {
    if (/\p{M}/u.test(ch)) continue
    if (/[ .,:;'’|!ijlI()[\]/·]/.test(ch)) w += 0.36
    else if (/[frt°"“”\-²³⁰¹⁴-⁹⁻⁺₀-₉′]/.test(ch)) w += 0.45
    else if (/[mwMW%@]/.test(ch)) w += 0.95
    else if (/[A-Z→⟨⟩√∞]/.test(ch)) w += 0.75
    else w += 0.64
  }
  return w * size
}

/** Half the height of a line of text: the letters themselves, not the line spacing. */
export const halfHeight = (size: number): number => size * 0.46 + 1

export function boxAt(x: number, y: number, text: string, size: number): Box {
  const hw = textWidth(text, size) / 2
  const hh = halfHeight(size)
  return { l: x - hw, r: x + hw, t: y - hh, b: y + hh }
}

/** Splits a long axis name or category at its spaces so that no line is wider than `max` (a single long word stays whole). */
export function wrapText(text: string, max: number, size: number): string[] {
  const lines: string[] = []
  for (const word of text.split(' ').filter(Boolean)) {
    const last = lines[lines.length - 1]
    if (last !== undefined && textWidth(`${last} ${word}`, size) <= max) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  return lines
}

/** A tick's number: "−2", "0.5", "1,200". */
export function numberLabel(v: number): string {
  const r = Number(v.toPrecision(10))
  const [whole = '0', part] = String(Math.abs(r)).split('.')
  if (whole.includes('e') || part?.includes('e')) return String(r).replace(/-/g, '−')
  const grouped = whole.length > 3 ? whole.replace(/\B(?=(\d{3})+$)/g, ',') : whole
  return `${r < 0 ? '−' : ''}${grouped}${part ? `.${part}` : ''}`
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)

/** j·π/k the way a textbook writes it: "0", "π", "−3π/4". */
export function piLabel(j: number, k: number): string {
  if (j === 0) return '0'
  const g = gcd(Math.abs(j), k)
  const n = Math.abs(j) / g
  const d = k / g
  return `${j < 0 ? '−' : ''}${n === 1 ? '' : n}π${d === 1 ? '' : `/${d}`}`
}

/** An arrowhead with its tip at `to`, coming from `from`, and where the shaft should stop. */
export function arrowHead(from: XY, to: XY, length = 9): { head: XY[]; neck: XY } {
  const dx = to[0] - from[0]
  const dy = to[1] - from[1]
  const len = Math.hypot(dx, dy) || 1
  // A very short vector keeps some shaft: its head is never more than 60 % of it.
  const h = Math.min(length, len * 0.6)
  const ux = dx / len
  const uy = dy / len
  const half = h * 0.42
  const base: XY = [to[0] - ux * h, to[1] - uy * h]
  return {
    head: [to, [base[0] - uy * half, base[1] + ux * half], [base[0] + uy * half, base[1] - ux * half]],
    neck: [to[0] - ux * h * 0.8, to[1] - uy * h * 0.8],
  }
}

export function boxOf(points: readonly XY[], pad = 0): Box {
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  return { l: Math.min(...xs) - pad, r: Math.max(...xs) + pad, t: Math.min(...ys) - pad, b: Math.max(...ys) + pad }
}

/** Closest two ticks may be before the grid turns into gray and the numbers into noise. */
export const MIN_TICK_PX = 14

/** Which multiples of a tick spacing may carry the lines or the numbers, when every tick is too many. */
export const TICK_FACTORS: readonly number[] = [1, 2, 4, 5, 10, 20, 50, 100]

/** A small figure rules every 2nd or 5th line of a spacing chosen for the full size; a full one keeps the spec's own. */
export const everyNth = (small: boolean, gap: number, factors: readonly number[] = TICK_FACTORS): number => (small ? (factors.find((m) => m * gap >= MIN_TICK_PX) ?? 1) : 1)

/**
 * Everything a reader would trip over, in words. It looks only at the finished drawing, not at how the labels were
 * placed, so it also catches the placer's own mistakes.
 */
export function drawingIssues(d: Drawing): string[] {
  const out = [...d.notes]
  const numbers = (s: Shape): readonly number[] => (s.shape === 'line' ? [...s.from, ...s.to] : s.shape === 'poly' ? s.points.flat() : s.shape === 'circle' ? [...s.at, s.r] : [s.box.l, s.box.t, s.box.r, s.box.b])
  if (d.shapes.some((s) => !numbers(s).every(Number.isFinite))) out.push('something is drawn at a place that is not a number')
  const page: Box = { l: 0, t: 0, r: d.width, b: d.height }
  d.labels.forEach((label, i) => {
    const name = `"${label.text}"`
    if (!within(label.box, page)) out.push(`${label.role} ${name} runs outside the figure`)
    for (const other of d.labels.slice(i + 1)) {
      if (overlaps(label.box, other.box)) out.push(`${label.role} ${name} covers ${other.role} "${other.text}"`)
    }
    if (d.dots.some((dot) => overlaps(dot, label.box))) out.push(`${label.role} ${name} covers a point or an arrowhead`)
    if (label.role === 'label') {
      if (!within(label.box, d.frame)) out.push(`label ${name} runs outside the graph`)
      if (d.strokes.some((s) => crosses(s, label.box))) out.push(`label ${name} sits on a line or curve`)
      const { leader } = label
      if (leader && d.labels.some((l) => l !== label && crosses(leader, l.box))) out.push(`the leader line of ${name} runs through another label`)
    }
  })
  for (const { axis, px } of d.tickGaps) {
    if (px < MIN_TICK_PX - 0.01) out.push(`ticks on the ${axis} axis are ${px.toFixed(1)} px apart`)
  }
  return [...new Set(out)]
}
