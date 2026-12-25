// @vitest-environment jsdom
/**
 * The geometry screen with Unit 10: per template, the figure first, the promised mistake named and recorded once,
 * then the fix and completion. An unreadable answer records nothing. A sum can be typed with sqrt().
 */
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { readMath } from '@/components/powers'
import { generateProblem } from '@/content'
import { GEO_KEYS, canonicalEntries, type GeometryAnswer } from '@/content/modules/geometry'
import { stageDisplay } from '@/content/modules/geometry/grade'
import { ERROR_PATTERNS } from '@/engine'
import { problemPath } from '@/problem/url'
import { resetStoreForTests, useStore } from '@/store'
import ProblemPage from '../Problem'

const FLOW_TIMEOUT = 120_000
const NOT_AN_ATTEMPT = 'This doesn’t count as an attempt'
const TEMPLATES = ['sv.prism', 'sv.pyramid', 'sv.reverse'] as const

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/p/:moduleId/:templateId/:seed" element={<ProblemPage />} />
        <Route path="/" element={<p>home page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

function load(templateId: string, seed = 1) {
  const p = generateProblem('geoPrismsPyramids', templateId, seed)
  if (p.answer.type !== 'geometry') throw new Error(`${templateId}: not geometry`)
  return { p, a: p.answer, path: problemPath('geoPrismsPyramids', templateId, seed) }
}

function click(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }))
}

const events = (t: string) => useStore.getState().events.filter((e) => e.t === t)
type EvOf<T extends string> = Extract<ReturnType<typeof events>[number], { t: T }>
const finals = () => events('final_answer') as EvOf<'final_answer'>[]
const doneEvent = () => events('problem_done')[0] as EvOf<'problem_done'> | undefined

function openRegion(): HTMLElement {
  const regions = screen.getAllByRole('region')
  return regions[regions.length - 1]!
}

function box(stage: GeometryAnswer['stages'][number]): HTMLInputElement {
  return within(openRegion()).getByRole('textbox', { name: stage.label }) as HTMLInputElement
}

function enter(stage: GeometryAnswer['stages'][number], value: string) {
  fireEvent.change(box(stage), { target: { value } })
}

function showsAnswer(text: string, display: string): boolean {
  const body = text.replace(/Not quite:/g, '')
  return new RegExp(`(^|[^0-9√π.])${display.replace(/[()−+]/g, '\\$&')}(?![0-9√π]|\\.\\d)`).test(body)
}

function walk(a: GeometryAnswer) {
  const right = canonicalEntries(a)
  const trapAt = a.stages.findIndex((stage) => stage.id === a.trapStage)
  expect(screen.getByRole('img', { name: a.figure.ariaLabel })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'square root' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'pi' })).toBeNull()
  for (let i = 0; i < a.stages.length; i++) {
    const stage = a.stages[i]!
    const heading = a.stages.length > 1 ? `Part ${i + 1} of ${a.stages.length}: ${stage.label}` : stage.label
    expect(within(openRegion()).getByRole('heading', { name: heading })).toBeTruthy()
    expect(screen.queryByText(stage.reveal[0]!)).toBeNull()
    const checkName = `Check ${stage.label}`
    const answer = right[GEO_KEYS[stage.id]] ?? ''
    if (i === trapAt) {
      const before = finals().length
      enter(stage, a.trapAnswer)
      click(checkName)
      const alert = screen.getByRole('alert')
      const info = ERROR_PATTERNS[a.trap]
      expect(alert.textContent).toContain(readMath(info.title))
      expect(alert.textContent).toContain(readMath(info.lesson))
      expect(alert.textContent).toContain('Example:')
      expect(showsAnswer(alert.textContent ?? '', stageDisplay(stage)), stageDisplay(stage)).toBe(false)
      expect(finals()).toHaveLength(before + 1)
      expect(finals()[before]).toMatchObject({ correct: false, pattern: a.trap, via: 'text' })
      click(checkName)
      expect(finals()).toHaveLength(before + 1)
      expect(doneEvent()).toBeUndefined()
    }
    enter(stage, answer)
    click(checkName)
  }
  expect(finals().at(-1)).toMatchObject({ correct: true, via: 'text' })
  expect(doneEvent()).toMatchObject({ finalCorrect: false, revealed: 0 })
  expect(screen.getByRole('heading', { name: /Problem finished/ })).toBeTruthy()
  for (const line of a.reveal) expect(screen.getByText(line)).toBeTruthy()
}

describe('geometry flow, prisms and pyramids', () => {
  beforeEach(() => resetStoreForTests())

  it.each(TEMPLATES)(
    '%s: the mistake is named once, then the parts finish the problem',
    (template) => {
      const { a, path } = load(template, 4)
      renderAt(path)
      walk(a)
    },
    FLOW_TIMEOUT,
  )

  it('a sum typed with sqrt() passes', () => {
    let found: { a: GeometryAnswer; path: string } | null = null
    for (let seed = 1; seed <= 80 && !found; seed++) {
      for (const template of TEMPLATES) {
        const loaded = load(template, seed)
        if (loaded.a.stages.some((s) => s.sum)) {
          found = loaded
          break
        }
      }
    }
    expect(found, 'a sum answer in the first 80 seeds').not.toBeNull()
    const { a, path } = found!
    const stage = a.stages.find((s) => s.sum)!
    renderAt(path)
    const right = canonicalEntries(a)
    const index = a.stages.indexOf(stage)
    for (const earlier of a.stages.slice(0, index)) {
      enter(earlier, (right[GEO_KEYS[earlier.id]] ?? '').replace(/√/g, 'sqrt'))
      click(`Check ${earlier.label}`)
    }
    enter(stage, stage.answerText.replace(/√(\d+)/g, 'sqrt($1)'))
    click(`Check ${stage.label}`)
    expect(finals().at(-1)).toMatchObject({ correct: true, via: 'text' })
  }, FLOW_TIMEOUT)

  it('an unreadable answer records nothing', () => {
    const { a, path } = load('sv.prism', 1)
    renderAt(path)
    enter(a.stages[0]!, '???')
    click(`Check ${a.stages[0]!.label}`)
    expect(screen.getByText(NOT_AN_ATTEMPT)).toBeTruthy()
    expect(finals()).toHaveLength(0)
    expect(doneEvent()).toBeUndefined()
  })
})
