/** What a test shows between its questions: the time is up, a module is in, the break. Nothing here starts by itself. */
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { BottomSheet } from '@/components/BottomSheet'
import { checkedCount, leavesResult, type SatRunState } from '@/session/sat/run'
import { breakLeft, mendBreak, moduleOverview } from '@/session/sat/testRun'
import { openText } from './QuestionGrid'
import { useNotTooSoon } from './useNotTooSoon'
import { clockText, handedInText, minutesText, questionsText, SECTION_TITLE } from './words'

const button = 'min-h-12 w-full rounded-xl px-4 font-semibold'
const filled = `${button} bg-navy text-lg text-white hover:bg-navy-600 disabled:opacity-60`
const outlined = `${button} border border-navy-100 bg-white text-navy hover:bg-navy-50 disabled:opacity-60`

/** The page of a pause: leave, a heading that gets the focus (so it is read out), what to know, the buttons. */
function Pause({ title, onLeave, children }: { title: string; onLeave: () => void; children: ReactNode }) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    headingRef.current?.focus({ preventScroll: true })
  }, [title])
  return (
    <div className="mx-auto max-w-md space-y-4 pb-6" data-sat-pause="">
      <button
        type="button"
        onClick={onLeave}
        aria-label="Leave. Your place is saved."
        className="-ml-[8px] flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-navy hover:bg-navy-50"
      >
        <span aria-hidden className="text-[min(1.5rem,32px)] leading-none">
          ×
        </span>
      </button>
      <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-semibold text-navy shadow-none! outline-none!">
        {title}
      </h1>
      {children}
    </div>
  )
}

function EndLink({ onEnd }: { onEnd: () => void }) {
  return (
    <button type="button" onClick={onEnd} aria-haspopup="dialog" className="min-h-11 w-full rounded-xl px-4 font-semibold text-navy underline">
      End the test here
    </button>
  )
}

export function TimeUp({ run, handingIn, onHandIn, onExtra, onLeave }: { run: SatRunState; handingIn: boolean; onHandIn: () => void; onExtra: () => void; onLeave: () => void }) {
  // It comes by itself, maybe under a finger on its way to an answer.
  const notTooSoon = useNotTooSoon()
  const module = run.modules[run.at.module]!
  const overview = moduleOverview(run)
  const open = openText({ ...overview, marked: 0 })
  return (
    <Pause title="Time. On test day this module ends here." onLeave={onLeave}>
      <p className="text-navy">
        You answered {overview.total - overview.blank} of {questionsText(overview.total)} in {SECTION_TITLE[module.section]}, module {module.stage}
        {open && overview.unreadable > 0 ? ` (${open})` : ''}.
      </p>
      <button type="button" disabled={handingIn} onClick={notTooSoon(onHandIn)} data-primary-action="" className={filled}>
        {handingIn ? 'Handing it in…' : 'Hand it in'}
      </button>
      <button type="button" disabled={handingIn} onClick={notTooSoon(onExtra)} className={outlined}>
        Keep going in extra time
      </button>
      <p className="text-sm text-navy/80">With extra time your result shows both counts: what was right in time, and what was right in the end.</p>
    </Pause>
  )
}

/** Module 1 is in. Which second module waits for her is for the result to say. */
export function Between({ run, onStart, onLeave, onEnd }: { run: SatRunState; onStart: () => void; onLeave: () => void; onEnd: () => void }) {
  const notTooSoon = useNotTooSoon()
  const next = run.modules[run.at.module]!
  return (
    <Pause title={`Module ${next.stage - 1} is in.`} onLeave={onLeave}>
      <p className="text-navy">
        Next is module {next.stage} of {SECTION_TITLE[next.section]}: {questionsText(next.slots.length)}, {minutesText(next.limitSecs ?? 0)}. Its clock starts when you do.
      </p>
      <button type="button" onClick={notTooSoon(onStart)} data-primary-action="" className={filled}>
        Start module {next.stage}
      </button>
      <EndLink onEnd={onEnd} />
    </Pause>
  )
}

export function Break({
  run,
  update,
  onStart,
  onLeave,
  onEnd,
}: {
  run: SatRunState
  update: (change: (run: SatRunState) => SatRunState) => boolean
  onStart: () => void
  onLeave: () => void
  onEnd: () => void
}) {
  const notTooSoon = useNotTooSoon()
  const [now, setNow] = useState(Date.now)
  // It ends at a time of day, so it is asked for again and never counted.
  useEffect(() => {
    const look = () => {
      const t = Date.now()
      setNow(t)
      if (mendBreak(run, t) !== run) update((r) => mendBreak(r, t))
    }
    look()
    const id = setInterval(look, 1000)
    document.addEventListener('visibilitychange', look)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', look)
    }
  }, [run, update])
  const left = breakLeft(run, now)
  const next = run.modules[run.at.module]!
  const section = SECTION_TITLE[next.section]
  return (
    <Pause title={left > 0 ? 'Time for a break' : 'The break is over'} onLeave={onLeave}>
      {left > 0 ? (
        <>
          <p role="timer" aria-label={`${clockText(Math.ceil(left))} left of the break`} className="font-mono text-5xl font-semibold tabular-nums text-navy" data-sat-break="">
            {clockText(Math.ceil(left))}
          </p>
          <p className="text-navy">Stand up, drink something, look out of the window. The break keeps running when you lock your phone or close the app.</p>
        </>
      ) : (
        <p className="text-navy">Start {section} when you are ready.</p>
      )}
      <p className="text-navy/80">
        {section} comes next: two modules, {questionsText(next.slots.length)} and {minutesText(next.limitSecs ?? 0)} each. The clock starts when you do.
      </p>
      <button type="button" onClick={notTooSoon(onStart)} data-primary-action="" className={filled}>
        {left > 0 ? `Start ${section} now` : `Start ${section}`}
      </button>
      <EndLink onEnd={onEnd} />
    </Pause>
  )
}

/** Ending a test for good. Leaving it is enough to stop the clock, so this says so. */
export function EndTest({ run, open, onClose, onEnd }: { run: SatRunState; open: boolean; onClose: () => void; onEnd: () => void }) {
  const textId = useId()
  const notTooSoon = useNotTooSoon(open)
  const answered = checkedCount(run)
  const keeps = leavesResult(run)
  return (
    <BottomSheet open={open} onClose={onClose} title="End the test here?">
      <div className="space-y-3">
        <p id={textId} className="text-navy">
          {answered > 0
            ? `You keep the ${answered === 1 ? 'question you answered and see how it' : `${questionsText(answered)} you answered and see how they`} went.`
            : keeps
              ? `${handedInText(run)}, and that is kept as a result.`
              : 'You have not answered anything yet, so there is no result to keep.'}{' '}
          You cannot go on with this test afterwards.
        </p>
        <p className="text-navy/80">Only need a pause? Leave with × instead: your place is saved{run.view === 'break' ? '.' : ' and the clock waits.'}</p>
        <button type="button" onClick={onClose} className={filled}>
          Keep the test open
        </button>
        <button type="button" onClick={notTooSoon(onEnd)} aria-describedby={textId} className={outlined}>
          {keeps ? 'End it and see what I did' : 'End it'}
        </button>
      </div>
    </BottomSheet>
  )
}
