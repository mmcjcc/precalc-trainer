// @vitest-environment jsdom
/**
 * The tablet layout's work pane with the keypad docked under it is short (219 px on an iPad held sideways), and the answer's
 * card stands at the end of her work. What has to be in sight while she writes the next line: her newest line and the message
 * about her last try. This file places everything itself, one block under the other, because jsdom has no layout.
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { endOfWork } from './keypadDom'
import { resetKeypadForTests } from './keypadStore'
import { resetWindowSize, setWindowSize, WINDOWS } from './layoutTesting'
import { PageLayout } from './PageLayout'

const TOP = 24
const ROOM = 219
const LINE = 62
/** Between two cards of her work, and between a card's own parts (space-y-4). */
const GAP = 16

const pane = () => document.querySelector<HTMLElement>('[data-pane-scroll]')!
const blocks = () => [...pane().querySelectorAll('[data-h]')]
const sum = (list: Element[]) => list.reduce((n, b) => n + Number(b.getAttribute('data-h')), 0)
const isPane = (el: Element) => el.hasAttribute('data-pane-scroll')

function spanOf(el: Element): { top: number; bottom: number } {
  if (isPane(el)) return { top: TOP, bottom: TOP + ROOM }
  const all = blocks()
  const own = all.filter((b) => el.contains(b) || b.contains(el))
  if (own.length === 0) return { top: 0, bottom: 0 }
  const top = TOP - pane().scrollTop + sum(all.slice(0, all.indexOf(own[0]!)))
  return { top, bottom: top + sum(own) }
}

type WorkProps = { lines: number; message?: number; answer?: 'card' | 'in her work' | 'none'; note?: string; composer?: boolean }

function Work({ lines, message = 0, answer = 'card', note = '', composer = true }: WorkProps) {
  const form = (
    <form aria-label="Answer">
      <input aria-label="Answer box" data-h="250" />
      <p>{note}</p>
    </form>
  )
  return (
    <PageLayout
      problem={<h1>Solve</h1>}
      composer={
        composer && (
          <form data-keypad-region="" data-keypad-scroll="end" aria-label="Composer" onSubmit={(e) => e.preventDefault()}>
            <input aria-label="Next line" />
          </form>
        )
      }
    >
      <section>
        <h2 data-h="70">Your work</h2>
        <ol>
          {Array.from({ length: lines }, (_, i) => (
            <li key={i} data-work-line="" data-h={LINE}>
              line {i + 1}
            </li>
          ))}
        </ol>
        {message > 0 && (
          <p role="alert" data-h={message}>
            Not accepted
          </p>
        )}
        {answer === 'in her work' && (
          <>
            <hr data-h={GAP} />
            {form}
          </>
        )}
      </section>
      {answer === 'card' && (
        <>
          <hr data-h={GAP} />
          <section aria-label="Your answer">{form}</section>
        </>
      )}
    </PageLayout>
  )
}

const newest = () => spanOf([...document.querySelectorAll('[data-work-line]')].at(-1)!)
const inSight = (s: { top: number; bottom: number }) => s.top >= TOP && s.bottom <= TOP + ROOM
/** What changed in the pane is told to the page a moment later (MutationObserver). */
const settle = () => act(async () => {})
const scrollTo = (top: number) => {
  pane().scrollTop = top
  fireEvent.scroll(pane())
}
const end = () => pane().scrollHeight - pane().clientHeight

beforeEach(() => {
  resetKeypadForTests()
  setWindowSize(...WINDOWS.landscape)
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(function (this: Element) {
    return isPane(this) ? ROOM : 0
  })
  vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(function (this: Element) {
    return isPane(this) ? Math.max(ROOM, sum(blocks())) : 0
  })
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const { top, bottom } = this.closest('[data-pane-scroll]') ? spanOf(this) : { top: 0, bottom: 0 }
    return new DOMRect(0, top, 400, bottom - top)
  })
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  resetWindowSize()
  resetKeypadForTests()
})

describe('her newest line and the message about her last try are in sight over the composer', () => {
  it('as she comes, after a kept line, and after a wrong one', async () => {
    const { rerender } = render(<Work lines={3} />)
    expect(newest().bottom).toBe(TOP + ROOM - GAP + 8)
    rerender(<Work lines={5} />)
    await settle()
    expect(inSight(newest())).toBe(true)
    rerender(<Work lines={5} message={140} />)
    await settle()
    expect(inSight(newest())).toBe(true)
    expect(inSight(spanOf(screen.getByRole('alert')))).toBe(true)
  })

  it('a message too long for the pane: her line on top, then the message from its start', async () => {
    const { rerender } = render(<Work lines={3} />)
    rerender(<Work lines={3} message={300} />)
    await settle()
    expect(newest().top).toBe(TOP + 8)
  })

  it('an answer box in the same card as her lines, and no answer box at all', async () => {
    const { rerender } = render(<Work lines={4} message={120} answer="in her work" />)
    expect(inSight(newest())).toBe(true)
    expect(inSight(spanOf(screen.getByRole('alert')))).toBe(true)
    rerender(<Work lines={4} message={120} answer="none" />)
    await settle()
    expect(pane().scrollTop).toBe(end())
    expect(inSight(newest())).toBe(true)
  })

  it('a pane with room for all of it stands at its end', () => {
    render(<Work lines={1} answer="none" />)
    expect(endOfWork(pane())).toBe(0)
  })
})

describe('the pane does not run away from her', () => {
  it('at the answer’s card it stays there, also while its message grows', async () => {
    const { rerender } = render(<Work lines={3} />)
    scrollTo(end())
    rerender(<Work lines={3} note="Not yet." />)
    await settle()
    expect(pane().scrollTop).toBe(end())
  })

  it('scrolled up to read it stays, until she sends a line', async () => {
    const { rerender } = render(<Work lines={6} />)
    scrollTo(0)
    rerender(<Work lines={6} note="Something changed." />)
    await settle()
    expect(pane().scrollTop).toBe(0)
    fireEvent.submit(screen.getByRole('form', { name: 'Composer' }))
    rerender(<Work lines={6} message={100} />)
    await settle()
    expect(inSight(newest())).toBe(true)
    expect(inSight(spanOf(screen.getByRole('alert')))).toBe(true)
  })

  it('while she writes in the answer’s box, that box stays where it is', async () => {
    const { rerender } = render(<Work lines={3} />)
    const at = pane().scrollTop
    act(() => screen.getByLabelText<HTMLInputElement>('Answer box').focus())
    rerender(<Work lines={3} message={100} note="x = 1" />)
    await settle()
    expect(pane().scrollTop).toBe(at)
  })
})
