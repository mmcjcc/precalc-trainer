// @vitest-environment jsdom
/** A practice test as she meets it: the start, the module, the grid, the break, the time, the result, and what it never shows. */
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { installFakeCanvas } from '@/components/grapher/canvasTesting'
import { resetWindowSize, setWindowSize, WINDOWS } from '@/components/layoutTesting'
import { sectionCount } from '@/components/sat/SatProgress'
import { awayText, routeText, stoppedText } from '@/components/sat/TestSummary'
import { minutesText, redoText, scoreText } from '@/components/sat/words'
import { setSatGateForTests } from '@/content/sat/gate'
import { loadSatItems } from '@/content/sat/registry'
import type { SatSection } from '@/content/sat/types'
import { registerResultsBreak } from '@/session/breaks'
import type * as DrawTest from '@/session/sat/drawTest'
import { BREAK_SECS, routeFor } from '@/session/sat/plan'
import { addWork, clearRun, finishRun, loadRun, SAT_RUN_KEY, saveNewRun, saveRun, setAnswer, slotAt, slotItem, timeLeft, type SatRunState } from '@/session/sat/run'
import { goTo, handIn, startNextModule, startTest, takeExtraTime } from '@/session/sat/testRun'
import { resetStoreForTests, useStore, type SatResult } from '@/store'
import { metKey } from '@/store/satResults'
import { Home } from '../Home'
import { ProgressPage } from '../Progress'
import SatResultPage from './SatResult'
import SatRunPage from './SatRun'

/** Set, it is what the hub is told about every test. */
let offer: Partial<DrawTest.TestOffer> | null = null
vi.mock('@/session/sat/drawTest', async (original) => {
  const real = await original<typeof DrawTest>()
  return { ...real, canRun: ((...args) => ({ ...real.canRun(...args), ...offer })) as typeof real.canRun }
})

