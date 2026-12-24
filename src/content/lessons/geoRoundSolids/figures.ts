/**
 * Pictures of solids: cylinders, cones and spheres, and the pieces geoSimilarSolids puts together. Heights and widths are
 * true to the problem; a circle seen from the side is an ellipse, solid in front and dashed behind. What is given is drawn
 * in coral with its length beside it.
 */
import type { PartsFigure } from '@/content/parts/types'
import type { Box, Drawing, Shape } from '@/engine/plot'
import { alongSegment, placeLabels, type LabelRequest, type Spot } from '@/engine/plot/place'
import type { XY } from '@/shared/plot'

export const WIDTH = 340
const SIZE = 14
/** How flat a circle looks: its height on the page over its width. */
export const FLAT = 0.27
/** Room above and below a solid for a label and its leader line. */
const ROOM = 34

type Look = 'edge' | 'hidden' | 'measure' | 'hiddenMeasure'
const PAINT: Record<Look, { stroke: 'navy' | 'coral'; width: number; dashed?: boolean }> = {
  edge: { stroke: 'navy', width: 2.2 },
  hidden: { stroke: 'navy', width: 1.4, dashed: true },
  measure: { stroke: 'coral', width: 2.2 },
  hiddenMeasure: { stroke: 'coral', width: 1.8, dashed: true },
}

/** A sheet of paper to draw on. */
export interface Sheet {
  height: number
  shapes: Shape[]
  strokes: [XY, XY][]
  dots: Box[]
  labels: LabelRequest[]
}

export const sheet = (height: number): Sheet => ({ height, shapes: [], strokes: [], dots: [], labels: [] })

export function line(s: Sheet, from: XY, to: XY, look: Look): void {
  s.shapes.push({ shape: 'line', from, to, role: look, ...PAINT[look] })
  s.strokes.push([from, to])
}

export function curve(s: Sheet, points: XY[], look: Look): void {
  s.shapes.push({ shape: 'poly', points, role: look, ...PAINT[look] })
  points.slice(1).forEach((p, i) => s.strokes.push([points[i]!, p]))
}

export function dot(s: Sheet, at: XY): void {
  s.shapes.push({ shape: 'circle', at, r: 2.6, role: 'dot', fill: 'coral' })
  s.dots.push({ l: at[0] - 3, r: at[0] + 3, t: at[1] - 3, b: at[1] + 3 })
}

/** Points of an ellipse; 0 is its right end and a quarter turn is its lowest point on the page. */
export function arc(c: XY, rx: number, ry: number, from: number, to: number): XY[] {
  const n = Math.max(12, Math.round(Math.abs(to - from) / 7))
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = ((from + ((to - from) * i) / n) * Math.PI) / 180
    return [c[0] + rx * Math.cos(t), c[1] + ry * Math.sin(t)]
  })
}

/** A flat circle seen from the side, its far half dashed when something is in front of it. */
export function disc(s: Sheet, c: XY, rx: number, back: 'dashed' | 'solid' = 'dashed'): void {
  curve(s, arc(c, rx, rx * FLAT, 0, 180), 'edge')
  curve(s, arc(c, rx, rx * FLAT, 180, 360), back === 'solid' ? 'edge' : 'hidden')
}

const rightAngle = (s: Sheet, c: XY, room: number, up: 1 | -1): void => {
  const k = Math.min(9, room / 3)
  curve(s, [[c[0] + k, c[1]], [c[0] + k, c[1] - k * up], [c[0], c[1] - k * up]], 'measure')
}

// --- labels ----------------------------------------------------------------------------------------------------------

/** Beside a line, inside the solid if there is room, else further out with a leader line. */
export const beside = (s: Sheet, text: string, a: XY, b: XY): void => void s.labels.push({ text, size: SIZE, ink: 'ink', spots: alongSegment(a, b) })

/** On the right of a slanted side, so that nobody reads it as something inside. */
export function outside(s: Sheet, text: string, a: XY, b: XY): void {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const long = Math.hypot(dx, dy)
  const [nx, ny] = [Math.abs(dy) / long, (dy > 0 ? -1 : 1) * (Math.abs(dx) / long)]
  s.labels.push({
    text,
    size: SIZE,
    ink: 'ink',
    spots: (hw, hh) =>
      [0.5, 0.42, 0.58, 0.34, 0.66, 0.26].flatMap((t, i) =>
        [5, 9].map((gap): Spot => {
          const d = nx * hw + Math.abs(ny) * hh + gap
          return { x: a[0] + dx * t + nx * d, y: a[1] + dy * t + ny * d, cost: i + gap }
        }),
      ),
  })
}

