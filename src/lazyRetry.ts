/**
 * Loading a part of the app that is fetched on demand (docs/progress/app-safety.md). It fails after a deploy (a tab
 * opened before it asks for a file the server no longer has), with an expired sign-in (the answer is the sign-in page),
 * or without a connection. One more try here. If that fails too, the error screen decides (components/ErrorScreens.tsx):
 * it is on the screen only when she is still waiting for this page, so only there may the page reload by itself. A
 * reload brings the new build or the sign-in page (`index.html` is never cached), and the address and the open problem
 * survive it.
 */
import { createElement, lazy, useState, type ComponentProps, type ComponentType, type LazyExoticComponent, type ReactElement } from 'react'
import { useStore } from '@/store'

/** A part of the app could not be loaded. `part` names it, for the one reload by itself (`reloadOnce`). */
export class ChunkError extends Error {
  readonly part: string | undefined
  constructor(cause: unknown, part?: string) {
    super('A part of the app could not be loaded.', { cause })
    this.name = 'ChunkError'
    this.part = part
  }
}

export const RETRY_AFTER_MS = 800
/** sessionStorage: the parts this tab has reloaded itself for and has not been able to load since. */
export const RELOADED_FOR_KEY = 'pct.reloadedFor'
/** How long the server may take to show that it is there. */
export const ANSWER_MS = 5_000

// ---------------------------------------------------------------------------
// Reloading
// ---------------------------------------------------------------------------

/**
 * Does the server answer? Without a connection a reload would end on the browser's own offline page, and the pages that
 * still work would be gone. An expired sign-in answers with a redirect, and there a reload is what helps.
 */
async function serverAnswers(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), ANSWER_MS)
  try {
    const r = await fetch('index.html', { cache: 'no-store', redirect: 'manual', signal: stop.signal })
    return r.ok || r.type === 'opaqueredirect' || r.status === 401 || r.status === 403
  } catch {
    return false
  } finally {
    clearTimeout(timer)
  }
}

const page = { reload: () => window.location.reload(), answers: serverAnswers }

/** Tests: watch the reload instead of doing it, and say whether the server answers. */
export function setReloadForTests(reload: () => void, answers: () => Promise<boolean> = () => Promise.resolve(true)): void {
  page.reload = reload
  page.answers = answers
}

function saveAndReload(): void {
  try {
    useStore.getState().flushDraft()
  } catch {
    /* the reload matters more */
  }
  page.reload()
}

/**
 * Save what she is typing, then load the page again. False, and nothing happens, when the server does not answer.
 * `before`: just before the reload, when it is sure to come.
 */
export async function reloadPage(before?: () => void): Promise<boolean> {
  if (!(await page.answers())) return false
  before?.()
  saveAndReload()
  return true
}

/** Would a reload keep everything? Not while this device cannot save. */
function allSaved(): boolean {
  const s = useStore.getState()
  return s.storageOk && !s.outdated
}

function reloadedFor(): string[] {
  const v = JSON.parse(window.sessionStorage.getItem(RELOADED_FOR_KEY) ?? '[]') as unknown
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
}

/**
 * May the page reload itself for this part? Once, until the part has loaded: a file that is really gone would reload the
 * page for ever, however long each try takes. Not when that cannot be noted, and not while this device cannot save.
 */
export function mayReloadFor(error: ChunkError): boolean {
  if (error.part === undefined || !allSaved()) return false
  try {
    return !reloadedFor().includes(error.part)
  } catch {
    return false
  }
}

/**
 * Reload once for the part that did not load. False: not done, so the screen should say what happened. `shown`: is the
 * screen that asks still there? She may have gone on to another page while the server was asked.
 */
export async function reloadOnce(error: ChunkError, shown: () => boolean): Promise<boolean> {
  if (!mayReloadFor(error) || !(await page.answers()) || !shown()) return false
  try {
    window.sessionStorage.setItem(RELOADED_FOR_KEY, JSON.stringify([...reloadedFor(), error.part]))
  } catch {
    return false
  }
  saveAndReload()
  return true
}

