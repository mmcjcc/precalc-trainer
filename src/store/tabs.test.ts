/**
 * Two tabs of the app on one device (docs/progress/app-safety.md A4, and what A5 to A7 mean for two tabs). The first
 * test is the reproduction from the plan: seven problems done in two tabs, two of them kept.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SatResult } from './satResults'
import { Browser, finished, solve, type Tab } from './testTabs'
import type { Ev } from './types'

const DAY = 86_400_000
const MIN = 60_000
const NOW = new Date(2026, 9, 14, 17).getTime()

let web: Browser
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: NOW })
  web = new Browser()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const storedEvents = () => (web.get('pct.events') as Ev[] | undefined) ?? []
const storedDone = () => storedEvents().filter((e) => e.t === 'problem_done').length
const doneIn = (tab: Tab) => finished(tab.state())

/** Events go back and forth until nobody writes any more; returns how many rounds it took. */
async function untilQuiet(...tabs: Tab[]): Promise<number> {
  for (let round = 1; round <= 10; round++) {
    const before = web.writes
    for (const t of tabs) await t.deliver()
    if (web.writes === before) return round
  }
  throw new Error('the tabs keep answering each other')
}

describe('two tabs', () => {
  it('seven problems in two tabs are seven problems, even when no storage event arrives', async () => {
    const a = await web.open('a')
    const b = await web.open('b')
    await solve(a, NOW - 50 * MIN)
    for (let i = 0; i < 5; i++) await solve(b, NOW - 40 * MIN + i * 2 * MIN)
    expect(storedDone()).toBe(6)
    await solve(a, NOW - 10 * MIN)
    expect(storedDone()).toBe(7)
    expect(doneIn(a)).toBe(7)
    await b.show()
    expect(doneIn(b)).toBe(7)
    expect(b.rewardsViewOf(b.state(), NOW).today.xp).toBe(a.rewardsViewOf(a.state(), NOW).today.xp)
  })

  it('a storage event brings the other tab up to date, and the two do not answer each other', async () => {
    const a = await web.open('a')
    const b = await web.open('b')
    await untilQuiet(a, b)
    await solve(a, NOW - 50 * MIN, { pattern: 'no_sign_flip' })
    const writes = web.writes
    await b.deliver()
    expect(doneIn(b)).toBe(1)
    expect(web.writes).toBe(writes)
    await untilQuiet(a, b)
    expect(web.writes).toBe(writes)
  })

  it('settings changed in one tab reach the other, and are not written back by it', async () => {
    const a = await web.open('a')
    const b = await web.open('b')
    await a.run((s) => s.setSettings({ calculator: 'nspire' }))
    await b.run((s) => s.setSettings({ dailyGoal: 100 }))
    expect(web.get('pct.settings')).toMatchObject({ calculator: 'nspire', dailyGoal: 100 })
    await a.deliver()
    expect(a.state().settings).toMatchObject({ calculator: 'nspire', dailyGoal: 100 })
  })

  it('a timed review in one tab does not make the other tab timed', async () => {
    const a = await web.open('a')
    const b = await web.open('b')
    await untilQuiet(a, b)
    await a.run((s) => s.setSettings({ testMode: true, calculator: 'nspire' }))
    await untilQuiet(a, b)
    expect(b.state().settings).toMatchObject({ testMode: false, calculator: 'nspire' })
    await solve(b, NOW - 5 * MIN)
    await untilQuiet(a, b)
    expect(a.state().settings.testMode).toBe(true)
  })

  it('an answer to "which property?" given in one tab is one line in both', async () => {
    const a = await web.open('a')
    const b = await web.open('b')
    await a.run((s) => {
      s.startAttempt({ problemId: 'm/t@1/1', moduleId: 'm', templateId: 't', skill: 't', seed: '1', difficulty: '', genVersion: 1 })
      s.acceptStep({ text: 'x < 1' })
    })
    await b.deliver()
    await a.run((s) => s.answerProperty(0, 'correct'))
    await b.deliver()
    expect(b.state().events).toHaveLength(1)
    expect(b.state().events[0]).toMatchObject({ t: 'step_accepted', property: 'correct' })
  })
})

