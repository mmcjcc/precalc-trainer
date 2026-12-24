/** Pictures of joined, hollowed, similar and cut solids, put together from the pieces of geoRoundSolids. */
import type { PartsFigure } from '@/content/parts/types'
import type { XY } from '@/shared/plot'
import { across, arc, beside, cone, curve, cylinder, disc, dome, dot, FLAT, finish, line, scaleFor, sheet, sphere, width, WIDTH, type Marks, type Sheet } from '../geoRoundSolids/figures'

const MID = WIDTH / 2
const inches = (text: string): string => text.replace(/ in\./g, ' inches')

/** A cone on a cylinder. */
export function siloFigure(r: number, h: number, up: number, marks: { wide: string; diameter?: boolean; tall: string; peak: string }): PartsFigure {
  const k = scaleFor(2 * r, h + up + r * FLAT, { wide: 170, tall: 190 })
  const [rx, body, top] = [r * k, h * k, up * k]
  const s = sheet(Math.ceil(12 + top + body + rx * FLAT + 34))
  const c: XY = [MID, 12 + top + body]
  cylinder(s, c, rx, body, { tall: marks.tall }, 'dashed')
  cone(s, [MID, 12 + top], rx, top, { tall: marks.peak }, { base: false })
  width(s, c, rx, { wide: marks.wide, diameter: marks.diameter }, 1, 'hiddenMeasure')
  return finish(s, inches(`A cone standing on a cylinder with the same base. Marked: the ${marks.diameter ? 'diameter' : 'radius'}, ${marks.wide}; the height of the cylinder, ${marks.tall}; the height of the cone, ${marks.peak}.`))
}

/** A cone standing on its point with a hemisphere on top. */
export function scoopFigure(r: number, h: number, marks: { wide: string; diameter?: boolean; tall: string }): PartsFigure {
  const k = scaleFor(2 * r, h + r, { wide: 170, tall: 200 })
  const [rx, down] = [r * k, h * k]
  const s = sheet(Math.ceil(rx + down + 24))
  const c: XY = [MID, 12 + rx]
  dome(s, c, rx)
  cone(s, c, rx, down, { tall: marks.tall }, { up: -1 })
  width(s, c, rx, { wide: marks.wide, diameter: marks.diameter }, -1, 'hiddenMeasure')
  return finish(s, inches(`A cone standing on its point, with a hemisphere on top. Marked: the ${marks.diameter ? 'diameter' : 'radius'}, ${marks.wide}; the height of the cone, ${marks.tall}.`))
}

/** A lying cylinder with a hemisphere at each end. */
export function capsuleFigure(r: number, l: number, marks: { wide: string; diameter?: boolean; long: string }): PartsFigure {
  const k = scaleFor(l + 2 * r, 2 * r, { wide: 270, tall: 120 })
  const [ry, half] = [r * k, (l * k) / 2]
  const s = sheet(Math.ceil(2 * ry + 48))
  const y = 14 + ry
  const [left, right] = [MID - half, MID + half]
  line(s, [left, y - ry], [right, y - ry], 'edge')
  line(s, [left, y + ry], [right, y + ry], 'measure')
  curve(s, arc([left, y], ry, ry, 90, 270), 'edge')
  curve(s, arc([right, y], ry, ry, -90, 90), 'edge')
  // The two circles where the pieces meet, their near halves on the right.
  for (const x of [left, right]) {
    curve(s, arc([x, y], ry * FLAT, ry, -90, 90), 'edge')
    curve(s, arc([x, y], ry * FLAT, ry, 90, 270), 'hidden')
  }
  const from: XY = marks.diameter ? [left, y + ry] : [left, y]
  line(s, from, [left, y - ry], 'hiddenMeasure')
  if (!marks.diameter) dot(s, [left, y])
  beside(s, marks.wide, from, [left, y - ry])
  across(s, marks.long, [MID, y + ry], y + ry, 1)
  return finish(s, inches(`A lying cylinder with a hemisphere at each end. Marked: the ${marks.diameter ? 'diameter' : 'radius'}, ${marks.wide}; the length of the cylinder, ${marks.long}.`))
}

