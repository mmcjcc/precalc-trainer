// @vitest-environment jsdom
/** A rule card with more than one example: each one is a piece of its own, and nothing runs together. */
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ERROR_PATTERNS } from '@/engine/matchers/catalog'
import { RuleCardView } from './HintPanel'

const lines = (example: string) => {
  const { container } = render(<RuleCardView card={{ id: 'c', title: 'Card', body: 'What it says.', example }} />)
  const p = container.querySelector('p:last-child')!
  return { all: p.textContent, pieces: [...p.children].filter((e) => e.tagName === 'SPAN').map((e) => e.textContent!.trim()) }
}

describe('the example on a rule card', () => {
  it('two examples stand apart', () => {
    const { all, pieces } = lines('(3/5)y <= 6  →  y <= 10        -(3/5)y <= 6  →  y >= -10')
    expect(pieces).toHaveLength(2)
    expect(pieces[0]).toMatch(/^\(3\/5\)y ≤ 6\s+→\s+y ≤ 10$/)
    expect(pieces[1]).toMatch(/^[-−]\(3\/5\)y ≤ 6\s+→\s+y ≥ −10$/)
    expect(all).toMatch(/10 [-−]\(3/)
  })

  it('one example is a plain line, with whatever single or double spaces it has', () => {
    const { all, pieces } = lines('3x - 2 <= 7  →  3x <= 9')
    expect(pieces).toEqual([])
    expect(all).toMatch(/→/)
  })

  /** A mistake's example is drawn as one chain, wrong ✗ → right. */
  it('a named mistake has one example, not two in a row', () => {
    expect(Object.values(ERROR_PATTERNS).filter((p) => /\S\s{3,}\S/.test(p.example)).map((p) => p.id)).toEqual([])
  })
})
