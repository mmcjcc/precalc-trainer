// @vitest-environment jsdom
/** A test from its start to its result: the clock and every way time can go wrong, hand-ins, the break, extra time. */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadSatItems } from '@/content/sat/registry'
import { dayKey, resetStoreForTests, rewardsViewOf, useStore } from '@/store'
import { hide, show, startClock, tick, type Clocked, type Moment } from './clock'
import {
  addAway,
  addWork,
  checkedCount,
  clearRun,
  endedEarly,
  finishRun,
  isRun,
  loadRun,
  logChecked,
  markChecked,
  nextQuestion,
  resultOf,
  runPosition,
  SAT_RUN_KEY,
  saveNewRun,
  saveRun,
  setAnswer,
  settleRun,
  slotAt,
  slotItem,
  timeLeft,
  timeUp,
  toggleMarked,
  toggleStruck,
  wakeRun,
  type SatRunState,
} from './run'
import { metQuestions, missedList, skillStats } from './stats'
import { breakLeft, goTo, handIn, mendBreak, moduleOverview, startNextModule, startTest, takeExtraTime, testPhase } from './testRun'

const NOW = new Date(2026, 11, 20, 12).getTime()
const MIN = 60_000
const DAY = 86_400_000
const s = () => useStore.getState()

beforeAll(() => loadSatItems(), 120_000)
beforeEach(() => {
  localStorage.clear()
  clearRun()
  resetStoreForTests()
})
afterEach(() => vi.restoreAllMocks())

const start = (kind: 'full' | 'section' = 'section', section: 'math' | 'rw' = 'math', seed = 3) => startTest(kind, section, [], { seed, now: NOW })!
const saved = (run: SatRunState): SatRunState => {
  const out = saveNewRun(run, NOW)
  if (out.how === 'elsewhere') throw new Error('not saved')
  return out.run
}

function answerFor(run: SatRunState, right: boolean): string {
  const item = slotItem(slotAt(run))!
  if (item.format === 'mc') return item.choices.find((c) => c.right === right)!.id
  return right ? item.accept[0]! : item.traps[0]!.value
}
/** Answers the first `count` questions of the module, the first `right` of them right, `secs` each. */
function play(run: SatRunState, right: number, count = Infinity, secs = 20): SatRunState {
  let now = run
  const n = Math.min(count, run.modules[run.at.module]!.slots.length)
  for (let i = 0; i < n; i++) {
    now = goTo(now, i)
    now = addWork(setAnswer(now, answerFor(now, i < right)), secs)
  }
  return now
}
/** The whole section, `a` and `b` right in its two modules, up to its last hand-in. */
const playSection = (run: SatRunState, a: number, b: number) => handIn(play(startNextModule(handIn(play(run, a), [], NOW), NOW), b), [], NOW)

/** A screen with a made-up clock. */
class Desk {
  t: Moment = { mono: 5000, wall: NOW }
  at: Clocked
  constructor(run: SatRunState) {
    this.at = { run, mark: startClock(this.t) }
  }
  get run() {
    return this.at.run
  }
  /** Both clocks go on, and the page's timer comes once a second. */
  work(secs: number) {
    for (let i = 0; i < secs; i++) {
      this.pass(1)
      this.at = tick(this.at, this.t)
    }
    return this
  }
  /** Time goes by without a timer. */
  pass(secs: number, wallSecs = secs) {
    this.t = { mono: this.t.mono + secs * 1000, wall: this.t.wall + wallSecs * 1000 }
    return this
  }
  tick() {
    this.at = tick(this.at, this.t)
    return this
  }
  hide() {
    this.at = hide(this.at, this.t)
    return this
  }
  show() {
    this.at = show(this.at, this.t)
    return this
  }
  get left() {
    return timeLeft(this.run)!
  }
}