/** Where the back of an oblique box goes: right and up. */
const BACK: XY = [0.42, -0.3]

/** A box seen from the front, `c` the lower left corner of its front face; returns the far shift. */
function box(s: Sheet, [x, y]: XY, w: number, h: number, depth: number, looks: { w?: 'measure'; h?: 'measure'; depth?: 'measure' } = {}): XY {
  const [dx, dy] = [BACK[0] * depth, BACK[1] * depth]
  line(s, [x, y], [x + w, y], looks.w ?? 'edge')
  line(s, [x, y], [x, y - h], looks.h ?? 'edge')
  line(s, [x + w, y], [x + w, y - h], 'edge')
  line(s, [x, y - h], [x + w, y - h], 'edge')
  line(s, [x + w, y], [x + w + dx, y + dy], looks.depth ?? 'edge')
  line(s, [x + w, y - h], [x + w + dx, y - h + dy], 'edge')
  line(s, [x, y - h], [x + dx, y - h + dy], 'edge')
  line(s, [x + dx, y - h + dy], [x + w + dx, y - h + dy], 'edge')
  line(s, [x + w + dx, y + dy], [x + w + dx, y - h + dy], 'edge')
  line(s, [x, y], [x + dx, y + dy], 'hidden')
  line(s, [x + dx, y + dy], [x + w + dx, y + dy], 'hidden')
  line(s, [x + dx, y + dy], [x + dx, y - h + dy], 'hidden')
  return [dx, dy]
}

/** A block with a round hole through its front face. */
export function drilledFigure(l: number, w: number, t: number, r: number, marks: { l: string; w: string; t: string; wide: string; diameter?: boolean }): PartsFigure {
  const k = scaleFor(l + BACK[0] * t, w - BACK[1] * t, { wide: 210, tall: 150 })
  const depth = t * k
  const s = sheet(Math.ceil(w * k - BACK[1] * depth + 74))
  const x = (WIDTH - (l * k + BACK[0] * depth)) / 2
  const y = s.height - 36
  const [dx, dy] = box(s, [x, y], l * k, w * k, depth, { w: 'measure', h: 'measure', depth: 'measure' })
  const c: XY = [x + (l * k) / 2, y - (w * k) / 2]
  const q = r * k
  curve(s, arc(c, q, q, 0, 360), 'edge')
  // The far rim, and the two lines of the bore that touch both circles.
  curve(s, arc([c[0] + dx, c[1] + dy], q, q, 0, 360), 'hidden')
  const long = Math.hypot(dx, dy)
  for (const side of [1, -1]) {
    const [nx, ny] = [(-dy / long) * q * side, (dx / long) * q * side]
    line(s, [c[0] + nx, c[1] + ny], [c[0] + nx + dx, c[1] + ny + dy], 'hidden')
  }
  line(s, marks.diameter ? [c[0] - q, c[1]] : c, [c[0] + q, c[1]], 'measure')
  if (!marks.diameter) dot(s, c)
  // The hole is full of lines, so its measure is named above the block.
  s.labels.push({
    text: marks.wide,
    size: 14,
    ink: 'ink',
    spots: (_hw, hh) => [0.5, 0.35, 0.2].map((t0, i) => ({ x: x + l * k * t0, y: y - w * k + dy - 9 - hh, cost: i, from: [c[0] + q * (marks.diameter ? -0.4 : 0.35), c[1]] as XY })),
  })
  across(s, marks.l, [x + (l * k) / 2, y], y, 1)
  s.labels.push({ text: marks.w, size: 14, ink: 'ink', spots: (hw) => [{ x: x - hw - 7, y: y - (w * k) / 2, cost: 0 }] })
  s.labels.push({ text: marks.t, size: 14, ink: 'ink', spots: (hw, hh) => [{ x: x + l * k + dx / 2 + hw + 6, y: y + dy / 2 + hh + 4, cost: 0 }] })
  return finish(s, inches(`A rectangular block, ${marks.l} by ${marks.w} by ${marks.t}, with a round hole drilled through it from the front to the back. The ${marks.diameter ? 'diameter' : 'radius'} of the hole is ${marks.wide}.`))
}

