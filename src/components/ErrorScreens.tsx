/**
 * What she sees when a screen fails (docs/progress/app-safety.md). Each one says what happened to her work and what to
 * do next. They lean on as little as possible: plain elements, storage read directly, the store only inside try/catch.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChunkError, mayReloadFor, reloadOnce, reloadPage } from '@/lazyRetry'
import { useStore } from '@/store'
import { rescueText } from '@/store/rescue'

const MAIN = 'min-h-11 rounded-xl bg-navy px-4 font-semibold text-white hover:bg-navy-600'
const SECOND = 'min-h-11 rounded-xl border border-navy-100 bg-white px-4 font-semibold text-navy hover:bg-navy-50'
/** The browser did not go through with the reload: stop waiting for it. */
const RELOAD_STUCK_MS = 10_000

/** Everything she did is on this device (not while storage is full, blocked, or a newer build's). */
function workIsSaved(): boolean {
  try {
    const s = useStore.getState()
    return s.storageOk && !s.outdated
  } catch {
    return true
  }
}

/** Her progress as text: the state when it holds more than storage does, else exactly what is stored. */
function progressText(): string {
  try {
    const s = useStore.getState()
    if (!s.storageOk && !s.outdated) return s.exportJson()
  } catch {
    /* fall through to what is stored */
  }
  return rescueText()
}

/**
 * The heading and first line of a screen that took another one's place: read out when it appears (not the buttons under
 * it), and the keyboard starts here when the box she was in is gone.
 */
export function FailureHeading({ title, big = false, role = 'alert', children }: { title: string; big?: boolean; role?: 'alert' | 'status'; children?: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const at = document.activeElement
    if (at === null || at === document.body) heading.current?.focus({ preventScroll: true })
  }, [])
  return (
    <div role={role} className="space-y-3">
      <h1 ref={heading} tabIndex={-1} className={`${big ? 'text-2xl' : 'text-xl'} font-semibold text-navy outline-none`}>
        {title}
      </h1>
      {children}
    </div>
  )
}

/** "Copy my progress": to the clipboard, or into a box when the browser does not allow that. */
function CopyProgress() {
  const [text, setText] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const box = useRef<HTMLTextAreaElement>(null)
  async function copy() {
    const json = progressText()
    try {
      await navigator.clipboard.writeText(json)
      setCopied(true)
      setText(null)
    } catch {
      setCopied(false)
      setText(json)
    }
  }
  return (
    <div className="space-y-2">
      <button type="button" onClick={() => void copy()} className={SECOND}>
        Copy my progress
      </button>
      <p role="status" className="text-sm text-navy">
        {copied && 'Copied. Paste it into a note to keep it. Import on the Progress page can read it.'}
        {text !== null && 'Copying is blocked here. Select the text below and copy it into a note.'}
      </p>
      {text !== null && (
        <textarea
          ref={box}
          readOnly
          aria-label="Your progress as text"
          value={text}
          rows={5}
          onFocus={() => box.current?.select()}
          className="w-full rounded-xl border-2 border-navy-100 p-2 font-mono text-xs text-navy"
        />
      )}
    </div>
  )
}

/** A button that loads the page again, or says that the server does not answer and leaves everything as it is. */
function useReload(): { reload: (before?: () => void) => void; note: ReactNode } {
  const [state, setState] = useState<'idle' | 'asking' | 'offline'>('idle')
  const reload = (before?: () => void) => {
    setState('asking')
    void reloadPage(before).then((ok) => setState(ok ? 'idle' : 'offline'))
  }
  return {
    reload,
    note: (
      <p role="status" className="text-sm text-navy">
        {state === 'asking' && 'Checking the connection…'}
        {state === 'offline' && 'There is no connection to the app right now, so this page was not reloaded. Try again when you are back online.'}
      </p>
    ),
  }
}

function SavedLine() {
  return workIsSaved() ? (
    <p className="text-navy">Your work is saved on this device.</p>
  ) : (
    <p className="text-navy">This device could not save your latest work. Copy your progress first, before you reload.</p>
  )
}

/** Home, also when Home is the page that failed: there the address does not change, so it is tried again. */
function HomeLink({ reset }: { reset?: () => void }) {
  const { pathname } = useLocation()
  return (
    <Link to="/" onClick={() => pathname === '/' && reset?.()} className={`inline-flex items-center ${SECOND}`}>
      Home
    </Link>
  )
}

