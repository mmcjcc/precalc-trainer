/** Reflections in horizontal and vertical lines, and the grid they are drawn on. */
import { inBrackets, pretty, sum } from '@/content/parts/format'
import type { PartsFigure, PartTrap } from '@/content/parts/types'
import type { PlotItem } from '@/shared/plot'

export type XY = readonly [number, number]

/** x = at (vertical) or y = at (horizontal). At 0 it is an axis, and is called by that name. */
export interface Mirror {
  of: 'x' | 'y'
  at: number
}

const index = (m: Mirror): 0 | 1 => (m.of === 'x' ? 0 : 1)
const withCoordinate = (p: XY, i: 0 | 1, v: number): XY => (i === 0 ? [v, p[1]] : [p[0], v])
export const other = (m: Mirror): Mirror => ({ of: m.of === 'x' ? 'y' : 'x', at: m.at })

export const reflect = (p: XY, m: Mirror): XY => withCoordinate(p, index(m), 2 * m.at - p[index(m)] + 0)
export const slide = (p: XY, along: 'x' | 'y', by: number): XY => (along === 'x' ? [p[0] + by, p[1]] : [p[0], p[1] + by])
export const across = (p: XY, m: Mirror): number => p[index(m)]
export const same = (p: XY, q: XY): boolean => p[0] === q[0] && p[1] === q[1]
export const onGrid = (p: XY): boolean => p.every((v) => Math.abs(v) <= 10)

export const typed = (p: XY): string => `(${p[0]}, ${p[1]})`
export const pointTex = (p: XY): string => `(${p[0]},\\ ${p[1]})`

/** "the line $x = 2$", "the $y$-axis". */
export const mirrorWords = (m: Mirror): string => (m.at === 0 ? `the $${m.of === 'x' ? 'y' : 'x'}$-axis` : `the line $${m.of} = ${m.at}$`)

/** The work of one reflection: "the new x is 2 · 5 − 3 = 7". */
export function reflectWork(p: XY, m: Mirror, name: string): string {
  const old = across(p, m)
  const image = reflect(p, m)
  const kept = m.of === 'x' ? 'y' : 'x'
  const keeps = `$${kept}$ stays $${p[1 - index(m)]}$`
  if (m.at === 0) return `Across ${mirrorWords(m)}, $${m.of}$ changes its sign and ${keeps}: $${name}${pointTex(image)}$.`
  return `Across ${mirrorWords(m)}, the new $${m.of}$ is $2 \\cdot ${inBrackets(m.at)} - ${inBrackets(old)} = ${across(image, m)}$, and ${keeps}: $${name}${pointTex(image)}$.`
}

export const FROM_ORIGIN = 'You changed a sign, which reflects the point across an axis. This line is not an axis, so measure from the line.'
export function otherAxis(m: Mirror): string {
  if (m.at === 0) return `You reflected across the ${m.of}-axis. Look again at which axis the problem names.`
  return `You reflected across ${pretty(`${other(m).of} = ${m.at}`)}. Look again at whether the line is horizontal or vertical.`
}

/** What a single reflection goes wrong by. */
export const mirrorSlips = (p: XY, m: Mirror): (PartTrap | false)[] => [
  m.at !== 0 && across(p, m) !== 0 && { id: 'geo_reflect_from_origin', answer: typed(reflect(p, { of: m.of, at: 0 })), witness: FROM_ORIGIN },
  { id: 'geo_reflect_other_axis', answer: typed(reflect(p, other(m))), witness: otherAxis(m) },
]

/** The whole grid from −10 to 10 on every seed, so its edges say nothing about where an image lands. */
export function grid(points: readonly { name: string; at: XY }[], mirrors: readonly Mirror[], ariaLabel: string): PartsFigure {
  const items: PlotItem[] = [
    ...mirrors.map((m, i): PlotItem => ({
      kind: 'line',
      through: m.of === 'x' ? [m.at, 0] : [0, m.at],
      slope: m.of === 'x' ? 'vertical' : 0,
      color: i === 0 ? 'coral' : 'teal',
      ...(m.at === 0 ? {} : { label: pretty(`${m.of} = ${m.at}`) }),
    })),
    ...points.map(({ name, at }): PlotItem => ({ kind: 'point', at, label: name })),
  ]
  return { kind: 'plot', spec: { x: [-10, 10], y: [-10, 10], step: { x: 1, y: 1 }, items, ariaLabel } }
}

/** "(x, y) → (x + 4, y)" in KaTeX. */
export function ruleTex(along: 'x' | 'y', by: number): string {
  const moved = sum([[1, along], [by, '']])
  return `(x,\\ y) \\to (${along === 'x' ? moved : 'x'},\\ ${along === 'y' ? moved : 'y'})`
}

export const POINTS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'J', 'K', 'P', 'Q', 'R', 'S', 'T'] as const