describe('the clock', () => {
  it('is the time left until a moment: a timer that comes late or seldom loses nothing', () => {
    const steady = new Desk(start()).work(60)
    const lazy = new Desk(start())
    for (let i = 0; i < 3; i++) lazy.pass(20).tick()
    expect(steady.left).toBeCloseTo(34 * 60, 6)
    expect(lazy.left).toBeCloseTo(34 * 60, 6)
    expect(slotAt(steady.run).secs).toBeCloseTo(60, 6)
    expect(steady.run).toMatchObject({ pauses: 0, awaySecs: 0 })
  })
  it('gives the seconds to the question on the screen', () => {
    const desk = new Desk(start()).work(10)
    desk.at = { ...desk.at, run: goTo(desk.run, 4) }
    desk.work(7)
    expect(desk.run.modules[0]!.slots[0]!.secs).toBeCloseTo(10, 6)
    expect(desk.run.modules[0]!.slots[4]!.secs).toBeCloseTo(7, 6)
    expect(desk.run.modules[0]!.usedSecs).toBeCloseTo(17, 6)
  })
  it('a laptop closed for two hours with the page open: time away, and not a second of the test', () => {
    const desk = new Desk(start()).work(60).pass(7200).tick()
    expect(desk.left).toBeCloseTo(34 * 60, 6)
    expect(desk.run).toMatchObject({ pauses: 1, awaySecs: 7200 })
    desk.work(60)
    expect(desk.left).toBeCloseTo(33 * 60, 6)
  })
  it('the same on a device whose performance.now() sleeps too', () => {
    const desk = new Desk(start()).work(60).pass(0.4, 7200).tick()
    expect(desk.left).toBeCloseTo(34 * 60 - 0.4, 6)
    expect(desk.run.pauses).toBe(1)
    expect(desk.run.awaySecs).toBeCloseTo(7199.6, 6)
  })
  it('a phone locked for a quarter of an hour: the page was hidden, the clock stood', () => {
    for (const mono of [900, 2]) {
      const desk = new Desk(start()).work(30).hide().pass(mono, 900).tick().show()
      expect(desk.left).toBeCloseTo(35 * 60 - 30, 6)
      expect(desk.run).toMatchObject({ pauses: 1, awaySecs: 900 })
    }
  })
  it('a glance at another tab is time away but no pause', () => {
    const desk = new Desk(start()).work(5).hide().pass(6).show()
    expect(desk.run).toMatchObject({ pauses: 0, awaySecs: 6 })
  })
  it('the device clock set forward or back changes nothing about the time left', () => {
    const back = new Desk(start()).work(60).pass(1, -3 * 3600).tick().work(59)
    expect(back.left).toBeCloseTo(33 * 60, 6)
    expect(back.run).toMatchObject({ pauses: 0, awaySecs: 0 })
    const forward = new Desk(start()).work(60).pass(1, 3 * 3600).tick().work(59)
    expect(forward.left).toBeCloseTo(33 * 60, 6)
    // Set back while the page was hidden: the other clock knows how long it was.
    expect(new Desk(start()).work(1).hide().pass(120, -3600).show().run.awaySecs).toBe(120)
  })
  it('a reload goes on at the same second; the time in between was time away', () => {
    const desk = new Desk(saved(start())).work(100)
    const kept = saveRun(setAnswer(desk.run, answerFor(desk.run, true)), desk.t.wall)
    expect(kept.how).toBe('saved')
    // Another page: performance.now() starts at nothing.
    const again = wakeRun(loadRun()!, desk.t.wall + 45_000)
    const next = new Desk(again)
    next.t = { mono: 3, wall: desk.t.wall + 45_000 }
    next.at = { run: again, mark: startClock(next.t) }
    expect(next.left).toBeCloseTo(35 * 60 - 100, 6)
    expect(next.run).toMatchObject({ pauses: 1, awaySecs: 45 })
    expect(slotAt(next.run).answer).not.toBeNull()
    next.work(10)
    expect(next.left).toBeCloseTo(35 * 60 - 110, 6)
  })
  it('a reload after the device clock was set back takes no time away', () => {
    const run = { ...start(), savedAt: NOW }
    expect(wakeRun(run, NOW - DAY)).toBe(run)
  })
  it('stands between two modules and on the break; between two modules an absence still counts', () => {
    const between = handIn(play(start(), 5), [], NOW)
    expect(addWork(between, 5)).toBe(between)
    expect(addAway(between, 600)).toMatchObject({ pauses: 1, awaySecs: 600 })
    expect(addWork(addAway(between, 600), 5).modules[1]!.usedSecs).toBe(0)
  })
})

