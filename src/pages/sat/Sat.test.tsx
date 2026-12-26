// @vitest-environment jsdom
/** SAT practice as she meets it: the hub on Home, a run, its result, and what stays hidden until it is live. */
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { installFakeCanvas } from '@/components/grapher/canvasTesting'
import { useKeypadStore } from '@/components/keypadStore'
import { resetWindowSize, setWindowSize, WINDOWS } from '@/components/layoutTesting'
import { ACTION_BUTTONS } from '@/components/sat/useKeypadRoom'
import { setSatGateForTests } from '@/content/sat/gate'
import { loadSatItems, satPool } from '@/content/sat/registry'
import { satSkillIds } from '@/content/sat/skills'
import { assemble } from '@/session/sat/assemble'
import { registerResultsBreak } from '@/session/breaks'
import {
  addWork,
  checkedCount,
  clearRun,
  loadRun,
  markChecked,
  newRun,
  nextQuestion,
  SAT_RUN_KEY,
  saveNewRun,
  saveRun,
  setAnswer,
  slotAt,
  slotItem,
  type SatRunState,
} from '@/session/sat/run'
import { resetStoreForTests, STORAGE_KEYS, useStore, type SatResult } from '@/store'
import { Home } from '../Home'
import { ReviewPage } from '../Review'
import SatResultPage from './SatResult'
import SatRunPage from './SatRun'
import SatSkillPage from './SatSkill'

function Path() {
  const { pathname } = useLocation()
  return <p data-testid="path">{pathname}</p>
}
const path = () => screen.getByTestId('path').textContent

