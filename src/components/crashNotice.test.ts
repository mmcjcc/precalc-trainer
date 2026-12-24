// @vitest-environment jsdom
/** Errors no error boundary sees (docs/progress/app-safety.md). */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ChunkError } from '@/lazyRetry'
import { resetStoreForTests, useStore } from '@/store'
import { QUIET_MS, installCrashNotice } from './crashNotice'

let stop = () => {}
beforeEach(() => {
  vi.useFakeTimers()
  resetStoreForTests()
  window.location.hash = '#/p/inequalities/ineq.linear/1'
  vi.spyOn(console, 'error').mockImplementation(() => {})
  stop = installCrashNotice()
})
afterEach(() => {
  stop()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const thrown = (error: unknown, filename = `${window.location.origin}/assets/app.js`) =>
  window.dispatchEvent(new ErrorEvent('error', { error, filename, message: 'x' }))
const rejected = (reason: unknown) => window.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason }))
const toasts = () => useStore.getState().toasts

it('a tap that fails: one calm word about it', () => {
  thrown(new Error('boom'))
  expect(toasts()).toMatchObject([{ message: 'That did not work.', detail: 'Your work so far is still here. Try again, or skip this problem.' }])
  expect(toasts()[0]!.tone).not.toBe('bad')
  rejected(new Error('boom'))
  expect(toasts()).toHaveLength(1)
  vi.advanceTimersByTime(QUIET_MS)
  rejected(new Error('boom'))
  expect(toasts()).toHaveLength(2)
})

it('on a page without a problem it does not talk about one', () => {
  window.location.hash = '#/progress'
  rejected(new Error('boom'))
  expect(toasts()[0]!.detail).not.toContain('problem')
})

it('says nothing about what is not hers', () => {
  thrown(null)
  thrown(undefined, '')
  thrown(new Error('an extension'), 'chrome-extension://abc/x.js')
  rejected(new ChunkError(new Error('gone')))
  rejected(new DOMException('stopped', 'AbortError'))
  rejected(undefined)
  document.head.appendChild(document.createElement('img')).dispatchEvent(new Event('error'))
  expect(toasts()).toEqual([])
})
