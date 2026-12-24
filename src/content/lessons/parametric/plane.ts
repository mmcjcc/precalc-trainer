/** The pictures of this lesson: a curve with arrows that show which way it is traced. */
import { sampleParametric, type PlotWindow } from '@/engine/plot'
import type { PartsFigure } from '@/content/parts/types'
import type { PlotItem, PlotSpec, XY } from '@/shared/plot'

type Path = (t: number) => number

const span = (values: readonly number[]): [number, number] => [Math.min(...values), Math.max(...values)]

/** Whole-number edges a little outside these values. */
function edges(values: readonly number[]): [number, number] {
  const [lo, hi] = span(values)
  const room = Math.max(0.5, 0.08 * (hi - lo))
  return [Math.floor(lo - room), Math.ceil(hi + room)]
}

/** The curve (x(t), y(t)) from t = `from` to t = `to`, in a window that also holds the origin. */
export function tracedCurve(x: Path, y: Path, [from, to]: readonly [number, number], ariaLabel: string, ends: readonly XY[], more: Partial<PlotSpec> = {}): PartsFigure {
  const at = Array.from({ length: 201 }, (_, i) => from + ((to - from) * i) / 200)
  const window: PlotWindow = { x: more.x ?? edges([0, ...at.map(x)]), y: more.y ?? edges([0, ...at.map(y)]) }
  const dots = ends.map((p): PlotItem => ({ kind: 'point', at: p, color: 'coral' }))
  return {
    kind: 'plot',
    spec: { x: [...window.x], y: [...window.y], items: [{ kind: 'curve', pieces: sampleParametric(x, y, [from, to], window), arrows: true }, ...dots], ariaLabel, ...more },
  }
}
