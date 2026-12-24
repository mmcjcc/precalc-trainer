/**
 * The lesson's pictures: points, lines and compass arcs in a small world of their own (y up), laid out as one drawing for a
 * phone. Arcs are the short dashed pieces a compass leaves, each on its true circle.
 */
import type { PartsFigure } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { Drawing, Shape } from '@/engine/plot'
import { arrowHead, boxOf, FULL_WIDTH, type Box } from '@/engine/plot/drawing'
import { alongSegment, aroundPoint, besideArc, placeLabels, type LabelRequest } from '@/engine/plot/place'
import type { XY } from '@/shared/plot'

export type Item =
  /** `ends`: arrowheads. `look`: given (default), aid (thin) or result (thick, coral). `name` stands near its start, `label` at its middle, or in the middle of the stretch `labelOn`. */
  | { is: 'line'; from: XY; to: XY; ends?: 'one' | 'both'; look?: 'given' | 'aid' | 'result'; name?: string; label?: string; labelOn?: readonly [number, number]; ticks?: 1 | 2 | 3 }
  /** A piece of a compass arc: its center and radius, and the directions it runs between, in degrees counterclockwise. */
  | { is: 'arc'; center: XY; r: number; from: number; to: number }
  | { is: 'circle'; center: XY; r: number }
  /** `r`: the radius of its little arc on the page. */
  | { is: 'angle'; at: XY; from: number; to: number; label: string; r?: number }

export interface Scene {
  dots: readonly { name: string; at: XY }[]
  items: readonly Item[]
}

/** How the picture lies on the page. */
export interface Pose {
  turn: number
  flip: boolean
}
export const LEVEL: Pose = { turn: 0, flip: false }

const RAD = Math.PI / 180
const PAD = 26
const DOT = 3.5
const MAX_HEIGHT = 230
const SIZE = 14

export const polar = ([x, y]: XY, r: number, deg: number): XY => [x + r * Math.cos(deg * RAD), y + r * Math.sin(deg * RAD)]
export const directionOf = ([ax, ay]: XY, [bx, by]: XY): number => Math.atan2(by - ay, bx - ax) / RAD
export const apart = ([ax, ay]: XY, [bx, by]: XY): number => Math.hypot(bx - ax, by - ay)
/** The point `t` of the way from one point to another; past the end for t above 1. */
export const between = ([ax, ay]: XY, [bx, by]: XY, t: number): XY => [ax + (bx - ax) * t, ay + (by - ay) * t]

/** The short piece of an arc that a compass leaves around a point. */
export const arcAt = (center: XY, through: XY, half = 14): Item => ({ is: 'arc', center, r: apart(center, through), from: directionOf(center, through) - half, to: directionOf(center, through) + half })

function points(item: Item): XY[] {
  if (item.is === 'line') return [item.from, item.to]
  if (item.is === 'angle') return [item.at]
  const [from, to] = item.is === 'circle' ? [0, 360] : [item.from, item.to]
  const steps = Math.max(6, Math.ceil((to - from) / 6))
  return Array.from({ length: steps + 1 }, (_, i) => polar(item.center, item.r, from + ((to - from) * i) / steps))
}

const pairs = (list: readonly XY[]): [XY, XY][] => list.slice(1).map((p, i) => [list[i]!, p])

