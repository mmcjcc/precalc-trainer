// @vitest-environment jsdom
/** The About page, and the way around it: what it promises for each tutor set-up, the report, and the page's title. */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { forgetLastPage, notePage } from '@/about/lastPage'
import { AppShell } from '@/App'
import { SAT_NOTICE } from '@/appInfo'
import { returningStudent } from '@/session/firstRunTesting'
import type { TutorStatus } from '@/shared/tutor'
import { resetStoreForTests, useStore } from '@/store'

const LAZY = { timeout: 120_000 }
const APP = 'Math & Science Trainer'

const status: TutorStatus = {
  configured: true,
  provider: 'gemini',
  model: 'm',
  limit: 30,
  remaining: 30,
  isParent: false,
  logging: 'file',
  photoCards: true,
}

/** What GET /api/tutor/status answers; null: the tutor is offline. */
function tutorAnswers(value: TutorStatus | null) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(value ?? { error: 'tutor offline' }), { status: value ? 200 : 503, headers: { 'Content-Type': 'application/json' } })),
  )
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell />
    </MemoryRouter>,
  )
}

const about = () => screen.findByRole('heading', { level: 1, name: 'About this app' }, LAZY)

beforeAll(async () => {
  await import('./About')
}, 120_000)

beforeEach(() => {
  resetStoreForTests()
  returningStudent()
  forgetLastPage()
  tutorAnswers(status)
})

afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(navigator, 'clipboard')
})

