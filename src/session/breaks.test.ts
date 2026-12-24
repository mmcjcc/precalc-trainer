import { afterEach, describe, expect, it, vi } from 'vitest'
import { hasResultsBreak, registerResultsBreak, resultsNotice, runResultsBreak } from './breaks'

let unregister: (() => void) | null = null
const WORDS = 'A short ad plays first.'

afterEach(() => {
  unregister?.()
  unregister = null
})

describe('the break after the results of a set', () => {
  it('with nothing registered (this repo shows no ads) says nothing and goes at once', () => {
    expect(hasResultsBreak()).toBe(false)
    expect(resultsNotice({ timed: false })).toBeNull()
    const go = vi.fn()
    runResultsBreak(go, { timed: false })
    expect(go).toHaveBeenCalledTimes(1)
  })

  it('a registered break is told about the set, says what comes, and decides when she goes on; she goes once', () => {
    let close: (() => void) | null = null
    const run = vi.fn((go: () => void) => {
      close = go
    })
    const notice = vi.fn(({ timed }: { timed: boolean }) => (timed ? null : WORDS))
    unregister = registerResultsBreak({ notice, run })
    expect(resultsNotice({ timed: true })).toBeNull()
    expect(resultsNotice({ timed: false })).toBe(WORDS)
    const go = vi.fn()
    runResultsBreak(go, { timed: false })
    expect(run).toHaveBeenCalledTimes(1)
    expect(run).toHaveBeenCalledWith(expect.any(Function), { timed: false })
    expect(go).not.toHaveBeenCalled()
    close!()
    close!()
    expect(go).toHaveBeenCalledTimes(1)
  })

  it('a break that throws says nothing and holds nobody up, before or after she went on', () => {
    unregister = registerResultsBreak({
      notice: () => {
        throw new Error('no idea')
      },
      run: () => {
        throw new Error('no ad today')
      },
    })
    expect(resultsNotice({ timed: false })).toBeNull()
    const go = vi.fn()
    expect(() => runResultsBreak(go, { timed: false })).not.toThrow()
    expect(go).toHaveBeenCalledTimes(1)
    unregister = registerResultsBreak({
      notice: () => WORDS,
      run: (then) => {
        then()
        throw new Error('late failure')
      },
    })
    const again = vi.fn()
    runResultsBreak(again, { timed: false })
    expect(again).toHaveBeenCalledTimes(1)
  })

  it('removing the break puts the default back; removing an older one keeps the newer', () => {
    const first = { notice: () => 'first', run: vi.fn() }
    const second = { notice: () => 'second', run: vi.fn((go: () => void) => go()) }
    const removeFirst = registerResultsBreak(first)
    unregister = registerResultsBreak(second)
    removeFirst()
    expect(resultsNotice({ timed: false })).toBe('second')
    unregister()
    expect(resultsNotice({ timed: false })).toBeNull()
  })
})
