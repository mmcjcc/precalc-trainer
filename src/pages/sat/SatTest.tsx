/**
 * A test on the screen (`/sat/run`, for a run of mode 'test'): which of its screens she sees, and the steps between them.
 * The rules are in session/sat/testRun.ts. Nothing says right or wrong, and nothing is logged, before it is finished.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useFullScreenPage } from '@/components/appChrome'
import { Elsewhere } from '@/components/sat/Elsewhere'
import { Between, Break, EndTest, TimeUp } from '@/components/sat/TestPauses'
import { TestQuestion } from '@/components/sat/TestQuestion'
import { useCalculatorReady } from '@/components/sat/useCalculator'
import { useRun } from '@/components/sat/useRun'
import { finishRun, type SatRunState } from '@/session/sat/run'
import { handIn, startNextModule, takeExtraTime, testPhase } from '@/session/sat/testRun'
import { useStore } from '@/store'

const HUB = '/c/sat'

export function TestScreen({ opened }: { opened: SatRunState }) {
  const navigate = useNavigate()
  useFullScreenPage()
  const { run, update, latest, elsewhere, takeOver, close } = useRun(opened)
  const [clockHidden, setClockHidden] = useState(false)
  const [handingIn, setHandingIn] = useState(false)
  const [ending, setEnding] = useState(false)
  // The time runs out while it asks "End the test here?": that page has its own question, and this one does not come back.
  const phase = testPhase(run, Date.now())
  const over = phase === 'time-up'
  useEffect(() => {
    if (over) setEnding(false)
  }, [over])
  // Always the same function: the screen draws itself every second, and a sheet starts over with another `onClose`.
  const keepOn = useCallback(() => setEnding(false), [])
  useCalculatorReady(run.kind === 'full' || run.modules[0]!.section === 'math')

  /** The result, and no ad before it: that place belongs to practice. */
  const putAway = useCallback(() => {
    close()
    const id = finishRun(latest())
    navigate(id ? `/sat/result/${id}` : HUB, { replace: true })
  }, [close, latest, navigate])

  // Drawing the next module can take a moment on a slow phone: the button says so first.
  const drawing = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(drawing.current), [])
  const handInNow = useCallback(() => {
    setHandingIn(true)
    clearTimeout(drawing.current)
    drawing.current = setTimeout(() => {
      const saved = update((r) => handIn(r, useStore.getState().satResults, Date.now()))
      setHandingIn(false)
      if (saved && latest().finishedAt !== undefined) putAway()
    }, 30)
  }, [latest, putAway, update])

  const start = () => update((r) => startNextModule(r, Date.now()))
  const leave = () => navigate(HUB)
  // Another window may have gone on with it: then `update` says no, and the screen says so.
  const end = () => {
    setEnding(false)
    if (update((r) => r)) putAway()
  }

  if (elsewhere) {
    return (
      <Elsewhere
        test
        onUse={() => {
          if (!takeOver()) navigate(HUB, { replace: true })
        }}
        onLeave={leave}
      />
    )
  }

  if (phase === 'finished') return <p role="status">Getting your result…</p>
  return (
    <>
      {phase === 'question' && (
        <TestQuestion
          run={run}
          update={update}
          clockHidden={clockHidden}
          onClockHidden={setClockHidden}
          onHandIn={handInNow}
          handingIn={handingIn}
          onLeave={leave}
          onEnd={() => setEnding(true)}
        />
      )}
      {phase === 'time-up' && <TimeUp run={run} handingIn={handingIn} onHandIn={handInNow} onExtra={() => update(takeExtraTime)} onLeave={leave} />}
      {phase === 'between' && <Between run={run} onStart={start} onLeave={leave} onEnd={() => setEnding(true)} />}
      {run.view === 'break' && <Break run={run} update={update} onStart={start} onLeave={leave} onEnd={() => setEnding(true)} />}
      <EndTest run={run} open={ending && !over} onClose={keepOn} onEnd={end} />
    </>
  )
}
