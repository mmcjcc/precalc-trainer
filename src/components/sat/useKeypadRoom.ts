import { useLayoutEffect } from 'react'
import { revealAboveKeypad } from '@/components/keypadDom'
import { useKeypadStore } from '@/components/keypadStore'

/** The run's sticky row of buttons (`data-sat-actions`), and the buttons in it, which go while the row gives way. */
export const ACTION_ROW =
  'group/actions composer-sticky sticky z-20 mt-auto border-t border-navy-100 bg-white pt-2 data-[gives-way]:border-t-0 data-[gives-way]:py-0!'
export const ACTION_BUTTONS = 'group-data-[gives-way]/actions:hidden'

/** Free space above and below the box, as `revealAboveKeypad` leaves it. */
const MARGIN = 8

/**
 * Keeps an answer box and the line under it in sight while the math keypad is up. The run's row of buttons stands on the
 * keypad, so what is behind it is out of sight too. Where all of it does not fit (a phone on its side, large text), the
 * buttons go until the keypad closes: the keypad has its own Next or Check. `line`: what stands under the box, since a
 * longer one needs more room.
 */
export function useKeypadRoom(boxId: string, line: string): void {
  const height = useKeypadStore((s) => (s.target?.el.id === boxId ? s.height : 0))
  useLayoutEffect(() => {
    const box = document.getElementById(boxId)
    const row = document.querySelector('[data-sat-actions]')
    if (height <= 0 || !row || !(box instanceof HTMLInputElement)) return
    const screen = window.visualViewport?.height ?? window.innerHeight
    const needed = (box.closest('[data-keypad-region]') ?? box).getBoundingClientRect().height
    // What the row takes is off the band that the box is scrolled into (keypadDom.ts), as with the phone's composer.
    row.setAttribute('data-keypad-dock', '')
    row.toggleAttribute('data-gives-way', screen - height - row.getBoundingClientRect().height - 2 * MARGIN < needed)
    revealAboveKeypad(box, height, 'open')
    return () => {
      row.removeAttribute('data-keypad-dock')
      row.removeAttribute('data-gives-way')
    }
  }, [boxId, height, line])
}
