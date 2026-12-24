/**
 * Work that reaches the storage the wrong way round (docs/progress/app-safety.md): a tab that still runs the build from
 * before writes its unfolded log beside counters that hold it already, two tabs fold and finish in the same instant, a
 * slice is lost, a replace import does not fit. Every finished problem must count once, whatever is stored.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Browser, finished, oldBuildTab, solve, stepsIn, type Tab } from './testTabs'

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

const done = (tab: Tab) => finished(tab.state())
const counts = (tab: Tab) => ({ done: done(tab), steps: stepsIn(tab.state()) })
const size = () => [...web.data].reduce((n, [k, v]) => n + k.length + v.length, 0)
/** What a slice change without a record needs before the tab looks. */
const later = async (tab: Tab) => {
  await tab.deliver()
  await tab.run(() => vi.advanceTimersByTime(1000))
}

/** One problem a day for `days` days up to `end`, saved as the build from before did: no record, no marks. */
async function daily(days: number, end: number, skills = ['ineq.linear']): Promise<void> {
  const tab = await web.open('seed', { boot: false })
  for (let i = days - 1; i >= 0; i--) await solve(tab, end - i * DAY, { skill: skills[i % skills.length] })
  web.close('seed')
  web.data.delete('pct.sync')
}

describe('a tab that still runs the build from before', () => {
  it.each([3, 10])('finishes problems after a new tab folded %i days later: each counts once, now and after a new start', async (days) => {
    await daily(75, NOW)
    const old = oldBuildTab(web)
    const now = NOW + days * DAY
    vi.setSystemTime(now)
    const a = await web.open('a')
    expect(counts(a)).toEqual({ done: 75, steps: 150 })
    for (let i = 1; i <= 3; i++) {
      old.solve(now + i * 5 * MIN)
      await later(a)
      expect(counts(a)).toEqual({ done: 75 + i, steps: 150 + 2 * i })
    }
    expect(counts(await web.open('fresh'))).toEqual({ done: 78, steps: 156 })
    await a.show()
    expect(counts(a)).toEqual({ done: 78, steps: 156 })
  })

  it('the same when the new tab was closed before the old one wrote, and again when the window moves on', async () => {
    await daily(75, NOW, ['ineq.linear', 'trig.unit'])
    const old = oldBuildTab(web)
    vi.setSystemTime(NOW + 10 * DAY)
    await web.open('a')
    web.close('a')
    old.solve(NOW + 10 * DAY)
    vi.setSystemTime(NOW + 11 * DAY)
    const b = await web.open('b')
    expect(counts(b)).toEqual({ done: 76, steps: 152 })
    const cards = b.rewardsViewOf(b.state(), NOW + 11 * DAY).cards
    // The five of each type that were kept for the mastery window leave it now, and are folded a long time later.
    for (let i = 0; i < 6; i++) await solve(b, NOW + 11 * DAY + i * 2 * MIN, { skill: i % 2 ? 'trig.unit' : 'ineq.linear' })
    vi.setSystemTime(NOW + 65 * DAY)
    await b.run((s) => s.compactNow())
    expect(counts(b)).toEqual({ done: 82, steps: 164 })
    expect(counts(await web.open('c'))).toEqual({ done: 82, steps: 164 })
    expect(b.rewardsViewOf(b.state(), NOW + 11 * DAY).cards).toHaveLength(cards.length)
  })

  it('problems kept for the mastery window are not counted yet: they stay in the log', async () => {
    // A type she stopped long ago: its last five stay in the log however old.
    const seed = await web.open('seed', { boot: false })
    for (let i = 0; i < 8; i++) await solve(seed, NOW - 90 * DAY + i * DAY, { skill: 'geo.angles' })
    await solve(seed, NOW - DAY)
    web.close('seed')
    web.data.delete('pct.sync')
    const old = oldBuildTab(web)
    const a = await web.open('a')
    expect(finished({ events: a.state().events, weekly: {} })).toBe(6)
    old.solve(NOW)
    await later(a)
    expect(done(a)).toBe(10)
    expect(a.skillRing(a.state().events, 'geo.angles').level).toBe('mastered')
    const b = await web.open('b')
    expect(done(b)).toBe(10)
    expect(b.skillRing(b.state().events, 'geo.angles').level).toBe('mastered')
  })

  it('a monster is not counted twice either', async () => {
    const seed = await web.open('seed', { boot: false })
    for (let i = 70; i >= 0; i--) await solve(seed, NOW - i * DAY, i > 66 ? { pattern: 'no_sign_flip' } : {})
    web.close('seed')
    web.data.delete('pct.sync')
    const old = oldBuildTab(web)
    vi.setSystemTime(NOW + 9 * DAY)
    const a = await web.open('a')
    const before = a.rewardsViewOf(a.state(), NOW + 9 * DAY).cards
    old.solve(NOW + 9 * DAY)
    await later(a)
    expect(a.rewardsViewOf(a.state(), NOW + 9 * DAY).cards).toEqual(before)
    const b = await web.open('b')
    expect(b.rewardsViewOf(b.state(), NOW + 9 * DAY).cards).toEqual(before)
  })

  it('she acts in the new tab a moment after the old one finished a problem: nothing is written over', async () => {
    const seed = await web.open('seed', { boot: false })
    for (let i = 0; i < 5; i++) await solve(seed, NOW - 50 * MIN + i * 2 * MIN)
    web.close('seed')
    const old = oldBuildTab(web)
    const a = await web.open('a')
    old.solve(NOW - 5 * MIN)
    await a.deliver()
    await a.run((s) => s.recordDrillAnswer('d', true, 'legal', NOW))
    expect(done(a)).toBe(6)
    expect(finished({ events: web.get('pct.events') as never, weekly: {} })).toBe(6)
    // Even when the news of it has not come yet.
    old.solve(NOW - 3 * MIN)
    await a.run((s) => s.recordDrillAnswer('d', true, 'legal', NOW + 1))
    expect(done(a)).toBe(7)
  })
})

