// @vitest-environment jsdom
/** The open run: answers, clock, two windows, and an end that loses nothing whenever the app closes. */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadSatItems } from '@/content/sat/registry'
import { dayKey, resetStoreForTests, STORAGE_KEYS, useStore } from '@/store'
import { assemble } from './assemble'
import {
  addWork,
  clearRun,
  finishRun,
  isRun,
  judge,
  loadRun,
  logChecked,
  markChecked,
  newRun,
  nextQuestion,
  resultOf,
  resultWaiting,
  runPosition,
  SAT_RUN_KEY,
  saveNewRun,
  saveRun,
  setAnswer,
  settleRun,
  slotAt,
  slotItem,
  toggleMarked,
  toggleStruck,
  wakeRun,
  type SatRunState,
} from './run'

const NOW = new Date(2026, 11, 20, 12).getTime()
const DAY = 86_400_000

/** This device has no room for one key. */
function noRoomFor(...keys: string[]) {
  const real = Storage.prototype.setItem
  return vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
    if (keys.includes(key)) throw new DOMException('full', 'QuotaExceededError')
    real.call(this, key, value)
  })
}

beforeAll(() => loadSatItems({ drafts: true }), 120_000)
beforeEach(() => {
  localStorage.clear()
  clearRun()
  resetStoreForTests()
})
afterEach(() => vi.restoreAllMocks())

function fresh(count = 3): SatRunState {
  const run = newRun('quick', assemble('quick', { section: 'math', count }, [], 5), { seed: 5, now: NOW })
  const saved = saveNewRun(run, NOW)
  if (saved.how === 'elsewhere') throw new Error('not saved')
  return saved.run
}

/** Her right (or a wrong) answer to the question on the screen. */
function answerFor(run: SatRunState, right: boolean): string {
  const item = slotItem(slotAt(run))!
  if (item.format === 'mc') return item.choices.find((c) => c.right === right)!.id
  return right ? item.accept[0]! : item.traps[0]!.value
}

/** Answers every question, right unless its number is in `wrong`. */
function playThrough(run: SatRunState, wrong: number[] = [], secs = 20, at = NOW): SatRunState {
  let now = run
  for (let i = 0; ; i++) {
    now = markChecked(addWork(setAnswer(now, answerFor(now, !wrong.includes(i))), secs), at + i)
    logChecked(now, at + i)
    const next = nextQuestion(now)
    if (!next) return now
    now = next
  }
}

describe('changing it', () => {
  it('answers, crosses out, marks and moves on; a checked answer stays', () => {
    let run = setAnswer(fresh(), 'B')
    expect(slotAt(run).answer).toBe('B')
    run = toggleStruck(run, 'B')
    expect(slotAt(run)).toMatchObject({ answer: null, struck: ['B'] })
    run = setAnswer(run, 'B')
    expect(slotAt(run)).toMatchObject({ answer: 'B', struck: [] })
    run = markChecked(toggleMarked(run))
    expect(setAnswer(run, 'C')).toBe(run)
    expect(toggleStruck(run, 'A')).toBe(run)
    expect(runPosition(run)).toEqual({ number: 1, total: 3 })
    expect(runPosition(nextQuestion(run)!)).toEqual({ number: 2, total: 3 })
  })
  it('names the mistake behind a wrong answer', () => {
    const run = fresh()
    const j = judge(slotItem(slotAt(run))!, answerFor(run, false))
    expect(j.ok).toBe(false)
    expect(j.slip).toBeTruthy()
    expect(j.why).toBeTruthy()
  })
})

