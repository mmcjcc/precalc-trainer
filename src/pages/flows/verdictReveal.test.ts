// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetKeypadForTests, useKeypadStore } from '@/components/keypadStore'
import { revealVerdictAboveKeypad } from './verdictReveal'

/** jsdom has no layout: each element gets the span the test gives it. */
function place(el: Element, top: number, bottom: number) {
  el.getBoundingClientRect = () => ({ top, bottom, left: 0, right: 360, width: 360, height: bottom - top, x: 0, y: top, toJSON: () => ({}) }) as DOMRect
}

/** A part's card: its box, the verdict under it, the Stuck? chip under that. */
function part(box: [number, number], verdict: [number, number], chip?: [number, number]) {
  document.body.innerHTML = `
    <section>
      <h2>Part 1 of 2: x</h2>
      <form><input id="box" /><button type="submit">Check x</button>
        <div role="alert">Not quite</div>
        ${chip ? '<div data-stuck-chip=""><button>Stuck?</button></div>' : ''}
      </form>
    </section>`
  const el = document.getElementById('box') as HTMLInputElement
  place(el, ...box)
  place(document.querySelector('[role="alert"]')!, ...verdict)
  if (chip) place(document.querySelector('[data-stuck-chip]')!, ...chip)
  useKeypadStore.setState({ target: { id: 'k', el, keys: [], inputMode: 'text' }, height: 300 })
  return el
}

const scrollBy = vi.fn()

beforeEach(() => {
  resetKeypadForTests()
  scrollBy.mockReset()
  window.scrollBy = scrollBy as unknown as typeof window.scrollBy
  // A phone: 768 px tall; the keypad takes 300, so the band above it ends at 460.
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 768 })
})

afterEach(() => {
  document.body.innerHTML = ''
})

describe('after a Check on the keypad, the verdict under the part comes into view', () => {
  it('the box, the verdict and the chip all fit: just enough scroll to show them', () => {
    part([300, 348], [420, 600], [608, 644])
    revealVerdictAboveKeypad(null)
    expect(scrollBy).toHaveBeenCalledWith({ top: 644 - 460, behavior: 'smooth' })
  })

  it('a verdict too long to fit: the box at the top of the band (under the pinned strip), the verdict under it', () => {
    part([300, 348], [420, 1100])
    const strip = document.createElement('div')
    document.body.appendChild(strip)
    place(strip, 0, 52)
    revealVerdictAboveKeypad(strip)
    expect(scrollBy).toHaveBeenCalledWith({ top: 300 - 60, behavior: 'smooth' })
  })

  it('already on screen: no scroll', () => {
    part([100, 148], [200, 300])
    revealVerdictAboveKeypad(null)
    expect(scrollBy).not.toHaveBeenCalled()
  })

  it('the composer (docked on the keypad) has its own verdict line: no scroll', () => {
    const el = part([300, 348], [420, 600])
    const dock = document.createElement('div')
    dock.setAttribute('data-keypad-dock', '')
    el.parentElement!.insertBefore(dock, el)
    dock.appendChild(el)
    revealVerdictAboveKeypad(null)
    expect(scrollBy).not.toHaveBeenCalled()
  })

  it('no keypad: nothing to do', () => {
    part([300, 348], [420, 600])
    useKeypadStore.setState({ height: 0 })
    revealVerdictAboveKeypad(null)
    expect(scrollBy).not.toHaveBeenCalled()
  })

  it('the box on the phone’s keyboard (abc): above our bar, which stands on that keyboard', () => {
    part([200, 248], [320, 500])
    useKeypadStore.setState({ height: 55, modes: { k: 'abc' } })
    // Android makes the window shorter for its keyboard.
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 440 })
    revealVerdictAboveKeypad(null)
    expect(scrollBy).toHaveBeenCalledWith({ top: 500 - (440 - 55 - 8), behavior: 'smooth' })
  })

  describe('a phone held sideways (350 px high, the keypad 188)', () => {
    const sideways = (verdict: [number, number]) => {
      vi.useFakeTimers()
      const el = part([106, 154], verdict)
      const blur = vi.spyOn(el, 'blur')
      useKeypadStore.setState({ height: 188 })
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: 350 })
      const strip = document.body.appendChild(document.createElement('div'))
      strip.setAttribute('data-pinned-problem', '')
      place(strip, 0, 37)
      revealVerdictAboveKeypad(strip)
      return { el, blur }
    }
    afterEach(() => {
      vi.useRealTimers()
    })

    it('no room for a verdict: the keys go, and it comes into view under the box', () => {
      const { el, blur } = sideways([250, 380])
      expect(blur).toHaveBeenCalled()
      expect(useKeypadStore.getState().target).toBeNull()
      expect(scrollBy).not.toHaveBeenCalled()
      vi.advanceTimersByTime(100)
      expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ top: 106 - (37 + 8), behavior: 'smooth' })
      // There now: the second look, for a phone's own keyboard that took its time, moves nothing.
      place(el, 45, 93)
      vi.advanceTimersByTime(1000)
      expect(scrollBy).toHaveBeenCalledTimes(1)
    })

    it('she taps the box again at once: the page is hers', () => {
      const { el } = sideways([250, 380])
      useKeypadStore.setState({ target: { id: 'k', el, keys: [], inputMode: 'text' } })
      vi.advanceTimersByTime(1000)
      expect(scrollBy).not.toHaveBeenCalled()
    })

    it('a verdict that has room stays with the keys', () => {
      sideways([160, 200])
      expect(useKeypadStore.getState().target).not.toBeNull()
      expect(scrollBy).toHaveBeenCalledWith({ top: 200 - 154, behavior: 'smooth' })
    })
  })

  it('a part with no verdict yet (Check moved her to the next part): nothing to do', () => {
    part([300, 348], [420, 600])
    document.querySelector('[role="alert"]')!.remove()
    revealVerdictAboveKeypad(null)
    expect(scrollBy).not.toHaveBeenCalled()
  })
})
