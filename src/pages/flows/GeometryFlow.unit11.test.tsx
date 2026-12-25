// @vitest-environment jsdom
/**
 * The geometry screen with Unit 11 (coordinate geometry): per template, the coordinate figure first,
 * the promised mistake named and recorded once, then the fix and completion; an unreadable answer records nothing;
 * a reload restores her entries; sums of radicals and points accept alternate spellings.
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
const TEMPLATES = ['cg.partition', 'cg.vector', 'cg.figure', 'cg.classify'] as const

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
  const p = generateProblem('geoCoordinate', templateId, seed)
  if (p.answer.type !== 'geometry') throw new Error(`${templateId}: not geometry`)
  return { p, a: p.answer, path: problemPath('geoCoordinate', templateId, seed) }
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

function enterOrPick(stage: GeometryAnswer['stages'][number], value: string) {
  if (stage.kind === 'choice') {
    const choice = stage.choices?.find((c) => c.id === value)
    if (!choice) throw new Error(`missing choice ${value}`)
    fireEvent.click(within(openRegion()).getByRole('radio', { name: choice.text }))
    return
  }
  fireEvent.change(box(stage), { target: { value } })
}

function showsAnswer(text: string, stage: GeometryAnswer['stages'][number]): boolean {
  const display = stageDisplay(stage)
  const body = text.replace(/Not quite:/g, '')
  if (stage.kind === 'choice') return body.toLowerCase().includes(display.toLowerCase())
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
      enterOrPick(stage, a.trapAnswer)
      click(checkName)
      const alert = screen.getByRole('alert')
      const info = ERROR_PATTERNS[a.trap]
      expect(alert.textContent).toContain(readMath(info.title))
      expect(alert.textContent).toContain(readMath(info.lesson))
      expect(alert.textContent).toContain('Example:')
      expect(showsAnswer(alert.textContent ?? '', stage), stageDisplay(stage)).toBe(false)
      expect(finals()).toHaveLength(before + 1)
      expect(finals()[before]).toMatchObject({ correct: false, pattern: a.trap, via: 'text' })
      click(checkName)
      expect(finals()).toHaveLength(before + 1)
      expect(doneEvent()).toBeUndefined()
    }
    enterOrPick(stage, answer)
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

describe.each(TEMPLATES)('GeometryFlow unit 11 coordinate geometry %s', (templateId) => {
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
    'an unreadable or empty answer records nothing',
    () => {
      const { a, path } = load(templateId)
      renderAt(path)
      const stage = a.stages[0]!
      const checkName = `Check ${stage.label}`
      click(checkName)
      expect(screen.getByRole('alert').textContent).toContain(NOT_AN_ATTEMPT)
      expect(useStore.getState().events).toEqual([])
      if (stage.kind !== 'choice') {
        enterOrPick(stage, stage.kind === 'point' ? '3, 2' : '???')
        expect(screen.queryByRole('alert')).toBeNull()
        click(checkName)
        expect(screen.getByRole('alert').textContent).toContain(NOT_AN_ATTEMPT)
        expect(useStore.getState().events).toEqual([])
      }
      expect(doneEvent()).toBeUndefined()
    },
    FLOW_TIMEOUT,
  )

  it(
    'a reload restores her entries',
    () => {
      let seed = 1
      while (load(templateId, seed).a.stages[0]!.kind === 'choice') seed++
      const { a, path } = load(templateId, seed)
      const view = renderAt(path)
      const stage = a.stages[0]!
      const key = GEO_KEYS[stage.id]
      const sample = stage.kind === 'point' ? '(2, -5)' : '11/3'
      enterOrPick(stage, sample)
      view.unmount()
      expect(useStore.getState().attempt?.final?.polyEntries).toEqual({ [key]: sample })
      renderAt(path)
      expect(box(stage).value).toBe(sample)
      expect(doneEvent()).toBeUndefined()
    },
    FLOW_TIMEOUT,
  )
})

describe('GeometryFlow unit 11 coordinate geometry: choice screen and sum answers', () => {
  it(
    'handles a choice-only vector relation seed and a mixed quadrilateral classification seed',
    () => {
      let relSeed = 0
      for (let s = 1; s <= 100 && !relSeed; s++) {
        const { a } = load('cg.vector', s)
        if (a.stages[0]!.kind === 'choice') relSeed = s
      }
      expect(relSeed).toBeGreaterThan(0)
      const rel = load('cg.vector', relSeed)
      const view = renderAt(rel.path)
      walk(rel.a)
      view.unmount()

      resetStoreForTests()
      const cls = load('cg.classify', 2)
      renderAt(cls.path)
      walk(cls.a)
    },
    FLOW_TIMEOUT,
  )
})
