/**
 * Drawing as plain numbers: samplers for curves, clipping, and the layout behind PlotFigure and DataChart. No UI, so a
 * lesson can sample a curve and its tests can check the finished drawing.
 */
import type { ChartSpec, PlotSpec } from '@/shared/plot'
import { layoutChart } from './chartLayout'
import { drawingIssues } from './drawing'
import { layoutPlot, type LayoutOptions } from './plotLayout'

export { area, clipPolyline, clipSegment, halfPlane, niceStep, polygonClip, type LinearInequality, type PlotWindow } from './geometry'
export { sampleFunction, sampleParametric, samplePolar, sequencePoints, type FunctionOptions, type SampleOptions } from './sample'
export { conicCurve, conicPoints, parabolaVertex, type Conic, type ConicPoints } from './conic'
export { axisTicks, layoutChart, SERIES_COLORS } from './chartLayout'
export { layoutPlot, type LayoutOptions } from './plotLayout'
export { drawingIssues, numberLabel, piLabel, type Box, type Drawing, type Ink, type PlacedLabel, type Shape } from './drawing'

/**
 * What a student would trip over in this figure on a phone 375 px wide, in words; empty when it is fine. Labels that
 * cover each other, a line or a point; text outside the figure; ticks closer than 14 px; anything outside the window.
 * Pass `small` for a graph inside a choice button.
 */
export function layoutIssues(spec: PlotSpec | ChartSpec, options: LayoutOptions = {}): string[] {
  return drawingIssues('items' in spec ? layoutPlot(spec, options) : layoutChart(spec, options))
}
