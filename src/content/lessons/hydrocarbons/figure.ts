/**
 * The two chains, drawn from left to right with one, two or three strokes for a bond. A drawing and not a line of text:
 * eight carbons in text are wider than a phone, and both ends have to be in sight to see which one is nearer.
 */
import type { PartsFigure } from '@/content/parts/types'
import type { Drawing, PlacedLabel, Shape } from '@/engine/plot'
import { boxAt, FULL_WIDTH, textWidth } from '@/engine/plot/drawing'
import type { XY } from '@/shared/plot'
import { BOND_WORD, bondsOf, type Chain, groupsOf, needsNumber } from './chains'

const LEFT = 8
const SIZE = 14
const ROW = 76
/** Room between a group and the bond beside it. */
const GAP = 2
const LONGEST_BOND = 26

const label = (text: string, x: number, y: number, size: number, bold = false): PlacedLabel => ({ text, x, y, size, ink: 'ink', bold, box: boxAt(x, y, text, size), role: 'label' })

/** `numbered`: the carbons carry their numbers, counted from the nearer end. */
function drawChain(c: Chain, title: string, top: number, numbered: boolean): { shapes: Shape[]; labels: PlacedLabel[]; strokes: [XY, XY][] } {
  const groups = groupsOf(c)
  const widths = groups.map((g) => textWidth(g, SIZE))
  const free = FULL_WIDTH - 2 * LEFT - widths.reduce((a, b) => a + b, 0)
  const bond = Math.min(LONGEST_BOND, free / (c.n - 1))
  const y = top + 52
  const labels = [{ ...label(title, LEFT + textWidth(title, 13) / 2, top + 12, 13, true) }]
  const shapes: Shape[] = []
  const strokes: [XY, XY][] = []
  let x = LEFT
  groups.forEach((g, i) => {
    labels.push(label(g, x + widths[i]! / 2, y, SIZE))
    if (numbered) labels.push({ ...label(String(c.fromRight ? c.n - i : i + 1), x + widths[i]! / 2, top + 33, 12), ink: 'teal' })
    x += widths[i]!
    const order = bondsOf(c)[i]
    if (!order) return
    for (let k = 0; k < order; k++) {
      const height = y + (k - (order - 1) / 2) * 4
      const [from, to]: [XY, XY] = [[x + GAP, height], [x + bond - GAP, height]]
      shapes.push({ shape: 'line', from, to, role: 'bond', stroke: 'ink', width: 1.6 })
      strokes.push([from, to])
    }
    x += bond
  })
  return { shapes, labels, strokes }
}

/** What a screen reader says: the same groups and bonds, in the same order. */
export function chainInWords(c: Chain): string {
  const bonds = bondsOf(c)
  return groupsOf(c).map((g, i) => (i === 0 ? g : `${BOND_WORD[bonds[i - 1]!]} bond, ${g}`)).join(', ')
}

export function chainsFigure(chains: readonly [Chain, Chain], numbered: readonly [boolean, boolean] = [false, false]): PartsFigure {
  const rows = chains.map((c, i) => drawChain(c, `Chain ${i + 1}`, i * ROW, numbered[i]! && needsNumber(c)))
  const height = 2 * ROW
  const drawing: Drawing = {
    width: FULL_WIDTH,
    height,
    frame: { l: 0, t: 0, r: FULL_WIDTH, b: height },
    shapes: rows.flatMap((r) => r.shapes),
    labels: rows.flatMap((r) => r.labels),
    strokes: rows.flatMap((r) => r.strokes),
    dots: [],
    tickGaps: [],
    notes: [],
  }
  const counted = chains.flatMap((c, i) => (numbered[i] && needsNumber(c) ? [` The carbons of chain ${i + 1} are numbered from the ${c.fromRight ? 'right' : 'left'}.`] : []))
  return { kind: 'drawing', spec: { drawing, ariaLabel: `Two chains, read from left to right. Chain 1: ${chainInWords(chains[0])}. Chain 2: ${chainInWords(chains[1])}.${counted.join('')}` } }
}
