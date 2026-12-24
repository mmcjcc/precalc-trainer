// @vitest-environment jsdom
/** A part of the app that does not load (docs/progress/app-safety.md, A2). */
import { readFileSync, readdirSync } from 'node:fs'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { Suspense, type ReactElement, type ReactNode } from 'react'
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { AppScreen, PageScreen } from '@/components/ErrorScreens'
import { SaveNotice } from '@/components/SaveNotice'
import { resetStoreForTests, useStore } from '@/store'
import { ChunkError, FORGET_AFTER_MS, RELOADED_FOR_KEY, RETRY_AFTER_MS, fetchPage, importWithRetry, lazyRetry, setReloadForTests } from './lazyRetry'

type Page = { default: () => ReactElement }
const failure = () => new TypeError('Failed to fetch dynamically imported module: /assets/Problem-old.js')
const gone = () => Promise.reject<Page>(failure())
const reload = vi.fn()
const answers = vi.fn(() => Promise.resolve(true))

beforeEach(() => {
  vi.useFakeTimers()
  resetStoreForTests()
  sessionStorage.clear()
  reload.mockClear()
  answers.mockClear()
  answers.mockResolvedValue(true)
  setReloadForTests(reload, answers)
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
/** The outcome, once it is there. */
function watch(p: Promise<unknown>): { value?: unknown; error?: unknown } {
  const out: { value?: unknown; error?: unknown } = {}
  p.then(
    (value) => (out.value = value),
    (error: unknown) => (out.error = error),
  )
  return out
}

/** Home with a text box, and a page that is loaded with `load`. Mounted again = the page after a reload. */
function show(load: () => Promise<Page>, at = '/lazy') {
  const Lazy = lazyRetry(load, 'Lazy')
  const page = (
    <Suspense fallback={<p>Loading…</p>}>
      <Lazy />
    </Suspense>
  )
  let go: (to: string) => void = () => {}
  function App() {
    return (
      <Routes>
        <Route path="/" element={<input aria-label="Her text" />} />
        <Route path="/lazy" element={page} />
      </Routes>
    )
  }
  const view = render(
    <MemoryRouter initialEntries={[at]}>
      <Shell onGo={(f) => (go = f)}>
        <App />
      </Shell>
    </MemoryRouter>,
  )
  return { ...view, go: (to: string) => act(() => go(to)) }
}

function Shell({ onGo, children }: { onGo: (go: (to: string) => void) => void; children: ReactNode }) {
  const navigate = useNavigate()
  onGo((to) => void navigate(to))
  return (
    <ErrorBoundary resetKey={useLocation().pathname} fallback={(error, reset) => <PageScreen error={error} reset={reset} />}>
      {children}
    </ErrorBoundary>
  )
}

describe('a page that does not load', () => {
  it('a hiccup: the second try is enough', async () => {
    const load = vi.fn(gone).mockImplementationOnce(gone).mockResolvedValueOnce({ default: () => <p>the page</p> })
    show(load)
    await pass(RETRY_AFTER_MS)
    expect(screen.getByText('the page')).toBeTruthy()
    expect(reload).not.toHaveBeenCalled()
  })

  it('gone after a deploy: what she is typing is saved, and the page reloads once', async () => {
    useStore.getState().startAttempt({ problemId: 'p', moduleId: 'm', templateId: 't', skill: 't', seed: '1', difficulty: '', genVersion: 1 })
    const first = show(gone)
    await pass(RETRY_AFTER_MS - 10)
    useStore.getState().setDraft('3x < 9')
    await pass(20)
    expect(reload).toHaveBeenCalledTimes(1)
    expect(JSON.parse(localStorage.getItem('pct.attempt.current')!)).toMatchObject({ draft: '3x < 9' })
    // Still loading as far as she can see.
    expect(screen.getByText('Loading…')).toBeTruthy()
    first.unmount()

    // The reloaded page fails the same way: it says so instead of reloading for ever.
    const second = show(gone)
    await pass(RETRY_AFTER_MS)
    expect(screen.getByText('Could not load this page')).toBeTruthy()
    expect(screen.getByText('Your work is saved on this device.')).toBeTruthy()
    expect(reload).toHaveBeenCalledTimes(1)
    second.unmount()

    // It loads after all. The next deploy may reload again.
    const third = show(() => Promise.resolve({ default: () => <p>the page</p> }))
    await pass(0)
    expect(screen.getByText('the page')).toBeTruthy()
    third.unmount()
    show(gone)
    await pass(RETRY_AFTER_MS)
    expect(reload).toHaveBeenCalledTimes(2)
  })

  it('a page that takes 40 seconds to fail does not reload for ever', async () => {
    const slow = () => new Promise<Page>((_, reject) => setTimeout(() => reject(failure()), 40_000))
    for (let i = 0; i < 4; i++) {
      const view = show(slow)
      for (let s = 0; s < 90; s++) await pass(1_000)
      expect(reload).toHaveBeenCalledTimes(1)
      view.unmount()
    }
  })

  it('she went back while it was loading: nothing reloads under her, and the next visit loads again', async () => {
    const slow = vi.fn(() => new Promise<Page>((_, reject) => setTimeout(() => reject(failure()), 5_000)))
    const view = show(slow, '/')
    view.go('/lazy')
    await pass(1_000)
    view.go('/')
    fireEvent.change(screen.getByLabelText('Her text'), { target: { value: 'half a line' } })
    await pass(60_000)
    expect(reload).not.toHaveBeenCalled()
    expect((screen.getByLabelText('Her text') as HTMLInputElement).value).toBe('half a line')
    slow.mockResolvedValue({ default: () => <p>the page</p> })
    view.go('/lazy')
    await pass(0)
    expect(screen.getByText('the page')).toBeTruthy()
  })

  it('she leaves while the server is asked: no reload either', async () => {
    let answer: (ok: boolean) => void = () => {}
    answers.mockImplementation(() => new Promise((resolve) => (answer = resolve)))
    const view = show(gone, '/')
    view.go('/lazy')
    await pass(RETRY_AFTER_MS)
    view.go('/')
    await act(async () => answer(true))
    expect(reload).not.toHaveBeenCalled()
    expect(sessionStorage.getItem(RELOADED_FOR_KEY)).toBeNull()
  })

  it.each([
    ['the server does not answer', () => answers.mockResolvedValue(false)],
    ['this device cannot save', () => useStore.setState({ storageOk: false })],
    ['it cannot be noted', () => vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })],
  ])('no reload of its own when %s', async (_what, prepare) => {
    prepare()
    show(gone)
    await pass(RETRY_AFTER_MS)
    expect(screen.getByText('Could not load this page')).toBeTruthy()
    expect(reload).not.toHaveBeenCalled()
  })

  it('offline: it says so, Try again stays on the page, and Home is one tap away', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    answers.mockResolvedValue(false)
    show(gone)
    await pass(RETRY_AFTER_MS)
    expect(screen.getByText(/^You are offline\. Home still works\./)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await pass(0)
    expect(screen.getByText(/this page was not reloaded/)).toBeTruthy()
    expect(reload).not.toHaveBeenCalled()
    // Back online.
    answers.mockResolvedValue(true)
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await pass(0)
    expect(reload).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('link', { name: 'Home' }))
    expect(screen.getByLabelText('Her text')).toBeTruthy()
  })

  it('a page fetched ahead opens at once, without "Loading…"', async () => {
    const load = () => Promise.resolve({ default: () => <p>the page</p> })
    const Ahead = lazyRetry(load, 'Ahead')
    await fetchPage(load, 'Ahead')
    render(<Suspense fallback={<p>Loading…</p>}><Ahead /></Suspense>)
    expect(screen.getByText('the page')).toBeTruthy()
    expect(screen.queryByText('Loading…')).toBeNull()
  })

  it('a small part of a page she is reading: the caller hears of it, and nothing reloads', async () => {
    const out = watch(importWithRetry(gone))
    await pass(RETRY_AFTER_MS)
    expect(out.error).toBeInstanceOf(ChunkError)
    expect(reload).not.toHaveBeenCalled()
  })

  it('a failed load is forgotten, so the same page can be opened again without a reload', async () => {
    answers.mockResolvedValue(false)
    const load = vi.fn(gone)
    const view = show(load, '/')
    view.go('/lazy')
    await pass(RETRY_AFTER_MS)
    expect(load).toHaveBeenCalledTimes(2)
    view.go('/')
    await pass(FORGET_AFTER_MS + 1)
    load.mockResolvedValue({ default: () => <p>the page</p> })
    view.go('/lazy')
    await pass(0)
    expect(screen.getByText('the page')).toBeTruthy()
  })
})