describe('deletions do not come back', () => {
  it('a reset in one tab empties the other, and closes its problem', async () => {
    const a = await web.open('a')
    const b = await web.open('b')
    await solve(a, NOW - 50 * MIN)
    await b.run((s) => {
      s.startAttempt({ problemId: 'm/t@1/1', moduleId: 'm', templateId: 't', skill: 't', seed: '1', difficulty: '', genVersion: 1 })
      s.acceptStep({ text: 'x < 1' })
    })
    const open = b.state().attempt!.id
    await a.run((s) => s.resetProgress())
    await b.deliver()
    expect(b.state().events).toEqual([])
    expect(b.state().attempt).toBeNull()
    expect(b.state().closedElsewhere).toEqual({ attemptId: open, why: 'reset' })
    await solve(b, NOW - 5 * MIN)
    expect(storedDone()).toBe(1)
    await a.deliver()
    expect(doneIn(a)).toBe(1)
  })

  it('a reset wins over a tab that slept through it and still has unsaved work from before', async () => {
    const a = await web.open('a')
    const b = await web.open('b')
    await solve(a, NOW - 50 * MIN)
    await b.show()
    web.quota = [...web.data].reduce((n, [k, v]) => n + k.length + v.length, 0)
    await solve(b, NOW - 40 * MIN)
    expect(b.state().storageOk).toBe(false)
    web.quota = Infinity
    await a.run((s) => s.resetProgress())
    await b.show()
    expect(doneIn(b)).toBe(0)
    expect(storedDone()).toBe(0)
  })

  it('a replace import in one tab is what both have', async () => {
    const a = await web.open('a')
    const b = await web.open('b')
    await solve(a, NOW - 50 * MIN)
    const one = await a.run((s) => s.exportJson())
    await solve(a, NOW - 45 * MIN)
    await b.deliver()
    expect(doneIn(b)).toBe(2)
    await a.run((s) => s.importJson(one, 'replace'))
    await solve(b, NOW - 30 * MIN)
    expect(storedDone()).toBe(2)
    expect(storedEvents().filter((e) => e.t === 'problem_done').map((e) => e.at)).toEqual([NOW - 49 * MIN, NOW - 29 * MIN])
  })

  it('a deleted study set stays deleted; one made in the other tab at the same time is kept', async () => {
    const a = await web.open('a')
    const b = await web.open('b')
    await a.run((s) => s.createStudySet({ title: 'French' }))
    await b.deliver()
    await b.run((s) => s.createStudySet({ title: 'Cells' }))
    const french = a.state().studySets[0]!.id
    await a.run((s) => s.deleteStudySet(french))
    await b.run((s) => s.recordStudyMatch(french, 4000))
    expect(b.state().studySets.map((s) => s.title)).toEqual(['Cells'])
    expect((web.get('pct.studySets') as { title: string }[]).map((s) => s.title)).toEqual(['Cells'])
  })
})

describe('SAT results', () => {
  const run = (id: string, endedAt: number): SatResult => ({
    v: 1,
    id,
    kind: 'quick',
    mode: 'practice',
    startedAt: endedAt - 5 * MIN,
    endedAt,
    pauses: 0,
    awaySecs: 0,
    seenBefore: 0,
    modules: [{ section: 'math', stage: 0, limitSecs: null, usedSecs: 300, asked: 10, right: 7, blank: 0 }],
  })
  const idsIn = (tab: Tab) => tab.state().satResults.map((r) => r.id)
  const storedIds = () => (web.get('pct.satResults') as SatResult[]).map((r) => r.id)

  it('a run finished in each of two tabs: both tabs and the device have both', async () => {
    const a = await web.open('a')
    const b = await web.open('b')
    await a.run((s) => s.addSatResult(run('one', NOW - 30 * MIN)))
    await b.run((s) => s.addSatResult(run('two', NOW - 20 * MIN)))
    await untilQuiet(a, b)
    expect(idsIn(a)).toEqual(['one', 'two'])
    expect(idsIn(b)).toEqual(['one', 'two'])
    expect(storedIds()).toEqual(['one', 'two'])
  })

  it('a reset wins over a tab with unsaved runs from before', async () => {
    const a = await web.open('a')
    const b = await web.open('b')
    await a.run((s) => s.addSatResult(run('old', NOW - 60 * MIN)))
    await b.show()
    web.quota = [...web.data].reduce((n, [k, v]) => n + k.length + v.length, 0)
    await b.run((s) => s.addSatResult(run('unsaved', NOW - 50 * MIN)))
    expect(b.state().storageOk).toBe(false)
    expect(storedIds()).toEqual(['old'])
    web.quota = Infinity
    await a.run((s) => s.resetProgress())
    await b.show()
    await untilQuiet(a, b)
    for (const ids of [idsIn(a), idsIn(b), storedIds()]) expect(ids).toEqual([])
  })

  it('a run finished in the instant of a reset in the other tab stays, and the old ones do not', async () => {
    const a = await web.open('a')
    const b = await web.open('b')
    await a.run((s) => s.addSatResult(run('old', NOW - 60 * MIN)))
    await untilQuiet(a, b)
    await web.race(
      () => a.run((s) => s.resetProgress()),
      () => b.run((s) => s.addSatResult(run('new', NOW + 1))),
      () => 'first',
    )
    await a.show()
    await b.show()
    await untilQuiet(a, b)
    for (const ids of [idsIn(a), idsIn(b), storedIds()]) expect(ids).toEqual(['new'])
  })

  it('a list that was cut off: the readable part goes on, she is told, and a tab that has it whole puts it back', async () => {
    const a = await web.open('a')
    for (const [id, ago] of [['one', 30], ['two', 20]] as const) await a.run((s) => s.addSatResult(run(id, NOW - ago * MIN)))
    const cut = web.data.get('pct.satResults')!.slice(0, -30)
    web.data.set('pct.satResults', cut)
    const b = await web.open('b')
    expect(idsIn(b)).toEqual(['one'])
    expect(b.state().toasts[0]!.message).toBe('Part of your exam practice results could not be read.')
    expect(web.data.get('pct.bad.satResults')).toBe(cut)
    await b.run((s) => s.addSatResult(run('three', NOW)))
    await a.show()
    await untilQuiet(a, b)
    for (const ids of [idsIn(a), idsIn(b), storedIds()]) expect(ids).toEqual(['one', 'two', 'three'])
  })
})

