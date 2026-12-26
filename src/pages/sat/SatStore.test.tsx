// @vitest-environment jsdom
/**
 * The exam practice in the store app: both sections, like the family's, under a name of its own. The exam's name belongs to
 * the College Board, so no page may show it bare (appInfo.ts says how the store app writes it).
 */
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { loadSatItems } from '@/content/sat/registry'
import { assemble } from '@/session/sat/assemble'
import { addWork, clearRun, finishRun, markChecked, newRun, nextQuestion, saveNewRun, setAnswer, type SatRunState } from '@/session/sat/run'
import { resetStoreForTests, useStore } from '@/store'
import { AboutPage } from '../About'
import { Home } from '../Home'
import { ProgressPage } from '../Progress'
import { SettingsPage } from '../Settings'
import { StudyPage } from '../Study'
import SatResultPage from './SatResult'
import SatRunPage from './SatRun'
import SatSkillPage from './SatSkill'

vi.mock('@/edition', () => ({ EDITION: 'store', STORE: true }))

const WAIT = { timeout: 30_000 }
beforeAll(() => Promise.all([loadSatItems(), import('./SatHub')]), 120_000)
beforeEach(() => {
  localStorage.clear()
  clearRun()
  resetStoreForTests()
})
afterEach(cleanup)

function open(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/c/:courseId" element={<Home />} />
        <Route path="/sat/skill/:skillId" element={<SatSkillPage />} />
        <Route path="/sat/result/:id" element={<SatResultPage />} />
        <Route path="/sat/run" element={<SatRunPage />} />
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/study" element={<StudyPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

/** A set of both sections she has open. */
function openSet(): SatRunState {
  const saved = saveNewRun(newRun('quick', assemble('quick', {}, [], 3), { seed: 3, now: Date.now() }))
  if (saved.how === 'elsewhere') throw new Error('no run')
  return saved.run
}

/** One she has done: every question checked. Returns the id of its result. */
function finishedSet(): string {
  let run = openSet()
  for (let next: SatRunState | null = run; next; next = nextQuestion(run)) run = markChecked(addWork(setAnswer(next, 'A'), 20))
  return finishRun(run)!
}

/** Everything a page says, the words only a screen reader gets included. */
function said(): string {
  const named = [...document.querySelectorAll('[aria-label], [title], [placeholder], [alt]')]
  return [document.body.textContent, ...named.flatMap((el) => ['aria-label', 'title', 'placeholder', 'alt'].map((a) => el.getAttribute(a)))].join('\n')
}

it('has both sections and the tests, and says which exam it is for', { timeout: 120_000 }, async () => {
  open('/c/sat')
  expect(await screen.findByRole('heading', { name: 'Quick 10' }, WAIT)).toBeTruthy()
  expect(screen.getByRole('radiogroup', { name: 'Which section' })).toBeTruthy()
  expect(screen.getByText('Practice for the SAT® exam: Math, and Reading and Writing.')).toBeTruthy()
  await waitFor(() => expect(document.querySelectorAll('[data-sat-test]')).toHaveLength(3), WAIT)
  expect(new Set(assemble('quick', {}, [], 3).modules.map((m) => m.section))).toEqual(new Set(['math', 'rw']))
})

it('never shows the exam’s name bare, and has the notice wherever it stands', { timeout: 120_000 }, async () => {
  const result = finishedSet()
  openSet()
  expect(useStore.getState().satResults).toHaveLength(1)
  const pages: [path: string, ready: () => Promise<unknown>][] = [
    ['/c/precalc', () => screen.findByText('Exam practice')],
    ['/c/sat', () => screen.findByRole('heading', { name: 'Your last results' }, WAIT)],
    ['/sat/run', () => screen.findByRole('button', { name: 'Check' }, WAIT)],
    [`/sat/result/${result}`, () => screen.findByText(/^This is not a score/, {}, WAIT)],
    ['/sat/skill/rw.trans', () => screen.findByRole('button', { name: /^Start/ }, WAIT)],
    ['/progress', () => screen.findByRole('region', { name: 'Exam practice' }, WAIT)],
    ['/study', () => screen.findByText('Transition words', {}, WAIT)],
    ['/about', () => screen.findByRole('region', { name: 'Exam practice' })],
    ['/settings', () => screen.findByRole('heading', { level: 1 })],
  ]
  for (const [path, ready] of pages) {
    const page = open(path)
    await ready()
    const text = said()
    expect(text.length, path).toBeGreaterThan(100)
    expect(text.match(/.{0,40}\bSATs?\b(?!®).{0,20}/g), path).toBeNull()
    if (text.includes('SAT®')) expect(text, path).toContain('SAT® is a trademark registered by the College Board')
    page.unmount()
  }
})
