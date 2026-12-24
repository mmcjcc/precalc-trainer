// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { STORAGE_KEYS, dayKey, emptyRewards, resetStoreForTests, rewardsViewOf, useStore, type Ev } from './index'

function start(problemId = 'inequalities/ineq.a@1/abc') {
  return useStore.getState().startAttempt({
    problemId,
    moduleId: 'inequalities',
    templateId: 'ineq.a',
    skill: 'ineq.a',
    seed: 'abc',
    difficulty: '',
    genVersion: 1,
    now: Date.now(),
  })
}

describe('store persistence (pct.* keys)', () => {
  beforeEach(() => {
    resetStoreForTests()
    localStorage.clear()
  })

  it('writes settings to pct.settings and only touches changed slices', () => {
    useStore.getState().setSettings({ calculator: 'nspire' })
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.settings)!)).toMatchObject({ calculator: 'nspire' })
    const eventsBefore = localStorage.getItem(STORAGE_KEYS.events)
    useStore.getState().setSettings({ testMode: true })
    expect(localStorage.getItem(STORAGE_KEYS.events)).toBe(eventsBefore)
  })

  it('persists the attempt after every accepted step and debounces the draft by 500 ms', () => {
    vi.useFakeTimers()
    try {
      start()
      const s = useStore.getState()
      s.setDraft('3x <= 9')
      expect(useStore.getState().attempt?.draft).toBe('')
      vi.advanceTimersByTime(499)
      expect(useStore.getState().attempt?.draft).toBe('')
      vi.advanceTimersByTime(1)
      expect(useStore.getState().attempt?.draft).toBe('3x <= 9')
      expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.attempt)!).draft).toBe('3x <= 9')

      s.setDraft('typing…')
      s.acceptStep({ text: '3x <= 9', propertyTag: 'sub_both' })
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.attempt)!)
      expect(stored.steps).toHaveLength(1)
      expect(stored.draft).toBe('')
      vi.advanceTimersByTime(600)
      expect(useStore.getState().attempt?.draft).toBe('') // pending draft was dropped by the accept
    } finally {
      vi.useRealTimers()
    }
  })

  it('records the event stream for an attempt and patches the property outcome in place', () => {
    start()
    const s = useStore.getState()
    s.rejectStep('no_sign_flip')
    s.acceptStep({ text: 'x >= -3' })
    s.answerProperty(0, 'correct', 'mul_div')
    s.useHint(1, 1)
    s.acceptStep({ text: 'x >= -3', revealed: true })
    const summary = s.finishAttempt({ finalCorrect: true, secs: 42 })
    expect(summary).toMatchObject({ steps: 2, firstTry: 0, hints: 1, revealed: 1, finalCorrect: true, secs: 42, streak: 1 })
    const types = useStore.getState().events.map((e) => e.t)
    expect(types).toEqual(['step_rejected', 'step_accepted', 'hint', 'step_accepted', 'problem_done'])
    const first = useStore.getState().events[1]
    expect(first).toMatchObject({ t: 'step_accepted', firstTry: false, property: 'correct' })
    expect(useStore.getState().attempt).toBeNull()
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.events)!)).toHaveLength(5)
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.streak)!)).toMatchObject({ count: 1 })
  })

  it('starting a different problem records problem_abandoned for the current one when she worked on it', () => {
    start('inequalities/ineq.a@1/abc')
    useStore.getState().acceptStep({ text: '3x <= 9' })
    start('inequalities/ineq.b@1/zzz')
    const ev = useStore.getState().events.filter((e) => e.t === 'problem_abandoned')
    expect(ev).toHaveLength(1)
    expect(ev[0]).toMatchObject({ t: 'problem_abandoned', skill: 'ineq.a' })
  })

  it('a problem she only opened is not an attempt: leaving it records nothing', () => {
    start('inequalities/ineq.a@1/abc')
    start('inequalities/ineq.b@1/zzz')
    expect(useStore.getState().events).toEqual([])
  })

  it('undoStep pops the last step and puts its text back in the draft', () => {
    start()
    useStore.getState().acceptStep({ text: '3x <= 9' })
    const undone = useStore.getState().undoStep()
    expect(undone?.text).toBe('3x <= 9')
    expect(useStore.getState().attempt?.steps).toHaveLength(0)
    expect(useStore.getState().attempt?.draft).toBe('3x <= 9')
    expect(useStore.getState().events.at(-1)?.t).toBe('step_undone')
  })

  it('restores the class and unit from a backup, including one saved under the old app name', () => {
    useStore.getState().setSettings({ courseId: 'chemistry', unitByCourse: { chemistry: 'ch4' }, calculator: 'nspire' })
    const json = useStore.getState().exportJson().replaceAll('"math-science-trainer"', '"precalc-trainer"')
    expect(JSON.parse(json).app).toBe('precalc-trainer')
    resetStoreForTests()
    const r = useStore.getState().importJson(json, 'replace')
    expect(r.ok).toBe(true)
    expect(useStore.getState().settings.courseId).toBe('chemistry')
    expect(useStore.getState().settings.unitByCourse).toEqual({ chemistry: 'ch4' })
    expect(useStore.getState().settings.calculator).toBe('nspire')
  })

  it('export → reset → import(merge) round-trips and stamps lastBackupAt', () => {
    start()
    useStore.getState().acceptStep({ text: 'x <= 1' })
    useStore.getState().finishAttempt({ finalCorrect: true })
    const json = useStore.getState().exportJson()
    expect(useStore.getState().meta.lastBackupAt).toBeTruthy()
    useStore.getState().resetProgress()
    expect(useStore.getState().events).toHaveLength(0)
    const r = useStore.getState().importJson(json, 'merge')
    expect(r).toEqual({ ok: true, added: 2 })
    expect(useStore.getState().events).toHaveLength(2)
    // importing the same file again adds nothing (dedup)
    expect(useStore.getState().importJson(json, 'merge')).toEqual({ ok: true, added: 0 })
    expect(useStore.getState().importJson('not json', 'merge')).toMatchObject({ ok: false })
  })

  it('keeps working in memory and toasts once when localStorage throws', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError')
    })
    try {
      useStore.getState().setSettings({ askProperty: 'off' })
      useStore.getState().setSettings({ testMode: true })
      expect(useStore.getState().settings.askProperty).toBe('off')
      return new Promise<void>((resolve) => {
        queueMicrotask(() => {
          expect(useStore.getState().storageOk).toBe(false)
          expect(useStore.getState().toasts).toHaveLength(1)
          resolve()
        })
      })
    } finally {
      spy.mockRestore()
    }
  })

  it('rehydrates from pct.* keys with defaults filled in', () => {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify({ calculator: 'nspire' }))
    localStorage.setItem(STORAGE_KEYS.events, JSON.stringify([{ t: 'drill_answer', at: 1, skill: 'd', correct: true, kind: 'legal' }, { bogus: true }]))
    localStorage.setItem(STORAGE_KEYS.auth, JSON.stringify({ ok: true }))
    useStore.persist.rehydrate()
    const s = useStore.getState()
    expect(s.settings).toEqual({ calculator: 'nspire', askProperty: 'always', testMode: false, seenA2HS: false })
    expect(s.events).toHaveLength(1)
    expect(s.auth.ok).toBe(true)
    expect(s.hydrated).toBe(true)
  })

  it('a stored record that lost its start date is an old one, not one begun today; an empty device begins now', () => {
    const begun = () => Date.parse(useStore.getState().meta.createdAt)
    for (const meta of [null, '{"schemaVersion":1}', '{broken', '{"createdAt":5}']) {
      localStorage.clear()
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify({ courseId: 'geometry' }))
      if (meta !== null) localStorage.setItem(STORAGE_KEYS.meta, meta)
      useStore.persist.rehydrate()
      expect(begun(), String(meta)).toBe(0)
    }
    localStorage.setItem(STORAGE_KEYS.meta, JSON.stringify({ schemaVersion: 1, createdAt: '2026-10-01T12:00:00.000Z' }))
    useStore.persist.rehydrate()
    expect(begun()).toBe(Date.parse('2026-10-01T12:00:00.000Z'))
    localStorage.clear()
    const before = Date.now()
    useStore.persist.rehydrate()
    expect(begun()).toBeGreaterThanOrEqual(before)
  })
})