function open(at: string) {
  return render(
    <MemoryRouter initialEntries={[at]}>
      <Path />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/c/:courseId" element={<Home />} />
        <Route path="/review/:reviewId" element={<ReviewPage />} />
        <Route path="/sat" element={<p>sat</p>} />
        <Route path="/sat/run" element={<SatRunPage />} />
        <Route path="/sat/skill/:skillId" element={<SatSkillPage />} />
        <Route path="/sat/result/:id" element={<SatResultPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

/** Saves an open run of three math questions, with choices or typed. */
function openRun(format: 'mc' | 'typed' = 'mc', count = 3): SatRunState {
  const built = assemble('quick', { section: 'math', count: 12 }, [], 5)
  const module = built.modules[0]!
  const slots = module.slots.filter((s) => slotItem(s)!.format === format).slice(0, count)
  const saved = saveNewRun(newRun('quick', { ...built, modules: [{ ...module, slots }] }, { seed: 5, now: Date.now() }))
  if (saved.how === 'elsewhere' || slots.length !== count) throw new Error('no run')
  return saved.run
}
const letter = (run: SatRunState, i: number, right: boolean) => {
  const item = slotItem(run.modules[0]!.slots[i]!)!
  if (item.format !== 'mc') throw new Error('no choices')
  return item.choices.find((c) => c.right === right)!.id
}
const radio = (id: string) => screen.getByRole<HTMLInputElement>('radio', { name: new RegExp(`^${id}: `) })
/** Milliseconds that passed for the screen beyond the test's own. */
let ahead = 0
/** She presses a button, half a second after the last thing she did. */
const press = (name: string | RegExp) => {
  ahead += 500
  fireEvent.click(screen.getByRole('button', { name }))
}

/** Another window goes on with the saved run and checks `count` questions; this window hears nothing of it. */
function otherWindowChecks(count: number) {
  const save = (run: SatRunState): SatRunState => {
    const saved = saveRun(run)
    if (saved.how === 'elsewhere') throw new Error('not the saved run')
    return saved.run
  }
  let run = loadRun()!
  if (slotAt(run).checked) run = save(nextQuestion(run)!)
  for (let i = 0; i < count; i++) {
    run = save(markChecked(addWork(setAnswer(run, 'A'), 20)))
    run = save(nextQuestion(run) ?? run)
  }
}
/** This device has no room for one key. */
function noRoomFor(key: string) {
  const real = Storage.prototype.setItem
  return vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, value: string) {
    if (k === key) throw new DOMException('full', 'QuotaExceededError')
    real.call(this, k, value)
  })
}

beforeAll(() => loadSatItems({ drafts: true }), 120_000)
beforeEach(() => {
  localStorage.clear()
  clearRun()
  resetStoreForTests()
  setSatGateForTests(true)
  window.scrollTo = vi.fn() as never
  ahead = 0
  const real = performance.now.bind(performance)
  vi.spyOn(performance, 'now').mockImplementation(() => real() + ahead)
})
afterEach(() => {
  cleanup()
  setSatGateForTests(null)
  resetWindowSize()
  vi.restoreAllMocks()
})

describe('while the gate is closed', () => {
  it('shows nothing of it: no hub, no run, no result, and the old reviews still open', () => {
    openRun()
    setSatGateForTests(false)
    open('/c/sat')
    expect(document.querySelector('[data-sat-hub], [data-sat-continue]')).toBeNull()
    expect(screen.queryByText('Quick 10')).toBeNull()
    for (const at of ['/sat/run', '/sat/skill/psda.percentages', '/sat/result/x']) {
      cleanup()
      open(at)
      expect(path()).toBe('/c/sat')
    }
    cleanup()
    open('/review/sat')
    expect(path()).toBe('/review/sat')
  })
})

describe('the run', () => {
  it('asks for an answer, then locks it, names the mistake and goes on', async () => {
    const run = openRun()
    open('/sat/run')
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toContain('1 of 3')
    press('Check')
    expect(screen.getByText('Pick an answer first. A guess costs nothing.')).toBeTruthy()

    const wrong = letter(run, 0, false)
    fireEvent.click(radio(wrong))
    expect(radio(wrong).checked).toBe(true)
    expect(screen.queryByText(/^Not quite/)).toBeNull()
    press('Check')
    expect(screen.getAllByText(/Not quite/).length).toBeGreaterThan(0)
    expect(radio(wrong).disabled).toBe(true)
    expect(radio(letter(run, 0, true)).getAttribute('aria-label')).toMatch(/the right answer/)
    expect(screen.queryByRole('button', { name: /^Cross out/ })).toBeNull()
    expect(useStore.getState().events).toEqual([
      expect.objectContaining({ t: 'final_answer', correct: false, pattern: expect.any(String) }),
      expect.objectContaining({ t: 'problem_done', moduleId: 'sat', finalCorrect: false }),
    ])

    press('Next')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('2 of 3')
    expect(radio('A').disabled).toBe(false)
  })

  it('crosses out and brings back, marks, and answers by key', async () => {
    const run = openRun()
    open('/sat/run')
    await screen.findByRole('heading', { level: 1 })
    press('Cross out B')
    expect(screen.getByRole('button', { name: 'Bring back B' }).getAttribute('aria-pressed')).toBe('true')
    expect(radio('B').getAttribute('aria-label')).toMatch(/crossed out/)
    fireEvent.keyDown(document.body, { key: 'b' })
    expect(radio('B').checked).toBe(true)
    expect(screen.getByRole('button', { name: 'Cross out B' })).toBeTruthy()
    press('Mark')
    expect(screen.getByRole('button', { name: 'Marked' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.keyDown(document.body, { key: letter(run, 0, true).toLowerCase() })
    fireEvent.keyDown(document.body, { key: 'Enter' })
    expect(radio(letter(run, 0, true)).disabled).toBe(true)
    ahead += 500
    fireEvent.keyDown(document.body, { key: 'Enter' })
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('2 of 3')
  })

  it('a double click on Check shows the explanation and stays there', async () => {
    const run = openRun()
    open('/sat/run')
    await screen.findByRole('heading', { level: 1 })
    fireEvent.click(radio(letter(run, 0, false)))
    const button = screen.getByRole('button', { name: 'Check' })
    fireEvent.click(button)
    fireEvent.click(button)
    fireEvent.keyDown(document.body, { key: 'Enter' })
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('1 of 3')
    expect(document.querySelector('[data-sat-explain="wrong"]')).toBeTruthy()
    press('Next')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('2 of 3')
  })

  it('takes a typed answer: refuses half a fraction, then checks it', async () => {
    const run = openRun('typed', 1)
    const item = slotItem(run.modules[0]!.slots[0]!)!
    if (item.format !== 'typed') throw new Error('not typed')
    open('/sat/run')
    const box = await screen.findByRole('textbox', { name: 'Your answer' })
    press('Check')
    expect(screen.getByText('Type an answer first. A guess costs nothing.')).toBeTruthy()
    fireEvent.change(box, { target: { value: '7/' } })
    press('Check')
    expect(screen.getByText(/^That is not a number yet\./)).toBeTruthy()
    expect(useStore.getState().events).toEqual([])
    fireEvent.change(box, { target: { value: item.accept[0]! } })
    press('Check')
    expect(screen.queryByRole('textbox', { name: 'Your answer' })).toBeNull()
    expect(useStore.getState().events).toContainEqual(expect.objectContaining({ t: 'problem_done', finalCorrect: true }))
  })

  it('with the keypad open nothing covers the box, and what Check says stands under it', async () => {
    openRun('typed', 1)
    open('/sat/run')
    const box = await screen.findByRole<HTMLInputElement>('textbox', { name: 'Your answer' })
    const row = () => document.querySelector<HTMLElement>('[data-sat-actions]')!
    expect(row().className).toContain('composer-sticky')
    // The keypad has a Check of its own (it sends what Enter sends), so the row of buttons gives way.
    act(() => useKeypadStore.getState().activate({ id: 'box', el: box, keys: [], inputMode: 'text' }))
    expect(row().className).toBe('sr-only')
    fireEvent.change(box, { target: { value: '7/' } })
    fireEvent.submit(box.form!)
    expect(document.querySelector('[data-sat-entry-line]')!.textContent).toMatch(/^That is not a number yet\./)
    act(() => useKeypadStore.getState().deactivate('box'))
    expect(row().className).toContain('composer-sticky')
    expect(screen.getAllByText(/^That is not a number yet\./)).toHaveLength(1)
  })

  it('keeps her place when she leaves, and Home brings her back', async () => {
    const run = openRun()
    open('/sat/run')
    await screen.findByRole('heading', { level: 1 })
    fireEvent.click(radio('C'))
    press(/^Leave/)
    expect(path()).toBe('/c/sat')
    const link = screen.getByRole('link', { name: /Continue/ })
    expect(screen.getByText('Quick 10, Math, question 1 of 3')).toBeTruthy()
    fireEvent.click(link)
    expect((await screen.findByRole<HTMLInputElement>('radio', { name: /^C: / })).checked).toBe(true)
    expect(loadRun()!.id).toBe(run.id)
  })

  it('has the calculator beside the question, and the answer waits', { timeout: 60_000 }, async () => {
    const canvas = installFakeCanvas()
    try {
      openRun()
      open('/sat/run')
      fireEvent.click(await screen.findByRole('radio', { name: /^C: / }))
      press('Calculator')
      const panel = screen.getByRole('region', { name: 'Calculator' })
      expect(await within(panel).findByLabelText('Row 1', {}, { timeout: 50_000 })).toBeTruthy()
      expect(path()).toBe('/sat/run')
      expect(radio('C').checked).toBe(true)
      expect(screen.getByRole('button', { name: 'Calculator', pressed: true })).toBeTruthy()
      // While she types in it in a low window the run's buttons give way (useKeypadRoom.ts).
      expect(document.querySelector('[data-sat-actions] > div')!.className).toContain(ACTION_BUTTONS)
    } finally {
      canvas.restore()
    }
  })

  it('counts the seconds she works, and a tap hides the clock', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance', 'Date'] })
    try {
      openRun()
      open('/sat/run')
      expect(screen.getByRole('button', { name: /^Time 0:00/ })).toBeTruthy()
      act(() => void vi.advanceTimersByTime(7000))
      press(/^Time 0:07/)
      expect(screen.getByRole('button', { name: 'Show the clock' })).toBeTruthy()
      expect(slotAt(loadRun()!).secs).toBeGreaterThanOrEqual(5)
    } finally {
      vi.useRealTimers()
    }
  })

  it('stops when another window goes on with it, and can take it back', async () => {
    openRun()
    open('/sat/run')
    await screen.findByRole('heading', { level: 1 })
    expect(saveRun(setAnswer(loadRun()!, 'D')).how).toBe('saved')
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: SAT_RUN_KEY })))
    expect(screen.getByRole('heading', { name: 'This set is open in another window' })).toBeTruthy()
    press('Use it here')
    expect(radio('D').checked).toBe(true)
  })

  it('has formulas and the scratch pad behind More, and ends early with what she checked', async () => {
    const run = openRun()
    open('/sat/run')
    await screen.findByRole('heading', { level: 1 })
    press('More')
    press('Formulas')
    expect(within(screen.getByRole('dialog', { name: 'Formulas' })).getAllByRole('img').length).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(radio(letter(run, 0, true)))
    press('Check')
    press('More')
    press('End it and see what I did')
    await waitFor(() => expect(path()).toBe(`/sat/result/${run.id}`))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('1 of 1 right')
    expect(loadRun()).toBeNull()
  })

  it('does not end a run that another window took further', async () => {
    const run = openRun('mc', 6)
    open('/sat/run')
    await screen.findByRole('heading', { level: 1 })
    fireEvent.click(radio(letter(run, 0, true)))
    press('Check')
    otherWindowChecks(4)
    press('More')
    press('End it and see what I did')
    expect(screen.getByRole('heading', { name: 'This set is open in another window' })).toBeTruthy()
    expect(useStore.getState().satResults).toEqual([])
    expect(checkedCount(loadRun()!)).toBe(5)
  })

  it('fits a phone: one action row, no app tabs under it', async () => {
    setWindowSize(...WINDOWS.phone)
    openRun()
    open('/sat/run')
    await screen.findByRole('heading', { level: 1 })
    expect(document.querySelectorAll('[data-primary-action]')).toHaveLength(1)
    expect(within(document.querySelector<HTMLElement>('[data-sat-bar]')!).getAllByRole('button')).toHaveLength(4)
  })

  it('without an open run goes to the hub', () => {
    open('/sat/run')
    expect(path()).toBe('/c/sat')
  })
})

