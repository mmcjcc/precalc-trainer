import { useCallback, useEffect, useRef, useState } from 'react'
import { addAway, addWork, loadRun, SAT_RUN_KEY, saveRun, wakeRun, type SatRunState } from '@/session/sat/run'
import { warnRunNotSaved } from './useStartRun'

/** The clock is saved this often; her answers are saved at once. */
const SAVE_EVERY_SECS = 5

export interface LiveRun {
  run: SatRunState
  /** Change the run and save it. False when another window has it now: nothing was changed. */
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
 * The open run on the screen: saved with every change, with its clock. The clock counts only while the page can be seen;
 * a hidden tab, a sleeping laptop and a closed app are time away. Give it a run that `loadRun` returned.
 */
export function useRun(opened: SatRunState): LiveRun {
  const ref = useRef(opened)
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
      const saved = saveRun(change(ref.current))
      if (saved.how === 'elsewhere') {
        lose()
        return false
      }
      if (saved.how === 'memory' && !warned.current) {
        warned.current = true
        warnRunNotSaved()
      }
      ref.current = saved.run
      setRun(saved.run)
      return true
    },
    [lose],
  )

  useEffect(() => {
    let last = performance.now()
    let hiddenAt: number | null = document.hidden ? Date.now() : null
    let unsavedSecs = 0
    /** Seconds since the last step, put on the clock (in memory). */
    const step = () => {
      const now = performance.now()
      const secs = (now - last) / 1000
      last = now
      if (closed.current || lost.current || hiddenAt !== null) return
      const next = addWork(ref.current, secs)
      if (next === ref.current) return
      ref.current = next
      unsavedSecs += secs
      setRun(next)
    }
    const save = () => {
      unsavedSecs = 0
      update((r) => r)
    }
    const timer = setInterval(() => {
      step()
      if (unsavedSecs >= SAVE_EVERY_SECS) save()
    }, 1000)
    const onVisibility = () => {
      step()
      if (document.hidden) {
        hiddenAt ??= Date.now()
        save()
        return
      }
      if (hiddenAt === null) return
      const away = (Date.now() - hiddenAt) / 1000
      hiddenAt = null
      update((r) => addAway(r, away))
    }
    const onHide = () => {
      step()
      save()
    }
    // Only another window's writes come here: it went on with the run, ended it, or cleared everything.
    const onStorage = (e: StorageEvent) => {
      if (!closed.current && (e.key === SAT_RUN_KEY || e.key === null)) lose()
    }
    // Opening a run takes it: the window it was open in is told, and the time since its last save was time away.
    update((r) => wakeRun(r, Date.now()))
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onHide)
    window.addEventListener('storage', onStorage)
    return () => {
      onHide()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onHide)
      window.removeEventListener('storage', onStorage)
    }
  }, [update, lose])

  const latest = useCallback(() => ref.current, [])
  const close = useCallback(() => {
    closed.current = true
  }, [])
  const takeOver = useCallback((): boolean => {
    const now = loadRun()
    if (!now || now.id !== opened.id || now.finishedAt !== undefined) return false
    ref.current = now
    lost.current = false
    setElsewhere(false)
    return update((r) => wakeRun(r, Date.now()))
  }, [opened.id, update])

  return { run, update, latest, elsewhere, takeOver, close }
}
