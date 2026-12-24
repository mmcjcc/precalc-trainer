/**
 * One tab, and the ways its saved progress can go wrong (docs/progress/app-safety.md): a wrong clock (A5), an older
 * backup merged in (A6), and storage that is full, unreadable, or from another version (A7).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parseBackup } from './backup'
import { eventKey, joinStudySets, mergeProgress, mergeStreak } from './merge'
import { migrateState } from './migrations'
import { rescueText } from './rescue'
import type { StudySet } from './studySets'
import { Browser, finished, solve, type Tab } from './testTabs'
import { emptyRewards, type Ev } from './types'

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

const size = () => [...web.data].reduce((n, [k, v]) => n + k.length + v.length, 0)
const view = (tab: Tab, now: number) => tab.rewardsViewOf(tab.state(), now)
async function start(tab: Tab, now: number): Promise<void> {
  vi.setSystemTime(now)
  await tab.run(() => tab.bootStore(now))
}

describe('a wrong clock', () => {
  async function fiveDays(tab: Tab): Promise<void> {
    for (let d = 5; d >= 1; d--) for (let i = 0; i < 6; i++) await solve(tab, NOW - d * DAY + i * 2 * MIN)
  }

  it('one start with the clock 90 days ahead changes nothing: nothing is folded, and today still counts', async () => {
    const a = await web.open('a')
    await fiveDays(a)
    const events = a.state().events.length
    await start(a, NOW + 90 * DAY)
    expect(a.state().events).toHaveLength(events)
    await start(a, NOW)
    for (let i = 0; i < 3; i++) await solve(a, NOW + i * 2 * MIN)
    expect(view(a, NOW + 10 * MIN).today).toMatchObject({ met: true })
    expect(view(a, NOW + 10 * MIN).streak.days).toBe(6)
    expect(a.currentStreak(a.state().streak, NOW)).toBe(6)
  })

  it('settled 89 days ahead by an app from before this fix: the next problem counts, for the goal and the streak too', async () => {
    const a = await web.open('a')
    await fiveDays(a)
    // What the old build did in one start: everything folded and settled with the wrong date.
    await a.run((s) => s.compactNow(NOW + 90 * DAY))
    expect(a.state().rewards.foldedThrough).toBeGreaterThan(NOW)
    expect(a.state().rewards.settledThrough > a.dayKey(NOW)).toBe(true)
    const cards = view(a, NOW).cards
    for (let i = 0; i < 6; i++) await solve(a, NOW + i * 2 * MIN)
    const v = view(a, NOW + 20 * MIN)
    expect(v.today.xp).toBeGreaterThanOrEqual(100)
    expect(v.today.met).toBe(true)
    expect(v.streak.days).toBe(6)
    expect(v.cards).toEqual(cards)
    expect(finished(a.state())).toBe(36)
  })

  it('the problems kept for mastery do not squash a mistake a second time when the mark moves back', async () => {
    const a = await web.open('a')
    // A mistake, then one clean problem: one of the three that squash it.
    await solve(a, NOW - 5 * DAY, { pattern: 'no_sign_flip' })
    await solve(a, NOW - 4 * DAY)
    await a.run((s) => s.compactNow(NOW + 90 * DAY))
    await solve(a, NOW)
    expect(view(a, NOW + 5 * MIN).cards[0]).toMatchObject({ pattern: 'no_sign_flip', clean: 2, squashed: false })
    await start(a, NOW + 70 * DAY)
    await start(a, NOW + 71 * DAY)
    expect(view(a, NOW + 71 * DAY).cards[0]).toMatchObject({ clean: 2, squashed: false })
  })

  it('a real break of 70 days costs one day: the second start folds', async () => {
    const a = await web.open('a')
    await fiveDays(a)
    await start(a, NOW + 70 * DAY)
    expect(finished({ events: a.state().events, weekly: {} })).toBe(30)
    expect(a.state().meta.foldAfter).toBe(a.dayKey(NOW + 70 * DAY))
    await start(a, NOW + 70 * DAY + 60 * MIN)
    expect(finished({ events: a.state().events, weekly: {} })).toBe(30)
    await start(a, NOW + 71 * DAY)
    expect(finished({ events: a.state().events, weekly: {} })).toBe(5)
    expect(finished(a.state())).toBe(30)
    expect(a.state().meta.foldAfter).toBeUndefined()
  })

  it('the day streak goes on after a problem finished under a wrong date', async () => {
    const a = await web.open('a')
    await fiveDays(a)
    await solve(a, NOW + 90 * DAY)
    expect(a.currentStreak(a.state().streak, NOW)).toBe(5)
    await solve(a, NOW)
    expect(a.currentStreak(a.state().streak, NOW)).toBe(6)
    // A real gap still starts again.
    await solve(a, NOW + 3 * DAY)
    expect(a.state().streak).toMatchObject({ count: 1 })
  })
})

describe('merging an older backup', () => {
  async function old(tab: Tab, from: number, n: number): Promise<void> {
    for (let i = 0; i < n; i++) await solve(tab, from + i * 2 * MIN, { pattern: i === 0 ? 'no_sign_flip' : undefined })
  }
  const merge = (tab: Tab, text: string) => tab.run((s) => s.importJson(text, 'merge'))

  it('ten problems stay ten', async () => {
    const a = await web.open('a')
    await old(a, NOW - 70 * DAY, 10)
    const file = await a.run((s) => s.exportJson())
    await a.run((s) => s.compactNow(NOW))
    expect(finished(a.state())).toBe(10)
    expect(await merge(a, file)).toEqual({ ok: true, added: 0 })
    await a.run((s) => s.compactNow(NOW))
    expect(finished(a.state())).toBe(10)
  })

  it('ten, a backup, five more, then the fold: fifteen, however often the file is merged', async () => {
    const a = await web.open('a')
    await old(a, NOW - 70 * DAY, 10)
    const file = await a.run((s) => s.exportJson())
    await old(a, NOW - 65 * DAY, 5)
    await a.run((s) => s.compactNow(NOW))
    const before = a.state()
    for (let i = 0; i < 3; i++) {
      expect(await merge(a, file)).toEqual({ ok: true, added: 0 })
      await a.run((s) => s.compactNow(NOW))
      expect(finished(a.state())).toBe(15)
      expect(a.state().weekly).toEqual(before.weekly)
      expect(view(a, NOW).cards).toEqual(view({ ...a, state: () => before }, NOW).cards)
    }
  })

  it('a new phone takes everything, and keeps the mastery', async () => {
    const a = await web.open('a')
    await old(a, NOW - 70 * DAY, 10)
    await a.run((s) => s.compactNow(NOW))
    await old(a, NOW - DAY, 2)
    const file = await a.run((s) => s.exportJson())
    const phone = await new Browser().open('phone')
    expect((await merge(phone, file)).ok).toBe(true)
    await phone.run((s) => s.compactNow(NOW))
    expect(finished(phone.state())).toBe(12)
    expect(phone.skillRing(phone.state().events, 'ineq.linear')).toEqual(a.skillRing(a.state().events, 'ineq.linear'))
    expect(view(phone, NOW).cards).toEqual(view(a, NOW).cards)
    expect(view(phone, NOW).streak.days).toBe(view(a, NOW).streak.days)
  })

  it('a file from a device that folded more than this one: what it folded leaves this log too', async () => {
    const phone = await web.open('phone')
    await old(phone, NOW - 58 * DAY, 10)
    const early = await phone.run((s) => s.exportJson())
    const computer = await new Browser().open('computer')
    await merge(computer, early)
    // Four days on the phone folds; the computer, not opened since, merges its new backup.
    await phone.run((s) => s.compactNow(NOW + 4 * DAY))
    const late = await phone.run((s) => s.exportJson())
    vi.setSystemTime(NOW + 4 * DAY)
    await merge(computer, late)
    await computer.run((s) => s.compactNow(NOW + 5 * DAY))
    expect(finished(computer.state())).toBe(10)
    expect(view(computer, NOW).cards).toEqual(view(phone, NOW).cards)
  })

  it('an old type only the other device practised keeps its mastery here', async () => {
    const other = await new Browser().open('other')
    for (let i = 0; i < 6; i++) await solve(other, NOW - 80 * DAY + i * 2 * MIN, { skill: 'trig.unit' })
    const file = await other.run((s) => s.exportJson())
    const a = await web.open('a')
    await old(a, NOW - 70 * DAY, 10)
    await a.run((s) => s.compactNow(NOW))
    expect(await merge(a, file)).toMatchObject({ ok: true })
    expect(a.skillRing(a.state().events, 'trig.unit').level).toBe('mastered')
    await a.run((s) => s.compactNow(NOW))
    expect(finished(a.state())).toBe(16)
    expect(await merge(a, file)).toEqual({ ok: true, added: 0 })
  })
})

describe('storage', () => {
  it('full, then room again: saved again, and it says so both times', async () => {
    const a = await web.open('a')
    await solve(a, NOW - 50 * MIN)
    web.quota = size() + 20
    await solve(a, NOW - 40 * MIN)
    await solve(a, NOW - 30 * MIN)
    expect(a.state().storageOk).toBe(false)
    expect(a.state().toasts).toHaveLength(1)
    web.quota = Infinity
    await a.run((s) => s.recordDrillAnswer('d', true, 'legal', NOW))
    expect(a.state().storageOk).toBe(true)
    expect(a.state().toasts.at(-1)!.message).toBe('Saving works again.')
    expect(finished({ events: web.get('pct.events') as Ev[], weekly: {} })).toBe(3)
  })

  it('full: finished tutor threads and old scratch pads make room first, her open pad and thread stay', async () => {
    const a = await web.open('a')
    await a.run((s) => s.startAttempt({ problemId: 'm/t@1/1', moduleId: 'm', templateId: 't', skill: 't', seed: '1', difficulty: '', genVersion: 1 }))
    const open = a.state().attempt!.id
    web.data.set('pct.tutor.old', JSON.stringify({ turns: [], finished: true, pad: 'x'.repeat(200) }))
    web.data.set('pct.tutor.live', JSON.stringify({ turns: [] }))
    web.data.set('pct.scratch.old', JSON.stringify('y'.repeat(3000)))
    web.data.set(`pct.scratch.${open}`, JSON.stringify('z'))
    web.quota = size() + 20
    await a.run((s) => s.acceptStep({ text: 'x < 1' }))
    expect(a.state().storageOk).toBe(true)
    expect(web.data.has('pct.tutor.old')).toBe(false)
    for (let i = 0; i < 4; i++) await a.run((s) => s.acceptStep({ text: 'x < 1' }))
    expect(a.state().storageOk).toBe(true)
    expect(web.data.has('pct.scratch.old')).toBe(false)
    expect(web.data.has('pct.tutor.live')).toBe(true)
    expect(web.data.has(`pct.scratch.${open}`)).toBe(true)
  })

  it('a finish that cannot be saved keeps the open problem in storage, so a reload brings it back', async () => {
    const a = await web.open('a')
    await a.run((s) => {
      s.startAttempt({ problemId: 'm/t@1/1', moduleId: 'm', templateId: 't', skill: 't', seed: '1', difficulty: '', genVersion: 1 })
      s.acceptStep({ text: 'x < 1' })
    })
    web.quota = size()
    await a.run((s) => s.finishAttempt())
    expect(a.state().storageOk).toBe(false)
    const again = await web.open('a')
    expect(again.state().attempt?.steps).toHaveLength(1)
  })

  it('a log that was cut off: a copy is kept, the readable part goes on, and she is told', async () => {
    const a = await web.open('a')
    for (let i = 0; i < 3; i++) await solve(a, NOW - 50 * MIN + i * 2 * MIN)
    const cut = web.data.get('pct.events')!.slice(0, -20)
    web.data.set('pct.events', cut)
    const b = await web.open('b')
    expect(finished(b.state())).toBe(2)
    expect(web.data.get('pct.bad.events')).toBe(cut)
    expect(b.state().toasts[0]!.message).toBe('Part of your progress could not be read.')
    await solve(b, NOW)
    expect(finished({ events: web.get('pct.events') as Ev[], weekly: {} })).toBe(3)
    expect(web.data.get('pct.bad.events')).toBe(cut)
  })

  it('a slice that is not what it should be is kept aside too, even with hardly any room', async () => {
    const a = await web.open('a')
    await a.run((s) => s.createStudySet({ title: 'French' }))
    web.data.set('pct.studySets', `{"oops":"${'x'.repeat(500)}"}`)
    web.quota = size() + 40
    const b = await web.open('b')
    expect(b.state().studySets).toEqual([])
    expect(web.data.get('pct.bad.studySets')).toContain('oops')
    expect(b.state().toasts[0]!.message).toBe('The saved copy of your study sets could not be read.')
  })

  it('no room even for the copy: the unreadable slice stays where it is, and nothing is written over it', async () => {
    const a = await web.open('a')
    await solve(a, NOW - 50 * MIN)
    web.data.set('pct.events', `{${'x'.repeat(500)}`)
    web.quota = size() + 2
    const b = await web.open('b')
    await solve(b, NOW)
    expect(web.data.get('pct.events')).toBe(`{${'x'.repeat(500)}`)
    expect(b.state().storageOk).toBe(false)
  })

  it('progress saved by a newer version: read as well as it can be, never written, and handed out as it is', async () => {
    const a = await web.open('a')
    await solve(a, NOW - 50 * MIN)
    web.data.set('pct.meta', JSON.stringify({ schemaVersion: 2, createdAt: 'x' }))
    const before = new Map(web.data)
    const b = await web.open('b')
    expect(b.state().outdated).toBe(true)
    expect(finished(b.state())).toBe(1)
    await solve(b, NOW)
    expect(web.data).toEqual(before)
    const file = JSON.parse(await b.run((s) => s.exportJson())) as { schemaVersion: number; events: Ev[] }
    expect(file.schemaVersion).toBe(2)
    expect(finished({ events: file.events, weekly: {} })).toBe(1)
  })

  it('an older schema is brought up to date in storage; a step that fails leaves storage alone', async () => {
    const a = await web.open('a')
    await solve(a, NOW - 50 * MIN)
    web.data.set('pct.meta', JSON.stringify({ schemaVersion: 0, createdAt: 'x' }))
    const before = new Map(web.data)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.doMock('./migrations', () => ({
      migrateState: () => {
        throw new Error('boom')
      },
    }))
    const b = await web.open('b')
    vi.doUnmock('./migrations')
    expect(b.state().outdated).toBe(true)
    await solve(b, NOW)
    expect(web.data).toEqual(before)
    const c = await web.open('c')
    expect(c.state().outdated).toBe(false)
    expect(web.get('pct.meta')).toMatchObject({ schemaVersion: 1, createdAt: 'x' })
    expect(finished(c.state())).toBe(1)
    vi.restoreAllMocks()
  })

  it('counters and a streak with nonsense in them are read as far as they make sense', async () => {
    web.data.set('pct.weekly', JSON.stringify({ '2026-W01': { a: { done: 3, steps: 'x' }, b: null }, junk: 5 }))
    web.data.set('pct.streak', JSON.stringify({ count: 4 }))
    const a = await web.open('a')
    expect(finished(a.state())).toBe(3)
    expect(a.state().weekly['2026-W01']!.a).toMatchObject({ done: 3, steps: 0, patterns: {} })
    await solve(a, NOW)
    expect(a.currentStreak(a.state().streak, NOW)).toBe(1)
  })

  it('asks the browser to keep the data once, after the first finished problem', async () => {
    const persist = vi.fn(() => Promise.resolve(true))
    vi.stubGlobal('navigator', { storage: { persist } })
    const a = await web.open('a')
    expect(persist).not.toHaveBeenCalled()
    await solve(a, NOW - 50 * MIN)
    await solve(a, NOW - 40 * MIN)
    const b = await web.open('b')
    await solve(b, NOW - 30 * MIN)
    expect(persist).toHaveBeenCalledTimes(1)
  })

  it('"Copy my progress" is a backup, read straight from storage; what cannot be read goes along', async () => {
    const a = await web.open('a')
    await solve(a, NOW - 50 * MIN)
    await a.run((s) => s.createStudySet({ title: 'French' }))
    web.data.set('pct.settings', '{"calc')
    const text = rescueText(NOW)
    const parsed = parseBackup(text)
    if (!parsed.ok) throw new Error(parsed.error)
    expect(finished(parsed.backup)).toBe(1)
    expect(parsed.backup.studySets).toHaveLength(1)
    expect(text).toContain('unreadable')
  })
})

describe('the pieces', () => {
  it('migrations run in order, from the version saved to this one', () => {
    const steps = [
      { to: 3, run: (s: Record<string, unknown>) => ({ ...s, trail: `${String(s.trail)}3` }) },
      { to: 2, run: (s: Record<string, unknown>) => ({ ...s, trail: `${String(s.trail)}2` }) },
    ]
    expect(migrateState({ trail: '' }, 1, steps, 3).trail).toBe('23')
    expect(migrateState({ trail: '' }, 2, steps, 3).trail).toBe('3')
    expect(migrateState({ trail: '' }, 1, steps, 2).trail).toBe('2')
    const same = { a: 1 }
    expect(migrateState(same, 1)).toBe(same)
  })

  it('an event is the same event whatever its optional fields look like after a round trip', () => {
    const e: Ev = { t: 'step_rejected', at: 1, attemptId: 'a', skill: 's', stepIdx: 0, pattern: undefined }
    expect(eventKey(JSON.parse(JSON.stringify(e)) as Ev)).toBe(eventKey(e))
  })

  it('two real answers in the same millisecond stay two', () => {
    const e: Ev = { t: 'drill_answer', at: 5, skill: 'd', correct: true, kind: 'legal' }
    const side = { events: [e, { ...e }], weekly: {}, streak: { lastDay: '', count: 0 }, rewards: emptyRewards() }
    const m = mergeProgress(side, { ...side, events: [{ ...e }] }, { a: 60, b: 60 })
    expect(m.events).toBe(side.events)
    expect(m).toMatchObject({ added: 0 })
  })

  it('two runs of days that touch are one streak', () => {
    const run = (lastDay: string, count: number, before?: { lastDay: string; count: number }) => ({ lastDay, count, ...(before ? { before } : {}) })
    expect(mergeStreak(run('2026-10-14', 1), run('2026-10-13', 9))).toEqual(run('2026-10-14', 10))
    expect(mergeStreak(run('2026-10-14', 3), run('2026-10-13', 9))).toEqual(run('2026-10-14', 10))
    expect(mergeStreak(run('2026-10-14', 1), run('2026-10-12', 9))).toEqual(run('2026-10-14', 1, run('2026-10-12', 9)))
    expect(mergeStreak(run('2026-10-14', 2), run('2026-10-14', 5))).toEqual(run('2026-10-14', 5))
    expect(mergeStreak(run('', 0), run('2026-10-12', 9))).toEqual(run('2026-10-12', 9))
    // A day that has not come yet, on one side or on both: the run before it is the one she is on.
    const wrong = run('2027-01-12', 1, run('2026-10-12', 12))
    expect(mergeStreak(wrong, run('2026-10-14', 14))).toEqual(run('2026-10-14', 14, run('2027-01-12', 1)))
    expect(mergeStreak(run('2026-10-14', 2), wrong)).toEqual(run('2026-10-14', 14, run('2027-01-12', 1)))
    const same = run('2026-10-14', 3, run('2026-10-02', 9))
    expect(mergeStreak(same, { ...same })).toBe(same)
  })

  it('study sets of two tabs: deleted stays deleted unless it was changed since; the best time of the two', () => {
    const set = (id: string, updatedAt: number, bestMatchMs?: number): StudySet => ({
      id,
      title: id,
      cards: [],
      createdAt: 1,
      updatedAt,
      source: 'made',
      ...(bestMatchMs !== undefined ? { bestMatchMs } : {}),
    })
    const base = [set('a', 1), set('b', 1)]
    expect(joinStudySets(base, base, [base[1]!]).map((s) => s.id)).toEqual(['b'])
    expect(joinStudySets(base, [base[1]!], base).map((s) => s.id)).toEqual(['b'])
    expect(joinStudySets(base, [set('a', 5), base[1]!], [base[1]!]).map((s) => s.id)).toEqual(['b', 'a'])
    expect(joinStudySets(base, [...base, set('c', 1)], base).map((s) => s.id)).toEqual(['a', 'b', 'c'])
    expect(joinStudySets(base, [set('a', 9, 5000)], [set('a', 4, 3000)])[0]).toMatchObject({ updatedAt: 9, bestMatchMs: 3000 })
  })
})