describe('does the server answer', () => {
  /** The real question, not the one of the tests above. */
  async function ask(fetched: () => Promise<unknown>): Promise<boolean> {
    vi.resetModules()
    vi.stubGlobal('fetch', vi.fn(fetched))
    const fresh = await import('./lazyRetry')
    let ok = false
    const p = fresh.reloadPage(() => {
      ok = true
      throw new Error('stop before the reload')
    }).catch(() => true)
    await vi.advanceTimersByTimeAsync(fresh.ANSWER_MS + 1)
    await p
    return ok
  }

  it.each([
    ['the page', () => Promise.resolve({ ok: true, type: 'basic', status: 200 }), true],
    ['a redirect to the sign-in', () => Promise.resolve({ ok: false, type: 'opaqueredirect', status: 0 }), true],
    ['an expired sign-in', () => Promise.resolve({ ok: false, type: 'basic', status: 401 }), true],
    ['an error of the server', () => Promise.resolve({ ok: false, type: 'basic', status: 502 }), false],
    ['no connection', () => Promise.reject(new TypeError('Failed to fetch')), false],
  ])('%s', async (_what, fetched, expected) => {
    expect(await ask(fetched)).toBe(expected)
  })

  it('no answer at all: it does not wait for ever', async () => {
    const never = (_url?: unknown, init?: { signal: AbortSignal }) =>
      new Promise((_, reject) => init?.signal.addEventListener('abort', () => reject(new DOMException('stopped', 'AbortError'))))
    vi.resetModules()
    vi.stubGlobal('fetch', never)
    const fresh = await import('./lazyRetry')
    const out = watch(fresh.reloadPage(() => { throw new Error('no') }))
    await vi.advanceTimersByTimeAsync(fresh.ANSWER_MS - 1)
    expect(out).toEqual({})
    await vi.advanceTimersByTimeAsync(2)
    expect(out.value).toBe(false)
  })
})