/** The height of a cone: beside its dashed line where the cone is wide enough, else outside with a thin line back to it. */
function onAxis(s: Sheet, text: string, apex: XY, c: XY, rx: number): void {
  const at = (t: number): number => apex[1] + (c[1] - apex[1]) * t
  s.labels.push({
    text,
    size: SIZE,
    ink: 'ink',
    spots: (hw, hh) => {
      const share = hh / Math.abs(c[1] - apex[1])
      const inside = [0.55, 0.62, 0.7, 0.78, 0.48].filter((t) => rx * (t - share) > 2 * hw + 11)
      return [
        ...inside.flatMap((t, i) => [1, -1].map((side): Spot => ({ x: c[0] + side * (hw + 5), y: at(t), cost: i + (side < 0 ? 0.5 : 0) }))),
        ...[0.5, 0.42, 0.58, 0.34].map((t, i): Spot => ({ x: c[0] - rx * (t + share) - hw - 12, y: at(t), cost: 30 + i, from: [c[0], at(t)] })),
      ]
    },
  })
}

/** Above (−1) or below (+1) the edge `y`, with a thin line back to the measure it names. */
export function across(s: Sheet, text: string, at: XY, y: number, side: 1 | -1): void {
  s.labels.push({
    text,
    size: SIZE,
    ink: 'ink',
    spots: (hw, hh) =>
      [0, 8, 16, -8, 24, 32].flatMap((dx) =>
        [7, 12, 18].map((gap): Spot => ({ x: at[0] + (at[0] >= WIDTH / 2 ? 1 : -1) * (dx + Math.min(12, hw / 2)), y: y + side * (gap + hh), cost: Math.abs(dx) / 8 + gap, from: at })),
      ),
  })
}

export function finish(s: Sheet, ariaLabel: string): PartsFigure {
  const frame: Box = { l: 3, t: 3, r: WIDTH - 3, b: s.height - 3 }
  const labels = placeLabels(s.labels, { frame, strokes: s.strokes, dots: s.dots, soft: [], fixed: [] })
  const drawing: Drawing = { width: WIDTH, height: s.height, frame, shapes: s.shapes, labels, strokes: s.strokes, dots: s.dots, tickGaps: [], notes: [] }
  return { kind: 'drawing', spec: { ariaLabel, drawing } }
}

// --- the solids, in pixels --------------------------------------------------------------------------------------------

/** What is written on a solid. `wide` is the length across: a radius, or a diameter when `diameter` is set. */
export interface Marks {
  wide?: string
  diameter?: boolean
  tall?: string
  slant?: string
}

/** The radius or the diameter drawn in a flat circle, with its length above or below the solid. */
export function width(s: Sheet, c: XY, rx: number, marks: Marks, side: 1 | -1, look: Look): void {
  if (!marks.wide) return
  const left: XY = marks.diameter ? [c[0] - rx, c[1]] : c
  line(s, left, [c[0] + rx, c[1]], look)
  if (!marks.diameter) dot(s, c)
  // Off the middle of a diameter, so that nobody takes the leader line for the end of a radius.
  across(s, marks.wide, [c[0] + rx * (marks.diameter ? 0.35 : 0.55), c[1]], c[1] + side * rx * FLAT, side)
}

export function cylinder(s: Sheet, c: XY, rx: number, h: number, marks: Marks, open: 'solid' | 'dashed' | 'none' = 'solid'): void {
  const [x, y] = c
  line(s, [x - rx, y], [x - rx, y - h], 'edge')
  line(s, [x + rx, y], [x + rx, y - h], marks.tall ? 'measure' : 'edge')
  disc(s, c, rx)
  if (open !== 'none') disc(s, [x, y - h], rx, open)
  if (marks.tall) beside(s, marks.tall, [x + rx, y], [x + rx, y - h])
  if (open === 'solid') width(s, [x, y - h], rx, marks, -1, 'measure')
}

/** Where the sides of a cone leave its base: a little up from the ends of the ellipse. */
function touch([x, y]: XY, rx: number, h: number, up: 1 | -1): [XY, XY] {
  const ry = rx * FLAT
  if (h <= ry * 1.1) return [[x - rx, y], [x + rx, y]]
  const dy = (ry * ry) / h
  const dx = rx * Math.sqrt(1 - (ry / h) ** 2)
  return [[x - dx, y - dy * up], [x + dx, y - dy * up]]
}