function Path() {
  return <p data-testid="path">{useLocation().pathname}</p>
}
const path = () => screen.getByTestId('path').textContent
function open(at: string) {
  return render(
    <MemoryRouter initialEntries={[at]}>
      <Path />
      <Routes>
        <Route path="/c/:courseId" element={<Home />} />
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/sat/run" element={<SatRunPage />} />
        <Route path="/sat/result/:id" element={<SatResultPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

const NONE: SatResult[] = []
const at = () => Date.now()
/** A test she has open, changed by `then` before the page opens. */
function openTest(section: SatSection | 'full' = 'math', then: (run: SatRunState) => SatRunState = (r) => r, seed = 3): SatRunState {
  const fresh = section === 'full' ? startTest('full', undefined, NONE, { seed, now: at() }) : startTest('section', section, NONE, { seed, now: at() })
  const saved = saveNewRun(then(fresh!))
  if (saved.how === 'elsewhere') throw new Error('not saved')
  return saved.run
}
/** The first `right` questions of the module right, the others wrong. */
function answerAll(run: SatRunState, right: number): SatRunState {
  let now = run
  run.modules[run.at.module]!.slots.forEach((_, i) => {
    now = goTo(now, i)
    const item = slotItem(slotAt(now))!
    const ok = i < right
    now = setAnswer(now, item.format === 'mc' ? item.choices.find((c) => c.right === ok)!.id : ok ? item.accept[0]! : item.traps[0]!.value)
  })
  return goTo(now, 0)
}
const used = (run: SatRunState, secs: number): SatRunState => ({ ...run, modules: run.modules.map((m, i) => (i === run.at.module ? { ...m, usedSecs: secs } : m)) })
const next = (run: SatRunState) => startNextModule(handIn(run, NONE, at()), at())
/** On the first question with choices. */
const toChoices = (run: SatRunState) => goTo(run, run.modules[0]!.slots.findIndex((s) => slotItem(s)!.format === 'mc'))

/** Milliseconds that passed beyond the test's own, for both clocks. */
let ahead = 0
const press = (name: string | RegExp) => {
  ahead += 700
  fireEvent.click(screen.getByRole('button', { name }))
}
const heading = () => screen.getByRole('heading', { level: 1 }).textContent
const radio = (id: string) => screen.getByRole<HTMLInputElement>('radio', { name: new RegExp(`^${id}: `) })
const saved = () => loadRun()!

beforeAll(() => loadSatItems(), 120_000)
beforeEach(() => {
  localStorage.clear()
  clearRun()
  resetStoreForTests()
  setSatGateForTests(true)
  offer = null
  window.scrollTo = vi.fn() as never
  ahead = 0
  const mono = performance.now.bind(performance)
  const wall = Date.now.bind(Date)
  vi.spyOn(performance, 'now').mockImplementation(() => mono() + ahead)
  vi.spyOn(Date, 'now').mockImplementation(() => wall() + ahead)
})
afterEach(() => {
  cleanup()
  setSatGateForTests(null)
  resetWindowSize()
  vi.restoreAllMocks()
})

describe('the start', { timeout: 60_000 }, () => {
  const card = () => document.querySelector<HTMLElement>('[data-sat-tests]')!
  const ready = () => waitFor(() => expect(card().querySelectorAll('[data-sat-test]').length).toBeGreaterThan(0), { timeout: 30_000 })

  it('names the tests, says what to expect and whose questions they are, then starts', async () => {
    open('/c/sat')
    await screen.findByRole('heading', { name: 'Practice test' }, { timeout: 30_000 })
    await ready()
    expect(card().textContent).toMatch(/98 questions, 2 h 14 min plus a 10-minute break/)
    expect(card().textContent).toMatch(/54 questions in two modules, 64 min/)
    expect(card().textContent).toMatch(/44 questions in two modules, 70 min/)
    expect(document.querySelectorAll('[data-sat-hub] [data-primary-action]')).toHaveLength(1)
    press('Take the Math test')
    const dialog = screen.getByRole('dialog', { name: 'Practice test, Math' })
    expect(within(dialog).getByText(/SAT® is a trademark/)).toBeTruthy()
    expect(dialog.textContent).toMatch(/Finish it on this device/)
    // Nobody who is new has met any of them.
    expect(dialog.querySelector('[data-sat-seen]')).toBeNull()
    expect(loadRun()).toBeNull()
    press('Start the test')
    await waitFor(() => expect(path()).toBe('/sat/run'), { timeout: 20_000 })
    expect(saved()).toMatchObject({ kind: 'section', mode: 'test' })
    expect(heading()).toBe('Question 1 of 22')
  })

  it('says why a test cannot start, and before the start how many she has met', async () => {
    offer = { ok: false, reason: 'The full test opens when more passages are ready.' }
    open('/c/sat')
    await screen.findByRole('heading', { name: 'Practice test' }, { timeout: 30_000 })
    await ready()
    expect(card().textContent).toContain('The full test opens when more passages are ready.')
    expect(within(card()).queryByRole('button')).toBeNull()
    cleanup()
    offer = { seenText: 'You have met 14 of these 54 questions before.' }
    open('/c/sat')
    await screen.findByRole('heading', { name: 'Practice test' }, { timeout: 30_000 })
    await ready()
    press('Take the Reading and Writing test')
    expect(screen.getByText('You have met 14 of these 54 questions before.')).toBeTruthy()
  })

  it('asks before it puts away an open test, and says where she is in it', async () => {
    const run = openTest('math', (r) => setAnswer(toChoices(r), 'A'))
    open('/c/sat')
    expect(document.querySelector('[data-sat-continue]')!.textContent).toMatch(/Practice test, Math, module 1, question \d+ of 22, 3[45]:\d\d left/)
    fireEvent.click(await screen.findByRole('button', { name: /Start Quick 10/ }, { timeout: 30_000 }))
    const dialog = screen.getByRole('dialog', { name: 'You have a test open' })
    expect(dialog.textContent).toMatch(/You have answered 1 question\. .*you cannot go on with it later/)
    expect(saved().id).toBe(run.id)
    press('End it and see what I did')
    await waitFor(() => expect(path()).toBe(`/sat/result/${run.id}`))
  })

  it('ending a test from the hub keeps a module she handed in blank, as ending it inside does', async () => {
    const run = openTest('rw', (r) => handIn(r, NONE, at()))
    open('/c/sat')
    fireEvent.click(await screen.findByRole('button', { name: /Start Quick 10/ }, { timeout: 30_000 }))
    const dialog = screen.getByRole('dialog', { name: 'You have a test open' })
    expect(dialog.textContent).toMatch(/You handed in module 1 with no answers\. Ending the test keeps that as a result/)
    press('End it and see what I did')
    await waitFor(() => expect(path()).toBe(`/sat/result/${run.id}`))
    expect(heading()).toBe('0 of 27 right')
    expect(useStore.getState().satResults[0]!.modules).toEqual([expect.objectContaining({ asked: 27, right: 0, blank: 27 })])
  })

  it('counts the passages of a test she ended without an answer, and lists no result of it', async () => {
    const run = openTest('rw', (r) => [0, 1, 2, 3].reduce((now, i) => addWork(goTo(now, i), 20), r))
    open('/c/sat')
    await screen.findByRole('heading', { name: 'Practice test' }, { timeout: 30_000 })
    await ready()
    press('Take the Reading and Writing test')
    expect(document.querySelector('[data-sat-seen]')).toBeNull()
    // As if the new questions had run short with these four.
    offer = { seen: 4 }
    press('Start the test')
    const dialog = await screen.findByRole('dialog', { name: 'You have a test open' })
    expect(dialog.textContent).toMatch(/You have not answered a question in it yet\. You have read some of its questions, so you would know 4 of the 54 in the new test\./)
    offer = null
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    const looked = run.modules[0]!.slots.slice(0, 4)
    finishRun(loadRun()!)
    // There are enough others: whatever the seed, the next one has none of the four.
    const { satResults } = useStore.getState()
    for (let seed = 1; seed <= 12; seed++) {
      const refs = startTest('section', 'rw', satResults, { seed, now: at() })!.modules[0]!.slots.map((s) => metKey({ r: s.ref, f: s.family }))
      expect(looked.filter((s) => refs.includes(metKey({ r: s.ref, f: s.family })))).toEqual([])
    }
    cleanup()
    open('/c/sat')
    await screen.findByRole('heading', { name: 'Practice test' }, { timeout: 30_000 })
    expect(screen.queryByRole('heading', { name: 'Your last results' })).toBeNull()
    cleanup()
    open('/progress')
    expect(document.querySelector('[data-sat-progress]')).toBeNull()
    cleanup()
    open(`/sat/result/${run.id}`)
    expect(path()).toBe('/c/sat')
  })
})

describe('in a module', { timeout: 60_000 }, () => {
  it('shows nothing about right or wrong, whatever she picks, and logs nothing', () => {
    openTest('math', toChoices)
    const title = document.title
    open('/sat/run')
    const looks = ['A', 'B', 'C', 'D'].map((id) => {
      fireEvent.click(radio(id))
      const row = document.querySelector(`[data-choice="${id}"]`)!
      const text = richText(row)
      return row.outerHTML.replaceAll(text, '').replace(/aria-label="[^"]*"/g, '').replace(/<span class="katex.*$/s, '').replaceAll(`"${id}"`, '""').replace(/>[A-D]</g, '><')
    })
    const start = (html: string) => html.slice(0, html.indexOf('min-w-0 flex-1 basis-40 text-ink'))
    expect(new Set(looks.map(start)).size).toBe(1)
    expect(start(looks[0]!).length).toBeGreaterThan(200)
    for (const id of ['A', 'B', 'C', 'D']) expect(radio(id).getAttribute('aria-label')).not.toMatch(/right answer|your answer/)
    const page = document.querySelector('[data-sat-run]')!
    // Only the names of the question's own parts, none about its key, level or skill.
    const data = new Set([...page.querySelectorAll('*')].flatMap((el) => [...el.attributes].filter((a) => a.name.startsWith('data-')).map((a) => a.name)))
    expect([...data].filter((n) => /right|wrong|level|route|skill|answer|explain|ref/.test(n))).toEqual([])
    expect(page.textContent).not.toMatch(/Not quite|That is right|✓|✗|XP|Caught/)
    expect(document.title).toBe(title)
    expect(useStore.getState().events).toEqual([])
    expect(useStore.getState().satResults).toEqual([])
  })

  it('has the grid: what she did with each, a way to any of them, and the hand-in with what is open', async () => {
    openTest('math', (r) => goTo(answerAll(r, 22), 5))
    open('/sat/run')
    expect(heading()).toBe('Question 6 of 22')
    press('Mark')
    act(() => void saveAnswer(null))
    press('Question 6 of 22. See all questions')
    const grid = screen.getByRole('list', { name: 'Questions' })
    expect(within(grid).getAllByRole('button').map((b) => b.getAttribute('aria-label')).slice(4, 7)).toEqual([
      'Question 5, answered',
      'Question 6, marked, blank, you are here',
      'Question 7, answered',
    ])
    fireEvent.click(within(grid).getByRole('button', { name: 'Question 22, answered' }))
    expect(heading()).toBe('Question 22 of 22')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Math, module 1, question 22 of 22')
    press('All questions')
    press('Hand in module 1')
    expect(screen.getByRole('dialog', { name: 'Hand in module 1?' }).textContent).toMatch(/1 blank, 1 marked\. A wrong answer costs nothing/)
    press('Go to question 6')
    expect(heading()).toBe('Question 6 of 22')
    expect(saved().modules[0]!.done).toBe(false)

    press(/See all questions/)
    press('Hand in module 1')
    // A second tap where the first one was does nothing.
    fireEvent.click(screen.getByRole('button', { name: 'Hand it in' }))
    await act(() => new Promise((r) => setTimeout(r, 60)))
    expect(saved().modules[0]!.done).toBe(false)
    press('Hand it in')
    await screen.findByRole('heading', { name: 'Module 1 is in.' }, { timeout: 10_000 })
    // 21 of 22 right is the harder one: not said, and not in the page.
    expect(saved().modules[1]!.route).toBe('harder')
    expect(document.body.innerHTML).not.toMatch(/harder|easier/)
    expect(document.body.textContent).toMatch(/22 questions, 35 minutes/)
    expect(saved().view).toBe('between')
    press('Start module 2')
    expect(heading()).toBe('Question 1 of 22')
    expect(saved().at).toEqual({ module: 1, slot: 0 })
    expect(document.body.innerHTML).not.toMatch(/harder|easier/)
  })

  it('goes back and forth with buttons and keys; an arrow after picking never changes the answer', () => {
    openTest('math', toChoices)
    const from = saved().at.slot + 1
    open('/sat/run')
    fireEvent.click(radio('C'))
    act(() => radio('C').focus())
    fireEvent.keyDown(radio('C'), { key: 'ArrowRight' })
    expect(heading()).toBe(`Question ${from + 1} of 22`)
    expect(saved().modules[0]!.slots[from - 1]!.answer).toBe('C')
    fireEvent.keyDown(document.body, { key: 'ArrowLeft' })
    expect(heading()).toBe(`Question ${from} of 22`)
    fireEvent.keyDown(document.body, { key: 'b' })
    expect(radio('B').checked).toBe(true)
    press('Cross out B')
    expect(radio('B').checked).toBe(false)
    fireEvent.keyDown(document.body, { key: 'Enter' })
    expect(heading()).toBe(`Question ${from + 1} of 22`)
    press('Back')
    expect(screen.getByRole('button', { name: 'Bring back B' })).toBeTruthy()
  })

  it('keys do nothing to the question behind "End the test here?"', () => {
    openTest('math', toChoices)
    open('/sat/run')
    press('More')
    press('End the test here')
    const before = saved()
    for (const key of ['b', 'Enter', 'ArrowRight', 'ArrowLeft']) {
      fireEvent.keyDown(screen.getByRole('dialog'), { key })
      fireEvent.keyDown(document.body, { key })
    }
    expect(saved().at).toEqual(before.at)
    expect(saved().modules[0]!.slots.map((s) => s.answer)).toEqual(before.modules[0]!.slots.map((s) => s.answer))
    press('Keep the test open')
    fireEvent.keyDown(document.body, { key: 'b' })
    expect(slotAt(saved()).answer).toBe('B')
  })

  it('takes the second of two quick taps on Next or Back for the same tap; the arrows go as fast as she likes', () => {
    openTest('math')
    open('/sat/run')
    // The clock is held, or a busy computer makes two separate taps of them.
    let t = performance.now()
    vi.spyOn(performance, 'now').mockImplementation(() => t)
    const tapTwice = (name: string) => {
      t += 700
      const button = screen.getByRole('button', { name })
      fireEvent.click(button)
      t += 60
      fireEvent.click(button)
    }
    tapTwice('Next')
    expect(heading()).toBe('Question 2 of 22')
    fireEvent.keyDown(document.body, { key: 'ArrowRight' })
    fireEvent.keyDown(document.body, { key: 'ArrowRight' })
    expect(heading()).toBe('Question 4 of 22')
    tapTwice('Back')
    expect(heading()).toBe('Question 3 of 22')
  })

  it('a question the app changed is not hers to fill in: not blank, not where the hand-in sends her', () => {
    openTest('math', (r) => {
      const all = answerAll(r, 22)
      return { ...all, modules: [{ ...all.modules[0]!, slots: all.modules[0]!.slots.map((s, i) => (i === 4 ? { ...s, sig: 'old', answer: null } : s)) }] }
    })
    open('/sat/run')
    press(/See all questions/)
    expect(document.querySelector('[data-sat-grid-count]')!.textContent).toBe('All 21 answered. 1 was updated and does not count.')
    expect(screen.getByRole('button', { name: 'Question 5, updated, does not count' })).toBeTruthy()
    press('Hand in module 1')
    expect(document.querySelector('[data-sat-open-count]')!.textContent).toBe('You have answered every question.')
    expect(screen.queryByRole('button', { name: /^Go to question/ })).toBeNull()
  })

  it('on a phone the clock stays at the top, and five minutes left is said where she is', () => {
    setWindowSize(...WINDOWS.phone)
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'performance', 'Date'] })
    try {
      openTest('rw', (r) => used(r, 32 * 60 - 303))
      open('/sat/run')
      expect(document.querySelector('[data-sat-bar="sticky"] [data-sat-clock]')).toBeTruthy()
      const row = document.querySelector('[data-sat-actions]')!
      expect(row.querySelector('[data-sat-note]')).toBeNull()
      act(() => void vi.advanceTimersByTime(5000))
      expect(row.querySelector('[data-sat-note]')!.textContent).toBe('5 min left')
    } finally {
      vi.useRealTimers()
    }
  })

  it('takes a typed answer without judging it, and counts half a fraction as open', () => {
    const run = openTest('math', (r) => goTo(r, r.modules[0]!.slots.findIndex((s) => slotItem(s)!.format === 'typed')))
    const n = run.at.slot
    open('/sat/run')
    const box = screen.getByRole('textbox', { name: 'Your answer' })
    fireEvent.change(box, { target: { value: '7/' } })
    fireEvent.submit(box.closest('form')!)
    expect(saved().modules[0]!.slots[n]!.answer).toBe('7/')
    expect(saved().at.slot === n).toBe(n === 21)
    if (n < 21) press(/See all questions/)
    expect(screen.getByRole('button', { name: new RegExp(`^Question ${n + 1}, not a number yet`) })).toBeTruthy()
  })

  it('has the calculator in its place: beside the question from one to the next, over it on a phone', async () => {
    const canvas = installFakeCanvas()
    try {
      openTest('math')
      open('/sat/run')
      press('Calculator')
      const panel = screen.getByRole('region', { name: 'Calculator' })
      expect(panel.closest('[data-sat-panes]')).toBeTruthy()
      await within(panel).findByLabelText('Row 1', {}, { timeout: 50_000 })
      press('Next')
      expect(screen.getByRole('region', { name: 'Calculator' })).toBe(panel)
      press('Calculator')
      cleanup()
      setWindowSize(...WINDOWS.phone)
      open('/sat/run')
      press('Calculator')
      const cover = screen.getByRole('dialog', { name: 'Calculator' })
      expect(within(cover).getByRole('button', { name: /^3\d:\d\d left/ })).toBeTruthy()
      fireEvent.click(within(cover).getByRole('button', { name: 'Back to question 2' }))
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(heading()).toBe('Question 2 of 22')
    } finally {
      canvas.restore()
    }
  })

  it('has no calculator in reading, and both sections fit a phone', () => {
    setWindowSize(...WINDOWS.phone)
    openTest('rw')
    open('/sat/run')
    expect(screen.queryByRole('button', { name: 'Calculator' })).toBeNull()
    expect(document.querySelectorAll('[data-primary-action]')).toHaveLength(1)
  })
})