describe('the rewards slice in the store (pct.rewards)', () => {
  beforeEach(() => {
    resetStoreForTests()
    localStorage.clear()
  })

  /** Local time `offset` days from today at `hour`. */
  function dayAt(offset: number, hour = 9): number {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset, hour).getTime()
  }
  let n = 0
  /** Two timed finishes (30 XP each): the default goal of 60. */
  function goalDay(offset: number, finishes = 2): Ev[] {
    return Array.from({ length: finishes }, (_, i) => {
      n += 1
      return {
        t: 'problem_done',
        at: dayAt(offset) + i * 60_000,
        attemptId: `w${n}`,
        skill: 'warmup',
        moduleId: 'm',
        steps: 0,
        firstTryRate: 1,
        hints: 0,
        revealed: 0,
        finalCorrect: true,
        mode: 'timed',
        secs: 30,
      } satisfies Ev
    })
  }

  it('compactNow settles the days before the old events go: a 70-day streak stays 70', () => {
    const events: Ev[] = []
    for (let d = -69; d <= 0; d++) events.push(...goalDay(d))
    useStore.setState({ events })
    const now = dayAt(0, 18)
    expect(rewardsViewOf(useStore.getState(), now).streak.days).toBe(70)
    const folded = useStore.getState().compactNow(now)
    expect(folded).toBeGreaterThan(0)
    const s = useStore.getState()
    expect(s.events.length).toBeLessThan(events.length)
    expect(s.rewards.settledThrough).toBe(dayKey(dayAt(-1)))
    expect(s.rewards.foldedThrough).toBeGreaterThan(0)
    expect(rewardsViewOf(s, now).streak.days).toBe(70)
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.rewards)!).settledThrough).toBe(dayKey(dayAt(-1)))
  })

  it('a new daily goal applies from today: the days before keep how they went', () => {
    useStore.setState({ events: [...goalDay(-2), ...goalDay(-1), ...goalDay(0, 1)] }) // 60, 60, 30
    useStore.getState().setSettings({ dailyGoal: 30 })
    expect(rewardsViewOf(useStore.getState()).streak.days).toBe(3)
    useStore.getState().setSettings({ dailyGoal: 100 })
    const view = rewardsViewOf(useStore.getState())
    expect(view.streak.days).toBe(3) // today's 30 met the goal it had then
    expect(view.today).toMatchObject({ xp: 30, target: 100 })
    // Unrelated settings leave the slice alone.
    const before = useStore.getState().rewards
    useStore.getState().setSettings({ calculator: 'nspire' })
    expect(useStore.getState().rewards).toBe(before)
  })

  it('export → reset → import brings the rewards back; the streak and the cards read the same', () => {
    const events: Ev[] = [...goalDay(-3), ...goalDay(-2), ...goalDay(-1)]
    events.push({ t: 'step_rejected', at: dayAt(-1, 10), attemptId: 'x', skill: 'ineq.linear', stepIdx: 0, pattern: 'no_sign_flip' })
    useStore.setState({ events })
    useStore.getState().compactNow()
    const before = rewardsViewOf(useStore.getState())
    expect(before.streak.days).toBe(3)
    const json = useStore.getState().exportJson()
    expect(JSON.parse(json).rewards.settledThrough).toBe(dayKey(dayAt(-1)))
    useStore.getState().resetProgress()
    expect(useStore.getState().rewards).toEqual(emptyRewards())
    expect(useStore.getState().importJson(json, 'replace')).toMatchObject({ ok: true })
    const after = rewardsViewOf(useStore.getState())
    expect(after.streak).toEqual(before.streak)
    expect(after.cards).toEqual(before.cards)
    // A merge of the same file adds nothing and changes nothing.
    expect(useStore.getState().importJson(json, 'merge')).toEqual({ ok: true, added: 0 })
    expect(rewardsViewOf(useStore.getState()).streak).toEqual(before.streak)
  })

  it('a final answer logs its box only when the flow names one', () => {
    start()
    useStore.getState().recordFinalAnswer({ correct: true, via: 'text' })
    useStore.getState().recordFinalAnswer({ correct: true, via: 'text', part: 'Interval notation' })
    const finals = useStore.getState().events.filter((e) => e.t === 'final_answer')
    expect('part' in finals[0]!).toBe(false)
    expect(finals[1]).toMatchObject({ part: 'Interval notation' })
  })
})