describe('a laptop closed between two modules', () => {
  it('is away as long as it was, on both kinds of device, and takes nothing from the next module', () => {
    for (const mono of [7200, 0.4]) {
      const desk = new Desk(handIn(play(start(), 5), [], NOW)).work(5).pass(mono, 7200).tick()
      expect(desk.run.awaySecs, String(mono)).toBeCloseTo(7200, -1)
      expect(desk.run.pauses, String(mono)).toBe(1)
      expect(desk.run.modules[1]!.usedSecs).toBe(0)
    }
  })
  it('is no time away once the time is up, or on the break', () => {
    const over = new Desk(start()).work(35 * 60)
    expect(over.pass(7200).tick().run).toMatchObject({ pauses: 0, awaySecs: 0 })
    const onBreak = new Desk(handIn(play(startNextModule(handIn(play(start('full'), 20), [], NOW), NOW), 9), [], NOW))
    expect(onBreak.pass(7200).tick().run).toMatchObject({ pauses: 0, awaySecs: 0 })
  })
})

describe('a module that runs out', () => {
  const out = () => new Desk(play(start(), 6, 8, 20)).work(35 * 60 - 160)

  it('stops at its last second, says so, and lets nothing change', () => {
    const early = new Desk(play(start(), 6, 8, 20)).work(35 * 60 - 161)
    expect(testPhase(early.run, NOW)).toBe('question')
    const { run } = out()
    expect(timeLeft(run)).toBe(0)
    expect(run.modules[0]!.usedSecs).toBe(2100)
    expect(timeUp(run)).toBe(true)
    expect(testPhase(run, NOW)).toBe('time-up')
    for (const same of [setAnswer(run, 'B'), toggleMarked(run), toggleStruck(run, 'A'), addWork(run, 5), addAway(run, 5000)]) expect(same).toBe(run)
  })
  it('counts no second past the limit, also when the last step was a long one', () => {
    const desk = new Desk(play(start(), 6, 8, 20)).work(35 * 60 - 165).pass(25).tick()
    expect(desk.run.modules[0]!.usedSecs).toBe(2100)
    expect(desk.run.modules[0]!.slots.reduce((n, x) => n + x.secs, 0)).toBeCloseTo(2100, 6)
  })
  it('comes back to the same question after a reload', () => {
    saved(out().run)
    const again = wakeRun(loadRun()!, NOW + DAY)
    expect(testPhase(again, NOW + DAY)).toBe('time-up')
  })
  it('handed in then, goes on like any other', () => {
    const next = handIn(out().run, [], NOW)
    expect(testPhase(next, NOW)).toBe('between')
    expect(next.modules[1]!.route).toBe('easier')
  })
  it('extra time: the answers in time are the ones that count, the later ones stand beside', () => {
    let run = takeExtraTime(out().run)
    expect(testPhase(run, NOW)).toBe('question')
    expect(timeLeft(run)).toBe(0)
    // A wrong one put right, a right one spoiled, six blanks answered right.
    run = goTo(run, 7)
    run = addWork(setAnswer(run, answerFor(run, true)), 30)
    run = goTo(run, 0)
    run = addWork(setAnswer(run, answerFor(run, false)), 30)
    for (let i = 8; i < 14; i++) run = setAnswer(goTo(run, i), answerFor(goTo(run, i), true))
    expect(run.modules[0]!.usedSecs).toBe(2160)
    const next = handIn(run, [], NOW)
    // 12 of 22 with extra time would still be under 60 percent; in time it was 6.
    expect(next.modules[1]!.route).toBe('easier')
    const result = resultOf(next, NOW)!
    expect(result.modules).toHaveLength(1)
    expect(result.modules[0]).toMatchObject({ asked: 22, right: 6, rightLate: 12, blank: 14, usedSecs: 2160 })
    expect(result.rows![7]).toMatchObject({ ok: false, okLate: true })
    expect(result.rows![7]!.p).toBeUndefined()
    expect(result.rows![0]).toMatchObject({ ok: true, okLate: false })
    expect(result.rows![0]!.p).toBeTruthy()
    expect(result.rows![9]).toMatchObject({ ok: false, okLate: true, t: null })
    expect(result.rows![20]).toMatchObject({ a: null, t: null, ok: false, okLate: false })
    // What she can do is what she did, extra time or not.
    expect(missedList([result]).some((m) => m.ref === result.rows![9]!.r)).toBe(false)
    expect(missedList([result]).some((m) => m.ref === result.rows![0]!.r)).toBe(true)
    const { k } = result.rows![9]!
    expect(skillStats([result])(k).right).toBe(result.rows!.filter((r) => r.k === k && r.okLate).length)
  })
  it('extra time never lifts her into the harder module', () => {
    let run = takeExtraTime(new Desk(play(start(), 13, 13, 20)).work(35 * 60 - 260).run)
    for (let i = 13; i < 22; i++) run = setAnswer(goTo(run, i), answerFor(goTo(run, i), true))
    expect(handIn(run, [], NOW).modules[1]!.route).toBe('easier')
  })
  it('is not to be had before the time is up', () => {
    const run = play(start(), 3)
    expect(takeExtraTime(run)).toBe(run)
  })
})

