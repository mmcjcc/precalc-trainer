/**
 * The calculator beside the question: the app's grapher (components/grapher/GrapherView.tsx), whose rows also work out
 * plain numbers. It opens with her own last graph, and nothing is copied from the question.
 *
 * On a phone it covers the screen down to the math keypad, and under the keypad's layer (z-index 34, the keypad has 35; a
 * BottomSheet is at 40 and would cover the keys); on its side it has the plane beside the rows. From 840 px on it stands
 * where the page puts it, beside the question.
 * It knows nothing of the run: the page gives it the question's number and its clock, and keeps it mounted while it is
 * open. Keys typed in it stay in it, so a letter in a row never answers the question.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from 'react'
import { InPanel } from '@/components/grapher/GraphSheet'
import { ModeSwitch } from '@/components/grapher/ModeSwitch'
import { useKeypadStore } from '@/components/keypadStore'
import { useLayout, useLowPanes, useSideways } from '@/components/useBreakpoint'
import { importWithRetry, reloadPage } from '@/lazyRetry'
import { safeRead, safeWrite } from '@/store/storage'

/** On this device only, like the graph itself: she has seen the line about the calculator. */
export const CALC_HINT_KEY = 'pct.sat.calcHint'

/** Below this the plane and the rows do not fit together: the panel's body scrolls instead (as the Graph page does). */
const MIN_VIEW = 300
/** The same for the plane beside the rows, on a phone on its side. */
const LOW_VIEW = 100
/** Beside the question, while she types in a row: with less than this the rows have the panel's body to themselves. */
const ROWS_ONLY = 220
/** What the panel beside the question keeps over the keypad in any window: its head and a row. */
const MIN_TYPING = 160

interface Props {
  /** The question's number in its module: "Back to question 9". */
  number: number
  /** The run's clock. Shown on a phone only, where the panel covers the page's own. */
  clock: ReactNode
  onClose: () => void
  /** Beside the question, in the place of its table or figure: what to call that ("Table"), for the way back to it. */
  under?: string
}

type View = typeof import('@/components/grapher/GrapherView').GrapherView
let loaded: View | null = null

/** Fetch the calculator ahead of her first press, so it also opens when the connection has gone. */
export async function loadCalculator(): Promise<void> {
  loaded ??= (await importWithRetry(() => import('@/components/grapher/GrapherView'), 'Calculator')).GrapherView
}

/**
 * What the screen has left for the panel: down to the keypad, and beside the question to the row of buttons over it. While
 * she types in here in a low window (a tablet on its side) those buttons go until the keypad closes, as they do for the
 * answer's box (useKeypadRoom): the panel went on behind them and the keypad, with the row she was typing in.
 */
function usePanelHeight(outer: RefObject<HTMLElement | null>, docked: boolean): number {
  const [height, setHeight] = useState(600)
  const keypadH = useKeypadStore((s) => (s.target ? s.height : 0))
  const box = useKeypadStore((s) => s.target?.el ?? null)
  useLayoutEffect(() => {
    const row = docked ? document.querySelector('[data-sat-actions]') : null
    const typing = keypadH > 0 && box !== null && outer.current?.contains(box) === true
    const rowHeight = () => row?.getBoundingClientRect().height ?? 0
    const measure = () => {
      const vv = window.visualViewport
      // The phone's own keyboard makes the visual viewport smaller, and so does a pinch, which must not count.
      const view = vv ? vv.height * vv.scale : window.innerHeight
      if (!docked) {
        setHeight(Math.floor(view - keypadH))
        return
      }
      const top = (outer.current?.getBoundingClientRect().top ?? 0) + window.scrollY
      const room = view - top - keypadH - 8
      if (typing) {
        row?.removeAttribute('data-gives-way')
        row?.toggleAttribute('data-gives-way', room - rowHeight() < MIN_VIEW)
      }
      setHeight(Math.max(keypadH > 0 ? MIN_TYPING : MIN_VIEW, Math.floor(room - rowHeight())))
    }
    measure()
    window.addEventListener('resize', measure)
    window.visualViewport?.addEventListener('resize', measure)
    return () => {
      window.removeEventListener('resize', measure)
      window.visualViewport?.removeEventListener('resize', measure)
      if (typing) row?.removeAttribute('data-gives-way')
    }
  }, [outer, docked, keypadH, box])
  return height
}

/** The height of an element whose size does not depend on what is in it. */
function useOwnHeight(ref: RefObject<HTMLElement | null>): number {
  const [height, setHeight] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setHeight(el.clientHeight)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return height
}

