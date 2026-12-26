import { useEffect, useState } from 'react'

/**
 * Window widths (docs/progress/app-tablet.md). The layout follows the size of the window, never the device or its user
 * agent: a tablet on its side and a computer get the same layout, and so do a phone and a narrow window.
 *  - 'mobile', below 840 px wide: the phone layout (bottom tabs, the compact problem screen, sheets from the bottom). A
 *    phone, a phone on its side and a tablet held upright; from 600 px its reading column is wider (42rem), still one
 *    column. A window under 480 px tall stays here however wide it is: a big phone on its side (932 x 430) has no room
 *    for two panes over a keypad.
 *  - 'tablet', 840 to 1023 px, and 'desktop', 1024 px and more: the tablet layout (the navigation rail, the problem
 *    screen in two panes, sheets as centred dialogs, menu pages at a comfortable width with cards in two columns). The
 *    two differ only where a flow already asked (`bp === 'desktop'`: autofocus with a keyboard at hand).
 */
export type Breakpoint = 'mobile' | 'tablet' | 'desktop'

/** The narrowest window that gets the tablet layout, in CSS px (Material's "expanded" width class). */
export const TABLET_LAYOUT_MIN = 840
/** The shortest window that gets it: below this a window is a phone on its side, whatever its width. */
export const TABLET_LAYOUT_MIN_HEIGHT = 480

const TABLET = `(min-width: ${TABLET_LAYOUT_MIN}px) and (min-height: ${TABLET_LAYOUT_MIN_HEIGHT}px)`
const DESKTOP = `(min-width: 1024px) and (min-height: ${TABLET_LAYOUT_MIN_HEIGHT}px)`
/** The two panes of a problem in a window lower than this: too little room for everything over the docked keypad. */
export const LOW_PANES_HEIGHT = 700
const LOW = `(max-height: ${LOW_PANES_HEIGHT - 0.02}px)`

/**
 * On Android a tablet's own keyboard makes the window shorter, often under 480 px. That is no phone on its side: the page
 * would jump, and in the other layout the box she types in is a new one, back on the math keypad. So a window that had the
 * tablet layout keeps it when it only got shorter, on a touch screen and with her in a text box.
 *
 * The answer belongs to the window's size, not to where the focus is at the moment: every part of the page gets the same
 * one, whenever it asks, until the window changes again.
 */
const before = new Map<string, { width: number; height: number }>()
let latest = { width: 0, height: 0, keyboard: false }

function shorterForKeyboard(): boolean {
  const { innerWidth: width, innerHeight: height } = window
  if (width !== latest.width || height !== latest.height) {
    const at = document.activeElement
    const typing = at instanceof HTMLElement && (at.isContentEditable || at.matches('input, textarea')) && window.matchMedia('(pointer: coarse)').matches
    // A keyboard that goes away may do so in steps.
    const going = latest.keyboard && width === latest.width && height > latest.height
    latest = { width, height, keyboard: typing || going }
  }
  return latest.keyboard
}

function matches(query: string): boolean {
  const { innerWidth: width, innerHeight: height } = window
  if (window.matchMedia(query).matches) {
    before.set(query, { width, height })
    latest = { width, height, keyboard: false }
    return true
  }
  const was = before.get(query)
  if (was && was.width === width && was.height > height && shorterForKeyboard()) return true
  before.delete(query)
  return false
}

/** Calls `update` now and whenever the window changes. */
function onWindow(queries: readonly string[], update: () => void): () => void {
  const mqs = queries.map((q) => window.matchMedia(q))
  // The window may have changed between the first render and the effect that calls this (a rotation, a test resizing it).
  update()
  for (const mq of mqs) mq.addEventListener('change', update)
  window.addEventListener('resize', update)
  return () => {
    for (const mq of mqs) mq.removeEventListener('change', update)
    window.removeEventListener('resize', update)
  }
}

function read(): Breakpoint {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'desktop'
  if (matches(DESKTOP)) return 'desktop'
  if (matches(TABLET)) return 'tablet'
  return 'mobile'
}

export function useBreakpoint(): Breakpoint {
  const [bp, setBp] = useState<Breakpoint>(read)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    return onWindow([TABLET, DESKTOP], () => setBp(read()))
  }, [])
  return bp
}

/** The two layouts the app has: the phone layout (below 840 px) and the tablet layout (840 px and more). */
export type Layout = 'phone' | 'tablet'

export function layoutOf(bp: Breakpoint): Layout {
  return bp === 'mobile' ? 'phone' : 'tablet'
}

/**
 * Which layout the window gets. Only layouts read it: the app shell, the problem screen's frame, the sheets and the
 * menu pages' columns. A flow, a card or a box never does.
 */
export function useLayout(): Layout {
  return layoutOf(useBreakpoint())
}

/** The narrowest window where the problem screen docks side panels (Scratch, Example) beside the work column. */
export const DESKTOP_PROBLEM_MIN = 1440
const DESKTOP_PROBLEM = `(min-width: ${DESKTOP_PROBLEM_MIN}px) and (min-height: ${TABLET_LAYOUT_MIN_HEIGHT}px)`

function readDesktopProblem(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return matches(DESKTOP_PROBLEM)
}

/**
 * True when the window is wide enough (`>= 1440px` and `>= 480px` tall) for the desktop problem screen
 * to spread across the window and dock the scratch pad and worked example beside the work column.
 * Returns `false` at `WINDOWS.wide` (1280x800), `WINDOWS.landscape` (1024x768), and when `matchMedia` is absent.
 */
export function useDesktopProblemLayout(): boolean {
  return useWindow(readDesktopProblem, DESKTOP_PROBLEM)
}

/** What `read` says of the window, now and whenever one of the queries (separated by "; ") or the window's size changes. */
function useWindow(read: () => boolean, queries: string): boolean {
  const [is, setIs] = useState<boolean>(read)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    return onWindow(queries.split('; '), () => setIs(read()))
  }, [read, queries])
  return is
}

/** A phone on its side: wide enough for two things beside each other, too low for them on top of each other (index.css, too). */
const SIDEWAYS = '(min-width: 560px) and (max-height: 479.98px)'

function readSideways(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return !matches(TABLET) && window.matchMedia(SIDEWAYS).matches
}

/** The phone layout in a wide and low window. A tablet on its side with its own keyboard open is none. */
export function useSideways(): boolean {
  return useWindow(readSideways, `${TABLET}; ${SIDEWAYS}`)
}

function readLowPanes(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return matches(TABLET) && window.matchMedia(LOW).matches
}

/**
 * The tablet layout in a low window: an 8-inch tablet on its side, a larger one with its browser's tabs over the page. While
 * she writes, the composer keeps to what she needs for that, and the docked keypad has three wide rows (index.css).
 */
export function useLowPanes(): boolean {
  return useWindow(readLowPanes, `${TABLET}; ${LOW}`)
}

/** Either of the two: a wide and low window, where a page puts beside each other what else stands one under the other. */
export function useLowScreen(): boolean {
  const phone = useSideways()
  const tablet = useLowPanes()
  return phone || tablet
}

/** Standalone (installed) PWA? */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false
  const nav = window.navigator as Navigator & { standalone?: boolean }
  return nav.standalone === true || (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches)
}

/** An iPhone or iPad, in whatever browser or app. (An iPad calls itself a Mac.) */
export function isIos(): boolean {
  if (typeof navigator === 'undefined') return false
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

/** iOS Safari (where localStorage is evicted after 7 days unless installed). */
export function isIosSafari(): boolean {
  return isIos() && /Safari/.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(navigator.userAgent)
}
