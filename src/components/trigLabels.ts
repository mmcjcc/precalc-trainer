/**
 * Where the labels of a trig figure go (components/TrigFigure.tsx). Each label takes the spot nearest to its usual one
 * where nothing is in the way: no side, no arc, no other label, and no axis if that can be helped (a label's pale
 * outline keeps it readable on an axis). Pure, in SVG units (y points down), for the figure and its tests.
 */
import { segHitsBox, type Box, type Pt, type Seg } from './trigTriangle'

export const VW = 320
export const VH = 320
export const CX = 160
export const CY = 160

const rad = (deg: number) => (deg * Math.PI) / 180
/** A point at `deg` (math angle, counterclockwise from +x) and distance `r` from the centre, in SVG units. */
export function polar(deg: number, r: number): Pt {
  return { x: CX + r * Math.cos(rad(deg)), y: CY - r * Math.sin(rad(deg)) }
}

/** Half a label's width and height in SVG units (14-unit semibold text: about 8 units a character). */
export function labelHalfSize(text: string): { w: number; h: number } {
  return { w: text.length * 4 + 2, h: 8 }
}

/** Half a label's size as it is drawn, for the labels near the origin, where room is scarce: punctuation is narrow. */
export function inkHalf(text: string, size = 14): { w: number; h: number } {
  const w = [...text].reduce((sum, c) => sum + (' .,'.includes(c) ? 0.3 : '/°()r'.includes(c) ? 0.42 : 0.64), 0)
  return { w: (w * size) / 2, h: size * 0.38 }
}

type Half = { w: number; h: number }
type Spot = { at: Pt; cost: number }

export interface InTheWay {
  /** Sides, arcs and the like. */
  lines: readonly Seg[]
  axes: readonly Seg[]
  /** Labels placed before this one. */
  boxes: readonly Box[]
  /** The angle's arc around the origin: a label stays outside it. */
  arc: number
  /** The circle: a label stays inside it or outside it, not on it. */
  circle?: number
}

export const boxAround = (at: Pt, half: Half, room = 0): Box => ({ l: at.x - half.w - room, t: at.y - half.h - room, r: at.x + half.w + room, b: at.y + half.h + room })
const overlap = (p: Box, q: Box) => p.l < q.r && q.l < p.r && p.t < q.b && q.t < p.b

function isFree(at: Pt, half: Half, way: InTheWay, onAxis: boolean): boolean {
  const box = boxAround(at, half, 2.5)
  if (box.l < 1 || box.t < 1 || box.r > VW - 1 || box.b > VH - 1) return false
  const dx = Math.abs(at.x - CX)
  const dy = Math.abs(at.y - CY)
  const near = Math.hypot(Math.max(dx - half.w, 0), Math.max(dy - half.h, 0))
  if (near < way.arc + 4) return false
  if (way.circle !== undefined && near < way.circle + 5 && Math.hypot(dx + half.w, dy + half.h) > way.circle - 4) return false
  if (way.boxes.some((b) => overlap(b, boxAround(at, half, 6))) || way.lines.some((s) => segHitsBox(s, box))) return false
  return onAxis || !way.axes.some((s) => segHitsBox(s, box))
}

/** The best free spot; if every free spot is on an axis, the best of those; if there is none, the first of all. */
function best(spots: Spot[], half: Half, way: InTheWay): Pt {
  const ranked = spots.map((s, i) => ({ ...s, i })).sort((a, b) => a.cost - b.cost || a.i - b.i)
  return (ranked.find((s) => isFree(s.at, half, way, false)) ?? ranked.find((s) => isFree(s.at, half, way, true)) ?? ranked[0]!).at
}

/**
 * The label of an angle turning from 0° to `deg`: inside the angle, near its middle and near its arc. Past a full turn:
 * outside the spiral, just before its end. An angle too narrow for its label has it farther out, or beside it.
 */
export function angleLabelAt(deg: number, half: Half, way: InTheWay): Pt {
  const total = Math.abs(deg)
  const sign = deg < 0 ? -1 : 1
  const usual = total > 360 ? total - 32 : total / 2
  const spots: Spot[] = []
  for (let off = -90; off <= 90; off += 5) {
    const t = usual + off
    if (t < 1) continue
    const beyond = t > total - 1 ? 45 : 0
    for (let d = way.arc + 6; d <= 150; d += 4) spots.push({ at: polar(sign * t, d), cost: Math.abs(off) * 0.6 + d + beyond })
  }
  return best(spots, half, way)
}

