/**
 * The keypad's hands: it edits the focused box the way typing does. The new text goes in through the
 * input's native value setter and an `input` event, so the box's own onChange runs exactly as for a
 * key on the phone's keyboard (React's controlled input sees an ordinary change); then the caret is
 * put where the strip would put it.
 */
import { deleteBackward, insertKey, moveCaret, revealDelta, type Span } from './keypadKeys'
import type { StripKey } from './symbolStrip'
import { isIos } from './useBreakpoint'

function selection(el: HTMLInputElement): [number, number] {
  const len = el.value.length
  const start = el.selectionStart ?? len
  return [start, el.selectionEnd ?? start]
}

function setCaret(el: HTMLInputElement, caret: number): void {
  try {
    el.setSelectionRange(caret, caret)
  } catch {
    /* some input types refuse a selection; harmless */
  }
}

/** Replace the box's text as typing would, caret at `caret`. */
export function typeInto(el: HTMLInputElement, value: string, caret: number): void {
  if (value !== el.value) {
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')?.set
    if (setter) setter.call(el, value)
    else el.value = value
    setCaret(el, caret)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }
  setCaret(el, caret)
}

/**
 * An iPhone draws the caret itself and does not follow a box that the page moves (the composer going up with the phone's
 * keyboard): the caret stood over the box until the next letter. A letter written and taken back in one go, unseen by
 * the box's own onChange, makes the phone look again.
 */
export function redrawCaret(el: HTMLInputElement): void {
  if (document.activeElement !== el) return
  const [start, end] = selection(el)
  const value = el.value
  el.value = `${value} `
  el.value = value
  try {
    el.setSelectionRange(start, end)
  } catch {
    /* some input types refuse a selection; harmless */
  }
}

/**
 * Closes the phone's own keyboard as the focus is in a box with the math keypad (inputmode "none"). An iPhone does it by
 * itself. Android's browser only opens none for such a box: one that is open stays, under our keypad. It does close it for
 * a box that can't be written in, so the box is one until the browser has looked, which it does at the end of a frame.
 */
export function closePhoneKeyboard(el: HTMLInputElement): void {
  if (el.readOnly || isIos()) return
  el.readOnly = true
  requestAnimationFrame(() => requestAnimationFrame(() => (el.readOnly = false)))
}

export function pressInsert(el: HTMLInputElement, key: StripKey): void {
  const [start, end] = selection(el)
  const r = insertKey(el.value, start, end, key)
  typeInto(el, r.value, r.caret)
}

export function pressBackspace(el: HTMLInputElement, keys: readonly StripKey[]): void {
  const [start, end] = selection(el)
  const r = deleteBackward(el.value, start, end, keys)
  typeInto(el, r.value, r.caret)
}

export function pressMove(el: HTMLInputElement, dir: -1 | 1): void {
  const [start, end] = selection(el)
  setCaret(el, moveCaret(el.value, start, end, dir))
}

const IMPLICIT_SUBMIT_BLOCKERS = new Set(['text', 'search', 'url', 'tel', 'email', 'password', 'date', 'month', 'week', 'time', 'datetime-local', 'number'])

function isSubmitButton(e: Element): e is HTMLButtonElement | HTMLInputElement {
  if (e instanceof HTMLButtonElement) return e.type === 'submit'
  return e instanceof HTMLInputElement && (e.type === 'submit' || e.type === 'image')
}

/**
 * Check does what Enter does in the box: the keydown goes to the box (its own handlers may take it),
 * then the browser's implicit submission: click the form's default button unless it is disabled, or
 * submit a form whose only text field is this one.
 */
export function submitLikeEnter(el: HTMLInputElement): void {
  const keydown = new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true })
  if (!el.dispatchEvent(keydown)) return
  const form = el.form
  if (!form) return
  const fields = Array.from(form.elements)
  const button = fields.find(isSubmitButton)
  if (button) {
    if (!button.disabled) button.click()
    return
  }
  const blockers = fields.filter((f) => f instanceof HTMLInputElement && IMPLICIT_SUBMIT_BLOCKERS.has(f.type))
  if (blockers.length > 1) return
  form.requestSubmit()
}

function span(el: Element): Span {
  const r = el.getBoundingClientRect()
  return { top: r.top, bottom: r.bottom }
}

const MARGIN = 8

