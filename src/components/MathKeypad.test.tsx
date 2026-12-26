// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useState, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SettingsPage } from '@/pages/Settings'
import { resetStoreForTests, useStore } from '@/store'
import { Composer } from './Composer'
import { resetKeypadForTests } from './keypadStore'
import { focusBox, installPointer, installView, keypad, queryKeypad, removePointer, removeView, settle, tap, tapBox, typeOnKeypad } from './keypadTesting'
import { MathInput } from './MathInput'
import { MathKeypad } from './MathKeypad'
import { MathTextInput } from './MathTextInput'
import { LOG_KEYS, type StripKey } from './symbolStrip'

function Line({ onSubmit, stripKeys, disabled }: { onSubmit?: () => void; stripKeys?: readonly StripKey[]; disabled?: boolean }) {
  const [value, setValue] = useState('')
  return <MathInput value={value} onChange={setValue} onSubmit={onSubmit} label="Next line" stripKeys={stripKeys} disabled={disabled} />
}

function Box({ label, keys, onEnter }: { label: string; keys?: readonly StripKey[]; onEnter?: () => void }) {
  const [value, setValue] = useState('')
  return (
    <MathTextInput
      aria-label={label}
      keypad={{ keys }}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={
        onEnter
          ? (e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                onEnter()
              }
            }
          : undefined
      }
    />
  )
}

function renderWithKeypad(ui: ReactNode) {
  return render(
    <>
      <MathKeypad />
      {ui}
    </>,
  )
}

const line = () => screen.getByRole('textbox', { name: 'Next line' }) as HTMLInputElement
const strip = () => screen.queryByRole('toolbar', { name: 'Math symbols' })

beforeEach(() => {
  resetStoreForTests()
  resetKeypadForTests()
  installPointer(true)
})

afterEach(() => {
  removePointer()
  vi.restoreAllMocks()
})

