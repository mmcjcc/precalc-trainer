/**
 * Calculator steps for conics (TI-84 Plus CE and TI-Nspire CX II). A graphing calculator draws y as a function of x, so
 * most conics are typed as two halves. The panel stays behind its button until she asks for it or finishes, because these
 * steps give the answers away.
 */
import type { CalcPanels, CalcStep } from '@/shared/types'
import type { Axis, Pair } from './write'

const ti = (n: number): string => (n < 0 ? `(−) ${-n}` : `${n}`)
const ns = (n: number): string => (n < 0 ? `(−${-n})` : `${n}`)
const read = (n: number): string => String(n).replace('-', '−')

/** (x − h)² on each calculator. */
const tiSquare = (h: number): string => (h === 0 ? 'X x²' : `( X ${h > 0 ? '−' : '+'} ${Math.abs(h)} ) x²`)
const nsSquare = (h: number): string => (h === 0 ? 'x²' : `(x${h > 0 ? '−' : '+'}${Math.abs(h)})²`)

/** Everything after "k ±": the half's height above the center line, on each calculator. */
type Height = readonly [ti: string, nspire: string]

export const ellipseHeight = (h: number, m: number, n: number): Height => [`2nd x² (√) ${n} ( 1 − ${tiSquare(h)} ÷ ${m} ) )`, `√(${n}·(1−${nsSquare(h)}/${m}))`]

/** A circle needs no fractions: √(r² − (x − h)²). */
export const circleHeight = (h: number, r2: number): Height => [`2nd x² (√) ${r2} − ${tiSquare(h)} )`, `√(${r2}−${nsSquare(h)})`]

/** `first` is the letter whose square is positive; m stands under x and n under y. */
export const hyperbolaHeight = (h: number, first: Axis, m: number, n: number): Height =>
  first === 'x' ? [`2nd x² (√) ${n} ( ${tiSquare(h)} ÷ ${m} − 1 ) )`, `√(${n}·(${nsSquare(h)}/${m}−1))`] : [`2nd x² (√) ${n} ( 1 + ${tiSquare(h)} ÷ ${m} ) )`, `√(${n}·(1+${nsSquare(h)}/${m}))`]

/** (y − k)² = f(x − h). */
export const sidewaysHeight = (h: number, f: number): Height => {
  const side = h === 0 ? 'X' : `( X ${h > 0 ? '−' : '+'} ${Math.abs(h)} )`
  return [`2nd x² (√) ${ti(f)} ${side} )`, `√(${ns(f)}·${side.replace(/ /g, '').replace('X', 'x')})`]
}

const SQUARE: CalcStep = { title: 'Make the screen fair', keys: 'ZOOM → 6:ZStandard, then ZOOM → 5:ZSquare', why: 'ZSquare gives both axes the same scale, so the shape is not stretched.' }
/** The edge of a window that holds everything up to `reach`: 10, 15, 20 ... */
const edge = (reach: number): number => Math.max(10, Math.ceil(reach / 5) * 5)
/** The standard window goes to 10 both ways. */
const tiWindow = (reach: number): CalcStep => {
  const e = edge(reach)
  return reach > 9.5 ? { ...SQUARE, keys: `WINDOW → Xmin = (−) ${e} → Xmax = ${e} → Ymin = (−) ${e} → Ymax = ${e}, then ZOOM → 5:ZSquare` } : SQUARE
}
/** The standard window of the TI-Nspire goes to 10 across, but only to about 6.67 up and down. */
const nsWindow = (reach: number): CalcStep => {
  const e = edge(reach)
  return {
    title: 'Make the screen fair',
    keys: reach > 6.3 ? `menu → Window/Zoom → Window Settings: XMin = -${e}, XMax = ${e}, YMin = -${e}, YMax = ${e}, OK. Then menu → Window/Zoom → Zoom - Square` : 'menu → Window/Zoom → Zoom - Standard, then menu → Window/Zoom → Zoom - Square',
    why: 'Zoom - Square gives both axes the same scale, so the shape is not stretched.',
  }
}
const NS_GRAPHS = 'On a Graphs page: menu → Graph Entry/Edit → Function'