describe('to the end', () => {
  it('shows how it went, every question with its explanation, and no score', async () => {
    const run = openRun()
    open('/sat/run')
    await screen.findByRole('heading', { level: 1 })
    for (let i = 0; i < 3; i++) {
      fireEvent.click(radio(letter(run, i, i !== 1)))
      press('Check')
      press(i === 2 ? 'See how you did' : 'Next')
    }
    await waitFor(() => expect(path()).toBe(`/sat/result/${run.id}`))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('2 of 3 right')
    expect(screen.getByText(/^This is not a score\./)).toBeTruthy()
    expect(screen.getByText(/SAT® is a trademark/)).toBeTruthy()
    expect(await screen.findByRole('button', { name: 'Redo the one I missed' })).toBeTruthy()
    press('Missed (1)')
    const rows = document.querySelectorAll('[data-sat-row]')
    expect([...rows].map((r) => r.getAttribute('data-sat-row'))).toEqual(['wrong'])
    fireEvent.click(within(rows[0] as HTMLElement).getByRole('button'))
    expect(radio(letter(run, 1, false)).disabled).toBe(true)
    expect(useStore.getState().events.filter((e) => e.t === 'set_done').length).toBeLessThanOrEqual(1)
  })

  it('shows her result at once; its Done brings the announced break once, however often she taps', async () => {
    const run = openRun('mc', 1)
    let go = () => {}
    const shown = vi.fn((then: () => void) => void (go = then))
    const AD = 'A short ad plays first.'
    const remove = registerResultsBreak({ notice: () => AD, run: shown })
    try {
      open('/sat/run')
      await screen.findByRole('heading', { level: 1 })
      fireEvent.click(radio(letter(run, 0, true)))
      press('Check')
      press('See how you did')
      expect(path()).toBe(`/sat/result/${run.id}`)
      expect(useStore.getState().satResults).toHaveLength(1)
      const done = await screen.findByRole('button', { name: 'Done', description: AD })
      expect(shown).not.toHaveBeenCalled()
      fireEvent.click(done)
      fireEvent.click(done)
      expect(shown).toHaveBeenCalledTimes(1)
      expect(path()).toBe(`/sat/result/${run.id}`)
      act(() => go())
      expect(path()).toBe('/c/sat')
    } finally {
      remove()
    }
  })

  it('does not start over a result this device could not keep, unless she says so', async () => {
    const run = openRun('mc', 1)
    const full = noRoomFor(STORAGE_KEYS.satResults)
    open('/sat/run')
    await screen.findByRole('heading', { level: 1 })
    fireEvent.click(radio(letter(run, 0, false)))
    press('Check')
    press('See how you did')
    const again = async () => {
      ahead += 500
      fireEvent.click(await screen.findByRole('button', { name: 'Redo the one I missed' }))
    }
    await again()
    const dialog = await screen.findByRole('dialog', { name: 'Your last set is not saved yet' })
    expect(localStorage.getItem(SAT_RUN_KEY)).toContain(run.id)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Not now' }))
    expect(path()).toBe(`/sat/result/${run.id}`)
    expect(localStorage.getItem(SAT_RUN_KEY)).toContain(run.id)
    await again()
    fireEvent.click(await screen.findByRole('button', { name: 'Start the new one anyway' }))
    await waitFor(() => expect(path()).toBe('/sat/run'))
    expect(loadRun()!.id).not.toBe(run.id)
    full.mockRestore()
  })

  it('starts at once when the device has room again, with the old result kept', async () => {
    const run = openRun('mc', 1)
    const full = noRoomFor(STORAGE_KEYS.satResults)
    open('/sat/run')
    await screen.findByRole('heading', { level: 1 })
    fireEvent.click(radio(letter(run, 0, false)))
    press('Check')
    press('See how you did')
    await screen.findByRole('button', { name: 'Redo the one I missed' })
    full.mockRestore()
    press('Redo the one I missed')
    await waitFor(() => expect(path()).toBe('/sat/run'))
    expect(localStorage.getItem(STORAGE_KEYS.satResults)).toContain(run.id)
    expect(loadRun()!.id).not.toBe(run.id)
  })

  it('an unknown result, and an earlier set', () => {
    open('/sat/result/nothing')
    expect(path()).toBe('/c/sat')
    cleanup()
    const earlier: SatResult = {
      v: 1,
      id: 'earlier-7',
      kind: 'earlier',
      mode: 'practice',
      startedAt: 1,
      endedAt: 2,
      pauses: 0,
      awaySecs: 0,
      seenBefore: 0,
      modules: [{ section: 'math', stage: 0, limitSecs: null, usedSecs: 0, asked: 14, right: 9, blank: 0 }],
      earlier: [{ domain: 'algebra', right: 9, finished: 14 }],
    }
    useStore.getState().addSatResult(earlier)
    open('/sat/result/earlier-7')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('9 of 14 right first try')
  })
})

