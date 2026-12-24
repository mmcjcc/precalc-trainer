/**
 * The figures. A figure is tried in several positions until every label is clear at phone width; when a label has no room
 * anywhere, the labels are left out, because the prompt says everything a label says.
 */
import { centerOf, figureIssues7, placeAll, placeLabels7, pointOf, type P2 } from '@/content/modules/geometry/unit7Build'
import { figureLayout, layoutOf } from '@/content/modules/geometry/unit5Layout'
import { settlePointSides } from '@/content/modules/geometry/unit6Build'
import type { PartsFigure } from '@/content/parts/types'
import { boxAt, crosses, type Drawing, type PlacedLabel } from '@/engine/plot/drawing'
import type { XY } from '@/shared/plot'
import type { GeoAngleMark, GeoFigureSpec, GeoSegment } from '@/shared/types'
import { deg, rad, type Tri } from './write'

interface Sketch {
  points: Record<string, P2>
  /** The triangles (or the whole outline) that length labels stay outside of. */
  outlines: readonly (readonly string[])[]
  segments: GeoSegment[]
  angles: GeoAngleMark[]
  aria: string
}

/** One position of a sketch with its labels settled, or null when two of them clash. */
function settled(s: Sketch, points: Record<string, P2>): PartsFigure | null {
  const spec: GeoFigureSpec = {
    ariaLabel: s.aria,
    points: s.outlines.flatMap((ids) => {
      const center = centerOf(ids.map((id) => points[id]!))
      return ids.map((id) => pointOf(id, points[id]!, center))
    }),
    segments: s.segments,
    ...(s.angles.length > 0 ? { angles: s.angles } : {}),
  }
  const made = s.segments.some((g) => g.label) ? placeLabels7(spec, s.outlines) : settlePointSides(spec)
  return made && figureIssues7(made).length === 0 ? { kind: 'geo', spec: made } : null
}

function unlabeled(s: Sketch): Sketch {
  return {
    ...s,
    segments: s.segments.map(({ from, to, ticks }) => ({ from, to, ...(ticks ? { ticks } : {}) })),
    angles: s.angles.filter((a) => a.label === undefined),
  }
}

const TURNS = [0, 180, 15, -15, 195, 165, 40, -40, 90, -90] as const

/** The first clear position of a figure that may be turned any way, starting from the one `look` names. */
function clearTurned(sketch: Sketch, look: number): PartsFigure | null {
  const ids = Object.keys(sketch.points)
  for (const s of [sketch, unlabeled(sketch)]) {
    for (let k = 0; k < TURNS.length * 2; k++) {
      const i = (k + look) % (TURNS.length * 2)
      const spots = placeAll(ids.map((id) => s.points[id]!), TURNS[i % TURNS.length]!, i >= TURNS.length)
      const made = settled(s, Object.fromEntries(ids.map((id, n) => [id, spots[n]!])))
      if (made) return made
    }
  }
  return null
}

const from = (at: P2, length: number, degrees: number): P2 => ({ x: at.x + length * Math.cos(rad(degrees)), y: at.y + length * Math.sin(rad(degrees)) })

/** Labels for some sides, each named by the vertex across from it, and for some angles. */
export interface Labels {
  sides?: readonly (string | undefined)[]
  angles?: readonly (string | undefined)[]
}

/** A triangle by its three angles. */
export function triangleFigure(t: Tri, angles: readonly [number, number, number], labels: Labels, look: number, note?: string): PartsFigure | null {
  const [a, b, c] = angles
  const base = 5
  const left = (base * Math.sin(rad(b))) / Math.sin(rad(c))
  const points = { [t[0]]: { x: 0, y: 0 }, [t[1]]: { x: base, y: 0 }, [t[2]]: from({ x: 0, y: 0 }, left, a) }
  const side = (i: number): GeoSegment => {
    const label = labels.sides?.[i]
    return { from: t[(i + 1) % 3]!, to: t[(i + 2) % 3]!, ...(label ? { label } : {}) }
  }
  return clearTurned(
    {
      points,
      outlines: [t],
      segments: [side(0), side(1), side(2)],
      angles: [0, 1, 2].flatMap((i) => (labels.angles?.[i] ? [{ vertex: t[i]!, from: t[(i + 1) % 3]!, to: t[(i + 2) % 3]!, label: labels.angles[i], radius: 24 }] : [])),
      aria: `Triangle ${t.join('')}${labels.sides ? ' with lengths written on its sides' : ''}${labels.angles ? ' with angle measures written in it' : ''}.${note ? ` ${note}` : ''}`,
    },
    look,
  )
}

