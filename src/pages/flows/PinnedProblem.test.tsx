// @vitest-environment jsdom
import { act, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetKeypadForTests, useKeypadStore } from '@/components/keypadStore'
import { installView, removeView } from '@/components/keypadTesting'
import { PinnedProblemStrip, pinnedSummary, useScrolledPast, useStripRole } from './PinnedProblem'

describe('pinnedSummary: the problem in one line', () => {
  it('a statement that is math becomes KaTeX', () => {
    expect(pinnedSummary('2x + 8 > 10', ['x'])).toEqual({ tex: '2x+8 > 10', text: '2x + 8 > 10' })
    expect(pinnedSummary('7^(x + 2) = 2^x', ['x']).tex).toBe('7^{x+2} = 2^{x}')
    expect(pinnedSummary('x < -8 or -4 <= x < 0 or x >= 4', ['x']).tex).toContain('\\text{ or }')
    expect(pinnedSummary('log_8(16)', ['x']).tex).toBe('\\log_{8}\\left(16\\right)')
  })

  it('two definitions side by side, and a function the parser does not know by name', () => {
    expect(pinnedSummary('f(x) = x^2 + 4, g(x) = 3x - 2', ['x']).tex).toBe('f(x) = x^{2}+4,\\;\\; g(x) = 3x-2')
    expect(pinnedSummary('h(x) = 1/(-4x)^2', ['x']).tex).toBe('h(x) = \\frac{1}{\\left(-4x\\right)^{2}}')
  })

  it('a point or an interval is never split at its comma', () => {
    expect(pinnedSummary('(-2, 4]', ['x']).tex).toBeNull()
    expect(pinnedSummary('(-2, 4]', ['x']).text).toBe('(-2, 4]')
  })

  it('words become their first sentence', () => {
    expect(pinnedSummary('$5,500 is invested at 7.75% interest compounded continuously. How much is in the account after 6 years?', ['x'])).toEqual({
      tex: null,
      text: '$5,500 is invested at 7.75% interest compounded continuously.',
    })
    expect(pinnedSummary('170.43 cm × 5.75 cm', ['x'])).toEqual({ tex: null, text: '170.43 cm × 5.75 cm' })
    expect(pinnedSummary('Name the ion N³⁻.', ['x']).text).toBe('Name the ion N³⁻.')
  })
})

describe('useScrolledPast', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('is false without IntersectionObserver (an old browser): no strip at all', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    const el = document.createElement('div')
    const { result } = renderHook(() => useScrolledPast({ current: el }, true))
    expect(result.current).toBe(false)
  })

  it('watches under the strip and the status bar, and stops when it is switched off', () => {
    const observe = vi.fn()
    const disconnect = vi.fn()
    let options: IntersectionObserverInit | undefined
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(_cb: IntersectionObserverCallback, o?: IntersectionObserverInit) {
          options = o
        }
        observe = observe
        disconnect = disconnect
      },
    )
    const el = document.createElement('div')
    const { rerender } = renderHook(({ on }) => useScrolledPast({ current: el }, on), { initialProps: { on: true } })
    expect(observe).toHaveBeenCalledWith(el)
    expect(options?.rootMargin).toBe('-48px 0px 0px 0px')
    rerender({ on: false })
    expect(disconnect).toHaveBeenCalled()
  })
})

