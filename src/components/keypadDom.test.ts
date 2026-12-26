// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { LINE_GAP, revealAboveKeypad, shownSpan } from './keypadDom'
import { removeView } from './keypadTesting'

const WINDOW_TOP = 200
const SHOWN = 498
const BAR = 58
const real = { scrollTo: window.scrollTo, scrollBy: window.scrollBy, rect: document.documentElement.getBoundingClientRect }

/**
 * A phone with its own keyboard open: a window of 874 px, 200 px down a long page, and a screen that shows 498 px of it.
 * Everything has its place on the page; `from` says what the browser counts from, Apple's from the shown part.
 */
function phone(from: 'the shown part' | 'the window') {
  let shown = WINDOW_TOP
  const moves: number[] = []
  const origin = () => (from === 'the window' ? WINDOW_TOP : shown)
  const place = (el: Element, top: number, bottom: number) => {
    el.getBoundingClientRect = () => ({ top: top - origin(), bottom: bottom - origin(), height: bottom - top, left: 0, right: 402, width: 402, x: 0, y: top - origin(), toJSON: () => ({}) }) as DOMRect
  }
  place(document.documentElement, 0, 2400)
  Object.defineProperty(window, 'visualViewport', {
    configurable: true,
    value: {
      height: SHOWN,
      scale: 1,
      get offsetTop() {
        return shown - WINDOW_TOP
      },
      get pageTop() {
        return shown
      },
    },
  })
  const goTo = (top: number) => {
    shown = top
    moves.push(top)
  }
  window.scrollTo = ((to: ScrollToOptions) => goTo(to.top ?? 0)) as typeof window.scrollTo
  window.scrollBy = ((by: ScrollToOptions) => goTo(origin() + (by.top ?? 0))) as typeof window.scrollBy
  return { place, moves, shown: () => shown }
}

afterEach(() => {
  document.body.innerHTML = ''
  document.documentElement.getBoundingClientRect = real.rect
  window.scrollTo = real.scrollTo
  window.scrollBy = real.scrollBy
  removeView()
})

describe.each(['the shown part', 'the window'] as const)("a phone's own keyboard is open, and places count from %s", (from) => {
  it('her last line of work comes to stand right above the composer, and stays there', () => {
    document.body.innerHTML = `
      <div data-work-line=""></div>
      <div data-keypad-region="" data-keypad-scroll="end" data-keypad-dock=""><form><input id="box" /></form></div>`
    const { place, moves, shown } = phone(from)
    const lineEnd = 700
    const composer = 150
    place(document.querySelector('[data-work-line]')!, lineEnd - 40, lineEnd)
    place(document.querySelector('[data-keypad-region]')!, 900, 900 + composer)
    const box = document.getElementById('box') as HTMLInputElement
    revealAboveKeypad(box, BAR, 'open')
    expect(shown() + SHOWN - BAR - composer - LINE_GAP).toBe(lineEnd)
    // The keyboard tells the page several times that it has come. Nothing moves any more.
    for (let i = 0; i < 4; i++) revealAboveKeypad(box, BAR, 'open')
    expect(moves).toHaveLength(1)
  })

  it('an answer box under the work comes into view once, too', () => {
    document.body.innerHTML = '<section><form><input id="box" /></form></section>'
    const { place, moves, shown } = phone(from)
    place(document.querySelector('section')!, 760, 900)
    place(document.querySelector('form')!, 800, 880)
    const box = document.getElementById('box') as HTMLInputElement
    place(box, 810, 858)
    revealAboveKeypad(box, BAR, 'open')
    expect(shown() + SHOWN - BAR).toBeGreaterThanOrEqual(900)
    expect(shown()).toBeLessThanOrEqual(760)
    for (let i = 0; i < 4; i++) revealAboveKeypad(box, BAR, 'open')
    expect(moves).toHaveLength(1)
  })

  it('knows which part of the page is on the screen', () => {
    const { place } = phone(from)
    window.scrollTo({ top: 260 })
    const el = document.body.appendChild(document.createElement('div'))
    place(el, 260, 260 + SHOWN)
    const r = el.getBoundingClientRect()
    expect(shownSpan()).toEqual({ top: r.top, bottom: r.bottom })
  })
})