/** The text of a choice's row. */
function richText(row: Element): string {
  return row.querySelector('.text-ink')?.textContent ?? ''
}
/** Her answer on the screen changes in the saved run too, through the page. */
function saveAnswer(value: null) {
  const checked = document.querySelector<HTMLInputElement>('input[type="radio"]:checked')
  const box = document.querySelector<HTMLInputElement>('input[type="text"]')
  if (checked) fireEvent.click(screen.getByRole('button', { name: `Cross out ${checked.value}` }))
  else if (box) fireEvent.change(box, { target: { value: value ?? '' } })
}

describe('the clock', { timeout: 60_000 }, () => {
  it('counts down, hides, and says once when five minutes are left', () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'performance', 'Date'] })
    try {
      openTest('math', (r) => used(r, 35 * 60 - 303))
      open('/sat/run')
      fireEvent.click(screen.getByRole('button', { name: /^5:0[34] left\. Hide the clock/ }))
      expect(document.querySelector('[data-sat-clock="hidden"]')!.textContent).toBe('')
      const said = () => screen.getAllByRole('status').map((s) => s.textContent).join('')
      expect(said()).toBe('')
      act(() => void vi.advanceTimersByTime(5000))
      expect(said()).toBe('Five minutes left in module 1.')
      expect(document.querySelector('[data-sat-clock]')!.textContent).toBe('5 min left')
      act(() => void vi.advanceTimersByTime(13_000))
      expect(said()).toBe('')
      expect(document.querySelector('[data-sat-clock="hidden"]')!.textContent).toBe('')
    } finally {
      vi.useRealTimers()
    }
  })

  it('leaving and coming back is the same question with the same time left; the time between is time away', () => {
    openTest('math', (r) => used(goTo(r, 8), 600))
    open('/sat/run')
    press('Mark')
    press(/^Leave/)
    expect(path()).toBe('/c/sat')
    const left = timeLeft(saved())!
    ahead += 3_600_000
    fireEvent.click(screen.getByRole('link', { name: /Continue/ }))
    expect(heading()).toBe('Question 9 of 22')
    expect(timeLeft(saved())!).toBeCloseTo(left, 0)
    expect(screen.getByRole('button', { name: 'Marked' })).toBeTruthy()
    expect(saved().awaySecs).toBeGreaterThanOrEqual(3600)
    expect(saved().pauses).toBe(1)
  })

  it('stands while the page cannot be seen', () => {
    openTest('math', (r) => used(r, 600))
    open('/sat/run')
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    fireEvent(document, new Event('visibilitychange'))
    const left = timeLeft(saved())!
    ahead += 900_000
    hidden.mockReturnValue(false)
    fireEvent(document, new Event('visibilitychange'))
    expect(timeLeft(saved())!).toBeCloseTo(left, 0)
    expect(saved().awaySecs).toBeGreaterThanOrEqual(900)
  })

  it('a hidden tab that is closed was away from the moment it was hidden, once', () => {
    openTest('math', (r) => used(r, 600))
    const { unmount } = open('/sat/run')
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    fireEvent(document, new Event('visibilitychange'))
    const left = timeLeft(saved())!
    ahead += 3_600_000
    fireEvent(window, new Event('pagehide'))
    unmount()
    ahead += 60_000
    hidden.mockReturnValue(false)
    open('/sat/run')
    expect(saved().awaySecs).toBeGreaterThanOrEqual(3660)
    expect(saved().awaySecs).toBeLessThan(3670)
    expect(saved().pauses).toBe(1)
    expect(timeLeft(saved())!).toBeCloseTo(left, 0)
  })

  it('the time runs out while "End the test here?" is open: the dialog goes, and the heading has the focus', async () => {
    openTest('math', (r) => used(r, 35 * 60 - 2))
    open('/sat/run')
    press('More')
    press('End the test here')
    ahead += 3000
    await waitFor(() => expect(heading()).toMatch(/^Time\./), { timeout: 5000 })
    expect(screen.queryByRole('dialog')).toBeNull()
    // The focus moves in an effect, a moment after the heading is there.
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 })))
    // It does not come back by itself in extra time.
    press('Keep going in extra time')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('does not take an answer tapped after the time, even before the page has noticed', () => {
    openTest('math', (r) => used(toChoices(r), 35 * 60 - 3))
    open('/sat/run')
    ahead += 4000
    fireEvent.click(radio('C'))
    expect(saved().modules[0]!.slots.every((s) => s.answer === null)).toBe(true)
    expect(heading()).toBe('Time. On test day this module ends here.')
  })

  it('time up: a reload comes back to it; extra time goes on and the result has both counts', async () => {
    openTest('math', (r) => used(goTo(answerAll(r, 11), 21), 35 * 60))
    open('/sat/run')
    expect(heading()).toMatch(/^Time\./)
    cleanup()
    open('/sat/run')
    expect(heading()).toMatch(/^Time\./)
    // Her finger was on its way to an answer.
    fireEvent.click(screen.getByRole('button', { name: 'Keep going in extra time' }))
    expect(heading()).toMatch(/^Time\./)
    press('Keep going in extra time')
    expect(heading()).toBe('Question 22 of 22')
    const item = slotItem(slotAt(saved()))!
    if (item.format === 'mc') fireEvent.click(radio(item.choices.find((c) => c.right)!.id))
    else fireEvent.change(screen.getByRole('textbox', { name: 'Your answer' }), { target: { value: item.accept[0] } })
    expect(screen.getByRole('button', { name: /^Extra time 0:0\d\./ })).toBeTruthy()
    press('All questions')
    press('Hand in module 1')
    press('Hand it in')
    await screen.findByRole('heading', { name: 'Module 1 is in.' }, { timeout: 10_000 })
    // Half of it in time: the easier one, whatever came later.
    expect(saved().modules[1]!.route).toBe('easier')
    press('End the test here')
    press('End it and see what I did')
    await waitFor(() => expect(path()).toMatch(/^\/sat\/result\//))
    expect(heading()).toBe('11 of 22 right')
    const module = document.querySelector('[data-sat-module="math-1"]')!
    expect(module.textContent).toMatch(/11 of 22 right in time.*With extra time: 12 of 22/s)
    expect(document.body.textContent).toContain('This test has 1 of its 2 modules.')
    expect(await screen.findByText(/right in extra time/)).toBeTruthy()
  })
})