describe('handing in', () => {
  it('early: the first module closes, the second waits, and nothing says which one it is', () => {
    const run = handIn(play(start(), 14), [], NOW)
    expect(run.view).toBe('between')
    expect(run.at).toEqual({ module: 1, slot: 0 })
    expect(run.modules[0]!.done).toBe(true)
    expect(runPosition(run)).toEqual({ number: 1, total: 22 })
    // Nothing goes on before she starts it, and there is no way back.
    expect(setAnswer(run, 'A')).toBe(run)
    expect(goTo(run, 3)).toBe(run)
    expect(handIn(run, [], NOW)).toBe(run)
    const two = startNextModule(run, NOW)
    expect(testPhase(two, NOW)).toBe('question')
    expect(timeLeft(two)).toBe(2100)
    expect(goTo(two, 21).at).toEqual({ module: 1, slot: 21 })
    expect(goTo(two, 22)).toBe(two)
    expect(nextQuestion(goTo(two, 21))).toBeNull()
  })
  it('gives the harder module from 60 percent right in time: 14 of 22 and 17 of 27', () => {
    const route = (section: 'math' | 'rw', right: number) => handIn(play(start('section', section), right), [], NOW).modules[1]!.route
    expect([route('math', 13), route('math', 14)]).toEqual(['easier', 'harder'])
    expect([route('rw', 16), route('rw', 17)]).toEqual(['easier', 'harder'])
  })
  it('leaves a question changed under her out of both sides of the 60 percent', () => {
    const played = play(start(), 12)
    // Two she had wrong are gone: 12 of 20.
    const slots = played.modules[0]!.slots.map((x, i) => (i > 19 ? { ...x, sig: 'other' } : x))
    const run = handIn({ ...played, modules: [{ ...played.modules[0]!, slots }] }, [], NOW)
    expect(run.modules[1]!.route).toBe('harder')
    expect(resultOf(run, NOW)!.modules[0]).toMatchObject({ asked: 20, right: 12, blank: 0 })
  })
  it('counts what she is about to hand in', () => {
    let run = toggleMarked(play(start(), 20, 20))
    const typed = run.modules[0]!.slots.findIndex((x) => slotItem(x)!.format === 'typed')
    run = setAnswer(goTo(run, typed), '1/0')
    const view = moduleOverview(run)
    expect(view).toMatchObject({ blank: 2, marked: 1, unreadable: 1 })
    expect(view.questions[typed]).toEqual({ number: typed + 1, answered: true, marked: false, current: true, unreadable: true, gone: false })
    expect(view.questions[21]).toMatchObject({ number: 22, answered: false, current: false })
    // It counts as wrong, with no mistake named.
    expect(resultOf(handIn(run, [], NOW), NOW)!.rows![typed]).toMatchObject({ ok: false, a: '1/0' })
  })
  it('a question changed under her is nothing she left open', () => {
    const played = play(start(), 20, 20)
    const slots = played.modules[0]!.slots.map((x, i) => (i === 4 || i === 20 ? { ...x, sig: 'other' } : x))
    const view = moduleOverview({ ...played, modules: [{ ...played.modules[0]!, slots }] })
    // Number 5 has an answer of hers, number 21 has none; number 22 is the one to do.
    expect(view).toMatchObject({ total: 20, blank: 1 })
    expect(view.questions.filter((q) => q.gone).map((q) => q.number)).toEqual([5, 21])
  })
  it('ends the test with what is there when the next module cannot be drawn any more', () => {
    const none = { skills: () => [], pool: () => [], resolve: () => null }
    const run = handIn(play(start(), 14), [], NOW + 5, none)
    expect(run.finishedAt).toBe(NOW + 5)
    expect(resultOf(run, NOW)!.modules).toHaveLength(1)
    expect(endedEarly(run)).toBe(true)
  })
  it('says nothing about right or wrong before the end', () => {
    const run = play(start(), 3)
    expect(markChecked(run)).toBe(run)
    logChecked(run)
    expect(s().events).toEqual([])
  })
})

