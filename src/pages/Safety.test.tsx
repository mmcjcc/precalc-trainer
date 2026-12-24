// @vitest-environment jsdom
/** A screen that fails, a problem closed in another tab, a bad link, a device that does not save (docs/progress/app-safety.md). */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppShell } from '@/App'
import { useKeypadStore } from '@/components/keypadStore'
import { generateProblem } from '@/content'
import { problemPath } from '@/problem/url'
import { loadActiveSet, saveActiveSet, type ActiveSet } from '@/session/activeSet'
import { returningStudent } from '@/session/firstRunTesting'
import { resetStoreForTests, useStore } from '@/store'
import { createReviewSession, loadReview, saveReview } from './review/session'
import type { FlowProps } from './flows/types'

const BAD = 12345
/** Seeds with a problem of their own: thrown once a line is in it, by the page around the flow, by the generator. */
const LATE = 12346
const PAGE = 12347
const NOT_MADE = 12348

// Some inequalities throw; the others show their seed. The rest of the app is the real one.
vi.mock('./flows/InequalityFlow', () => ({
  InequalityFlow: ({ instance, attempt }: FlowProps) => {
    if (instance.seed === 12345) throw new Error('boom')
    if (instance.seed === 12346 && attempt?.steps.length) throw new Error('boom')
    return (
      <p>
        inequality {instance.seed}, {attempt ? 'open' : 'not open'}
      </p>
    )
  },
}))
vi.mock('./Home', async (original) => {
  const { Home } = await original<typeof import('./Home')>()
  return { Home: () => part('home') ?? <Home /> }
})
vi.mock('./Module', () => ({
  ModulePage: () => {
    throw new Error('boom')
  },
}))
vi.mock('./flows/LeaveProblemSheet', () => ({
  LeaveProblemSheet: () => {
    if (window.location.hash === '#sheet-fails') throw new Error('boom')
    return null
  },
}))
vi.mock('@/content', async (original) => {
  const real = await original<typeof import('@/content')>()
  return {
    ...real,
    generateProblem: (...args: Parameters<typeof real.generateProblem>) => {
      if (args[2] === 12348) throw new Error('no such problem')
      return real.generateProblem(...args)
    },
  }
})
const failing = vi.hoisted(() => ({ parts: new Set<string>() }))
vi.mock('@/components/juice/JuiceLayers', () => ({ JuiceLayers: () => part('juice') }))
vi.mock('@/components/MathKeypad', () => ({ MathKeypad: () => part('keypad') }))
vi.mock('@/components/Toast', () => ({ Toasts: () => part('toasts') }))
vi.mock('@/components/juice/useJuice', async (original) => ({
  ...(await original<typeof import('@/components/juice/useJuice')>()),
  useJuice: () => void part('sounds'),
}))
vi.mock('@/components/NavRail', async (original) => {
  const { NavRail } = await original<typeof import('@/components/NavRail')>()
  return { NavRail: (props: Parameters<typeof NavRail>[0]) => part('navigation') ?? <NavRail {...props} /> }
})
function part(name: string): null {
  if (failing.parts.has(name)) throw new Error(`${name} failed`)
  return null
}
vi.mock('@/components/Graph', () => ({ Graph: () => null }))

function Path() {
  const { pathname } = useLocation()
  return <p data-testid="path">{pathname}</p>
}
const path = () => screen.getByTestId('path').textContent

function renderAt(at: string) {
  return render(
    <MemoryRouter initialEntries={[at]}>
      <Path />
      <AppShell />
    </MemoryRouter>,
  )
}

const LAZY = { timeout: 120_000 }
const link = (seed: number) => problemPath('inequalities', 'ineq.linear', seed)
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const toasts = () => useStore.getState().toasts.map((t) => t.message)

beforeAll(async () => {
  await import('./Problem')
  await import('./SetPage')
  await import('./Review')
}, 120_000)

