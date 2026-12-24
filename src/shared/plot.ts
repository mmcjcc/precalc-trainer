/**
 * Drawings as plain data, so a generator only describes a picture and a test can read it: the coordinate plane
 * (PlotSpec), displays of data (ChartSpec) and tables (TableSpec). components/PlotFigure.tsx, DataChart.tsx and
 * DataTable.tsx draw them. A drawing is true to its problem's numbers, shows only what the problem gives, and its
 * `ariaLabel` says in words what a sighted student sees, never the method or an answer.
 */

export type InkColor = 'navy' | 'coral' | 'gold' | 'teal' | 'gray'

export type XY = readonly [number, number]

/** The coordinate plane: curves, lines, vectors, points and shaded regions in math units, y up. */
export interface PlotSpec {
  /** The window. */
  x: [number, number]
  y: [number, number]
  /** One unit is the same length on both axes, so a circle looks round. Default true. */
  square?: boolean
  /** 'square' (default) is a ruled grid with x and y axes; 'polar' is rings and rays every 30°; 'none' is the axes alone. */
  grid?: 'square' | 'polar' | 'none'
  /** Spacing of the grid and the tick numbers. Left out, it is chosen from the window (1, 2 or 5 times a power of ten). */
  step?: { x?: number; y?: number }
  /** x ticks at multiples of π/xPi, written the way a textbook writes them (π/2, π, 3π/2). Overrides step.x. */
  xPi?: number
  /** Axis names. Default x and y. */
  axes?: { x?: string; y?: string }
  items: PlotItem[]
  ariaLabel: string
}

export type PlotItem =
  /**
   * Sampled polylines, one per unbroken piece. engine/plot has the samplers (function, parametric, polar, conic).
   * `arrows` puts arrowheads along it that show its direction: the order the points are listed in.
   */
  | { kind: 'curve'; pieces: XY[][]; color?: InkColor; dashed?: boolean; label?: string; arrows?: boolean }
  /** An infinite line across the window: through a point with a slope, or vertical. Asymptotes are dashed gray. */
  | { kind: 'line'; through: XY; slope: number | 'vertical'; color?: InkColor; dashed?: boolean; label?: string }
  | { kind: 'segment'; from: XY; to: XY; color?: InkColor; dashed?: boolean; label?: string }
  /** A segment with an arrowhead at `to`. */
  | { kind: 'vector'; from: XY; to: XY; color?: InkColor; dashed?: boolean; label?: string }
  | { kind: 'point'; at: XY; open?: boolean; color?: InkColor; label?: string }
  /** A shaded polygon (an inequality's half-plane is clipped to the window by its generator). */
  | { kind: 'region'; points: XY[]; color?: InkColor }
  /** An angle's arc at `at`, from one direction to another in degrees, counterclockwise. */
  | { kind: 'angle'; at: XY; fromDeg: number; toDeg: number; label?: string }
  | { kind: 'text'; at: XY; text: string }

export interface AxisSpec {
  label: string
  min: number
  max: number
  /** Space between the numbered lines, counted from `min`. 0 draws the axis without numbers ("Reaction progress"). */
  step: number
}

/** A display of data. Values are the data themselves; nothing is estimated from pixels. */
export type ChartSpec = { ariaLabel: string; title?: string } & (
  | { kind: 'scatter'; x: AxisSpec; y: AxisSpec; points: XY[]; /** A line of best fit, y = m x + b, or a sampled curve. */ fit?: { m: number; b: number } | { curve: XY[] } }
  | { kind: 'line'; x: AxisSpec; y: AxisSpec; series: { label?: string; points: XY[]; color?: InkColor; dashed?: boolean }[]; marks?: { at: XY; label: string }[] }
  | { kind: 'bar'; y: AxisSpec; bars: { label: string; values: number[] }[]; /** One name per value when bars are grouped. */ series?: string[] }
  | { kind: 'histogram'; x: AxisSpec; y: AxisSpec; bins: { from: number; to: number; count: number }[] }
  | { kind: 'dot'; axis: AxisSpec; values: number[] }
  | { kind: 'box'; axis: AxisSpec; plots: { label?: string; min: number; q1: number; median: number; q3: number; max: number }[] }
)

export interface TableSpec {
  /** Said before the table and shown above it. */
  caption?: string
  /** Column headings; an empty string leaves a corner blank. */
  head: string[]
  rows: string[][]
  /** The first cell of each row is a heading. */
  rowHeads?: boolean
}
