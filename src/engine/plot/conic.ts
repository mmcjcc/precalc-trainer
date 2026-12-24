/**
 * Conic sections as polylines, from the numbers a lesson works with (centre, a, b; or vertex or focus and p), and their
 * key points, so a figure's labels and its curve come from the same place. Pure.
 */
import type { XY } from '@/shared/plot'
import type { PlotWindow } from './geometry'
import { sampleParametric } from './sample'

export type Conic =
  | { kind: 'circle'; center: XY; r: number }
  /** `a` is half the major axis, `b` half the minor one; `axis` is the direction of the major axis. */
  | { kind: 'ellipse'; center: XY; a: number; b: number; axis: 'x' | 'y' }
  /** `a` is from the centre to a vertex, `b` half the conjugate axis; `axis` is the direction the branches open. */
  | { kind: 'hyperbola'; center: XY; a: number; b: number; axis: 'x' | 'y' }
  /** `p` is the signed distance from vertex to focus: positive opens right or up. `axis` is the axis of symmetry's direction. */
  | { kind: 'parabola'; vertex: XY; p: number; axis: 'x' | 'y' }
  | { kind: 'parabola'; focus: XY; p: number; axis: 'x' | 'y' }

export interface ConicPoints {
  center?: XY
  vertices: XY[]
  foci: XY[]
  /** The ends of an ellipse's minor axis. */
  covertices: XY[]
  /** A hyperbola's asymptotes, both through the centre, as slopes. */
  asymptotes: number[]
  /** A parabola's directrix: x = value or y = value. */
  directrix?: { x: number } | { y: number }
}

/** Swaps the coordinates of a conic whose axis runs up and down, so each kind is worked out once. */
const turned = (axis: 'x' | 'y') => (p: XY): XY => (axis === 'x' ? p : [p[1], p[0]])

/** The vertex of a parabola given by its vertex or by its focus. */
export function parabolaVertex(c: Extract<Conic, { kind: 'parabola' }>): XY {
  if ('vertex' in c) return c.vertex
  return c.axis === 'x' ? [c.focus[0] - c.p, c.focus[1]] : [c.focus[0], c.focus[1] - c.p]
}

export function conicPoints(c: Conic): ConicPoints {
  if (c.kind === 'circle') return { center: c.center, vertices: [], foci: [], covertices: [], asymptotes: [] }
  const t = turned(c.axis)
  if (c.kind === 'parabola') {
    const v = parabolaVertex(c)
    const [u, s] = t(v)
    return { vertices: [v], foci: [t([u + c.p, s])], covertices: [], asymptotes: [], directrix: c.axis === 'x' ? { x: u - c.p } : { y: u - c.p } }
  }
  const [u, s] = t(c.center)
  const f = c.kind === 'ellipse' ? Math.sqrt(c.a * c.a - c.b * c.b) : Math.hypot(c.a, c.b)
  return {
    center: c.center,
    vertices: [t([u - c.a, s]), t([u + c.a, s])],
    foci: [t([u - f, s]), t([u + f, s])],
    covertices: c.kind === 'ellipse' ? [t([u, s - c.b]), t([u, s + c.b])] : [],
    asymptotes: c.kind === 'hyperbola' ? (c.axis === 'x' ? [c.b / c.a, -c.b / c.a] : [c.a / c.b, -c.a / c.b]) : [],
  }
}

/** The conic inside the window. A hyperbola's two branches are separate pieces; vertices are always on the drawing. */
export function conicCurve(c: Conic, w: PlotWindow): XY[][] {
  const turn = 2 * Math.PI
  const quarters = [Math.PI / 2, Math.PI, (3 * Math.PI) / 2]
  if (c.kind === 'circle' || c.kind === 'ellipse') {
    const [h, k] = c.center
    const rx = c.kind === 'circle' ? c.r : c.axis === 'x' ? c.a : c.b
    const ry = c.kind === 'circle' ? c.r : c.axis === 'x' ? c.b : c.a
    return sampleParametric((t) => h + rx * Math.cos(t), (t) => k + ry * Math.sin(t), [0, turn], w, { keep: quarters })
  }
  // The others run along the direction across their axis, which covers the window whatever their size.
  const across = c.axis === 'x' ? w.y : w.x
  const draw = (along: (s: number) => number, middle: number) => {
    const range: [number, number] = [across[0], across[1]]
    return c.axis === 'x' ? sampleParametric(along, (s) => s, range, w, { keep: [middle] }) : sampleParametric((s) => s, along, range, w, { keep: [middle] })
  }
  if (c.kind === 'parabola') {
    const [u, m] = turned(c.axis)(parabolaVertex(c))
    return draw((s) => u + ((s - m) * (s - m)) / (4 * c.p), m)
  }
  const [u, m] = turned(c.axis)(c.center)
  return [-1, 1].flatMap((sign) => draw((s) => u + sign * c.a * Math.hypot(1, (s - m) / c.b), m))
}