describe('the break', { timeout: 60_000 }, () => {
  const onBreak = () => openTest('full', (r) => handIn(next(r), NONE, at()))

  it('runs on while the app is closed, and never starts Math by itself', async () => {
    onBreak()
    expect(saved().view).toBe('break')
    open('/sat/run')
    expect(heading()).toBe('Time for a break')
    expect(screen.getByRole('timer').textContent).toMatch(/^(10:00|9:5\d)$/)
    press(/^Leave/)
    expect(document.querySelector('[data-sat-continue]')!.textContent).toMatch(/Full practice test: on the break until .*, then Math/)
    ahead += 4 * 60_000
    fireEvent.click(screen.getByRole('link', { name: /Continue/ }))
    expect(screen.getByRole('timer').textContent).toMatch(/^(6:00|5:5\d)$/)
    ahead += BREAK_SECS * 1000
    await waitFor(() => expect(heading()).toBe('The break is over'), { timeout: 5000 })
    expect(saved().view).toBe('break')
    press('Start Math')
    expect(heading()).toBe('Question 1 of 22')
    expect(timeLeft(saved())!).toBeCloseTo(35 * 60, 0)
    expect(saved().awaySecs).toBeGreaterThan(200)
  })

  it('a clock set back does not make it last for hours', async () => {
    onBreak()
    ahead -= 5 * 3_600_000
    open('/sat/run')
    await waitFor(() => expect(screen.getByRole('timer').textContent).toMatch(/^(10:00|9:5\d)$/))
  })
})