/** Balls stacked in a cylinder that they just fit. */
export function ballFigure(balls: number, marks: { wide: string; diameter?: boolean }): PartsFigure {
  const r = [0, 62, 44, 32][balls]!
  const tall = 2 * r * balls
  const s = sheet(Math.ceil(tall + 2 * r * FLAT + 42))
  const c: XY = [MID, s.height - r * FLAT - 8]
  cylinder(s, c, r, tall, {})
  for (let i = 0; i < balls; i++) curve(s, arc([MID, c[1] - r * (2 * i + 1)], r, r, 0, 360), 'edge')
  const m: XY = [MID, c[1] - tall + r]
  line(s, marks.diameter ? [m[0] - r, m[1]] : m, [m[0] + r, m[1]], 'hiddenMeasure')
  if (!marks.diameter) dot(s, m)
  s.labels.push({ text: marks.wide, size: 14, ink: 'ink', spots: (hw) => [{ x: MID + r + 22 + hw, y: m[1] + 14, cost: 0, from: [MID + r * 0.6, m[1]] }] })
  return finish(s, inches(`${['', 'One ball', 'Two balls, one on top of the other,', 'Three balls, stacked on top of each other,'][balls]} in a cylinder that fits exactly. Marked: the ${marks.diameter ? 'diameter' : 'radius'} of a ball, ${marks.wide}.`))
}

// --- two similar solids -----------------------------------------------------------------------------------------------

export type Kind = 'cylinder' | 'cone' | 'sphere' | 'pyramid' | 'prism'

/** A square pyramid seen from the front and a little from the side; `c` is the middle of its base, `b` half its base edge. */
function pyramid(s: Sheet, c: XY, b: number, h: number, marks: Marks): void {
  const [ex, ey] = [b * 0.42, b * 0.3]
  const [fl, fr, br, bl]: XY[] = [[c[0] - b - ex, c[1] + ey], [c[0] + b - ex, c[1] + ey], [c[0] + b + ex, c[1] - ey], [c[0] - b + ex, c[1] - ey]]
  const apex: XY = [c[0], c[1] - h]
  line(s, fl!, fr!, marks.wide ? 'measure' : 'edge')
  line(s, fr!, br!, 'edge')
  line(s, br!, bl!, 'hidden')
  line(s, bl!, fl!, 'hidden')
  for (const p of [fl!, fr!, br!]) line(s, apex, p, 'edge')
  line(s, apex, bl!, 'hidden')
  if (marks.tall) {
    line(s, apex, c, 'hiddenMeasure')
    // Outside on the left, with a thin line to the dashed height.
    s.labels.push({ text: marks.tall, size: 14, ink: 'ink', spots: (hw) => [0.42, 0.34, 0.5, 0.26].map((t, i) => ({ x: c[0] - (b + ex) * (t + 0.12) - hw - 10, y: apex[1] + h * t, cost: i, from: [c[0], apex[1] + h * t] as XY })) })
  }
  if (marks.wide) across(s, marks.wide, [c[0] - ex, c[1] + ey], c[1] + ey, 1)
}

const NAMES: Record<Kind, string> = { cylinder: 'cylinders', cone: 'cones', sphere: 'spheres', pyramid: 'square pyramids', prism: 'rectangular prisms' }

/**
 * Two similar solids side by side, the smaller one on the left, `ratio` its size over the size of the other. `slim` is the
 * radius (or half the base edge) over the height.
 */
