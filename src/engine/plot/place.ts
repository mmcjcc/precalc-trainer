/**
 * Placing the labels inside a drawing. Each label brings its possible spots, cheapest first in the sense a textbook
 * would use: beside the thing it names, on its usual side. The first spot that keeps off every line, dot and other label
 * wins; a spot far from its point brings a leader line and is a last resort. When one label ends up with nowhere to go,
 * the placing starts again with that label first. Pure and deterministic.
 */
import type { XY } from '@/shared/plot'
import { boxAt, crosses, grow, halfHeight, overlaps, textWidth, within, type Box, type Ink, type PlacedLabel } from './drawing'

export interface Spot {
  x: number
  y: number
  cost: number
  /** The point a leader line would start from, when this spot is too far to speak for itself. */
  from?: XY
}

export interface LabelRequest {
  text: string
  size: number
  ink: Ink
  /** Spots for a label of this half-width and half-height. */
  spots: (hw: number, hh: number) => Spot[]
}

export interface Obstacles {
  frame: Box
  strokes: readonly [XY, XY][]
  dots: readonly Box[]
  /** Lines a label may cross (its white edge breaks them) but would rather not: the axes. */
  soft: readonly [XY, XY][]
  /** Labels already there, such as ring numbers. */
  fixed: readonly Box[]
}

/** Clear space kept around a label, counting half the width of a drawn line. */
const AIR = 2

function leaderTo(from: XY, box: Box): [XY, XY] {
  const near: XY = [Math.min(box.r, Math.max(box.l, from[0])), Math.min(box.b, Math.max(box.t, from[1]))]
  const dx = near[0] - from[0]
  const dy = near[1] - from[1]
  const len = Math.hypot(dx, dy) || 1
  // Starts just off the point and stops just short of the text.
  const a = Math.min(5, len / 3)
  return [
    [from[0] + (dx / len) * a, from[1] + (dy / len) * a],
    [near[0] - (dx / len) * 1.5, near[1] - (dy / len) * 1.5],
  ]
}

/** Do two segments cross? */
function meet(a: XY, b: XY, p: XY, q: XY): boolean {
  const turn = (u: XY, v: XY, w: XY) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0])
  return turn(a, b, p) * turn(a, b, q) < 0 && turn(p, q, a) * turn(p, q, b) < 0
}

function placeOne(req: LabelRequest, o: Obstacles, placed: readonly PlacedLabel[]): { label: PlacedLabel; clear: boolean } {
  const hw = textWidth(req.text, req.size) / 2
  const hh = halfHeight(req.size)
  const make = (s: Spot): PlacedLabel => {
    const box = boxAt(s.x, s.y, req.text, req.size)
    return { text: req.text, x: s.x, y: s.y, size: req.size, ink: req.ink, bold: true, box, role: 'label', ...(o.soft.some((seg) => crosses(seg, box)) ? { patch: true } : {}), ...(s.from ? { leader: leaderTo(s.from, box) } : {}) }
  }
  const softCost = (s: Spot) => {
    const box = boxAt(s.x, s.y, req.text, req.size)
    const onAxis = o.soft.some((seg) => crosses(seg, box)) ? 9 : 0
    if (!s.from) return onAxis
    // A leader line that runs over another line seems to point at that one.
    const [a, b] = leaderTo(s.from, box)
    return onAxis + 14 * o.strokes.filter(([p, q]) => meet(a, b, p, q)).length
  }
  const spots = req.spots(hw, hh).filter((s) => within(boxAt(s.x, s.y, req.text, req.size), grow(o.frame, -1)))
  let best: PlacedLabel | null = null
  let fewest = Infinity
  // Spots beside the thing first; those that need a leader line are weighed only when none of them is free.
  for (const group of [spots.filter((s) => !s.from), spots.filter((s) => s.from)]) {
    const ranked = group.map((s) => ({ s, cost: s.cost + softCost(s) })).sort((a, b) => a.cost - b.cost)
    for (const { s } of ranked) {
      const label = make(s)
      const air = grow(label.box, AIR)
      const { leader } = label
      const hits =
        o.strokes.filter((seg) => crosses(seg, air)).length +
        5 * o.dots.filter((d) => overlaps(d, air)).length +
        5 * o.fixed.filter((b) => overlaps(b, air)).length +
        5 * placed.filter((p) => overlaps(p.box, air) || (p.leader && crosses(p.leader, air)) || (leader && crosses(leader, grow(p.box, 1)))).length +
        (leader ? o.dots.filter((d) => crosses(leader, d) && !(s.from && s.from[0] >= d.l && s.from[0] <= d.r && s.from[1] >= d.t && s.from[1] <= d.b)).length : 0)
      if (hits === 0) return { label, clear: true }
      if (hits < fewest) {
        fewest = hits
        best = label
      }
    }
  }
  // Nowhere fits inside the graph at all: put it at its first spot, and let drawingIssues say so.
  return { label: best ?? make(req.spots(hw, hh)[0]!), clear: false }
}

