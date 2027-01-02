// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import '@/content'
import { getCourse, MODULES, modulesInUnit } from '@/content'
import { ERROR_PATTERNS } from '@/engine'
import { CALC_LABEL, CHIP_LABEL } from '@/shared/types'
import { defaultUnit } from '@/session/firstRun'
import { returningStudent } from '@/session/firstRunTesting'
import { resetStoreForTests, useStore, type Ev } from '@/store'
import App, { AppShell } from './App'

const PIN_1234 = '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4'
/** Lazy routes transform on first use; give them the long timeout. */
const LAZY = { timeout: 120000 }

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell />
    </MemoryRouter>,
  )
}

beforeAll(async () => {
  await import('./pages/Drill')
}, 120000)

beforeEach(() => {
  resetStoreForTests()
  returningStudent()
  delete window.__PRECALC_CONFIG__
  window.location.hash = ''
})

afterEach(() => {
  delete window.__PRECALC_CONFIG__
})

describe('App routes', () => {
  it('renders Home with the unit path, its modules, weak-spot practice and the current nav item marked', () => {
    renderAt('/')
    expect(screen.getByRole('heading', { level: 1, name: 'Math & Science Trainer' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Math & Science Trainer' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Practice weak spots/ })).toBeTruthy()
    // A returning student with no unit chosen lands where defaultUnit says: its path (a stop per problem type) and its module pages.
    const landing = defaultUnit(getCourse('precalc')!, false)
    const path = screen.getByRole('list', { name: `Path through ${landing.label}` })
    expect(path.querySelectorAll('[data-path-stop]')).toHaveLength(modulesInUnit(landing).flatMap((m) => m.templates).length)
    expect(within(screen.getByRole('region', { name: 'Topics in this unit' })).getAllByRole('link')).toHaveLength(modulesInUnit(landing).length)
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getByRole('link', { name: 'Home' }).getAttribute('aria-current')).toBe('page')
    expect(within(nav).getByRole('link', { name: 'Progress' }).getAttribute('aria-current')).toBeNull()
  })

  it('marks Home current on a class deep link', () => {
    renderAt('/c/chemistry/ch5')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getByRole('link', { name: 'Home' }).getAttribute('aria-current')).toBe('page')
    expect(within(nav).getByRole('link', { name: 'Progress' }).getAttribute('aria-current')).toBeNull()
    expect(screen.getByRole('button', { name: 'Chemistry', pressed: true })).toBeTruthy()
    expect(document.querySelector('[data-unit-picker]')!.getAttribute('aria-label')).toMatch(/^Chapter 5: /)
  })

  it('shows a Continue card that links back to the unfinished problem', () => {
    const mod = MODULES.find((m) => m.templates.length > 0)!
    const t = mod.templates[0]!
    useStore.getState().startAttempt({
      problemId: `${mod.id}/${t.id}@${t.version}/abc`,
      moduleId: mod.id,
      templateId: t.id,
      skill: t.id,
      seed: 'abc',
      difficulty: 'f',
      genVersion: t.version,
    })
    useStore.getState().acceptStep({ text: 'x = 1' })
    renderAt('/')
    expect(screen.getByText(/1 step done/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Continue' }).getAttribute('href')).toBe(`/p/${mod.id}/${t.id}/abc?d=f`)
  })

  it('opens the Unit 1 review from /review/unit1', async () => {
    renderAt('/review/unit1')
    expect(await screen.findByRole('heading', { level: 1, name: 'Unit 1 review' }, LAZY)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Start the set' })).toBeTruthy()
    expect((screen.getByRole('radio', { name: '12' }) as HTMLInputElement).checked).toBe(true)
  }, 120000)

  it('renders a module page with a Start button per template', () => {
    const mod = MODULES.find((m) => m.templates.length > 0)!
    renderAt(`/m/${mod.id}`)
    expect(screen.getByRole('heading', { level: 1, name: mod.title })).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Start' })).toHaveLength(mod.templates.length)
  })

  it('renders Progress with named error patterns and backup controls', () => {
    const now = Date.now()
    const events: Ev[] = [
      { t: 'step_rejected', at: now, attemptId: 'a1', skill: 'ineq.any', stepIdx: 0, pattern: 'no_sign_flip' },
      { t: 'drill_answer', at: now, skill: 'powers-roots', correct: true, kind: 'legal' },
    ]
    useStore.setState({ events })
    renderAt('/progress')
    expect(screen.getByRole('heading', { level: 1, name: 'Progress' })).toBeTruthy()
    expect(screen.getByRole('rowheader', { name: ERROR_PATTERNS.no_sign_flip.title })).toBeTruthy()
    expect(screen.getByText('1 of 1 right (100%)')).toBeTruthy()
    expect(screen.getByText('No backup from this device yet.')).toBeTruthy()
    expect(screen.getByText(/^A backup holds your progress and mistakes/).textContent).toMatch(/does not hold a problem or a set you are in the middle of/)
    // The file is named after the app and the day.
    const names: string[] = []
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      names.push(this.download)
    })
    URL.createObjectURL = () => 'blob:x'
    URL.revokeObjectURL = () => {}
    try {
      fireEvent.click(screen.getByRole('button', { name: 'Download backup (.json)' }))
    } finally {
      click.mockRestore()
    }
    expect(names).toEqual([expect.stringMatching(/^math-science-trainer-backup-\d{4}-\d\d-\d\d\.json$/)])
  })

  it('imports a pasted backup and reports the result', () => {
    const now = Date.now()
    useStore.setState({ events: [{ t: 'drill_answer', at: now, skill: 'f', correct: true, kind: 'legal' }] })
    const json = useStore.getState().exportJson()
    resetStoreForTests()
    renderAt('/progress')
    fireEvent.change(screen.getByLabelText('…or paste the backup text'), { target: { value: json } })
    fireEvent.click(screen.getByRole('button', { name: 'Import and merge' }))
    expect(screen.getByText(/Merged — 1 event added/)).toBeTruthy()
    expect(useStore.getState().events).toHaveLength(1)
  })

  it('renders Settings and saves the calculator and a reset', () => {
    useStore.setState({ events: [{ t: 'drill_answer', at: Date.now(), skill: 'f', correct: true, kind: 'legal' }] })
    renderAt('/settings')
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: CALC_LABEL.nspire }))
    expect(useStore.getState().settings.calculator).toBe('nspire')
    fireEvent.click(screen.getByRole('switch', { name: 'Test mode' }))
    expect(useStore.getState().settings.testMode).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Reset progress…' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Yes, reset everything' }))
    expect(useStore.getState().events).toHaveLength(0)
  })

  it('renders the Drill and records an answer in the store', async () => {
    renderAt('/drill')
    await screen.findByRole('heading', { level: 1, name: 'Properties drill' }, LAZY)
    const legal = screen.queryByRole('button', { name: 'Legal' })
    if (legal) fireEvent.click(legal)
    else fireEvent.click(screen.getByRole('button', { name: CHIP_LABEL.add_sub }))
    const answers = useStore.getState().events.filter((e) => e.t === 'drill_answer')
    expect(answers).toHaveLength(1)
    expect(answers[0]).toMatchObject({ kind: legal ? 'legal' : 'property' })
    expect(screen.getByText(/^[01] of 1 right$/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Next' })).toBeTruthy()
  }, 120000)
})