/**
 * The part of the page that the screen shows, in the numbers of getBoundingClientRect: the window, or with a phone's own
 * keyboard open the shorter part above it. An iPhone moves that part down the window before it scrolls the page. Some
 * browsers count an element's place from the window and Apple's from the shown part, so the page itself says where it is.
 */
export function shownSpan(): Span {
  const view = window.visualViewport
  if (!view) return { top: 0, bottom: window.innerHeight }
  const top = view.offsetTop === 0 ? 0 : view.pageTop + document.documentElement.getBoundingClientRect().top
  return { top, bottom: top + view.height }
}

/** A lower window is a phone on its side, or one with its own keyboard open: index.css has the same number (px). */
export const LOW_WINDOW = 480

/** The strip with the problem at the top of a phone's screen, as high as index.css makes it (px). */
export const stripHeight = (): number => (window.innerHeight < LOW_WINDOW ? 37 : 45)

/** What a box with its rim takes (px). */
export const BOX_ROOM = 56

/** The page's top safe-area inset in px (the root's padding: env(safe-area-inset-top)); 0 in a browser tab. */
export function safeAreaTop(): number {
  const root = typeof document === 'undefined' ? null : document.getElementById('root')
  if (!root || typeof getComputedStyle !== 'function') return 0
  const v = parseFloat(getComputedStyle(root).paddingTop)
  return Number.isFinite(v) ? v : 0
}

/** What the phone's composer takes of the page over the keys (px): nothing where it is the page's end (index.css, data-rest). */
function dockedHeight(composer: Element | null): number {
  return composer && getComputedStyle(composer).position !== 'static' ? composer.getBoundingClientRect().height : 0
}

/** How much of the page shows between the strip at the top of a phone's problem screen and what stands on the keys (px). */
export function roomUnderStrip(keypadHeight: number, composer: Element | null): number {
  const shown = shownSpan()
  return shown.bottom - shown.top - safeAreaTop() - stripHeight() - keypadHeight - dockedHeight(composer)
}

/**
 * Move what the screen shows by `delta` px. With scrollBy, never with scrollTo: while a phone's own keyboard is open
 * scrollTo takes its number for the window in Chrome and for the shown part on an iPhone.
 */
export function scrollPageBy(delta: number): void {
  window.scrollBy({ top: delta, behavior: 'smooth' })
}

/** Scroll an element (a pane) by `delta` px; jsdom and old browsers have no Element.scrollBy. */
function scrollElementBy(el: HTMLElement, delta: number): void {
  if (typeof el.scrollBy === 'function') el.scrollBy({ top: delta, behavior: 'smooth' })
  else el.scrollTop += delta
}

/**
 * The problem screen's work area that scrolls on its own (the tablet layout's right pane: `data-pane-scroll` inside a
 * `data-pane`), when the box is in that layout. The keypad docks under that pane, so the band is the area's own box.
 */
function paneScroller(el: Element): HTMLElement | null {
  return el.closest('[data-pane]')?.querySelector<HTMLElement>('[data-pane-scroll]') ?? null
}

/**
 * Where the work pane has to stand (its scrollTop) for the line she is writing in the composer under it: at its end, if her
 * newest line is in sight there. In a short pane, with the keypad docked under it, the answer's card at the end pushes that
 * line out of sight, and with it the message about her last try. Then the pane ends where her work does, before the next
 * card with a box; and if line and message are too much for it, it begins with the line.
 */
