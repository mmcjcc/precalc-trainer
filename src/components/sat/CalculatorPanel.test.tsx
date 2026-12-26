// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useEffect, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installFakeCanvas, type FakeCanvas } from '@/components/grapher/canvasTesting'
import { flushGraphSave, resetGraphStoreForTests, useGraphStore } from '@/components/grapher/graphStore'
import { KEYPAD_SETS } from '@/components/keypadKeys'
import { resetKeypadForTests, useKeypadStore } from '@/components/keypadStore'
import { keypad, queryKeypad, settle, tap, tapBox } from '@/components/keypadTesting'
import { resetWindowSize, setWindowSize, WINDOWS } from '@/components/layoutTesting'
import { MathKeypad } from '@/components/MathKeypad'
import { MathTextInput } from '@/components/MathTextInput'
import { GRAPH_STORAGE_KEY } from '@/grapher/state'
import { resetStoreForTests } from '@/store'
import { CALC_HINT_KEY, CalculatorPanel } from './CalculatorPanel'
import { ACTION_BUTTONS, ACTION_ROW } from './useKeypadRoom'

const LAZY = { timeout: 60_000 }
let canvas: FakeCanvas
let keys: string[]
let scrolled: ReturnType<typeof vi.fn>

/** A page with a typed answer, a Calculator button, and keys of its own, as the run has. */
function Page({ under }: { under?: string }) {
  const [open, setOpen] = useState(false)
  const [answer, setAnswer] = useState('')
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keys.push(e.key)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Calculator tool
      </button>
      <MathTextInput aria-label="Your answer" value={answer} onChange={(e) => setAnswer(e.target.value)} keypad={{ keys: KEYPAD_SETS.number }} />
      {open && <CalculatorPanel number={9} clock={<span>12:34</span>} onClose={() => setOpen(false)} {...(under ? { under } : {})} />}
      <MathKeypad />
    </>
  )
}

const panel = () => document.querySelector<HTMLElement>('[data-sat-calculator]')!
const row = (n: number) => screen.getByLabelText(`Row ${n}`) as HTMLInputElement
async function openPanel() {
  const button = screen.getByRole('button', { name: 'Calculator tool' })
  act(() => button.focus())
  fireEvent.click(button)
  await screen.findByLabelText('Row 1', {}, LAZY)
}

beforeEach(() => {
  resetStoreForTests()
  resetKeypadForTests()
  localStorage.clear()
  resetGraphStoreForTests()
  canvas = installFakeCanvas()
  keys = []
  scrolled = vi.fn()
  window.scrollTo = () => {}
  window.scrollBy = scrolled as unknown as typeof window.scrollBy
})
afterEach(() => {
  canvas.restore()
  resetWindowSize()
})

it('on a phone on its side the plane stands beside the rows', { timeout: 90_000 }, async () => {
  setWindowSize(825, 350)
  render(<Page />)
  await openPanel()
  const graph = within(panel()).getByRole('region', { name: 'The graph' })
  expect(graph.parentElement!.className).toContain('flex-row')
  expect(graph.style.height).toBe('')
  expect(within(panel()).getByRole('button', { name: 'Back to question 9' })).toBeTruthy()
})

