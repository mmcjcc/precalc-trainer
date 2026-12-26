// @vitest-environment jsdom
/** The store app (STORE): rewards are on until she switches them off; the family web app is the other test file. */
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setSatGateForTests } from '@/content/sat/gate'
import { resetStoreForTests, useStore } from '@/store'
import { Home } from '@/pages/Home'
import { SettingsPage } from '@/pages/Settings'

vi.mock('@/edition', () => ({
  EDITION: 'store',
  STORE: true,
}))

beforeEach(() => {
  // The old SAT sets, as they are until the new practice is live (pages/sat/Sat.test.tsx has what comes after).
  setSatGateForTests(false)
  resetStoreForTests()
})

describe('the store app', () => {
  it('SAT sets leave Test mode as she set it, on or off, and the page carries the SAT notice', { timeout: 120_000 }, () => {
    for (const testMode of [false, true]) {
      resetStoreForTests()
      localStorage.removeItem('pct.review.sat')
      localStorage.removeItem('pct.review.sat-algebra')
      useStore.getState().setSettings({ courseId: 'sat', testMode })
      const home = () =>
        render(
          <MemoryRouter>
            <Home />
          </MemoryRouter>,
        )
      const first = home()
      expect(screen.getAllByText(/SAT® is a trademark registered by the College Board/)).toHaveLength(1)
      // The switch starts where her setting is: turn it to the other one.
      fireEvent.click(screen.getByRole('switch', { name: 'Optional timer' }))
      fireEvent.click(screen.getByRole('button', { name: 'Start SAT practice set' }))
      expect(JSON.parse(localStorage.getItem('pct.review.sat')!)).toMatchObject({ timed: !testMode })
      expect(useStore.getState().settings.testMode).toBe(testMode)
      first.unmount()

      const second = home()
      fireEvent.click(screen.getByRole('button', { name: 'Practice Algebra' }))
      expect(JSON.parse(localStorage.getItem('pct.review.sat-algebra')!)).toMatchObject({ timed: false })
      expect(useStore.getState().settings.testMode).toBe(testMode)
      second.unmount()
    }
    localStorage.removeItem('pct.review.sat')
    localStorage.removeItem('pct.review.sat-algebra')
  })

  it('shows the rewards on Home by default, and the Settings switch can turn them off', { timeout: 120_000 }, () => {
    // A class chosen (a brand-new user first sees the class picker, pages/Welcome.tsx).
    useStore.getState().setSettings({ courseId: 'precalc' })
    const { unmount } = render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    )
    expect(screen.getByRole('region', { name: 'Today' })).toBeTruthy()
    unmount()

    render(
      <MemoryRouter>
        <SettingsPage />
      </MemoryRouter>,
    )
    const sw = screen.getByRole('switch', { name: 'Rewards (XP, daily goal, streak)' })
    expect(sw.getAttribute('aria-checked')).toBe('true')
    expect(useStore.getState().settings.rewards).toBeUndefined()
    fireEvent.click(sw)
    expect(useStore.getState().settings.rewards).toBe(false)
    expect(screen.queryByRole('group', { name: 'Daily goal' })).toBeNull()
  })

  it('has every class', () => {
    setSatGateForTests(true)
    useStore.getState().setSettings({ courseId: 'sat' })
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    )

    const tabs = within(screen.getByRole('group', { name: 'Classes' })).getAllByRole('button').map((b) => b.textContent)
    expect(tabs).toEqual(['Precalculus', 'Chemistry', 'Geometry', 'College Exam Prep'])
    expect(screen.getByRole('button', { name: 'College Exam Prep', pressed: true })).toBeTruthy()
  })
})
