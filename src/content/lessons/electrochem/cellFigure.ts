/**
 * The cell: two beakers, a strip in each, a wire with a meter and a salt bridge. It is the same picture whichever metal is
 * where, and nothing in it says which strip is the anode or which way anything moves.
 */
import type { Drawing, PlacedLabel, Shape } from '@/engine/plot'
import { boxAt } from '@/engine/plot/drawing'
import type { PartsFigure } from '@/content/parts/types'
import type { XY } from '@/shared/plot'
import { show, type Couple } from './couples'

const WIDTH = 340
const HEIGHT = 226
const mirror = ([x, y]: XY): XY => [WIDTH - x, y]
const both = (points: readonly XY[]): XY[][] => [[...points], points.map(mirror)]

/** The left half; the right one is its mirror image. */
const BEAKER: XY[] = [[16, 100], [16, 214], [140, 214], [140, 100]]
const SURFACE = 128
const STRIP = { l: 36, r: 52, t: 66, b: 196 }
const WIRE: XY[] = [[44, STRIP.t], [44, 28], [154, 28]]
const METER = { at: [WIDTH / 2, 28] as XY, r: 16 }
/** The bridge, outside and inside: an upside-down U that dips into both solutions. */
const OUTER: XY[] = [[108, 180], [108, 88], [116, 80]]
const INNER: XY[] = [[122, 180], [122, 98], [126, 94]]
const BRIDGE: XY[] = [...OUTER, ...OUTER.map(mirror).reverse(), ...INNER.map(mirror), ...[...INNER].reverse()]

const segments = (points: readonly XY[]): [XY, XY][] => points.slice(1).map((p, i) => [points[i]!, p])
const rect = (l: number, t: number, r: number, b: number): [XY, XY][] => segments([[l, t], [r, t], [r, b], [l, b], [l, t]])

const label = (text: string, x: number, y: number, size: number, bold = false): PlacedLabel => ({ text, x, y, size, ink: 'ink', bold, box: boxAt(x, y, text, size), role: 'label' })

export function cellDrawing(left: Couple, right: Couple): Drawing {
  const shapes: Shape[] = []
  for (const side of [0, 1]) {
    const flip = (l: number, r: number) => (side === 0 ? { l, r } : { l: WIDTH - r, r: WIDTH - l })
    shapes.push(
      { shape: 'rect', box: { ...flip(16, 140), t: SURFACE, b: 214 }, role: 'solution', fill: 'teal', opacity: 0.14 },
      { shape: 'rect', box: { ...flip(STRIP.l, STRIP.r), t: STRIP.t, b: STRIP.b }, role: 'strip', fill: 'grid', stroke: 'ink', width: 1.5 },
      { shape: 'poly', points: both(BEAKER)[side]!, role: 'beaker', stroke: 'navy', width: 2.5 },
      { shape: 'poly', points: both(WIRE)[side]!, role: 'wire', stroke: 'ink', width: 2 },
    )
  }
  shapes.push({ shape: 'poly', points: BRIDGE, closed: true, role: 'bridge', fill: 'grid', stroke: 'ink', width: 1.5 }, { shape: 'circle', ...METER, role: 'meter', fill: 'white', stroke: 'ink', width: 2 })
  const { l, r, t, b } = STRIP
  return {
    width: WIDTH,
    height: HEIGHT,
    frame: { l: 0, t: 0, r: WIDTH, b: HEIGHT },
    shapes,
    labels: [
      label(show(left.red), 76, 84, 15, true),
      label(show(right.red), WIDTH - 76, 84, 15, true),
      label(show(left.ox), 80, 162, 14),
      label(show(right.ox), WIDTH - 80, 162, 14),
      label('V', METER.at[0], METER.at[1], 14),
      label('salt', WIDTH / 2, 108, 12),
      label('bridge', WIDTH / 2, 122, 12),
    ],
    strokes: [...both(BEAKER).flatMap(segments), ...both(WIRE).flatMap(segments), ...segments([...BRIDGE, BRIDGE[0]!]), ...rect(l, t, r, b), ...rect(WIDTH - r, t, WIDTH - l, b), [[16, SURFACE], [140, SURFACE]], [[200, SURFACE], [324, SURFACE]]],
    dots: [],
    tickGaps: [],
    notes: [],
  }
}

export const cellFigure = (left: Couple, right: Couple): PartsFigure => ({
  kind: 'drawing',
  spec: {
    drawing: cellDrawing(left, right),
    ariaLabel: `Left beaker: a strip of ${left.name} in a solution of ${show(left.ox)}. Right beaker: a strip of ${right.name} in a solution of ${show(right.ox)}. A wire with a voltmeter and a salt bridge join them.`,
  },
})
