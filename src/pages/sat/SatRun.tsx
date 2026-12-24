/**
 * The run she has open, one question at a time (`/sat/run`). Practice: she checks each answer and gets the explanation at
 * once, then goes on. Everything is saved as she goes, so × and the browser's Back both keep her place.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useDockedComposer, useFullScreenPage } from '@/components/appChrome'
import { BottomSheet } from '@/components/BottomSheet'
import type { GraphFromState } from '@/components/grapher/GraphItButton'
import { useKeypadStore } from '@/components/keypadStore'
import { Choices } from '@/components/sat/Choices'
import { Explain } from '@/components/sat/Explain'
import { ItemsGate } from '@/components/sat/ItemsGate'
import { ItemView } from '@/components/sat/ItemView'
import { ReferenceSheet } from '@/components/sat/ReferenceSheet'
import { CalculatorIcon, MoreIcon, PencilIcon, RunBar, type BarTool } from '@/components/sat/RunBar'
import { TypedBox } from '@/components/sat/TypedBox'
import { useRun } from '@/components/sat/useRun'
import { runTitle } from '@/components/sat/words'
import { ScratchPad } from '@/components/scratch/ScratchPad'
import { useLayout } from '@/components/useBreakpoint'
import { satOpen } from '@/content/sat/gate'
import { gradeTyped } from '@/content/sat/typed'
import { setEndBreak } from '@/session/breaks'
import {
  checkedCount,
  currentAttemptId,
  finishRun,
  loadRun,
  logChecked,
  markChecked,
  nextQuestion,
  runPosition,
  setAnswer,
  settleRun,
  slotAt,
  slotItem,
  toggleMarked,
  toggleStruck,
  type SatRunState,
} from '@/session/sat/run'

const HUB = '/c/sat'
/** "Next" stands where "Check" was: a tap this soon after it was the second half of a double click. */
const DOUBLE_CLICK_MS = 400

export default function SatRunPage() {
  const [run] = useState(() => (satOpen() ? loadRun() : null))
  if (!run) return <Navigate to={HUB} replace />
  return <ItemsGate>{() => (run.finishedAt !== undefined ? <PutAway /> : <RunScreen opened={run} />)}</ItemsGate>
}

/** The app closed between the last question and the result: finish the steps, then show it. */
function PutAway() {
  const navigate = useNavigate()
  useEffect(() => {
    let on = true
    void settleRun().then((id) => on && navigate(id ? `/sat/result/${id}` : HUB, { replace: true }))
    return () => {
      on = false
    }
  }, [navigate])
  return <p role="status">Getting your result…</p>
}

function Elsewhere({ onUse, onLeave }: { onUse: () => void; onLeave: () => void }) {
  return (
    <div className="mx-auto max-w-md space-y-3 py-8" data-sat-elsewhere="">
      <h1 className="text-2xl font-semibold text-navy">This set is open in another window</h1>
      <p className="text-navy/80">Go on there, or use it here with everything you have answered so far.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onUse} className="min-h-11 rounded-xl bg-navy px-4 font-semibold text-white hover:bg-navy-600">
          Use it here
        </button>
        <button type="button" onClick={onLeave} className="min-h-11 rounded-xl border border-navy-100 bg-white px-4 font-semibold text-navy hover:bg-navy-50">
          Leave it there
        </button>
      </div>
    </div>
  )
}