describe('the break', () => {
  const toBreak = () => handIn(play(startNextModule(handIn(play(start('full'), 20), [], NOW), NOW), 9), [], NOW)

  it('comes between the sections, ends at a time of day, and starts nothing by itself', () => {
    const run = toBreak()
    expect(run.modules.map((m) => [m.section, m.stage, m.done])).toEqual([['rw', 1, true], ['rw', 2, true], ['math', 1, false]])
    expect(testPhase(run, NOW)).toBe('break')
    expect(breakLeft(run, NOW + 4 * MIN)).toBe(360)
    // Phone locked, app closed, page reloaded: it runs on, and that is no time away.
    saved(run)
    const again = wakeRun(loadRun()!, NOW + 7 * MIN)
    expect(again).toMatchObject({ pauses: 0, awaySecs: 0 })
    expect(breakLeft(again, NOW + 7 * MIN)).toBe(180)
    expect(testPhase(again, NOW + 10 * MIN)).toBe('break-over')
    expect(testPhase(again, NOW + DAY)).toBe('break-over')
    expect(addWork(again, 5)).toBe(again)
  })
  it('may be cut short; what goes over it is time away', () => {
    expect(startNextModule(toBreak(), NOW + 2 * MIN)).toMatchObject({ view: 'question', pauses: 0, awaySecs: 0 })
    const late = startNextModule(toBreak(), NOW + 25 * MIN)
    expect(late).toMatchObject({ view: 'question', pauses: 1, awaySecs: 900 })
    expect(late.breakEndsAt).toBeUndefined()
    expect(timeLeft(late)).toBe(2100)
  })
  it('does not last for hours when the device clock is set back', () => {
    const run = toBreak()
    const then = NOW - 3 * 3600_000
    expect(breakLeft(run, then)).toBe(600)
    const mended = mendBreak(run, then)
    expect(breakLeft(mended, then + 4 * MIN)).toBe(360)
    expect(mendBreak(run, NOW + MIN)).toBe(run)
  })
  it('is no part of a test of one section', () => {
    expect(playSection(start(), 10, 10).modules).toHaveLength(2)
    expect(playSection(start(), 10, 10).breakEndsAt).toBeUndefined()
  })
})

