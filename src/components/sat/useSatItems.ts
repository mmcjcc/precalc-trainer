import { useEffect, useState } from 'react'
import { satPool } from '@/content/sat/registry'
import { fetchSatItems } from '@/session/sat/loadItems'

function loaded(): boolean {
  try {
    satPool('alg.linear-eq-1v')
    return true
  } catch {
    return false
  }
}

/**
 * True once the questions are there: they load with the first SAT screen. When they would not load it throws, and the
 * screen's error boundary takes over as for any part of the app that did not come (components/ErrorScreens.tsx): one
 * reload by itself, then a message with "Try again".
 */
export function useSatItems(): boolean {
  const [ready, setReady] = useState(loaded)
  const [failed, setFailed] = useState<{ error: unknown } | null>(null)
  useEffect(() => {
    if (loaded()) return
    let on = true
    fetchSatItems().then(
      () => on && setReady(true),
      (error: unknown) => on && setFailed({ error }),
    )
    return () => {
      on = false
    }
  }, [])
  if (failed) throw failed.error
  return ready
}