function RunScreen({ opened }: { opened: SatRunState }) {
  const navigate = useNavigate()
  const phone = useLayout() === 'phone'
  useFullScreenPage()
  useDockedComposer(phone)
  // The keypad has a Check of its own, and the row of buttons would cover the box she types in.
  const typing = useKeypadStore((s) => s.target !== null)
  const { run, update, latest, elsewhere, takeOver, close } = useRun(opened)
  const [sheet, setSheet] = useState<'more' | 'formulas' | 'scratch' | null>(null)
  const [nudge, setNudge] = useState<string | null>(null)
  const explainRef = useRef<HTMLDivElement>(null)
  const topRef = useRef<HTMLDivElement>(null)
  const checkedAt = useRef(-Infinity)
  const closeSheet = useCallback(() => setSheet(null), [])

  const slot = slotAt(run)
  const item = slotItem(slot)
  const { number, total } = runPosition(run)
  const attemptId = currentAttemptId(run)
  const shown = slot.checked === true
  const section = run.modules[run.at.module]!.section
  const last = number === total
  const usedSecs = run.modules.reduce((n, m) => n + m.usedSecs, 0)

  const end = useCallback(() => {
    // Another window may have gone on with it (then the screen says so), and a second tap finds it closed already.
    if (!update((r) => r)) return
    const complete = nextQuestion(latest()) === null && (slotAt(latest()).checked === true || slotItem(slotAt(latest())) === null)
    close()
    const id = finishRun(latest())
    const go = () => navigate(id ? `/sat/result/${id}` : HUB, { replace: true })
    // The one place an ad may stand in the store app: after a practice run she finished, before its result.
    if (id && complete) setEndBreak(go, { timed: false })
    else go()
  }, [close, latest, navigate, update])

  const check = useCallback(() => {
    const now = slotAt(latest())
    const q = slotItem(now)
    if (!q || now.checked) return
    if (now.answer === null) {
      setNudge(q.format === 'mc' ? 'Pick an answer first. A guess costs nothing.' : 'Type an answer first. A guess costs nothing.')
      return
    }
    if (q.format === 'typed' && gradeTyped(now.answer, q).verdict === 'invalid') {
      setNudge('That is not a number yet. Try something like 12, 3.5 or 7/2.')
      return
    }
    setNudge(null)
    // Saved as checked first: an answer in the log is then never open to change.
    if (!update((r) => markChecked(r))) return
    checkedAt.current = performance.now()
    logChecked(latest())
  }, [latest, update])

  const next = useCallback(() => {
    if (performance.now() - checkedAt.current < DOUBLE_CLICK_MS) return
    setNudge(null)
    if (nextQuestion(latest()) === null) end()
    else update((r) => nextQuestion(r) ?? r)
  }, [end, latest, update])

  const primary = shown || !item ? next : check
  const answer = useCallback(
    (value: string | null) => {
      setNudge(null)
      update((r) => setAnswer(r, value))
    },
    [update],
  )

  // A new question starts at its top, and says which one it is.
  const seen = useRef(attemptId)
  useEffect(() => {
    if (seen.current === attemptId) return
    seen.current = attemptId
    window.scrollTo(0, 0)
    topRef.current?.focus({ preventScroll: true })
  }, [attemptId])

  // The explanation comes into view under the question.
  const wasShown = useRef(shown)
  useEffect(() => {
    if (shown && !wasShown.current) explainRef.current?.scrollIntoView?.({ block: 'nearest' })
    wasShown.current = shown
  }, [shown])

  // Keys: A to D pick, Enter checks or goes on. A box, a button or an open sheet keeps its own keys.
  useEffect(() => {
    if (elsewhere || sheet !== null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.defaultPrevented) return
      const t = e.target instanceof HTMLElement ? e.target : null
      const radio = t instanceof HTMLInputElement && t.type === 'radio'
      if (t && !radio && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      if (e.key === 'Enter') {
        if (t?.closest('button, a, summary')) return
        e.preventDefault()
        primary()
        return
      }
      const letter = e.key.toUpperCase()
      if (item?.format === 'mc' && !shown && item.choices.some((c) => c.id === letter)) {
        e.preventDefault()
        answer(letter)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [answer, elsewhere, item, primary, sheet, shown])

  const leave = () => navigate(HUB)
  if (elsewhere) {
    return (
      <Elsewhere
        onUse={() => {
          if (!takeOver()) navigate(HUB, { replace: true })
        }}
        onLeave={leave}
      />
    )
  }

  const calculator: BarTool = {
    label: 'Calculator',
    icon: <CalculatorIcon />,
    onClick: () => {
      const state: GraphFromState = { graphFrom: '/sat/run' }
      navigate('/graph', { state })
    },
  }
  const scratch: BarTool = { label: 'Scratch pad', icon: <PencilIcon />, onClick: () => setSheet('scratch'), dialog: true }
  const more: BarTool = { label: 'More', icon: <MoreIcon />, onClick: () => setSheet('more'), dialog: true }
  const row = 'min-h-11 w-full rounded-xl border border-navy-100 bg-white px-4 text-left font-semibold text-navy hover:bg-navy-50'
  const mainWords = shown || !item ? (last ? 'See how you did' : 'Next') : 'Check'

  return (
    <div className={phone ? 'phone-problem-column flex flex-col' : 'mx-auto flex max-w-6xl flex-col'} data-sat-run={run.kind}>
      <RunBar number={number} total={total} secs={usedSecs} tools={section === 'math' ? [calculator, more] : [scratch, more]} onLeave={leave} />
      <div ref={topRef} tabIndex={-1} aria-label={`Question ${number} of ${total}`} role="group" className="flex-1 space-y-4 py-3 outline-none">
        {slot.redoOf !== undefined && (
          <p className="text-sm font-semibold text-coral-700">
            {slot.ref.startsWith('b/') ? 'One you missed before' : 'Same kind as one you missed, new numbers'}
          </p>
        )}
        {item ? (
          <ItemView key={attemptId} item={item}>
            {(questionId) => (
              <>
                {item.format === 'mc' ? (
                  <Choices
                    item={item}
                    name={attemptId}
                    labelledBy={questionId}
                    answer={slot.answer}
                    struck={slot.struck}
                    shown={shown}
                    onPick={answer}
                    onStrike={(id) => update((r) => toggleStruck(r, id))}
                  />
                ) : shown ? (
                  <p className="text-ink">
                    Your answer: <strong className="font-mono text-lg">{slot.answer?.replace('-', '−')}</strong>
                  </p>
                ) : (
                  <TypedBox labelledBy={questionId} value={slot.answer ?? ''} onChange={answer} onEnter={check} enter={{ label: 'Check', name: 'check' }} note={typing ? nudge : null} />
                )}
                {shown && (
                  <div ref={explainRef} className="scroll-mb-24">
                    <Explain item={item} answer={slot.answer} />
                  </div>
                )}
              </>
            )}
          </ItemView>
        ) : (
          <p className="mx-auto max-w-[42rem] rounded-2xl border border-navy-100 bg-white p-4 text-navy">
            This question was updated and does not count. Go on to the next one.
          </p>
        )}
      </div>
      <div
        className={typing ? 'sr-only' : `composer-sticky sticky z-20 mt-auto border-t border-navy-100 bg-white pt-2 ${phone ? '-mx-4 px-4' : ''}`}
        data-sat-actions=""
      >
        <p role="status" aria-live="polite" className={nudge && !typing ? 'pb-2 font-semibold text-navy' : 'sr-only'}>
          {typing ? '' : (nudge ?? '')}
        </p>
        <div className={typing ? 'hidden' : 'flex gap-2'}>
          {item && (
            <button
              type="button"
              aria-pressed={slot.marked}
              onClick={() => update(toggleMarked)}
              className={`min-h-[48px] rounded-xl border-2 px-[16px] font-semibold text-navy ${slot.marked ? 'border-gold bg-gold-100' : 'border-navy-100 bg-white hover:bg-navy-50'}`}
            >
              {slot.marked ? 'Marked' : 'Mark'}
            </button>
          )}
          <button
            type="button"
            onClick={primary}
            // Enter held down would press Check and then Next.
            onKeyDown={(e) => {
              if (e.repeat && e.key === 'Enter') e.preventDefault()
            }}
            data-primary-action=""
            className="min-h-[48px] flex-1 rounded-xl bg-navy px-[16px] text-lg font-semibold text-white hover:bg-navy-600"
          >
            {mainWords}
          </button>
        </div>
      </div>

      <BottomSheet open={sheet === 'more'} onClose={closeSheet} title="More">
        <div className="space-y-2">
          <p className="text-sm text-navy/80">{runTitle(run, run.modules[0]?.slots[0]?.skill)}</p>
          {section === 'math' && (
            <>
              <button type="button" onClick={() => setSheet('formulas')} className={row}>
                Formulas
              </button>
              <button type="button" onClick={() => setSheet('scratch')} className={row}>
                Scratch pad
              </button>
            </>
          )}
          <button type="button" onClick={end} className={row}>
            {checkedCount(run) > 0 ? 'End it and see what I did' : 'End it'}
          </button>
        </div>
      </BottomSheet>
      <BottomSheet open={sheet === 'formulas'} onClose={closeSheet} title="Formulas">
        <ReferenceSheet />
      </BottomSheet>
      <BottomSheet open={sheet === 'scratch'} onClose={closeSheet} title="Scratch pad">
        <ScratchPad attemptId={attemptId} size="sheet" />
      </BottomSheet>
    </div>
  )
}
