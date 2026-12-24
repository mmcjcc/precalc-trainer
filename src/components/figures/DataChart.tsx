/**
 * A display of data (shared/plot.ts ChartSpec): scatter plot, line graph, bar chart, histogram, dot plot or box plots.
 * After the picture comes the same information as a table that only a screen reader finds: the data where the picture
 * shows data, and for a smooth curve the values a sighted student can read off at the numbered lines.
 */
import { useMemo } from 'react'
import { layoutChart } from '@/engine/plot'
import type { ChartSpec } from '@/shared/plot'
import { chartNumbers } from './chartNumbers'
import { Drawing } from './Drawing'

export function DataChart({ spec, small = false }: { spec: ChartSpec; small?: boolean }) {
  const drawing = useMemo(() => layoutChart(spec, { small }), [spec, small])
  const numbers = useMemo(() => chartNumbers(spec), [spec])
  return (
    <figure className="w-full">
      {spec.title && <figcaption className="mb-1 text-center text-sm font-semibold text-navy">{spec.title}</figcaption>}
      <Drawing drawing={drawing} ariaLabel={spec.ariaLabel} small={small} />
      {/*
        The wrapper is what gets hidden: a hidden table keeps its width and can push a phone's page sideways. A small graph
        sits in a choice button, whose name would swallow every cell, so there the spec's words say it all.
      */}
      {!small && (
        <div className="sr-only">
          {numbers.map((t, k) => (
            <table key={k}>
              <caption>{t.caption ?? 'The numbers in this graph'}</caption>
              <thead>
                <tr>
                  {t.head.map((h, i) => (
                    <th key={i} scope="col">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {t.rows.map((r, i) => (
                  <tr key={i}>
                    {r.map((c, j) => (
                      <td key={j}>{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      )}
    </figure>
  )
}
