// @vitest-environment jsdom
/** The SAT results' slice: what it keeps, how two copies join, backups, and the store action behind every answer. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { computeRewards } from './rewards'
import { buildBackup } from './backup'
import { addSatResultIn, mergeSatResults, normalizeSatResults, SAT_ROWS_KEPT, type SatResult } from './satResults'
import { resetStoreForTests, rewardsViewOf, skillRings, STORAGE_KEYS, useStore, type SatAnswerRow } from './index'

const NOW = new Date(2026, 11, 20, 12).getTime()

function result(id: string, endedAt: number, more: Partial<SatResult> = {}): SatResult {
  return {
    v: 1,
    id,
    kind: 'quick',
    mode: 'practice',
    startedAt: endedAt - 60_000,
    endedAt,
    pauses: 0,
    awaySecs: 0,
    seenBefore: 0,
    modules: [{ section: 'math', stage: 0, limitSecs: null, usedSecs: 60, asked: 1, right: 1, blank: 0 }],
    rows: [{ r: 't/x.1/1/2/m/p', g: 'g', k: 'geo.circles', l: 2, a: 'A', ok: true, m: 0, s: 60 }],
    ...more,
  }
}

beforeEach(() => {
  localStorage.clear()
  resetStoreForTests()
})
afterEach(() => localStorage.clear())

describe('the slice', () => {
  it('drops what it cannot read and keeps the rest', () => {
    const good = result('a', 5)
    expect(normalizeSatResults([good, null, 7, { v: 2 }, { ...good, id: '' }, { ...good, id: 'b', modules: [{}] }, { ...good, id: 'c', kind: 'other' }])).toEqual([good])
    expect(normalizeSatResults([{ ...good, rows: [good.rows![0], { r: 1 }] }])).toEqual([good])
    expect(normalizeSatResults(undefined)).toEqual([])
    expect(normalizeSatResults({ a: 1 })).toEqual([])
  })
  it('joins by id: the later end wins, and a copy with its questions beats one without', () => {
    const a = result('a', 5)
    const later = result('a', 9, { pauses: 2 })
    expect(mergeSatResults([a], [later])).toEqual([later])
    expect(mergeSatResults([later], [a])).toEqual([later])
    const { rows: _rows, ...bare } = a
    expect(mergeSatResults([bare], [a])).toEqual([a])
    expect(mergeSatResults([a], [bare])).toEqual([a])
    expect(mergeSatResults([result('b', 7)], [a]).map((r) => r.id)).toEqual(['a', 'b'])
  })
  it('is the same list when nothing is new', () => {
    const mine = [result('a', 5), result('b', 6)]
    expect(mergeSatResults(mine, [result('a', 5)])).toBe(mine)
    expect(addSatResultIn(mine, mine[1]!)).toBe(mine)
  })
  it(`keeps the single questions of the newest ${SAT_ROWS_KEPT}, and every total`, () => {
    const many = Array.from({ length: SAT_ROWS_KEPT + 5 }, (_, i) => result(`r${i}`, i + 1))
    const kept = mergeSatResults(many.slice(0, 40), many.slice(40))
    expect(kept).toHaveLength(SAT_ROWS_KEPT + 5)
    expect(kept.filter((r) => r.rows)).toHaveLength(SAT_ROWS_KEPT)
    expect(kept.slice(0, 5).every((r) => r.rows === undefined && r.modules[0]!.asked === 1)).toBe(true)
  })
})

describe('a test', () => {
  const test = (id: string, endedAt: number): SatResult =>
    result(id, endedAt, {
      kind: 'section',
      mode: 'test',
      modules: [{ section: 'rw', stage: 2, route: 'harder', limitSecs: 1920, usedSecs: 1950, asked: 3, right: 1, rightLate: 2, blank: 1, filled: 2, partial: true }],
      rows: [
        { r: 'b/rw-wic-0003.2/k1', g: 'g', f: 'kites', k: 'rw.wic', l: 2, a: 'A', ok: false, okLate: true, t: null, m: 0, s: 60 },
        { r: 't/rw.form.agree.1/2/1/m/t', g: 'h', f: 'frm-galileo', k: 'rw.form', l: 1, a: 'B', ok: true, m: 0, s: 40 },
        { r: 't/st.x.1/2/1/m/t', g: 'i', k: 'geo.circles', l: 1, a: 'B', ok: true, m: 0, s: 40 },
      ],
      met: ['f/frm-mars'],
    })
  it('comes back from storage with all it says', () => {
    expect(normalizeSatResults(JSON.parse(JSON.stringify([test('t', 5)])))).toEqual([test('t', 5)])
    expect(normalizeSatResults([{ ...test('t', 5), met: ['f/a', 7, null] }])[0]!.met).toEqual(['f/a'])
  })
  it('still knows which passages she met when its questions are gone', () => {
    const later = Array.from({ length: SAT_ROWS_KEPT }, (_, i) => result(`r${i}`, i + 10))
    const [old, next] = mergeSatResults([test('t', 5)], later)
    expect(old!.rows).toBeUndefined()
    expect(old!.met).toEqual(['f/frm-mars', 'b/rw-wic-0003', 'f/frm-galileo'])
    expect(next!.met).toBeUndefined()
    // Joined again with a copy from before, it is the same.
    expect(mergeSatResults([old!, ...later], [test('t', 5)])[0]).toEqual(old)
    expect(normalizeSatResults(JSON.parse(JSON.stringify([old])))).toEqual([old])
  })
})

describe('on the device and in a backup', () => {
  it('is saved, read back, and cleared by a reset', async () => {
    useStore.getState().addSatResult(result('a', 5))
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.satResults)!)).toEqual([result('a', 5)])
    useStore.setState({ satResults: [] })
    localStorage.setItem(STORAGE_KEYS.satResults, JSON.stringify([result('a', 5), { junk: true }]))
    await useStore.persist.rehydrate()
    expect(useStore.getState().satResults).toEqual([result('a', 5)])
    useStore.getState().resetProgress()
    expect(useStore.getState().satResults).toEqual([])
  })
  it('two windows open at once keep both results', async () => {
    const open = async () => {
      vi.resetModules()
      return (await import('./index')).useStore
    }
    const one = await open()
    const two = await open()
    expect(one).not.toBe(two)
    one.getState().addSatResult(result('a', 5))
    two.getState().addSatResult(result('b', 6))
    one.getState().addSatResult(result('c', 7))
    const ids = JSON.parse(localStorage.getItem(STORAGE_KEYS.satResults)!).map((r: SatResult) => r.id)
    expect(ids).toEqual(['a', 'b', 'c'])
    expect(one.getState().satResults).toHaveLength(3)
  })
  it('goes into a backup and comes back; an older backup leaves it alone', () => {
    const s = () => useStore.getState()
    s().addSatResult(result('a', 5))
    const file = s().exportJson()
    s().resetProgress()
    s().addSatResult(result('b', 6))
    expect(s().importJson(file, 'merge').ok).toBe(true)
    expect(s().satResults.map((r) => r.id)).toEqual(['a', 'b'])
    const { satResults: _none, ...old } = buildBackup(s())
    expect(s().importJson(JSON.stringify(old), 'replace').ok).toBe(true)
    expect(s().satResults.map((r) => r.id)).toEqual(['a', 'b'])
    expect(s().importJson(file, 'replace').ok).toBe(true)
    expect(s().satResults.map((r) => r.id)).toEqual(['a'])
  })
})

describe('recordSatAnswers', () => {
  const answer = (n: number, ok: boolean, more: Partial<SatAnswerRow> = {}): SatAnswerRow => ({ attemptId: `run.0.${n}`, skill: 'sat:geo.circles', ok, secs: 40, mode: 'normal', ...more })
  const s = () => useStore.getState()
  const xp = () => rewardsViewOf(s(), NOW).awards.reduce((n, a) => n + a.xp, 0)

  it('logs a question once, however often it is handed in', () => {
    s().recordSatAnswers([answer(0, true)], NOW)
    s().recordSatAnswers([answer(0, true), answer(1, false, { pattern: 'st_sign_lost' })], NOW)
    expect(s().events.map((e) => e.t)).toEqual(['final_answer', 'problem_done', 'final_answer', 'problem_done'])
    expect(s().events[3]).toMatchObject({ moduleId: 'sat', skill: 'sat:geo.circles', finalCorrect: false, steps: 0, firstTryRate: 0 })
    expect(xp()).toBe(10)
    const before = s().events
    s().recordSatAnswers([answer(0, true)], NOW)
    expect(s().events).toBe(before)
  })

  it('pays nothing for forty wrong answers, and ten for each right one, the twentieth too', () => {
    for (let i = 0; i < 40; i++) s().recordSatAnswers([answer(i, false)], NOW + i)
    expect(xp()).toBe(0)
    for (let i = 40; i < 60; i++) s().recordSatAnswers([answer(i, true)], NOW + i)
    expect(xp()).toBe(200)
    const view = computeRewards(s().events, s().rewards, 60, NOW + 100)
    expect(view.awards.some((a) => a.kind === 'mastered' || a.half)).toBe(false)
    expect(skillRings(s().events).get('sat:geo.circles')?.level).not.toBe('mastered')
  })

  it('squashes a mistake after three right answers, never by wrong ones', () => {
    s().recordSatAnswers([answer(0, false, { pattern: 'st_sign_lost' })], NOW)
    for (let i = 1; i < 5; i++) s().recordSatAnswers([answer(i, false)], NOW + i)
    const card = () => rewardsViewOf(s(), NOW + 100).cards.find((c) => c.pattern === 'st_sign_lost')!
    expect(card()).toMatchObject({ clean: 0, squashed: false })
    for (let i = 5; i < 8; i++) s().recordSatAnswers([answer(i, true)], NOW + i)
    expect(card().squashed).toBe(true)
  })

  it('moves the day streak in both modes, and leaves her settings and open problem alone', () => {
    s().setSettings({ testMode: true })
    const { settings, attempt } = s()
    s().recordSatAnswers([answer(0, false, { mode: 'timed' })], NOW)
    expect(s().streak.count).toBe(1)
    expect(s().settings).toBe(settings)
    expect(s().attempt).toBe(attempt)
  })
})