describe('the end', () => {
  it('a full test: every row, every answer in the log once, one finished set', () => {
    s().setSettings({ testMode: false })
    s().startAttempt({ problemId: 'p', moduleId: 'numberLine', templateId: 'nl.read', skill: 'nl.read', seed: '1', difficulty: '', genVersion: 1 })
    const { settings, attempt } = s()
    let run = saved(start('full'))
    for (const right of [20, 25, 10, 15]) run = handIn(play(startNextModule(run, NOW), right), [], NOW + 9)
    expect(run.finishedAt).toBe(NOW + 9)
    expect(testPhase(run, NOW)).toBe('finished')
    const out = saveRun(run, NOW + 9)
    if (out.how === 'elsewhere') throw new Error('lost')
    expect(finishRun(out.run, NOW + 50)).toBe(run.id)
    const r = s().satResults[0]!
    expect(r).toMatchObject({ kind: 'full', mode: 'test', endedAt: NOW + 9 })
    expect(r.modules.map((m) => [m.section, m.stage, m.route, m.right, m.asked])).toEqual([
      ['rw', 1, undefined, 20, 27],
      ['rw', 2, 'harder', 25, 27],
      ['math', 1, undefined, 10, 22],
      ['math', 2, 'easier', 15, 22],
    ])
    expect(r.rows).toHaveLength(98)
    const done = s().events.filter((e) => e.t === 'problem_done')
    expect(done).toHaveLength(98)
    expect(done.every((e) => e.t === 'problem_done' && e.mode === 'timed')).toBe(true)
    expect(s().events.filter((e) => e.t === 'set_done')).toHaveLength(1)
    // Ten for each right one, and nothing else but the mistakes she squashed on the way. Her homework and settings are as they were.
    const awards = rewardsViewOf(s(), NOW + 60).awards.filter((a) => a.kind !== 'squash')
    expect(awards.reduce((n, a) => n + a.xp, 0)).toBe(700)
    expect(new Set(awards.map((a) => a.xp))).toEqual(new Set([10]))
    expect([s().settings, s().attempt]).toEqual([settings, attempt])
    expect(loadRun()).toBeNull()
  })

  it('loses nothing and doubles nothing when the app closes between any two steps', async () => {
    const steps = ['hand-in', 'write', 'addSatResult', 'recordSatAnswers', 'noteSetDone', 'remove'] as const
    for (const stop of steps) {
      localStorage.clear()
      resetStoreForTests()
      clearRun()
      const last = play(startNextModule(handIn(play(saved(start()), 12), [], NOW), NOW), 11, 20)
      const before = saveRun(last, NOW)
      if (before.how === 'elsewhere') throw new Error('lost')
      const run = handIn(before.run, [], NOW + 9)
      const real = { ...s() }
      const crash = () => {
        throw new Error('closed')
      }
      if (stop === 'hand-in') {
        // Saved as handed in, and closed before anything else.
        expect(saveRun(run, NOW + 9).how).toBe('saved')
      } else {
        const spy =
          stop === 'write'
            ? vi.spyOn(Storage.prototype, 'setItem').mockImplementation(crash)
            : stop === 'remove'
              ? vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(crash)
              : null
        if (stop !== 'write' && stop !== 'remove') useStore.setState({ [stop]: crash } as never)
        try {
          finishRun(run, NOW + 9)
        } catch {
          /* closed */
        }
        spy?.mockRestore()
        useStore.setState({ addSatResult: real.addSatResult, recordSatAnswers: real.recordSatAnswers, noteSetDone: real.noteSetDone })
      }
      // The app opens again.
      await settleRun()
      await settleRun()
      expect(s().satResults.map((r) => [r.id, r.endedAt]), stop).toEqual([[run.id, NOW + 9]])
      expect(s().satResults[0]!.modules.map((m) => m.blank), stop).toEqual([0, 2])
      expect(s().events.filter((e) => e.t === 'problem_done'), stop).toHaveLength(42)
      expect(s().events.filter((e) => e.t === 'set_done'), stop).toHaveLength(1)
      expect(loadRun(), stop).toBeNull()
      expect(localStorage.getItem(SAT_RUN_KEY), stop).toBeNull()
    }
  })

  it('ended in the middle: what she handed in, and what she answered in the open module as a part', () => {
    const run = play(startNextModule(handIn(play(saved(start()), 12), [], NOW), NOW), 3, 5)
    // One more she looked at and left.
    const looked = addWork(goTo(run, 9), 12)
    expect(checkedCount(looked)).toBe(27)
    finishRun(looked, NOW)
    const r = s().satResults[0]!
    expect(r.modules).toHaveLength(2)
    expect(r.modules[0]!.partial).toBeUndefined()
    expect(r.modules[1]).toMatchObject({ partial: true, asked: 5, right: 3, blank: 0 })
    expect(r.rows).toHaveLength(27)
    expect(s().events.filter((e) => e.t === 'problem_done')).toHaveLength(27)
    expect(s().events.some((e) => e.t === 'set_done')).toBe(false)
  })
  it('a passage she looked at and left is remembered as met', () => {
    const run = play(start('section', 'rw'), 1, 1)
    const r = resultOf(addWork(goTo(run, 3), 15), NOW)!
    expect(r.rows).toHaveLength(1)
    expect(r.met).toEqual([expect.stringMatching(/^b\/rw-wic/)])
  })
  it('ended without an answer, keeps no result, but the passages she saw are met', () => {
    const run = [0, 1, 2].reduce((r, i) => addWork(goTo(r, i), 25), saved(start('section', 'rw')))
    expect(finishRun(run, NOW)).toBeNull()
    expect(loadRun()).toBeNull()
    expect(metQuestions(s().satResults).size).toBe(3)
    expect(s().satResults).toEqual([expect.objectContaining({ modules: [], met: expect.any(Array) })])
    expect(s().events).toEqual([])
    // Math has new numbers every time: there is nothing to remember.
    expect(finishRun(addWork(saved(start()), 25), NOW)).toBeNull()
    expect(s().satResults).toHaveLength(1)
  })
  it('a module handed in blank is a result: she may redo it, and its passages are met', () => {
    const run = handIn(saved(start('section', 'rw')), [], NOW)
    expect(finishRun(run, NOW)).toBe(run.id)
    expect(s().satResults[0]!.modules).toEqual([expect.objectContaining({ asked: 27, right: 0, blank: 27 })])
    expect(metQuestions(s().satResults).size).toBe(27)
  })
  it('a test past midnight counts for the evening it began and for the morning', () => {
    const evening = new Date(2026, 11, 20, 23).getTime()
    const night = new Date(2026, 11, 21, 0, 10).getTime()
    const take = () => handIn(play(startNextModule(handIn(play(saved(start()), 12), [], evening), evening), 11, 20), [], night)
    useStore.setState({ streak: { lastDay: '2026-12-19', count: 2 } })
    finishRun(take(), night)
    expect(s().streak).toMatchObject({ lastDay: '2026-12-21', count: 4 })
    const days = s().events.flatMap((e) => (e.t === 'problem_done' ? [dayKey(e.at)] : []))
    expect([days.filter((d) => d === '2026-12-20').length, days.filter((d) => d === '2026-12-21').length]).toEqual([22, 20])
    // Also when she did homework on the second day before she went on with it.
    resetStoreForTests()
    useStore.setState({ streak: { lastDay: '2026-12-21', count: 1, before: { lastDay: '2026-12-19', count: 2 } } })
    finishRun({ ...take(), id: 'other' }, night)
    expect(s().streak).toMatchObject({ lastDay: '2026-12-21', count: 4 })
  })
  it('ended the next day from the hub, the open module counts for the day she worked on it', () => {
    const out = saveNewRun(play(start(), 4, 5), NOW)
    if (out.how === 'elsewhere') throw new Error('not saved')
    finishRun(loadRun()!, NOW + DAY)
    expect(s().events.every((e) => dayKey(e.at) === dayKey(NOW))).toBe(true)
    expect(s().events.length).toBeGreaterThan(0)
  })
  it('ended between two modules, has no empty module', () => {
    const run = handIn(play(start(), 12), [], NOW)
    expect(resultOf(run, NOW)!.modules).toHaveLength(1)
    expect(resultOf(start(), NOW)).toBeNull()
  })
  it('a test left open for 70 days still pays its answers: they were never logged', () => {
    const run = play(saved(start()), 12)
    finishRun(run, NOW + 70 * DAY)
    expect(s().events.filter((e) => e.t === 'problem_done')).toHaveLength(22)
  })
})