describe('the hub', () => {
  it('stands in place of the old sets: one filled start, all skills, the notice, and nothing of a class set', async () => {
    open('/c/sat')
    expect(await screen.findByRole('heading', { name: 'Quick 10' })).toBeTruthy()
    expect(document.querySelectorAll('[data-sat-hub] [data-primary-action]')).toHaveLength(1)
    expect(screen.queryByRole('button', { name: /^Start a set/ })).toBeNull()
    expect(screen.queryByText(/Redo what I missed/)).toBeNull()
    expect(screen.getAllByText(/SAT® is a trademark/)).toHaveLength(1)
    // A skill with questions has a button, one without has none and says nothing about it.
    expect(screen.getAllByRole('button', { name: 'Practice Percentages', hidden: true }).length).toBeGreaterThan(0)
    expect(screen.queryByText(/coming/i)).toBeNull()
  })

  it('starts a run of the section she picked', async () => {
    open('/c/sat')
    fireEvent.click(await screen.findByRole('radio', { name: 'Math' }))
    press(/Start Quick 10/)
    await waitFor(() => expect(path()).toBe('/sat/run'))
    expect(loadRun()!.modules.map((m) => m.section)).toEqual(['math'])
  })

  it('asks before it puts away an open run', async () => {
    const run = openRun()
    open('/c/sat')
    fireEvent.click(await screen.findByRole('button', { name: /Start Quick 10/ }))
    const dialog = screen.getByRole('dialog', { name: 'You have a set open' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(loadRun()!.id).toBe(run.id)
    press(/Start Quick 10/)
    press('End it and start the new one')
    await waitFor(() => expect(path()).toBe('/sat/run'))
    expect(loadRun()!.id).not.toBe(run.id)
  })

  it('keeps what another window checked while the question was open', async () => {
    const run = openRun('mc', 8)
    open('/sat/skill/geo.circles')
    fireEvent.click(await screen.findByRole('button', { name: /^Start 10/ }))
    expect(screen.getByRole('dialog').textContent).toContain('You have not checked a question in it yet')
    otherWindowChecks(7)
    press('End it and start the new one')
    await waitFor(() => expect(loadRun()?.id).not.toBe(run.id))
    expect(useStore.getState().satResults.map((r) => [r.id, r.modules[0]!.asked])).toEqual([[run.id, 7]])
  })

  it('opens for the reading class too, on its section, and Home has one SAT tab', async () => {
    open('/c/satrw')
    expect((await screen.findByRole<HTMLInputElement>('radio', { name: 'Reading and Writing' })).checked).toBe(true)
    const classes = within(screen.getByRole('group', { name: 'Classes' })).getAllByRole('button')
    expect(classes.map((b) => b.textContent).filter((t) => t?.includes('SAT'))).toEqual(['SAT Prep'])
  })

  it('old set links lead to it; the Unit 1 review stays', () => {
    for (const id of ['sat', 'sat-practice', 'sat-algebra']) {
      open(`/review/${id}`)
      expect(path()).toBe('/sat')
      cleanup()
    }
    open('/review/unit1')
    expect(path()).toBe('/review/unit1')
  })
})

describe('one skill', () => {
  it('starts nothing by itself', async () => {
    open('/sat/skill/psda.percentages')
    expect(await screen.findByRole('button', { name: /Start 10 questions/ })).toBeTruthy()
    expect(loadRun()).toBeNull()
    press(/Start 10 questions/)
    await waitFor(() => expect(path()).toBe('/sat/run'))
    expect(loadRun()!.modules[0]!.slots.every((s) => s.skill === 'psda.percentages')).toBe(true)
  })
  it.each(['rw.rs', 'rw.coe-data', 'rw.tsp', 'geo.circles'])('%s: the button says how many there will be', { timeout: 30_000 }, async (skill) => {
    open(`/sat/skill/${skill}`)
    const button = await screen.findByRole('button', { name: /^Start \d+ questions?/ })
    const said = Number(/\d+/.exec(button.textContent!)![0])
    fireEvent.click(button)
    await waitFor(() => expect(path()).toBe('/sat/run'), { timeout: 10_000 })
    expect(loadRun()!.modules[0]!.slots).toHaveLength(said)
  })
  it('says so when it has no questions, and an unknown one goes to the hub', async () => {
    // While a skill still waits for its questions.
    const empty = satSkillIds().find((id) => satPool(id, 'practice').length === 0)
    if (empty) {
      open(`/sat/skill/${empty}`)
      expect(await screen.findByText('There are no questions for this skill yet.')).toBeTruthy()
    }
    cleanup()
    open('/sat/skill/nope')
    expect(path()).toBe('/c/sat')
  })
})