describe('PIN gate', () => {
  it('rejects a wrong PIN, then unlocks with 1234 and returns to the deep link', async () => {
    window.__PRECALC_CONFIG__ = { pinHash: PIN_1234 }
    window.location.hash = '#/progress'
    render(<App />)
    const input = screen.getByLabelText('PIN')
    expect(input.getAttribute('inputmode')).toBe('numeric')
    expect(input.getAttribute('type')).toBe('password')
    fireEvent.click(screen.getByRole('button', { name: 'Show PIN' }))
    expect(screen.getByLabelText('PIN').getAttribute('type')).toBe('text')

    fireEvent.change(input, { target: { value: '0000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Unlock' }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/doesn't match/)
    expect(useStore.getState().auth.ok).toBe(false)

    fireEvent.change(screen.getByLabelText('PIN'), { target: { value: '1234' } })
    fireEvent.click(screen.getByRole('button', { name: 'Unlock' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Progress' }, LAZY)).toBeTruthy()
    expect(useStore.getState().auth.ok).toBe(true)
  }, 120000)

  it('shows no gate when pinHash is empty', () => {
    window.__PRECALC_CONFIG__ = { pinHash: '' }
    render(<App />)
    expect(screen.queryByLabelText('PIN')).toBeNull()
    expect(screen.getByRole('button', { name: /^Practice weak spots/ })).toBeTruthy()
  })
})

describe('Sign out (Container Apps sign-in)', () => {
  it('offers no sign-out link when the server configures none', () => {
    window.__PRECALC_CONFIG__ = { pinHash: '' }
    renderAt('/settings')
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Sign out' })).toBeNull()
  })

  it("links to the sign-in layer's logout when configured", () => {
    window.__PRECALC_CONFIG__ = { pinHash: '', signOutUrl: '/.auth/logout?post_logout_redirect_uri=/' }
    renderAt('/settings')
    const link = screen.getByRole('link', { name: 'Sign out' })
    expect(link.getAttribute('href')).toBe('/.auth/logout?post_logout_redirect_uri=/')
  })

  it.each(['//example.com/logout', '/\\example.com/logout', 'https://example.com/logout', 'javascript:alert(1)'])(
    'ignores the sign-out URL %s, which leaves the site',
    (signOutUrl) => {
      window.__PRECALC_CONFIG__ = { pinHash: '', signOutUrl }
      renderAt('/settings')
      expect(screen.queryByRole('link', { name: 'Sign out' })).toBeNull()
    },
  )
})
