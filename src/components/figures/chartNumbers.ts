/** A chart's numbers as tables, for a screen reader. Never more than the picture shows. Pure. */
import { axisTicks, numberLabel } from '@/engine/plot'
import type { AxisSpec, ChartSpec, TableSpec, XY } from '@/shared/plot'

const num = numberLabel

/** As finely as a sighted student can read the axis: a tenth of the space between two lines. */
function readOff(v: number, axis: AxisSpec): string {
  if (!(axis.step > 0)) return num(v)
  const unit = axis.step / 10
  return `about ${num(Number((Math.round(v / unit) * unit).toPrecision(8)))}`
}

function valueAt(points: readonly XY[], x: number): number | null {
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1]!
    const [x1, y1] = points[i]!
    if (x >= x0 && x <= x1) return x1 === x0 ? y1 : y0 + ((x - x0) / (x1 - x0)) * (y1 - y0)
  }
  return null
}

export function chartNumbers(spec: ChartSpec): TableSpec[] {
  switch (spec.kind) {
    case 'scatter':
      return [{ head: [spec.x.label || 'x', spec.y.label || 'y'], rows: spec.points.map((p) => [num(p[0]), num(p[1])]) }]
    case 'bar':
      return [{ head: ['', ...(spec.series ?? [spec.y.label || 'Value'])], rows: spec.bars.map((b) => [b.label, ...b.values.map(num)]) }]
    case 'histogram':
      return [{ head: [`${spec.x.label || 'Interval'}, from`, 'to', spec.y.label || 'Count'], rows: spec.bins.map((b) => [num(b.from), num(b.to), num(b.count)]) }]
    case 'dot': {
      const counts = new Map<number, number>()
      for (const v of spec.values) counts.set(v, (counts.get(v) ?? 0) + 1)
      return [{ head: [spec.axis.label || 'Value', 'Number of dots'], rows: [...counts].sort((a, b) => a[0] - b[0]).map(([v, c]) => [num(v), String(c)]) }]
    }
    case 'box':
      return [
        {
          head: ['', 'Minimum', 'First quartile', 'Median', 'Third quartile', 'Maximum'],
          rows: spec.plots.map((p) => [p.label ?? '', num(p.min), num(p.q1), num(p.median), num(p.q3), num(p.max)]),
        },
      ]
    case 'line': {
      // An axis without numbers (a sketch such as an energy diagram) has none to offer; the words of the figure stand.
      if (!(spec.x.step > 0) || !(spec.y.step > 0)) return []
      const out: TableSpec[] = spec.series.map((s, i) => {
        const caption = s.label || (spec.series.length > 1 ? `Line ${i + 1}` : undefined)
        const head = [spec.x.label || 'x', spec.y.label || 'y']
        const forward = s.points.every((p, k) => k === 0 || p[0] >= s.points[k - 1]![0])
        // A few points joined by straight lines are the data; a smooth curve is read at the numbered lines.
        if (s.points.length <= 12 || !forward) return { ...(caption ? { caption } : {}), head, rows: evenly(s.points, 12).map((p) => [num(round3(p[0])), num(round3(p[1]))]) }
        const rows = axisTicks(spec.x).flatMap((x) => {
          const y = valueAt(s.points, x)
          return y === null ? [] : [[num(x), readOff(y, spec.y)]]
        })
        return { ...(caption ? { caption } : {}), head, rows }
      })
      const marks = spec.marks ?? []
      if (marks.length) out.push({ caption: 'Marked points', head: ['Mark', spec.x.label || 'x', spec.y.label || 'y'], rows: marks.map((m) => [m.label || 'dot', readOff(m.at[0], spec.x), readOff(m.at[1], spec.y)]) })
      return out
    }
  }
}

const round3 = (v: number) => Number(v.toPrecision(3))

function evenly<T>(list: readonly T[], most: number): T[] {
  if (list.length <= most) return [...list]
  return Array.from({ length: most }, (_, i) => list[Math.round((i * (list.length - 1)) / (most - 1))]!)
}