describe('on a phone', { timeout: 90_000 }, () => {
  beforeEach(() => setWindowSize(...WINDOWS.phone))

  it('covers the screen under the keypad’s layer, with the way back and the clock in its head', async () => {
    render(<Page />)
    await openPanel()
    const p = screen.getByRole('dialog', { name: 'Calculator' })
    // The keypad is at 35 (index.css), sheets at 40.
    expect(p.className).toMatch(/(^| )fixed( |$)/)
    expect(p.className).toMatch(/z-\[34\]/)
    expect(within(p).getByRole('button', { name: 'Back to question 9' })).toBeTruthy()
    expect(within(p).getByText('12:34')).toBeTruthy()
    expect(p.style.height).toBe('812px')
    expect(within(p).getByRole('group', { name: 'Angle mode' })).toBeTruthy()
    expect(document.activeElement).toBe(p)
    expect(document.documentElement.style.overflow).toBe('hidden')
  })

  it('works out 12*3.5 on the keypad, over the keys, and leaves the answer and the page alone', async () => {
    render(<Page />)
    const answer = screen.getByLabelText('Your answer') as HTMLInputElement
    tapBox(answer)
    tap('7')
    // Opened by a tap that leaves the focus in the answer box, as Safari does.
    fireEvent.click(screen.getByRole('button', { name: 'Calculator tool' }))
    await screen.findByLabelText('Row 1', {}, LAZY)
    await settle()
    expect(queryKeypad()).toBeNull()

    scrolled.mockClear()
    tapBox(row(1))
    act(() => useKeypadStore.getState().setHeight(300))
    expect(panel().style.height).toBe('512px')
    // jsdom has no layout: the list ends at 400, and the value, once there, at 460.
    const list = within(panel()).getByRole('region', { name: 'Expression list' })
    Object.defineProperties(list, { scrollHeight: { value: 600 }, clientHeight: { value: 200 } })
    list.getBoundingClientRect = () => new DOMRect(0, 200, 300, 200)
    const real = Element.prototype.getBoundingClientRect
    const rects = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return this.matches('[data-row-value]') ? new DOMRect(0, 430 - list.scrollTop, 300, 30) : real.call(this)
    })
    for (const k of ['1', '2', 'times', '3', 'point', '5']) tap(k)
    await waitFor(() => expect(panel().querySelector('[data-row-value]')?.textContent).toContain('= 42'))
    // The value stands under its box, where the keypad would hide it: the list scrolls to it, not the page.
    await waitFor(() => expect(list.scrollTop).toBe(60))
    rects.mockRestore()
    expect(within(keypad()).getByRole('button', { name: 'next row' })).toBeTruthy()
    tap('next row')
    await waitFor(() => expect(document.activeElement).toBe(row(2)))
    await act(() => new Promise((r) => setTimeout(r, 100)))
    expect(scrolled).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Back to question 9' }))
    expect(document.querySelector('[data-sat-calculator]')).toBeNull()
    expect(document.documentElement.style.overflow).toBe('')
    expect(answer.value).toBe('7')
  })

  it('keeps its keys to itself; Escape goes back, and the focus to the button', async () => {
    render(<Page />)
    await openPanel()
    act(() => row(1).focus())
    fireEvent.keyDown(row(1), { key: 'a' })
    fireEvent.keyDown(row(1), { key: 'Enter' })
    expect(useGraphStore.getState().rows).toHaveLength(2)
    // The keypad put away leaves the focus nowhere: still nothing for the question behind.
    act(() => (document.activeElement as HTMLElement).blur())
    fireEvent.keyDown(document.body, { key: 'b' })
    expect(keys).toEqual([])
    // Focus that lands behind comes back.
    act(() => screen.getByLabelText('Your answer').focus())
    expect(document.activeElement).toBe(panel())
    // Escape in a sheet closes the sheet only.
    fireEvent.click(screen.getByRole('button', { name: 'Row 1 options' }))
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Row 1' }), { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Row 1' })).toBeNull()
    fireEvent.keyDown(panel(), { key: 'Escape' })
    expect(document.querySelector('[data-sat-calculator]')).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Calculator tool' }))
    fireEvent.keyDown(document.body, { key: 'c' })
    expect(keys).toEqual(['c'])
  })

  it('opens its sheets on the body, over the panel and not inside its layer', async () => {
    const { unmount } = render(<Page />)
    await openPanel()
    fireEvent.click(screen.getByRole('button', { name: 'Row 1 options' }))
    const sheet = screen.getByRole('dialog', { name: 'Row 1' })
    expect(panel().contains(sheet)).toBe(false)
    fireEvent.click(within(sheet).getByRole('button', { name: 'purple' }))
    expect(useGraphStore.getState().rows[0]!.color).toBe('purple')
    // Time is up: the panel goes with its sheet still open, and the page scrolls again.
    unmount()
    expect(document.documentElement.style.overflow).toBe('')
    expect(document.body.style.overflow).toBe('')
  })

  it('shows its line the first time only, and not while the keypad is up', async () => {
    render(<Page />)
    await openPanel()
    const hint = () => document.querySelector('[data-calc-hint]')
    expect(hint()!.textContent).toMatch(/Type 12\*3\.5 in a row to see its value\. On test day the calculator is a different one/)
    tapBox(row(1))
    act(() => useKeypadStore.getState().setHeight(300))
    expect(hint()).toBeNull()
    act(() => row(1).blur())
    await settle()
    expect(hint()).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'OK' }))
    expect(hint()).toBeNull()
    expect(localStorage.getItem(CALC_HINT_KEY)).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Back to question 9' }))
    await openPanel()
    expect(hint()).toBeNull()
  })

  it('opens with her own last graph and saves to the same place', async () => {
    useGraphStore.getState().setText('r1', 'y = x^2 - 4')
    render(<Page />)
    await openPanel()
    expect(row(1).value).toBe('y = x^2 - 4')
    fireEvent.click(within(panel()).getByRole('button', { name: 'DEGREE' }))
    flushGraphSave()
    expect(JSON.parse(localStorage.getItem(GRAPH_STORAGE_KEY)!)).toMatchObject({ mode: 'deg', rows: [{ text: 'y = x^2 - 4' }] })
  })
})