describe('on a touch screen (coarse pointer)', () => {
  it('a math box opens the keypad instead of the phone keyboard, and its strip is gone', () => {
    renderWithKeypad(<Line />)
    expect(line().getAttribute('inputmode')).toBe('none')
    expect(strip()).toBeNull()
    expect(queryKeypad()).toBeNull()
    tapBox(line())
    const pad = keypad()
    for (const name of ['times', 'divide', 'power', 'square root', 'delete', 'left', 'right', 'check', 'abc keyboard', 'hide keypad']) {
      expect(within(pad).getByRole('button', { name })).toBeTruthy()
    }
    for (const d of '0123456789') expect(within(pad).getByRole('button', { name: d })).toBeTruthy()
    // Keys are buttons out of the tab order: keyboard users never land on them.
    for (const b of within(pad).getAllByRole('button')) expect(b.getAttribute('tabindex')).toBe('-1')
  })

  it('a box the page focuses on its own (autofocus) keeps the caret but waits for a tap, like the phone keyboard', () => {
    function Auto() {
      const [value, setValue] = useState('')
      return <MathInput value={value} onChange={setValue} label="Next line" autoFocus />
    }
    renderWithKeypad(<Auto />)
    expect(document.activeElement).toBe(line())
    expect(line().getAttribute('inputmode')).toBe('none')
    expect(queryKeypad()).toBeNull()
    fireEvent.click(line())
    expect(keypad()).toBeTruthy()
  })

  it('keys insert at the caret, and replace a selection', () => {
    renderWithKeypad(<Line />)
    const box = line()
    tapBox(box)
    typeOnKeypad('7x^2')
    expect(box.value).toBe('7x^2')
    box.setSelectionRange(1, 1)
    tap('times')
    expect(box.value).toBe('7*x^2')
    expect(box.selectionStart).toBe(2)
    box.setSelectionRange(2, 5)
    tap('square root')
    expect(box.value).toBe('7*sqrt(x^2)')
    expect(box.selectionStart).toBe(10)
    box.setSelectionRange(0, 1)
    tap('4')
    expect(box.value).toBe('4*sqrt(x^2)')
  })

  it('the power and squared keys, and a function key that lands inside its parentheses', () => {
    renderWithKeypad(<Line stripKeys={LOG_KEYS} />)
    const box = line()
    tapBox(box)
    tap('x')
    tap('squared')
    tap('plus')
    tap('3')
    tap('power')
    tap('x')
    expect(box.value).toBe('x^2+3^x')
    tap('equals')
    tap('natural log')
    expect(box.value).toBe('x^2+3^x = ln()')
    expect(box.selectionStart).toBe(box.value.length - 1)
    tap('7')
    tap('right')
    tap('divide')
    tap('2')
    expect(box.value).toBe('x^2+3^x = ln(7)/2')
    // The line's own preview reads what the keypad typed.
    expect(screen.getByLabelText('Preview')).toBeTruthy()
  })

  it('backspace deletes one key, caret left and right move one place', () => {
    renderWithKeypad(<Line stripKeys={LOG_KEYS} />)
    const box = line()
    tapBox(box)
    typeOnKeypad('123')
    tap('left')
    expect(box.selectionStart).toBe(2)
    tap('delete')
    expect(box.value).toBe('13')
    expect(box.selectionStart).toBe(1)
    tap('right')
    expect(box.selectionStart).toBe(2)
    tap('delete')
    expect(box.value).toBe('1')
    tap('equals')
    expect(box.value).toBe('1 = ')
    tap('delete')
    expect(box.value).toBe('1')
    tap('log base 10')
    expect(box.value).toBe('1log()')
    tap('delete')
    expect(box.value).toBe('1')
    tap('delete')
    tap('delete')
    expect(box.value).toBe('')
  })

  it('holding delete keeps deleting; the click that ends the hold adds nothing', () => {
    renderWithKeypad(<Line />)
    const box = line()
    tapBox(box)
    typeOnKeypad('12345')
    vi.useFakeTimers()
    try {
      const del = within(keypad()).getByRole('button', { name: 'delete' })
      fireEvent.pointerDown(del)
      act(() => {
        vi.advanceTimersByTime(450 + 2 * 70)
      })
      fireEvent.pointerUp(del)
      fireEvent.click(del)
      expect(box.value).toBe('12')
      // An ordinary tap is one delete.
      fireEvent.pointerDown(del)
      fireEvent.pointerUp(del)
      fireEvent.click(del)
      expect(box.value).toBe('1')
    } finally {
      vi.useRealTimers()
    }
  })

  describe('a finger', () => {
    const key = (name: string) => within(keypad()).getByRole('button', { name })
    /** Lifts from these keys at the same moment. True for a key whose touch the browser may still make a click of. */
    const lift = (names: string[], { cancelable = true, ...at } = { clientX: 0, clientY: 0 } as { clientX: number; clientY: number; cancelable?: boolean }) => {
      const changedTouches = names.map((name, identifier) => ({ identifier, target: key(name), ...at }))
      return names.map((name) => fireEvent.touchEnd(key(name), { changedTouches, cancelable }))
    }

    it('types as it lifts, and the browser makes no click of it', () => {
      renderWithKeypad(<Line />)
      tapBox(line())
      fireEvent.pointerDown(key('7'))
      expect(line().value).toBe('')
      expect(lift(['7'])).toEqual([false])
      expect(line().value).toBe('7')
    })

    it('two thumbs that overlap type both keys', () => {
      renderWithKeypad(<Line />)
      tapBox(line())
      for (const name of ['1', '2']) fireEvent.pointerDown(key(name))
      // Chrome: nobody may cancel the first finger's lift while the second is still down.
      lift(['1'], { clientX: 0, clientY: 0, cancelable: false })
      lift(['2'])
      expect(line().value).toBe('12')
      lift(['3', '4'])
      expect(line().value).toBe('1234')
    })

    it('types once where the browser makes a click all the same', () => {
      renderWithKeypad(<Line />)
      tapBox(line())
      fireEvent.pointerDown(key('7'))
      expect(lift(['7'], { clientX: 0, clientY: 0, cancelable: false })).toEqual([true])
      fireEvent.click(key('7'))
      expect(line().value).toBe('7')
    })

    it('types nothing when it scrolls the row of keys or slides off its key', () => {
      renderWithKeypad(<Line />)
      tapBox(line())
      fireEvent.pointerDown(key('7'))
      fireEvent.pointerCancel(key('7'))
      expect(lift(['7'])).toEqual([true])
      fireEvent.pointerDown(key('7'))
      lift(['7'], { clientX: 0, clientY: 40 })
      expect(line().value).toBe('')
      fireEvent.pointerDown(key('7'))
      lift(['7'], { clientX: 5, clientY: 5 })
      expect(line().value).toBe('7')
    })

    it('that held delete does not delete once more as it lifts', () => {
      renderWithKeypad(<Line />)
      tapBox(line())
      typeOnKeypad('12345')
      vi.useFakeTimers()
      try {
        fireEvent.pointerDown(key('delete'))
        act(() => {
          vi.advanceTimersByTime(450 + 2 * 70)
        })
        fireEvent.pointerUp(key('delete'))
        lift(['delete'])
        expect(line().value).toBe('12')
        fireEvent.pointerDown(key('delete'))
        fireEvent.pointerUp(key('delete'))
        lift(['delete'])
        expect(line().value).toBe('1')
      } finally {
        vi.useRealTimers()
      }
    })

    it('leaves abc to the click, without which a phone does not open its keyboard', () => {
      renderWithKeypad(<Line />)
      tapBox(line())
      expect(lift(['abc keyboard'])).toEqual([true])
      expect(line().getAttribute('inputmode')).toBe('none')
    })
  })

  it('Check does what Enter does: the box’s form is submitted', () => {
    const onSubmit = vi.fn()
    renderWithKeypad(<Line onSubmit={onSubmit} />)
    tapBox(line())
    typeOnKeypad('3x<=9')
    tap('check')
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('Check goes to the box’s own Enter handler first, and a form whose button is disabled does nothing', () => {
    const onEnter = vi.fn()
    const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault())
    renderWithKeypad(
      <form onSubmit={onSubmit}>
        <Box label="Own Enter" onEnter={onEnter} />
        <Box label="Plain" />
        <button type="submit">Go</button>
      </form>,
    )
    tapBox(screen.getByRole('textbox', { name: 'Own Enter' }))
    tap('check')
    expect(onEnter).toHaveBeenCalledTimes(1)
    expect(onSubmit).not.toHaveBeenCalled()
    tapBox(screen.getByRole('textbox', { name: 'Plain' }))
    tap('check')
    expect(onSubmit).toHaveBeenCalledTimes(1)
    const button = screen.getByRole('button', { name: 'Go' }) as HTMLButtonElement
    button.disabled = true
    tap('check')
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('abc switches this box to the phone keyboard; 123 brings the keypad back', () => {
    renderWithKeypad(
      <>
        <Line />
        <Box label="Other" />
      </>,
    )
    const box = line()
    tapBox(box)
    typeOnKeypad('x')
    box.setSelectionRange(0, 0)
    tap('abc keyboard')
    expect(box.getAttribute('inputmode')).toBe('text')
    expect(document.activeElement).toBe(box)
    expect(box.selectionStart).toBe(0)
    expect(queryKeypad()).toBeNull()
    // Typing words on the phone keyboard is an ordinary change.
    fireEvent.change(box, { target: { value: 'no solution' } })
    expect(box.value).toBe('no solution')
    // Only this box: another math box still opens the keypad.
    const other = screen.getByRole('textbox', { name: 'Other' })
    expect(other.getAttribute('inputmode')).toBe('none')
    tapBox(other)
    expect(keypad()).toBeTruthy()
    tapBox(box)
    expect(queryKeypad()).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'show math keypad' }))
    expect(box.getAttribute('inputmode')).toBe('none')
    expect(document.activeElement).toBe(box)
    expect(keypad()).toBeTruthy()
  })

  // Android's browser closes a keyboard that is open only for a box that can't be written in, and looks once a frame.
  describe('the phone’s own keyboard goes away as the keypad comes', () => {
    const frame = () => act(() => new Promise<void>((done) => requestAnimationFrame(() => done())))
    const two = () => {
      renderWithKeypad(
        <>
          <Line />
          <Box label="Other" />
        </>,
      )
      return [line(), screen.getByRole<HTMLInputElement>('textbox', { name: 'Other' })] as const
    }

    it('after 123: the box is read-only until a frame has passed, and keeps the focus and the keypad', async () => {
      const [box] = two()
      tapBox(box)
      tap('abc keyboard')
      expect(box.readOnly).toBe(false)
      fireEvent.click(screen.getByRole('button', { name: 'show math keypad' }))
      expect(box.readOnly).toBe(true)
      await frame()
      await frame()
      await frame()
      expect(box.readOnly).toBe(false)
      expect(document.activeElement).toBe(box)
      expect(keypad()).toBeTruthy()
    })

    it('from a box on the phone’s keyboard straight to one with the keypad', async () => {
      const [box, other] = two()
      tapBox(box)
      tap('abc keyboard')
      tapBox(other)
      expect(other.readOnly).toBe(true)
      expect(keypad()).toBeTruthy()
      await frame()
      await frame()
      await frame()
      expect(other.readOnly).toBe(false)
      // Back in the first box the phone's keyboard may open: nothing to close.
      tapBox(box)
      expect(box.readOnly).toBe(false)
    })

    it('from one box with the keypad to the next nothing is open, and no letter from a keyboard with keys may be lost', () => {
      const [box, other] = two()
      tapBox(box)
      expect(box.readOnly).toBe(false)
      tapBox(other)
      expect(other.readOnly).toBe(false)
    })

    it('an iPhone does it by itself', () => {
      vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1')
      const [box, other] = two()
      tapBox(box)
      tap('abc keyboard')
      fireEvent.click(screen.getByRole('button', { name: 'show math keypad' }))
      expect(box.readOnly).toBe(false)
      tap('abc keyboard')
      tapBox(other)
      expect(other.readOnly).toBe(false)
    })
  })

  it('abc on an iPhone: once the box has moved up with the keyboard the caret is drawn again, and her line stays', () => {
    const move = installView()
    vi.useFakeTimers()
    try {
      const changed = vi.fn()
      function Watched() {
        const [value, setValue] = useState('')
        return (
          <MathInput
            value={value}
            label="Next line"
            onChange={(v) => {
              changed(v)
              setValue(v)
            }}
          />
        )
      }
      renderWithKeypad(<Watched />)
      const box = line()
      tapBox(box)
      typeOnKeypad('x+1')
      box.setSelectionRange(1, 1)
      tap('abc keyboard')
      changed.mockClear()
      const drawn = vi.spyOn(box, 'setSelectionRange')
      move({ height: window.innerHeight - 380 }, 'resize')
      move({ offsetTop: 34 })
      expect(document.querySelector<HTMLElement>('.kp-abc-bar')!.style.transform).toBe('translateY(-346px)')
      act(() => void vi.advanceTimersByTime(300))
      expect(drawn).toHaveBeenCalledTimes(1)
      expect(drawn).toHaveBeenCalledWith(1, 1)
      expect(box.value).toBe('x+1')
      expect(changed).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
      removeView()
    }
  })

  it('hide closes the keypad; tapping the box opens it again', async () => {
    renderWithKeypad(<Line />)
    tapBox(line())
    tap('hide keypad')
    await settle()
    expect(document.activeElement).not.toBe(line())
    expect(queryKeypad()).toBeNull()
    tapBox(line())
    expect(keypad()).toBeTruthy()
  })

  it('a tap that brings no click (an iPad keeps it for Paste and AutoFill) opens the keypad all the same', () => {
    vi.useFakeTimers()
    try {
      renderWithKeypad(<Line />)
      // The finger goes up over a box without the caret: its click is on the way, nothing happens yet or later.
      fireEvent.pointerUp(line())
      act(() => void vi.advanceTimersByTime(1000))
      expect(queryKeypad()).toBeNull()
      // The box has the caret, from the page, and no keypad.
      focusBox(line())
      expect(queryKeypad()).toBeNull()
      fireEvent.pointerUp(line())
      expect(queryKeypad()).toBeNull()
      act(() => void vi.advanceTimersByTime(300))
      expect(keypad()).toBeTruthy()
    } finally {
      vi.useRealTimers()
    }
  })

  it('a tap with a click opens it at once, and hiding it right after stays hidden', () => {
    vi.useFakeTimers()
    try {
      renderWithKeypad(<Line />)
      focusBox(line())
      fireEvent.pointerUp(line())
      fireEvent.click(line())
      expect(keypad()).toBeTruthy()
      tap('hide keypad')
      act(() => void vi.advanceTimersByTime(1000))
      expect(queryKeypad()).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('a tablet is turned while she writes: the box of the other layout keeps the keypad and her line', async () => {
    function Page({ wide }: { wide: boolean }) {
      const [value, setValue] = useState('')
      const box = <MathInput value={value} onChange={setValue} label="Next line" autoFocus />
      return wide ? <section>{box}</section> : <div>{box}</div>
    }
    const view = renderWithKeypad(<Page wide={false} />)
    tapBox(line())
    tap('4')
    const before = line()
    view.rerender(
      <>
        <MathKeypad />
        <Page wide />
      </>,
    )
    await settle()
    expect(line()).not.toBe(before)
    expect(document.activeElement).toBe(line())
    tap('5')
    expect(line().value).toBe('45')
    // Turned with the keypad down, it stays down.
    tap('hide keypad')
    view.rerender(
      <>
        <MathKeypad />
        <Page wide={false} />
      </>,
    )
    await settle()
    expect(queryKeypad()).toBeNull()
  })

  it('one keypad for every box: moving to another box swaps the context row', async () => {
    const ln = LOG_KEYS.find((k) => k.label === 'ln')!
    const deg: StripKey = { label: '°', insert: '°', caret: 0, name: 'degrees' }
    renderWithKeypad(
      <>
        <Box label="Log box" keys={[ln]} />
        <Box label="Angle box" keys={[deg]} />
      </>,
    )
    tapBox(screen.getByRole('textbox', { name: 'Log box' }))
    expect(within(keypad()).getByRole('button', { name: 'natural log' })).toBeTruthy()
    tapBox(screen.getByRole('textbox', { name: 'Angle box' }))
    await settle()
    expect(screen.getAllByRole('group', { name: 'Math keypad' })).toHaveLength(1)
    expect(within(keypad()).queryByRole('button', { name: 'natural log' })).toBeNull()
    tap('4')
    tap('5')
    tap('degrees')
    expect((screen.getByRole('textbox', { name: 'Angle box' }) as HTMLInputElement).value).toBe('45°')
    expect((screen.getByRole('textbox', { name: 'Log box' }) as HTMLInputElement).value).toBe('')
  })

  it('leaving the math boxes closes the keypad', async () => {
    renderWithKeypad(
      <>
        <Line />
        <button type="button">Elsewhere</button>
      </>,
    )
    tapBox(line())
    expect(keypad()).toBeTruthy()
    focusBox(screen.getByRole('button', { name: 'Elsewhere' }))
    await settle()
    expect(queryKeypad()).toBeNull()
  })

  it('a disabled box never opens the keypad', () => {
    renderWithKeypad(<Line disabled />)
    tapBox(line())
    expect(queryKeypad()).toBeNull()
    expect(line().getAttribute('inputmode')).toBe('text')
  })

  it('reserves room for the keypad and scrolls the box into view above it', async () => {
    const scrollBy = vi.fn()
    window.scrollBy = scrollBy as unknown as typeof window.scrollBy
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const rect = (top: number, bottom: number) => ({ top, bottom, height: bottom - top, left: 0, right: 360, width: 360, x: 0, y: top, toJSON: () => ({}) }) as DOMRect
      if (this.classList.contains('math-keypad')) return rect(468, 768)
      if (this.tagName === 'INPUT') return rect(600, 648)
      if (this.tagName === 'FORM') return rect(560, 700)
      return rect(0, 0)
    })
    renderWithKeypad(<Line />)
    tapBox(line())
    expect(document.documentElement.style.getPropertyValue('--keypad-h')).toBe('300px')
    // innerHeight 768 − keypad 300 − margin 8 = 460: the form's end (700) scrolls up to it.
    expect(scrollBy).toHaveBeenCalledWith({ top: 240, behavior: 'smooth' })
    tap('hide keypad')
    await settle()
    expect(document.documentElement.style.getPropertyValue('--keypad-h')).toBe('')
  })

  it('123: her box is brought into view again once the phone’s own keyboard is gone', () => {
    const move = installView()
    const scrollBy = vi.fn()
    window.scrollBy = scrollBy as unknown as typeof window.scrollBy
    vi.useFakeTimers()
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const rect = (top: number, bottom: number) => ({ top, bottom, height: bottom - top, left: 0, right: 360, width: 360, x: 0, y: top, toJSON: () => ({}) }) as DOMRect
      if (this.classList.contains('math-keypad')) return rect(468, 768)
      if (this.tagName === 'INPUT') return rect(600, 648)
      if (this.tagName === 'FORM') return rect(560, 700)
      return rect(0, 0)
    })
    try {
      renderWithKeypad(<Line />)
      tapBox(line())
      tap('abc keyboard')
      move({ height: window.innerHeight - 380 }, 'resize')
      act(() => void vi.advanceTimersByTime(200))
      scrollBy.mockClear()
      fireEvent.click(screen.getByRole('button', { name: 'show math keypad' }))
      // Not yet: what the phone's keyboard still leaves of the screen is no measure for the keypad.
      expect(scrollBy).not.toHaveBeenCalled()
      // Scrolling on an iPhone: a height that is the same but for some hundredths moves nothing.
      move({ height: window.innerHeight - 380.02 }, 'resize')
      act(() => void vi.advanceTimersByTime(200))
      expect(scrollBy).not.toHaveBeenCalled()
      move({ height: window.innerHeight }, 'resize')
      act(() => void vi.advanceTimersByTime(200))
      // As in the test above: the form's end (700) to 460.
      expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ top: 240, behavior: 'smooth' })
      // Later the height belongs to her browser (its bars come and go as she scrolls): the page stays where she is.
      scrollBy.mockClear()
      act(() => void vi.advanceTimersByTime(3000))
      move({ height: window.innerHeight - 60 }, 'resize')
      act(() => void vi.advanceTimersByTime(200))
      expect(scrollBy).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
      removeView()
    }
  })

  describe('the device is turned while she writes: an iPhone puts the page somewhere itself, and only later may the page scroll', () => {
    const scrollBy = vi.fn()
    let bottom = 0
    const wide = window.innerWidth
    const turn = (width: number) =>
      act(() => {
        window.innerWidth = width
        window.dispatchEvent(new Event('resize'))
      })
    beforeEach(() => {
      vi.useFakeTimers()
      window.scrollBy = scrollBy as unknown as typeof window.scrollBy
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        const rect = (top: number, end: number) => ({ top, bottom: end, height: end - top, left: 0, right: 360, width: 360, x: 0, y: top, toJSON: () => ({}) }) as DOMRect
        if (this.classList.contains('math-keypad')) return rect(468, 768)
        if (this.tagName === 'INPUT') return rect(bottom - 100, bottom - 52)
        if (this.tagName === 'FORM') return rect(bottom - 140, bottom)
        return rect(0, 0)
      })
      bottom = 400
      renderWithKeypad(<Line />)
      tapBox(line())
      scrollBy.mockClear()
    })
    afterEach(() => {
      window.innerWidth = wide
      vi.useRealTimers()
    })

    it('her box comes into view when the turn is over, however long that takes', () => {
      turn(wide + 300)
      expect(scrollBy).not.toHaveBeenCalled()
      // The phone has put the page elsewhere: the box is behind the keypad now, whose top is at 468.
      bottom = 700
      act(() => void vi.advanceTimersByTime(600))
      expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ top: 240, behavior: 'smooth' })
      // Not heard while it turned: said again.
      act(() => void vi.advanceTimersByTime(500))
      expect(scrollBy).toHaveBeenCalledTimes(2)
      bottom = 400
      act(() => void vi.advanceTimersByTime(3000))
      expect(scrollBy).toHaveBeenCalledTimes(2)
    })

    it('not once she has touched the screen, and not when only the height has changed (her browser’s bars)', () => {
      turn(wide + 300)
      bottom = 700
      fireEvent.pointerDown(document.body)
      act(() => void vi.advanceTimersByTime(3000))
      turn(wide + 300)
      act(() => void vi.advanceTimersByTime(3000))
      expect(scrollBy).not.toHaveBeenCalled()
    })
  })

  it('123 where no phone’s keyboard was open (a tablet with keys of its own): a moment later', () => {
    const scrollBy = vi.fn()
    window.scrollBy = scrollBy as unknown as typeof window.scrollBy
    vi.useFakeTimers()
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const rect = (top: number, bottom: number) => ({ top, bottom, height: bottom - top, left: 0, right: 360, width: 360, x: 0, y: top, toJSON: () => ({}) }) as DOMRect
      if (this.classList.contains('math-keypad')) return rect(468, 768)
      if (this.tagName === 'INPUT') return rect(600, 648)
      if (this.tagName === 'FORM') return rect(560, 700)
      return rect(0, 0)
    })
    try {
      renderWithKeypad(<Line />)
      tapBox(line())
      tap('abc keyboard')
      scrollBy.mockClear()
      fireEvent.click(screen.getByRole('button', { name: 'show math keypad' }))
      act(() => void vi.advanceTimersByTime(3000))
      expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ top: 240, behavior: 'smooth' })
    } finally {
      vi.useRealTimers()
    }
  })

  it('a keypad whose height is no whole number counts less, not more: what sits on it leaves no gap', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const height = this.classList.contains('math-keypad') ? 326.72 : 0
      return { top: 768 - height, bottom: 768, height, left: 0, right: 360, width: 360, x: 0, y: 0, toJSON: () => ({}) } as DOMRect
    })
    renderWithKeypad(<Line />)
    tapBox(line())
    expect(document.documentElement.style.getPropertyValue('--keypad-h')).toBe('326px')
  })

  it('a box under the work is kept above the composer docked on top of the keypad', () => {
    const scrollBy = vi.fn()
    window.scrollBy = scrollBy as unknown as typeof window.scrollBy
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const rect = (top: number, bottom: number) => ({ top, bottom, height: bottom - top, left: 0, right: 360, width: 360, x: 0, y: top, toJSON: () => ({}) }) as DOMRect
      if (this.classList.contains('math-keypad')) return rect(468, 768)
      if (this.hasAttribute('data-keypad-dock')) return rect(318, 468)
      if (this.getAttribute('aria-label') === 'Answer') return rect(400, 448)
      if (this.tagName === 'FORM' && this.querySelector('[aria-label="Answer"]')) return rect(380, 460)
      return rect(0, 0)
    })
    renderWithKeypad(
      <>
        <form>
          <Box label="Answer" />
          <button type="submit">Check the answer</button>
        </form>
        <Composer>
          <Line />
        </Composer>
      </>,
    )
    tapBox(screen.getByRole('textbox', { name: 'Answer' }))
    // Above the keypad (768 − 300 − 8 = 460) and above the 150 px composer docked on it: 310.
    expect(scrollBy).toHaveBeenCalledWith({ top: 150, behavior: 'smooth' })
  })

  it('the composer sits on top of the keypad, and a Check there scrolls to her newest line', async () => {
    const scrollTo = vi.fn()
    window.scrollTo = scrollTo as unknown as typeof window.scrollTo
    window.scrollBy = vi.fn() as unknown as typeof window.scrollBy
    Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 2000 })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const height = this.classList.contains('math-keypad') ? 300 : 0
      return { top: 768 - height, bottom: 768, height, left: 0, right: 360, width: 360, x: 0, y: 0, toJSON: () => ({}) } as DOMRect
    })
    const onSubmit = vi.fn()
    renderWithKeypad(
      <Composer>
        <Line onSubmit={onSubmit} />
      </Composer>,
    )
    expect(line().closest('[data-keypad-scroll="end"]')?.className).toContain('composer-sticky')
    tapBox(line())
    tap('check')
    expect(onSubmit).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith({ top: 2000 - window.innerHeight, behavior: 'smooth' }))
    delete (document.documentElement as { scrollHeight?: number }).scrollHeight
  })
})

