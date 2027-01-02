// @vitest-environment jsdom
/**
 * The phone's More page (docs/progress/phone-look.md): one row for each page that has no tab on a phone, each with a
 * line that says what it is for. Ask is a row only while the tutor is configured.
 */
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MorePage } from './More'

const tutor = vi.hoisted(() => ({ status: null as { configured: boolean } | null }))

vi.mock('@/tutor/useTutorStatus', () => ({
  useTutorStatus: () => ({ ready: true, status: tutor.status }),
}))

function rows(): { name: string; to: string | null }[] {
  const list = document.querySelector<HTMLElement>('[data-more-list]')!
  return within(list)
    .getAllByRole('link')
    .map((a) => ({ name: a.querySelector('span span')!.textContent ?? '', to: a.getAttribute('href') }))
}

beforeEach(() => {
  tutor.status = null
})

describe('More', () => {
  it('Graph, Study sets, Settings, About: a row each, in that order, each at least 48 px tall', () => {
    render(
      <MemoryRouter>
        <MorePage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'More' })).toBeTruthy()
    expect(rows()).toEqual([
      { name: 'Graph', to: '/graph' },
      { name: 'Study sets', to: '/study' },
      { name: 'Settings', to: '/settings' },
      { name: 'About this app', to: '/about' },
    ])
    for (const a of within(document.querySelector<HTMLElement>('[data-more-list]')!).getAllByRole('link')) {
      expect(a.className.split(/\s+/)).toContain('min-h-16')
      // The picture is decoration: the row's name is its words.
      expect(a.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true')
    }
  })

  it('every row says what its page is for', () => {
    render(
      <MemoryRouter>
        <MorePage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: /Graph.*Plot a function/ })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Study sets.*Flashcards/ })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Settings.*Calculator/ })).toBeTruthy()
    expect(screen.getByRole('link', { name: /About this app.*privacy/ })).toBeTruthy()
  })

  it('Ask is a row while the tutor is configured, between the study sets and Settings', () => {
    tutor.status = { configured: true }
    render(
      <MemoryRouter>
        <MorePage />
      </MemoryRouter>,
    )
    expect(rows().map((r) => r.to)).toEqual(['/graph', '/study', '/ask', '/settings', '/about'])
  })

  it('no Ask row while the tutor is not configured', () => {
    tutor.status = { configured: false }
    render(
      <MemoryRouter>
        <MorePage />
      </MemoryRouter>,
    )
    expect(rows().map((r) => r.to)).not.toContain('/ask')
  })
})
