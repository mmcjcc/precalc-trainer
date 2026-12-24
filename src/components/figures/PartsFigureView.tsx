/**
 * The picture (or pictures) of a problem answered in parts: a coordinate plane, a display of data, a table or a geometry
 * figure, each drawn by its own component. `small` is for the graphs a student chooses between, drawn half as wide.
 */
import type { PartsFigure } from '@/content/parts/types'
import { GeoFigure } from '@/components/GeoFigure'
import { DataChart } from './DataChart'
import { DataTable } from './DataTable'
import { Drawing } from './Drawing'
import { PlotFigure } from './PlotFigure'

export interface PartsFigureViewProps {
  figure: PartsFigure | readonly PartsFigure[]
  /** A graph inside a choice button: fewer tick numbers, drawn for about 160 px instead of 320. */
  small?: boolean
}

const isList = (f: PartsFigure | readonly PartsFigure[]): f is readonly PartsFigure[] => Array.isArray(f)

export function PartsFigureView({ figure, small = false }: PartsFigureViewProps) {
  if (!isList(figure)) return <OneFigure figure={figure} small={small} />
  if (figure.length === 0) return null
  if (figure.length === 1) return <OneFigure figure={figure[0]!} small={small} />
  return (
    // Side by side where two fit, one under the other on a phone.
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] items-start gap-4">
      {figure.map((f, i) => (
        <OneFigure key={i} figure={f} small={small} />
      ))}
    </div>
  )
}

function OneFigure({ figure, small }: { figure: PartsFigure; small: boolean }) {
  switch (figure.kind) {
    case 'plot':
      return <PlotFigure spec={figure.spec} small={small} />
    case 'chart':
      return <DataChart spec={figure.spec} small={small} />
    case 'table':
      return <DataTable spec={figure.spec} />
    case 'drawing':
      return <Drawing drawing={figure.spec.drawing} ariaLabel={figure.spec.ariaLabel} small={small} />
    case 'geo':
      return (
        <div className="mx-auto w-full max-w-[440px]">
          <GeoFigure spec={figure.spec} />
        </div>
      )
  }
}
