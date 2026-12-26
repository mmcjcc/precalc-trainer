/**
 * After a Check with the math keypad (or the phone's own keyboard and our bar on it) open in a parts flow, in a box of a
 * part's card and not in the composer, bring the verdict under the part's box into the band of screen above the keypad.
 * The keypad itself scrolls the box and its card into view, but when a card with a long lesson does not fit it keeps only
 * the box, which can leave the verdict behind the keypad. This runs after the keypad's own scroll and works from where
 * the page is at that moment: the box and the whole verdict (with the Stuck? chip) when they fit; else the box at the top
 * of the band and as much of the verdict as fits under it. The band starts under the pinned problem strip.
 *
 * On a phone held sideways the keys leave no room for a verdict under the box: she pressed Check and nothing seemed to
 * happen. There the keys go, as a phone's own keyboard does when something was sent; a tap on the box brings them back.
 */
import { LOW_WINDOW, scrollPageBy, shownSpan } from '@/components/keypadDom'
import { putKeysAway, useKeypadStore } from '@/components/keypadStore'

const MARGIN = 8
/** What has to be in sight of a verdict: its title and a line (px). */
const TITLE_ROOM = 64
/** When the keypad is gone, and when a phone's own keyboard is (ms). */
const GONE_MS = [80, 450]
/** After the keypad's own scroll has started (it waits 60 ms for the page to answer). */
export const VERDICT_REVEAL_MS = 140

export function revealVerdictAboveKeypad(strip: HTMLElement | null): void {
  const s = useKeypadStore.getState()
  const target = s.target
  if (!target || s.height <= 0) return
  const el = target.el
  // The composer shows its own verdict line; this is for the parts flows' boxes.
  if (!el.isConnected || el.closest('[data-keypad-dock]')) return
  const scope = el.closest('section') ?? el.closest('form')
  if (!scope) return
  // The verdict cards (alert or status) after the box, and the Stuck? chip under a wrong one.
  const notes = Array.from(scope.querySelectorAll<HTMLElement>('[role="alert"], [role="status"], [data-stuck-chip]')).filter(
    (n) => (el.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
  )
  const last = notes[notes.length - 1]
  if (!last) return
  const shown = shownSpan()
  const stripBottom = strip?.isConnected ? strip.getBoundingClientRect().bottom : shown.top
  const band = { top: Math.max(shown.top, stripBottom) + MARGIN, bottom: shown.bottom - s.height - MARGIN }
  if (band.bottom - band.top < 48) return
  const box = el.getBoundingClientRect()
  const verdict = notes.map((n) => n.getBoundingClientRect()).find((r) => r.height > 0)
  if (window.innerHeight < LOW_WINDOW && verdict && verdict.top + Math.min(TITLE_ROOM, verdict.height) - box.top > band.bottom - band.top) {
    putKeysAway()
    const toTop = () => {
      const under = document.querySelector('[data-pinned-problem]')?.getBoundingClientRect().bottom ?? shownSpan().top
      const delta = Math.round(el.getBoundingClientRect().top - Math.max(shownSpan().top, under) - MARGIN)
      if (el.isConnected && useKeypadStore.getState().target === null && delta !== 0) scrollPageBy(delta)
    }
    for (const ms of GONE_MS) setTimeout(toTop, ms)
    return
  }
  const whole = { top: box.top, bottom: Math.max(box.bottom, last.getBoundingClientRect().bottom) }
  let delta = 0
  if (whole.bottom - whole.top <= band.bottom - band.top) {
    if (whole.bottom > band.bottom) delta = whole.bottom - band.bottom
    if (whole.top - delta < band.top) delta = whole.top - band.top
  } else {
    delta = box.top - band.top
  }
  delta = Math.round(delta)
  if (delta !== 0) scrollPageBy(delta)
}