describe('About this app', () => {
  it('says what the tutor sends, to whom, what is kept and who reads it', LAZY, async () => {
    renderAt('/about')
    await about()
    const card = screen.getByRole('region', { name: 'What the tutor sends, and who can read it' })
    await waitFor(() => expect(card.textContent).toContain('Google, whose Gemini AI'))
    expect(card.textContent).toMatch(/does not pass on the account you signed in with/)
    expect(card.textContent).toMatch(/saves every question and answer/)
    expect(card.textContent).toMatch(/The app never deletes them/)
    // The Ask page's problem is logged whole, with its class (server/src/app.ts, ask).
    expect(card.textContent).toMatch(/On “Ask about any problem” that includes the class you picked and the whole problem you typed/)
    expect(card.textContent).toMatch(/A parent: the accounts set up as a parent/)
    expect(card.textContent).toMatch(/does not keep the photo/)
    expect(screen.getByText(SAT_NOTICE)).toBeTruthy()
    // Some practice problems come from class material: no claim about where the questions are from.
    expect(document.body.textContent).not.toMatch(/questions? (here )?(is|are) our own/i)
    const net = screen.getByRole('region', { name: 'What else uses the internet' })
    expect(net.textContent).toMatch(/If you use a Google account for that, Google can tell that you signed in here/)
    expect(screen.getByText(/version local build/)).toBeTruthy()
  })

  it('follows the server: another company, a log in memory, a tutor that is off', LAZY, async () => {
    tutorAnswers({ ...status, provider: 'anthropic', logging: 'memory' })
    const first = renderAt('/about')
    await about()
    expect(await screen.findByText(/Anthropic, whose Claude AI/)).toBeTruthy()
    expect(screen.getByText(/only until it restarts/)).toBeTruthy()
    first.unmount()
    tutorAnswers(null)
    renderAt('/about')
    await about()
    expect(await screen.findByText(/The tutor is not available right now/)).toBeTruthy()
    expect(screen.getByText(/Google or Anthropic/)).toBeTruthy()
  })

  it('copies the last page, the version and the browser; a blocked clipboard selects the text', LAZY, async () => {
    const writeText = vi.fn(async (_text: string) => {})
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    renderAt('/m/inequalities')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    fireEvent.click(within(nav).getByRole('link', { name: 'Settings' }))
    fireEvent.click(await screen.findByRole('link', { name: 'About this app' }))
    await about()
    fireEvent.click(screen.getByRole('button', { name: 'Copy the details' }))
    expect(await screen.findByText('Copied. Paste it into your message.')).toBeTruthy()
    const text = writeText.mock.calls[0]![0]
    expect(text).toMatch(/Page: http.*#\/m\/inequalities\n/)
    expect(text).toMatch(/Version: local build\n/)
    expect(text).toMatch(/Browser: .+/)

    writeText.mockRejectedValueOnce(new Error('denied'))
    fireEvent.click(screen.getByRole('button', { name: 'Copy the details' }))
    expect(await screen.findByText(/Copying is blocked here/)).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByLabelText('What gets copied'))
  })

  describe('the report names the problem', () => {
    const report = async () => {
      const page = renderAt('/about')
      await about()
      const text = (screen.getByLabelText('What gets copied') as HTMLTextAreaElement).value
      page.unmount()
      return text
    }
    const attempt = () =>
      useStore.getState().startAttempt({ problemId: 'x', moduleId: 'inequalities', templateId: 'ineq.linear', skill: 'ineq.linear', seed: 'zz', difficulty: '', genVersion: 1 })

    it('when the way here led through the module page, finished or not', LAZY, async () => {
      for (const path of ['/p/inequalities/ineq.linear/abc?d=f', '/m/inequalities', '/']) notePage(path)
      const text = await report()
      expect(text).toMatch(/Page: http.*#\/m\/inequalities\n/)
      expect(text).toMatch(/Last problem: http.*#\/p\/inequalities\/ineq\.linear\/abc\?d=f\n/)
    })

    it('once, when the last page is the problem itself', LAZY, async () => {
      notePage('/p/inequalities/ineq.linear/abc')
      expect(await report()).not.toContain('Last problem')
    })

    it('from the unfinished problem after a set, never the one opened before it', LAZY, async () => {
      for (const path of ['/p/inequalities/ineq.linear/abc', '/set', '/', '/progress']) notePage(path)
      expect(await report()).not.toContain('Last problem')
      attempt()
      expect(await report()).toMatch(/Last problem: http.*#\/p\/inequalities\/ineq\.linear\/zz\n/)
    })
  })

  it('loads the license notices when they are opened', LAZY, async () => {
    renderAt('/about')
    await about()
    const details = screen.getByText('Read the full notices').closest('details')!
    expect(screen.queryByLabelText('License notices')).toBeNull()
    details.open = true
    fireEvent(details, new Event('toggle'))
    expect((await screen.findByLabelText('License notices', {}, LAZY)).textContent).toContain('SIL OPEN FONT LICENSE')
  })
})

describe('the page announces itself', () => {
  it('names every page in the tab, and puts focus on a new page’s heading, not on the first one', LAZY, async () => {
    renderAt('/progress')
    expect(document.title).toBe(`Progress · ${APP}`)
    expect(document.activeElement).toBe(document.body)

    const nav = screen.getByRole('navigation', { name: 'Main' })
    fireEvent.click(within(nav).getByRole('link', { name: 'Settings' }))
    const settings = screen.getByRole('heading', { level: 1, name: 'Settings' })
    expect(document.title).toBe(`Settings · ${APP}`)
    expect(document.activeElement).toBe(settings)

    // A page that loads on demand: focus goes to its heading once it is there.
    fireEvent.click(screen.getByRole('link', { name: 'About this app' }))
    const heading = await about()
    await waitFor(() => expect(document.activeElement).toBe(heading))
    expect(document.title).toBe(`About this app · ${APP}`)

    fireEvent.click(within(nav).getByRole('link', { name: 'Home' }))
    expect(document.title).toBe(APP)
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: APP }))
  })

  it('leaves focus on a class button, and never takes it on a problem', LAZY, async () => {
    renderAt('/c/precalc/unit1')
    const chemistry = screen.getByRole('button', { name: 'Chemistry' })
    act(() => chemistry.focus())
    fireEvent.click(chemistry)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Chemistry', pressed: true }))

    fireEvent.click(screen.getByRole('button', { name: 'Honors Precalculus' }))
    fireEvent.click(screen.getByRole('button', { name: /^Practice weak spots/ }))
    const heading = await waitFor(() => {
      const h = document.querySelector('#main h1')
      expect(h && h.textContent !== APP).toBe(true)
      return h!
    }, LAZY)
    await waitFor(() => expect(document.title).toBe(`${heading.textContent!.trim()} · ${APP}`))
    expect(document.activeElement).not.toBe(heading)
  })
})