/**
 * An 8-inch tablet on its side: the row she typed in was behind the run's buttons and the keypad, so she did not see what
 * she typed. jsdom has no layout: the panel begins at 72 px, its head and rim take 76, the run's buttons 57.
 */
describe('beside the question in a low window', { timeout: 90_000 }, () => {
  const [TOP, HEAD, BUTTONS, KEYS] = [72, 76, 57, 204]
  const observers = new Set<() => void>()
  const buttons = () => document.querySelector<HTMLElement>('[data-sat-actions]')!
  const high = () => Number.parseInt(panel().style.height, 10)
  /** The keypad opens for a box (null: it closes), and the browser tells who has a new size. */
  const keypadFor = (el: HTMLInputElement | null, height = KEYS) => {
    act(() => useKeypadStore.setState({ target: el ? { id: 'k', el, keys: [], inputMode: 'text' } : null, height: el ? height : 0 }))
    act(() => observers.forEach((tell) => tell()))
  }
  async function open(width: number, height: number) {
    setWindowSize(width, height)
    render(
      <>
        <CalculatorPanel number={9} clock={null} onClose={() => {}} />
        <input aria-label="Your answer" />
        <div className={ACTION_ROW} data-sat-actions="">
          <div className={ACTION_BUTTONS}>Check</div>
        </div>
      </>,
    )
    await screen.findByLabelText('Row 1', {}, LAZY)
    keypadFor(null)
  }
  const graph = () => panel().querySelector<HTMLElement>('[aria-label="The graph"]')!

  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private tell: () => void) {}
        observe() {
          observers.add(this.tell)
        }
        disconnect() {
          observers.delete(this.tell)
        }
      },
    )
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const at = (top: number, h: number) => ({ top, bottom: top + h, height: h, left: 0, right: 0, width: 0, x: 0, y: top }) as DOMRect
      if (this.matches('[data-sat-actions]')) return at(0, this.hasAttribute('data-gives-way') ? 0 : BUTTONS)
      return at(this.querySelector('[data-sat-calculator]') ? TOP : 0, 0)
    })
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(function (this: Element) {
      return this.parentElement?.parentElement?.hasAttribute('data-sat-calculator') ? high() - HEAD : 0
    })
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    observers.clear()
  })

  it('ends at the keypad while she types in a row: the run’s buttons go, and the rows have the room', async () => {
    await open(...WINDOWS.low)
    const [, h] = WINDOWS.low
    expect(high()).toBe(h - TOP - BUTTONS - 8)
    expect(graph().hidden).toBe(false)
    // A box is in sight as she opens it: the points of interest come after the rows.
    const points = within(panel()).getByText(/^Points of interest/)
    expect(row(1).compareDocumentPosition(points) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    keypadFor(row(1))
    expect(buttons().hasAttribute('data-gives-way')).toBe(true)
    expect(high()).toBe(h - TOP - KEYS - 8)
    expect(graph().hidden).toBe(true)

    keypadFor(null)
    expect(buttons().hasAttribute('data-gives-way')).toBe(false)
    expect(high()).toBe(h - TOP - BUTTONS - 8)
    expect(graph().hidden).toBe(false)
  })

  it('leaves the buttons to the answer’s own box, and in a taller window where they are', async () => {
    await open(...WINDOWS.low)
    const [, h] = WINDOWS.low
    keypadFor(screen.getByLabelText<HTMLInputElement>('Your answer'), 155)
    expect(buttons().hasAttribute('data-gives-way')).toBe(false)
    expect(high()).toBe(h - TOP - 155 - BUTTONS - 8)
    expect(graph().hidden).toBe(false)
    keypadFor(null)

    setWindowSize(1180, 820)
    keypadFor(row(1), 311)
    expect(buttons().hasAttribute('data-gives-way')).toBe(false)
    expect(high()).toBe(820 - TOP - 311 - BUTTONS - 8)
    expect(graph().hidden).toBe(false)
    // There the points of interest come first, as they did.
    expect(row(1).compareDocumentPosition(within(panel()).getByText(/^Points of interest/)) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy()
  })
})