const plainKey = (e: { ctrlKey: boolean; metaKey: boolean; altKey: boolean }) => !e.ctrlKey && !e.metaKey && !e.altKey

/**
 * The focus. Over the whole phone screen it stays off the question behind, which gets no keys and does not scroll. When
 * the panel closes with the focus still in it (or nowhere, the keypad put away), it goes back to where it was: the
 * Calculator button.
 */
function useFocus(panel: RefObject<HTMLElement | null>, cover: boolean, onClose: () => void) {
  const close = useRef(onClose)
  close.current = onClose
  // Three effects in this order: opening, the opener is noted before the panel takes the focus; closing, the panel lets
  // the focus go before the opener gets it.
  const opener = useRef<Element | null>(null)
  useLayoutEffect(() => {
    opener.current = document.activeElement
  }, [])
  useLayoutEffect(() => {
    if (!cover) return
    const el = panel.current
    // Also takes the focus off an answer box, whose keypad would type into the question behind.
    el?.focus({ preventScroll: true })
    // On <html>: BottomSheet does it on <body>, and one that is open when the panel goes would put this back there.
    const root = document.documentElement
    root.style.overflow = 'hidden'
    const ours = (t: EventTarget | null) => t instanceof Element && (el?.contains(t) === true || t.closest('[data-math-keypad], [aria-modal="true"]') !== null)
    const onFocusIn = (e: FocusEvent) => {
      if (!ours(e.target)) el?.focus({ preventScroll: true })
    }
    // With the keypad put away nothing has the focus, and a key would go to the page.
    const onKey = (e: KeyboardEvent) => {
      if (ours(e.target) || !plainKey(e) || document.querySelector('[aria-modal="true"]')) return
      if (e.key === 'Escape') close.current()
      if (e.key !== 'Tab') e.stopPropagation()
    }
    document.addEventListener('focusin', onFocusIn)
    window.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('focusin', onFocusIn)
      window.removeEventListener('keydown', onKey, true)
      root.style.overflow = ''
    }
  }, [panel, cover])
  useLayoutEffect(() => {
    const el = panel.current
    return () => {
      const now = document.activeElement
      if (now !== null && now !== document.body && !el?.contains(now)) return
      const before = opener.current
      if (before instanceof HTMLElement && before !== document.body && before.isConnected) before.focus({ preventScroll: true })
    }
  }, [panel])
}

function Hint({ onDone }: { onDone: () => void }) {
  return (
    <div className="mb-2 flex items-start gap-2 rounded-xl bg-navy-50 py-1 pl-3 text-sm text-navy" data-calc-hint="">
      <p className="min-w-0 flex-1 py-1.5">
        Type <span className="whitespace-nowrap font-mono font-semibold">12*3.5</span> in a row to see its value. On test day the calculator is a different one: try it in the College Board’s own
        practice app.
      </p>
      <button type="button" onClick={onDone} className="min-h-[44px] min-w-[44px] shrink-0 rounded-xl px-2 font-semibold underline hover:bg-white">
        OK
      </button>
    </div>
  )
}

function NotLoaded({ onRetry }: { onRetry: () => void }) {
  const [offline, setOffline] = useState(false)
  const button = 'min-h-11 rounded-xl border border-navy-100 bg-white px-4 font-semibold text-navy hover:bg-navy-50'
  return (
    <div role="alert" className="space-y-3 py-4 text-navy">
      <p>The calculator did not load. Your question is still there.</p>
      {offline && <p>There is no connection right now. Go on without it, and try again later.</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onRetry} className={button}>
          Try again
        </button>
        <button type="button" onClick={() => void reloadPage().then((ok) => setOffline(!ok))} className={button}>
          Reload the page
        </button>
      </div>
    </div>
  )
}

