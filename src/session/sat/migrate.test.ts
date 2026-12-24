// @vitest-environment jsdom
/** Old SAT sets as lines of her history, and the Test mode an unfinished old set left on. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setSatGateForTests } from '@/content/sat/gate'
import type { ReviewSession } from '@/pages/review/session'
import { bootStore, resetStoreForTests, STORAGE_KEYS, useStore, type Ev } from '@/store'
import { migrateSat } from './migrate'

const NOW = new Date(2026, 11, 20, 12).getTime()
const DAY = 86_400_000
const s = () => useStore.getState()

beforeEach(() => {
  localStorage.clear()
  resetStoreForTests()
  setSatGateForTests(true)
})
afterEach(() => {
  setSatGateForTests(null)
  vi.restoreAllMocks()
})

function session(reviewId: string, topics: string[], done: number, more: Partial<ReviewSession> = {}): ReviewSession {
  return {
    version: 1,
    reviewId,
    seed: 4242,
    count: topics.length,
    timed: false,
    problems: topics.map((topicId, i) => ({ topicId, moduleId: 'factoring', templateId: 'fac.gcf', seed: i })),
    index: done,
    attemptIds: topics.map((_, i) => (i < done ? `${reviewId}-${i}` : null)),
    status: topics.map((_, i) => (i < done ? 'done' : 'pending')),
    ...more,
  }
}
const put = (x: ReviewSession) => localStorage.setItem(`pct.review.${x.reviewId}`, JSON.stringify(x))
const stored = (id: string) => JSON.parse(localStorage.getItem(`pct.review.${id}`) ?? 'null') as ReviewSession | null

function finished(attemptId: string, at: number, right: boolean): Ev[] {
  const base = { at, attemptId, skill: 'fac.gcf' }
  return [
    { t: 'final_answer', ...base, correct: right },
    { t: 'problem_done', ...base, moduleId: 'factoring', steps: 0, firstTryRate: right ? 1 : 0, hints: 0, revealed: 0, finalCorrect: right, mode: 'normal', secs: 60 },
  ]
}

const TOPICS = ['algebra:factoring', 'algebra:lines', 'advanced-math:quadratics', 'geometry-trig:circles']

describe('old sets', () => {
  it('a finished set becomes one line, by domain, and its key goes', () => {
    put(session('sat', TOPICS, 4))
    useStore.setState({ events: [0, 1, 2, 3].flatMap((i) => finished(`sat-${i}`, NOW - DAY + i, i !== 1)) })
    migrateSat()
    expect(s().satResults).toEqual([
      expect.objectContaining({
        id: 'earlier-4242',
        kind: 'earlier',
        endedAt: NOW - DAY + 3,
        modules: [expect.objectContaining({ asked: 4, right: 3, usedSecs: 240 })],
        earlier: [
          { domain: 'algebra', right: 1, finished: 2 },
          { domain: 'advanced-math', right: 1, finished: 1 },
          { domain: 'geometry-trig', right: 1, finished: 1 },
        ],
      }),
    ])
    expect(stored('sat')).toBeNull()
    const { satResults, events } = s()
    migrateSat()
    expect(s().satResults).toBe(satResults)
    expect(s().events).toBe(events)
  })

  it('a set of one domain, half done: only what she finished', () => {
    put(session('sat-geometry-trig', ['a', 'b', 'c'], 1))
    useStore.setState({ events: finished('sat-geometry-trig-0', NOW, true) })
    migrateSat()
    expect(s().satResults[0]!.earlier).toEqual([{ domain: 'geometry-trig', right: 1, finished: 1 }])
  })

  it('a problem whose events are gone is left out, never wrong; a set with none leaves no line', () => {
    put(session('sat', TOPICS, 4))
    useStore.setState({ events: finished('sat-2', NOW, true) })
    migrateSat()
    expect(s().satResults[0]!.modules[0]).toMatchObject({ asked: 1, right: 1 })
    put(session('sat-algebra', ['a', 'b'], 0))
    migrateSat()
    expect(s().satResults).toHaveLength(1)
    expect(stored('sat-algebra')).toBeNull()
  })

  it('reads events the start would fold away after it', () => {
    put(session('sat', TOPICS, 1))
    useStore.setState({ events: finished('sat-0', NOW - 90 * DAY, true) })
    // After a break the first start only notes that there is something to fold; the next day's start folds it.
    for (const start of [NOW, NOW + DAY]) {
      migrateSat()
      bootStore(start)
    }
    expect(s().events.some((e) => e.t === 'final_answer')).toBe(false)
    expect(s().satResults[0]!.modules[0]).toMatchObject({ asked: 1, right: 1 })
  })

  it('keeps the set when its line could not be saved', () => {
    put(session('sat', TOPICS, 1))
    useStore.setState({ events: finished('sat-0', NOW, true) })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    migrateSat()
    expect(stored('sat')).not.toBeNull()
  })

  it('stay as they are until the new SAT practice is live', () => {
    setSatGateForTests(false)
    put(session('sat', TOPICS, 4))
    useStore.setState({ events: finished('sat-0', NOW, true) })
    migrateSat()
    expect(stored('sat')).not.toBeNull()
    expect(s().satResults).toEqual([])
  })

  it('leaves the Unit 1 review and junk alone', () => {
    const unit1 = session('unit1', ['a'], 0)
    put(unit1)
    localStorage.setItem('pct.review.sat', '{broken')
    migrateSat()
    expect(stored('unit1')).toEqual(unit1)
    expect(localStorage.getItem('pct.review.sat')).toBe('{broken')
  })
})

describe('Test mode left on by an old set', () => {
  const toasts = () => s().toasts.map((t) => t.message)
  /** Half done, timed, and Test mode was off before it. */
  const stuck = (id: string) => session(id, ['a', 'b'], 1, { timed: true, testModeBefore: false })

  it.each(['unit1', 'sat', 'sat-algebra'])('%s: goes off, once; switching it on later stays hers', (id) => {
    setSatGateForTests(false)
    s().setSettings({ testMode: true })
    put(stuck(id))
    migrateSat()
    expect(s().settings.testMode).toBe(false)
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.settings)!).testMode).toBe(false)
    expect(stored(id)).toMatchObject({ index: 1, timed: true })
    expect(stored(id)).not.toHaveProperty('testModeBefore')
    expect(toasts()).toEqual([])
    s().setSettings({ testMode: true })
    migrateSat()
    expect(s().settings.testMode).toBe(true)
    expect(toasts()).toEqual([])
  })

  it('stays on when it was on before the set, and says so once', () => {
    s().setSettings({ testMode: true })
    put(session('unit1', ['a', 'b'], 1, { timed: true, testModeBefore: true }))
    migrateSat()
    migrateSat()
    expect(s().settings.testMode).toBe(true)
    expect(toasts()).toEqual(['Test mode is on: problems are timed and stay out of your mastery bars.'])
  })

  it('a finished set had put it back itself: hers since then stays', () => {
    s().setSettings({ testMode: true })
    put(session('unit1', ['a'], 1, { timed: true, testModeBefore: false }))
    migrateSat()
    expect(s().settings.testMode).toBe(true)
  })

  it('tries again at the next start when the setting could not be saved', () => {
    s().setSettings({ testMode: true })
    put(stuck('unit1'))
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    migrateSat()
    full.mockRestore()
    expect(stored('unit1')).toHaveProperty('testModeBefore', false)
  })
})
