/** The coordinate plane of a lesson: curves, lines, vectors, points, angles and shaded regions (shared/plot.ts PlotSpec). */
import { useMemo } from 'react'
import { layoutPlot } from '@/engine/plot'
import type { PlotSpec } from '@/shared/plot'
import { Drawing } from './Drawing'

export function PlotFigure({ spec, small = false }: { spec: PlotSpec; small?: boolean }) {
  const drawing = useMemo(() => layoutPlot(spec, { small }), [spec, small])
  return <Drawing drawing={drawing} ariaLabel={spec.ariaLabel} small={small} />
}