describe('a fold in one tab in the same instant as a write in another', () => {
  const KEYS = ['pct.events', 'pct.weekly', 'pct.rewards', 'pct.sync'] as const
  it('counts once in every mix of the two that can be stored', async () => {
    for (let mix = 0; mix < 16; mix++) {
      web = new Browser()
      vi.setSystemTime(NOW)
      await daily(70, NOW)
      const b = await web.open('b')
      vi.setSystemTime(NOW + 5 * DAY)
      const a = await web.open('a', { boot: false })
      await web.race(
        () => a.run(() => a.bootStore()),
        async () => {
          await solve(b, NOW + 5 * DAY)
          // Something in the rewards of its own too: then either tab's may stay.
          await b.run((s) => s.noteCatches(['no_sign_flip']))
        },
        (key) => {
          const i = KEYS.indexOf(key as never)
          return i >= 0 && mix & (1 << i) ? 'first' : 'second'
        },
      )
      const start = new Map(web.data)
      for (const t of [a, b, a, b]) await t.show()
      expect([counts(a), counts(b)], `mix ${mix}`).toEqual([
        { done: 71, steps: 142 },
        { done: 71, steps: 142 },
      ])
      // Nobody left to compare with: a new start reads the mix alone. What is there counts once.
      web.data = start
      web.close('a')
      web.close('b')
      const c = await web.open('c')
      expect(done(c), `mix ${mix} alone`).toBeLessThanOrEqual(71)
    }
  })
})