/** Her last line ends at 700, the composer (100 px) stands on what is open at the bottom of a window 768 px tall. */
function placeWork(open: { keypad: number; bar: number }) {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const rect = (top: number, bottom: number) => ({ top, bottom, height: bottom - top, left: 0, right: 360, width: 360, x: 0, y: top, toJSON: () => ({}) }) as DOMRect
    if (this.classList.contains('math-keypad')) return rect(768 - open.keypad, 768)
    if (this.classList.contains('kp-abc-bar')) return rect(768 - open.bar, 768)
    if (this.hasAttribute('data-keypad-region')) return rect(300, 400)
    if (this.hasAttribute('data-work-line')) return rect(640, 700)
    return rect(0, 0)
  })
}

describe('a Check that is not the keypad’s: her newest line comes into view all the same', () => {
  const page = (
    <>
      <p data-work-line="">2x = 6</p>
      <Composer>
        <Line />
      </Composer>
    </>
  )

  it.each([
    ['the page’s own button, with the keypad open', false],
    ['Enter on the phone’s own keyboard', true],
  ])('%s', (_, abc) => {
    const scrollBy = vi.fn()
    window.scrollBy = scrollBy as unknown as typeof window.scrollBy
    placeWork({ keypad: 300, bar: 55 })
    vi.useFakeTimers()
    try {
      renderWithKeypad(page)
      tapBox(line())
      if (abc) tap('abc keyboard')
      act(() => void vi.advanceTimersByTime(1000))
      scrollBy.mockClear()
      // Both send the box's form: a browser does it for Enter in a box, too.
      if (abc) fireEvent.submit(line().form!)
      else fireEvent.click(within(line().form!).getByRole('button', { name: /Check/ }))
      act(() => void vi.advanceTimersByTime(300))
      // Down to 4 px above the composer.
      expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ top: 700 - (768 - (abc ? 55 : 300) - 100 - 4), behavior: 'smooth' })
    } finally {
      vi.useRealTimers()
    }
  })

  it('with the phone’s keyboard and our bar, too, the page keeps no band of its own under the composer', () => {
    renderWithKeypad(page)
    tapBox(line())
    expect(document.documentElement.hasAttribute('data-keypad-open')).toBe(true)
    tap('abc keyboard')
    expect(document.documentElement.hasAttribute('data-keypad-open')).toBe(true)
  })
})

