/**
 * The figures. Each is drawn to the problem's true sizes. A figure is tried in several positions until every label is
 * clear at phone width; when a label has no room anywhere, it is left out, because the prompt says everything a label says.
 */
import { centerOf, placeAll, placeLabels7, pointOf, smallestAngle, type P2 } from '@/content/modules/geometry/unit7Build'
import { settlePointSides } from '@/content/modules/geometry/unit6Build'
import { figureIssues } from '@/content/parts/check'
import type { PartsFigure } from '@/content/parts/types'
import type { GeoAngleMark, GeoFigureSpec, GeoLine, GeoSegment } from '@/shared/types'
import { middle, triangleWords, type Names, type Spot } from './write'

export { smallestAngle, type P2 }

export interface Sketch {
  /** Where each point is, by id. The letter shown is the id, unless `silent` lists it. */
  points: Record<string, P2>
  silent?: readonly string[]
  segments: GeoSegment[]
  angles?: GeoAngleMark[]
  lines?: GeoLine[]
  circle?: { center: string; r: number }
  /** The outline that length labels stay outside of. */
  outline: readonly string[]
  /** Segments (their places in the list) that are pieces of a longer one and take a dimension line. */
  pieces?: readonly number[]
  /** The turns to try, in degrees, when the usual ones leave the labels no room. */
  turns?: readonly number[]
  aria: string
}

export const TURNS = [0, 180, 14, -14, 194, 166, 90, -90] as const
/** Tried after those, before a label is given up. */
const MORE_TURNS = [45, -45, 30, -30, 60, -60] as const

function place(sketch: Sketch, turn: number, mirror: boolean): GeoFigureSpec {
  const ids = Object.keys(sketch.points)
  const spots = placeAll(ids.map((id) => sketch.points[id]!), turn, mirror)
  const center = sketch.circle ? spots[ids.indexOf(sketch.circle.center)]! : centerOf(sketch.outline.map((id) => spots[ids.indexOf(id)]!))
  return {
    ariaLabel: sketch.aria,
    points: ids.map((id, i) => pointOf(id, spots[i]!, center, sketch.silent?.includes(id) ? '' : id)),
    segments: sketch.segments,
    ...(sketch.angles ? { angles: sketch.angles } : {}),
    ...(sketch.lines ? { lines: sketch.lines } : {}),
    ...(sketch.circle ? { circles: [sketch.circle] } : {}),
  }
}

const without = (s: GeoSegment): GeoSegment => {
  const { label: _label, ...rest } = s
  return rest
}

/** The same sketch without its angle labels, and without its lengths too. */
const bare = (sketch: Sketch, keepLengths: boolean): Sketch => ({
  ...sketch,
  segments: keepLengths ? sketch.segments : sketch.segments.map((s) => without(s)),
  ...(sketch.angles ? { angles: sketch.angles.flatMap(({ label, ...a }) => (label === undefined ? [a] : [])) } : {}),
})

/** The first position in which everything is clear, starting from the one `look` names. The sketches come in order of preference. */
export function clearFigure(sketches: readonly Sketch[], look = 0): PartsFigure | null {
  const plans = [...sketches, ...sketches.filter((s) => s.angles?.some((a) => a.label)).map((s) => bare(s, true)), bare(sketches[0]!, false)]
  for (const sketch of plans) {
    for (const turns of sketch.turns ? [sketch.turns] : [TURNS, MORE_TURNS]) {
      for (let k = 0; k < turns.length * 2; k++) {
        const i = (k + look) % (turns.length * 2)
        const spec = place(sketch, turns[i % turns.length]!, i >= turns.length)
        if (sketch.segments.some((s) => s.label)) {
          // Never hands back a figure that is not clear.
          const made = placeLabels7(spec, [sketch.outline], new Set(sketch.pieces ?? []))
          if (made) return { kind: 'geo', spec: made }
          continue
        }
        const figure: PartsFigure = { kind: 'geo', spec: settlePointSides(spec) }
        if (isClear(figure)) return figure
      }
    }
  }
  return null
}

/** A triangle whose side lies on the x-axis with its foot at the origin: the shapes gts.segments draws. */
export function sideSketch(n: Names, bd: number, dc: number, apex: P2, how: { line?: boolean; labels?: [string, string]; whole?: string; angles?: GeoAngleMark[]; ticks?: boolean; aria: string }): Sketch {
  const points: Record<string, P2> = { [n.apex]: apex, [n.left]: { x: -bd, y: 0 }, [n.right]: { x: dc, y: 0 }, [n.foot]: { x: 0, y: 0 } }
  const ticks = how.ticks ? { ticks: 1 as const } : {}
  const segments: GeoSegment[] = [
    { from: n.left, to: n.foot, ...ticks, ...(how.labels ? { label: how.labels[0] } : {}) },
    { from: n.foot, to: n.right, ...ticks, ...(how.labels?.[1] ? { label: how.labels[1] } : {}) },
    { from: n.apex, to: n.left },
    { from: n.apex, to: n.right },
  ]
  if (how.line) points.up = { x: 0, y: apex.y * 0.55 }
  else segments.push({ from: n.apex, to: n.foot })
  return {
    points,
    silent: ['up'],
    segments,
    ...(how.angles ? { angles: how.angles } : {}),
    ...(how.line ? { lines: [{ through: [n.foot, 'up'] as [string, string] }] } : {}),
    outline: [n.apex, n.left, n.right],
    pieces: [0, 1],
    aria: how.aria,
  }
}