/** The unit normal to the terminal side through P that points away from the drop to the x-axis (away from the triangle). */
export function awayFromDrop(P: Pt): Pt {
  const len = Math.hypot(P.x - CX, P.y - CY) || 1
  const n = { x: -(P.y - CY) / len, y: (P.x - CX) / len }
  // From the middle of the terminal side to the drop's foot.
  const inside = n.x * (P.x - CX) + n.y * (CY - P.y) > 0
  return inside ? { x: -n.x, y: -n.y } : n
}

/** The label of the part of the terminal side from the origin to P. `n`: the unit normal on the label's usual side. */
export function sideLabelAt(P: Pt, n: Pt, half: Half, way: InTheWay): Pt {
  const spots: Spot[] = []
  for (const side of [1, -1]) {
    for (const t of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74]) {
      for (const more of [0, 4, 8]) {
        const d = side * (half.w * Math.abs(n.x) + half.h * Math.abs(n.y) + 8 + more)
        spots.push({ at: { x: CX + (P.x - CX) * t + n.x * d, y: CY + (P.y - CY) * t + n.y * d }, cost: (side < 0 ? 30 : 0) + Math.abs(t - 0.5) * 60 + more })
      }
    }
  }
  return best(spots, half, way)
}

/** The label of the point P, whose usual spot is `usual`: with an axis there, beside P instead, on the side away from the y-axis. */
export function pointLabelSpot(P: Pt, usual: Pt, half: Half, way: InTheWay): Pt {
  const out = P.x < CX ? -1 : 1
  const spots: Spot[] = [{ at: usual, cost: 0 }]
  for (const [k, side] of [out, -out].entries()) {
    for (let dy = -16; dy <= 16; dy += 4) for (const more of [0, 5, 10]) spots.push({ at: { x: P.x + side * (half.w + 8 + more), y: P.y + dy }, cost: 10 + k * 20 + Math.abs(dy) + more })
  }
  return best(spots, half, way)
}

const O: Pt = { x: CX, y: CY }
/** The axes as drawn, and the boxes of their names. */
export const AXES: readonly Seg[] = [
  { a: { x: 10, y: CY }, b: { x: VW - 8, y: CY } },
  { a: { x: CX, y: VH - 10 }, b: { x: CX, y: 8 } },
]
export const X_NAME: Pt = { x: VW - 12, y: CY + 16 }
export const Y_NAME: Pt = { x: CX + 14, y: 14 }
export const AXIS_NAMES: readonly Box[] = [X_NAME, Y_NAME].map((at) => boxAround(at, { w: 5, h: 6 }))
export const fromOrigin = (b: Pt): Seg => ({ a: O, b })

/** The reference angle's arc: from the terminal side to the nearest part of the x-axis. */
export const REFERENCE_R = 50
export function referenceArc(deg: number): { from: number; to: number; lines: Seg[] } {
  const c = ((deg % 360) + 360) % 360
  const axis = c < 90 ? 0 : c < 270 ? 180 : 360
  const from = Math.min(c, axis)
  const to = Math.max(c, axis)
  const n = Math.max(1, Math.ceil((to - from) / 10))
  const at = (i: number) => polar(from + ((to - from) * i) / n, REFERENCE_R)
  return { from, to, lines: Array.from({ length: n }, (_, i) => ({ a: at(i), b: at(i + 1) })) }
}

/** The reference angle's label: outside its arc, in the middle of it; where that is too narrow, farther out or beside it. */
export function referenceLabelAt(deg: number, half: Half, way: InTheWay): Pt {
  const { from, to } = referenceArc(deg)
  const spots: Spot[] = []
  for (let off = -60; off <= 60; off += 5) {
    const a = (from + to) / 2 + off
    const beyond = a < from + 1 || a > to - 1 ? 40 : 0
    for (let d = REFERENCE_R + 10; d <= 150; d += 4) spots.push({ at: polar(a, d), cost: Math.abs(off) * 0.6 + d + beyond })
  }
  return best(spots, half, { ...way, arc: Math.max(way.arc, REFERENCE_R) })
}