describe('saving', () => {
  it('comes back as it was from every place of a test, and only when it is whole', () => {
    const stages: SatRunState[] = [start('full')]
    while (stages.at(-1)!.finishedAt === undefined) {
      const run = stages.at(-1)!
      stages.push(run.view === 'question' ? handIn(play(run, 9), [], NOW) : startNextModule(run, NOW))
    }
    expect(stages.map((r) => testPhase(r, NOW))).toEqual(['question', 'between', 'question', 'break', 'question', 'between', 'question', 'finished'])
    for (const run of stages) expect(isRun(JSON.parse(JSON.stringify(run)))).toBe(true)
    const run = stages[3]!
    const { breakEndsAt: _none, ...noEnd } = run
    for (const bad of [noEnd, { ...run, mode: 'practice' }, { ...run, kind: 'quick' }, { ...run, view: 'later' }, { ...run, at: { module: 3, slot: 0 } }, { ...run, modules: run.modules.map((m) => ({ ...m, limitSecs: null })) }]) {
      expect(isRun(bad)).toBe(false)
    }
  })
  it('two windows: a hand-in in one stops the other', () => {
    const run = saved(start())
    expect(saveRun(handIn(play(run, 15), [], NOW), NOW).how).toBe('saved')
    expect(saveRun(play(run, 2), NOW)).toEqual({ how: 'elsewhere' })
    expect(loadRun()!.modules).toHaveLength(2)
  })
})