describe('the clock', () => {
  it('counts work, not a laptop that slept, and stands while she reads the explanation', () => {
    let run = addWork(addWork(fresh(), 1), 2)
    expect(slotAt(run).secs).toBe(3)
    expect(run.modules[0]!.usedSecs).toBe(3)
    run = addWork(run, 7200)
    expect(slotAt(run).secs).toBe(3)
    expect(run).toMatchObject({ pauses: 1, awaySecs: 7200 })
    const read = markChecked(run)
    expect(addWork(read, 5)).toBe(read)
  })
  it('counts the time the app was closed as time away', () => {
    const run = wakeRun(fresh(), NOW + 60_000)
    expect(run).toMatchObject({ pauses: 1, awaySecs: 60 })
    expect(slotAt(run).secs).toBe(0)
  })
})

describe('saving', () => {
  it('comes back as it was', () => {
    const saved = saveRun(addWork(setAnswer(fresh(), 'C'), 4), NOW)
    expect(saved.how).toBe('saved')
    expect(loadRun()).toEqual(saved.how === 'saved' && saved.run)
  })
  it('ignores a run that is broken or from another version', () => {
    const good = fresh()
    expect(isRun(good)).toBe(true)
    for (const bad of [null, {}, { ...good, v: 2 }, { ...good, at: { module: 0, slot: 9 } }, { ...good, modules: [] }, { ...good, mode: 'test' }]) {
      localStorage.setItem(SAT_RUN_KEY, JSON.stringify(bad))
      expect(loadRun()).toBeNull()
    }
    localStorage.setItem(SAT_RUN_KEY, '{oops')
    expect(loadRun()).toBeNull()
  })
  it('never writes over another window that went on, ended it, or began another', () => {
    const old = fresh()
    const theirs = saveRun(setAnswer(old, 'D'), NOW)
    expect(saveRun(setAnswer(old, 'A'), NOW)).toEqual({ how: 'elsewhere' })
    expect(slotAt(loadRun()!).answer).toBe('D')
    expect(theirs.how).toBe('saved')
    clearRun()
    expect(saveRun(old, NOW)).toEqual({ how: 'elsewhere' })
    expect(loadRun()).toBeNull()
  })
  it('goes on in memory when storage is full, and is back on the device once there is room', () => {
    const run = fresh()
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    const first = saveRun(setAnswer(run, 'A'), NOW)
    expect(first.how).toBe('memory')
    if (first.how === 'elsewhere') return
    const second = saveRun(setAnswer(first.run, 'B'), NOW)
    expect(second.how).toBe('memory')
    expect(slotAt(loadRun()!).answer).toBe('B')
    full.mockRestore()
    if (second.how === 'elsewhere') return
    expect(saveRun(second.run, NOW).how).toBe('saved')
    expect(slotAt(JSON.parse(localStorage.getItem(SAT_RUN_KEY)!)).answer).toBe('B')
  })
})

describe('two windows, after a save that failed in one of them', () => {
  /** Another window saves the run, beside this one. */
  const theirs = (run: SatRunState) => localStorage.setItem(SAT_RUN_KEY, JSON.stringify(run))
  /** This window's save failed once: it goes on in memory. */
  function failed(run: SatRunState): SatRunState {
    const full = noRoomFor(SAT_RUN_KEY)
    const out = saveRun(run, NOW)
    full.mockRestore()
    if (out.how !== 'memory') throw new Error(out.how)
    return out.run
  }
  it('the newer answers of the other window win over the old copy in memory', () => {
    const run = fresh()
    const mine = failed(toggleMarked(run))
    theirs({ ...setAnswer(run, 'D'), rev: run.rev + 20 })
    expect(saveRun(mine, NOW)).toEqual({ how: 'elsewhere' })
    expect(slotAt(loadRun()!).answer).toBe('D')
    // What a screen does with "Use it here": it goes on from there, and it can save.
    expect(saveRun(toggleMarked(loadRun()!), NOW).how).toBe('saved')
    expect(slotAt(loadRun()!)).toMatchObject({ answer: 'D', marked: true })
  })
  it('also when both are as many saves old, and when the other window finished or put it away', () => {
    const run = fresh()
    const mine = failed(setAnswer(run, 'A'))
    theirs({ ...setAnswer(run, 'D'), rev: mine.rev })
    expect(slotAt(loadRun()!).answer).toBe('D')
    const again = failed(setAnswer(loadRun()!, 'B'))
    theirs({ ...run, rev: 1, finishedAt: NOW })
    expect(saveRun(again, NOW)).toEqual({ how: 'elsewhere' })
    expect(loadRun()!.finishedAt).toBe(NOW)
    failed(loadRun()!)
    localStorage.removeItem(SAT_RUN_KEY)
    expect(loadRun()).toBeNull()
  })
  it('a window that went further in memory is asked first, and then keeps what it has', () => {
    const run = fresh()
    let mine = failed(setAnswer(run, 'A'))
    for (let i = 0; i < 3; i++) mine = failed(toggleMarked(mine))
    // The other one only opened it.
    theirs({ ...run, rev: run.rev + 1 })
    expect(saveRun(mine, NOW)).toEqual({ how: 'elsewhere' })
    expect(slotAt(loadRun()!).answer).toBe('A')
    expect(saveRun(loadRun()!, NOW).how).toBe('saved')
  })
})