export function placeLabels(requests: readonly LabelRequest[], o: Obstacles): PlacedLabel[] {
  let order = requests.map((_, i) => i)
  let best: PlacedLabel[] = []
  let fewest = Infinity
  for (let attempt = 0; attempt <= Math.min(8, requests.length); attempt++) {
    const placed: PlacedLabel[] = []
    const byIndex: PlacedLabel[] = []
    const stuck: number[] = []
    for (const i of order) {
      const { label, clear } = placeOne(requests[i]!, o, placed)
      placed.push(label)
      byIndex[i] = label
      if (!clear) stuck.push(i)
    }
    if (stuck.length < fewest) {
      fewest = stuck.length
      best = byIndex
    }
    if (!stuck.length) break
    order = [...stuck, ...order.filter((i) => !stuck.includes(i))]
  }
  return best
}

// ---- spots for each kind of thing ----

/** How far along a direction a box's middle must be for the box to stay `gap` away from the starting point. */
function reach(nx: number, ny: number, hw: number, hh: number, gap: number): number {
  let lo = 0
  let hi = hw + hh + gap + 1
  for (let k = 0; k < 12; k++) {
    const d = (lo + hi) / 2
    const away = Math.hypot(Math.max(0, Math.abs(nx) * d - hw), Math.max(0, Math.abs(ny) * d - hh))
    if (away >= gap) hi = d
    else lo = d
  }
  return hi
}

// Usual sides first: above right, above, right, above left ... (y grows downward).
const COMPASS: readonly [number, number][] = [
  [45, 0],
  [90, 1],
  [0, 1.5],
  [135, 2],
  [-45, 2.5],
  [180, 3],
  [-90, 3],
  [-135, 3.5],
]

/** Around a dot: the eight usual sides, then farther out with a leader line. */
export function aroundPoint([x, y]: XY, radius: number) {
  return (hw: number, hh: number): Spot[] => {
    const out: Spot[] = []
    const put = (deg: number, gap: number, cost: number, leader: boolean) => {
      const nx = Math.cos((deg * Math.PI) / 180)
      const ny = -Math.sin((deg * Math.PI) / 180)
      const d = reach(nx, ny, hw, hh, gap)
      out.push({ x: x + nx * d, y: y + ny * d, cost, ...(leader ? { from: [x, y] as XY } : {}) })
    }
    for (const gap of [2.5, 6]) for (const [deg, c] of COMPASS) put(deg, radius + gap, c + (gap - 2.5) * 2, false)
    for (const gap of [5]) for (const deg of [22.5, 67.5, 112.5, 157.5, -22.5, -67.5, -112.5, -157.5]) put(deg, radius + gap - 1, 7, false)
    for (const gap of [14, 22, 32, 44, 58, 74]) for (let deg = -165; deg <= 180; deg += 15) put(deg, radius + gap, 22 + gap, true)
    return out
  }
}

/** Beside a line that runs through (x, y) in direction (dx, dy), on both sides. */
function beside(out: Spot[], [x, y]: XY, dx: number, dy: number, hw: number, hh: number, base: number) {
  const len = Math.hypot(dx, dy)
  if (!(len > 0)) return
  // The normal that points up (or right, for an upright line) is the usual side.
  let nx = dy / len
  let ny = -dx / len
  if (ny > 1e-6 || (Math.abs(ny) <= 1e-6 && nx < 0)) {
    nx = -nx
    ny = -ny
  }
  const need = Math.abs(nx) * hw + Math.abs(ny) * hh
  for (const [gap, cost] of [
    [3.5, 0],
    [7, 3],
    [12, 9],
  ] as const) {
    out.push({ x: x + nx * (need + gap), y: y + ny * (need + gap), cost: base + cost })
    out.push({ x: x - nx * (need + gap), y: y - ny * (need + gap), cost: base + cost + 1.5 })
  }
  for (const gap of [22, 34, 48, 64]) {
    for (const s of [1, -1]) out.push({ x: x + s * nx * (need + gap), y: y + s * ny * (need + gap), cost: base + 22 + gap, from: [x, y] })
  }
}

