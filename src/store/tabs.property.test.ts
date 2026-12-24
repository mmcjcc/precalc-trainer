/**
 * Random work in two tabs against the same work in one (docs/progress/app-safety.md).
 *
 * Two tabs over one storage do a random sequence of everything the store can do, while storage events arrive late or
 * never, tabs are closed and opened, the disk fills up for a while, days pass, and now and then both tabs act in the
 * same instant. A twin, alone in its own browser, does the same actions at the same times. At the end both tabs and
 * what is stored must hold exactly the twin's progress: every finished problem, XP, the goal and day streaks, the study
 * sets, the SAT results and the monsters, nothing missing and nothing twice. A plain list of the finished problems is kept besides, so a
 * mistake the twin shares would show too.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { eventKey, withoutLedger } from './ledger'
import type { SatResult } from './satResults'
import { Browser, finished, solve, type Tab } from './testTabs'
import type { Ev, PersistedState } from './types'

/** Sequences and actions in each. More for a longer hunt: TAB_RUNS=2000. */
const RUNS = Number(process.env.TAB_RUNS ?? 30)
const STEPS = 70
const FIRST_SEED = Number(process.env.TAB_SEED ?? 1)

const HOUR = 3_600_000
const DAY = 24 * HOUR
const START = new Date(2026, 6, 1, 15).getTime()
const SKILLS = ['ineq.linear', 'trig.unit', 'geo.angles']
const PATTERNS = ['no_sign_flip', 'flip_on_add', 'log_sum_split']

type State = ReturnType<Tab['state']>