describe('the end', () => {
  const s = () => useStore.getState()

  it('keeps the result, logs every answer once, notes the set, and lets go of the run', () => {
    const run = playThrough(fresh(), [1])
    const id = finishRun(run, NOW + 100)
    expect(id).toBe(run.id)
    const r = s().satResults[0]!
    expect(r.modules[0]).toMatchObject({ section: 'math', asked: 3, right: 2, blank: 0 })
    expect(r.rows!.map((x) => x.ok)).toEqual([true, false, true])
    expect(r.rows![1]!.p).toBeTruthy()
    expect(s().events.filter((e) => e.t === 'problem_done')).toHaveLength(3)
    expect(s().events.filter((e) => e.t === 'set_done')).toEqual([expect.objectContaining({ setId: run.id, skipped: 0, done: [0, 1, 2].map((i) => `${run.id}.0.${i}`) })])
    expect(localStorage.getItem(SAT_RUN_KEY)).toBeNull()
    expect(loadRun()).toBeNull()
  })

  it('loses nothing and pays nothing twice when the app closes between any two steps', () => {
    const steps = ['write', 'addSatResult', 'recordSatAnswers', 'noteSetDone', 'remove'] as const
    for (const stop of steps) {
      localStorage.clear()
      resetStoreForTests()
      clearRun()
      const run = playThrough(fresh())
      // The run as the last tap saved it.
      const { rev } = loadRun()!
      const saved = saveRun({ ...run, rev }, NOW)
      if (saved.how === 'elsewhere') throw new Error('lost')
      const crash = () => {
        throw new Error('closed')
      }
      const real = { ...s() }
      const spy =
        stop === 'write'
          ? vi.spyOn(Storage.prototype, 'setItem').mockImplementation(crash)
          : stop === 'remove'
            ? vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(crash)
            : null
      if (stop !== 'write' && stop !== 'remove') useStore.setState({ [stop]: crash } as never)
      try {
        finishRun(saved.run, NOW + 100)
      } catch {
        /* closed */
      }
      spy?.mockRestore()
      useStore.setState({ addSatResult: real.addSatResult, recordSatAnswers: real.recordSatAnswers, noteSetDone: real.noteSetDone })
      // The app opens again: what it finds is finished off.
      const found = loadRun()
      if (found) finishRun(found, NOW + 5000)
      expect(s().satResults.map((r) => r.id), stop).toEqual([run.id])
      expect(s().events.filter((e) => e.t === 'problem_done'), stop).toHaveLength(3)
      expect(s().events.filter((e) => e.t === 'set_done'), stop).toHaveLength(1)
      expect(loadRun(), stop).toBeNull()
    }
  })

  it('puts a finished run away the next time a SAT screen opens', async () => {
    const run = playThrough(fresh())
    localStorage.setItem(SAT_RUN_KEY, JSON.stringify({ ...run, finishedAt: NOW + 50 }))
    expect(await settleRun()).toBe(run.id)
    expect(s().satResults[0]!.endedAt).toBe(NOW + 50)
    expect(await settleRun()).toBeNull()
  })

  it('ended early, keeps the questions she checked and is no finished set', () => {
    const run = markChecked(addWork(setAnswer(fresh(), 'A'), 30))
    finishRun(nextQuestion(run)!, NOW)
    expect(s().satResults[0]!.rows).toHaveLength(1)
    expect(s().events.some((e) => e.t === 'set_done')).toBe(false)
  })
  it('ended before the first check, leaves nothing behind', () => {
    expect(finishRun(setAnswer(fresh(), 'A'), NOW)).toBeNull()
    expect(s().satResults).toEqual([])
    expect(localStorage.getItem(SAT_RUN_KEY)).toBeNull()
  })
  it('ten quick taps are no finished set (no play in the running game)', () => {
    finishRun(playThrough(fresh(), [], 2), NOW)
    expect(s().satResults).toHaveLength(1)
    expect(s().events.some((e) => e.t === 'set_done')).toBe(false)
  })

  it('a set of one or two is no finished set, and neither is one with less than a third right', () => {
    const sets = () => s().events.filter((e) => e.t === 'set_done').length
    finishRun(playThrough(fresh(1)), NOW)
    finishRun(playThrough({ ...fresh(2), id: 'two' }), NOW)
    finishRun(playThrough({ ...fresh(4), id: 'one-of-four' }, [0, 1, 2]), NOW)
    expect(s().satResults).toHaveLength(3)
    expect(sets()).toBe(0)
    finishRun(playThrough({ ...fresh(3), id: 'one-of-three' }, [0, 1]), NOW)
    expect(sets()).toBe(1)
  })
  it('a question updated under her costs her nothing: the rest is still a finished set', () => {
    const played = playThrough(fresh(5))
    const slots = played.modules[0]!.slots.map((x, i) => {
      const { checked: _checked, ...open } = x
      return i === 3 ? { ...open, sig: 'other', answer: null, secs: 0 } : x
    })
    finishRun({ ...played, modules: [{ ...played.modules[0]!, slots }] }, NOW)
    expect(s().satResults[0]!.modules[0]).toMatchObject({ asked: 4, right: 4, blank: 0 })
    expect(s().events.filter((e) => e.t === 'set_done')).toEqual([expect.objectContaining({ skipped: 0, done: [0, 1, 2, 4].map((i) => `${played.id}.0.${i}`) })])
  })

  it('left open for 61 days, pays its old answers no second time', () => {
    const today = NOW + 61 * DAY
    let run = playThrough(fresh(), [1])
    // What the second start after a long break does.
    s().compactNow(today)
    expect(s().events.filter((e) => 'attemptId' in e && e.attemptId.startsWith(run.id))).toEqual([])
    const { weekly, streak } = s()
    // One more question was open, and she answers it today.
    const slots = run.modules[0]!.slots.map((x, i) => {
      const { checked: _checked, ...open } = x
      return i === 2 ? { ...open, answer: null } : x
    })
    run = { ...run, modules: [{ ...run.modules[0]!, slots }] }
    finishRun(run, today)
    expect(s().events).toEqual([])
    expect(s().weekly).toBe(weekly)
    expect(s().streak).toEqual(streak)
    expect(s().satResults[0]!.rows).toHaveLength(2)
    // The one she answers today does count.
    finishRun(markChecked({ ...setAnswer(run, answerFor(run, true)), id: run.id }, today), today)
    expect(s().events.filter((e) => e.t === 'problem_done')).toHaveLength(1)
  })

  it('an answer that never reached the log is still logged at the end, in a run open for weeks', () => {
    const full = noRoomFor(STORAGE_KEYS.events)
    const run = playThrough(fresh())
    full.mockRestore()
    useStore.setState({ events: [] })
    finishRun(run, NOW + 20 * DAY)
    expect(s().events.filter((e) => e.t === 'problem_done')).toHaveLength(3)
  })

  it('putting an old run away leaves a streak that went on alone', async () => {
    const now = Date.now()
    const then = now - 2 * DAY
    const run = { ...fresh(), startedAt: then }
    const played = { ...run, modules: run.modules.map((m) => ({ ...m, slots: m.slots.map((x) => ({ ...x, answer: 'A', checked: true as const, checkedAt: then })) })) }
    localStorage.setItem(SAT_RUN_KEY, JSON.stringify({ ...played, finishedAt: then }))
    useStore.setState({ streak: { lastDay: dayKey(now), count: 13 } })
    expect(await settleRun()).toBe(run.id)
    expect(s().events.filter((e) => e.t === 'problem_done')).toHaveLength(3)
    expect(s().streak).toEqual({ lastDay: dayKey(now), count: 13 })
    // A clock that once ran ahead does not freeze the streak.
    useStore.setState({ streak: { lastDay: dayKey(now + 300 * DAY), count: 2 } })
    s().recordSatAnswers([{ attemptId: 'x.0.0', skill: 'sat:geo.circles', ok: true, secs: 9, mode: 'normal' }], now)
    expect(s().streak).toMatchObject({ lastDay: dayKey(now), count: 1 })
  })

  it('knows when a result is not on the device yet, and puts it there once there is room', async () => {
    for (const keys of [[STORAGE_KEYS.satResults], [STORAGE_KEYS.satResults, SAT_RUN_KEY]]) {
      const run = playThrough({ ...fresh(), id: `run-${keys.length}` })
      const saved = saveNewRun(run, NOW)
      if (saved.how === 'elsewhere') throw new Error('not saved')
      const full = noRoomFor(...keys)
      expect(finishRun(saved.run, NOW)).toBe(run.id)
      expect(s().satResults.some((r) => r.id === run.id)).toBe(true)
      expect(resultWaiting()).toBe(true)
      expect(await settleRun()).toBe(run.id)
      expect(resultWaiting()).toBe(true)
      full.mockRestore()
      await settleRun()
      expect(resultWaiting()).toBe(false)
      expect(localStorage.getItem(STORAGE_KEYS.satResults)).toContain(run.id)
      expect(localStorage.getItem(SAT_RUN_KEY)).toBeNull()
    }
  })

  it('leaves out a question that was changed or taken away under her', () => {
    const run = playThrough(fresh())
    const slots = run.modules[0]!.slots.map((x, i) => (i === 0 ? { ...x, sig: 'other' } : i === 1 ? { ...x, ref: 't/st.gone.1/1/1/m/p' } : x))
    const changed = { ...run, modules: [{ ...run.modules[0]!, slots }] }
    expect(slotItem(slots[0]!)).toBeNull()
    const r = resultOf(changed, NOW)!
    expect(r.modules[0]).toMatchObject({ asked: 1, right: 1 })
    expect(r.rows!.map((x) => x.void)).toEqual([true, true, undefined])
  })

  it('never touches Test mode or the problem she has open', () => {
    s().setSettings({ testMode: true })
    s().startAttempt({ problemId: 'p', moduleId: 'numberLine', templateId: 'nl.read', skill: 'nl.read', seed: '1', difficulty: '', genVersion: 1 })
    const { attempt } = s()
    finishRun(playThrough(fresh()), NOW)
    expect(s().settings.testMode).toBe(true)
    expect(s().attempt).toEqual(attempt)
    expect(s().events.filter((e) => e.t === 'problem_done').every((e) => e.t === 'problem_done' && e.mode === 'normal')).toBe(true)
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.satResults)!)).toHaveLength(1)
  })
})