/** Beside a segment or a vector: its middle first. */
export function alongSegment(a: XY, b: XY) {
  return (hw: number, hh: number): Spot[] => {
    const out: Spot[] = []
    for (const [t, cost] of [
      [0.5, 0],
      [0.42, 0.6],
      [0.58, 0.6],
      [0.33, 1.5],
      [0.67, 1.5],
      [0.24, 3],
      [0.76, 3],
      [0.15, 6],
      [0.86, 6],
    ] as const) {
      beside(out, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], b[0] - a[0], b[1] - a[1], hw, hh, cost)
    }
    return out
  }
}

/** Along a curve: near its right-hand end first, where the eye leaves it, then anywhere. */
export function alongCurve(pieces: readonly (readonly XY[])[]) {
  return (hw: number, hh: number): Spot[] => {
    const out: Spot[] = []
    const total = pieces.reduce((s, p) => s + pathLength(p), 0)
    if (!(total > 0)) return out
    const xs = pieces.flatMap((p) => p.map((q) => q[0]))
    const right = Math.max(...xs)
    const width = right - Math.min(...xs) || 1
    for (const piece of pieces) {
      const n = Math.max(3, Math.round((40 * pathLength(piece)) / total))
      for (let k = 0; k <= n; k++) {
        const p = pointAlong(piece, k / n)
        if (p) beside(out, p.at, p.dir[0], p.dir[1], hw, hh, (12 * (right - p.at[0])) / width)
      }
    }
    return out
  }
}

/** Where the author put it, or as near to that as there is room. */
export function nearSpot([x, y]: XY) {
  return (): Spot[] => {
    const out: Spot[] = [{ x, y, cost: 0 }]
    for (const d of [4, 8, 13, 19, 26, 34]) for (let deg = 0; deg < 360; deg += 30) out.push({ x: x + d * Math.cos((deg * Math.PI) / 180), y: y - d * Math.sin((deg * Math.PI) / 180), cost: 10 + d })
    return out
  }
}

/** An angle's number: on the middle of the angle just past its arc, then farther out, then outside it with a leader. */
export function besideArc([x, y]: XY, radius: number, midDeg: number, sweepDeg: number) {
  return (hw: number, hh: number): Spot[] => {
    const out: Spot[] = []
    const put = (deg: number, gap: number, cost: number, leader: boolean) => {
      const c = Math.cos((deg * Math.PI) / 180)
      const s = -Math.sin((deg * Math.PI) / 180)
      const d = reach(c, s, hw, hh, radius + gap)
      out.push({ x: x + c * d, y: y + s * d, cost, ...(leader ? { from: [x + c * radius, y + s * radius] as XY } : {}) })
    }
    for (const gap of [3, 6, 10, 16, 24, 34]) {
      for (const part of [0, 0.12, -0.12, 0.25, -0.25]) put(midDeg + part * sweepDeg, gap, gap + 10 * Math.abs(part), false)
    }
    for (const gap of [18, 28, 40, 54]) for (let k = 0; k < 24; k++) put(midDeg + 15 * k, gap, 45 + gap + Math.min(k, 24 - k), true)
    return out
  }
}

export function pathLength(points: readonly XY[]): number {
  let s = 0
  for (let i = 1; i < points.length; i++) s += Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1])
  return s
}

/** The point a share `k` of the way along a polyline, and the direction it runs there. */
export function pointAlong(points: readonly XY[], k: number): { at: XY; dir: XY } | null {
  let left = pathLength(points) * k
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!
    const b = points[i]!
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (len === 0) continue
    if (left <= len || i === points.length - 1) {
      const t = Math.min(1, left / len)
      return { at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], dir: [b[0] - a[0], b[1] - a[1]] }
    }
    left -= len
  }
  return null
}