export function pairFigure(kind: Kind, ratio: number, slim: number, small: Marks, large: Marks): PartsFigure {
  // Below a quarter the small one could not carry its label; the problem says then that the figure is not to scale.
  const f = Math.max(ratio, 0.28)
  const drop = kind === 'sphere' ? 0 : slim * FLAT
  const spread = kind === 'pyramid' ? 2.84 * slim : kind === 'prism' ? 2 * slim * (1 + BACK[0] * 0.8) : 2 * slim
  const [wide, high] = kind === 'sphere' ? [2, 2] : [spread, 1 + 2 * drop]
  const k = Math.min(118 / wide, 140 / high)
  const s = sheet(Math.ceil(high * k + 66))
  const floor = s.height - 40
  const size = (g: number): number => wide * k * g
  const gap = 58
  const free = WIDTH - size(f) - size(1) - gap
  const centers: [number, number] = [free / 2 + size(f) / 2, WIDTH - free / 2 - size(1) / 2]
  ;([[f, centers[0], small], [1, centers[1], large]] as const).forEach(([g, x, marks]) => {
    const u = k * g
    if (kind === 'sphere') sphere(s, [x, floor - u], u, marks)
    else if (kind === 'prism') {
      const w = 2 * slim * u
      box(s, [x - size(g) / 2, floor], w, u, w * 0.8, { h: marks.tall ? 'measure' : undefined, w: marks.wide ? 'measure' : undefined })
      if (marks.tall) s.labels.push({ text: marks.tall, size: 14, ink: 'ink', spots: (hw) => [{ x: x - size(g) / 2 - hw - 6, y: floor - u / 2, cost: 0 }] })
      if (marks.wide) across(s, marks.wide, [x - size(g) / 2 + w / 2, floor], floor, 1)
    } else {
      const c: XY = [x, floor - (kind === 'pyramid' ? slim * u * 0.3 : slim * u * FLAT)]
      if (kind === 'cylinder') cylinder(s, c, slim * u, u, marks)
      else if (kind === 'cone') cone(s, c, slim * u, u, marks)
      else pyramid(s, c, slim * u, u, marks)
    }
  })
  const edge = kind === 'pyramid' || kind === 'prism'
  const say = (m: Marks): string => inches(m.wide ? `${edge ? 'base edge' : m.diameter ? 'diameter' : 'radius'} ${m.wide}` : m.slant ? `slant height ${m.slant}` : `height ${m.tall}`)
  return finish(s, `Two similar ${NAMES[kind]} side by side. The smaller one: ${say(small)}. The larger one: ${say(large)}.`)
}

/** A cone or a pyramid cut by a plane parallel to its base, with the two heights measured from the point. */
export function cutFigure(kind: 'cone' | 'pyramid', part: number, slim: number, small: string, whole: string): PartsFigure {
  const tall = Math.min(170, 170 / (2 * slim * (kind === 'pyramid' ? 1.42 : 1)))
  const wide = slim * tall
  const s = sheet(Math.ceil(tall + wide * 0.3 + 26))
  const top: XY = [MID, 14]
  const c: XY = [MID, 14 + tall]
  if (kind === 'cone') {
    cone(s, c, wide, tall, {})
    disc(s, [MID, 14 + tall * part], wide * part)
  } else {
    pyramid(s, c, wide, tall, {})
    const m: XY = [MID, 14 + tall * part]
    const [b, ex, ey] = [wide * part, wide * part * 0.42, wide * part * 0.3]
    const at: XY[] = [[m[0] - b - ex, m[1] + ey], [m[0] + b - ex, m[1] + ey], [m[0] + b + ex, m[1] - ey], [m[0] - b + ex, m[1] - ey]]
    line(s, at[0]!, at[1]!, 'edge')
    line(s, at[1]!, at[2]!, 'edge')
    line(s, at[2]!, at[3]!, 'hidden')
    line(s, at[3]!, at[0]!, 'hidden')
  }
  // Measuring lines beside the solid, one on each side, from the level of the point down.
  const reach = wide * (kind === 'pyramid' ? 1.42 : 1) + 20
  const measure = (x: number, y: number, text: string, side: 1 | -1): void => {
    line(s, [x, top[1]], [x, y], 'measure')
    for (const end of [top[1], y]) line(s, [x - 5, end], [x + 5, end], 'measure')
    s.labels.push({ text, size: 14, ink: 'ink', spots: (hw) => [{ x: x + side * (hw + 7), y: (top[1] + y) / 2, cost: 0 }] })
  }
  measure(MID - reach, top[1] + tall * part, small, -1)
  measure(MID + reach, c[1], whole, 1)
  return finish(s, inches(`A ${kind === 'cone' ? 'cone' : 'square pyramid'} cut by a plane parallel to its base. The height of the small ${kind} on top is ${small}, and the height of the whole ${kind} is ${whole}.`))
}
