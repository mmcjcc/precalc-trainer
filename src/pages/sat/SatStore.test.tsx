// @vitest-environment jsdom
/** SAT practice in the store app: math only, with the notice, and nothing of reading anywhere. */
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { getCourse } from '@/content'
import { setSatGateForTests } from '@/content/sat/gate'
import { loadSatItems } from '@/content/sat/registry'
import { assemble } from '@/session/sat/assemble'
import { resetStoreForTests } from '@/store'
import { Home } from '../Home'

vi.mock('@/edition', () => ({
  EDITION: 'store',
  STORE: true,
  STORE_SKIPS_SUBJECTS: ['Chemistry', 'English'],
  includesSubject: (subject: string | undefined) => subject !== 'Chemistry' && subject !== 'English',
}))

beforeAll(() => Promise.all([loadSatItems(), import('./SatHub')]), 120_000)
beforeEach(() => {
  localStorage.clear()
  resetStoreForTests()
  setSatGateForTests(true)
})
afterEach(() => {
  cleanup()
  setSatGateForTests(null)
})

it('has a hub with math alone', async () => {
  render(
    <MemoryRouter initialEntries={['/c/sat']}>
      <Routes>
        <Route path="/c/:courseId" element={<Home />} />
      </Routes>
    </MemoryRouter>,
  )
  expect(await screen.findByRole('heading', { name: 'Quick 10' }, { timeout: 20_000 })).toBeTruthy()
  expect(screen.queryByRole('radiogroup', { name: 'Which section' })).toBeNull()
  expect(document.querySelector('[data-sat-hub]')!.textContent).not.toMatch(/Reading and Writing|Words in Context|Transitions|Boundaries/)
  // Math is the one test there, and nothing says that others are missing.
  await waitFor(() => expect(document.querySelector('[data-sat-test]')).toBeTruthy(), { timeout: 20_000 })
  expect([...document.querySelectorAll('[data-sat-test]')].map((t) => t.getAttribute('data-sat-test'))).toEqual(['math'])
  expect(document.querySelector('[data-sat-hub]')!.textContent).not.toMatch(/Reading and Writing|Both sections/)
  expect(screen.getAllByText(/SAT is a trademark/)).toHaveLength(1)
  expect(getCourse('sat')!.title).toBe('SAT Math Prep')
  expect(assemble('quick', {}, [], 3).modules.map((m) => [m.section, m.slots.length])).toEqual([['math', 10]])
})
