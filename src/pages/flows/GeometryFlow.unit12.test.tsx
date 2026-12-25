// @vitest-environment jsdom
/**
 * The geometry screen with Unit 12 (transformations in the coordinate plane): per template, the figure first,
 * the promised mistake named and recorded once, then the fix and completion; an unreadable answer records nothing;
 * a reload restores her entries; points accept Unicode minus and equivalent fractions/decimals.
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
const TEMPLATES = ['tf.reflect', 'tf.translate', 'tf.rotate', 'tf.dilate', 'tf.compose'] as const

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
  const p = generateProblem('geoTransform', templateId, seed)
  if (p.answer.type !== 'geometry') throw new Error(`${templateId}: not geometry`)
  return { p, a: p.answer, path: problemPath('geoTransform', templateId, seed) }
}

function exactText(text: string) {
  const want = text.replace(/\s+/g, ' ').trim()
  return (content: string) => content === want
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
  const esc = display.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?:^|[^0-9A-Za-z√π.])${esc}(?![0-9A-Za-z√π]|\\.\\d)`).test(body)
}

function walk(a: GeometryAnswer) {
  const right = canonicalEntries(a)
  const trapAt = a.stages.findIndex((stage) => stage.id === a.trapStage)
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

beforeEach(() => {
  resetStoreForTests()
})

describe.each(TEMPLATES)('GeometryFlow unit 12 transformations %s', (templateId) => {
  it(
    'shows the coordinate figure first, names the promised mistake, then accepts the fix',
    () => {
      const { a, path } = load(templateId)
      renderAt(path)
      expect(screen.getByText(exactText(a.prompt))).toBeTruthy()
      expect(screen.getByRole('img', { name: a.figure.ariaLabel })).toBeTruthy()
      for (const stage of a.stages) expect(screen.queryByText(stage.reveal[0]!)).toBeNull()
      walk(a)
    },
    FLOW_TIMEOUT,
  )

  it(
    'an unreadable answer records nothing',
    () => {
      const { a, path } = load(templateId)
      renderAt(path)
      const stage = a.stages[0]!
      const checkName = `Check ${stage.label}`
      click(checkName)
      expect(screen.getByRole('alert').textContent).toContain(NOT_AN_ATTEMPT)
      expect(useStore.getState().events).toEqual([])
      enter(stage, stage.kind === 'point' ? '3, 2' : '???')
      expect(screen.queryByRole('alert')).toBeNull()
      click(checkName)
      expect(screen.getByRole('alert').textContent).toContain(NOT_AN_ATTEMPT)
      expect(useStore.getState().events).toEqual([])
      expect(doneEvent()).toBeUndefined()
    },
    FLOW_TIMEOUT,
  )

  it(
    'a reload restores her entries',
    () => {
      const { a, path } = load(templateId)
      const view = renderAt(path)
      const stage = a.stages[0]!
      const key = GEO_KEYS[stage.id]
      enter(stage, '(2, -5)')
      view.unmount()
      expect(useStore.getState().attempt?.final?.polyEntries).toEqual({ [key]: '(2, -5)' })
      renderAt(path)
      expect(box(stage).value).toBe('(2, -5)')
      expect(doneEvent()).toBeUndefined()
    },
    FLOW_TIMEOUT,
  )
})

describe('GeometryFlow unit 12 transformations: answer forms', () => {
  it(
    'accepts Unicode minus and spaces on a point answer',
    () => {
      let seed = 0
      for (let s = 1; s <= 100 && !seed; s++) {
        const { a } = load('tf.reflect', s)
        if (a.stages.length === 1 && a.stages[0]!.answerText.includes('-')) seed = s
      }
      expect(seed).toBeGreaterThan(0)
      const { a, path } = load('tf.reflect', seed)
      const stage = a.stages[0]!
      renderAt(path)
      enter(stage, stage.answerText.replace(/-/g, '−').replace('(', '( ').replace(')', ' )'))
      click(`Check ${stage.label}`)
      expect(finals().at(-1)).toMatchObject({ correct: true, via: 'text' })
      expect(doneEvent()).toMatchObject({ finalCorrect: true })
    },
    FLOW_TIMEOUT,
  )
})
