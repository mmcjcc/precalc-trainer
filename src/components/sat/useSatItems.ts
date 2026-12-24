import { useCallback, useEffect, useState } from 'react'
import { satPreview } from '@/content/sat/gate'
import { loadSatItems, satPool } from '@/content/sat/registry'

export type SatItemsState = { status: 'loading' | 'ready' | 'failed'; retry: () => void }

function loaded(): boolean {
  try {
    satPool('alg.linear-eq-1v')
    return true
  } catch {
    return false
  }
}

/** The questions, loaded with the first SAT screen. 'failed' when they would not load: offer `retry`. */
export function useSatItems(): SatItemsState {
  const [status, setStatus] = useState<SatItemsState['status']>(() => (loaded() ? 'ready' : 'loading'))
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (loaded()) return
    let on = true
    // Rows nobody has read yet are for looking at a screen on this computer only; satPreview() is false in a build.
    loadSatItems({ drafts: satPreview() }).then(
      () => on && setStatus('ready'),
      () => on && setStatus('failed'),
    )
    return () => {
      on = false
    }
  }, [attempt])
  const retry = useCallback(() => {
    setStatus('loading')
    setAttempt((n) => n + 1)
  }, [])
  return { status, retry }
}
