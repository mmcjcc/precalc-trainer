import { useEffect, useLayoutEffect, useMemo, useRef, type MouseEvent, type PointerEvent, type ReactNode, type RefObject, type TouchEvent } from 'react'
import { createPortal } from 'react-dom'
import { useVisualViewportOffset } from './Composer'
import { closePhoneKeyboard, pressBackspace, pressInsert, pressMove, redrawCaret, revealAboveKeypad, submitLikeEnter } from './keypadDom'
import { notePress, putKeysAway, useKeypadStore, type KeypadMode, type KeypadTarget } from './keypadStore'
import { GRID_KEYS, allKeys, keypadLayout } from './keypadKeys'
import type { StripKey } from './symbolStrip'

/** A tap on a key must never take focus from the box: that would close the keypad (and the caret). */
const keepFocus = {
  onPointerDown: (e: PointerEvent) => e.preventDefault(),
  onMouseDown: (e: MouseEvent) => e.preventDefault(),
}

/**
 * Hand the box between the keypad and the phone's keyboard. A focused box keeps the keyboard it
 * opened with, so it is focused again once its inputmode has changed: the phone keyboard opens for
 * abc and closes for the keypad. The caret stays where it was.
 */
function switchMode(target: KeypadTarget, mode: KeypadMode) {
  const el = target.el
  const start = el.selectionStart
  const end = el.selectionEnd
  useKeypadStore.getState().setMode(target.id, mode)
  el.setAttribute('inputmode', mode === 'keypad' ? 'none' : target.inputMode)
  el.blur()
  el.focus({ preventScroll: true })
  if (mode === 'keypad') closePhoneKeyboard(el)
  if (start !== null) {
    try {
      el.setSelectionRange(start, end ?? start)
    } catch {
      /* harmless */
    }
  }
}

const KEY = 'kp-key flex items-center justify-center whitespace-nowrap rounded-lg border text-navy active:border-gold active:bg-gold'
const TONE = {
  digit: 'border-navy-100 bg-white px-1 font-mono text-xl',
  op: 'border-navy-100 bg-navy-100 px-1 font-mono text-lg',
  letter: 'border-navy-100 bg-white px-1 font-mono text-xl italic',
  context: 'border-navy-100 bg-white px-2.5 font-mono text-base',
  control: 'border-navy-100 bg-navy-100 px-1 text-sm font-semibold',
  check: 'btn-chunky border-navy bg-navy px-2 text-base font-semibold text-white active:text-navy',
} as const

const REPEAT_AFTER_MS = 450
const REPEAT_EVERY_MS = 70

/** How far past the key's edge (px) a finger may lift and still mean this key. */
const SLIP = 8

/**
 * With a finger a key types as the finger lifts, and the browser makes no click of that touch. It would make none anyway when
 * two touches overlap, as with two quick thumbs, and both keys were lost. As with a click, a finger that scrolls the row
 * of keys or slides off its key types nothing. What sends no touches, such as a mouse, still clicks.
 */
function Key({
  name,
  area,
  tone,
  onPress,
  repeat = false,
  byClick = false,
  children,
}: {
  name: string
  area?: string
  tone: keyof typeof TONE
  onPress: () => void
  /** Held down, the key repeats (delete). */
  repeat?: boolean
  /** Only on a real click: a phone opens its own keyboard for nothing less (abc). */
  byClick?: boolean
  children: ReactNode
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const repeated = useRef(false)
  /** The browser took this finger for a scroll. */
  const scrolls = useRef(false)
  /** When a finger last lifted from this key and the page had no say about a click. */
  const lifted = useRef(Number.NEGATIVE_INFINITY)
  const stop = () => clearTimeout(timer.current)
  useEffect(() => stop, [])
  const press = () => {
    notePress()
    // What ends a held, repeating key has already been counted.
    if (repeated.current) {
      repeated.current = false
      return
    }
    onPress()
  }
  const onTouchEnd = (e: TouchEvent<HTMLButtonElement>) => {
    if (scrolls.current) return
    // So no click comes after it. (Chrome doesn't ask the page while another finger is down, or while the page still glides.)
    if (e.cancelable) e.preventDefault()
    else lifted.current = Date.now()
    const key = e.currentTarget
    // Two fingers that lift together come in one list, for each of their keys.
    const finger = Array.from(e.changedTouches).find((t) => t.target instanceof Node && key.contains(t.target))
    if (!finger) return
    const { left, right, top, bottom } = key.getBoundingClientRect()
    const { clientX: x, clientY: y } = finger
    if (x >= left - SLIP && x <= right + SLIP && y >= top - SLIP && y <= bottom + SLIP) press()
  }
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={name}
      onPointerDown={(e) => {
        e.preventDefault()
        scrolls.current = false
        if (!repeat) return
        stop()
        repeated.current = false
        const tick = () => {
          repeated.current = true
          onPress()
          timer.current = setTimeout(tick, REPEAT_EVERY_MS)
        }
        timer.current = setTimeout(tick, REPEAT_AFTER_MS)
      }}
      onPointerUp={stop}
      onPointerCancel={() => {
        stop()
        scrolls.current = true
      }}
      onPointerLeave={stop}
      onMouseDown={keepFocus.onMouseDown}
      onTouchEnd={byClick ? undefined : onTouchEnd}
      onClick={() => {
        if (Date.now() - lifted.current > 500) press()
      }}
      style={area ? { gridArea: area } : undefined}
      className={`${KEY} ${TONE[tone]}`}
    >
      {children}
    </button>
  )
}

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  )
}

