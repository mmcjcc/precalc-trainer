/** What the four linear skills share beyond math/kit.ts: arithmetic on exact numbers, long numbers in TeX, and the coordinate plane. */
import type { PlotItem, PlotSpec, XY } from '@/shared/plot'
import { gcd, isNegative, lin, num, paren, ratAdd, ratDiv, ratMul, ratToNumber, say, toRat, type Num, type Rational } from '../../math/kit'
import type { SatStimulus } from '../../types'

export const plus = (a: Num, b: Num): Rational => ratAdd(toRat(a), toRat(b))
export const times = (a: Num, b: Num): Rational => ratMul(toRat(a), toRat(b))
export const over = (a: Num, b: Num): Rational => ratDiv(toRat(a), toRat(b))

/** A quotient that is still to be worked out: \frac{2}{6}, and -8/(-4) when a sign is in it. */
export const quotient = (a: Num, b: Num): string => (isNegative(a) || isNegative(b) ? `${num(a)}/${paren(b)}` : `\\frac{${num(a)}}{${num(b)}}`)

/** The quotient and what it comes to: 10/5 = 2. One that is in lowest terms already is written once: 3/4. */
export const divided = (a: number, b: number): string => (b > 1 && gcd(a, b) === 1 ? '' : `${quotient(a, b)} = `) + num(over(a, b))

/** 1,000 and more get their comma: 1{,}620 in TeX. */
export const commas = (tex: string): string => tex.replace(/\d{4,}/g, (n) => n.replace(/\B(?=(\d{3})+$)/g, '{,}'))
export const linBig = (a: Num, b: Num): string => commas(lin(a, b))

// ---------------------------------------------------------------------------------------------------------------
// The plane: 8 to each side, a gridline at every 1
// ---------------------------------------------------------------------------------------------------------------

const EDGE = 8

/** A point as a screen reader says it: (−2, 0). Whole numbers only. */
export const spoken = ([x, y]: XY): string => `(${say(x)}, ${say(y)})`

export function plane(ariaLabel: string, items: PlotItem[]): SatStimulus[] {
  const spec: PlotSpec = { x: [-EDGE, EDGE], y: [-EDGE, EDGE], step: { x: 1, y: 1 }, items, ariaLabel }
  return [{ kind: 'figure', figure: { kind: 'plot', spec }, toScale: true }]
}

/** Points of y = mx + b where two gridlines meet, inside the window, the ones nearest the y-axis first. */
export function gridPoints(m: Num, b: Num): XY[] {
  const xs = Array.from({ length: 2 * EDGE + 1 }, (_, i) => i - EDGE).sort((p, q) => Math.abs(p) - Math.abs(q) || q - p)
  return xs.flatMap((x): XY[] => {
    const y = plus(times(m, x), b)
    return y.d === 1 && Math.abs(y.n) <= EDGE ? [[x, y.n]] : []
  })
}

/** The part of the window above (or below) y = mx + b, as a polygon. */
export function halfPlane(m: Num, b: Num, above: boolean): XY[] {
  const [slope, start] = [ratToNumber(toRat(m)), ratToNumber(toRat(b))]
  /** Positive on the shaded side. */
  const side = ([x, y]: XY) => (above ? 1 : -1) * (y - slope * x - start)
  const corners: XY[] = [[-EDGE, -EDGE], [EDGE, -EDGE], [EDGE, EDGE], [-EDGE, EDGE]]
  return corners.flatMap((p, i): XY[] => {
    const q = corners[(i + 1) % corners.length]!
    const [sp, sq] = [side(p), side(q)]
    const kept: XY[] = sp >= 0 ? [p] : []
    if (sp * sq < 0) {
      const t = sp / (sp - sq)
      kept.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])])
    }
    return kept
  })
}
