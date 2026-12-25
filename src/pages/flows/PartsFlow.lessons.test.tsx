// @vitest-environment jsdom
/**
 * Every problem type of every parts-kit lesson, played once on the real screen: its promised slip is named, she puts it
 * right, leaves halfway and comes back to the same place, and finishes. A new lesson is in here by itself.
 */
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { readMath } from '@/components/powers'
import { generateProblem, MODULES } from '@/content'
import { lessonOf } from '@/content/parts/define'
import { answerEntries, trapEntries } from '@/content/parts/grade'
import { ERROR_PATTERNS } from '@/engine'
import { answerWords, entryWords } from '@/problem/parts'
import { problemPath } from '@/problem/url'
import type { ModuleId } from '@/shared/types'
import { resetStoreForTests, useStore } from '@/store'
import ProblemPage from '../Problem'
import { check, enter } from './parts/testScreen'

const TYPES = MODULES.flatMap((m) => m.templates.filter((t) => lessonOf(t.id)).map((t) => [t.id, m.id] as const))

function open(moduleId: ModuleId, templateId: string, seed: number): void {
  render(
    <MemoryRouter initialEntries={[problemPath(moduleId, templateId, seed)]}>
      <Routes>
        <Route path="/p/:moduleId/:templateId/:seed" element={<ProblemPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => resetStoreForTests())

describe('the lessons on the screen', () => {
  it('there are some', () => {
    expect(TYPES.length).toBeGreaterThan(0)
  })

  it.each(TYPES)('%s plays from a named slip to the end, with a reload on the way', (templateId, moduleId) => {
    const seed = 11
    const { answer } = generateProblem(moduleId, templateId, seed)
    if (answer.type !== 'parts') throw new Error('expected a parts problem')
    open(moduleId, templateId, seed)
    answer.parts.forEach((part, i) => {
      if (part.id === answer.trapPart) {
        const trap = part.traps.find((t) => t.id === answer.trap)!
        enter(part, trapEntries(part, trap))
        check(part.label)
        // A number and its unit are joined by a space that does not break.
        const alert = screen.getByRole('alert').textContent!.replace(/\u00a0/g, ' ')
        expect(alert).toContain(readMath(ERROR_PATTERNS[trap.id].title))
        expect(alert).toContain(readMath(trap.witness))
      }
      enter(part, answerEntries(part))
      check(part.label)
      if (i === 0 && answer.parts.length > 1) {
        cleanup()
        open(moduleId, templateId, seed)
      }
      // The first part, once right, is still there with her answer.
      expect(document.querySelector(`[data-part-entry="${answer.parts[0]!.id}"]`)!.textContent!.trim(), part.id).not.toBe('')
    })
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('heading', { name: 'The answer, worked out' })).toBeTruthy()
    const events = useStore.getState().events
    expect(events.flatMap((e) => (e.t === 'problem_done' ? [e.finalCorrect] : []))).toEqual([false])
    expect(events.filter((e) => e.t === 'final_answer' && e.pattern === answer.trap)).toHaveLength(1)
  }, 60_000)
})

it('answers and slips can be written out for her and for the tutor', () => {
  for (const [templateId, moduleId] of TYPES) {
    const { answer } = generateProblem(moduleId, templateId, 5)
    if (answer.type !== 'parts') continue
    for (const part of answer.parts) {
      expect(answerWords(part), `${templateId} ${part.id}`).toMatch(/\S/)
      for (const t of part.traps) expect(entryWords(part, t.answer), `${templateId} ${t.id}`).toMatch(/\S/)
    }
  }
})
