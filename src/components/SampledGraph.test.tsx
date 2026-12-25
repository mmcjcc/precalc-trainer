// @vitest-environment jsdom
/** A graph she has to read from has a grid and numbers on both axes, and nothing is printed over anything else. */
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import type { GraphSpec } from '@/shared/types'
import { axisScale, SampledGraph } from './SampledGraph'
import { textWidth } from './trigGraphLayout'

const specOf = (moduleId: Parameters<typeof generateProblem>[0], templateId: string, seed: number): GraphSpec => {
  const p = generateProblem(moduleId, templateId, seed)
  const a = p.answer as { sketch?: GraphSpec }
  return a.sketch ?? p.graph
}

interface Printed {
  text: string
  l: number
  r: number
  t: number
  b: number
}

function draw(spec: GraphSpec) {
  const { container, unmount } = render(<SampledGraph spec={spec} />)
  const texts: Printed[] = [...container.querySelectorAll('text')].map((e) => {
    const n = (k: string) => Number(e.getAttribute(k))
    const w = textWidth(e.textContent!, n('font-size'))
    const l = n('x') - (e.getAttribute('text-anchor') === 'middle' ? w / 2 : e.getAttribute('text-anchor') === 'end' ? w : 0)
    return { text: e.textContent!, l, r: l + w, t: n('y') - n('font-size') * 0.75, b: n('y') }
  })
  const numbers = (axis: string) => [...container.querySelectorAll(`[data-tick=${axis}]`)].map((e) => Number(e.textContent!.replace('−', '-')))
  const out = { texts, x: numbers('x'), y: numbers('y'), lines: container.querySelectorAll('line').length }
  unmount()
  return out
}

describe('the scale of a sampled graph', () => {
  it('puts a line at every unit and numbers as close as they fit', () => {
    expect(axisScale(-5, 5, 378, 30)).toEqual({ lines: [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5], numbers: [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5] })
    expect(axisScale(-11, 11, 378, 30).numbers).toEqual([-10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10])
    expect(axisScale(-11, 11, 378, 30).lines).toHaveLength(23)
    // Too tall for single units: a line at each number.
    expect(axisScale(-3, 37, 300, 20)).toEqual({ lines: [0, 5, 10, 15, 20, 25, 30, 35], numbers: [0, 5, 10, 15, 20, 25, 30, 35] })
  })

  it.each([
    ['functionOps', 'ops.graph'],
    ['piecewiseRate', 'pw.graph'],
    ['piecewiseRate', 'pw.write'],
    ['graphFeatures', 'gf.features'],
  ] as const)('%s %s: numbers on both axes, a line at every unit, no text over another', (moduleId, templateId) => {
    for (let seed = 0; seed < 120; seed++) {
      const spec = specOf(moduleId, templateId, seed)
      const { texts, x, y, lines } = draw(spec)
      const units = (d: readonly [number, number]) => Math.floor(d[1]) - Math.ceil(d[0]) + 1
      expect(lines, `${templateId} ${seed}`).toBeGreaterThanOrEqual(units(spec.xDomain!) + units(spec.yDomain!))
      expect(x.length, `${templateId} ${seed}: numbers along x`).toBeGreaterThanOrEqual(4)
      expect(y.length, `${templateId} ${seed}: numbers along y`).toBeGreaterThanOrEqual(4)
      for (const [i, p] of texts.entries()) {
        expect(p.l >= 0 && p.r <= 440 && p.t >= 0 && p.b <= 360, `${templateId} ${seed}: "${p.text}" inside the picture`).toBe(true)
        for (const q of texts.slice(i + 1)) expect(p.l < q.r && q.l < p.r && p.t < q.b && q.t < p.b, `${templateId} ${seed}: "${p.text}" over "${q.text}"`).toBe(false)
      }
    }
  })
})