export function endOfWork(pane: HTMLElement): number {
  const end = Math.max(0, pane.scrollHeight - pane.clientHeight)
  const lines = pane.querySelectorAll<HTMLElement>('[data-work-line]')
  const last = lines[lines.length - 1]
  if (!last) return end
  const start = pane.getBoundingClientRect().top - pane.scrollTop
  const line = Math.max(0, last.getBoundingClientRect().top - start - MARGIN)
  if (end <= line) return end
  const box = [...pane.querySelectorAll('input, textarea')].find((b) => !last.contains(b) && (last.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0)
  const card = [box?.closest('section'), box?.closest('form'), box].find((c) => c && !c.contains(last))
  if (!card) return line
  return Math.round(Math.max(0, Math.min(line, card.getBoundingClientRect().top - start - MARGIN - pane.clientHeight)))
}

function revealInPane(el: HTMLInputElement, scroller: HTMLElement, reason: 'open' | 'check'): void {
  if (!scroller.contains(el)) {
    // The box is in the composer docked under the work.
    if (reason === 'check' && el.closest('[data-keypad-scroll="end"]')) scrollElementBy(scroller, endOfWork(scroller) - scroller.scrollTop)
    return
  }
  const region = el.closest('[data-keypad-region]') ?? el.closest('section') ?? el.closest('form') ?? el
  const block = el.closest('form') ?? el
  const box = scroller.getBoundingClientRect()
  const band = { top: box.top + MARGIN, bottom: box.bottom - MARGIN }
  if (band.bottom - band.top < 48) return
  const delta = revealDelta(span(el), span(region.contains(block) ? block : el), span(region), band)
  if (delta !== 0) scrollElementBy(scroller, delta)
}

/**
 * After a Check in the phone's composer: her newest line of work (the last `data-work-line`, WorkedColumn's rows) ends
 * right above the composer, which sits on the keypad. So the line she is writing, her last lines over it and the problem
 * strip at the top are what the screen shows; the work-list card under her line (the full lesson) waits behind the
 * composer, whose own line names the mistake, with Why? for the lesson. Without a line of work the page goes to its end.
 */
/** The room between her last line and the composer's top edge (px): a small phone needs every pixel. */
export const LINE_GAP = 4

function revealLastLines(el: HTMLInputElement, keypadHeight: number): void {
  const lines = document.querySelectorAll<HTMLElement>('[data-work-line]')
  const last = lines[lines.length - 1]
  const composer = el.closest<HTMLElement>('[data-keypad-region]')
  if (!last || !composer) {
    const end = document.documentElement.scrollHeight - window.innerHeight
    if (end > window.scrollY + 1) window.scrollTo({ top: end, behavior: 'smooth' })
    return
  }
  const bandBottom = shownSpan().bottom - keypadHeight - composer.getBoundingClientRect().height - LINE_GAP
  const delta = Math.round(last.getBoundingClientRect().bottom - bandBottom)
  if (delta !== 0) scrollPageBy(delta)
}

/**
 * Bring the box, its preview and the message about her answer into the band above the keypad. The
 * region is the part's card (`section`), or a container marked `data-keypad-region` (the composer).
 * After a Check, a box in a container marked `data-keypad-scroll="end"` (the line-by-line composer)
 * scrolls her newest line of work to just above the composer (revealLastLines). A bar docked on top
 * of the keypad (`data-keypad-dock`: the phone composer) takes its height off the band for every other
 * box, such as the answer box under the work. On a phone's problem screen the band begins under the strip with the
 * problem, whether it is there yet or comes as the page scrolls, unless there is no room for it (useStripRole). In the
 * tablet layout's two panes the keypad is docked under the work and the work's own area scrolls instead of the page.
 */
export function revealAboveKeypad(el: HTMLInputElement, keypadHeight: number, reason: 'open' | 'check'): void {
  if (!el.isConnected) return
  const scroller = paneScroller(el)
  if (scroller) {
    revealInPane(el, scroller, reason)
    return
  }
  if (keypadHeight <= 0) return
  // The line-by-line composer, after a Check AND when the keypad opens: on the emulator, a problem resumed (or the
  // keypad closed and opened again) at the top of the page left her lines hidden behind the composer (review 2026-10-22).
  if (el.closest('[data-keypad-scroll="end"]')) {
    revealLastLines(el, keypadHeight)
    return
  }
  const region = el.closest('[data-keypad-region]') ?? el.closest('section') ?? el.closest('form') ?? el
  const block = el.closest('form') ?? el
  const shown = shownSpan()
  const dock = document.querySelector('[data-keypad-dock]')
  const composer = dock?.contains(el) ? null : dock
  let top = shown.top
  if (document.querySelector('.problem-card')) top += safeAreaTop() + (roomUnderStrip(keypadHeight, composer) < BOX_ROOM ? 0 : stripHeight())
  const bottom = shown.bottom - keypadHeight - dockedHeight(composer)
  // Sideways with its own keyboard open a phone shows 60 px of the page: the box needs them, not the margins.
  const margin = Math.min(MARGIN, (bottom - top - 48) / 2)
  if (margin < 0) return
  const band = { top: top + margin, bottom: bottom - margin }
  const delta = revealDelta(span(el), span(region.contains(block) ? block : el), span(region), band)
  if (delta !== 0) scrollPageBy(delta)
}
