// @vitest-environment jsdom
/** The ways out of her results, with and without something the store app puts after them (session/breaks.ts). */
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { registerResultsBreak } from '@/session/breaks'
import { DoneButton, DoneLink } from './Leave'

const AD = 'A short ad plays first.'
let unregister = () => {}
/** The ad: she goes on when `close` runs. */
let close = () => {}
const run = vi.fn((go: () => void) => void (close = go))

afterEach(() => {
  unregister()
  run.mockClear()
  vi.useRealTimers()
})

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>
}
const where = () => screen.getByTestId('where').textContent
const link = (offered: boolean) =>
  render(
    <MemoryRouter initialEntries={['/p/x']}>
      <DoneLink to="/" offered={offered} className="">
        Done for today
      </DoneLink>
      <Where />
    </MemoryRouter>,
  )

describe('Done', () => {
  it('with no break it just goes, and says nothing', () => {
    const go = vi.fn()
    const { container } = render(<DoneButton onDone={go} />)
    expect(container.textContent).toBe('Done')
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(go).toHaveBeenCalledTimes(1)
  })

  it('says what comes first as soon as something would, and goes on once it is over', () => {
    vi.useFakeTimers()
    let loaded = false
    unregister = registerResultsBreak({ notice: ({ timed }) => (loaded && !timed ? AD : null), run })
    const go = vi.fn()
    render(<DoneButton onDone={go} />)
    expect(screen.queryByText(AD)).toBeNull()
    loaded = true
    act(() => void vi.advanceTimersByTime(1000))
    const done = screen.getByRole('button', { name: 'Done', description: AD })
    fireEvent.click(done)
    fireEvent.click(done)
    expect(run).toHaveBeenCalledTimes(1)
    expect(go).not.toHaveBeenCalled()
    close()
    expect(go).toHaveBeenCalledTimes(1)
  })

  it('an ad that finished loading after the last look does not come: she was not told', () => {
    let loaded = false
    unregister = registerResultsBreak({ notice: () => (loaded ? AD : null), run })
    const go = vi.fn()
    render(<DoneButton onDone={go} />)
    loaded = true
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(run).not.toHaveBeenCalled()
    expect(go).toHaveBeenCalledTimes(1)
  })
})

describe('Done for today', () => {
  it('is a plain link without a break, and inside a set', () => {
    link(true)
    fireEvent.click(screen.getByRole('link', { name: 'Done for today' }))
    expect(where()).toBe('/')
  })

  it('inside a set there is no break: the set has its own end', () => {
    unregister = registerResultsBreak({ notice: () => AD, run })
    link(false)
    expect(screen.queryByText(AD)).toBeNull()
    fireEvent.click(screen.getByRole('link', { name: 'Done for today' }))
    expect(run).not.toHaveBeenCalled()
    expect(where()).toBe('/')
  })

  it('after a single problem the announced break comes, then Home', () => {
    unregister = registerResultsBreak({ notice: () => AD, run })
    link(true)
    fireEvent.click(screen.getByRole('link', { name: 'Done for today', description: AD }))
    expect(run).toHaveBeenCalledTimes(1)
    expect(where()).toBe('/p/x')
    act(() => close())
    expect(where()).toBe('/')
  })
})
