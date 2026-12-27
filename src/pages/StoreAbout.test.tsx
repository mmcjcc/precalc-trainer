// @vitest-environment jsdom
/** The About page and the Settings sentence in the store app: no tutor, no sign-in, and no contact until one is set. */
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FILE_NAME, STORE_CONTACT } from '@/appInfo'
import { resetStoreForTests } from '@/store'
import { AboutPage } from './About'
import { SettingsPage } from './Settings'

vi.mock('@/edition', () => ({
  EDITION: 'store',
  STORE: true,
}))

beforeEach(() => resetStoreForTests())

describe('the store app about itself', () => {
  it('says it has no account and no tutor, and nothing of the family site', () => {
    render(
      <MemoryRouter>
        <AboutPage />
      </MemoryRouter>,
    )
    const text = document.body.textContent ?? ''
    expect(screen.getByRole('region', { name: 'No account and no AI' })).toBeTruthy()
    expect(text).toContain('High School Helper is practice for high-school math and chemistry and for college entrance exams.')
    expect(text).not.toMatch(/parent|signed in|Gemini|Claude|flashcards from a photo/i)
    // Names that belong to others, each with its owner.
    expect(text).toContain('SAT® is a trademark registered by the College Board, which is not affiliated with, and does not endorse, this app.')
    expect(text).toContain('TI-84 Plus and TI-Nspire are trademarks of Texas Instruments, which is not affiliated with, and does not endorse, this app.')
    // Nobody to write to yet: no report that would lead nowhere.
    expect(STORE_CONTACT).toBe('')
    expect(screen.queryByRole('region', { name: 'Report a problem' })).toBeNull()
  })

  it('names its backup file after itself', () => {
    expect(FILE_NAME).toBe('high-school-helper')
  })

  it('Settings says nothing about a tutor and links to the page', () => {
    render(
      <MemoryRouter>
        <SettingsPage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'About this app' }).getAttribute('href')).toBe('/about')
    expect(document.body.textContent).not.toMatch(/tutor/i)
    expect(document.body.textContent).toContain('Where a problem shows calculator steps')
  })
})