const ICON = {
  left: 'M15 18l-6-6 6-6',
  right: 'M9 18l6-6-6-6',
  hide: 'M6 9l6 6 6-6',
  backspace: 'M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1zM17 9l-6 6M11 9l6 6',
}

/** Grid cells in reading order; GRID_KEYS fill the ones they name. */
const CELLS = ['var', 'pow', 'd7', 'd8', 'd9', 'div', 'lp', 'rp', 'd4', 'd5', 'd6', 'mul', 'comma', 'sq', 'd1', 'd2', 'd3', 'sub', 'abc', 'hide', 'd0', 'dot', 'eq', 'add', 'left', 'right', 'del', 'check'] as const
const GRID_BY_AREA = new Map(GRID_KEYS.map((k) => [k.area, k]))

function KeypadPanel({ target, docked }: { target: KeypadTarget; docked: boolean }) {
  const panel = useRef<HTMLDivElement>(null)
  const layout = useMemo(() => keypadLayout(target.keys, target.vars), [target.keys, target.vars])
  const keys = useMemo(() => allKeys(layout), [layout])
  const el = target.el
  useMeasuredHeight(panel)

  /** Run a key, then give focus back to the box if a screen reader's tap moved it onto the key. */
  function edit(fn: () => void) {
    return () => {
      fn()
      if (el.isConnected && document.activeElement !== el && panel.current?.contains(document.activeElement)) el.focus({ preventScroll: true })
    }
  }

  const insert = (k: StripKey) => edit(() => pressInsert(el, k))

  function cell(area: (typeof CELLS)[number]): ReactNode {
    const grid = GRID_BY_AREA.get(area)
    if (grid) {
      return (
        <Key key={area} name={grid.name} area={area} tone={grid.tone} onPress={insert(grid)}>
          {grid.label}
        </Key>
      )
    }
    switch (area) {
      case 'var':
        return (
          <Key key={area} name={layout.primary.name} area={area} tone="letter" onPress={insert(layout.primary)}>
            {layout.primary.label}
          </Key>
        )
      case 'abc':
        return (
          <Key key={area} name="abc keyboard" area={area} tone="control" byClick onPress={() => switchMode(target, 'abc')}>
            abc
          </Key>
        )
      case 'hide':
        return (
          <Key
            key={area}
            name="hide keypad"
            area={area}
            tone="control"
            onPress={putKeysAway}
          >
            <Icon d={ICON.hide} />
          </Key>
        )
      case 'left':
        return (
          <Key key={area} name="left" area={area} tone="control" onPress={edit(() => pressMove(el, -1))}>
            <Icon d={ICON.left} />
          </Key>
        )
      case 'right':
        return (
          <Key key={area} name="right" area={area} tone="control" onPress={edit(() => pressMove(el, 1))}>
            <Icon d={ICON.right} />
          </Key>
        )
      case 'del':
        return (
          <Key key={area} name="delete" area={area} tone="control" repeat onPress={edit(() => pressBackspace(el, keys))}>
            <Icon d={ICON.backspace} />
          </Key>
        )
      case 'check':
        // A box that checks nothing (a grapher row) names the key for what Enter does there ("Next").
        return (
          <Key
            key={area}
            name={target.enter?.name ?? 'check'}
            area={area}
            tone="check"
            onPress={() => {
              submitLikeEnter(el)
              useKeypadStore.getState().checked()
            }}
          >
            {target.enter ? (
              target.enter.label
            ) : (
              <>
                <span aria-hidden className="mr-1">
                  ✓
                </span>
                Check
              </>
            )}
          </Key>
        )
      default:
        return null
    }
  }

  return (
    <div ref={panel} data-math-keypad="" data-docked={docked ? '' : undefined} role="group" aria-label="Math keypad" className="math-keypad">
      <div className="kp-inner">
        {layout.context.length > 0 && (
          <div className="kp-context">
            {layout.context.map((k) => (
              <Key key={k.insert + k.label} name={k.name} tone={/^[a-z]$/i.test(k.insert) ? 'letter' : 'context'} onPress={insert(k)}>
                {k.label}
              </Key>
            ))}
          </div>
        )}
        <div className="kp-grid">{CELLS.map(cell)}</div>
      </div>
    </div>
  )
}

