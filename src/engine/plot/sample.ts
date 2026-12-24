/**
 * Curves for a drawing: y = f(x), (x(t), y(t)) and r(θ) turned into polylines cut to the window, one per unbroken piece.
 *
 * All three are one walk along a parameter. It starts from evenly spaced samples and splits each stretch until the chord
 * lies on the curve (within a fraction of a pixel of a figure 320 pixels wide). Where the change does not shrink as the
 * step does, the curve jumps there: the piece ends, so no line is ever drawn across an asymptote or a step. Where the
 * formula has no value, the piece ends at the last point that has one. Points that a straight line already passes
 * through are dropped again, so a finished curve is a few dozen points. Pure.
 */
import type { XY } from '@/shared/plot'
import { clipPolyline, simplify, type PlotWindow } from './geometry'

export interface SampleOptions {
  /** Parameter values where the curve may break (a pole, a jump). Each side is drawn right up to the break. */
  breaks?: readonly number[]
  /** Parameter values whose points must be on the drawing exactly (a vertex, a labelled point). */
  keep?: readonly number[]
  /** Even samples to start from. Default 256; more only for a curve with many narrow waves. */
  steps?: number
}

export interface FunctionOptions extends SampleOptions {
  /** Where the drawing starts and stops, when that is not the whole window. */
  from?: number
  to?: number
}

/** The drawing's size the tolerances are counted in. */
const PX = 320
const TOL = 0.15
const MAX_DEPTH = 12
const BUDGET = 20000

type Path = (t: number) => XY

function trace(path: Path, from: number, to: number, w: PlotWindow, options: SampleOptions): XY[][] {
  const xSpan = w.x[1] - w.x[0]
  const ySpan = w.y[1] - w.y[0]
  if (!(xSpan > 0) || !(ySpan > 0) || !(to > from) || !Number.isFinite(to - from)) return []
  const ux = PX / xSpan
  const uy = PX / ySpan
  // Far outside the window only the direction matters: values are held a few windows away, so a pole stays finite.
  const hold = (v: number, lo: number, hi: number, span: number) => Math.min(hi + 4 * span, Math.max(lo - 4 * span, v))
  const at = (t: number): XY | null => {
    const [x, y] = path(t)
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null
    return [hold(x, w.x[0], w.x[1], xSpan), hold(y, w.y[0], w.y[1], ySpan)]
  }
  const dist = (p: XY, q: XY) => Math.hypot((p[0] - q[0]) * ux, (p[1] - q[1]) * uy)
  const mix = (p: XY, q: XY, k: number): XY => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]
  const beyond = (p: XY, q: XY, r: XY) =>
    (p[0] < w.x[0] && q[0] < w.x[0] && r[0] < w.x[0]) ||
    (p[0] > w.x[1] && q[0] > w.x[1] && r[0] > w.x[1]) ||
    (p[1] < w.y[0] && q[1] < w.y[0] && r[1] < w.y[0]) ||
    (p[1] > w.y[1] && q[1] > w.y[1] && r[1] > w.y[1])

  // A piece is a list of runs: the points between two that must stay.
  const pieces: XY[][][] = []
  let runs: XY[][] = []
  let cur: XY[] = []
  let count = 0
  const add = (p: XY) => {
    const last = cur[cur.length - 1]
    if (last && last[0] === p[0] && last[1] === p[1]) return
    cur.push(p)
    count += 1
  }
  const endPiece = () => {
    if (cur.length > 1) runs.push(cur)
    if (runs.length) pieces.push(runs)
    runs = []
    cur = []
  }
  const pin = () => {
    const last = cur[cur.length - 1]
    if (!last) return
    if (cur.length > 1) runs.push(cur)
    cur = [last]
  }

  /** The last point that exists between a parameter that has one and one that has none. */
  const edge = (td: number, pd: XY, tu: number): [number, XY] => {
    let a = td
    let pa = pd
    let b = tu
    for (let k = 0; k < 80; k++) {
      const m = a + (b - a) / 2
      if (m === a || m === b) break
      const pm = at(m)
      if (pm) {
        a = m
        pa = pm
      } else b = m
    }
    return [a, pa]
  }

  /** As fine as the splitting goes and still a gap: a jump, or only steep? */
  const joinOrBreak = (t0: number, p0: XY, t1: number, p1: XY) => {
    let a = t0
    let pa = p0
    let b = t1
    let pb = p1
    for (let k = 0; k < 60 && dist(pa, pb) > 1; k++) {
      const m = a + (b - a) / 2
      if (m === a || m === b) break
      const pm = at(m)
      if (!pm) {
        add(edge(a, pa, m)[1])
        endPiece()
        add(edge(b, pb, m)[1])
        add(p1)
        return
      }
      if (dist(pa, pm) >= dist(pm, pb)) {
        b = m
        pb = pm
      } else {
        a = m
        pa = pm
      }
    }
    if (dist(pa, pb) > 1) {
      add(pa)
      endPiece()
      add(pb)
    }
    add(p1)
  }

  /** Is the curve on the chord? Two inner points are looked at when the chord is long, so a jump cannot hide at its middle. */
  const flat = (t0: number, p0: XY, t1: number, p1: XY, pm: XY): boolean => {
    if (dist(pm, mix(p0, p1, 0.5)) > TOL) return false
    if (dist(p0, p1) <= 3) return true
    for (const k of [0.25, 0.75]) {
      const q = at(t0 + (t1 - t0) * k)
      if (!q || dist(q, mix(p0, p1, k)) > 2 * TOL) return false
    }
    return true
  }

  const stretch = (t0: number, p0: XY | null, t1: number, p1: XY | null, depth: number): void => {
    if (!p0 && !p1) {
      // It may exist for a moment in between: look once or twice, no more.
      if (depth >= 2) return
      const m = t0 + (t1 - t0) / 2
      const pm = at(m)
      if (pm) {
        stretch(t0, null, m, pm, depth + 1)
        stretch(m, pm, t1, null, depth + 1)
      }
      return
    }
    if (!p0) {
      const [te, pe] = edge(t1, p1!, t0)
      endPiece()
      add(pe)
      stretch(te, pe, t1, p1, depth)
      return
    }
    if (!p1) {
      const [te, pe] = edge(t0, p0, t1)
      stretch(t0, p0, te, pe, depth)
      endPiece()
      return
    }
    if (t0 === t1) return
    if (depth >= MAX_DEPTH || count > BUDGET) {
      joinOrBreak(t0, p0, t1, p1)
      return
    }
    const m = t0 + (t1 - t0) / 2
    const pm = at(m)
    if (pm && ((depth >= 2 && beyond(p0, pm, p1)) || flat(t0, p0, t1, p1, pm))) {
      add(p1)
      return
    }
    stretch(t0, p0, m, pm, depth + 1)
    stretch(m, pm, t1, p1, depth + 1)
  }

  const span = to - from
  const inner = (list: readonly number[] | undefined) => (list ?? []).filter((t) => t > from && t < to)
  const breaks = new Set(inner(options.breaks))
  const cuts = [...new Set([...breaks, ...inner(options.keep)])].sort((a, b) => a - b)
  const bounds = [from, ...cuts, to]
  const isBreak = (t: number) => breaks.has(t) || (options.breaks ?? []).includes(t)
  for (let i = 0; i + 1 < bounds.length; i++) {
    const lo = bounds[i]!
    const hi = bounds[i + 1]!
    // Just inside a break, so what is drawn is the limit from this side and not the value at the break itself.
    const nudge = (hi - lo) * 1e-9
    const t0 = isBreak(lo) ? lo + nudge : lo
    const t1 = isBreak(hi) ? hi - nudge : hi
    const n = Math.max(8, Math.ceil(((options.steps ?? 256) * (hi - lo)) / span))
    let tp = t0
    let pp = at(t0)
    if (pp) add(pp)
    for (let j = 1; j <= n; j++) {
      const t = j === n ? t1 : t0 + ((t1 - t0) * j) / n
      const p = at(t)
      stretch(tp, pp, t, p, 0)
      tp = t
      pp = p
    }
    if (isBreak(hi)) endPiece()
    else pin()
  }
  endPiece()

  const digits = (s: number) => Math.min(12, Math.max(0, 5 - Math.floor(Math.log10(s))))
  const xd = digits(xSpan)
  const yd = digits(ySpan)
  const round = (p: XY): XY => [Number(p[0].toFixed(xd)) + 0, Number(p[1].toFixed(yd)) + 0]
  return pieces.flatMap((rs) => {
    const slim = rs.flatMap((run, k) => {
      const s = simplify(run, 0.04, [ux, uy])
      return k === 0 ? s : s.slice(1)
    })
    return clipPolyline(slim.map(round), w)
  })
}