describe('useStripRole: what the strip does while keys are up', () => {
  const { innerHeight } = window
  /** The composer as the phone has it, this high, with the box for her next line. */
  function composer(height: number) {
    const el = document.body.appendChild(document.createElement('div'))
    el.setAttribute('data-keypad-scroll', 'end')
    el.setAttribute('data-keypad-dock', '')
    el.getBoundingClientRect = () => ({ height }) as DOMRect
    el.append(document.createElement('input'))
    return el
  }
  /** The keys are up for the composer's box, or for one in the page. */
  const keys = (height: number, inPage = false) => {
    const el = (inPage ? null : document.querySelector('[data-keypad-dock] input')) ?? document.body.appendChild(document.createElement('input'))
    useKeypadStore.setState({ target: { el } as never, height })
  }
  beforeEach(resetKeypadForTests)
  afterEach(() => {
    document.body.innerHTML = ''
    window.innerHeight = innerHeight
    removeView()
    resetKeypadForTests()
  })

  // The window, the part of it that shows, the keypad (or our bar with 123) and the composer, as measured on an iPhone 17 in
  // Safari and in the app on an Android phone of the same width.
  it.each([
    ['an iPhone upright, on the keypad', 714, 714, 302, 151, 'problem'],
    ['an iPhone upright, on its own keyboard', 714, 404, 53, 151, 'problem'],
    ['an iPhone on its side, on the keypad', 402, 402, 202, 109, 'line'],
    ['an iPhone on its side, on its own keyboard', 402, 170, 40, 109, 'away'],
    ['an Android phone on its side, on the keypad', 350, 350, 188, 109, 'line'],
    ['an Android phone on its side, on its own keyboard', 113, 113, 49, 109, 'away'],
    ['on its side with the tools unfolded', 350, 350, 188, 162, 'away'],
    ['on its side, a box in a card instead of the composer', 350, 350, 188, 0, 'problem'],
    ['the same on its own keyboard: the strip would lie over the box', 113, 113, 49, 0, 'away'],
  ])('%s: %#', (_, inner, shown, height, room, role) => {
    window.innerHeight = inner
    installView()({ height: shown })
    if (room) composer(room)
    keys(height)
    expect(renderHook(() => useStripRole(true)).result.current).toBe(role)
  })

  it('she writes in the box for the answer: the composer takes room only where it stands on the keys', () => {
    window.innerHeight = 350
    const el = composer(109)
    keys(188, true)
    expect(renderHook(() => useStripRole(true)).result.current).toBe('away')
    // On its side a phone has it at the end of the page then (index.css).
    el.style.position = 'static'
    expect(renderHook(() => useStripRole(true)).result.current).toBe('problem')
  })

  it('follows the phone as it is turned, and shows the problem when the keys go', () => {
    const view = installView()
    view({ height: 714 })
    composer(151)
    keys(218)
    const { result, rerender } = renderHook(({ on }) => useStripRole(on), { initialProps: { on: true } })
    expect(result.current).toBe('problem')
    view({ height: 420 }, 'resize')
    expect(result.current).toBe('line')
    view({ height: 380 }, 'resize')
    expect(result.current).toBe('away')
    act(() => useKeypadStore.setState({ target: null, height: 0 }))
    expect(result.current).toBe('problem')
    act(() => keys(218))
    rerender({ on: false })
    expect(result.current).toBe('problem')
  })
})

describe('PinnedProblemStrip', () => {
  it('with her newest line: that line, and the way to the problem', () => {
    const onShow = vi.fn()
    render(<PinnedProblemStrip summary={{ tex: '2x+8 > 10', text: '2x + 8 > 10' }} line={{ tex: '2x > 2', text: '2x > 2' }} figure onShow={onShow} />)
    const strip = screen.getByRole('button', { name: 'Your last line: 2x > 2. Show the problem' })
    expect(strip.textContent).toMatch(/^Your last line.*Show the problem$/)
    expect(strip.textContent).not.toContain('10')
    strip.click()
    expect(onShow).toHaveBeenCalledTimes(1)
  })

  it('math as KaTeX; a figure problem says "Show the figure"', () => {
    const onShow = vi.fn()
    const view = render(<PinnedProblemStrip summary={{ tex: '2x+8 > 10', text: '2x + 8 > 10' }} figure={false} onShow={onShow} />)
    const strip = screen.getByRole('button', { name: 'Show the problem: 2x + 8 > 10' })
    expect(strip.querySelector('.katex')).toBeTruthy()
    strip.click()
    expect(onShow).toHaveBeenCalledTimes(1)
    expect(view.container.querySelector('.pinned-problem')?.className).toContain('fixed')
    view.unmount()
    render(<PinnedProblemStrip summary={{ tex: null, text: 'BD bisects ∠ABC.' }} figure onShow={onShow} />)
    expect(screen.getByRole('button', { name: 'BD bisects ∠ABC. Show the figure' }).textContent).toBe('BD bisects ∠ABC.Show the figure')
  })
})