/** `up` 1 stands on its base; −1 stands on its point, like an ice cream cone. */
export function cone(s: Sheet, c: XY, rx: number, h: number, marks: Marks, options: { up?: 1 | -1; base?: boolean } = {}): void {
  const { up = 1, base = true } = options
  const apex: XY = [c[0], c[1] - h * up]
  const [left, right] = touch(c, rx, h, up)
  line(s, apex, left, 'edge')
  line(s, apex, right, marks.slant ? 'measure' : 'edge')
  if (base) {
    // The rim is hidden only behind the cone, between the two points where the sides leave it.
    const seen = up === 1 ? (Math.asin(Math.min(1, (left[1] - c[1]) / (rx * -FLAT))) * 180) / Math.PI : 0
    curve(s, arc(c, rx, rx * FLAT, -seen, 180 + seen), 'edge')
    curve(s, arc(c, rx, rx * FLAT, 180 + seen, 360 - seen), 'hidden')
  }
  line(s, apex, c, marks.tall ? 'hiddenMeasure' : 'hidden')
  if (marks.slant) outside(s, marks.slant, apex, right)
  if (marks.tall) onAxis(s, marks.tall, apex, c, rx)
  if (marks.wide) {
    width(s, c, rx, marks, 1, 'hiddenMeasure')
    rightAngle(s, c, rx, up)
  }
}

/** The top half of a sphere's outline, standing on a flat circle. */
export function dome(s: Sheet, c: XY, r: number, look: Look = 'edge'): void {
  curve(s, arc(c, r, r, 180, 360), look)
}

export function sphere(s: Sheet, c: XY, r: number, marks: Marks): void {
  curve(s, arc(c, r, r, 0, 360), 'edge')
  curve(s, arc(c, r, r * FLAT, 0, 180), 'hidden')
  curve(s, arc(c, r, r * FLAT, 180, 360), 'hidden')
  if (!marks.wide) return
  const end: XY = [c[0] + r * Math.cos(0.7), c[1] - r * Math.sin(0.7)]
  const start: XY = marks.diameter ? [2 * c[0] - end[0], 2 * c[1] - end[1]] : c
  line(s, start, end, 'hiddenMeasure')
  if (!marks.diameter) dot(s, c)
  beside(s, marks.wide, start, end)
}

// --- one solid on its own ---------------------------------------------------------------------------------------------

/** Pixels for one unit of length, so that the solid is as large as the page allows and keeps its shape. */
export function scaleFor(wide: number, tall: number, most = { wide: 190, tall: 150 }): number {
  return Math.min(most.wide / wide, most.tall / tall)
}

const marked = (marks: Marks, tall = 'height'): string => {
  const list = [...(marks.wide ? [`its ${marks.diameter ? 'diameter' : 'radius'}, ${marks.wide}`] : []), ...(marks.tall ? [`its ${tall}, ${marks.tall}`] : []), ...(marks.slant ? [`its slant height, ${marks.slant}`] : [])]
  return list.length ? ` Marked: ${list.join('; ').replace(/ in\./g, ' inches')}.` : ''
}

export function cylinderFigure(r: number, h: number, marks: Marks): PartsFigure {
  const k = scaleFor(2 * r, h + 2 * r * FLAT)
  const [rx, tall] = [r * k, h * k]
  const s = sheet(Math.ceil(tall + 2 * rx * FLAT + ROOM + 12))
  cylinder(s, [WIDTH / 2, s.height - rx * FLAT - 10], rx, tall, marks)
  return finish(s, `A cylinder.${marked(marks)}`)
}

export function coneFigure(r: number, h: number, marks: Marks): PartsFigure {
  const k = scaleFor(2 * r, h + r * FLAT)
  const [rx, tall] = [r * k, h * k]
  // The slant height of a flat cone is written above the side, where it needs room.
  const top = marks.slant && tall < 80 ? 26 : 10
  const s = sheet(Math.ceil(top + tall + rx * FLAT + ROOM + 2))
  cone(s, [WIDTH / 2, top + tall], rx, tall, marks)
  return finish(s, `A cone.${marked(marks)}`)
}

export function sphereFigure(marks: Marks): PartsFigure {
  const s = sheet(166)
  sphere(s, [WIDTH / 2, 83], 74, marks)
  return finish(s, `A sphere.${marked(marks)}`)
}

export function hemisphereFigure(marks: Marks): PartsFigure {
  const s = sheet(158)
  const c: XY = [WIDTH / 2, 100]
  dome(s, c, 86)
  disc(s, c, 86)
  width(s, c, 86, marks, 1, 'hiddenMeasure')
  return finish(s, `Half of a sphere, standing on its flat face.${marked(marks)}`)
}
