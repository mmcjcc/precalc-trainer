/**
 * Example figures of every kind the lessons draw, for the development page #/dev/figures and for the tests, which check
 * the layout of each one. They double as recipes: copy the nearest one when a lesson needs a picture.
 */
import type { PartsFigure } from '@/content/parts/types'
import { conicCurve, conicPoints, halfPlane, sampleFunction, sampleParametric, samplePolar, sequencePoints, type Conic, type PlotWindow } from '@/engine/plot'
import type { ChartSpec, PlotItem, PlotSpec, TableSpec, XY } from '@/shared/plot'

export interface GalleryEntry {
  name: string
  figure: PartsFigure
}

const win = (x0: number, x1: number, y0: number, y1: number): { x: [number, number]; y: [number, number] } => ({ x: [x0, x1], y: [y0, y1] })
const plot = (name: string, spec: PlotSpec): GalleryEntry => ({ name, figure: { kind: 'plot', spec } })
const chart = (name: string, spec: ChartSpec): GalleryEntry => ({ name, figure: { kind: 'chart', spec } })
const table = (name: string, spec: TableSpec): GalleryEntry => ({ name, figure: { kind: 'table', spec } })
const rad = (deg: number) => (deg * Math.PI) / 180

const curve = (pieces: XY[][], extra: Partial<Extract<PlotItem, { kind: 'curve' }>> = {}): PlotItem => ({ kind: 'curve', pieces, ...extra })
const fn = (f: (x: number) => number, w: PlotWindow, extra?: Partial<Extract<PlotItem, { kind: 'curve' }>>, options?: Parameters<typeof sampleFunction>[2]) => curve(sampleFunction(f, w, options), extra)

function conic(name: string, c: Conic, w: ReturnType<typeof win>, ariaLabel: string, labelled: (p: ReturnType<typeof conicPoints>) => PlotItem[]): GalleryEntry {
  return plot(name, { ...w, items: [curve(conicCurve(c, w)), ...labelled(conicPoints(c))], ariaLabel })
}

const w10 = win(-10, 10, -10, 10)
const w6 = win(-6, 6, -6, 6)
const w5 = win(-5, 5, -5, 5)
const trig = win(-2 * Math.PI, 2 * Math.PI, -3, 3)