export function CalculatorPanel({ number, clock, onClose, under }: Props) {
  const docked = useLayout() === 'tablet'
  const low = useSideways()
  const outerRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const height = usePanelHeight(outerRef, docked)
  const lowPanes = useLowPanes()
  const keypadUp = useKeypadStore((s) => s.target !== null && s.height > 0)
  const typing = useKeypadStore((s) => s.target !== null && s.height > 0 && s.target.el.closest('[data-sat-calculator="docked"]') !== null)
  const bodyHeight = useOwnHeight(bodyRef)
  const viewHeight = Math.max(low || typing ? LOW_VIEW : MIN_VIEW, bodyHeight)
  useFocus(panelRef, !docked, onClose)

  const [hint, setHint] = useState(() => safeRead<boolean>(CALC_HINT_KEY) !== true)
  useEffect(() => {
    if (hint) safeWrite(CALC_HINT_KEY, true)
  }, [hint])

  const [Grapher, setGrapher] = useState<{ View: View } | 'loading' | 'failed'>(() => (loaded ? { View: loaded } : 'loading'))
  const mounted = useRef(true)
  const load = useCallback(() => {
    setGrapher('loading')
    loadCalculator().then(
      () => mounted.current && setGrapher({ View: loaded! }),
      () => mounted.current && setGrapher('failed'),
    )
  }, [])
  useEffect(() => {
    mounted.current = true
    if (!loaded) load()
    return () => {
      mounted.current = false
    }
  }, [load])

  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (!plainKey(e)) return
    if (e.key === 'Escape' && !docked && !e.defaultPrevented) onClose()
    e.stopPropagation()
  }

  const tab = 'min-h-[44px] rounded-lg px-3 font-semibold'
  return (
    <div ref={outerRef} className={docked ? 'min-w-0 self-stretch' : undefined}>
      <div
        ref={panelRef}
        role={docked ? 'region' : 'dialog'}
        aria-label="Calculator"
        tabIndex={-1}
        onKeyDown={onKeyDown}
        // A box in here scrolls the rows into view over the keypad, never the page behind (components/keypadDom.ts).
        data-pane="calculator"
        data-sat-calculator={docked ? 'docked' : 'cover'}
        style={{ height }}
        className={
          docked
            ? 'sticky top-2 flex flex-col rounded-2xl border border-navy-100 bg-white p-3 outline-none'
            : `fixed inset-x-0 top-0 z-[34] flex flex-col bg-white pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)] pt-[env(safe-area-inset-top,0px)] outline-none ${keypadUp ? '' : 'pb-[env(safe-area-inset-bottom,0px)]'}`
        }
      >
        <div className={`flex min-h-0 flex-1 flex-col ${docked ? '' : `mx-auto w-full px-4 pt-1 ${low ? '' : 'max-w-2xl'}`}`}>
          <header className={`${low ? 'mb-1' : 'mb-2'} flex flex-none flex-wrap items-center gap-x-[8px]`}>
            {!docked ? (
              <>
                <button type="button" onClick={onClose} className="-ml-[4px] min-h-[44px] rounded-lg px-[4px] text-left font-semibold text-navy underline hover:bg-navy-50">
                  <span aria-hidden>←</span> Back to question {number}
                </button>
                <div className="ml-auto">{clock}</div>
              </>
            ) : under !== undefined ? (
              <div role="group" aria-label="Beside the question" className="flex flex-wrap gap-1 rounded-xl bg-navy-50 p-1">
                <button type="button" aria-pressed={false} onClick={onClose} className={`${tab} text-navy hover:bg-white`}>
                  {under}
                </button>
                <button type="button" aria-pressed className={`${tab} bg-navy text-white`}>
                  Calculator
                </button>
              </div>
            ) : (
              <>
                <h2 className="text-lg font-semibold text-navy">Calculator</h2>
                <button type="button" onClick={onClose} aria-label="Close the calculator" className="ml-auto flex h-[44px] w-[44px] items-center justify-center rounded-xl text-xl text-navy hover:bg-navy-50">
                  <span aria-hidden>×</span>
                </button>
              </>
            )}
          </header>
          {/* Out of the way while she types on the keypad, which leaves little room. */}
          {hint && !keypadUp && <Hint onDone={() => setHint(false)} />}
          <div ref={bodyRef} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {Grapher === 'failed' ? (
              <NotLoaded onRetry={load} />
            ) : Grapher === 'loading' ? (
              <p role="status" className="py-4 text-navy/80">
                Getting the calculator…
              </p>
            ) : (
              <InPanel.Provider value={true}>
                <div className="flex flex-col gap-2" style={{ height: viewHeight }} data-grapher="">
                  <Grapher.View
                    height={viewHeight}
                    stacked={!low}
                    low={low}
                    rowsFirst={lowPanes}
                    rowsOnly={typing && bodyHeight > 0 && bodyHeight < ROWS_ONLY}
                    tools={
                      <div className="ml-auto">
                        <ModeSwitch />
                      </div>
                    }
                  />
                </div>
              </InPanel.Provider>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
