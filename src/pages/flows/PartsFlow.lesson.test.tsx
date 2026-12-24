// @vitest-environment jsdom
/**
 * A whole lesson, from its description to the screen: `defineLesson` is all it takes to get a module, a mistake in the
 * catalog, a monster and a playable problem. The lesson exists only in this test.
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { speciesById, speciesOf, variantIndex } from '@/components/monsters/species'
import { generateProblem, getModule } from '@/content'
import { defineLesson } from '@/content/parts/define'
import type { PartsAnswer } from '@/content/parts/types'
import { ERROR_PATTERNS } from '@/engine'
import { problemPath } from '@/problem/url'
import type { ErrorPatternId, ModuleId } from '@/shared/types'
import { resetStoreForTests, useStore } from '@/store'
import ProblemPage from '../Problem'

const ID = 'testLesson' as ModuleId
const SLIP = 'tst_added' as ErrorPatternId
const SPECIES = speciesOf('no_sign_flip')!.id
const variantsBefore = [...speciesById(SPECIES)!.variants]

defineLesson({
  id: ID,
  title: 'Rectangles',
  blurb: 'Only for this test.',
  order: 9998,
  cards: [
    { id: 'tst.area', title: 'Area card', body: 'The area is the length times the width.' },
    { id: 'tst.around', title: 'Around card', body: 'Adding the sides measures the way around, not the inside.' },
  ],
  mistakes: {
    [SLIP]: { title: 'Adding sides', lesson: 'Multiply the sides for the area.', example: 'l + w ✗ → l · w', species: SPECIES, card: 'tst.around' },
  },
  templates: [
    {
      id: 'tst.area',
      title: 'Area',
      description: 'Area of a rectangle.',
      draw: (rng) => {
        const l = rng.int(11, 29)
        const w = rng.int(5, 9)
        return {
          title: 'Area of a rectangle',
          prompt: `A rectangle is $${l}$ cm long and $${w}$ cm wide. Find its area.`,
          parts: [
            {
              id: 'a',
              kind: 'exact',
              label: 'Area',
              answer: String(l * w),
              unit: 'cm²',
              hint: 'Type a whole number.',
              nudge: 'How many unit squares fill it?',
              ruleCard: 'tst.area',
              reveal: [`$${l} \\cdot ${w} = ${l * w}$ cm²`],
              wrongNote: 'Look at how the two sides fill the inside.',
              traps: [{ id: SLIP, answer: String(l + w), witness: 'You added the two sides.' }],
            },
          ],
        }
      },
    },
  ],
})

function play(seed: number): PartsAnswer {
  const p = generateProblem(ID, 'tst.area', seed)
  if (p.answer.type !== 'parts') throw new Error('expected a parts problem')
  render(
    <MemoryRouter initialEntries={[problemPath(ID, 'tst.area', seed)]}>
      <Routes>
        <Route path="/p/:moduleId/:templateId/:seed" element={<ProblemPage />} />
      </Routes>
    </MemoryRouter>,
  )
  return p.answer
}

beforeEach(() => {
  resetStoreForTests()
})

describe('a lesson described in one place', () => {
  it('is a module, and its mistake is in the catalog and at the end of its species', () => {
    expect(getModule(ID)).toMatchObject({ title: 'Rectangles', templates: [{ id: 'tst.area' }] })
    expect(ERROR_PATTERNS[SLIP].title).toBe('Adding sides')
    expect(speciesOf(SLIP)?.id).toBe(SPECIES)
    // Every monster that was there keeps its place, and so its looks.
    expect(speciesById(SPECIES)!.variants.slice(0, variantsBefore.length)).toEqual(variantsBefore)
    expect(variantIndex(SLIP)).toBe(variantsBefore.length)
  })

  it('plays: the slip is named in the lesson’s words, its own rule card opens, and the right answer finishes', () => {
    const a = play(3)
    const input = screen.getByRole('textbox', { name: 'Area' })
    fireEvent.change(input, { target: { value: a.trapAnswer! } })
    fireEvent.click(screen.getByRole('button', { name: 'Check Area' }))
    const alert = screen.getByRole('alert')
    expect(alert.textContent).toContain('Adding sides')
    expect(alert.textContent).toContain('You added the two sides.')
    const answer = a.parts[0]!.answer as string
    expect(alert.textContent).not.toContain(answer)

    // The slip brings its own card into the hints, ahead of the part's.
    const ruleHint = () => [...document.querySelectorAll('p')].filter((p) => p.textContent === 'Rule').map((p) => p.parentElement!.textContent)
    fireEvent.click(screen.getAllByRole('button', { name: 'Nudge me' })[0]!)
    fireEvent.click(screen.getAllByRole('button', { name: 'Show the rule' })[0]!)
    expect(ruleHint()[0]).toMatch(/^RuleAround card/)

    fireEvent.change(input, { target: { value: `${answer} cm²` } })
    fireEvent.click(screen.getByRole('button', { name: 'Check Area' }))
    expect(screen.getByRole('heading', { name: 'The answer, worked out' })).toBeTruthy()
    expect(document.querySelector('[data-part-entry="a"]')!.textContent).toContain('cm²')
    expect(useStore.getState().events.some((e) => e.t === 'final_answer' && e.pattern === SLIP)).toBe(true)
  })
})