describe('the mark that tells a reset from work (meta.epoch)', () => {
  const lose: [string, (() => void)][] = [
    ['cut off', () => web.data.set('pct.meta', web.data.get('pct.meta')!.slice(0, -5))],
    ['gone', () => web.data.delete('pct.meta')],
    ['gone, and the record too', () => ['pct.meta', 'pct.sync'].forEach((k) => web.data.delete(k))],
    ['cut off, and the record too', () => ['pct.meta', 'pct.sync'].forEach((k) => web.data.set(k, '{"a'))],
  ]
  it.each(lose)('pct.meta is %s: work since then in a new tab stays', async (_what, damage) => {
    const a = await web.open('a')
    await solve(a, NOW - 60 * MIN)
    await a.run((s) => s.resetProgress())
    for (let i = 0; i < 5; i++) await solve(a, NOW - 50 * MIN + i * 2 * MIN)
    damage()
    const c = await web.open('c')
    for (let i = 0; i < 2; i++) await solve(c, NOW - 20 * MIN + i * 2 * MIN)
    expect(done(c)).toBe(7)
    await a.show()
    await c.show()
    expect([done(a), done(c)]).toEqual([7, 7])
    expect(done(await web.open('d'))).toBe(7)
    // A reset still wins, over a tab that slept through it with unsaved work from before as well.
    const xp = a.rewardsViewOf(a.state(), NOW).today.xp
    expect(xp).toBeGreaterThan(0)
    await a.run((s) => s.setSettings({ dailyGoal: 100 }))
    web.quota = size()
    await solve(c, NOW - 10 * MIN)
    web.quota = Infinity
    vi.setSystemTime(NOW + MIN)
    await a.run((s) => s.resetProgress())
    await c.show()
    expect([done(a), done(c)]).toEqual([0, 0])
  })

  it('a replace import that does not fit says so, and leaves what is stored and the other tab alone', async () => {
    const other = await new Browser().open('other')
    for (let i = 0; i < 40; i++) await solve(other, NOW - 3 * DAY + i * 2 * MIN)
    const file = await other.run((s) => s.exportJson())
    const a = await web.open('a')
    const c = await web.open('c')
    for (let i = 0; i < 5; i++) await solve(a, NOW - 50 * MIN + i * 2 * MIN)
    await c.show()
    web.quota = size() + 300
    for (let i = 0; i < 2; i++) await solve(c, NOW - 30 * MIN + i * 2 * MIN)
    expect(await a.run((s) => s.importJson(file, 'replace'))).toMatchObject({ ok: true, unsaved: true })
    await c.show()
    expect(done(c)).toBe(7)
    expect(done(await web.open('d'))).toBe(5)
    web.close('d')
    web.quota = Infinity
    // It fits now, and says nothing.
    const again = await a.run((s) => s.importJson(file, 'replace'))
    expect(again).toMatchObject({ ok: true })
    expect(again).not.toHaveProperty('unsaved')
  })

  it('what she finishes in another tab after a replace import that was saved late is kept', async () => {
    const a = await web.open('a')
    for (let i = 0; i < 5; i++) await solve(a, NOW - 50 * MIN + i * 2 * MIN)
    const file = await a.run((s) => s.exportJson())
    await solve(a, NOW - 30 * MIN)
    const c = await web.open('c')
    expect(done(c)).toBe(6)
    web.quota = 200
    await a.run((s) => s.importJson(file, 'replace'))
    web.quota = Infinity
    vi.setSystemTime(NOW + 10 * MIN)
    for (let i = 0; i < 2; i++) await solve(c, NOW + 5 * MIN + i * 2 * MIN)
    await a.run((s) => s.recordDrillAnswer('d', true, 'legal', NOW + 10 * MIN))
    await c.show()
    expect([done(a), done(c)]).toEqual([7, 7])
    expect(c.rewardsViewOf(c.state(), NOW).today.xp).toBe(a.rewardsViewOf(a.state(), NOW).today.xp)
  })
})