describe('two windows', () => {
  it('stops here when the test goes on in another one', () => {
    openTest('math', toChoices)
    open('/sat/run')
    expect(saveRun(setAnswer(saved(), 'D')).how).toBe('saved')
    fireEvent.click(radio('A'))
    expect(screen.getByRole('heading', { name: 'This test is open in another window' })).toBeTruthy()
    expect(slotAt(saved()).answer).toBe('D')
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: SAT_RUN_KEY })))
    press('Use it here')
    expect(radio('D').checked).toBe(true)
  })

  it('"Use it here" takes the newer answers of the other window, also after a save that failed here', () => {
    const run = openTest('math')
    open('/sat/run')
    const real = Storage.prototype.setItem
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
      if (key === SAT_RUN_KEY) throw new DOMException('full', 'QuotaExceededError')
      real.call(this, key, value)
    })
    press('Mark')
    full.mockRestore()
    localStorage.setItem(SAT_RUN_KEY, JSON.stringify({ ...answerAll(run, 22), rev: run.rev + 30 }))
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: SAT_RUN_KEY })))
    press('Use it here')
    const stored = JSON.parse(localStorage.getItem(SAT_RUN_KEY)!) as SatRunState
    expect(stored.modules[0]!.slots.filter((s) => s.answer !== null)).toHaveLength(22)
    expect(stored.rev).toBeGreaterThan(run.rev + 30)
  })

  it('says so to a screen reader: the heading takes the focus', () => {
    openTest('math')
    open('/sat/run')
    act(() => screen.getByRole('button', { name: 'Next' }).focus())
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: SAT_RUN_KEY })))
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'This test is open in another window' }))
  })
})