/** Two triangles side by side with two pairs of matching sides. Each is drawn from the length of its first two sides and the angle between them. */
export interface Hinged {
  names: Tri
  first: number
  second: number
  angle: number
  angleLabel?: string
  thirdLabel?: string
}

function hinged(h: Hinged, flip: boolean, mirror: boolean): P2[] {
  const third = Math.sqrt(h.first ** 2 + h.second ** 2 - 2 * h.first * h.second * Math.cos(rad(h.angle)))
  // The third side lies flat; the hinge is above it, or below it when the picture is flipped.
  const base = deg(Math.asin(Math.min(1, (h.second * Math.sin(rad(h.angle))) / third)))
  const wide = h.second ** 2 > h.first ** 2 + third ** 2 ? 180 - base : base
  const top = from({ x: 0, y: 0 }, h.first, wide)
  const points: P2[] = [{ x: 0, y: 0 }, top, { x: third, y: 0 }]
  return points.map((p) => ({ x: mirror ? -p.x : p.x, y: flip ? top.y - p.y : p.y }))
}

/** The label of an angle that has landed past the third side would be read as a length of that side. */
function anglePastThird(figure: PartsFigure, pair: readonly [Hinged, Hinged], points: Record<string, P2>): boolean {
  if (figure.kind !== 'geo') return false
  const { sy } = layoutOf(figure.spec)
  return figureLayout(figure.spec).leaders.some(({ text, stroke }) => {
    const h = pair.find((p) => p.angleLabel === text)
    if (!h) return false
    const [hinge, third] = [sy(points[h.names[1]]!.y), sy(points[h.names[0]]!.y)]
    return Math.abs(stroke[3] - hinge) > Math.abs(third - hinge)
  })
}

export function pairFigure(pair: readonly [Hinged, Hinged], look: number, note: string): PartsFigure | null {
  const outlines = pair.map((h) => h.names)
  const sketch: Sketch = {
    points: {},
    outlines,
    segments: pair.flatMap((h): GeoSegment[] => [
      { from: h.names[0], to: h.names[1], ticks: 1 },
      { from: h.names[1], to: h.names[2], ticks: 2 },
      { from: h.names[0], to: h.names[2], ...(h.thirdLabel ? { label: h.thirdLabel } : {}) },
    ]),
    angles: pair.flatMap((h) => (h.angleLabel ? [{ vertex: h.names[1], from: h.names[0], to: h.names[2], label: h.angleLabel, radius: 22 }] : [])),
    aria: `Triangles ${outlines.map((t) => t.join('')).join(' and ')} side by side. Tick marks show that ${outlines[0]![0]}${outlines[0]![1]} matches ${outlines[1]![0]}${outlines[1]![1]} and that ${outlines[0]![1]}${outlines[0]![2]} matches ${outlines[1]![1]}${outlines[1]![2]}. ${note}`,
  }
  for (const s of [sketch, unlabeled(sketch)]) {
    for (let k = 0; k < 8; k++) {
      const i = (k + look) % 8
      const spots = pair.map((h, n) => hinged(h, (i & 1) === 1, n === 0 ? (i & 2) !== 0 : (i & 4) !== 0))
      const xs = spots.map((pts) => pts.map((p) => p.x))
      const gap = 0.22 * (Math.max(...xs[0]!) - Math.min(...xs[0]!) + Math.max(...xs[1]!) - Math.min(...xs[1]!))
      const shift = Math.max(...xs[0]!) + gap - Math.min(...xs[1]!)
      const points = Object.fromEntries(pair.flatMap((h, n) => h.names.map((id, v) => [id, { x: spots[n]![v]!.x + (n === 1 ? shift : 0), y: spots[n]![v]!.y }])))
      const made = settled(s, points)
      if (made && !(pair[0].thirdLabel && anglePastThird(made, pair, points))) return made
    }
  }
  return null
}