export function drawingOf(scene: Scene, { turn, flip }: Pose = LEVEL): Drawing {
  const posed = (p: XY): XY => polar([0, 0], Math.hypot(...p), (flip ? 180 - directionOf([0, 0], p) : directionOf([0, 0], p)) + turn)
  const all = [...scene.dots.map((d) => d.at), ...scene.items.flatMap(points)].map(posed)
  const world = boxOf(all)
  const [w, h] = [world.r - world.l, world.b - world.t]
  const scale = Math.min((FULL_WIDTH - 2 * PAD) / Math.max(w, 1e-6), (MAX_HEIGHT - 2 * PAD) / Math.max(h, 1e-6))
  const height = Math.round(h * scale + 2 * PAD)
  const left = (FULL_WIDTH - w * scale) / 2
  const at = (p: XY): XY => {
    const [x, y] = posed(p)
    return [left + (x - world.l) * scale, height - PAD - (y - world.t) * scale]
  }

  const shapes: Shape[] = []
  const over: Shape[] = []
  const strokes: [XY, XY][] = []
  const dots: Box[] = []
  const requests: LabelRequest[] = []
  const path = (list: XY[], shape: Pick<Shape, 'role' | 'stroke' | 'width' | 'dashed'>) => {
    shapes.push({ shape: 'poly', points: list, ...shape })
    strokes.push(...pairs(list))
  }

  for (const item of scene.items) {
    if (item.is === 'angle') {
      const ends = [item.from, item.to].map((deg) => directionOf(posed(item.at), posed(polar(item.at, 1, deg))))
      const sweep = item.to - item.from
      const start = flip ? ends[1]! : ends[0]!
      const [x, y] = at(item.at)
      const r = item.r ?? 24
      path(Array.from({ length: 13 }, (_, i): XY => polar([x, y], r, -(start + (sweep * i) / 12))), { role: 'angle', stroke: 'navy', width: 1.5 })
      requests.push({ text: item.label, size: SIZE - 1, ink: 'ink', spots: besideArc([x, y], r, start + sweep / 2, sweep) })
      continue
    }
    const list = points(item).map(at)
    if (item.is === 'circle') path(list, { role: 'circle', stroke: 'navy', width: 2 })
    else if (item.is === 'arc') path(list, { role: 'arc', stroke: 'teal', width: 1.75, dashed: true })
    else {
      const [a, b] = list as [XY, XY]
      const look = item.look ?? 'given'
      const ink = look === 'result' ? 'coral' : look === 'aid' ? 'gray' : 'navy'
      let [from, to] = [a, b]
      for (const [tip, tail] of [...(item.ends ? [[b, a]] : []), ...(item.ends === 'both' ? [[a, b]] : [])] as [XY, XY][]) {
        const { head, neck } = arrowHead(tail, tip)
        over.push({ shape: 'poly', points: head, closed: true, role: 'arrow', fill: ink })
        dots.push(boxOf(head))
        if (tip === b) to = neck
        else from = neck
      }
      path([from, to], { role: look, stroke: ink, width: look === 'result' ? 3.5 : look === 'aid' ? 1.25 : 2 })
      const long = apart(a, b) || 1
      const [ux, uy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
      for (let k = 0; k < (item.ticks ?? 0); k++) {
        // Off the middle, where a label or a crossing line may stand.
        const s = long * 0.42 + (k - (item.ticks! - 1) / 2) * 5
        const mid: XY = [a[0] + ux * s, a[1] + uy * s]
        const tick: [XY, XY] = [[mid[0] - uy * 5, mid[1] + ux * 5], [mid[0] + uy * 5, mid[1] - ux * 5]]
        over.push({ shape: 'line', from: tick[0], to: tick[1], role: 'tick mark', stroke: 'ink', width: 1.5 })
        strokes.push(tick)
      }
      if (item.name) requests.push({ text: item.name, size: SIZE, ink: 'ink', spots: alongSegment(between(a, b, 0.02), between(a, b, 0.24)) })
      if (item.label) requests.push({ text: item.label, size: SIZE - 1, ink: 'ink', spots: alongSegment(between(a, b, item.labelOn?.[0] ?? 0), between(a, b, item.labelOn?.[1] ?? 1)) })
    }
  }
  for (const { name, at: p } of scene.dots) {
    const c = at(p)
    over.push({ shape: 'circle', at: c, r: DOT, role: 'point', fill: 'navy' })
    dots.push({ l: c[0] - DOT, r: c[0] + DOT, t: c[1] - DOT, b: c[1] + DOT })
    requests.push({ text: name, size: SIZE, ink: 'ink', spots: aroundPoint(c, DOT) })
  }
  const frame: Box = { l: 0, t: 0, r: FULL_WIDTH, b: height }
  return { width: FULL_WIDTH, height, frame, shapes: [...shapes, ...over], labels: placeLabels(requests, { frame, strokes, dots, soft: [], fixed: [] }), strokes, dots, tickGaps: [], notes: [] }
}

export const figureOf = (scene: Scene, ariaLabel: string, pose?: Pose): PartsFigure => ({ kind: 'drawing', spec: { drawing: drawingOf(scene, pose), ariaLabel } })

// --- names -----------------------------------------------------------------------------------------------------

/** Names for what is given, for the points where arcs cross a line, and for the points where two arcs meet: no letter twice. */
export const TRIPLES = ['ABC', 'JKL', 'PQR', 'XYZ'] as const
export const PAIRS = ['DE', 'GH', 'ST', 'UV'] as const
export const SINGLES = ['F', 'N', 'W'] as const
/** No inches: "3 in from a line" reads like a slip of the pen. */
export type Unit = 'cm' | 'm' | 'ft'
export const UNITS = ['cm', 'm', 'ft'] as const

export const pickTriples = (rng: Rng): string[][] => rng.shuffle(TRIPLES).map((t) => [...t])