const planes: GalleryEntry[] = [
  conic('Circle, off center', { kind: 'circle', center: [2, -1], r: 3 }, w6, 'A circle on a coordinate plane with its center C marked.', (p) => [
    { kind: 'point', at: p.center!, label: 'C' },
    { kind: 'segment', from: p.center!, to: [5, -1], color: 'coral', label: 'r' },
  ]),
  conic('Ellipse, long axis across', { kind: 'ellipse', center: [0, 0], a: 5, b: 3, axis: 'x' }, w6, 'An ellipse centered at the origin with its vertices and foci marked.', (p) => [
    { kind: 'point', at: p.vertices[0]!, label: 'V₁' },
    { kind: 'point', at: p.vertices[1]!, label: 'V₂' },
    { kind: 'point', at: p.foci[0]!, label: 'F₁', color: 'coral' },
    { kind: 'point', at: p.foci[1]!, label: 'F₂', color: 'coral' },
  ]),
  conic('Ellipse, long axis up, shifted', { kind: 'ellipse', center: [1, 2], a: 6, b: 4, axis: 'y' }, w10, 'An ellipse taller than it is wide, with its center marked.', (p) => [{ kind: 'point', at: p.center!, label: '(1, 2)' }]),
  conic('Hyperbola, opens sideways', { kind: 'hyperbola', center: [0, 0], a: 3, b: 2, axis: 'x' }, w10, 'A hyperbola that opens left and right, with dashed asymptotes and its two foci.', (p) => [
    ...p.asymptotes.map((slope): PlotItem => ({ kind: 'line', through: [0, 0], slope, dashed: true, color: 'gray' })),
    { kind: 'point', at: p.foci[0]!, label: 'F₁', color: 'coral' },
    { kind: 'point', at: p.foci[1]!, label: 'F₂', color: 'coral' },
  ]),
  conic('Hyperbola, opens up and down, shifted', { kind: 'hyperbola', center: [1, -1], a: 2, b: 3, axis: 'y' }, w10, 'A hyperbola that opens up and down, with dashed asymptotes.', (p) => [
    ...p.asymptotes.map((slope): PlotItem => ({ kind: 'line', through: [1, -1], slope, dashed: true, color: 'gray' })),
    ...p.vertices.map((at): PlotItem => ({ kind: 'point', at, label: `(${at[0]}, ${at[1]})`.replace('-', '−') })),
  ]),
  conic('Parabola with focus and directrix', { kind: 'parabola', vertex: [0, 0], p: 2, axis: 'y' }, win(-8, 8, -4, 8), 'A parabola that opens up, with its focus and its dashed directrix.', (p) => [
    { kind: 'point', at: p.foci[0]!, label: 'F', color: 'coral' },
    { kind: 'line', through: [0, -2], slope: 0, dashed: true, label: 'directrix' },
  ]),
  conic('Parabola opening left, from its focus', { kind: 'parabola', focus: [1, 1], p: -1, axis: 'x' }, w6, 'A parabola that opens to the left, with its focus F marked.', (p) => [
    { kind: 'point', at: p.foci[0]!, label: 'F', color: 'coral' },
    { kind: 'point', at: p.vertices[0]!, label: 'V' },
  ]),
  plot('Two vectors and their resultant', {
    ...win(-2, 8, -1, 8),
    items: [
      { kind: 'vector', from: [0, 0], to: [5, 2], label: 'u' },
      { kind: 'vector', from: [5, 2], to: [7, 7], label: 'v', color: 'teal' },
      { kind: 'vector', from: [0, 0], to: [7, 7], label: 'u + v', color: 'coral' },
    ],
    ariaLabel: 'Vector u from the origin, vector v from the tip of u, and the vector from the origin to the tip of v.',
  }),
  plot('Vectors from the origin, parallelogram', {
    ...win(-4, 6, -3, 7),
    items: [
      { kind: 'vector', from: [0, 0], to: [4, 1], label: 'u' },
      { kind: 'vector', from: [0, 0], to: [-2, 5], label: 'v', color: 'teal' },
      { kind: 'segment', from: [4, 1], to: [2, 6], dashed: true, color: 'gray' },
      { kind: 'segment', from: [-2, 5], to: [2, 6], dashed: true, color: 'gray' },
      { kind: 'vector', from: [0, 0], to: [2, 6], label: 'u + v', color: 'coral' },
    ],
    ariaLabel: 'Vectors u and v from the origin, the parallelogram they make, and its diagonal.',
  }),
  plot('Component form from two points', {
    ...w6,
    items: [
      { kind: 'vector', from: [-3, -2], to: [4, 3], label: 'v' },
      { kind: 'point', at: [-3, -2], label: 'P(−3, −2)' },
      { kind: 'point', at: [4, 3], label: 'Q(4, 3)' },
      { kind: 'segment', from: [-3, -2], to: [4, -2], dashed: true, color: 'gray' },
      { kind: 'segment', from: [4, -2], to: [4, 3], dashed: true, color: 'gray' },
    ],
    ariaLabel: 'The vector v from P at negative 3, negative 2 to Q at 4, 3.',
  }),
  plot('A force and its angle', {
    ...win(-1, 9, -1, 7),
    grid: 'none',
    items: [
      { kind: 'vector', from: [0, 0], to: [8 * Math.cos(rad(40)), 8 * Math.sin(rad(40))], label: '80 lb' },
      { kind: 'angle', at: [0, 0], fromDeg: 0, toDeg: 40, label: '40°' },
    ],
    ariaLabel: 'A force of 80 pounds at 40 degrees above the horizontal.',
  }),
  plot('Two angles at one corner', {
    ...win(-6, 6, -2, 7),
    items: [
      { kind: 'vector', from: [0, 0], to: [5, 2], label: 'a' },
      { kind: 'vector', from: [0, 0], to: [-3, 5], label: 'b', color: 'teal' },
      { kind: 'angle', at: [0, 0], fromDeg: 0, toDeg: 21.8, label: 'α' },
      { kind: 'angle', at: [0, 0], fromDeg: 0, toDeg: 121, label: 'β' },
    ],
    ariaLabel: 'Vectors a and b from the origin with their direction angles alpha and beta.',
  }),
  plot('Complex plane', {
    ...w5,
    axes: { x: 'Real', y: 'Imaginary' },
    items: [
      { kind: 'vector', from: [0, 0], to: [2 * Math.sqrt(3), 2], label: 'r' },
      { kind: 'point', at: [2 * Math.sqrt(3), 2], label: 'z' },
      { kind: 'angle', at: [0, 0], fromDeg: 0, toDeg: 30, label: 'θ' },
    ],
    ariaLabel: 'The complex plane with the number z in the first quadrant, its distance r from the origin and its angle theta.',
  }),
  plot('Cube roots on a circle', {
    ...win(-3, 3, -3, 3),
    axes: { x: 'Real', y: 'Imaginary' },
    items: [
      curve(conicCurve({ kind: 'circle', center: [0, 0], r: 2 }, win(-3, 3, -3, 3)), { color: 'gray', dashed: true }),
      ...[20, 140, 260].map((d, i): PlotItem => ({ kind: 'point', at: [2 * Math.cos(rad(d)), 2 * Math.sin(rad(d))], label: `z${'₀₁₂'[i]}` })),
    ],
    ariaLabel: 'Three points evenly spaced on a circle of radius 2 in the complex plane.',
  }),
  plot('Polar grid with points', {
    ...w5,
    grid: 'polar',
    items: [
      { kind: 'point', at: [4 * Math.cos(rad(60)), 4 * Math.sin(rad(60))], label: 'A' },
      { kind: 'point', at: [3 * Math.cos(rad(210)), 3 * Math.sin(rad(210))], label: 'B', color: 'coral' },
    ],
    ariaLabel: 'A polar grid with rings from 1 to 5 and rays every 30 degrees. Point A is on ring 4 and the 60 degree ray, point B on ring 3 and the 210 degree ray.',
  }),
  plot('Cardioid', { ...win(-4.4, 4.4, -4.4, 4.4), grid: 'polar', step: { x: 1 }, xPi: 6, items: [curve(samplePolar((t) => 2 + 2 * Math.cos(t), win(-4.4, 4.4, -4.4, 4.4)))], ariaLabel: 'A heart-shaped polar curve that opens to the right and touches the pole.' }),
  plot('Four-petal rose', { ...win(-3.3, 3.3, -3.3, 3.3), grid: 'polar', step: { x: 1 }, xPi: 6, items: [curve(samplePolar((t) => 3 * Math.sin(2 * t), win(-3.3, 3.3, -3.3, 3.3)), { color: 'coral' })], ariaLabel: 'A rose with four petals, one in each quadrant.' }),
  plot('Limaçon with an inner loop', { ...win(-4, 4, -2, 6), grid: 'square', items: [curve(samplePolar((t) => 1 + 3 * Math.sin(t), win(-4, 4, -2, 6)))], ariaLabel: 'A limaçon with a small loop inside it, symmetric about the vertical axis.' }),
  plot('Spiral with direction', { ...win(-7, 7, -7, 7), items: [curve(samplePolar((t) => t / 2, win(-7, 7, -7, 7), [0, 4 * Math.PI]), { arrows: true })], ariaLabel: 'A spiral that starts at the origin and turns counterclockwise.' }),
  plot('Parametric curve with direction', {
    ...win(-3, 9, -5, 5),
    items: [
      curve(sampleParametric((t) => t * t - 1, (t) => 1.5 * t, [-3, 3], win(-3, 9, -5, 5)), { arrows: true }),
      { kind: 'point', at: [-1, 0], label: 't = 0' },
      { kind: 'point', at: [3, 3], label: 't = 2' },
    ],
    ariaLabel: 'A curve that comes in from the lower right, turns at the point for t = 0 and leaves to the upper right.',
  }),
  plot('Cycloid, π ticks', {
    x: [0, 4 * Math.PI],
    y: [0, 3],
    square: false,
    xPi: 1,
    items: [curve(sampleParametric((t) => t - Math.sin(t), (t) => 1 - Math.cos(t), [0, 4 * Math.PI], win(0, 4 * Math.PI, 0, 3), { keep: [2 * Math.PI] }), { arrows: true })],
    ariaLabel: 'Two arches that touch the x-axis at 0, 2 pi and 4 pi.',
  }),
  plot('Hole and jump', {
    ...w6,
    items: [
      fn((x) => (x < 2 ? x + 1 : -x + 2), w6, {}, { breaks: [2] }),
      { kind: 'point', at: [2, 3], open: true },
      { kind: 'point', at: [2, 0] },
      { kind: 'point', at: [-2, -1], open: true },
      { kind: 'point', at: [-2, 3] },
    ],
    ariaLabel: 'A graph with a hole at x = negative 2, a separate closed point above it, and a jump at x = 2.',
  }),
  plot('Rational function with asymptotes', {
    ...w10,
    items: [
      { kind: 'line', through: [2, 0], slope: 'vertical', dashed: true, label: 'x = 2' },
      { kind: 'line', through: [0, 1], slope: 0, dashed: true, label: 'y = 1' },
      fn((x) => (x + 3) / (x - 2), w10, { label: 'f' }),
    ],
    ariaLabel: 'A curve in two pieces with a dashed vertical asymptote at x = 2 and a dashed horizontal one at y = 1.',
  }),
  plot('Tangent with π ticks', {
    ...trig,
    square: false,
    xPi: 2,
    items: [...[-3, -1, 1, 3].map((k): PlotItem => ({ kind: 'line', through: [(k * Math.PI) / 2, 0], slope: 'vertical', dashed: true })), fn(Math.tan, trig)],
    ariaLabel: 'The tangent curve from negative 2 pi to 2 pi with its asymptotes dashed.',
  }),
  plot('Sine and cosine', {
    ...win(0, 2 * Math.PI, -1.5, 1.5),
    square: false,
    xPi: 6,
    items: [fn(Math.sin, win(0, 2 * Math.PI, -1.5, 1.5), { label: 'y = sin x' }), fn(Math.cos, win(0, 2 * Math.PI, -1.5, 1.5), { label: 'y = cos x', color: 'coral', dashed: true })],
    ariaLabel: 'The sine curve and, dashed, the cosine curve over one period.',
  }),
  plot('Tangent line and secant line', {
    ...win(-2, 5, -2, 10),
    square: false,
    items: [
      fn((x) => x * x, win(-2, 5, -2, 10), { label: 'f' }),
      { kind: 'line', through: [1, 1], slope: 2, color: 'coral', label: 'tangent' },
      { kind: 'line', through: [1, 1], slope: 4, color: 'teal', dashed: true, label: 'secant' },
      { kind: 'point', at: [1, 1], label: 'P' },
      { kind: 'point', at: [3, 9], label: 'Q' },
    ],
    ariaLabel: 'A parabola with the tangent line at P and the secant line through P and Q.',
  }),
  plot('Half-plane', {
    ...w6,
    items: [
      { kind: 'region', points: halfPlane({ a: 1, b: -2, c: 4, op: '<' }, w6) },
      { kind: 'line', through: [0, -2], slope: 0.5, dashed: true, color: 'navy' },
    ],
    ariaLabel: 'A dashed line with the side above it shaded.',
  }),
  plot('System of inequalities', {
    ...win(-1, 9, -1, 9),
    items: [
      {
        kind: 'region',
        color: 'teal',
        points: halfPlane(
          [
            { a: 1, b: 1, c: 7, op: '<=' },
            { a: 2, b: 1, c: 10, op: '<=' },
            { a: 1, b: 0, c: 0, op: '>=' },
            { a: 0, b: 1, c: 0, op: '>=' },
          ],
          win(-1, 9, -1, 9),
        ),
      },
      { kind: 'line', through: [0, 7], slope: -1, label: 'x + y = 7' },
      { kind: 'line', through: [5, 0], slope: -2, color: 'coral', label: '2x + y = 10' },
      { kind: 'point', at: [3, 4], label: '(3, 4)' },
    ],
    ariaLabel: 'Two lines and the region under both of them in the first quadrant, shaded.',
  }),
  plot('Parabola and line, intersections', {
    ...w10,
    items: [
      fn((x) => x * x - 4, w10),
      { kind: 'line', through: [0, 2], slope: 1, color: 'coral' },
      { kind: 'point', at: [-2, 0], label: 'A' },
      { kind: 'point', at: [3, 5], label: 'B' },
    ],
    ariaLabel: 'A parabola and a line that cross at the points A and B.',
  }),
  plot('A sequence', {
    ...win(0, 10, 0, 5),
    square: false,
    axes: { x: 'n', y: 'aₙ' },
    items: [
      { kind: 'line', through: [0, 3], slope: 0, dashed: true },
      ...sequencePoints((n) => 3 + 2 * (-0.7) ** n, win(0, 10, 0, 5)).map((at): PlotItem => ({ kind: 'point', at })),
    ],
    ariaLabel: 'Ten separate points that swing above and below a dashed line at height 3 and settle toward it.',
  }),
  plot('Phase diagram', {
    ...win(-80, 140, 0, 12),
    square: false,
    step: { x: 20, y: 1 },
    axes: { x: 'Temperature (°C)', y: 'Pressure (atm)' },
    items: [
      curve([[[-80, 0.2], [-60, 0.5], [-40, 1.1], [-20, 2]]]),
      curve([[[-20, 2], [-10, 6], [5, 12]]]),
      curve([[[-20, 2], [20, 3], [60, 5], [100, 8], [120, 10]]]),
      { kind: 'point', at: [-20, 2], label: 'T' },
      { kind: 'point', at: [120, 10], label: 'C' },
      { kind: 'point', at: [-60, 6], label: 'K' },
      { kind: 'point', at: [40, 8], label: 'L' },
      { kind: 'point', at: [80, 1], label: 'N' },
      { kind: 'vector', from: [40, 8], to: [40, 2], color: 'coral' },
    ],
    ariaLabel: 'Pressure against temperature with three curves that meet at T; the right-hand curve ends at C. K, L and N are marked, with an arrow straight down from L.',
  }),
  plot('Axes alone, a sketch', {
    ...w5,
    grid: 'none',
    items: [fn((x) => (x * x * x) / 6 - x, w5), { kind: 'text', at: [3, -3], text: 'odd' }],
    ariaLabel: 'A curve through the origin that rises, falls and rises again.',
  }),
  plot('First quadrant only', {
    ...win(0, 12, 0, 8),
    items: [fn((x) => Math.sqrt(x) * 2, win(0, 12, 0, 8), { label: 'f' }), { kind: 'point', at: [4, 4], label: '(4, 4)' }, { kind: 'point', at: [9, 6], label: '(9, 6)' }],
    ariaLabel: 'A curve that starts at the origin and rises more and more slowly, through (4, 4) and (9, 6).',
  }),
]

