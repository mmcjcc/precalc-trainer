/**
 * One question of a test: the clock that counts down, the grid of all questions, marking, crossing out, going back and
 * forth. Nothing here says or shows whether an answer is right; the page knows it only as the question's own data.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useDockedComposer } from '@/components/appChrome'
import { BottomSheet } from '@/components/BottomSheet'
import { ScratchPad } from '@/components/scratch/ScratchPad'
import { useLayout } from '@/components/useBreakpoint'
import { WARN_SECS } from '@/session/sat/plan'
import { currentAttemptId, runPosition, setAnswer, slotAt, slotItem, timeLeft, toggleMarked, toggleStruck, type SatRunState } from '@/session/sat/run'
import { goTo, moduleOverview } from '@/session/sat/testRun'
import { Choices } from './Choices'
import { ItemView } from './ItemView'
import { openText, QuestionGrid } from './QuestionGrid'
import { ReferenceSheet } from './ReferenceSheet'
import { MoreIcon, PencilIcon, RunBar, RunClock, type BarTool } from './RunBar'
import { TypedBox } from './TypedBox'
import { ACTION_BUTTONS, ACTION_ROW } from './useKeypadRoom'
import { useCalculator } from './useCalculator'
import { useNotTooSoon } from './useNotTooSoon'
import { SECTION_TITLE } from './words'

/** "5 minutes left" stands in the bar for this long. */
const WARNING_MS = 12_000

/** Two taps closer together than this are one: the second would skip a question she has not seen. */
const SAME_TAP_MS = 350

export const moduleName = (run: SatRunState): string => `module ${run.modules[run.at.module]!.stage}`

/** True for a while once five minutes are left in this module. Not when she comes back with less than that left. */
function useWarning(run: SatRunState): boolean {
  const left = timeLeft(run) ?? 0
  const low = left <= WARN_SECS && left > 0
  const wasLow = useRef(low)
  const [warning, setWarning] = useState(false)
  useEffect(() => {
    const now = low && !wasLow.current
    wasLow.current = low
    if (!now) return
    setWarning(true)
    const id = setTimeout(() => setWarning(false), WARNING_MS)
    return () => {
      clearTimeout(id)
      setWarning(false)
    }
  }, [low])
  return warning
}

type Sheet = 'more' | 'formulas' | 'scratch' | 'grid' | 'hand-in' | null

interface Props {
  run: SatRunState
  /** Change the run and save it (`useRun`). */
  update: (change: (run: SatRunState) => SatRunState) => boolean
  clockHidden: boolean
  onClockHidden: (hidden: boolean) => void
  onHandIn: () => void
  /** The module is being handed in: the next one is drawn. */
  handingIn: boolean
  onLeave: () => void
  onEnd: () => void
}

