// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import { hasModule } from '@/content/registry'
import { MathLines } from './MathText'
import { WorkedColumn } from './WorkedColumn'
import { WorkedExample } from './WorkedExample'

// Small captions are printed in capitals ("RULE", "LINE 2"). A name from the problem must never be: F(−1) is another function
// than f(−1), COS Θ and M∠ABC are not how it is written, and CO is not Co.
afterEach(cleanup)

const FIXED = /^(Similar problem · not your numbers|start|line \d+)$/

const capitals = (root: HTMLElement) =>
  [...root.querySelectorAll('[class*="uppercase"]')].map((e) => (e.textContent ?? '').trim())

describe('captions in capitals', () => {
  const types = [
    ['composition', 'comp.value'],
    ['piecewiseRate', 'pw.graph'],
    ['rightTriangle', 'rt.ratios'],
    ['geoAngles', 'ga.addition'],
    ['polyDivision', 'sd.value'],
    ['inverses', 'inv.linear'],
    ['netIonic', 'ni.soluble'],
    ['inequalities', 'ineq.distribute'],
  ] as const
  // The store app has no chemistry.
  it.each(types.filter(([moduleId]) => hasModule(moduleId)))('a worked example of %s/%s prints its title and labels as they are written', (moduleId, templateId) => {
    const { container } = render(<WorkedExample instance={generateProblem(moduleId, templateId, 7)} />)
    expect(container.querySelector('[data-worked-example]')).toBeTruthy()
    const texts = capitals(container)
    expect(texts.length).toBeGreaterThan(0)
    for (const text of texts) expect(text).toMatch(FIXED)
  })

  it('the worked lines of one part keep the part’s own name', () => {
    const own = render(<MathLines lines={['cos θ = 3/5']} title="cos θ" asWritten />)
    expect(capitals(own.container)).toEqual([])
    const fixed = render(<MathLines lines={['cos θ = 3/5']} title="How it works out" />)
    expect(capitals(fixed.container)).toEqual(['How it works out'])
  })

  it('a start line named f(x) keeps its small letters', () => {
    const named = render(<WorkedColumn start="x^2 + 4x" steps={[]} startLabel="f(x)" />)
    expect(capitals(named.container)).toEqual([])
    const plain = render(<WorkedColumn start="x^2 + 4x" steps={[]} />)
    expect(capitals(plain.container)).toEqual(['start'])
  })
})