/** Two triangles on one shared side, always in the same middling shape: only the labels are the problem's. `at` holds the two angles at each end. */
export function sharedFigure(q: readonly [string, string, string, string], one: readonly [number, number, number], two: readonly [number, number, number], shape: readonly [number, number, number, number], look: number): PartsFigure | null {
  const [A, B, C, D] = q
  const span = 5
  const corner = (atB: number, atD: number, side: 1 | -1): P2 => {
    const along = (span * Math.sin(rad(atD))) / Math.sin(rad(atB + atD))
    return { x: along * Math.cos(rad(atB)), y: side * along * Math.sin(rad(atB)) }
  }
  const mark = (vertex: string, from: string, to: string, value: number, radius: number): GeoAngleMark => ({ vertex, from, to, label: `${value}°`, radius })
  return clearTurned(
    {
      points: { [A]: corner(shape[0], shape[1], 1), [B]: { x: 0, y: 0 }, [C]: corner(shape[2], shape[3], -1), [D]: { x: span, y: 0 } },
      outlines: [[A, B, C, D]],
      segments: [
        { from: A, to: B },
        { from: B, to: C },
        { from: C, to: D },
        { from: D, to: A },
        { from: B, to: D },
      ],
      angles: [mark(A, B, D, one[0], 24), mark(B, A, D, one[1], 24), mark(D, A, B, one[2], 24), mark(C, B, D, two[0], 24), mark(B, C, D, two[1], 32), mark(D, C, B, two[2], 32)],
      aria: `Quadrilateral ${q.join('')} with diagonal ${B}${D}, which makes two triangles. The six angle measures are written in it.`,
    },
    look,
  )
}

/** Two lines crossed by a third, with a pair of corresponding angles, drawn as wide as they are. */
export function linesFigure(names: readonly [string, string, string], angles: readonly [number, number], mirror: boolean): PartsFigure | null {
  const [width, height] = [340, 210]
  const lean = (angles[0] + angles[1]) / 2
  const put = (x: number, y: number): XY => [mirror ? width - x : x, y]
  const move = ([x, y]: XY, r: number, d: number): XY => [x + r * Math.cos(rad(d)), y - r * Math.sin(rad(d))]
  const middle: XY = [width / 2 - 10, height / 2 + 4]
  const crossings: XY[] = [move(middle, 48, lean), move(middle, 48, lean + 180)]
  const strokes: [XY, XY][] = []
  const shapes: Drawing['shapes'] = []
  const labels: PlacedLabel[] = []
  const line = (a: XY, b: XY) => {
    strokes.push([put(...a), put(...b)])
    shapes.push({ shape: 'line', from: put(...a), to: put(...b), role: 'line', stroke: 'navy', width: 2.2 })
  }
  const write = (text: string, at: XY, bold: boolean) => {
    const [x, y] = put(...at)
    labels.push({ text, x, y, size: 14, ink: 'ink', bold, box: boxAt(x, y, text, 14), role: 'label' })
  }
  line(move(middle, 94, lean), move(middle, 94, lean + 180))
  write(names[2], move(move(middle, 90, lean), 13, lean + 90), true)
  crossings.forEach((v, i) => {
    const tilt = lean - angles[i]!
    line(move(v, 128, tilt + 180), move(v, 138, tilt))
    write(names[i]!, move(move(v, 124, tilt + 180), 13, tilt + 90), true)
  })
  crossings.forEach((v, i) => {
    const tilt = lean - angles[i]!
    const arc = Array.from({ length: 13 }, (_, k) => put(...move(v, 17, tilt + (angles[i]! * k) / 12)))
    shapes.push({ shape: 'poly', points: arc, role: 'angle', stroke: 'coral', width: 1.8 })
    arc.slice(1).forEach((p, k) => strokes.push([arc[k]!, p]))
    const text = `${angles[i]}°`
    for (let r = 26; r < 60; r += 2) {
      const at = move(v, r, tilt + angles[i]! / 2)
      const [x, y] = put(...at)
      if (!strokes.some((s) => crosses(s, boxAt(x, y, text, 14)))) return write(text, at, false)
    }
  })
  if (labels.length !== 5) return null
  return {
    kind: 'drawing',
    spec: {
      ariaLabel: `Line ${names[2]} crosses lines ${names[0]} and ${names[1]}. One pair of corresponding angles is marked with its measures.`,
      drawing: { width, height, frame: { l: 0, t: 0, r: width, b: height }, shapes, labels, strokes, dots: [], tickGaps: [], notes: [] },
    },
  }
}