describe('a slice that a new tab could not read, while another tab still has it', () => {
  const damage: [string, (key: string) => void][] = [
    ['garbage', (k) => web.data.set(k, 'x{')],
    ['null', (k) => web.data.set(k, 'null')],
    ['a number', (k) => web.data.set(k, '7')],
    ['the wrong type', (k) => web.data.set(k, k === 'pct.studySets' ? '{}' : '[]')],
    ['cut off', (k) => web.data.set(k, web.data.get(k)!.slice(0, -4))],
    ['gone', (k) => web.data.delete(k)],
  ]
  it.each(damage)('%s: the study sets and the settings come back from the open tab', async (_what, hurt) => {
    const b = await web.open('b')
    await b.run((s) => s.createStudySet({ title: 'French', cards: [{ term: 'a', definition: 'b' }] }))
    await b.run((s) => s.createStudySet({ title: 'Cells' }))
    await b.run((s) => s.setSettings({ dailyGoal: 30 }))
    hurt('pct.studySets')
    hurt('pct.settings')
    const c = await web.open('c')
    await solve(c, NOW)
    await later(b)
    await later(c)
    const titles = (t: Tab) => t.state().studySets.map((s) => s.title).sort()
    for (const t of [b, c]) {
      expect(titles(t)).toEqual(['Cells', 'French'])
      expect(t.state().settings.dailyGoal).toBe(30)
    }
    expect((web.get('pct.studySets') as unknown[]).length).toBe(2)
    // A deletion after that is a deletion again.
    await c.run((s) => s.deleteStudySet(s.studySets.find((x) => x.title === 'Cells')!.id))
    await b.show()
    expect(titles(b)).toEqual(['French'])
    await c.show()
    expect(titles(c)).toEqual(['French'])
  })
})

describe('study sets', () => {
  it('one deleted in another tab stays deleted when the tab that made it had unsaved work', async () => {
    // The room left decides which of the problem's writes still fit.
    for (const room of [10, 60, 120, 250, 400, 600, 800, 1000, 1200]) {
      web = new Browser()
      const a = await web.open('a')
      const b = await web.open('b')
      await a.run((s) => s.createStudySet({ title: 'French' }))
      await a.run((s) => s.createStudySet({ title: 'Cells' }))
      web.quota = size() + room
      await solve(a, NOW - 10 * MIN)
      const unsaved = !a.state().storageOk
      web.quota = Infinity
      await b.show()
      await b.run((s) => s.deleteStudySet(s.studySets.find((x) => x.title === 'Cells')!.id))
      await a.show()
      await b.show()
      for (const t of [a, b]) expect(t.state().studySets.map((s) => s.title), `room for ${room}, unsaved: ${unsaved}`).toEqual(['French'])
      expect([done(a), done(b)]).toEqual([1, 1])
    }
  })

  it('the same when only the record of a write did not fit', async () => {
    const a = await web.open('a')
    const b = await web.open('b')
    await a.run((s) => s.createStudySet({ title: 'French' }))
    await a.run((s) => s.createStudySet({ title: 'Cells' }))
    const record = web.data.get('pct.sync')!
    await solve(a, NOW - 10 * MIN)
    web.data.set('pct.sync', record)
    await b.show()
    await b.run((s) => s.deleteStudySet(s.studySets.find((x) => x.title === 'Cells')!.id))
    await a.show()
    await b.show()
    for (const t of [a, b]) expect(t.state().studySets.map((s) => s.title)).toEqual(['French'])
    expect([done(a), done(b)]).toEqual([1, 1])
  })
})