describe('a stylesheet that does not load', () => {
  /** Vite's own loader, as it is built into every page (node_modules/vite). */
  function viteLoader(): (load: () => Promise<unknown>, deps: string[]) => Promise<unknown> {
    const dir = 'node_modules/vite/dist/node/chunks/'
    const code = readdirSync(dir)
      .filter((f) => f.endsWith('.js'))
      .map((f) => readFileSync(dir + f, 'utf8'))
      .find((text) => text.includes('function preload(baseModule, deps, importerUrl)'))!
    const from = code.indexOf('function preload(baseModule, deps, importerUrl)')
    const body = code.slice(from, code.indexOf('\n}\n', from) + 2)
    return new Function(`const __VITE_IS_MODERN__ = true, scriptRel = 'modulepreload', seen = {}, assetsURL = (dep) => '/' + dep; ${body}; return preload`)() as never
  }
  const links = (href: string) => [...document.querySelectorAll('link')].filter((l) => l.getAttribute('href') === href)
  const answer = (href: string, type: 'load' | 'error') => links(href).at(-1)!.dispatchEvent(new Event(type))

  it('is asked for again; the page shows only once it is there', async () => {
    const preload = viteLoader()
    const load = vi.fn(() => Promise.resolve('the page'))
    const out = watch(importWithRetry(() => preload(load, ['assets/katex.css', 'assets/other.css'])))
    await pass(0)
    answer('/assets/katex.css', 'error')
    answer('/assets/other.css', 'error')
    await pass(RETRY_AFTER_MS)
    // The loader is content now. The page is not: its math would be raw.
    expect(load).toHaveBeenCalled()
    expect(out).toEqual({})
    answer('/assets/katex.css', 'load')
    await pass(0)
    expect(out).toEqual({})
    answer('/assets/other.css', 'load')
    await pass(0)
    expect(out.value).toBe('the page')
    expect(links('/assets/katex.css')).toHaveLength(1)
  })

  it('that stays away is a failure, also for the next page that needs it', async () => {
    const preload = viteLoader()
    const load = () => preload(() => Promise.resolve('the page'), ['assets/gone.css'])
    const out = watch(importWithRetry(load))
    await pass(0)
    answer('/assets/gone.css', 'error')
    await pass(RETRY_AFTER_MS)
    answer('/assets/gone.css', 'error')
    await pass(0)
    expect(out.error).toBeInstanceOf(ChunkError)
    const next = watch(importWithRetry(load))
    await pass(0)
    expect(next).toEqual({})
    answer('/assets/gone.css', 'load')
    await pass(0)
    expect(next.value).toBe('the page')
  })
})