describe('everywhere else nothing changes', () => {
  it('a fine pointer (mouse) keeps the phone keyboard mode, the strip, and no keypad', () => {
    installPointer(false)
    renderWithKeypad(<Line />)
    expect(line().getAttribute('inputmode')).toBe('text')
    expect(strip()).toBeTruthy()
    tapBox(line())
    expect(queryKeypad()).toBeNull()
  })

  it('no matchMedia at all (old browsers, tests) is a fine pointer', () => {
    removePointer()
    renderWithKeypad(<Line />)
    expect(line().getAttribute('inputmode')).toBe('text')
    expect(strip()).toBeTruthy()
  })

  it('without a keypad mounted, a touch screen keeps the keyboard and the strip', () => {
    render(<Line />)
    expect(line().getAttribute('inputmode')).toBe('text')
    expect(strip()).toBeTruthy()
  })

  it('a box that did not opt in stays an ordinary input', () => {
    renderWithKeypad(<MathTextInput aria-label="Words" value="" onChange={() => {}} />)
    const words = screen.getByRole('textbox', { name: 'Words' })
    expect(words.getAttribute('inputmode')).toBe('text')
    tapBox(words)
    expect(queryKeypad()).toBeNull()
  })
})

describe('the Settings switch', () => {
  function renderSettings() {
    return render(
      <MemoryRouter>
        <SettingsPage />
      </MemoryRouter>,
    )
  }

  it('on a touch screen: "Math keypad", on by default; off gives the keyboard and the strip back', () => {
    renderSettings()
    const sw = screen.getByRole('switch', { name: 'Math keypad' })
    expect(sw.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(sw)
    expect(useStore.getState().settings.mathKeypad).toBe(false)
    expect(sw.getAttribute('aria-checked')).toBe('false')

    renderWithKeypad(<Line />)
    expect(line().getAttribute('inputmode')).toBe('text')
    expect(strip()).toBeTruthy()
    tapBox(line())
    expect(queryKeypad()).toBeNull()

    act(() => {
      fireEvent.click(screen.getByRole('switch', { name: 'Math keypad' }))
    })
    expect(useStore.getState().settings.mathKeypad).toBe(true)
    expect(line().getAttribute('inputmode')).toBe('none')
    expect(strip()).toBeNull()
  })

  it('with a mouse there is no keypad, so no switch', () => {
    installPointer(false)
    renderSettings()
    expect(screen.queryByRole('switch', { name: 'Math keypad' })).toBeNull()
    expect(screen.getByRole('switch', { name: 'Test mode' })).toBeTruthy()
  })
})