describe('the end', { timeout: 60_000 }, () => {
  it('the last hand-in shows the result at once, with no ad before or after it: counts, the route, mistakes, every question', async () => {
    const run = openTest('math', (r) => answerAll(next(answerAll(r, 14)), 9))
    const ad = vi.fn()
    const remove = registerResultsBreak({ notice: () => 'A short ad plays first.', run: ad })
    open('/sat/run')
    press(/See all questions/)
    press('Hand in module 2')
    expect(screen.getByRole('dialog').textContent).toContain('You have answered every question.')
    press('Hand it in')
    await waitFor(() => expect(path()).toBe(`/sat/result/${run.id}`), { timeout: 10_000 })
    expect(screen.queryByText('A short ad plays first.')).toBeNull()
    remove()
    expect(ad).not.toHaveBeenCalled()
    expect(loadRun()).toBeNull()
    expect(heading()).toBe('23 of 44 right')
    const page = document.querySelector('[data-sat-result]')!
    // 14 of 22 are 64 percent.
    expect(page.textContent).toContain(routeText('harder'))
    expect(page.textContent).toMatch(/Module 1: 14 of 22 right/)
    expect(page.textContent).toMatch(/Module 2: 9 of 22 right/)
    expect(page.textContent).toContain('This is not a score.')
    expect(page.textContent).not.toMatch(/\b(up|down) \d+ points/)
    expect(await screen.findByRole('heading', { name: 'Mistakes caught' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Redo 10 of the 21 I missed' })).toBeTruthy()
    const rows = document.querySelectorAll('[data-sat-row]')
    expect(rows).toHaveLength(44)
    // The numbers are those she had in the module.
    expect(rows[22]!.textContent).toMatch(/^✓?Question 1,/)
    fireEvent.click(within(rows[43] as HTMLElement).getByRole('button'))
    expect(document.querySelector('[data-sat-explain="wrong"]')).toBeTruthy()
    expect(useStore.getState().events.filter((e) => e.t === 'problem_done')).toHaveLength(44)
  })

  it('a test ended in its second module leaves that one out of the count and keeps its answers', async () => {
    openTest('math', (r) => setAnswer(toChoices(next(answerAll(r, 20))), 'A'))
    open('/sat/run')
    press('More')
    press('End the test here')
    expect(screen.getByRole('dialog', { name: 'End the test here?' }).textContent).toMatch(/You keep the 23 questions/)
    press('Keep the test open')
    expect(saved().finishedAt).toBeUndefined()
    press('More')
    press('End the test here')
    press('End it and see what I did')
    await waitFor(() => expect(path()).toMatch(/^\/sat\/result\//))
    expect(heading()).toBe('20 of 22 right')
    expect(document.body.textContent).toContain('This test has 1 of its 2 modules. It ended in the next one, after 1 answer: they are below, and not in the count above.')
    expect(await screen.findByText('Answer 1')).toBeTruthy()
  })

  it('a module handed in blank is kept, and the dialog says so', async () => {
    openTest('rw', (r) => handIn(r, NONE, at()))
    open('/sat/run')
    press('End the test here')
    const dialog = screen.getByRole('dialog', { name: 'End the test here?' })
    expect(dialog.textContent).toMatch(/You handed in module 1 with no answers, and that is kept as a result\./)
    expect(dialog.textContent).not.toMatch(/nothing to keep|no result/)
    press('End it and see what I did')
    await waitFor(() => expect(path()).toMatch(/^\/sat\/result\//))
    expect(heading()).toBe('0 of 27 right')
    // Nobody opened one of them: no seconds are made up.
    expect(document.querySelector('[data-sat-result]')!.textContent).toMatch(/Text structure and purpose0 of 2 · not reached/)
    expect(document.querySelector('[data-sat-result]')!.textContent).not.toMatch(/\b0 s each/)
    expect(await screen.findByRole('button', { name: 'Redo 10 of the 27 I missed' })).toBeTruthy()
  })

  it('one answer is one question', () => {
    openTest('math', (r) => setAnswer(toChoices(r), 'A'))
    open('/sat/run')
    press('More')
    press('End the test here')
    expect(screen.getByRole('dialog').textContent).toContain('You keep the question you answered and see how it went.')
  })

  it('right in time and wrong in extra time has its own words, and no plain tick among the missed', async () => {
    const right = (r: SatRunState, ok: boolean) => {
      const item = slotItem(slotAt(r))!
      return item.format === 'mc' ? item.choices.find((c) => c.right === ok)!.id : 'x'
    }
    let letters = ''
    openTest('math', (r) => {
      const first = toChoices(r)
      letters = `${right(first, true)}, then ${right(first, false)}`
      const late = takeExtraTime(used(setAnswer(first, right(first, true)), 35 * 60))
      return setAnswer(late, right(late, false))
    })
    finishRun(loadRun()!)
    open(`/sat/result/${useStore.getState().satResults[0]!.id}`)
    expect(heading()).toBe('1 of 1 right')
    fireEvent.click(await screen.findByRole('button', { name: 'Missed (1)' }))
    const row = document.querySelector<HTMLElement>('[data-sat-row]')!
    expect(row.getAttribute('data-sat-row')).toBe('right in time, changed to a wrong answer in extra time')
    expect(row.textContent).toContain(letters)
    expect(row.textContent).not.toMatch(/^✓[^✗]/)
    fireEvent.click(within(row).getByRole('button'))
    expect(row.textContent).toMatch(/Your answer in time was right, and it is the one that counts above\./)
  })

  it('every explanation she opens stays open: the next one does not move under her finger', async () => {
    openTest('math', (r) => answerAll(r, 5))
    finishRun({ ...loadRun()!, modules: loadRun()!.modules.map((m) => ({ ...m, done: true })) })
    open(`/sat/result/${useStore.getState().satResults[0]!.id}`)
    const rows = await waitFor(() => {
      const all = document.querySelectorAll<HTMLElement>('[data-sat-row] > button')
      expect(all).toHaveLength(22)
      return all
    })
    fireEvent.click(rows[2]!)
    fireEvent.click(rows[3]!)
    expect([...rows].flatMap((b, i) => (b.getAttribute('aria-expanded') === 'true' ? [i] : []))).toEqual([2, 3])
    fireEvent.click(rows[2]!)
    expect([...rows].flatMap((b, i) => (b.getAttribute('aria-expanded') === 'true' ? [i] : []))).toEqual([3])
  })

  it('a test ended with nothing answered leaves nothing', () => {
    openTest('math')
    open('/sat/run')
    press('More')
    press('End the test here')
    press('End it')
    expect(path()).toBe('/c/sat')
    expect(loadRun()).toBeNull()
    expect(useStore.getState().satResults).toEqual([])
  })
})

describe('words', () => {
  const module = (over: Partial<SatResult['modules'][number]>): SatResult['modules'][number] => ({ section: 'math', stage: 1, limitSecs: 2100, usedSecs: 1000, asked: 22, right: 15, blank: 0, ...over })
  it('say the cut-off that the plan uses', () => {
    expect(routeFor(60, 100)).toBe('harder')
    expect(routeFor(59, 100)).toBe('easier')
    expect(routeText('harder')).toMatch(/60% or more/)
    expect(routeText('easier')).toMatch(/less than 60%/)
  })
  it('for the pauses, a test that stopped, and the count', () => {
    expect(awayText({ pauses: 2, awaySecs: 840 })).toBe('Paused 2 times, 14 minutes in all.')
    expect(awayText({ pauses: 0, awaySecs: 4 })).toBeNull()
    expect(awayText({ pauses: 1, awaySecs: 660 * 60 })).toBe('Paused once, about 11 hours in all.')
    expect(stoppedText({ kind: 'section', modules: [module({}), module({ stage: 2 })] })).toBeNull()
    expect(stoppedText({ kind: 'full', modules: [module({}), module({ stage: 2 })] })).toBe('This test has 2 of its 4 modules.')
    const open = module({ partial: true, asked: 9, right: 7 })
    expect(stoppedText({ kind: 'section', modules: [open] })).toMatch(/after 9 answers/)
    expect(scoreText({ kind: 'section', modules: [open] })).toBe('7 of 9 right')
    expect(scoreText({ kind: 'section', modules: [module({}), { ...open, stage: 2 }] })).toBe('15 of 22 right')
  })
})

describe('times and numbers in words', () => {
  it('minutes up to 90, then hours, then days', () => {
    const MIN = 60
    const HOUR = 3600
    const words = [89 * MIN, 90 * MIN, 2 * HOUR, 9.4 * HOUR, 11 * HOUR, 35.4 * HOUR, 36 * HOUR, 48 * HOUR, 7 * 24 * HOUR].map(minutesText)
    expect(words).toEqual(['89 minutes', 'about 1½ hours', 'about 2 hours', 'about 9½ hours', 'about 11 hours', 'about 35 hours', 'about 1½ days', 'about 2 days', 'about 7 days'])
  })
  it('the redo button says how many questions it gives', () => {
    expect([1, 10, 11, 80].map(redoText)).toEqual(['Redo the one I missed', 'Redo the 10 I missed', 'Redo 10 of the 11 I missed', 'Redo 10 of the 80 I missed'])
  })
})

describe('Progress', () => {
  const DAY = 86_400_000
  const result = (id: string, days: number, right: number, kind: SatResult['kind'] = 'quick'): SatResult => ({
    v: 1,
    id,
    kind,
    mode: 'practice',
    startedAt: Date.now() - days * DAY,
    endedAt: Date.now() - days * DAY,
    pauses: 0,
    awaySecs: 0,
    seenBefore: 0,
    modules: [{ section: 'math', stage: 0, limitSecs: null, usedSecs: 600, asked: 10, right, blank: 0 }],
    rows: Array.from({ length: 10 }, (_, i) => ({ r: `t/x.1/${i}/2/mc`, g: 'g', k: 'geo.circles' as const, l: 2 as const, a: 'A', ok: i < right, m: 0, s: 60 })),
  })
  it('shows nothing before the first result', () => {
    open('/progress')
    expect(document.querySelector('[data-sat-progress]')).toBeNull()
  })
  it('counts four weeks beside the four before, names what to work on, and links every result', () => {
    for (const r of [result('a', 1, 4), result('b', 27, 5), result('c', 29, 3), result('d', 80, 9), result('e', 90, 9), result('f', 91, 9), result('g', 2, 9, 'earlier')]) useStore.getState().addSatResult(r)
    open('/progress')
    const section = screen.getByRole('region', { name: 'SAT practice' })
    expect(section.textContent).toContain('60 questions answered')
    expect(section.textContent).toContain('Last four weeks: 9 of 20 right (45%)')
    expect(section.textContent).toContain('The four weeks before: 3 of 10 right (30%)')
    expect(section.textContent).not.toContain('Reading and Writing')
    expect(within(section).getByRole('link', { name: 'Circles' }).getAttribute('href')).toBe('/sat/skill/geo.circles')
    expect(section.querySelectorAll('a[href^="/sat/result/"]')).toHaveLength(7)
    expect(sectionCount(useStore.getState().satResults, 'rw', 0, Infinity)).toEqual({ right: 0, asked: 0 })
  })
})
