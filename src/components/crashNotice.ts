/**
 * Errors no error boundary sees (docs/progress/app-safety.md): a tap whose handler throws, a promise nobody waits for.
 * The screen is still there, but what she tapped did nothing. It says so, calmly and not more than once in a while.
 */
import { ChunkError } from '@/lazyRetry'
import { useStore } from '@/store'

export const QUIET_MS = 8_000

/** Not something she did, or something that has its own message. */
function isNoise(error: unknown, filename: string): boolean {
  // An image or a script that did not load, "ResizeObserver loop ...", and errors hidden by another origin have no error.
  if (error === null || error === undefined) return true
  // A browser extension.
  if (filename && !filename.startsWith(window.location.origin)) return true
  return error instanceof ChunkError || (error as { name?: unknown }).name === 'AbortError'
}

/** Listen for the life of the page. Returns the way to stop (tests). */
export function installCrashNotice(): () => void {
  let last = Number.NEGATIVE_INFINITY
  const tell = (error: unknown) => {
    console.error('Something the page tried did not work.', error)
    const now = Date.now()
    if (now - last < QUIET_MS && now >= last) return
    last = now
    try {
      const inProblem = /^#\/(p|own|set|review)(\/|$)/.test(window.location.hash)
      useStore.getState().toast('That did not work.', {
        detail: inProblem
          ? 'Your work so far is still here. Try again, or skip this problem.'
          : 'Your work so far is still here. Try again, or reload the page.',
      })
    } catch {
      /* it is in the console */
    }
  }
  const onError = (e: ErrorEvent) => {
    if (!isNoise(e.error, e.filename)) tell(e.error)
  }
  const onRejection = (e: PromiseRejectionEvent) => {
    if (!isNoise(e.reason, '')) tell(e.reason)
  }
  window.addEventListener('error', onError)
  window.addEventListener('unhandledrejection', onRejection)
  return () => {
    window.removeEventListener('error', onError)
    window.removeEventListener('unhandledrejection', onRejection)
  }
}
