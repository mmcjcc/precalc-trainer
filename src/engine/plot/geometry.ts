/**
 * Clipping for drawings: segments, polylines and polygons cut to a rectangle, and the regions an inequality shades.
 * Everything here works on plain [x, y] pairs, in math units or in pixels alike. Pure.
 */
import type { XY } from '@/shared/plot'

/** The visible rectangle: x from low to high, y from low to high. */
export interface PlotWindow {
  x: readonly [number, number]
  y: readonly [number, number]
}

/** The step a textbook would rule an axis with: 1, 2 or 5 times a power of ten, giving at most `maxSteps` steps. */
export function niceStep(span: number, maxSteps = 8): number {
  const s = Math.abs(span)
  if (!(s > 0) || !Number.isFinite(s) || !(maxSteps > 0)) return 1
  const raw = s / maxSteps
  // Powers of ten are built from text: 10 ** -3 is not the same double as 0.001.
  let e = Math.floor(Math.log10(raw))
  for (;;) {
    for (const m of [1, 2, 5]) {
      const step = Number(`${m}e${e}`)
      if (step >= raw * (1 - 1e-9)) return step
    }
    e += 1
  }
}

/** The part of the segment a → b inside the rectangle, or null when none is. */
export function clipSegment(a: XY, b: XY, w: PlotWindow): [XY, XY] | null {
  let t0 = 0
  let t1 = 1
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const edges: [number, number][] = [
    [-dx, a[0] - w.x[0]],
    [dx, w.x[1] - a[0]],
    [-dy, a[1] - w.y[0]],
    [dy, w.y[1] - a[1]],
  ]
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) return null
      continue
    }
    const t = q / p
    if (p < 0) t0 = Math.max(t0, t)
    else t1 = Math.min(t1, t)
    if (t0 > t1) return null
  }
  const hold = (p: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, p))
  const at = (t: number): XY => (t === 0 ? a : t === 1 ? b : [hold(a[0] + t * dx, w.x), hold(a[1] + t * dy, w.y)])
  return [at(t0), at(t1)]
}

const same = (p: XY, q: XY) => p[0] === q[0] && p[1] === q[1]

/** A polyline cut to the rectangle: one piece for every stretch that is inside. */
export function clipPolyline(points: readonly XY[], w: PlotWindow): XY[][] {
  const out: XY[][] = []
  let cur: XY[] = []
  const flush = () => {
    if (cur.length > 1) out.push(cur)
    cur = []
  }
  for (let i = 1; i < points.length; i++) {
    const seg = clipSegment(points[i - 1]!, points[i]!, w)
    if (!seg) {
      flush()
      continue
    }
    const [p, q] = seg
    const last = cur[cur.length - 1]
    if (!last || !same(last, p)) {
      flush()
      cur.push(p)
    }
    // A segment that only touches the rectangle at a corner adds nothing to see.
    if (!same(p, q)) cur.push(q)
    if (!same(q, points[i]!)) flush()
  }
  flush()
  return out
}

/** The linear inequality a x + b y (op) c. */
export interface LinearInequality {
  a: number
  b: number
  c: number
  op: '<' | '<=' | '>' | '>='
}

const cutPolygon = (points: readonly XY[], g: (p: XY) => number): XY[] => {
  // Sutherland and Hodgman: keep the side where g >= 0.
  const out: XY[] = []
  for (let i = 0; i < points.length; i++) {
    const p = points[i]!
    const q = points[(i + 1) % points.length]!
    const gp = g(p)
    const gq = g(q)
    if (gp >= 0) out.push(p)
    if ((gp > 0 && gq < 0) || (gp < 0 && gq > 0)) {
      const t = gp / (gp - gq)
      out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])])
    }
  }
  const slim = out.filter((p, i) => !same(p, out[(i + 1) % out.length]!) || out.length === 1)
  return area(slim) > 0 ? slim : []
}

/** Area of a polygon, whichever way its corners go round. */
export function area(points: readonly XY[]): number {
  let s = 0
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i]!
    const [x2, y2] = points[(i + 1) % points.length]!
    s += x1 * y2 - x2 * y1
  }
  return Math.abs(s) / 2
}

/** The part of a polygon inside the rectangle (one polygon; a hollow shape cut in two stays joined along the edge). */
export function polygonClip(points: readonly XY[], w: PlotWindow): XY[] {
  let out = cutPolygon(points, (p) => p[0] - w.x[0])
  out = cutPolygon(out, (p) => w.x[1] - p[0])
  out = cutPolygon(out, (p) => p[1] - w.y[0])
  return cutPolygon(out, (p) => w.y[1] - p[1])
}

const side = ({ a, b, c, op }: LinearInequality) => {
  const s = op === '<' || op === '<=' ? 1 : -1
  return (p: XY) => s * (c - a * p[0] - b * p[1])
}

/**
 * The region where every inequality holds, cut to the window: one gives a half-plane, several the feasible region of a
 * system. Empty when they have no region in common there.
 */
export function halfPlane(inequality: LinearInequality | readonly LinearInequality[], w: PlotWindow): XY[] {
  const list = Array.isArray(inequality) ? (inequality as readonly LinearInequality[]) : [inequality as LinearInequality]
  let out: XY[] = [
    [w.x[0], w.y[0]],
    [w.x[1], w.y[0]],
    [w.x[1], w.y[1]],
    [w.x[0], w.y[1]],
  ]
  for (const q of list) out = cutPolygon(out, side(q))
  return out
}

/** Drops points that lie within `tol` of the line through their neighbours (Douglas and Peucker), ends always kept. */
export function simplify(points: readonly XY[], tol: number, scale: XY = [1, 1]): XY[] {
  if (points.length < 3) return [...points]
  const keep = new Uint8Array(points.length)
  keep[0] = 1
  keep[points.length - 1] = 1
  const stack: [number, number][] = [[0, points.length - 1]]
  while (stack.length) {
    const [i, j] = stack.pop()!
    const ax = points[i]![0] * scale[0]
    const ay = points[i]![1] * scale[1]
    const dx = points[j]![0] * scale[0] - ax
    const dy = points[j]![1] * scale[1] - ay
    const len2 = dx * dx + dy * dy
    let far = -1
    let farD = tol
    for (let k = i + 1; k < j; k++) {
      const px = points[k]![0] * scale[0] - ax
      const py = points[k]![1] * scale[1] - ay
      const t = len2 > 0 ? Math.min(1, Math.max(0, (px * dx + py * dy) / len2)) : 0
      const d = Math.hypot(px - t * dx, py - t * dy)
      if (d > farD) {
        far = k
        farD = d
      }
    }
    if (far > 0) {
      keep[far] = 1
      stack.push([i, far], [far, j])
    }
  }
  return points.filter((_, k) => keep[k])
}
