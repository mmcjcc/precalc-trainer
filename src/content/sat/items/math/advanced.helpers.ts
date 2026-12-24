/** What the three Advanced Math skills share beyond math/kit.ts: sums of plain numbers, factors in TeX, and the graph of a parabola. */
import type { PlotSpec, XY } from '@/shared/plot'
import { lin, ratToNumber, say, terms, type Num, type Rational } from '../../math/kit'
import type { SatStimulus } from '../../types'

/** Whole numbers one after the other with their signs: sum(-49, 98, -32) is -49 + 98 - 32. No zeros. */
export const sum = (...values: number[]): string => terms(...values.map((v): [Num, string] => [v, '']))
/** (2x - 7) */
export const factor = (a: Num, b: Num): string => `(${lin(a, b)})`
/** The factor that is 0 at x = r: (x - r). */
export const factorAt = (r: number): string => factor(1, -r)
/** What stands before a square or a product: nothing for 1, - for -1, else the number. */
export const front = (a: Num): string => {
  const one = terms([a, 'x'])
  return one.slice(0, -1)
}

const X = 8
const Y = 10

/**
 * The graph of y = a(x - r)(x - s), drawn out to the edge of the window, -8 to 8 by -10 to 10 with a gridline at every 1.
 * `r + s` is even, so the vertex is where two gridlines meet.
 */
export function parabola(a: Rational, r: number, s: number): SatStimulus[] {
  const lead = ratToNumber(a)
  const middle = (r + s) / 2
  const turn = -lead * ((s - r) / 2) ** 2
  /** How far from the axis of symmetry the curve reaches the top or the bottom of the window. */
  const reach = Math.sqrt(((lead > 0 ? Y : -Y) - turn) / lead)
  const from = Math.max(-X, middle - reach)
  const to = Math.min(X, middle + reach)
  const at = (x: number): XY => [x, lead * (x - r) * (x - s)]
  const curve: XY[] = [at(from)]
  for (let tenth = Math.floor(from * 10) + 1; tenth < to * 10; tenth++) curve.push(at(tenth / 10))
  curve.push(at(to))
  const spec: PlotSpec = {
    x: [-X, X],
    y: [-Y, Y],
    square: false,
    step: { x: 1, y: 1 },
    items: [{ kind: 'curve', pieces: [curve] }],
    ariaLabel: `A parabola that opens ${lead > 0 ? 'up' : 'down'}. It crosses the x-axis at ${say(r)} and ${say(s)}, and its ${lead > 0 ? 'lowest' : 'highest'} point is (${say(middle)}, ${say(turn)}).`,
  }
  return [{ kind: 'figure', figure: { kind: 'plot', spec }, toScale: true }]
}
