import { useEffect, useRef, useState } from 'react'
import { hasResultsBreak, resultsNotice, runResultsBreak, type SetEndInfo } from '@/session/breaks'

/**
 * For a page with her results: the words to show beside "Done" (null: none), and what "Done" calls. The break only runs
 * when its words were on the screen. It is asked again every second, because an ad may finish loading while she reads;
 * once the words are there they stay. `offered` false: no break here (an old result she only looks up).
 */
export function useResultsBreak({ timed }: SetEndInfo, offered = true): { notice: string | null; leave: (go: () => void) => void } {
  const [notice, setNotice] = useState(() => (offered ? resultsNotice({ timed }) : null))
  useEffect(() => {
    if (!offered || notice !== null || !hasResultsBreak()) return
    const id = setInterval(() => setNotice(resultsNotice({ timed })), 1000)
    return () => clearInterval(id)
  }, [offered, notice, timed])
  const left = useRef(false)
  const leave = (go: () => void) => {
    if (left.current) return
    left.current = true
    if (notice === null) go()
    else runResultsBreak(go, { timed })
  }
  return { notice, leave }
}
