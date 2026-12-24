// @vitest-environment jsdom
/** Loading lessons: once, together, and what a failure leaves behind. The packs are stand-ins; content/boot.test.ts has the real ones. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { FORGET_AFTER_MS, RELOADED_FOR_KEY, RETRY_AFTER_MS } from '@/lazyRetry'
import { goesWithout, loadContent, loadOrGoWithout, loadProblems, problemsLoaded, resetContentLoadsForTests } from './loadContent'

const importPart = vi.hoisted(() => vi.fn<(part: string) => Promise<unknown>>())
vi.mock('@/content/packs', () => ({
  importPart,
  contentLoaded: () => false,
  // 'both' is a module that a lesson adds to.
  partsOf: (id: string) => ({ algebra: ['math'], angles: ['geometry'], both: ['math', 'lesson:extra'] })[id] ?? [],
}))

const importFlowFile = vi.hoisted(() => vi.fn<(file: string) => Promise<void>>())
vi.mock('@/problem/flowFiles', () => ({
  importFlowFile,
  flowFileHere: () => false,
  flowFilesOf: (id: string) => ({ algebra: ['LineFlow'], angles: ['GeometryFlow'], both: ['LineFlow', 'PartsFlow'] })[id] ?? [],
}))

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  resetContentLoadsForTests()
  importPart.mockReset().mockResolvedValue({})
  importFlowFile.mockReset().mockResolvedValue()
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const parts = () => importPart.mock.calls.map(([p]) => p)
const failed = async (p: Promise<unknown>) => {
  const outcome = p.then(() => 'loaded', () => 'failed')
  await vi.advanceTimersByTimeAsync(RETRY_AFTER_MS)
  return outcome
}

it('asks for each part once, and gives the same promise for the same list', async () => {
  const one = loadContent(['algebra', 'angles'])
  expect(loadContent(['angles', 'algebra', 'retired'])).toBe(one)
  expect(loadContent(['algebra'])).toBe(loadContent(['algebra']))
  await loadContent(['both'])
  await one
  expect(parts()).toEqual(['geometry', 'math', 'lesson:extra'])
})

it('for a problem: the lesson and the screen it is worked on, asked for together', async () => {
  const one = loadProblems(['both'])
  // Nothing has arrived yet, and all of it is on its way.
  expect(parts()).toEqual(['lesson:extra', 'math'])
  expect(importFlowFile.mock.calls.map(([file]) => file)).toEqual(['LineFlow', 'PartsFlow'])
  expect(loadProblems(['both', 'retired'])).toBe(one)
  await one
  // The lesson alone is not enough to show a problem.
  expect(problemsLoaded('algebra')).toBe(false)
  // A screen that does not arrive is told like a lesson that does not.
  importFlowFile.mockRejectedValue(new Error('gone'))
  const angles = loadProblems(['angles'])
  const outcome = angles.catch((e: { part?: string }) => e.part)
  await vi.advanceTimersByTimeAsync(RETRY_AFTER_MS)
  expect(await outcome).toBe('content:flow:GeometryFlow')
})

it('keeps a failure long enough to be shown, and loads again on the next visit', async () => {
  importPart.mockRejectedValue(new Error('gone'))
  const first = loadContent(['algebra', 'angles'])
  expect(await failed(first)).toBe('failed')
  expect(parts()).toHaveLength(4) // each part tried twice
  // The screen renders again right away: a new promise here would load for ever and never show the failure.
  expect(loadContent(['algebra', 'angles'])).toBe(first)
  importPart.mockResolvedValue({})
  await vi.advanceTimersByTimeAsync(FORGET_AFTER_MS + 1)
  await loadContent(['algebra', 'angles'])
})

it('a failure while loading ahead is not held against the screen that needs it later', async () => {
  importPart.mockRejectedValue(new Error('offline'))
  expect(await failed(loadContent(['algebra'], { ahead: true }))).toBe('failed')
  importPart.mockResolvedValue({})
  await loadContent(['algebra'])
})

it('a screen that joins a part loading ahead sees its failure', async () => {
  importPart.mockRejectedValue(new Error('offline'))
  const ahead = loadContent(['algebra'], { ahead: true })
  const hers = loadContent(['algebra'])
  expect(hers).toBe(ahead)
  expect(await failed(hers)).toBe('failed')
  expect(loadContent(['algebra'])).toBe(hers)
})

it('the lesson of her other problem: a reload may bring it, so the first failure is the error screen’s', async () => {
  sessionStorage.clear()
  importPart.mockRejectedValue(new Error('gone'))
  const first = loadOrGoWithout('algebra')
  expect(loadOrGoWithout('algebra')).toBe(first)
  expect(await failed(first)).toBe('failed')
  expect(goesWithout('algebra')).toBe(false)
  // After that reload it is gone still: the app goes on without it.
  sessionStorage.setItem(RELOADED_FOR_KEY, JSON.stringify(['content:math']))
  await vi.advanceTimersByTimeAsync(FORGET_AFTER_MS + 1)
  expect(await failed(loadOrGoWithout('algebra'))).toBe('loaded')
  expect(goesWithout('algebra')).toBe(true)
})

it('the lesson of her other problem, without a connection: no reload can help, so the app goes on', async () => {
  sessionStorage.clear()
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
  importPart.mockRejectedValue(new Error('offline'))
  expect(await failed(loadOrGoWithout('algebra'))).toBe('loaded')
  expect(goesWithout('algebra')).toBe(true)
})