describe('a clock or a time zone a day off', () => {
  const D = (n: number) => NOW + n * DAY
  /** Thirteen days in a row, the last one today. */
  async function thirteen(tab: Tab, last = 0): Promise<void> {
    for (let d = 12; d >= 0; d--) await solve(tab, D(last - d))
  }
  const shown = (tab: Tab, now: number) => tab.currentStreak(tab.state().streak, now)

  it('a day ahead for one problem: the run goes on', async () => {
    const a = await web.open('a')
    await thirteen(a)
    await solve(a, D(1))
    await solve(a, D(0) + 10 * MIN)
    expect(shown(a, D(0))).toBeGreaterThanOrEqual(13)
    await solve(a, D(1))
    expect(shown(a, D(1))).toBe(14)
    await solve(a, D(2))
    expect(shown(a, D(2))).toBe(15)
  })

  it('a day ahead before today was done: the run goes on', async () => {
    const a = await web.open('a')
    await thirteen(a, -1)
    await solve(a, D(1))
    expect(shown(a, D(0))).toBe(13)
    await solve(a, D(0))
    expect(shown(a, D(0))).toBe(14)
    await solve(a, D(1) + MIN)
    expect(shown(a, D(1))).toBe(15)
  })

  it('a day behind for one problem: the run goes on', async () => {
    const a = await web.open('a')
    await thirteen(a)
    await solve(a, D(-1) + 10 * MIN)
    expect(shown(a, D(-1))).toBe(13)
    await solve(a, D(0) + 10 * MIN)
    expect(shown(a, D(0))).toBe(13)
    await solve(a, D(1))
    expect(shown(a, D(1))).toBe(14)
  })

  it('90 days behind for one problem: the run is there as soon as the date is right', async () => {
    const a = await web.open('a')
    await thirteen(a)
    await solve(a, D(-90))
    expect(shown(a, D(0))).toBe(13)
    await solve(a, D(1))
    expect(shown(a, D(1))).toBe(14)
  })

  it('an old long run does not push out the one she was on', async () => {
    const a = await web.open('a')
    for (let d = 40; d >= 21; d--) await solve(a, D(-d))
    await thirteen(a)
    await solve(a, D(90))
    expect(shown(a, D(0))).toBe(13)
  })

  it('a backup merged into a device that once had a wrong date brings the run, and the next day goes on', async () => {
    const computer = await web.open('computer')
    for (let d = 11; d >= 0; d--) await solve(computer, D(-d))
    const phone = await new Browser().open('phone')
    const file = await computer.run((s) => s.exportJson())
    await phone.run((s) => s.importJson(file, 'merge'))
    await solve(computer, D(90))
    for (let d = 1; d <= 5; d++) await solve(phone, D(d))
    expect(shown(phone, D(5))).toBe(17)
    const late = await phone.run((s) => s.exportJson())
    vi.setSystemTime(D(5))
    await computer.run((s) => s.importJson(late, 'merge'))
    expect(shown(computer, D(5))).toBe(17)
    expect(done(computer)).toBe(18)
    vi.setSystemTime(D(6))
    await solve(computer, D(6))
    expect(shown(computer, D(6))).toBe(18)
  })

  it('90 days behind for one problem, then an old backup is merged: nothing counts twice', async () => {
    const a = await web.open('a', { boot: false })
    for (let i = 79; i >= 0; i--) await solve(a, NOW - i * DAY, { pattern: 'no_sign_flip' })
    const file = await a.run((s) => s.exportJson())
    await a.run(() => a.bootStore())
    expect(counts(a)).toEqual({ done: 80, steps: 160 })
    await solve(a, D(-90) + 7 * MIN)
    const want = { done: 81, steps: 162 }
    expect(counts(a)).toEqual(want)
    const card = () => a.rewardsViewOf(a.state(), NOW).cards[0]!
    expect(card().count).toBe(80)
    expect(await a.run((s) => s.importJson(file, 'merge'))).toMatchObject({ ok: true })
    expect(counts(a)).toEqual(want)
    expect(card().count).toBe(80)
    await a.run((s) => s.compactNow(NOW + DAY))
    expect(counts(a)).toEqual(want)
    const b = await web.open('b')
    expect(counts(b)).toEqual(want)
    expect(b.rewardsViewOf(b.state(), NOW).cards[0]!.count).toBe(80)
  })
})