/** y = f(x) across the window (or from `from` to `to`). */
export function sampleFunction(f: (x: number) => number, w: PlotWindow, options: FunctionOptions = {}): XY[][] {
  return trace((x) => [x, f(x)], Math.max(w.x[0], options.from ?? w.x[0]), Math.min(w.x[1], options.to ?? w.x[1]), w, options)
}

/** The curve (x(t), y(t)) for t from `range[0]` to `range[1]`, its points in the direction of increasing t. */
export function sampleParametric(x: (t: number) => number, y: (t: number) => number, range: readonly [number, number], w: PlotWindow, options: SampleOptions = {}): XY[][] {
  return trace((t) => [x(t), y(t)], range[0], range[1], w, options)
}

/** The polar curve r(θ), θ in radians. A negative r is drawn on the opposite ray, as in class. */
export function samplePolar(r: (theta: number) => number, w: PlotWindow, range: readonly [number, number] = [0, 2 * Math.PI], options: SampleOptions = {}): XY[][] {
  return trace((t) => [r(t) * Math.cos(t), r(t) * Math.sin(t)], range[0], range[1], w, options)
}

/** The curve itself must not touch a label, but a sequence's points (n, a_n) stand alone: whole n inside the window. */
export function sequencePoints(a: (n: number) => number, w: PlotWindow, first = 1): XY[] {
  const out: XY[] = []
  for (let n = Math.max(first, Math.ceil(w.x[0])); n <= w.x[1]; n++) {
    const y = a(n)
    if (Number.isFinite(y) && y >= w.y[0] && y <= w.y[1]) out.push([n, y])
  }
  return out
}
