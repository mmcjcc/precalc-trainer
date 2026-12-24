// @vitest-environment jsdom
/** The box of a typed question while the math keypad is up: the run's buttons stand on the keypad and must not cover it. */
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useKeypadStore } from '@/components/keypadStore'
import { TypedBox } from './TypedBox'
import { ACTION_BUTTONS, ACTION_ROW } from './useKeypadRoom'

const KEYPAD = 155
const ROW = 65
/** Where the box and its line are on the page, and how high they are. */
let region = { top: 300, height: 78 }

beforeEach(() => {
  region = { top: 300, height: 78 }
  vi.stubGlobal('innerHeight', 375)
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const at = (top: number, height: number) => ({ top, bottom: top + height, height, left: 0, right: 300, width: 300, x: 0, y: top }) as DOMRect
    if (this.matches('[data-sat-actions]')) return at(375 - KEYPAD - ROW, ROW)
    if (this.matches('[data-keypad-region]')) return at(region.top, region.height)
    if (this.matches('input')) return at(region.top, 48)
    return at(region.top - 30, region.height + 30)
  })
  window.scrollBy = vi.fn() as never
})
afterEach(() => {
  act(() => useKeypadStore.setState({ target: null, height: 0 }))
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function open() {
  render(
    <div>
      <TypedBox labelledBy="q" value="" onChange={() => {}} onEnter={() => {}} enter={{ label: 'Next', name: 'next question' }} />
      <div className={ACTION_ROW} data-sat-actions="">
        <div className={ACTION_BUTTONS}>buttons</div>
      </div>
    </div>,
  )
  const el = screen.getByRole<HTMLInputElement>('textbox')
  const keypad = (height: number) => act(() => useKeypadStore.setState({ target: height > 0 ? { id: 'k', el, keys: [], inputMode: 'text' } : null, height }))
  return { row: document.querySelector('[data-sat-actions]')!, keypad }
}

it('brings the box and the line under it above the buttons, not only above the keypad', () => {
  const { row, keypad } = open()
  keypad(KEYPAD)
  expect(row.hasAttribute('data-gives-way')).toBe(false)
  // The line ends at 378; the row begins at 155, and 8 px stay free.
  expect(window.scrollBy).toHaveBeenLastCalledWith({ top: 378 - 147, behavior: 'smooth' })
  keypad(0)
  expect(row.hasAttribute('data-keypad-dock')).toBe(false)
})

it('lets the buttons go where both do not fit, until the keypad closes', () => {
  region.height = 190
  const { row, keypad } = open()
  keypad(KEYPAD)
  expect(row.hasAttribute('data-gives-way')).toBe(true)
  keypad(0)
  expect(row.hasAttribute('data-gives-way')).toBe(false)
})
