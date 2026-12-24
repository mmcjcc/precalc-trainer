/** The SAT geometry figures as drawn: every angle label and letter in the picture, clear of the lines and of one another. */
import { describe, expect, it } from 'vitest'
import { geoFigureLayout } from '@/components/GeoFigure'
import circles from '@/content/sat/items/math/geo.circles.items'
import lines from '@/content/sat/items/math/geo.lines-angles-triangles.items'
import trig from '@/content/sat/items/math/geo.right-triangles-trig.items'
import { figureOf, itemsOf } from '@/content/sat/items/math/geometry.testkit'
import type { GeoFigureSpec } from '@/shared/types'

const STEPS = Array.from({ length: 101 }, (_, k) => k / 100)

function layoutProblems(spec: GeoFigureSpec): string[] {
  const { width, height, strokes, labels } = geoFigureLayout(spec)
  const out: string[] = []
  labels.forEach((a, i) => {
    const inside = (x: number, y: number) => x > a.l && x < a.r && y > a.t && y < a.b
    if (a.l < 0 || a.t < 0 || a.r > width || a.b > height) out.push(`${a.text} leaves the figure`)
    if (strokes.some(([x1, y1, x2, y2]) => STEPS.some((t) => inside(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)))) out.push(`${a.text} sits on a line`)
    for (const b of labels.slice(i + 1)) if (a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b) out.push(`${a.text} covers ${b.text}`)
  })
  return out
}

const FIGURES = [
  [lines, ['st.la-parallel', 'st.la-exterior', 'st.la-similar', 'st.la-isosceles', 'st.la-area']],
  [trig, ['st.rt-ratio', 'st.rt-equilateral']],
  [circles, ['st.ci-arc', 'st.ci-sector']],
] as const

describe('SAT geometry figures', () => {
  for (const [def, ids] of FIGURES) {
    for (const id of ids) {
      it(`${id}: no label sits on a line, on another label or outside the picture`, { timeout: 60_000 }, () => {
        const seen = new Map<string, string>()
        for (const item of itemsOf(def, id, 200)) for (const p of layoutProblems(figureOf(item))) seen.set(p.replace(/\d+/g, '#'), `${p}: ${item.ref}`)
        expect([...seen.values()]).toEqual([])
      })
    }
  }
})