/**
 * Calls `then` when the shown part of the page has got another height, as the phone's own keyboard comes or goes, and
 * stands still. (On an iPhone scrolling changes it, too, by hundredths of a pixel.) Gives the function that ends it.
 */
function onShownHeight(then: () => void, forMs = Number.POSITIVE_INFINITY): () => void {
  const view = window.visualViewport
  if (!view) return () => {}
  const until = Date.now() + forMs
  let height = view.height
  let timer: ReturnType<typeof setTimeout> | undefined
  const onResize = () => {
    if (Math.abs(view.height - height) < 2 || Date.now() > until) return
    height = view.height
    clearTimeout(timer)
    timer = setTimeout(then, 80)
  }
  view.addEventListener('resize', onResize)
  return () => {
    clearTimeout(timer)
    view.removeEventListener('resize', onResize)
  }
}

/**
 * While a box is on the phone's keyboard (abc): a slim bar right above that keyboard whose 123 key
 * brings the keypad back. It keeps its own room (`--keypad-h`) like the keypad, so the composer and the
 * box stay above it, and once the keyboard has opened (the visual viewport shrinks) the box is brought
 * back into view above the bar.
 */
function AbcBar({ target }: { target: KeypadTarget }) {
  const bar = useRef<HTMLDivElement>(null)
  const offset = useVisualViewportOffset(true)
  useMeasuredHeight(bar)
  const el = target.el

  useEffect(() => onShownHeight(() => revealAboveKeypad(el, useKeypadStore.getState().height, 'open')), [el])

  // The bar and the composer have moved with the keyboard: once they stand still, the caret goes where the box is now.
  useEffect(() => {
    if (offset === 0) return
    const timer = setTimeout(() => redrawCaret(el), 150)
    return () => clearTimeout(timer)
  }, [el, offset])

  return (
    <div ref={bar} data-math-keypad="" className="kp-abc-bar" style={offset ? { transform: `translateY(${offset}px)` } : undefined}>
      <div className="mx-auto flex max-w-xl items-center justify-end">
        <button
          type="button"
          tabIndex={-1}
          aria-label="show math keypad"
          {...keepFocus}
          onClick={() => {
            notePress()
            switchMode(target, 'keypad')
          }}
          className="kp-key flex min-w-16 items-center justify-center rounded-lg border-2 border-navy bg-white px-3 font-mono text-lg font-semibold text-navy active:bg-gold"
        >
          123
        </button>
      </div>
    </div>
  )
}

/** Report an element's height to the store (the room the page keeps for it); 0 once it is gone. */
function useMeasuredHeight(ref: RefObject<HTMLDivElement | null>) {
  const setHeight = useKeypadStore((s) => s.setHeight)
  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    // Rounded down: what sits on the keypad may reach a hair under it, never leave a gap that shows the page.
    const measure = () => setHeight(Math.floor(node.getBoundingClientRect().height))
    measure()
    if (typeof ResizeObserver === 'undefined') return () => setHeight(0)
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => {
      observer.disconnect()
      setHeight(0)
    }
  }, [ref, setHeight])
}

/** When a turned screen may stand still: a phone needs about half a second, a slow one more. */
const TURNED_MS = [500, 1000, 1800]

/**
 * The math keypad: one fixed panel at the bottom of the screen, for whichever math box has focus.
 * Mount it once (the app shell). It does not know which page it is on: a box tells it, through
 * `useMathKeypad`, that it has focus and which keys it takes. While it is open the page keeps room
 * for it at the bottom (`--keypad-h`), so the composer, the box and her messages stay above it.
 * Where a layout gives it a dock (the problem screen's right pane in the tablet layout), it opens there
 * instead, as part of that pane, and the page keeps no room for it.
 */
