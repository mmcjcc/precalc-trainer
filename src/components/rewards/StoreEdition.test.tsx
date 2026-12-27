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
  // As if the new exam practice were shut (pages/sat/SatStore.test.tsx has it open): nothing of the old one may show instead.
  setSatGateForTests(false)
  resetStoreForTests()
})

describe('the store app', () => {
  it('the exam class has none of the old sets, whose page uses the College Board’s names for its parts', { timeout: 60_000 }, () => {
    useStore.getState().setSettings({ courseId: 'sat' })
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    )
    expect(document.querySelector('[data-sat-home]')).toBeNull()
    expect(document.body.textContent).not.toMatch(/Advanced Math|Problem-Solving/)
    expect(screen.getAllByText(/SAT® is a trademark registered by the College Board/)).toHaveLength(1)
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