/** The one reload the app does by itself for a part that did not load. True while it is on its way. */
function useOneReload(error: ChunkError): boolean {
  const [trying, setTrying] = useState(() => mayReloadFor(error))
  useEffect(() => {
    let shown = true
    let stuck: ReturnType<typeof setTimeout> | undefined
    void reloadOnce(error, () => shown).then((going) => {
      if (!shown) return
      // On its way out: "Loading…" stays up.
      if (going) stuck = setTimeout(() => setTrying(false), RELOAD_STUCK_MS)
      else setTrying(false)
    })
    return () => {
      shown = false
      clearTimeout(stuck)
    }
  }, [error])
  return trying
}

function StillLoading() {
  return (
    <p role="status" className="py-10 text-center text-navy/70">
      Loading…
    </p>
  )
}

/**
 * A part of the app did not load: a new version, an expired sign-in, or no connection. It is on the screen only when she
 * is waiting for that part, so this is the place for the one reload the app does by itself.
 */
export function ChunkScreen({ error, reset }: { error: ChunkError; reset?: () => void }) {
  const saved = workIsSaved()
  const { reload, note } = useReload()
  if (useOneReload(error)) return <StillLoading />
  const offline = navigator.onLine === false
  return (
    <section className="mx-auto max-w-xl space-y-3 rounded-2xl border border-navy-100 bg-white p-4">
      <FailureHeading title="Could not load this page">
        <SavedLine />
      </FailureHeading>
      <p className="text-navy">
        {offline
          ? 'You are offline. Home still works. Try this page again when you are back online.'
          : 'Check the connection, then try again. Home still works.'}
      </p>
      <div className="flex flex-wrap items-start gap-2">
        <button type="button" onClick={() => reload()} className={MAIN}>
          Try again
        </button>
        <HomeLink reset={reset} />
        {!saved && <CopyProgress />}
      </div>
      {note}
    </section>
  )
}

/** The same inside a page that is fine itself: a line where the missing part would be. `what`: "The rule cards". */
export function ChunkLine({ error, what }: { error: ChunkError; what: string }) {
  const { reload, note } = useReload()
  if (useOneReload(error)) return <StillLoading />
  return (
    <div className="mt-2 space-y-2">
      <p role="alert" className="text-navy">
        {what} could not be loaded. {navigator.onLine === false ? 'You are offline: try again when you are back online.' : 'Check the connection, then try again.'}
      </p>
      <button type="button" onClick={() => reload()} className={SECOND}>
        Try again
      </button>
      {note}
    </div>
  )
}

/** One page of the app failed; the navigation around it still works. `reset` tries the same page again. */
export function PageScreen({ error, reset }: { error: unknown; reset?: () => void }) {
  const { reload, note } = useReload()
  if (error instanceof ChunkError) return <ChunkScreen error={error} reset={reset} />
  return (
    <section className="mx-auto max-w-xl space-y-3 rounded-2xl border border-navy-100 bg-white p-4">
      <FailureHeading title="This page hit a snag">
        <SavedLine />
      </FailureHeading>
      <p className="text-navy">Reload to try it again, or go to another page.</p>
      <div className="flex flex-wrap items-start gap-2">
        <button type="button" onClick={() => reload()} className={MAIN}>
          Reload
        </button>
        <HomeLink reset={reset} />
        <CopyProgress />
      </div>
      {note}
    </section>
  )
}

/** The whole app failed: no router, no page around it. */
export function AppScreen() {
  const { reload, note } = useReload()
  return (
    <main className="mx-auto max-w-xl space-y-3 p-6">
      <FailureHeading title="Something went wrong" big>
        <SavedLine />
      </FailureHeading>
      <p className="text-navy">Reload the page. If this comes back, go to Home and open something else.</p>
      <div className="flex flex-wrap items-start gap-2">
        <button type="button" onClick={() => reload()} className={MAIN}>
          Reload
        </button>
        <button
          type="button"
          onClick={() =>
            reload(() => {
              window.location.hash = '#/'
            })
          }
          className={SECOND}
        >
          Go to Home
        </button>
        <CopyProgress />
      </div>
      {note}
    </main>
  )
}