export function MathKeypad() {
  const target = useKeypadStore((s) => s.target)
  const mode = useKeypadStore((s) => (s.target ? (s.modes[s.target.id] ?? 'keypad') : 'keypad'))
  const height = useKeypadStore((s) => s.height)
  const checks = useKeypadStore((s) => s.checks)
  const dock = useKeypadStore((s) => s.dock)
  const shown = target !== null
  const open = shown && mode === 'keypad'
  // The abc bar stays at the bottom of the screen, over the phone's own keyboard, docked or not.
  const docked = open && dock !== null && dock.isConnected
  const targetEl = target?.el ?? null

  useEffect(() => useKeypadStore.getState().addHost(), [])

  // From a box with the phone's own keyboard straight to one with the keypad: to the next part's box, or with a tap.
  useEffect(() => {
    const onFocusIn = ({ target: to, relatedTarget: from }: FocusEvent) => {
      const phone = from instanceof HTMLElement && from.matches('input, textarea') && from.getAttribute('inputmode') !== 'none'
      if (phone && to instanceof HTMLInputElement && to.getAttribute('inputmode') === 'none') closePhoneKeyboard(to)
    }
    document.addEventListener('focusin', onFocusIn)
    return () => document.removeEventListener('focusin', onFocusIn)
  }, [])

  // The keypad (or the abc bar) keeps its room at the bottom of the page; a docked keypad has its room in its pane.
  useLayoutEffect(() => {
    if (!shown || height <= 0 || docked) return
    const root = document.documentElement
    root.style.setProperty('--keypad-h', `${height}px`)
    return () => {
      root.style.removeProperty('--keypad-h')
    }
  }, [shown, height, docked])

  // While the keypad covers the bottom of the screen, the page keeps no safe-area band under it (index.css): it pads
  // itself for the navigation bar, and the phone's composer sits right on it. The same with the phone's own keyboard and
  // the abc bar on top of it.
  useLayoutEffect(() => {
    if (!shown || docked) return
    const root = document.documentElement
    root.setAttribute('data-keypad-open', '')
    return () => root.removeAttribute('data-keypad-open')
  }, [shown, docked])

  const leftAbc = useRef(Number.NEGATIVE_INFINITY)
  useLayoutEffect(() => {
    if (!shown || open) return
    return () => {
      leftAbc.current = Date.now()
    }
  }, [shown, open])

  // The focused box scrolls into view above the keypad. After 123 the phone's own keyboard is still there for a moment, and
  // the bit of screen above it is no measure: her last line would go far too high. So it waits until that keyboard is gone
  // (or a little, for a tablet with a keyboard of keys, where none was there).
  useLayoutEffect(() => {
    if (!open || !targetEl || height <= 0) return
    const reveal = () => revealAboveKeypad(targetEl, height, 'open')
    let soon: ReturnType<typeof setTimeout> | undefined
    if (Date.now() - leftAbc.current > 1000) reveal()
    else soon = setTimeout(reveal, 600)
    const end = onShownHeight(() => {
      clearTimeout(soon)
      reveal()
    }, 2500)
    return () => {
      clearTimeout(soon)
      end()
    }
  }, [open, targetEl, height])

  // The device was turned while she writes. An iPhone ignores what a page scrolls as it turns and puts the page somewhere
  // itself, often at its top. So her box comes into view when that is over, which nobody tells: a few times, and only until
  // she touches the screen. (Where it is right already, nothing moves.)
  useEffect(() => {
    let width = window.innerWidth
    let timers: ReturnType<typeof setTimeout>[] = []
    const stop = () => {
      timers.forEach(clearTimeout)
      timers = []
    }
    const reveal = () => {
      const s = useKeypadStore.getState()
      if (s.target) revealAboveKeypad(s.target.el, s.height, 'open')
    }
    const onResize = () => {
      if (window.innerWidth === width) return
      width = window.innerWidth
      stop()
      timers = TURNED_MS.map((ms) => setTimeout(reveal, ms))
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('pointerdown', stop, true)
    return () => {
      stop()
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointerdown', stop, true)
    }
  }, [])

  // A Check is a Check however she makes it: with the keypad's key, with the page's own button or with Enter on the phone's
  // keyboard. Each of them sends the box's form.
  useEffect(() => {
    if (!targetEl) return
    const onSubmit = (e: Event) => {
      if (e.target === targetEl.form) useKeypadStore.getState().checked()
    }
    document.addEventListener('submit', onSubmit, true)
    return () => document.removeEventListener('submit', onSubmit, true)
  }, [targetEl])

  // After a Check, once the page has answered, bring the message about her answer into view.
  const seenChecks = useRef(checks)
  useEffect(() => {
    if (checks === seenChecks.current) return
    seenChecks.current = checks
    const timer = setTimeout(() => {
      const s = useKeypadStore.getState()
      if (s.target) revealAboveKeypad(s.target.el, s.height, 'check')
    }, 60)
    return () => clearTimeout(timer)
  }, [checks])

  if (!target) return null
  if (!open) return <AbcBar target={target} />
  const panel = <KeypadPanel target={target} docked={docked} />
  return docked ? createPortal(panel, dock!) : panel
}