export const onSide = (n: Names, line = false): string =>
  line
    ? `${triangleWords(n)}. A line crosses side ${n.left}${n.right} at ${n.foot} and does not pass through ${n.apex}.`
    : `${triangleWords(n)}, with ${n.foot} on side ${n.left}${n.right} and segment ${n.apex}${n.foot} drawn.`

// --- on the grid -----------------------------------------------------------------------------------------------

export interface GridExtra {
  /** The midpoint with its letter. */
  mid?: { name: string; at: Spot }
  /** The two ends of the side whose halves get a tick mark each. */
  halves?: readonly [string, string]
  /** Where an altitude meets the line of the side beyond this end: the side goes on to it, dashed. */
  beyond?: { end: string; at: Spot }
  through?: readonly [Spot, Spot]
}

/** The triangle on the grid; later the midpoint, and at the end the line itself. */
export function gridFigure(corners: Record<string, Spot>, extra: GridExtra = {}): PartsFigure {
  const ids = Object.keys(corners)
  const { halves, beyond } = extra
  const p2 = (s: Spot): P2 => ({ x: s[0], y: s[1] })
  const center = centerOf(ids.map((id) => p2(corners[id]!)))
  const size = Math.max(6, ...[...Object.values(corners), ...(beyond ? [beyond.at] : [])].flatMap((s) => s.map((v) => Math.ceil(Math.abs(v)) + 1)))
  const points = ids.map((id) => pointOf(id, p2(corners[id]!), center))
  if (extra.mid) points.push(pointOf(extra.mid.name, p2(extra.mid.at), center))
  if (halves) points.push({ id: 'half', ...p2(middle(corners[halves[0]]!, corners[halves[1]]!)), label: '' })
  if (beyond) points.push({ id: 'foot', ...p2(beyond.at), label: '' })
  extra.through?.forEach((s, i) => points.push({ id: `on${i}`, x: s[0], y: s[1], label: '' }))
  const spec: GeoFigureSpec = {
    ariaLabel: `Triangle ${ids.join('')} on a coordinate grid.${extra.mid ? ` ${extra.mid.name} is the midpoint of one side.` : ''}${halves ? ` Tick marks show that ${halves.join('')} is cut into two equal pieces.` : ''}${beyond ? ` The side that ends at ${beyond.end} is extended with a dashed line until the altitude meets it.` : ''}${extra.through ? ' The line you found is drawn in.' : ''}`,
    points,
    segments: [
      ...ids.map((id, i) => ({ from: id, to: ids[(i + 1) % ids.length]! })).filter((s) => !halves || !(halves.includes(s.from) && halves.includes(s.to))),
      ...(halves ? halves.map((id) => ({ from: id, to: 'half', ticks: 1 as const })) : []),
      ...(beyond ? [{ from: beyond.end, to: 'foot', dashed: true }] : []),
    ],
    ...(extra.through ? { lines: [{ through: ['on0', 'on1'] as [string, string] }] } : {}),
    grid: { xMin: -size, xMax: size, yMin: -size, yMax: size },
  }
  return { kind: 'geo', spec: settlePointSides(spec) }
}

const SIDES = ['above', 'below', 'right', 'left', 'above-right', 'above-left', 'below-right', 'below-left'] as const

/** Settling keeps a letter two units off every line, and gives up when no side has that much; the check asks for one. */
export function roomForLetters(figure: PartsFigure): PartsFigure {
  if (figure.kind !== 'geo') return figure
  const { spec } = figure
  const issues = figureIssues(figure)
  for (const p of spec.points.filter((q) => q.label && issues.every((issue) => issue.startsWith(`point ${q.label} `)))) {
    for (const labelSide of SIDES) {
      const moved: PartsFigure = { kind: 'geo', spec: { ...spec, points: spec.points.map((q) => (q === p ? { ...q, labelSide } : q)) } }
      if (isClear(moved)) return moved
    }
  }
  return figure
}

/** Remembered by the kit, so its own check of the same figure costs nothing. */
export const isClear = (figure: PartsFigure): boolean => figureIssues(figure).length === 0