/** The part loaded: the next time it fails is a new failure. */
function noteLoaded(part: string | undefined): void {
  if (part === undefined) return
  try {
    const parts = reloadedFor()
    if (parts.includes(part)) window.sessionStorage.setItem(RELOADED_FOR_KEY, JSON.stringify(parts.filter((x) => x !== part)))
  } catch {
    /* it stays noted: no reload by itself then */
  }
}

// ---------------------------------------------------------------------------
// Loading
// ---------------------------------------------------------------------------

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * Stylesheets that did not load. Vite's loader asks for each one a single time: the next import that needs it goes
 * through without it, and the page would show raw, doubled math. So they are asked for again here.
 */
const missingStyles = new Set<string>()

if (typeof window !== 'undefined') {
  // The error event of a link does not bubble: it is heard on its way down.
  window.addEventListener(
    'error',
    (e) => {
      if (!(e.target instanceof HTMLLinkElement) || e.target.rel !== 'stylesheet') return
      const href = e.target.getAttribute('href')
      if (href?.includes('/assets/')) missingStyles.add(href)
    },
    true,
  )
}

function loadStyle(href: string): Promise<void> {
  for (const old of document.querySelectorAll('link[rel="stylesheet"]')) if (old.getAttribute('href') === href) old.remove()
  return new Promise((resolve, reject) => {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.crossOrigin = ''
    link.href = href
    link.addEventListener('load', () => {
      missingStyles.delete(href)
      resolve()
    })
    link.addEventListener('error', () => reject(new Error(`The stylesheet ${href} did not load.`)))
    document.head.appendChild(link)
  })
}

async function loadWhole<T>(load: () => Promise<T>): Promise<T> {
  const value = await load()
  if (missingStyles.size > 0) await Promise.all([...missingStyles].map(loadStyle))
  return value
}

/** `load`, tried twice. After that a `ChunkError`; what to do about it is up to the caller. */
export async function importWithRetry<T>(load: () => Promise<T>, part?: string): Promise<T> {
  let value: T
  try {
    value = await loadWhole(load)
  } catch {
    await wait(RETRY_AFTER_MS)
    try {
      value = await loadWhole(load)
    } catch (cause) {
      console.error('A part of the app could not be loaded.', cause)
      throw new ChunkError(cause, part)
    }
  }
  noteLoaded(part)
  return value
}

/** A failed load is remembered this long: enough for React to show it. The next visit to the page loads it again. */
export const FORGET_AFTER_MS = 1_000

/** The pages that were fetched ahead, by `part`. */
const arrived = new Map<string, ComponentType<any>>()

/**
 * A page fetched before she opens it (pages/prefetch.ts), with the `load` and `part` of its `lazyRetry`. It then opens
 * at once: `React.lazy` alone shows "Loading…" first, and once that is up React leaves it there for 0.3 s.
 */
export async function fetchPage(load: () => Promise<{ default: ComponentType<any> }>, part: string): Promise<void> {
  arrived.set(part, (await importWithRetry(load, part)).default)
}

/**
 * `React.lazy` for a page or a flow, with `importWithRetry`. `part` names it (`ChunkError.part`). React keeps a failed
 * load for the life of the page; this one is tried again when the page is opened again.
 */
// The props of a lazy component are whatever the component takes, as in React's own `lazy`.
export function lazyRetry<T extends ComponentType<any>>(load: () => Promise<{ default: T }>, part: string): (props: ComponentProps<T>) => ReactElement {
  let failedAt: number | null = null
  const make = (): LazyExoticComponent<T> =>
    lazy(() =>
      importWithRetry(load, part).catch((error: unknown) => {
        failedAt = Date.now()
        throw error
      }),
    )
  let current = make()
  return function LazyPart(props) {
    // Asked once: a page must not start again because its file has arrived a second time.
    const [ready] = useState(() => arrived.get(part))
    if (ready) return createElement(ready, props)
    if (failedAt !== null && Date.now() - failedAt > FORGET_AFTER_MS) {
      failedAt = null
      current = make()
    }
    return createElement(current, props)
  }
}
