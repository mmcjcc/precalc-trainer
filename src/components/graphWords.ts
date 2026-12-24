/**
 * A sampled graph in words, from the points it is drawn from, for a student who cannot see it. The words carry what
 * the picture carries and no more: where each piece starts and stops, which end dots are filled, and the points on the
 * grid lines. They never say what a dot means for the function, whether the graph is continuous, or what f(a) is:
 * those are the questions.
 */
import type { GraphDot, GraphSample } from '@/shared/types'

type Pt = { x: number; y: number }

const num = (v: number) => {
  const text = String(Math.round(v * 100) / 100)
  return (text === '-0' ? '0' : text).replace('-', '−')
}
const at = (p: Pt) => `(${num(p.x)}, ${num(p.y)})`
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6
const onGrid = (p: Pt) => near(p.x, Math.round(p.x))

function listed(items: readonly string[]): string {
  return items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

function isStraight(run: readonly Pt[]): boolean {
  const a = run[0]!
  const b = run[run.length - 1]!
  return run.every((p) => Math.abs((b.y - a.y) * (p.x - a.x) - (p.y - a.y) * (b.x - a.x)) < 1e-6)
}

/** One end of a piece: its dot, or the last point still on the picture and where the piece goes from there. */
function endWords(run: readonly Pt[], side: 'left' | 'right', dots: readonly GraphDot[], yLo: number, yHi: number): string {
  const end = side === 'left' ? run[0]! : run[run.length - 1]!
  const visible = (p: Pt) => p.y >= yLo - 1e-9 && p.y <= yHi + 1e-9
  const dot = dots.find((d) => near(d.x, end.x) && near(d.y, end.y))
  if (dot && visible(end)) return `${dot.closed ? 'a filled dot' : 'a hollow dot'} at ${at(end)}`
  const inward = side === 'left' ? run : [...run].reverse()
  const last = inward.find((p) => visible(p) && onGrid(p)) ?? inward.find(visible) ?? end
  const way = visible(end) ? side : end.y > yHi ? 'top' : 'bottom'
  return visible(end) ? `${at(last)}, where it keeps going to the ${way}` : `${at(last)}, where it runs off the ${way} of the picture`
}

/** "Graph of f in 2 pieces, from left to right. Piece 1: a straight line from a filled dot at (−3, 2) to …" */
export function describeRuns(runs: readonly (readonly GraphSample[])[], dots: readonly GraphDot[], yLo: number, yHi: number): string {
  const pieces = runs.filter((run) => run.length > 1).sort((a, b) => a[0]!.x - b[0]!.x)
  const used = (d: GraphDot) => pieces.some((run) => [run[0]!, run[run.length - 1]!].some((p) => near(p.x, d.x) && near(p.y, d.y)))
  const words = pieces.map((run, i) => {
    const [first, last] = [run[0]!, run[run.length - 1]!]
    if (near(first.x, last.x) && near(first.y, last.y)) {
      const dot = dots.find((d) => near(d.x, first.x) && near(d.y, first.y))
      return `${pieces.length > 1 ? `Piece ${i + 1}: a` : 'A'} single ${dot ? (dot.closed ? 'filled dot' : 'hollow dot') : 'point'} at ${at(first)}.`
    }
    const straight = isStraight(run)
    const ends = `from ${endWords(run, 'left', dots, yLo, yHi)} to ${endWords(run, 'right', dots, yLo, yHi)}`
    // A line is fixed by its two ends. A curve needs the points it passes on the grid lines, all of them.
    const through = straight ? [] : run.slice(1, -1).filter((p) => onGrid(p) && p.y >= yLo && p.y <= yHi).map(at)
    return `${pieces.length > 1 ? `Piece ${i + 1}: a` : 'A'} ${straight ? 'straight line' : 'curve'} ${ends}${through.length ? `, passing through ${listed(through)}` : ''}.`
  })
  const lone = dots.filter((d) => !used(d) && d.y >= yLo && d.y <= yHi).map((d) => `${d.closed ? 'A filled dot' : 'A hollow dot'} alone at ${at(d)}.`)
  const head = pieces.length > 1 ? `Graph of f in ${pieces.length} pieces, from left to right.` : 'Graph of f.'
  return [head, ...words, ...lone].join(' ')
}

/** Two graphs made of straight segments: the corners of each, in order. */
export function describeTwo(f: readonly GraphSample[], g: readonly GraphSample[], fName: string, gName: string): string {
  const one = (name: string, color: string, pts: readonly GraphSample[]) =>
    `The ${color} graph of ${name} is made of straight segments. It starts at ${at(pts[0]!)}, then goes to ${listed(corners(pts).slice(1).map(at))}, where it ends.`
  return `Graphs of ${fName} and ${gName}. ${one(fName, 'navy', f)} ${one(gName, 'coral', g)}`
}

/** The points where the direction changes, with the two ends. */
function corners(pts: readonly GraphSample[]): GraphSample[] {
  return pts.filter((p, i) => {
    const a = pts[i - 1]
    const b = pts[i + 1]
    return !a || !b || !near((p.y - a.y) * (b.x - p.x), (b.y - p.y) * (p.x - a.x))
  })
}
