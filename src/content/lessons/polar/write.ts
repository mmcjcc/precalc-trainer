/** How this lesson writes angles, points and polar curves, and the pictures of them. Every angle is kept in whole degrees. */
import { conicCurve, samplePolar, type PlotWindow } from '@/engine/plot'
import { piTimes, radical, tex } from '@/content/parts/format'
import type { PartsFigure } from '@/content/parts/types'
import type { PlotItem, PlotSpec, XY } from '@/shared/plot'

export type Fn = 'cos' | 'sin'
export const otherFn = (fn: Fn): Fn => (fn === 'cos' ? 'sin' : 'cos')

// --- numbers and angles ---------------------------------------------------------------------------------------

/** n√r, as [n, r]. */
export type Surd = readonly [number, number]
export const sizeOf = ([n, r]: Surd): number => n * Math.sqrt(r)
export const typed = ([n, r]: Surd): string => radical(n, r)
export const minus = ([n, r]: Surd): Surd => [-n, r]

export const radians = (deg: number): number => (deg * Math.PI) / 180
/** From 0° up to, not including, 360°. */
export const turn = (deg: number): number => ((deg % 360) + 360) % 360
const QUADRANT = ['I', 'II', 'III', 'IV'] as const
export const quadrantOf = (deg: number): (typeof QUADRANT)[number] => QUADRANT[Math.floor(turn(deg) / 90)]!

/** Typed: "5π/6". Every angle here is a multiple of 15°. */
export const angleText = (deg: number): string => piTimes(deg / 15, 12)
export const angleTex = (deg: number): string => tex(angleText(deg)).trim()
export const RANGE = '$0 \\le \\theta < 2\\pi$'
export const ANGLE_HINT = 'Type the exact angle in radians, like 43π. The word pi works too.'

/** r cos θ and r sin θ for a special angle, typed and exact. */
export function coordinates([n, q]: Surd, deg: number): [string, string] {
  // Four times the square of cos θ is 1, 2 or 3 at these angles, so r cos θ is n√(4q cos² θ) / 2 with its sign.
  const part = (value: number): string => {
    const four = Math.round(4 * value * value)
    return four === 0 ? '0' : radical(Math.sign(value) * n, q * four, 2)
  }
  return [part(Math.cos(radians(deg))), part(Math.sin(radians(deg)))]
}
/** cos θ and sin θ, typed. */
export const cosAndSin = (deg: number): [string, string] => coordinates([1, 1], deg)

/** "(4, 2π/3)" in KaTeX. */
export const polarPointTex = (r: Surd, deg: number): string => `\\left(${tex(typed(r))},\\ ${angleTex(deg)}\\right)`

// --- pictures on the polar grid ---------------------------------------------------------------------------------

const POLE: XY = [0, 0]
export const pointAt = (size: number, deg: number): [number, number] => [size * Math.cos(radians(deg)), size * Math.sin(radians(deg))]

/** Rings at a round step, five at most, with a little room outside the last one. */
function rings(reach: number): { window: PlotWindow; step: number; outer: number } {
  const step = [1, 2, 3, 5, 10].find((s) => Math.ceil(reach / s) <= 5) ?? 20
  const outer = step * Math.ceil(reach / step - 1e-9)
  const edge = outer * 1.1
  return { window: { x: [-edge, edge], y: [-edge, edge] }, step, outer }
}

function polarPlane(items: PlotItem[], ariaLabel: string, reach: number): PartsFigure {
  const { window, step } = rings(reach)
  return { kind: 'plot', spec: { x: [...window.x], y: [...window.y], grid: 'polar', step: { x: step }, xPi: 6, items, ariaLabel } }
}

/** The point (r, θ), with the ray of its angle. For a negative r the ray points one way and the point lies the other way. */
export function pointPicture(r: number, deg: number): PartsFigure {
  // A ring to spare, so that neither the point nor its name comes near the angles written around the grid.
  const reach = 1.25 * Math.abs(r)
  const { outer } = rings(reach)
  const ray: PlotItem = { kind: 'segment', from: POLE, to: pointAt(outer, deg), color: 'gray', dashed: true }
  const point = pointAt(r, deg)
  return polarPlane(
    [ray, { kind: 'segment', from: POLE, to: point, color: 'coral' }, { kind: 'point', at: point, color: 'coral', label: 'P' }],
    r < 0 ? 'A polar grid. A dashed ray points along the angle, and the point P lies on the opposite side of the pole.' : 'A polar grid with the point P on the dashed ray of its angle.',
    reach,
  )
}

/** The curve r(θ) over one whole turn. */
export function curvePicture(r: (theta: number) => number, reach: number, ariaLabel: string): PartsFigure {
  const { window } = rings(reach)
  return polarPlane([{ kind: 'curve', pieces: samplePolar(r, window), color: 'coral' }], ariaLabel, reach)
}

// --- pictures on the ordinary plane -----------------------------------------------------------------------------

function plane(items: (w: PlotWindow) => PlotItem[], ariaLabel: string, edge: number, more: Partial<PlotSpec> = {}): PartsFigure {
  const window: PlotWindow = { x: [-edge, edge], y: [-edge, edge] }
  const step = [1, 2, 5, 10].find((s) => edge / s <= 8) ?? 20
  return { kind: 'plot', spec: { x: [...window.x], y: [...window.y], step: { x: step, y: step }, items: items(window), ariaLabel, ...more } }
}

export function circlePicture(center: XY, r: number, ariaLabel: string): PartsFigure {
  const edge = Math.max(...center.map(Math.abs)) + r + 1
  return plane((w) => [{ kind: 'curve', pieces: conicCurve({ kind: 'circle', center, r }, w), color: 'coral' }, { kind: 'point', at: center, label: 'C' }], ariaLabel, edge)
}

/** The line ax + by = c. */
export function linePicture(a: number, b: number, c: number, ariaLabel: string): PartsFigure {
  const [across, up] = [a === 0 ? 0 : Math.abs(c / a), b === 0 ? 0 : Math.abs(c / b)]
  const edge = Math.ceil(Math.max(across, up)) + 2
  const line: PlotItem = b === 0 ? { kind: 'line', through: [c / a, 0], slope: 'vertical', color: 'coral' } : { kind: 'line', through: [0, c / b], slope: -a / b, color: 'coral' }
  return plane(() => [line], ariaLabel, edge)
}
