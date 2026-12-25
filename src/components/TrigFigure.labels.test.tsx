// @vitest-environment jsdom
/**
 * The labels of the angle figures keep clear of the terminal side, the arcs, the axes, the circle and each other, before
 * and after she has answered (then the reference angle is drawn as well).
 */
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { circleFigure, pointFigure, sectorFigure } from '@/content/modules/trig/figure'
import type { TrigFigureSpec } from '@/content/types'
import { TrigFigure } from './TrigFigure'
import { AXES, boxAround, inkHalf, labelHalfSize, polar } from './trigLabels'
import { segHitsBox, type Box, type Seg } from './trigTriangle'

const num = (e: Element, attr: string) => Number(e.getAttribute(attr))
const chain = (d: string): Seg[] => {
  const p = [...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]) }))
  return p.slice(1).map((b, i) => ({ a: p[i]!, b }))
}

/** What is in the way of what in a figure, in words. */
function clashes(spec: TrigFigureSpec, shown: boolean): string[] {
  const { container, unmount } = render(<TrigFigure spec={spec} showReference={shown} done={shown} />)
  const out: string[] = []
  const side = [...container.querySelectorAll('[data-trig=terminal], [data-trig=drop], [data-trig=radius]')].map((l) => ({ name: l.getAttribute('data-trig')!, segs: [{ a: { x: num(l, 'x1'), y: num(l, 'y1') }, b: { x: num(l, 'x2'), y: num(l, 'y2') } }] }))
  const arc = container.querySelector('[data-trig=angle-arc], [data-trig=spiral]')
  const lines: { name: string; segs: readonly Seg[] }[] = [...side, { name: 'arc', segs: arc ? chain((arc.matches('path') ? arc : arc.querySelector('path'))!.getAttribute('d')!) : [] }]
  if (spec.kind !== 'sector') lines.push({ name: 'axis', segs: AXES })
  if (shown && spec.reference) {
    const c = ((spec.deg % 360) + 360) % 360
    const x = c < 90 ? 0 : c < 270 ? 180 : 360
    lines.push({ name: 'reference arc', segs: Array.from({ length: 12 }, (_, i) => ({ a: polar(x + ((c - x) * i) / 12, 50), b: polar(x + ((c - x) * (i + 1)) / 12, 50) })) })
  }
  const placed: { text: string; box: Box }[] = []
  for (const t of container.querySelectorAll('text')) {
    const text = t.textContent!
    const at = { x: num(t, 'x'), y: num(t, 'y') }
    const half = t.getAttribute('data-trig') === 'point-label' ? labelHalfSize(text) : inkHalf(text, num(t, 'font-size'))
    const box = boxAround(at, half)
    // The names x and y stand beside their axes.
    if (t.getAttribute('data-trig')) for (const l of lines) if (l.segs.some((s) => segHitsBox(s, box))) out.push(`${spec.label} ${spec.deg}: "${text}" on the ${l.name}`)
    if (box.l < 0 || box.t < 0 || box.r > 320 || box.b > 320) out.push(`${spec.label} ${spec.deg}: "${text}" off the figure`)
    for (const p of placed) if (p.box.l < box.r && box.l < p.box.r && p.box.t < box.b && box.t < p.box.b) out.push(`${spec.label} ${spec.deg}: "${text}" over "${p.text}"`)
    placed.push({ text, box })
  }
  unmount()
  return out
}

const minus = (n: number) => String(n).replace('-', '−')
const referenceOf = (deg: number) => {
  const c = ((deg % 360) + 360) % 360
  return Math.min(c, Math.abs(180 - c), 360 - c)
}

describe('labels of the angle figures', () => {
  it('an angle in degrees or radians, from two turns back to three turns on, with and without its reference angle', () => {
    const out: string[] = []
    for (let deg = -720; deg <= 1080; deg += 5) {
      if (deg % 90 === 0) continue
      const ref = referenceOf(deg)
      out.push(...clashes(circleFigure(deg, `${minus(deg)}°`, { deg: ref, label: `${ref}°` }), true), ...clashes(circleFigure(deg, `${minus(deg)}π/180`), false))
    }
    expect(out).toEqual([])
  })

  it('quarter turns, where the terminal side lies on an axis', () => {
    const out: string[] = []
    for (const deg of [-450, -360, -270, -180, -90, 90, 180, 270, 360, 450, 540]) out.push(...clashes(circleFigure(deg, `${minus(deg)}°`), false))
    expect(out).toEqual([])
  })

  it('a point on the terminal side: its coordinates, θ and r', () => {
    const coords = [-24, -15, -8, -4, -1, 1, 3, 7, 12, 24]
    const out = coords.flatMap((x) => coords.flatMap((y) => clashes(pointFigure(x, y, `(${minus(x)}, ${minus(y)})`), false)))
    expect(out).toEqual([])
  })

  it('a central angle, however narrow', () => {
    const out: string[] = []
    for (let deg = 10; deg <= 330; deg += 5) out.push(...clashes(sectorFigure(deg, `${deg}°`, '24 in', 'arc'), false))
    expect(out).toEqual([])
  })
})