const GAP = 'The halves may stop just short of each other at the sides. That gap comes from the screen. The curve itself has none.'

/** The app that takes the numbers of the standard form. */
const APP_LINE = { circle: '1:CIRCLE', ellipse: '2:ELLIPSE', hyperbola: '3:HYPERBOLA', parabola: '4:PARABOLA' } as const
const app = (kind: keyof typeof APP_LINE): CalcStep => ({
  title: 'Or use the Conics app',
  keys: `APPS → Conics → ${APP_LINE[kind]} → choose the form that fits → type the numbers → GRAPH`,
  why: 'It draws the curve from the numbers of the standard form, so you can check the ones you read off.',
})

/** Two halves around the line y = k. `reach` is how far from the origin the curve's main points lie. */
export function halvesCalc(kind: keyof typeof APP_LINE, [, k]: Pair, height: Height, reach: number, why: string): CalcPanels {
  const twice = 2 * k
  return {
    ti84: [
      { title: 'Type the upper half', keys: `Y= → Y1 = ${k === 0 ? '' : `${ti(k)} + `}${height[0]}`, why: 'Solve the equation for y. The square root with a plus gives the upper half.' },
      { title: 'Type the lower half', keys: `Y2 = ${k === 0 ? '(−)' : `${ti(twice)} −`} Y1`, why: 'For Y1 press VARS → Y-VARS → 1:Function → 1:Y1.', caution: GAP },
      tiWindow(reach),
      { title: 'Look at it', keys: 'TRACE → ► and ◄', why },
      app(kind),
    ],
    nspire: [
      { title: 'Type both halves', keys: `${NS_GRAPHS} → f1(x) = ${k === 0 ? '' : `${read(k)}+`}${height[1]} → enter, then f2(x) = ${k === 0 ? '−' : `${read(twice)}−`}f1(x) → enter`, why: 'Solve the equation for y. The square root with a plus gives the upper half.', caution: GAP },
      nsWindow(reach),
      { title: 'Look at it', keys: 'menu → Trace → Graph Trace', why },
    ],
  }
}

/** (x − h)² = f(y − k) is one function of x. */
export function uprightCalc([h, k]: Pair, f: number, reach: number, why: string): CalcPanels {
  const tail = (n: number): string => (n === 0 ? '' : n < 0 ? ` − ${-n}` : ` + ${n}`)
  return {
    ti84: [
      { title: 'Type the equation', keys: `Y= → Y1 = ${tiSquare(h)} ÷ ${ti(f)}${tail(k)}`, why: 'Solve the equation for y: divide by the number in front, then move the other number across.' },
      tiWindow(reach),
      { title: 'Look at it', keys: 'TRACE → ► and ◄', why },
      app('parabola'),
    ],
    nspire: [
      { title: 'Type the equation', keys: `${NS_GRAPHS} → f1(x) = ${nsSquare(h)}/${ns(f)}${tail(k).replace(/ /g, '')} → enter`, why: 'Solve the equation for y: divide by the number in front, then move the other number across.' },
      nsWindow(reach),
      { title: 'Look at it', keys: 'menu → Trace → Graph Trace', why },
    ],
  }
}

/** A parabola, whichever way it opens. */
export function parabolaCalc(vertex: Pair, axis: Axis, f: number): CalcPanels {
  const reach = Math.max(...vertex.map(Math.abs)) + Math.abs(f) / 2
  const why = 'The curve turns around at its vertex. Check that this is the point you found.'
  return axis === 'y' ? uprightCalc(vertex, f, reach, why) : halvesCalc('parabola', vertex, sidewaysHeight(vertex[0], f), reach, why)
}
