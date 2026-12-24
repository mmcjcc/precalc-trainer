/**
 * STAND-IN for the shared figure component, which is being built on branch lessons-kit and replaces this file when the
 * two branches merge. Same props. It draws geometry figures and tables for real and prints the description of a plot or
 * a chart, so the SAT screens can be laid out and tested before the pictures arrive.
 */
import type { PartsFigure } from '@/content/parts/types'
import { GeoFigure } from '@/components/GeoFigure'

export interface PartsFigureViewProps {
  figures: PartsFigure | readonly PartsFigure[]
}

function One({ figure }: { figure: PartsFigure }) {
  if (figure.kind === 'geo') return <GeoFigure spec={figure.spec} />
  if (figure.kind === 'table') {
    const { caption, head, rows, rowHeads } = figure.spec
    return (
      <table className="text-sm text-navy">
        {caption && <caption className="pb-1 text-left font-semibold">{caption}</caption>}
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col" className="border border-navy-100 px-2 py-1">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) =>
                rowHeads && j === 0 ? (
                  <th key={j} scope="row" className="border border-navy-100 px-2 py-1 text-left">
                    {c}
                  </th>
                ) : (
                  <td key={j} className="border border-navy-100 px-2 py-1">
                    {c}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    )
  }
  return (
    <div role="img" aria-label={figure.spec.ariaLabel} className="rounded-xl border border-dashed border-navy-100 p-4 text-sm text-navy">
      {figure.spec.ariaLabel}
    </div>
  )
}

export function PartsFigureView({ figures }: PartsFigureViewProps) {
  const list: readonly PartsFigure[] = Array.isArray(figures) ? figures : [figures as PartsFigure]
  return (
    <div className="space-y-3">
      {list.map((figure, i) => (
        <One key={i} figure={figure} />
      ))}
    </div>
  )
}
