/**
 * The energy diagram: one smooth curve from the reactants over the top to the products, and a dashed line from each of the
 * three heights to its number at the axis. It is laid out here because the numbers must stand exactly at their heights.
 */
import type { Drawing, PlacedLabel } from '@/engine/plot'
import type { XY } from '@/shared/plot'
import type { Hill } from './energy'

const WIDTH = 340
const FRAME = { l: 34, t: 26, r: 332, b: 262 }
const SIZE = 12
/** Where the level stretches end, and where the top is, as shares of the width. */
const FLAT = { left: 0.27, top: 0.5, right: 0.73 }

function label(text: string, x: number, y: number, role: PlacedLabel['role'], align: 'start' | 'middle' | 'end' = 'middle'): PlacedLabel {
  // On the generous side for these few words and numbers, as engine/plot measures them.
  const wide = [...text].reduce((w, c) => w + (/[ ()]/.test(c) ? 0.36 : /[A-Z]/.test(c) ? 0.75 : 0.64), 0) * SIZE
  const half = SIZE * 0.46 + 1
  const l = align === 'start' ? x : align === 'end' ? x - wide : x - wide / 2
  return { text, x, y, ...(align === 'middle' ? {} : { align }), size: SIZE, ink: 'ink', bold: false, box: { l, r: l + wide, t: y - half, b: y + half }, role }
}

export function diagramOf({ reactants, peak, products }: Hill): Drawing {
  const sx = (share: number) => FRAME.l + share * (FRAME.r - FRAME.l)
  const sy = (kJ: number) => FRAME.b - (kJ / (peak * 1.04)) * (FRAME.b - FRAME.t)
  const height = (share: number): number => {
    if (share <= FLAT.left) return reactants
    if (share >= FLAT.right) return products
    const [from, foot, width] = share < FLAT.top ? [share - FLAT.left, reactants, FLAT.top - FLAT.left] : [FLAT.right - share, products, FLAT.right - FLAT.top]
    return foot + ((peak - foot) * (1 - Math.cos((Math.PI * from) / width))) / 2
  }
  const curve = Array.from({ length: 101 }, (_, i): XY => [sx(i / 100), sy(height(i / 100))])
  const guides = [reactants, peak, products].map((kJ): [XY, XY] => [[FRAME.l, sy(kJ)], [FRAME.r, sy(kJ)]])
  return {
    width: WIDTH,
    height: 284,
    frame: FRAME,
    shapes: [
      ...guides.map(([from, to]) => ({ shape: 'line' as const, from, to, role: 'guide', stroke: 'gray' as const, width: 1.2, dashed: true })),
      { shape: 'line', from: [FRAME.l, FRAME.b], to: [FRAME.r, FRAME.b], role: 'axis', stroke: 'axis', width: 1.4 },
      { shape: 'line', from: [FRAME.l, FRAME.t], to: [FRAME.l, FRAME.b], role: 'axis', stroke: 'axis', width: 1.4 },
      { shape: 'poly', points: curve, role: 'curve', stroke: 'navy', width: 2.5 },
    ],
    labels: [
      label('Potential energy (kJ)', 2, 10, 'axis', 'start'),
      label('Reaction progress', (FRAME.l + FRAME.r) / 2, FRAME.b + 12, 'axis'),
      ...[reactants, peak, products].map((kJ) => label(String(kJ), FRAME.l - 5, sy(kJ), 'tick', 'end')),
      label('reactants', FRAME.l + 5, sy(reactants) - 11, 'label', 'start'),
      label('products', FRAME.r - 4, sy(products) - 11, 'label', 'end'),
    ],
    strokes: [...guides, ...curve.slice(1).map((p, i): [XY, XY] => [curve[i]!, p])],
    dots: [],
    tickGaps: [],
    notes: [],
  }
}