describe('review fixes: step accounting (F2, F3, F5)', () => {
  beforeEach(() => {
    resetStoreForTests()
    localStorage.clear()
  })

  it('F2: a step typed after rung 3 ("Show the step") counts as revealed and not first-try', () => {
    start()
    const s = useStore.getState()
    s.useHint(0, 1)
    s.useHint(0, 2)
    s.useHint(0, 3)
    // Typed by hand — "Use this line" was not clicked.
    expect(useStore.getState().acceptStep({ text: '3x < -3' })).toMatchObject({ revealed: true, firstTry: false })
    expect(useStore.getState().finishAttempt({})).toMatchObject({ revealed: 1, firstTry: 0 })
  })

  it('F2: rung 3 under a separate ladder key (even/odd slot) marks that slot step revealed', () => {
    start()
    useStore.getState().useHint(1000, 3)
    expect(useStore.getState().acceptStep({ text: 'B:-(x)', hintKey: 1000 })).toMatchObject({ revealed: true, firstTry: false })
  })

  it('F3: undo does not erase rejections at a step index', () => {
    start()
    useStore.getState().acceptStep({ text: '3x < -3' })
    useStore.getState().rejectStep()
    useStore.getState().rejectStep()
    useStore.getState().undoStep()
    expect(useStore.getState().acceptStep({ text: '3x < -3' })).toMatchObject({ firstTry: true })
    expect(useStore.getState().acceptStep({ text: 'x < -1' })).toMatchObject({ firstTry: false })
    useStore.getState().finishAttempt({})
    expect(useStore.getState().events.find((e) => e.t === 'problem_done')).toMatchObject({ steps: 2, firstTryRate: 0.5 })
  })

  it('F3: an attempt stored before rejectionsByIdx existed still loads and counts rejections', () => {
    const a = start()
    const legacy: Record<string, unknown> = { ...a }
    delete legacy.rejectionsByIdx
    useStore.setState({ attempt: null }) // (persists null — write the legacy shape after it)
    localStorage.setItem(STORAGE_KEYS.attempt, JSON.stringify(legacy))
    useStore.persist.rehydrate()
    expect(useStore.getState().attempt?.id).toBe(a.id)
    useStore.getState().rejectStep()
    expect(useStore.getState().acceptStep({ text: 'x < 1' })).toMatchObject({ firstTry: false })
  })

  it('F5: a wrong final answer earlier in the attempt makes finalCorrect false, even when finish says true', () => {
    start()
    useStore.getState().recordFinalAnswer({ correct: false, via: 'text' })
    useStore.getState().recordFinalAnswer({ correct: true, via: 'text' })
    expect(useStore.getState().finishAttempt({ finalCorrect: true })).toMatchObject({ finalCorrect: false })
    // No steps: the rate follows the first final-answer check (wrong → 0).
    expect(useStore.getState().events.find((e) => e.t === 'problem_done')).toMatchObject({ finalCorrect: false, firstTryRate: 0 })
  })

  it('F5: answer-only problem right on the first check → finalCorrect true, rate 1', () => {
    start()
    useStore.getState().recordFinalAnswer({ correct: true, via: 'text' })
    useStore.getState().finishAttempt({})
    expect(useStore.getState().events.find((e) => e.t === 'problem_done')).toMatchObject({ finalCorrect: true, firstTryRate: 1 })
  })
})