const vapor = (boil: number, heat: number): XY[][] =>
  sampleFunction((t) => 101.3 * Math.exp((heat * 1000 * (1 / (boil + 273.15) - 1 / (t + 273.15))) / 8.314), win(0, 120, 0, 120))

/** pH of a weak acid (0.100 M, 25 mL) as a strong base of the same strength is added. */
function titration(added: number, ka: number): number {
  const total = 25 + added
  const base = (0.1 * added) / total
  const acid = (0.1 * 25) / total
  let lo = 0
  let hi = 14
  for (let k = 0; k < 60; k++) {
    const ph = (lo + hi) / 2
    const h = 10 ** -ph
    if (base + h - 1e-14 / h - (acid * ka) / (ka + h) > 0) lo = ph
    else hi = ph
  }
  return lo
}

const charts: GalleryEntry[] = [
  chart('Heating curve', {
    kind: 'line',
    x: { label: 'Heat added (kJ)', min: 0, max: 60, step: 10 },
    y: { label: 'Temperature (°C)', min: -60, max: 160, step: 20 },
    series: [{ points: [[0, -40], [6, 0], [16, 0], [28, 100], [52, 100], [58, 140]] }],
    marks: [
      { at: [3, -20], label: 'A' },
      { at: [11, 0], label: 'B' },
      { at: [22, 50], label: 'C' },
      { at: [40, 100], label: 'D' },
      { at: [55, 120], label: 'E' },
    ],
    ariaLabel: 'Temperature against heat added, in five straight parts A to E. Parts B and D are flat, at 0 and at 100 degrees.',
  }),
  chart('Vapor pressure curves', {
    kind: 'line',
    x: { label: 'Temperature (°C)', min: 0, max: 120, step: 20 },
    y: { label: 'Vapor pressure (kPa)', min: 0, max: 120, step: 10 },
    series: [
      { label: 'P', points: vapor(60, 32)[0]! },
      { label: 'Q', points: vapor(80, 36)[0]! },
      { label: 'R', points: vapor(100, 41)[0]! },
      { points: [[0, 101.3], [120, 101.3]], color: 'gray', dashed: true },
    ],
    ariaLabel: 'Vapor pressure against temperature for three liquids. P, Q and R rise ever more steeply and cross the dashed line at 101.3 kilopascals at 60, 80 and 100 degrees.',
  }),
  chart('Solubility curves', {
    kind: 'line',
    x: { label: 'Temperature (°C)', min: 0, max: 60, step: 10 },
    y: { label: 'Solubility (g per 100 g of water)', min: 0, max: 130, step: 10 },
    series: [
      { label: 'KNO₃', points: [[0, 13.3], [10, 20.9], [20, 31.6], [30, 45.8], [40, 63.9], [50, 85.5], [60, 110]] },
      { label: 'NH₄Cl', points: [[0, 29.4], [10, 33.3], [20, 37.2], [30, 41.4], [40, 45.8], [50, 50.4], [60, 55.3]] },
      { label: 'NaNO₃', points: [[0, 73], [10, 80], [20, 87.6], [30, 94.9], [40, 103], [50, 111], [60, 122]] },
    ],
    ariaLabel: 'Solubility against temperature for three salts from 0 to 60 degrees. All three rise.',
  }),
  chart('Titration curve', {
    kind: 'line',
    x: { label: 'Base added (mL)', min: 0, max: 40, step: 5 },
    y: { label: 'pH', min: 0, max: 14, step: 2 },
    series: [{ points: Array.from({ length: 201 }, (_, i): XY => [i / 5, titration(i / 5, 1.8e-5)]) }],
    marks: [
      { at: [12.5, titration(12.5, 1.8e-5)], label: 'M' },
      { at: [25, titration(25, 1.8e-5)], label: 'N' },
    ],
    ariaLabel: 'pH against base added: a curve that rises slowly, then steeply, then slowly again. M is on the slow part and N in the middle of the steep part.',
  }),
  chart('Energy diagram, unnumbered axis', {
    kind: 'line',
    x: { label: 'Reaction progress', min: 0, max: 10, step: 0 },
    y: { label: 'Potential energy (kJ)', min: 0, max: 100, step: 10 },
    series: [
      { label: 'no catalyst', points: sampleFunction((x) => 40 - 20 / (1 + Math.exp(-3 * (x - 5.6))) + 48 * Math.exp(-((x - 5) ** 2) / 1.6), win(0, 10, 0, 100))[0]! },
      { label: 'catalyst', dashed: true, points: sampleFunction((x) => 40 - 20 / (1 + Math.exp(-3 * (x - 5.6))) + 28 * Math.exp(-((x - 5) ** 2) / 1.6), win(0, 10, 0, 100))[0]! },
    ],
    ariaLabel: 'Potential energy against reaction progress. The curve starts at 40, climbs a hill and ends at 20. A dashed curve climbs a lower hill between the same ends.',
  }),
  chart('Distance and time, two walkers', {
    kind: 'line',
    title: 'Walk to school',
    x: { label: 'Time (minutes)', min: 0, max: 30, step: 5 },
    y: { label: 'Distance from home (meters)', min: 0, max: 2000, step: 250 },
    series: [
      { label: 'Mia', points: [[0, 0], [10, 750], [15, 750], [30, 2000]] },
      { label: 'Leo', points: [[5, 0], [25, 2000]] },
    ],
    ariaLabel: 'Distance from home against time for Mia, who stops for five minutes, and Leo, who starts later and never stops.',
  }),
  chart('Scatter plot with a line of fit', {
    kind: 'scatter',
    x: { label: 'Hours of practice', min: 0, max: 10, step: 1 },
    y: { label: 'Score', min: 40, max: 100, step: 10 },
    points: [[1, 52], [2, 55], [2.5, 62], [3, 58], [4, 66], [5, 71], [5.5, 68], [6, 77], [7, 79], [8, 88], [9, 90]],
    fit: { m: 4.8, b: 46.5 },
    ariaLabel: 'Scores rise with hours of practice. A line of best fit runs through eleven points.',
  }),
  chart('Scatter plot with a curve', {
    kind: 'scatter',
    x: { label: 'Years since 2000', min: 0, max: 20, step: 2 },
    y: { label: 'Population (thousands)', min: 0, max: 60, step: 10 },
    points: [[0, 9], [3, 13], [6, 15], [9, 21], [12, 27], [15, 36], [18, 45], [20, 55]],
    fit: { curve: sampleFunction((x) => 9.2 * 1.093 ** x, win(0, 20, 0, 60))[0]! },
    ariaLabel: 'A population that grows faster and faster, with a curve of best fit.',
  }),
  chart('Scatter plot, no pattern', {
    kind: 'scatter',
    x: { label: 'Shoe size', min: 5, max: 13, step: 1 },
    y: { label: 'Pets', min: 0, max: 6, step: 1 },
    points: [[6, 3], [6.5, 0], [7, 5], [8, 1], [8.5, 4], [9, 2], [10, 5], [10.5, 0], [11, 3], [12, 1]],
    ariaLabel: 'Ten points scattered with no direction.',
  }),
  chart('Histogram', {
    kind: 'histogram',
    x: { label: 'Commute (minutes)', min: 0, max: 60, step: 10 },
    y: { label: 'Students', min: 0, max: 14, step: 2 },
    bins: [
      { from: 0, to: 10, count: 5 },
      { from: 10, to: 20, count: 12 },
      { from: 20, to: 30, count: 9 },
      { from: 30, to: 40, count: 4 },
      { from: 40, to: 50, count: 0 },
      { from: 50, to: 60, count: 1 },
    ],
    ariaLabel: 'Commute times in bars ten minutes wide. The tallest bar is from 10 to 20 minutes.',
  }),
  chart('Dot plot', {
    kind: 'dot',
    axis: { label: 'Goals in a game', min: 0, max: 8, step: 1 },
    values: [0, 1, 1, 2, 2, 2, 2, 3, 3, 3, 4, 4, 7],
    ariaLabel: 'Goals in thirteen games. Most games had 1 to 4 goals and one had 7.',
  }),
  chart('Two box plots', {
    kind: 'box',
    axis: { label: 'Minutes', min: 10, max: 70, step: 10 },
    plots: [
      { label: 'Morning', min: 15, q1: 22, median: 30, q3: 38, max: 55 },
      { label: 'Afternoon', min: 20, q1: 32, median: 36, q3: 50, max: 65 },
    ],
    ariaLabel: 'Box plots of waiting times in the morning and in the afternoon on one axis.',
  }),
  chart('Bar chart', {
    kind: 'bar',
    y: { label: 'Books read', min: 0, max: 25, step: 5 },
    bars: [
      { label: 'Sept.', values: [12] },
      { label: 'Oct.', values: [18] },
      { label: 'Nov.', values: [9] },
      { label: 'Dec.', values: [21] },
      { label: 'Jan.', values: [15] },
    ],
    ariaLabel: 'Books read in five months, from September to January.',
  }),
  chart('Grouped bars', {
    kind: 'bar',
    y: { label: 'Percent of students', min: 0, max: 60, step: 10 },
    series: ['Grade 9', 'Grade 10', 'Grade 11'],
    bars: [
      { label: 'Walk', values: [25, 20, 12] },
      { label: 'School bus', values: [50, 45, 30] },
      { label: 'Car', values: [15, 25, 48] },
      { label: 'Bicycle', values: [10, 10, 10] },
    ],
    ariaLabel: 'How students of grades 9, 10 and 11 get to school, in groups of three bars.',
  }),
  chart('Bars above and below zero', {
    kind: 'bar',
    y: { label: 'Change in price ($)', min: -15, max: 15, step: 5 },
    bars: [
      { label: 'Mon', values: [8] },
      { label: 'Tue', values: [-6] },
      { label: 'Wed', values: [3] },
      { label: 'Thu', values: [-12] },
      { label: 'Fri', values: [10] },
    ],
    ariaLabel: 'Daily changes in a price over five days, some above zero and some below.',
  }),
]

const tables: GalleryEntry[] = [
  table('Two-way table', {
    caption: 'After-school activities',
    head: ['', 'Sports', 'Music', 'Neither', 'Total'],
    rows: [
      ['Grade 9', '34', '18', '28', '80'],
      ['Grade 10', '41', '22', '27', '90'],
      ['Total', '75', '40', '55', '170'],
    ],
    rowHeads: true,
  }),
  table('Trial data', {
    head: ['Trial', '[A] (mol/L)', '[B] (mol/L)', 'Rate (mol/(L·s))'],
    rows: [
      ['1', '0.100', '0.200', '3.0 × 10⁻⁴'],
      ['2', '0.200', '0.200', '1.2 × 10⁻³'],
      ['3', '0.100', '0.400', '6.0 × 10⁻⁴'],
    ],
    rowHeads: true,
  }),
  table('Table of values', { head: ['x', 'f(x)'], rows: [['1.9', '3.61'], ['1.99', '3.9601'], ['2', '—'], ['2.01', '4.0401'], ['2.1', '4.41']] }),
]

export const GALLERY: readonly GalleryEntry[] = [...planes, ...charts, ...tables]