describe('one tab compacts while the other works', () => {
  it('old problems are folded once, whichever tab did them', async () => {
    const old = await web.open('a', { boot: false })
    for (let i = 0; i < 9; i++) await solve(old, NOW - 58 * DAY + i * 2 * MIN)
    await solve(old, NOW - DAY)
    const b = await web.open('b')
    expect(doneIn(b)).toBe(10)
    // Four days on, a third tab starts and folds; b has the old log in memory, saw nothing, and goes on working.
    vi.setSystemTime(NOW + 4 * DAY)
    const c = await web.open('c')
    // Nine old ones and yesterday's: the last five stay in the log.
    expect(c.state().events.filter((e) => e.t === 'problem_done')).toHaveLength(5)
    web.dropEvents()
    await solve(b, NOW + 4 * DAY - 5 * MIN)
    expect(doneIn(b)).toBe(11)
    expect(b.state().weekly).toEqual(c.state().weekly)
    await b.run(() => b.bootStore())
    await c.show()
    expect(doneIn(c)).toBe(11)
    const ids = c.state().events.map((e) => JSON.stringify(e))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('two tabs that compact in the same instant count everything once', async () => {
    const a = await web.open('a', { boot: false })
    for (let i = 0; i < 9; i++) await solve(a, NOW - 58 * DAY + i * 2 * MIN, { pattern: 'no_sign_flip' })
    await solve(a, NOW - DAY)
    const b = await web.open('b')
    for (const mixed of [0, 1, 2, 3]) {
      const start = new Map(web.data)
      vi.setSystemTime(NOW + 4 * DAY)
      const keys = ['pct.events', 'pct.weekly', 'pct.rewards', 'pct.sync']
      await web.race(
        () => a.run(() => a.bootStore()),
        () => b.run(() => b.bootStore()),
        (key) => ((keys.indexOf(key) + mixed) % 2 === 0 ? 'first' : 'second'),
      )
      await a.show()
      await b.show()
      await a.show()
      expect(doneIn(a), `mix ${mixed}`).toBe(10)
      expect(doneIn(b), `mix ${mixed}`).toBe(10)
      expect(finished({ events: storedEvents(), weekly: web.get('pct.weekly') as never })).toBe(10)
      vi.setSystemTime(NOW)
      web.data = start
      await a.run(() => a.useStore.persist.rehydrate())
      await b.run(() => b.useStore.persist.rehydrate())
    }
  })
})

describe('the open problem', () => {
  const start = (tab: Tab, seed: string) =>
    tab.run((s) => s.startAttempt({ problemId: `m/t@1/${seed}`, moduleId: 'm', templateId: 't', skill: 't', seed, difficulty: '', genVersion: 1 }))

  it('the same problem open in two tabs is finished and counted once', async () => {
    const a = await web.open('a')
    await start(a, '1')
    await a.run((s) => s.acceptStep({ text: 'x < 1' }))
    const b = await web.open('b')
    expect(b.state().attempt?.steps).toHaveLength(1)
    await a.run((s) => s.acceptStep({ text: 'x < 2' }))
    await b.deliver()
    expect(b.state().attempt?.steps).toHaveLength(2)
    const id = a.state().attempt!.id
    await a.run((s) => s.finishAttempt())
    // b was asleep: it only learns when she taps there.
    expect(await b.run((s) => s.finishAttempt())).toBeNull()
    expect(b.state().closedElsewhere).toEqual({ attemptId: id, why: 'finished' })
    expect(storedDone()).toBe(1)
    expect(web.get('pct.attempt.current')).toBeUndefined()
  })

  it('a different problem in another tab: both can be finished, and the tab is told', async () => {
    const a = await web.open('a')
    const b = await web.open('b')
    await start(a, '1')
    await start(b, '2')
    await a.deliver()
    expect(a.state().attempt?.seed).toBe('1')
    expect(a.state().otherAttemptId).toBe(b.state().attempt!.id)
    // Neither writes over the other until she works there.
    await untilQuiet(a, b)
    expect(web.get('pct.attempt.current')).toMatchObject({ seed: '2' })
    await a.run((s) => s.finishAttempt())
    await b.run((s) => s.finishAttempt())
    expect(storedDone()).toBe(2)
  })

  it('an open problem whose place was emptied by the other tab is saved again', async () => {
    const a = await web.open('a')
    const b = await web.open('b')
    await start(a, '1')
    await a.run((s) => s.acceptStep({ text: 'x < 1' }))
    await start(b, '2')
    await a.deliver()
    await b.run((s) => s.finishAttempt())
    await a.deliver()
    expect(web.get('pct.attempt.current')).toMatchObject({ seed: '1' })
  })

  it('a finished problem is not offered again when an old copy of it was stored last', async () => {
    const a = await web.open('a')
    await start(a, '1')
    const copy = web.data.get('pct.attempt.current')!
    await a.run((s) => s.finishAttempt())
    web.data.set('pct.attempt.current', copy)
    const b = await web.open('b')
    expect(b.state().attempt).toBeNull()
  })
})

describe('writes that do not go through, or go wrong', () => {
  const size = () => [...web.data].reduce((n, [k, v]) => n + k.length + v.length, 0)

  it('full disk: what is stored stays whole, both tabs go on, and with room again everything is there', async () => {
    const a = await web.open('a')
    const b = await web.open('b')
    await solve(a, NOW - 50 * MIN)
    await b.deliver()
    const before = web.data.get('pct.events')
    web.quota = size() + 10
    await solve(a, NOW - 40 * MIN)
    await solve(b, NOW - 30 * MIN)
    await a.run((s) => s.createStudySet({ title: 'French' }))
    expect(a.state().storageOk).toBe(false)
    expect(web.data.get('pct.events')).toBe(before)
    expect(web.get('pct.streak')).toEqual({ lastDay: '2026-10-14', count: 1 })
    web.quota = Infinity
    await b.run((s) => s.recordDrillAnswer('d', true, 'legal', NOW))
    expect(b.state().storageOk).toBe(true)
    await a.run((s) => s.recordDrillAnswer('d', true, 'legal', NOW + 1))
    expect(a.state().storageOk).toBe(true)
    expect(storedDone()).toBe(3)
    expect(storedEvents().filter((e) => e.t === 'drill_answer')).toHaveLength(2)
    await b.show()
    expect(doneIn(b)).toBe(3)
    expect(b.state().studySets).toHaveLength(1)
  })

  it('a problem open in both tabs and finished in each while neither could save counts once', async () => {
    const a = await web.open('a')
    await a.run((s) => s.startAttempt({ problemId: 'm/t@1/1', moduleId: 'm', templateId: 't', skill: 't', seed: '1', difficulty: '', genVersion: 1 }))
    const b = await web.open('b')
    web.quota = size()
    await a.run((s) => s.finishAttempt({ now: NOW }))
    await b.run((s) => s.finishAttempt({ now: NOW + MIN }))
    expect([a.state().storageOk, b.state().storageOk]).toEqual([false, false])
    web.quota = Infinity
    for (const t of [a, b, a, b]) await t.run((s) => s.setSettings({ calculator: 'nspire' }))
    expect(storedDone()).toBe(1)
    expect([doneIn(a), doneIn(b)]).toEqual([1, 1])
  })

  it('two tabs write in the same instant: whatever mix of the two is stored, nothing is lost', async () => {
    for (const mix of ['first', 'second', 'events', 'sync'] as const) {
      web = new Browser()
      const a = await web.open('a')
      const b = await web.open('b')
      await solve(a, NOW - 50 * MIN)
      await b.deliver()
      await web.race(
        async () => {
          await solve(a, NOW - 40 * MIN)
          await a.run((s) => s.createStudySet({ title: 'French' }))
        },
        async () => {
          await solve(b, NOW - 39 * MIN, { pattern: 'no_sign_flip' })
          await b.run((s) => s.createStudySet({ title: 'Cells' }))
        },
        (key) => (mix === 'first' || mix === 'second' ? mix : key === `pct.${mix}` ? 'first' : 'second'),
      )
      await a.show()
      await b.show()
      await a.show()
      await b.show()
      for (const t of [a, b]) {
        expect(doneIn(t), mix).toBe(3)
        expect(t.state().studySets.map((s) => s.title).sort(), mix).toEqual(['Cells', 'French'])
      }
      expect(storedDone(), mix).toBe(3)
    }
  })

  it('a tab with an older build of the app writes its own log over: this tab puts its work back', async () => {
    const a = await web.open('a')
    await solve(a, NOW - 50 * MIN)
    const theirs = storedEvents()
    await solve(a, NOW - 40 * MIN)
    await a.run((s) => s.createStudySet({ title: 'French' }))
    const extra: Ev = { t: 'drill_answer', at: NOW - MIN, skill: 'd', correct: true, kind: 'legal' }
    web.foreignWrite('pct.events', JSON.stringify([...theirs, extra]))
    await a.deliver()
    await a.run(() => vi.advanceTimersByTime(1000))
    expect(storedDone()).toBe(2)
    expect(storedEvents().filter((e) => e.t === 'drill_answer')).toHaveLength(1)
    expect(a.state().studySets).toHaveLength(1)
  })

  it('site data cleared while a tab is open: the tab saves it all again', async () => {
    const a = await web.open('a')
    await solve(a, NOW - 50 * MIN)
    web.data.clear()
    await a.show()
    expect(storedDone()).toBe(1)
    expect(web.get('pct.settings')).toBeTruthy()
  })

  it('a newer build in the other tab: this one stops writing and says so, and touches nothing', async () => {
    const a = await web.open('a')
    await solve(a, NOW - 50 * MIN)
    web.foreignWrite('pct.meta', JSON.stringify({ schemaVersion: 2, createdAt: 'x' }))
    web.foreignWrite('pct.events', JSON.stringify({ changed: 'shape' }))
    web.foreignWrite('pct.sync', JSON.stringify({ seen: {}, prints: {} }))
    const before = new Map(web.data)
    await a.deliver()
    expect(a.state().outdated).toBe(true)
    await solve(a, NOW - 20 * MIN)
    await a.run((s) => s.setSettings({ calculator: 'nspire' }))
    expect(web.data).toEqual(before)
    expect(await a.run((s) => s.importJson('{}', 'merge'))).toMatchObject({ ok: false })
  })
})

describe('the clock jumps while two tabs are open', () => {
  it('ahead and back: XP, the goal, the streak and the counts go on in both', async () => {
    const a = await web.open('a')
    for (let d = 5; d >= 1; d--) for (let i = 0; i < 3; i++) await solve(a, NOW - d * DAY + i * 2 * MIN)
    const b = await web.open('b')
    // Two starts on two wrong days: the second one folds.
    vi.setSystemTime(NOW + 90 * DAY)
    await b.run(() => b.bootStore())
    await solve(b, NOW + 90 * DAY)
    vi.setSystemTime(NOW + 91 * DAY)
    await b.run(() => b.bootStore())
    expect(b.state().rewards.foldedThrough).toBeGreaterThan(NOW)
    // Right again. Tab a slept through all of it.
    vi.setSystemTime(NOW)
    web.dropEvents()
    await solve(a, NOW - 10 * MIN)
    await solve(a, NOW - 5 * MIN)
    await b.show()
    await solve(b, NOW)
    for (const t of [a, b]) {
      await t.show()
      const view = t.rewardsViewOf(t.state(), NOW)
      expect(view.today.xp).toBeGreaterThan(60)
      expect(view.today.met).toBe(true)
      expect(view.streak.days).toBe(6)
      expect(doneIn(t)).toBe(19)
      expect(t.currentStreak(t.state().streak, NOW)).toBe(6)
    }
  })
})