describe('Guided mode in the store', () => {
  beforeEach(() => {
    resetStoreForTests()
    localStorage.clear()
  })

  const ofType = <T extends Ev['t']>(t: T) => useStore.getState().events.filter((e): e is Extract<Ev, { t: T }> => e.t === t)

  it('a wrong card: step_rejected with its mistake and via card, the card off the line; the right card: via card and the step type', () => {
    start()
    const s = useStore.getState()
    s.showCards()
    s.rejectCard({ pattern: 'log_one_side', text: '3^x = log(13)' })
    expect(useStore.getState().attempt?.picks).toEqual({ '0': { wrong: ['3^x = log(13)'] } })
    expect(ofType('step_rejected')).toMatchObject([{ stepIdx: 0, pattern: 'log_one_side', via: 'card' }])
    const step = useStore.getState().acceptStep({ text: 'x*log(3) = log(13)', via: 'card', rule: 'ee-convert' })
    expect(step).toMatchObject({ via: 'card', firstTry: false })
    expect(ofType('step_accepted')).toMatchObject([{ stepIdx: 0, via: 'card', rule: 'ee-convert', firstTry: false }])
    // A typed line: no via; the step type when the flow gives one.
    useStore.getState().acceptStep({ text: 'x = log(13)/log(3)', rule: 'ee-convert' })
    const second = ofType('step_accepted')[1]!
    expect('via' in second).toBe(false)
    expect(second.rule).toBe('ee-convert')
    // The finish counts the picked lines.
    expect(useStore.getState().finishAttempt({})).toMatchObject({ steps: 2, picked: 1 })
    expect(ofType('problem_done')[0]).toMatchObject({ picked: 1 })
  })

  it('a line typed after its cards were shown counts as picked; Type it yourself instead, and back; undo keeps it', () => {
    start()
    const s = useStore.getState()
    s.showCards()
    s.typeCardLine(true)
    expect(useStore.getState().attempt?.picks?.['0']).toEqual({ wrong: [], typing: true })
    s.typeCardLine(false)
    expect(useStore.getState().attempt?.picks?.['0']).toEqual({ wrong: [] })
    expect(useStore.getState().acceptStep({ text: 'x*log(3) = log(13)' })).toMatchObject({ via: 'card', firstTry: true })
    useStore.getState().undoStep()
    expect(useStore.getState().acceptStep({ text: 'x*log(3) = log(13)' })).toMatchObject({ via: 'card' })
    // The next line had no cards: typed.
    expect(useStore.getState().acceptStep({ text: 'x = log(13)/log(3)' })).not.toHaveProperty('via')
    expect(useStore.getState().attempt?.picks).toEqual({ '0': { wrong: [] } })
  })

  it('a problem with no picked line has no picked field; the picks survive a reload; without an attempt nothing happens', () => {
    start()
    useStore.getState().showCards(1)
    useStore.persist.rehydrate()
    expect(useStore.getState().attempt?.picks).toEqual({ '1': { wrong: [] } })
    useStore.getState().acceptStep({ text: 'x = 1' })
    useStore.getState().finishAttempt({})
    expect(ofType('problem_done')[0]).not.toHaveProperty('picked')
    useStore.getState().showCards()
    useStore.getState().rejectCard({ text: 'x = 2', pattern: 'log_one_side' })
    useStore.getState().typeCardLine(true)
    expect(useStore.getState().attempt).toBeNull()
    expect(ofType('step_rejected')).toEqual([])
  })

  it('Type / Pick is remembered in settings', () => {
    useStore.getState().setSettings({ lineEntry: 'pick' })
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.settings)!)).toMatchObject({ lineEntry: 'pick' })
    useStore.persist.rehydrate()
    expect(useStore.getState().settings.lineEntry).toBe('pick')
  })
})