beforeEach(() => {
  resetStoreForTests()
  localStorage.clear()
  failing.parts.clear()
  window.location.hash = ''
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

describe('a screen that fails', () => {
  it('a problem: the navigation stays, the problem is named, and another one like it opens', async () => {
    renderAt(link(BAD))
    expect(await screen.findByText('This problem hit a snag', {}, LAZY)).toBeTruthy()
    expect(screen.getByText(/It is not your work/)).toBeTruthy()
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeTruthy()
    expect(screen.getByText(/this names the problem: inequalities\/ineq\.linear\/9ix/)).toBeTruthy()
    click('Another one like it')
    expect(await screen.findByText(/^inequality \d+, open$/, {}, LAZY)).toBeTruthy()
    expect(path()).toMatch(/^\/p\/inequalities\/ineq\.linear\//)
    expect(screen.queryByText('This problem hit a snag')).toBeNull()
  }, 180_000)

  it('whichever way she leaves it, Home does not offer the way back into it', async () => {
    renderAt(link(LATE))
    await screen.findByText(`inequality ${LATE}, open`, {}, LAZY)
    act(() => {
      useStore.getState().acceptStep({ text: 'x < 1' })
    })
    expect(screen.getByText('This problem hit a snag')).toBeTruthy()
    // Not with the card's own Home.
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Home' }))
    expect(path()).toBe('/')
    expect(useStore.getState().attempt).toBeNull()
    expect(useStore.getState().events.map((e) => e.t)).toEqual(['step_accepted', 'problem_abandoned'])
    expect(screen.queryByText(/hit a snag/)).toBeNull()
    expect(screen.queryByText(/Continue/)).toBeNull()
  }, 180_000)

  it('never closes another problem she has work in', async () => {
    renderAt(link(777))
    await screen.findByText('inequality 777, open', {}, LAZY)
    act(() => useStore.getState().acceptStep({ text: 'x < 1' }))
    const other = useStore.getState().attempt!.id
    cleanup()
    renderAt(link(BAD))
    await screen.findByText('This problem hit a snag', {}, LAZY)
    expect(useStore.getState().attempt?.id).toBe(other)
  }, 180_000)

  it('what fails around the flow gets the same card', async () => {
    window.location.hash = '#sheet-fails'
    renderAt(link(PAGE))
    expect(await screen.findByText('This problem hit a snag', {}, LAZY)).toBeTruthy()
    expect(screen.getByText(/What you did in it counts as unfinished/)).toBeTruthy()
    expect(useStore.getState().attempt).toBeNull()
  }, 180_000)

  /** A set with this problem first. */
  function startSet(first: number) {
    const problems = [first, 777].map((seed) => ({ moduleId: 'inequalities', templateId: 'ineq.linear', seed, flags: '', pick: 'unit' as const }))
    const set: ActiveSet = {
      version: 1,
      id: 'set-test',
      courseId: 'precalc',
      startedAt: Date.now(),
      timed: false,
      problems,
      index: 0,
      attemptIds: [null, null],
      status: ['pending', 'pending'],
    }
    saveActiveSet(set)
    renderAt('/set')
  }

  it('in a set: Skip it goes on to the next problem', async () => {
    startSet(BAD)
    await screen.findByText('This problem hit a snag', {}, LAZY)
    expect(screen.queryByRole('button', { name: 'Another one like it' })).toBeNull()
    click('Skip it')
    expect(await screen.findByText('inequality 777, open', {}, LAZY)).toBeTruthy()
    expect(loadActiveSet()).toMatchObject({ index: 1, status: ['skipped', 'pending'] })
  }, 180_000)

  it('in a set: Home skips it too, so the set does not open on it again', async () => {
    startSet(BAD)
    await screen.findByText('This problem hit a snag', {}, LAZY)
    click('Home')
    expect(path()).toBe('/')
    expect(loadActiveSet()).toMatchObject({ index: 1, status: ['skipped', 'pending'] })
  }, 180_000)

  it('in a set: a problem that cannot be made can be skipped', async () => {
    startSet(NOT_MADE)
    expect(await screen.findByText(/the app could not make this problem/, {}, LAZY)).toBeTruthy()
    expect(path()).toBe('/set')
    expect(toasts()).toEqual([])
    click('Skip it')
    expect(await screen.findByText('inequality 777, open', {}, LAZY)).toBeTruthy()
    expect(loadActiveSet()).toMatchObject({ index: 1, status: ['skipped', 'pending'] })
  }, 180_000)

  it.each([
    [BAD, /the app could not show this problem/],
    [NOT_MADE, /the app could not make this problem/],
  ])('in a review: problem %d can be skipped', async (seed, words) => {
    const session = createReviewSession('unit1', { count: 10, timed: false, testModeBefore: false })
    session.problems[0] = { ...session.problems[0]!, moduleId: 'inequalities', templateId: 'ineq.linear', seed }
    session.problems[1] = { ...session.problems[1]!, moduleId: 'inequalities', templateId: 'ineq.linear', seed: 777 }
    saveReview(session)
    renderAt('/review/unit1')
    expect(await screen.findByText(words, {}, LAZY)).toBeTruthy()
    click('Skip it')
    expect(await screen.findByText('inequality 777, open', {}, LAZY)).toBeTruthy()
    expect(loadReview('unit1')).toMatchObject({ index: 1 })
    expect(toasts()).toEqual([])
  }, 180_000)

  it('the card is read out without its buttons, and the keyboard starts at its heading', async () => {
    renderAt(link(BAD))
    const heading = await screen.findByRole('heading', { name: 'This problem hit a snag' }, LAZY)
    expect(document.activeElement).toBe(heading)
    expect(within(screen.getByRole('alert')).queryByRole('button')).toBeNull()
  }, 180_000)

  it('Home that failed: Home on the card tries it again', async () => {
    failing.parts.add('home')
    renderAt('/')
    expect(screen.getByText('This page hit a snag')).toBeTruthy()
    failing.parts.clear()
    fireEvent.click(within(screen.getByRole('main')).getByRole('link', { name: 'Home' }))
    expect(screen.queryByText('This page hit a snag')).toBeNull()
  })

  it.each(['juice', 'keypad', 'toasts', 'sounds', 'navigation'])('%s that fails leaves the page alone', async (name) => {
    failing.parts.add(name)
    renderAt(link(777))
    expect(await screen.findByText('inequality 777, open', {}, LAZY)).toBeTruthy()
    expect(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Home' })).toBeTruthy()
  }, 180_000)

  it('the keypad that fails: the box she is in gets the phone keyboard', () => {
    const el = document.body.appendChild(document.createElement('input'))
    el.setAttribute('inputmode', 'none')
    el.focus()
    useKeypadStore.getState().activate({ id: 'box', el, keys: [], inputMode: 'text' })
    failing.parts.add('keypad')
    renderAt('/progress')
    expect(el.getAttribute('inputmode')).toBe('text')
    expect(document.activeElement).toBe(el)
    expect(useKeypadStore.getState().target).toBeNull()
    el.remove()
  })

  it('a page: only that page is down, and going anywhere else clears it', async () => {
    renderAt('/m/inequalities')
    expect(screen.getByText('This page hit a snag')).toBeTruthy()
    expect(screen.getByText('Your work is saved on this device.')).toBeTruthy()
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Progress' }))
    expect(screen.queryByText('This page hit a snag')).toBeNull()
    expect(screen.getByRole('heading', { level: 1, name: 'Progress' })).toBeTruthy()
  }, 180_000)
})

describe('a bad problem link', () => {
  it('goes Home and says so, once', async () => {
    renderAt('/p/inequalities/ineq.nope/9ix')
    await vi.waitFor(() => expect(path()).toBe('/'), LAZY)
    expect(toasts()).toEqual(['That problem link did not work.'])
  }, 180_000)
})

describe('a problem that changed in another tab', () => {
  /** What syncTabs puts into the state when the other tab finished this attempt (store/tabs.test.ts). */
  const closeIt = (why: 'finished' | 'reset') =>
    act(() => {
      const id = useStore.getState().attempt!.id
      useStore.setState({ attempt: null, closedElsewhere: { attemptId: id, why } })
    })

  it('finished there: the page says so, and can start it again', async () => {
    renderAt(link(777))
    await screen.findByText('inequality 777, open', {}, LAZY)
    const first = useStore.getState().attempt!.id
    closeIt('finished')
    expect(screen.getByText('You finished this problem in another tab')).toBeTruthy()
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 5000)
    click('Start it again')
    expect(screen.getByText('inequality 777, open')).toBeTruthy()
    expect(useStore.getState().attempt!.id).not.toBe(first)
  }, 180_000)

  it('reset there: the page says that', async () => {
    renderAt(link(777))
    await screen.findByText('inequality 777, open', {}, LAZY)
    closeIt('reset')
    expect(screen.getByText('Your progress was reset in another tab')).toBeTruthy()
    click('Home')
    expect(path()).toBe('/')
  }, 180_000)

  it('another problem open there: she is told once, and what to do', async () => {
    renderAt(link(777))
    await screen.findByText('inequality 777, open', {}, LAZY)
    act(() => useStore.setState({ otherAttemptId: 'x#1' }))
    act(() => useStore.setState({ otherAttemptId: 'x#1', toasts: useStore.getState().toasts }))
    expect(toasts()).toEqual(['You opened another problem in a different tab.'])
  }, 180_000)
})

describe('a device that does not save', () => {
  it.each(['/', '/progress'])('a fixed line on %s while it lasts', (at) => {
    returningStudent()
    renderAt(at)
    expect(screen.queryByText(/Not saving on this device/)).toBeNull()
    act(() => useStore.setState({ storageOk: false }))
    expect(screen.getByText('Not saving on this device. Export a backup.')).toBeTruthy()
    act(() => useStore.setState({ storageOk: true, outdated: true }))
    expect(screen.getByText('This page is not saving.')).toBeTruthy()
    act(() => useStore.setState({ outdated: false }))
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

it('the mocked problem is a real one', () => {
  expect(generateProblem('inequalities', 'ineq.linear', BAD, {}).kind).toBe('inequality')
})
