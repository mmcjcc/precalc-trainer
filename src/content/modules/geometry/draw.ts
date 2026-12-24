/**
 * How the Unit 1 to 3 generators choose their numbers. Every choice comes from the seed. A variant is fixed
 * per seed with its share, so redrawing the numbers never changes how often a variant comes up. A draw that
 * breaks a rule throws, and the next one is tried.
 */
import type { GeoFigureSpec } from '@/shared/types'
import { makeRng, mixSeed, type Rng } from '@/content/rng'
import { lin, type Lin } from './expr'
import { figureIssues, figureLayout } from './unit5Layout'

/** The hardest variant (a hexagon with six labels to fit) passes about one draw in fifteen, so 1000 never runs out. */
const ATTEMPTS = 1000

/** One of the variants, with the given shares. Fixed for a seed. */
export function shareOf<T extends string>(seed: number, salt: number, shares: readonly (readonly [T, number])[]): T {
  return pickShare(makeRng(mixSeed(seed, salt)), shares)
}

export function pickShare<T>(rng: Rng, shares: readonly (readonly [T, number])[]): T {
  let at = rng.next() * shares.reduce((sum, [, n]) => sum + n, 0)
  for (const [name, n] of shares) {
    at -= n
    if (at < 0) return name
  }
  return shares[shares.length - 1]![0]
}

/** Draws again until nothing is refused. */
export function redraw<T>(name: string, seed: number, salt: number, make: (rng: Rng) => T): T {
  const rng = makeRng(mixSeed(seed, salt))
  let last = 'no candidate'
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    try {
      return make(rng)
    } catch (e) {
      last = e instanceof Error ? e.message : 'bad'
    }
  }
  throw new Error(`${name}/${seed}: ${last}`)
}

/** x is 3 to 25. 4 is the example number on the cards. */
export function drawX(rng: Rng, lo = 3): number {
  return rng.intExcept(lo, 25, [4])
}

/** px + q worth `value` at x, with p from 1 to 9 (none of `used`) and q from −40 to 60, not 0 and not ±x. */
export function fitThrough(rng: Rng, value: number, x: number, used: readonly number[] = [], maxP = 9): Lin {
  const options: Lin[] = []
  for (let p = 1; p <= maxP; p++) {
    const q = value - p * x
    if (used.includes(p) || q < -40 || q > 60 || q === 0 || Math.abs(q) === x) continue
    options.push(lin(p, q))
  }
  if (options.length === 0) throw new Error(`no expression for ${value} at x = ${x}`)
  return rng.pick(options)
}

/** Two expressions with different coefficients. */
export function fitPair(rng: Rng, first: number, second: number, x: number): [Lin, Lin] {
  const left = fitThrough(rng, first, x)
  return [left, fitThrough(rng, second, x, [left.a])]
}

/**
 * Refuses a figure with a label on a line, on another label, or off the picture. Named lines are fine here. A
 * midpoint's label sits just above its tick mark, as it always has: the boxes touch, the ink does not.
 */
export function assertClearFigure(figure: GeoFigureSpec): void {
  const bad = figureIssues(figure).filter((issue) => issue !== 'a line has a name' && !issue.endsWith('covers a tick mark'))
  if (bad.length > 0) throw new Error(`figure: ${bad[0]}`)
}

/**
 * Refuses a figure where an angle's label sits in some other angle at the same vertex, so it reads as that one's.
 * A whole angle's label may not sit in either of its parts. `reach` is how far from the vertex a label may be.
 */
export function assertLabelsInTheirAngles(figure: GeoFigureSpec, reach = Infinity): void {
  const layout = figureLayout(figure)
  const angles = (figure.angles ?? []).filter((angle) => angle.label && !angle.right)
  const boxes = layout.labels.filter((label) => label.kind === 'angle')
  const at = (id: string) => {
    const p = figure.points.find((point) => point.id === id)!
    return { x: layout.sx(p.x), y: layout.sy(p.y) }
  }
  const shapes = angles.map((angle, i) => {
    const v = at(angle.vertex)
    const direction = (p: { x: number; y: number }) => Math.atan2(p.y - v.y, p.x - v.x)
    const gap = (from: number, to: number) => {
      const d = (to - from) % (2 * Math.PI)
      return d <= -Math.PI ? d + 2 * Math.PI : d > Math.PI ? d - 2 * Math.PI : d
    }
    const from = direction(at(angle.from))
    const size = gap(from, direction(at(angle.to)))
    const holds = (p: { x: number; y: number }) => {
      const d = gap(from, direction(p)) * Math.sign(size)
      return d > 0 && d < Math.abs(size)
    }
    const box = boxes[i]!
    return { angle, v, holds, size: Math.abs(size), label: { x: (box.l + box.r) / 2, y: (box.t + box.b) / 2 } }
  })
  for (const own of shapes) {
    if (Math.hypot(own.label.x - own.v.x, own.label.y - own.v.y) > reach) throw new Error(`the label ${own.angle.label} is far from its angle`)
    const inOther = shapes.some((other) => other !== own && other.angle.vertex === own.angle.vertex && other.size < own.size && other.holds(own.label))
    const isWhole = shapes.some((other) => other !== own && other.angle.vertex === own.angle.vertex && other.size < own.size && (other.angle.from === own.angle.from || other.angle.to === own.angle.to) && (own.holds(at(other.angle.from)) || own.holds(at(other.angle.to))))
    if (isWhole ? inOther : !own.holds(own.label)) throw new Error(`the label ${own.angle.label} reads as another angle's`)
  }
}
