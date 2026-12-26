// @vitest-environment jsdom
/**
 * A tablet held sideways with its own keyboard open. Android makes the window shorter for it, an iPad only the part of it
 * that the screen shows. Either way she keeps her layout and her box, and the box stays above the keyboard.
 */
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useKeypadStore, resetKeypadForTests } from './keypadStore'
import { installView, removeView } from './keypadTesting'
import { resetWindowSize, setWindowSize, WINDOWS } from './layoutTesting'
import { PageLayout } from './PageLayout'
import { useLayout } from './useBreakpoint'

/** As on the problem screen: each layout has a box of its own. */
function Screen() {
  return useLayout() === 'phone' ? <input key="phone" aria-label="Next line" /> : <input key="tablet" aria-label="Next line" />
}

const box = () => screen.getByLabelText<HTMLInputElement>('Next line')

let minutes = 0
beforeEach(() => {
  resetKeypadForTests()
  // Each test a minute after the one before, whose box is long left.
  vi.useFakeTimers({ now: Date.now() + ++minutes * 60_000 })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  removeView()
  resetWindowSize()
  resetKeypadForTests()
})

describe('Android: the keyboard makes the window shorter', () => {
  const [width, height] = WINDOWS.wide

  it('her box stays, with the focus, while the keyboard is there and when it goes', () => {
    setWindowSize(width, height)
    render(<Screen />)
    const mine = box()
    act(() => mine.focus())
    setWindowSize(width, height - 380)
    expect(box()).toBe(mine)
    expect(document.activeElement).toBe(mine)
    // She taps beside the box: the keyboard takes a moment to go.
    act(() => mine.blur())
    act(() => void vi.advanceTimersByTime(300))
    expect(box()).toBe(mine)
    setWindowSize(width, height)
    act(() => void vi.advanceTimersByTime(3000))
    expect(box()).toBe(mine)
  })

  it('a page that opens while the keyboard is still going gets the tablet layout, too', () => {
    setWindowSize(width, height)
    const first = render(<Screen />)
    const mine = box()
    act(() => mine.focus())
    setWindowSize(width, height - 380)
    act(() => mine.blur())
    first.unmount()
    render(<Screen />)
    const next = box()
    setWindowSize(width, height)
    act(() => void vi.advanceTimersByTime(3000))
    expect(box()).toBe(next)
  })

  it('a window that is really short gets the phone layout once she has left the box', () => {
    setWindowSize(width, height)
    render(<Screen />)
    const mine = box()
    act(() => mine.focus())
    setWindowSize(width, height - 380)
    act(() => mine.blur())
    act(() => void vi.advanceTimersByTime(3000))
    expect(box()).not.toBe(mine)
  })

  it('without a box in use a short window gets the phone layout at once, and so does a turned phone with one', () => {
    setWindowSize(1111, 800)
    render(<Screen />)
    const mine = box()
    setWindowSize(1111, 430)
    const other = box()
    expect(other).not.toBe(mine)
    cleanup()
    setWindowSize(430, 933)
    render(<Screen />)
    const upright = box()
    act(() => upright.focus())
    setWindowSize(933, 430)
    expect(box()).toBe(upright)
  })
})

describe('an iPad: the window stays, and the screen shows less of it', () => {
  it('the panes end above the keyboard and above the bar with 123', () => {
    setWindowSize(1180, 820)
    const move = installView()
    render(
      <PageLayout problem={<p>5(x + 5) ≥ 20</p>} composer={<input aria-label="Next line" />}>
        <p>her work</p>
      </PageLayout>,
    )
    const panes = document.querySelector<HTMLElement>('[data-panes]')!
    expect(panes.style.height).toBe('804px')
    const store = useKeypadStore.getState()
    act(() => {
      store.activate({ id: 'line', el: box(), keys: [], inputMode: 'text' })
      store.setMode('line', 'abc')
      store.setHeight(55)
    })
    move({ height: 398 }, 'resize')
    expect(panes.style.height).toBe('335px')
    // Lower on the page, as under the app's header: little is left, and still no more than there is.
    vi.spyOn(panes, 'getBoundingClientRect').mockReturnValue({ top: 56, bottom: 391, height: 335 } as DOMRect)
    move({ height: 397 }, 'resize')
    expect(panes.style.height).toBe('278px')
    // Back to the math keypad: it is docked in the pane, and the panes have the whole window again.
    act(() => store.setMode('line', 'keypad'))
    move({ height: 820 }, 'resize')
    expect(panes.style.height).toBe('748px')
  })
})
