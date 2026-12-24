import { useCallback, useEffect, useRef, useState } from 'react'
import { hide, show, startClock, thisMoment, tick, type Clocked } from '@/session/sat/clock'
import { loadRun, SAT_RUN_KEY, saveRun, wakeRun, type SatRunState } from '@/session/sat/run'
import { warnRunNotSaved } from './useStartRun'

/** The clock is saved this often; her answers are saved at once. */
const SAVE_EVERY_MS = 5000

export interface LiveRun {
  run: SatRunState
  /** Bring the clock up to date, change the run and save it. False when another window has it now: nothing was changed. */
  update: (change: (run: SatRunState) => SatRunState) => boolean
  /** The run as it is this moment (state on the screen may be a tick behind). */
  latest: () => SatRunState
  /** Another window went on with this run, or ended it. */
  elsewhere: boolean
  /** "Use it here": reads the saved run again. False when it is gone. */
  takeOver: () => boolean
  /** The run is over: from now on nothing here saves it. */
  close: () => void
}

/**
 * The open run on the screen: saved with every change, with its clock (session/sat/clock.ts). The clock comes first with
 * every change, so an answer tapped after a test's time was up is never taken. Give it a run that `loadRun` returned.
 */
export function useRun(opened: SatRunState): LiveRun {
  const at = useRef<Clocked>(null as unknown as Clocked)
  at.current ??= { run: opened, mark: startClock(thisMoment(), document.hidden) }
  /** The run as it was saved last, and when. */
  const saved = useRef({ run: opened, at: 0 })
  const closed = useRef(false)
  const lost = useRef(false)
  const warned = useRef(false)
  const [run, setRun] = useState(opened)
  const [elsewhere, setElsewhere] = useState(false)

  const lose = useCallback(() => {
    lost.current = true
    setElsewhere(true)
  }, [])

  const update = useCallback(
    (change: (run: SatRunState) => SatRunState): boolean => {
      if (closed.current || lost.current) return false
      at.current = tick(at.current, thisMoment())
      // While the page is hidden the clock stands since then, and a tab may be closed without being shown again: the save
      // says when she was here last, so that opening the run counts all of the time she was away.
      const { hidden, wall } = at.current.mark
      const out = saveRun(change(at.current.run), hidden ? wall : Date.now())
      if (out.how === 'elsewhere') {
        lose()
        return false
      }
      if (out.how === 'memory' && !warned.current) {
        warned.current = true
        warnRunNotSaved(out.run.mode)
      }
      at.current = { ...at.current, run: out.run }
      saved.current = { run: out.run, at: performance.now() }
      setRun(out.run)
      return true
    },
    [lose],
  )

  useEffect(() => {
    const save = () => void update((r) => r)
    const timer = setInterval(() => {
      if (closed.current || lost.current) return
      at.current = tick(at.current, thisMoment())
      if (at.current.run === saved.current.run) return
      if (performance.now() - saved.current.at >= SAVE_EVERY_MS) save()
      else setRun(at.current.run)
    }, 1000)
    const onVisibility = () => {
      if (closed.current || lost.current) return
      at.current = (document.hidden ? hide : show)(at.current, thisMoment())
      save()
    }
    // Only another window's writes come here: it went on with the run, ended it, or cleared everything.
    const onStorage = (e: StorageEvent) => {
      if (!closed.current && (e.key === SAT_RUN_KEY || e.key === null)) lose()
    }
    // Opening a run takes it: the window it was open in is told, and the time since its last save was time away.
    update((r) => wakeRun(r, Date.now()))
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', save)
    window.addEventListener('storage', onStorage)
    return () => {
      save()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', save)
      window.removeEventListener('storage', onStorage)
    }
  }, [update, lose])

  const latest = useCallback(() => at.current.run, [])
  const close = useCallback(() => {
    closed.current = true
  }, [])
  const takeOver = useCallback((): boolean => {
    const now = loadRun()
    if (!now || now.id !== opened.id || now.finishedAt !== undefined) return false
    at.current = { run: now, mark: startClock(thisMoment(), document.hidden) }
    lost.current = false
    setElsewhere(false)
    return update((r) => wakeRun(r, Date.now()))
  }, [opened.id, update])

  return { run, update, latest, elsewhere, takeOver, close }
}
