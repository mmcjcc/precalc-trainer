// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { LINE_GAP, revealAboveKeypad, shownSpan } from './keypadDom'
import { removeView } from './keypadTesting'

const SHOWN = 498
const BAR = 58
const real = { scrollTo: window.scrollTo, scrollBy: window.scrollBy, rect: document.documentElement.getBoundingClientRect }

/**
 * A phone with its own keyboard open: a window of 874 px, 200 px down a long page, and a screen that shows 498 px of it.
 * Everything has its place on the page. Apple's browser counts from the shown part, in its scroll commands as well, and
 * moves that part down the window first. Chrome counts from the window and scrolls the window; the shown part stays
 * where it is in there (here 74 px down). Measured in both on 2026-12-26 (iOS 26.5, Chrome 133).
 */
function phone(browser: 'iPhone' | 'Chrome') {
  const apple = browser === 'iPhone'
  let windowTop = 200
  let inWindow = apple ? 0 : 74
  const moves: number[] = []
  const shown = () => windowTop + inWindow
  const from = () => (apple ? shown() : windowTop)
  const goTo = (top: number) => {
    moves.push(top - from())
    if (apple) inWindow = top - windowTop
    else windowTop = top
  }
  const place = (el: Element, top: number, bottom: number) => {
    el.getBoundingClientRect = () => ({ top: top - from(), bottom: bottom - from(), height: bottom - top, left: 0, right: 402, width: 402, x: 0, y: top - from(), toJSON: () => ({}) }) as DOMRect
  }
  place(document.documentElement, 0, 2400)
  Object.defineProperty(window, 'visualViewport', {
    configurable: true,
    value: {
      height: SHOWN,
      scale: 1,
      get offsetTop() {
        return inWindow
      },
      get pageTop() {
        return shown()
      },
    },
  })
  window.scrollTo = ((to: ScrollToOptions) => goTo(to.top ?? 0)) as typeof window.scrollTo
  window.scrollBy = ((by: ScrollToOptions) => goTo(from() + (by.top ?? 0))) as typeof window.scrollBy
  return { place, moves, shown }
}

afterEach(() => {
  document.body.innerHTML = ''
  document.documentElement.getBoundingClientRect = real.rect
  window.scrollTo = real.scrollTo
  window.scrollBy = real.scrollBy
  removeView()
})

describe('the strip with the problem at the top of a phone', () => {
  const { innerHeight } = window
  /** A part's card in a window this high, 188 px of it under the keypad. Where the box stands after the scroll. */
  function boxTop(windowHeight: number, problemScreen: boolean): number {
    window.innerHeight = windowHeight
    document.body.innerHTML = `${problemScreen ? '<div class="problem-card"></div>' : ''}<section><form><input id="box" /><button>Check</button></form></section>`
    let y = 0
    const place = (el: Element, top: number, bottom: number) => {
      el.getBoundingClientRect = () => ({ top: top - y, bottom: bottom - y, height: bottom - top }) as DOMRect
    }
    window.scrollBy = ((by: ScrollToOptions) => (y += by.top ?? 0)) as typeof window.scrollBy
    place(document.querySelector('section')!, 400, 620)
    place(document.querySelector('form')!, 460, 600)
    const box = document.getElementById('box') as HTMLInputElement
    place(box, 470, 518)
    revealAboveKeypad(box, 188, 'open')
    return box.getBoundingClientRect().top
  }
  afterEach(() => {
    window.innerHeight = innerHeight
  })

  it('sideways, box and Check do not fit under it: the box stands right above the keypad, the question over it in sight', () => {
    expect(boxTop(350, true)).toBe(350 - 188 - 8 - 48)
  })

  it('no strip on a page without a problem: box and Check, from the top', () => {
    expect(boxTop(350, false)).toBe(350 - 188 - 8 - 130)
  })

  it('upright the whole card fits under it', () => {
    expect(boxTop(700, true)).toBe(700 - 188 - 8 - 150)
  })
})

describe.each(['iPhone', 'Chrome'] as const)("a phone's own keyboard is open (%s)", (browser) => {
  it('her last line of work comes to stand right above the composer, and stays there', () => {
    document.body.innerHTML = `
      <div data-work-line=""></div>
      <div data-keypad-region="" data-keypad-scroll="end" data-keypad-dock=""><form><input id="box" /></form></div>`
    const { place, moves, shown } = phone(browser)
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
    const { place, moves, shown } = phone(browser)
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

  it('sideways the shown part is hardly higher than the box: it stands in there, not half under the bar', () => {
    document.body.innerHTML = '<div class="problem-card"></div><section><form><input id="box" /></form></section>'
    const { place, moves, shown } = phone(browser)
    // 113 px of the page show, as measured on an Android phone.
    Object.defineProperty(window.visualViewport, 'height', { value: 113 })
    place(document.querySelector('section')!, 700, 1000)
    place(document.querySelector('form')!, 760, 940)
    const box = document.getElementById('box') as HTMLInputElement
    place(box, 780, 828)
    revealAboveKeypad(box, 49, 'open')
    expect(shown()).toBeLessThanOrEqual(780)
    expect(shown() + 113 - 49).toBeGreaterThanOrEqual(828)
    expect(moves).toHaveLength(1)
  })

  it('knows which part of the page is on the screen', () => {
    const { place, shown } = phone(browser)
    window.scrollBy({ top: 60 })
    const el = document.body.appendChild(document.createElement('div'))
    place(el, shown(), shown() + SHOWN)
    const r = el.getBoundingClientRect()
    expect(shownSpan()).toEqual({ top: r.top, bottom: r.bottom })
  })
})