describe('the whole app fails', () => {
  function Broken(): never {
    throw new Error('boom')
  }
  const showBroken = () =>
    render(
      <ErrorBoundary fallback={() => <AppScreen />}>
        <Broken />
      </ErrorBoundary>,
    )

  it('says her work is saved, and hands it out as text', async () => {
    useStore.getState().recordDrillAnswer('d', true, 'legal')
    showBroken()
    expect(screen.getByText('Something went wrong')).toBeTruthy()
    expect(screen.getByText('Your work is saved on this device.')).toBeTruthy()
    const writeText = vi.fn(() => Promise.resolve())
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    fireEvent.click(screen.getByRole('button', { name: 'Copy my progress' }))
    await pass(0)
    vi.unstubAllGlobals()
    expect((writeText.mock.calls[0] as unknown as [string])[0]).toContain('"drill_answer"')
    expect(screen.getByText(/^Copied/)).toBeTruthy()
    window.location.hash = '#/p/x'
    fireEvent.click(screen.getByRole('button', { name: 'Go to Home' }))
    await pass(0)
    expect(window.location.hash).toBe('#/')
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('no connection: the page she can still read stays', async () => {
    answers.mockResolvedValue(false)
    showBroken()
    window.location.hash = '#/p/x'
    fireEvent.click(screen.getByRole('button', { name: 'Go to Home' }))
    await pass(0)
    expect(window.location.hash).toBe('#/p/x')
    expect(reload).not.toHaveBeenCalled()
    expect(screen.getByText(/There is no connection to the app right now/)).toBeTruthy()
  })

  it('is read out from its heading, not the buttons, and the keyboard starts there', () => {
    showBroken()
    const heading = screen.getByRole('heading', { name: 'Something went wrong' })
    expect(document.activeElement).toBe(heading)
    const alert = screen.getByRole('alert')
    expect(alert.textContent).toBe('Something went wrongYour work is saved on this device.')
    expect(alert.querySelector('button')).toBeNull()
    expect(screen.getByRole('main')).toBeTruthy()
  })

  it('does not promise what is not so: with the disk full it asks her to copy first, and the copy has it all', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    useStore.getState().recordDrillAnswer('d', true, 'legal')
    await pass(0)
    showBroken()
    expect(screen.getByText(/could not save your latest work/)).toBeTruthy()
    // No clipboard here: the text is on the page.
    fireEvent.click(screen.getByRole('button', { name: 'Copy my progress' }))
    await pass(0)
    expect((screen.getByLabelText('Your progress as text') as HTMLTextAreaElement).value).toContain('"drill_answer"')
  })
})

it('the notice of a page that does not save: Reload asks for the server first', async () => {
  answers.mockResolvedValue(false)
  useStore.setState({ outdated: true })
  render(
    <MemoryRouter>
      <SaveNotice />
    </MemoryRouter>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Reload' }))
  await pass(0)
  expect(reload).not.toHaveBeenCalled()
  expect(screen.getByText(/no connection to the app/)).toBeTruthy()
})