export function TestQuestion({ run, update, clockHidden, onClockHidden, onHandIn, handingIn, onLeave, onEnd }: Props) {
  const phone = useLayout() === 'phone'
  useDockedComposer(phone)
  const [sheet, setSheet] = useState<Sheet>(null)
  const closeSheet = useCallback(() => setSheet(null), [])
  const topRef = useRef<HTMLDivElement>(null)
  const notTooSoon = useNotTooSoon(sheet)

  const module = run.modules[run.at.module]!
  const slot = slotAt(run)
  const item = slotItem(slot)
  const { number, total } = runPosition(run)
  const attemptId = currentAttemptId(run)
  const math = module.section === 'math'
  const last = number === total
  const name = moduleName(run)
  const warning = useWarning(run)

  const clock = (
    <RunClock
      secs={module.overtime ? module.usedSecs - (module.limitSecs ?? 0) : module.usedSecs}
      left={timeLeft(run) ?? 0}
      extra={module.overtime === true}
      note={warning ? '5 min left' : undefined}
      hidden={clockHidden}
      onToggle={() => onClockHidden(!clockHidden)}
    />
  )
  const calculator = useCalculator({ on: math, item, number, clock })

  const movedAt = useRef(-Infinity)
  const go = useCallback(
    (to: number) => {
      movedAt.current = performance.now()
      update((r) => goTo(r, to))
    },
    [update],
  )
  const back = useCallback(() => go(number - 2), [go, number])
  const next = useCallback(() => {
    if (last) setSheet('grid')
    else go(number)
  }, [go, last, number])
  const tapped = (then: () => void) => () => {
    if (performance.now() - movedAt.current >= SAME_TAP_MS) then()
  }
  const answer = useCallback((value: string | null) => void update((r) => setAnswer(r, value)), [update])

  // Every question starts at its top and says which one it is.
  useEffect(() => {
    window.scrollTo(0, 0)
    topRef.current?.focus({ preventScroll: true })
  }, [attemptId])

  // Keys: A to D pick, Enter goes on, left and right move. A box, an open sheet and the calculator keep their own keys. In
  // the choices left and right move too, so that a key pressed after picking C never changes it to D; up and down choose.
  useEffect(() => {
    if (sheet !== null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return
      // A dialog that is not one of these sheets ("End the test here?") stands over the question.
      if (document.querySelector('[aria-modal="true"]')) return
      const t = e.target instanceof HTMLElement ? e.target : null
      const radio = t instanceof HTMLInputElement && t.type === 'radio'
      if (t && !radio && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        // A wide table or formula that has the focus scrolls with them.
        if (t && t.scrollWidth > t.clientWidth && /^(auto|scroll)$/.test(getComputedStyle(t).overflowX)) return
        e.preventDefault()
        if (e.key === 'ArrowLeft' ? number > 1 : !last) go(e.key === 'ArrowLeft' ? number - 2 : number)
        return
      }
      if (e.repeat) return
      if (e.key === 'Enter') {
        if (t?.closest('button, a, summary')) return
        e.preventDefault()
        next()
        return
      }
      const letter = e.key.toUpperCase()
      if (item?.format === 'mc' && item.choices.some((c) => c.id === letter)) {
        e.preventDefault()
        answer(letter)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [answer, go, item, last, next, number, sheet])

  const scratch: BarTool = { label: 'Scratch pad', icon: <PencilIcon />, onClick: () => setSheet('scratch'), dialog: true }
  const more: BarTool = { label: 'More', icon: <MoreIcon />, onClick: () => setSheet('more'), dialog: true }
  const row = 'min-h-11 w-full rounded-xl border border-navy-100 bg-white px-4 text-left font-semibold text-navy hover:bg-navy-50'
  const action = 'min-h-[48px] rounded-xl px-[14px] font-semibold whitespace-nowrap'
  const plain = `${action} border-2 border-navy-100 bg-white text-navy hover:bg-navy-50`
  const overview = sheet === 'grid' || sheet === 'hand-in' ? moduleOverview(run) : null
  const firstBlank = overview?.questions.find((q) => !q.gone && (!q.answered || q.unreadable))

  return (
    <div className={phone ? 'phone-problem-column flex flex-col' : 'mx-auto flex max-w-6xl flex-col'} data-sat-run={run.kind}>
      <RunBar number={number} total={total} clock={clock} tools={math ? [calculator.tool, more] : [scratch, more]} onLeave={onLeave} onPosition={() => setSheet('grid')} sticky={phone} />
      <p role="status" aria-live="polite" className="sr-only">
        {warning ? `Five minutes left in ${name}.` : ''}
      </p>
      <div
        ref={topRef}
        tabIndex={-1}
        aria-label={`${SECTION_TITLE[module.section]}, ${name}, question ${number} of ${total}`}
        role="group"
        // It takes the focus only to be read out. Nothing can be done with it, so it shows no ring.
        className={`flex-1 space-y-4 py-3 shadow-none! outline-none! ${phone ? '[&_:is(input,button)]:scroll-mt-20' : ''}`}
      >
        {item ? (
          <ItemView item={item} id={attemptId} beside={calculator.beside}>
            {(questionId) =>
              item.format === 'mc' ? (
                <Choices
                  item={item}
                  name={attemptId}
                  labelledBy={questionId}
                  answer={slot.answer}
                  struck={slot.struck}
                  onPick={answer}
                  onStrike={(id) => update((r) => toggleStruck(r, id))}
                />
              ) : (
                <TypedBox labelledBy={questionId} value={slot.answer ?? ''} onChange={answer} onEnter={next} enter={{ label: 'Next', name: 'next question' }} />
              )
            }
          </ItemView>
        ) : (
          <p className="mx-auto max-w-[42rem] rounded-2xl border border-navy-100 bg-white p-4 text-navy">This question was updated and does not count. Go on to the next one.</p>
        )}
      </div>
      <div className={`${ACTION_ROW} ${phone ? '-mx-4 px-4' : ''}`} data-sat-actions="">
        {/* Where the bar with the clock does not stay on the screen (RunBar), this row does. The status above says it aloud. */}
        {phone && warning && (
          <p aria-hidden className="hidden pb-1 font-semibold text-coral-700 [@media(max-height:479.98px)]:block [html[data-keypad-open]_&]:block" data-sat-note="">
            5 min left
          </p>
        )}
        {/* At a large text size "Next" goes on a row of its own. */}
        <div className={`flex flex-wrap gap-[8px] ${ACTION_BUTTONS}`}>
          <button type="button" onClick={tapped(back)} disabled={number === 1} className={`${plain} disabled:opacity-50`}>
            Back
          </button>
          <button
            type="button"
            aria-pressed={slot.marked}
            onClick={() => update(toggleMarked)}
            className={`${action} border-2 text-navy ${slot.marked ? 'border-gold bg-gold-100' : 'border-navy-100 bg-white hover:bg-navy-50'}`}
          >
            {slot.marked ? 'Marked' : 'Mark'}
          </button>
          <button
            type="button"
            onClick={tapped(next)}
            // Enter held down would run through the whole module.
            onKeyDown={(e) => {
              if (e.repeat && e.key === 'Enter') e.preventDefault()
            }}
            data-primary-action=""
            className={`${action} flex-1 bg-navy text-lg text-white hover:bg-navy-600`}
          >
            {last ? 'All questions' : 'Next'}
          </button>
        </div>
      </div>

      {calculator.cover}
      <BottomSheet open={sheet === 'more'} onClose={closeSheet} title="More">
        <div className="space-y-2">
          <p className="text-sm text-navy/80">
            {SECTION_TITLE[module.section]}, {name}
          </p>
          {math && (
            <>
              <button type="button" onClick={() => setSheet('formulas')} className={row}>
                Formulas
              </button>
              <button type="button" onClick={() => setSheet('scratch')} className={row}>
                Scratch pad
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              setSheet(null)
              onEnd()
            }}
            className={row}
          >
            End the test here
          </button>
        </div>
      </BottomSheet>
      <BottomSheet open={sheet === 'formulas'} onClose={closeSheet} title="Formulas">
        <ReferenceSheet />
      </BottomSheet>
      <BottomSheet open={sheet === 'scratch'} onClose={closeSheet} title="Scratch pad">
        <ScratchPad attemptId={attemptId} size="sheet" />
      </BottomSheet>
      <BottomSheet open={sheet === 'grid'} onClose={closeSheet} title={`${SECTION_TITLE[module.section]}, ${name}`}>
        {overview && (
          <QuestionGrid
            overview={overview}
            module={name}
            onGo={(to) => {
              setSheet(null)
              go(to)
            }}
            onHandIn={notTooSoon(() => setSheet('hand-in'))}
          />
        )}
      </BottomSheet>
      <BottomSheet open={sheet === 'hand-in'} onClose={closeSheet} title={`Hand in ${name}?`}>
        {overview && (
          <div className="space-y-3">
            <p className="text-navy" data-sat-open-count="">
              {openText(overview) ? `${openText(overview)}.` : 'You have answered every question.'}
              {firstBlank && ' A wrong answer costs nothing, so put something down for each.'}
            </p>
            <p className="text-navy/80">You cannot come back to {name} after this.</p>
            {firstBlank && (
              <button
                type="button"
                onClick={() => {
                  setSheet(null)
                  go(firstBlank.number - 1)
                }}
                className={`${row} text-center`}
              >
                Go to question {firstBlank.number}
              </button>
            )}
            <button
              type="button"
              disabled={handingIn}
              onClick={notTooSoon(onHandIn)}
              className="min-h-12 w-full rounded-xl bg-navy px-4 font-semibold text-white hover:bg-navy-600 disabled:opacity-60"
            >
              {handingIn ? 'Handing it in…' : 'Hand it in'}
            </button>
            <button type="button" onClick={closeSheet} className="min-h-11 w-full rounded-xl px-4 font-semibold text-navy underline">
              Keep working
            </button>
          </div>
        )}
      </BottomSheet>
    </div>
  )
}