describe('from 840 px', { timeout: 90_000 }, () => {
  it('stands beside the question: no cover, the plane over the rows, a tab back to the table', async () => {
    setWindowSize(...WINDOWS.landscape, { coarse: false })
    render(<Page under="Table" />)
    await openPanel()
    const p = screen.getByRole('region', { name: 'Calculator' })
    expect(p.className).not.toMatch(/(^| )fixed( |$)/)
    expect(document.documentElement.style.overflow).toBe('')
    expect(within(p).queryByText('12:34')).toBeNull()
    // Stacked: the plane keeps a height of its own instead of filling the row beside the list.
    const plane = within(p).getByRole('region', { name: 'The graph' })
    expect(plane.className).toMatch(/(^| )flex-none( |$)/)
    expect(plane.style.height).not.toBe('')
    // The question can still be answered, and its keys work outside the calculator only.
    const answer = screen.getByLabelText('Your answer')
    act(() => answer.focus())
    expect(document.activeElement).toBe(answer)
    fireEvent.keyDown(document.body, { key: 'a' })
    act(() => row(1).focus())
    fireEvent.keyDown(row(1), { key: 'b' })
    fireEvent.keyDown(row(1), { key: 'ArrowRight' })
    fireEvent.keyDown(row(1), { key: 'Escape' })
    expect(keys).toEqual(['a'])
    expect(within(p).getByRole('button', { name: 'Calculator' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(within(p).getByRole('button', { name: 'Table' }))
    expect(document.querySelector('[data-sat-calculator]')).toBeNull()
  })

  it('has a close button where nothing is under it, and turning the tablet keeps what she typed', async () => {
    setWindowSize(...WINDOWS.landscape)
    render(<Page />)
    await openPanel()
    fireEvent.change(row(1), { target: { value: '2+2' } })
    const box = row(1)
    setWindowSize(...WINDOWS.upright)
    expect(screen.getByRole('dialog', { name: 'Calculator' })).toBeTruthy()
    expect(row(1)).toBe(box)
    setWindowSize(...WINDOWS.landscape)
    fireEvent.click(screen.getByRole('button', { name: 'Close the calculator' }))
    expect(document.querySelector('[data-sat-calculator]')).toBeNull()
    expect(document.documentElement.style.overflow).toBe('')
  })
})