function rngOf(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Her progress in a form two copies can be compared in: no ids drawn at random, no order that means nothing. */
function progressOf(tab: Tab, s: Pick<PersistedState, 'events' | 'weekly' | 'streak' | 'rewards' | 'studySets' | 'satResults' | 'settings'>, now: number) {
  const v = tab.rewardsViewOf(s, now)
  return {
    events: s.events.map((e) => `${eventKey(e)}${'property' in e ? `|${e.property}` : ''}`).sort(),
    weekly: withoutLedger(s.weekly),
    dayStreak: { lastDay: s.streak.lastDay, count: s.streak.count },
    goalDays: s.rewards.days,
    mastered: s.rewards.mastered,
    caught: s.rewards.caught ?? [],
    dashBest: s.rewards.dashBest ?? 0,
    today: v.today,
    goalStreak: v.streak,
    monsters: Object.fromEntries(v.cards.map((c) => [c.key, { count: c.count, clean: c.clean, squashed: c.squashed }])),
    xp: v.awards.reduce((n, a) => n + a.xp, 0),
    studySets: s.studySets.map((x) => ({ title: x.title, best: x.bestMatchMs ?? null, cards: x.cards.map((c) => c.term) })).sort((x, y) => x.title.localeCompare(y.title)),
    satRuns: s.satResults.map((r) => `${r.id} ${r.endedAt} ${r.modules[0]!.right}`),
    goal: s.settings.dailyGoal ?? 60,
  }
}

/** A finished SAT run of three questions, as session/sat/run.ts keeps it: its answers in the log, its result in the list. */
function satRun(s: State, id: string, right: readonly boolean[], at: number): void {
  s.recordSatAnswers(
    right.map((ok, i) => ({ attemptId: `${id}.0.${i}`, skill: 'sat:geo.circles', ok, ...(ok ? {} : { pattern: 'st_sign_lost' }), secs: 40, mode: 'normal' as const })),
    at,
  )
  const result: SatResult = {
    v: 1,
    id,
    kind: 'quick',
    mode: 'practice',
    startedAt: at - 120_000,
    endedAt: at,
    pauses: 0,
    awaySecs: 0,
    seenBefore: 0,
    modules: [{ section: 'math', stage: 0, limitSecs: null, usedSecs: 120, asked: right.length, right: right.filter(Boolean).length, blank: 0 }],
  }
  s.addSatResult(result)
}

async function sequence(seed: number): Promise<void> {
  const rng = rngOf(seed)
  const int = (n: number) => Math.floor(rng() * n)
  const pick = <T,>(xs: readonly T[]): T => xs[int(xs.length)]!
  let now = START
  let n = 0
  vi.setSystemTime(now)

  const web = new Browser()
  const tabs: Record<'a' | 'b', Tab> = { a: await web.open('a'), b: await web.open('b') }
  const twin = await new Browser().open('twin')
  const names = ['a', 'b'] as const
  let known = new Set<string>()
  let backup: { text: string; known: Set<string> } | null = null
  let full = false
  const log: string[] = []

  /**
   * One problem open in both tabs. While neither tab can know what the other does (a full disk, the same instant) both
   * could finish it, or one leave what the other finishes: safety.test.ts and tabs.test.ts have those cases.
   */
  const sameProblemOpen = () => tabs.a.state().attempt !== null && tabs.a.state().attempt?.id === tabs.b.state().attempt?.id
  const size = () => [...web.data].reduce((total, [k, v]) => total + k.length + v.length, 0)
  const tick = (ms = 20_000 + int(200_000)) => {
    now += ms
    vi.setSystemTime(now)
  }
  /** The twin has one place for an open problem and each tab its own: it borrows the tab's before each action. */
  const lend = async (tab: Tab) => {
    await tab.run(() => tab.syncTabs())
    const attempt = JSON.parse(JSON.stringify(tab.state().attempt)) as PersistedState['attempt']
    await twin.run(() => twin.useStore.setState({ attempt }))
  }
  /** One action in one copy. New study sets and cards get the same ids in the tab and in the twin. */
  const act = (where: Tab, from: string, fn: (s: State, of: Tab) => unknown) =>
    where.run((s) => {
      let k = 0
      vi.stubGlobal('crypto', { randomUUID: () => `${from}-${now}-${(k += 1)}` })
      return fn(s, where)
    })
  const both = async (tab: Tab, what: string, fn: (s: State, of: Tab) => unknown) => {
    log.push(`${tab.name} ${what}`)
    await lend(tab)
    await act(tab, tab.name, fn)
    await act(twin, tab.name, fn)
  }
  const setNamed = (s: State, title: string) => s.studySets.find((x) => x.title === title)?.id ?? 'none'

  // Two months of work before: every few days that pass, a start has something to fold. Each answer is wrong, so
  // no type is mastered: which day's problem completes a window depends on what a start has folded by then, in one tab
  // as well (store/rewards.ts `run`).
  for (let i = 0; i < 24; i++) {
    const at = START - 61 * DAY + i * 2.5 * DAY
    for (const tab of [tabs.a, twin]) await solve(tab, at, { skill: SKILLS[i % 3], pattern: PATTERNS[i % 2], wrong: true })
  }
  known = new Set(twin.state().events.flatMap((e) => (e.t === 'problem_done' ? [e.attemptId] : [])))

  /** Something she does in one tab. `safeOnly`: only what is right when this tab has not seen all of the other's work. */
  function action(tab: Tab, safeOnly: boolean, race = false): [string, (s: State, of: Tab) => unknown] {
    const at = now
    const open = tab.state().attempt
    const skill = pick(SKILLS)
    const pattern = pick(PATTERNS)
    const kind = int(safeOnly ? 13 : 23) - 1
    // A start folds the old events: in a race, one that the other tab's write must not undo or double.
    if (race && int(4) === 0) return ['boot', (_s, of) => of.bootStore(at)]
    if (kind < 0) {
      n += 1
      const id = `sat${n}`
      const right = [0, 1, 2].map(() => int(2) === 0)
      return [
        `SAT run ${n}`,
        (s, of) => {
          if (of !== twin) for (const i of right.keys()) known.add(`${id}.0.${i}`)
          satRun(s, id, right, at)
        },
      ]
    }
    if (kind < 7) {
      if (!open || kind === 6) {
        n += 1
        const problemId = `inequalities/${skill}@1/${n}`
        const mode = int(5) === 0 ? ('timed' as const) : ('normal' as const)
        const seed = String(n)
        return [`start ${n}`, (s) => s.startAttempt({ problemId, moduleId: 'inequalities', templateId: skill, skill, seed, difficulty: '', genVersion: 1, mode, now: at })]
      }
      if (kind === 0) return ['reject', (s) => s.rejectStep(pattern, at)]
      if (kind === 1) return ['final', (s) => s.recordFinalAnswer({ correct: true, now: at })]
      if (kind === 2) return ['answer property', (s) => s.answerProperty((s.attempt?.steps.length ?? 0) - 1, 'correct')]
      if (kind === 3) return ['line', (s) => s.acceptStep({ text: 'x < 1', now: at })]
      return [
        'finish',
        (s, of) => {
          if (of !== twin && s.attempt) known.add(s.attempt.id)
          s.finishAttempt({ now: at })
        },
      ]
    }
    if (kind === 7) return ['drill', (s) => s.recordDrillAnswer('drill', true, 'legal', at)]
    if (kind === 8) return ['study round', (s) => s.noteStudyRound('x', 'flash', at)]
    if (kind === 9) return ['catch', (s) => s.noteCatches([pattern])]
    if (kind === 10) {
      n += 1
      const title = `set ${n}`
      return [`make ${title}`, (s) => s.createStudySet({ title, cards: [{ term: 'a', definition: 'b' }], now: at })]
    }
    if (kind === 11) return ['line', (s) => s.acceptStep({ text: 'x < 2', now: at })]
    const title = pick(tab.state().studySets.map((x) => x.title).concat('none'))
    const day = tab.dayKey(at)
    const ms = 3000 + int(9000)
    const goal = pick([30, 60, 100] as const)
    switch (kind) {
      case 12:
        return [`delete ${title}`, (s) => s.deleteStudySet(setNamed(s, title))]
      case 13:
        return [`match ${title}`, (s) => s.recordStudyMatch(setNamed(s, title), ms, at)]
      case 14:
        return [`edit ${title}`, (s) => s.saveStudySet(setNamed(s, title), { title, cards: [{ term: 'c', definition: String(at) }], now: at })]
      case 15:
        return ['set done', (s) => s.noteSetDone({ setId: `s${at}`, done: ['x'], skipped: 0, now: at })]
      case 16:
        return ['dash', (s) => s.noteDashRun({ runner: 'r', score: ms, now: at })]
      case 17:
        return ['chest', (s) => s.openChest(day, at)]
      case 18:
        return [`goal ${goal}`, (s) => s.setSettings({ dailyGoal: goal })]
      default:
        return ['boot', (_s, of) => of.bootStore(at)]
    }
  }

  /** The disk has room again and both tabs have been used since. */
  async function catchUp(): Promise<void> {
    web.quota = Infinity
    full = false
    for (const name of [...names, ...names]) {
      await tabs[name].show()
      await tabs[name].run(() => tabs[name].useStore.setState({}))
      expect(tabs[name].state().storageOk).toBe(true)
    }
  }

  try {
    for (let i = 0; i < STEPS; i++) {
      tick()
      const name = pick(names)
      const tab = tabs[name]
      const what = rng()
      if (what < 0.72) {
        await both(tab, ...action(tab, full))
      } else if (what < 0.8) {
        await tabs[pick(names)].deliver()
      } else if (what < 0.83) {
        log.push('events lost')
        web.dropEvents()
      } else if (what < 0.86) {
        if (!full) {
          log.push(`${name} reopened`)
          tabs[name] = await web.open(name)
          await twin.run(() => twin.bootStore(now))
        }
      } else if (what < 0.89) {
        if (full) await catchUp()
        else if (!sameProblemOpen()) {
          log.push('disk full')
          full = true
          web.quota = size() + int(400)
        }
      } else if (what < 0.93) {
        // The same instant in both tabs, and a random mix of the two is stored.
        if (full) continue
        await catchUp()
        const x = action(tabs.a, true, true)
        tick(1)
        const y = action(tabs.b, true, true)
        if (sameProblemOpen()) continue
        log.push(`race: a ${x[0]}, b ${y[0]}`)
        await lend(tabs.a)
        await act(twin, 'a', x[1])
        await lend(tabs.b)
        await act(twin, 'b', y[1])
        await web.race(
          () => act(tabs.a, 'a', x[1]),
          () => act(tabs.b, 'b', y[1]),
          () => (rng() < 0.5 ? 'first' : 'second'),
        )
        await catchUp()
      } else if (what < 0.97) {
        await catchUp()
        const days = pick([1, 1, 1, 2, 5, 25])
        log.push(`${days} days pass`)
        tick(days * DAY)
      } else if (what < 0.985) {
        if (full) continue
        await tab.run(() => tab.syncTabs())
        backup = { text: await tab.run((s) => s.exportJson()), known: new Set(known) }
        log.push(`${name} backup`)
      } else if (backup && !full) {
        const mode = int(4) === 0 ? 'replace' : 'merge'
        const file = backup
        await both(tab, `import ${mode}`, (s) => s.importJson(file.text, mode))
        known = mode === 'replace' ? new Set(file.known) : new Set([...known, ...file.known])
      } else if (!full && int(3) === 0) {
        await both(tab, 'reset', (s) => s.resetProgress())
        known = new Set()
      }
    }

    await catchUp()
    tick(1000)
    for (const name of names) await both(tabs[name], 'boot', (_s, of) => of.bootStore(now))
    for (const name of names) await tabs[name].show()
    const want = progressOf(twin, twin.state(), now)
    const stored = Object.fromEntries((['events', 'weekly', 'streak', 'rewards', 'studySets', 'satResults', 'settings'] as const).map((k) => [k, web.get(`pct.${k}`)]))
    expect(progressOf(tabs.a, tabs.a.state(), now)).toEqual(want)
    expect(progressOf(tabs.b, tabs.b.state(), now)).toEqual(want)
    expect(progressOf(twin, stored as unknown as PersistedState, now)).toEqual(want)
    const ids = (tabs.a.state().events as Ev[]).filter((e) => e.t === 'problem_done').map((e) => ('attemptId' in e ? e.attemptId : ''))
    expect(new Set(ids).size).toBe(ids.length)
    expect(finished(tabs.a.state())).toBe(known.size)
  } catch (error) {
    throw new Error(`seed ${seed}\n${log.join('\n')}`, { cause: error })
  }
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: START })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it(`${RUNS} random sequences in two tabs end as they would in one`, async () => {
  for (let seed = FIRST_SEED; seed < FIRST_SEED + RUNS; seed++) await sequence(seed)
}, 60_000 + RUNS * 4000)
