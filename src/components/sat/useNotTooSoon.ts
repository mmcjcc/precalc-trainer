import { useCallback, useLayoutEffect, useRef } from 'react'

/** A second tap, or one meant for what stood there before. */
const TOO_SOON_MS = 600

/**
 * For a button that cannot be undone and that came where another one was: a screen that appears by itself when the time
 * is up, or after a tap. A press in its first moments was meant for what stood there, so it does nothing. `when` changes
 * with what is on the screen.
 */
export function useNotTooSoon(when: unknown = null): (then: () => void) => () => void {
  const since = useRef(-Infinity)
  useLayoutEffect(() => {
    since.current = performance.now()
  }, [when])
  return useCallback(
    (then) => () => {
      if (performance.now() - since.current >= TOO_SOON_MS) then()
    },
    [],
  )
}
