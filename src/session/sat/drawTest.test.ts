// @vitest-environment jsdom
/**
 * Drawing a test (drawTest.ts): made-up pools for the rules, and the app's own questions for the proof over 300 full
 * tests. The app's bank grows, so nothing here says how many questions it holds.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { checkSatItem } from '@/content/sat/checkItem'
import { BOUNDARY_FRAMES } from '@/content/sat/items/rw/rw.boundaries.frames'
import { FORM_FRAMES } from '@/content/sat/items/rw/rw.form.frames'
import { RS_CARDS } from '@/content/sat/items/rw/rw.rs.cards'
import { TRANSITION_FRAMES } from '@/content/sat/items/rw/rw.trans.frames'
import { loadSatItems, resolveSatItem, type SatSource } from '@/content/sat/registry'
import { getSatSkill, SAT_RW_SKILLS, SAT_SKILLS } from '@/content/sat/skills'
import type { SatItem, SatLevel, SatSkillId } from '@/content/sat/types'
import { makeRng } from '@/content/rng'
import type { SatResult } from '@/store'
import { metKey } from '@/store/satResults'
import { APP_ITEMS, type SatItems } from './assemble'
import { dealLevels, LEVEL_OFF } from './deal'
import { canRun, drawModule, testStock } from './drawTest'
import { modulePlan, routeFor, type SatRoute } from './plan'
import { resultOf, rightInTime, setAnswer, slotItem, type SatModuleState, type SatRunState, type SatSlot } from './run'
import { goTo, handIn, startNextModule, startTest } from './testRun'

const NOW = new Date(2026, 11, 20, 12).getTime()
const RW = SAT_RW_SKILLS.map((k) => k.id)
const MATH = SAT_SKILLS.map((k) => k.id)
const RW_NEEDS: Record<string, number> = { 'rw.wic': 9, 'rw.tsp': 4, 'rw.ctc': 2, 'rw.cid': 4, 'rw.coe-text': 4, 'rw.coe-data': 3, 'rw.inf': 3, 'rw.boundaries': 7, 'rw.form': 7, 'rw.trans': 6, 'rw.rs': 5 }
const levelsOf = (slots: readonly { level: SatLevel }[]) => [1, 2, 3].map((l) => slots.filter((s) => s.level === l).length)
const keyOf = (s: SatSlot) => metKey({ r: s.ref, f: s.family })

/** A pool of bank rows: how many of a skill at each level. `more`: rows of the practice pool, which no test may touch. */
function bank(counts: Partial<Record<SatSkillId, [number, number, number]>>): SatItems {
  const rows = Object.entries(counts).flatMap(([skill, by]) =>
    by.flatMap((n, i) =>
      (['test', 'practice'] as const).flatMap((pool) => Array.from({ length: n }, (_, k) => ({ id: `${skill}-${pool}-${i + 1}-${k}`, skill: skill as SatSkillId, level: (i + 1) as SatLevel, pool }))),
    ),
  )
  const byId = new Map(rows.map((r) => [r.id, r]))
  return {
    skills: () => Object.keys(counts) as SatSkillId[],
    pool: (skill, pool) =>
      rows
        .filter((r) => r.skill === skill && (!pool || r.pool === pool))
        .map((r): SatSource => ({ kind: 'bank', id: r.id, level: r.level, format: 'mc', pool: r.pool, family: `about ${r.id}`, ref: (salt) => `b/${r.id}.1/${salt.toString(36)}` })),
    resolve: (ref) => {
      const m = /^b\/(.+)\.1\/([0-9a-z]+)$/.exec(ref)
      const r = m && byId.get(m[1]!)
      if (!r) return null
      const right = makeRng(parseInt(m[2]!, 36)).int(0, 3)
      return {
        ref, sig: ref, section: 'rw', skill: r.skill, level: r.level, pool: r.pool, sourceId: r.id, family: `about ${r.id}`, stimulus: [], question: 'q', solution: ['s'],
        format: 'mc', choices: ['A', 'B', 'C', 'D'].map((id, i) => ({ id, text: id, right: i === right, why: '' })),
      } as unknown as SatItem
    },
  }
}
const pool = (each: (skill: SatSkillId) => [number, number, number]) => bank(Object.fromEntries(RW.map((k) => [k, each(k)])))
/** Just enough of each skill for one test, all of one level. */
const exactly = (level: 0 | 1 | 2) => pool((k) => [0, 1, 2].map((l) => (l === level ? RW_NEEDS[k]! : 0)) as [number, number, number])

const section = (items: SatItems, route: SatRoute, seed: number, results: SatResult[] = []) => {
  const one = drawModule({ section: 'rw', earlier: [], results, seed }, items)
  const two = one && drawModule({ section: 'rw', route, earlier: one.module.slots, results, seed }, items)
  return one && two ? { one: one.module, two: two.module, seen: one.seen + two.seen } : null
}

describe('the plan', () => {
  it('adds up: 27 and 22 questions, 64 and 70 minutes, the levels, the typed ones', () => {
    for (const [s, count, secs] of [['rw', 27, 32 * 60], ['math', 22, 35 * 60]] as const) {
      for (const route of [undefined, 'easier', 'harder'] as const) {
        const p = modulePlan(s, route)
        expect([p.count, p.levels[1] + p.levels[2] + p.levels[3], p.limitSecs]).toEqual([count, count, secs])
      }
    }
    const both = Object.fromEntries(modulePlan('rw').parts.map((p, i) => [p.id, p.count + modulePlan('rw', 'harder').parts[i]!.count]))
    expect(both).toEqual(RW_NEEDS)
    expect(modulePlan('math').typed + modulePlan('math', 'easier').typed).toBe(11)
  })
  it('gives the harder second module from 60 percent', () => {
    expect([routeFor(59, 100), routeFor(60, 100)]).toEqual(['easier', 'harder'])
    expect([routeFor(16, 27), routeFor(17, 27)]).toEqual(['easier', 'harder'])
    expect([routeFor(13, 22), routeFor(14, 22)]).toEqual(['easier', 'harder'])
    // Exactly 60 percent of an odd count, once some questions were changed under her.
    expect([routeFor(3, 5), routeFor(9, 15), routeFor(0, 0)]).toEqual(['harder', 'harder', 'easier'])
  })
})

describe('dealing the levels out', () => {
  const free = (n: number) => new Array<number>(n).fill(0)
  it('meets every count when that can be done, also when only one way is left', () => {
    // The second skill has hard ones only, so the first must give the easy and the medium.
    const needs = [
      { count: 2, costs: { 1: free(1), 2: free(1), 3: free(5) } },
      { count: 2, costs: { 1: [], 2: [], 3: free(2) } },
    ]
    expect(dealLevels(needs, { 1: 1, 2: 1, 3: 2 })).toEqual([{ 1: 1, 2: 1, 3: 0 }, { 1: 0, 2: 0, 3: 2 }])
  })
  it('takes the next level when one is short, and gives up only when a skill is short', () => {
    expect(dealLevels([{ count: 3, costs: { 1: free(1), 2: free(5), 3: free(5) } }], { 1: 2, 2: 1, 3: 0 })).toEqual([{ 1: 1, 2: 2, 3: 0 }])
    expect(dealLevels([{ count: 3, costs: { 1: free(1), 2: free(1), 3: [] } }], { 1: 2, 2: 1, 3: 0 })).toBeNull()
  })
  it('would rather be a level off than ask a dear one', () => {
    const dear = LEVEL_OFF * 5
    expect(dealLevels([{ count: 2, costs: { 1: [0, dear], 2: free(2), 3: [] } }], { 1: 2, 2: 0, 3: 0 })).toEqual([{ 1: 1, 2: 1, 3: 0 }])
  })
})

describe('can it run?', () => {
  it('says which skills are short, in numbers and in words', () => {
    const thin = pool((k) => (k === 'rw.ctc' ? [0, 1, 0] : k === 'rw.inf' ? [1, 1, 0] : [5, 5, 5]))
    const no = canRun('section', 'rw', [], thin)
    expect(no).toMatchObject({ exists: true, ok: false, questions: 54, limitSecs: 64 * 60 })
    expect(no.short).toEqual([{ skill: 'rw.ctc', have: 1, need: 2 }, { skill: 'rw.inf', have: 2, need: 3 }])
    expect(no.reason).toBe('The Reading and Writing test opens when more passages are ready. Still short: Cross-text connections (1 of 2), Inferences (2 of 3).')
    expect(startTest('section', 'rw', [], { seed: 1, now: NOW }, thin)).toBeNull()
  })
  it('does not offer what this edition does not have', () => {
    expect(canRun('section', 'math', [], pool(() => [5, 5, 5]))).toMatchObject({ exists: false, ok: false, reason: null })
    expect(canRun('full', undefined, [], pool(() => [5, 5, 5])).exists).toBe(false)
  })
  it('runs on exactly enough of every skill, whatever the levels, and writes down how many are off', () => {
    for (const level of [0, 1, 2] as const) {
      const items = exactly(level)
      expect(canRun('section', 'rw', [], items).ok).toBe(true)
      for (let seed = 1; seed <= 20; seed++) {
        const t = section(items, 'harder', seed)!
        const slots = [...t.one.slots, ...t.two.slots]
        expect(slots).toHaveLength(54)
        expect(new Set(slots.map(keyOf)).size).toBe(54)
        for (const k of RW) expect(slots.filter((s) => s.skill === k)).toHaveLength(RW_NEEDS[k]!)
        expect(t.one.filled).toBe(27 - modulePlan('rw').levels[(level + 1) as SatLevel])
        expect(t.two.filled).toBe(27 - modulePlan('rw', 'harder').levels[(level + 1) as SatLevel])
      }
    }
  })
  it('takes the next level of the same skill only for what is missing', () => {
    // 21 hard ones are wanted over both modules, and there are 19.
    const hard = (k: SatSkillId) => (k === 'rw.wic' ? 0 : k === 'rw.boundaries' ? 1 : 2)
    const items = pool((k) => [9, 9, hard(k)])
    for (let seed = 1; seed <= 20; seed++) {
      const t = section(items, 'harder', seed)!
      expect(t.one.filled).toBe(0)
      expect(t.two.filled).toBeGreaterThanOrEqual(2)
      // Each one missing is a medium one, and no skill had a hard one left where it gave another.
      expect(levelsOf(t.two.slots)).toEqual([3, 10 + t.two.filled, 14 - t.two.filled])
      for (const k of RW) {
        const is3 = (x: SatSlot) => x.skill === k && x.level === 3
        const left = hard(k) - t.one.slots.filter(is3).length - t.two.slots.filter(is3).length
        if (left > 0) expect(t.two.slots.filter((x) => x.skill === k && !is3(x)), k).toEqual([])
      }
    }
  })
})

describe('questions she has met', () => {
  /** She takes tests one after another, and every result counts for the next. */
  function career(items: SatItems, tests: number, seed: number) {
    const results: SatResult[] = []
    const all: { offer: ReturnType<typeof canRun>; seen: number; keys: (string | null)[] }[] = []
    for (let t = 0; t < tests; t++) {
      const offer = canRun('section', 'rw', results, items)
      const drawn = section(items, t % 2 ? 'easier' : 'harder', seed + t * 1000, results)!
      const slots = [...drawn.one.slots, ...drawn.two.slots]
      all.push({ offer, seen: drawn.seen, keys: slots.map(keyOf) })
      results.push({
        v: 1, id: `t${t}`, kind: 'section', mode: 'test', startedAt: t, endedAt: t + 1, pauses: 0, awaySecs: 0, seenBefore: 0, modules: [],
        rows: slots.map((s) => ({ r: s.ref, g: s.sig, f: s.family!, k: s.skill, l: s.level, a: 'A', ok: true, m: 0, s: 9 })),
      })
    }
    return all
  }

  it('come only when nothing new is left, the oldest first, and she is told exactly how many', () => {
    // Two tests and a half of every skill.
    const items = pool((k) => [0, 1, 2].map(() => Math.ceil((RW_NEEDS[k]! * 2.5) / 3)) as [number, number, number])
    for (let seed = 1; seed <= 15; seed++) {
      const tests = career(items, 6, seed)
      expect(tests.map((t) => t.seen)).toEqual(tests.map((t) => t.offer.seen))
      expect([tests[0]!.seen, tests[1]!.seen]).toEqual([0, 0])
      expect(tests[0]!.offer.seenText).toBeNull()
      expect(tests[2]!.seen).toBeGreaterThan(0)
      expect(tests[2]!.offer.seenText).toBe(`You have met ${tests[2]!.seen} of these 54 questions before, so the count may look a little better than it would on new ones.`)
      // Never one from the test before.
      tests.slice(1).forEach((t, i) => expect(t.keys.filter((k) => tests[i]!.keys.includes(k))).toEqual([]))
    }
  })
  it('a pool of one test is told to be all known the second time', () => {
    const items = exactly(1)
    const [, again] = career(items, 2, 3)
    expect(again!.offer).toMatchObject({ ok: true, seen: 54, seenText: 'You have met all 54 of these questions before, so the count will look better than it would on new ones.' })
    expect(again!.seen).toBe(54)
  })
  it('still count when their rows are gone from the results', () => {
    const items = exactly(1)
    const row = `b/rw.wic-test-2-0`
    const trimmed: SatResult = { v: 1, id: 'x', kind: 'section', mode: 'test', startedAt: 1, endedAt: 2, pauses: 0, awaySecs: 0, seenBefore: 0, modules: [], met: [row] }
    expect(canRun('section', 'rw', [trimmed], items).seen).toBe(1)
  })
})

describe('with the questions the app has', () => {
  beforeAll(() => loadSatItems(), 120_000)

  const DOMAIN = { rw: { craft: 15, info: 14, conventions: 14, expression: 11 }, math: { algebra: 15, 'advanced-math': 15, 'data-analysis': 7, 'geometry-trig': 7 } }
  const domains = (slots: readonly SatSlot[]) => {
    const out: Record<string, number> = {}
    for (const s of slots) out[getSatSkill(s.skill)!.domainId] = (out[getSatSkill(s.skill)!.domainId] ?? 0) + 1
    return out
  }
  /** Answers the open module: each question right with this chance, one in twenty blank. */
  function answer(run: SatRunState, chance: number, rng: ReturnType<typeof makeRng>): SatRunState {
    let now = run
    run.modules[run.at.module]!.slots.forEach((slot, i) => {
      now = goTo(now, i)
      if (rng.chance(0.05)) return
      const item = slotItem(slot)!
      const right = rng.chance(chance)
      now = setAnswer(now, item.format === 'mc' ? item.choices.find((c) => c.right === right)!.id : right ? item.accept[0]! : item.traps[0]!.value)
    })
    return now
  }

  it('counts every sentence and card of the test pool that somebody wrote', () => {
    const written = { 'rw.boundaries': BOUNDARY_FRAMES, 'rw.form': FORM_FRAMES, 'rw.trans': TRANSITION_FRAMES, 'rw.rs': RS_CARDS } as const
    for (const [skill, list] of Object.entries(written)) {
      const bankRows = APP_ITEMS.pool(skill as SatSkillId, 'test').filter((x) => x.kind === 'bank').length
      expect(testStock(skill as SatSkillId), skill).toBe(list.filter((x: { pool: string }) => x.pool === 'test').length + bankRows)
    }
  })

  it('the reading test can start, and says which skill stops it when not', () => {
    const offer = canRun('full', undefined, [])
    expect(offer.short).toEqual([])
    expect(offer).toMatchObject({ exists: true, ok: true, questions: 98, limitSecs: 134 * 60, seen: 0 })
    for (const k of RW) expect(testStock(k), k).toBeGreaterThanOrEqual(RW_NEEDS[k]!)
    for (const k of MATH) expect(testStock(k), k).toBeGreaterThanOrEqual(3)
  })

  it('300 full tests: the blueprint, no question twice, the rule for the second module, the time and the words', { timeout: 900_000 }, () => {
    const places: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 }
    const routes: Record<string, number> = {}
    const checked = new Set<string>()
    let filled = 0
    let worst = 0
    let slowest = 0
    for (let n = 1; n <= 300; n++) {
      const rng = makeRng(n * 104729)
      const chance = 0.35 + rng.next() * 0.55
      const start = performance.now()
      let run = startTest('full', undefined, [], { seed: n * 7919, now: NOW })!
      slowest = Math.max(slowest, performance.now() - start)
      while (run.finishedAt === undefined) {
        const answered = answer(startNextModule(run, NOW), chance, rng)
        const start = performance.now()
        run = handIn(answered, [], NOW)
        slowest = Math.max(slowest, performance.now() - start)
      }

      expect(run.modules.map((m) => [m.section, m.stage, m.slots.length, m.limitSecs])).toEqual([
        ['rw', 1, 27, 1920],
        ['rw', 2, 27, 1920],
        ['math', 1, 22, 2100],
        ['math', 2, 22, 2100],
      ])
      const slots = run.modules.flatMap((m) => m.slots)
      expect(domains(slots.filter((s) => s.skill.startsWith('rw.')))).toEqual(DOMAIN.rw)
      expect(domains(slots.filter((s) => !s.skill.startsWith('rw.')))).toEqual(DOMAIN.math)
      // No question and no passage twice.
      expect(new Set(slots.map((s) => s.sig)).size).toBe(98)
      const passages = slots.flatMap((s) => s.family ?? [])
      expect(new Set(passages).size).toBe(passages.length)

      run.modules.forEach((m, i) => {
        const first = m.stage === 2 ? run.modules[i - 1]! : null
        if (first) {
          // Counted here by hand, not with the engine's own function.
          const right = first.slots.filter((s) => {
            const item = slotItem(s)!
            return s.answer !== null && (item.format === 'mc' ? item.choices.find((c) => c.id === s.answer)!.right : item.accept.includes(s.answer))
          }).length
          expect(rightInTime(first).right).toBe(right)
          expect(m.route).toBe(right / first.slots.length >= 0.6 ? 'harder' : 'easier')
          routes[`${m.section} ${m.route}`] = (routes[`${m.section} ${m.route}`] ?? 0) + 1
        } else expect(m.route).toBeUndefined()
        checkModule(m)
      })
      for (const s of slots) {
        const item = resolveSatItem(s.ref)!
        expect(item.pool).toBe('test')
        if (item.format === 'mc') places[item.choices.find((c) => c.right)!.id]! += 1
        if (checked.has(s.sig)) continue
        checked.add(s.sig)
        // The length of a passage, the choices, the explanations: everything an item is held to.
        if (item.section === 'rw' || n % 10 === 0) expect(checkSatItem(item), s.ref).toEqual([])
      }
    }

    function checkModule(m: SatModuleState) {
      const plan = modulePlan(m.section, m.route)
      const want = [plan.levels[1], plan.levels[2], plan.levels[3]]
      const have = levelsOf(m.slots)
      // A pool that is short of a level shows in the record, question by question.
      expect(have.reduce((sum, h, i) => sum + Math.max(0, want[i]! - h), 0)).toBe(m.filled)
      filled += m.filled
      if (m.section === 'rw') {
        const order = plan.parts.map((p) => (p.id === 'rw.form' ? 'rw.boundaries' : p.id))
        const stretch = m.slots.map((s) => order.indexOf(s.skill === 'rw.form' ? 'rw.boundaries' : s.skill))
        expect(stretch).toEqual([...stretch].sort((a, b) => a - b))
        for (const p of plan.parts) expect(m.slots.filter((s) => s.skill === p.id)).toHaveLength(p.count)
        m.slots.forEach((s, i) => i > 0 && stretch[i] === stretch[i - 1] && expect(s.level).toBeGreaterThanOrEqual(m.slots[i - 1]!.level))
      } else {
        expect(m.slots.map((s) => s.level)).toEqual(m.slots.map((s) => s.level).sort())
        for (const p of plan.parts) expect(m.slots.filter((s) => getSatSkill(s.skill)!.domainId === p.id)).toHaveLength(p.count)
      }
      expect(m.slots.filter((s) => resolveSatItem(s.ref)!.format === 'typed')).toHaveLength(plan.typed)
      let row = 0
      let before = ''
      for (const s of m.slots) {
        const item = resolveSatItem(s.ref)!
        if (item.format !== 'mc') continue
        const place = item.choices.find((c) => c.right)!.id
        row = place === before ? row + 1 : 1
        before = place
        worst = Math.max(worst, row)
      }
    }

    console.log(`300 full tests: ${checked.size} different questions, right answers ${JSON.stringify(places)}, longest row ${worst}, second modules ${JSON.stringify(routes)}, ${filled} questions a level off, slowest draw ${Math.round(slowest)} ms`)
    expect(worst).toBeLessThan(4)
    const asked = Object.values(places).reduce((a, b) => a + b, 0)
    for (const n of Object.values(places)) {
      expect(n / asked).toBeGreaterThan(0.22)
      expect(n / asked).toBeLessThan(0.28)
    }
    expect(Object.keys(routes)).toHaveLength(4)
  })

  it('in math the skills of a domain take turns, and so do the templates of a skill', () => {
    for (let seed = 1; seed <= 40; seed++) {
      let run = startTest('section', 'math', [], { seed, now: NOW })!
      run = handIn(run, [], NOW)
      const slots = run.modules.flatMap((m) => m.slots)
      for (const domain of Object.keys(DOMAIN.math)) {
        const counts = SAT_SKILLS.filter((k) => k.domainId === domain).map((k) => slots.filter((s) => s.skill === k.id).length)
        expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1)
      }
    }
  })

  it('test after test: as many without a repeat as the pool holds, then exactly as many known ones as she was told', { timeout: 300_000 }, () => {
    const whole = Math.min(...RW.map((k) => Math.floor(testStock(k) / RW_NEEDS[k]!)))
    expect(whole).toBeGreaterThanOrEqual(1)
    for (let seed = 1; seed <= 10; seed++) {
      const rng = makeRng(seed)
      const results: SatResult[] = []
      let before: (string | null)[] = []
      const off: number[] = []
      for (let t = 0; t < whole + 2; t++) {
        const offer = canRun('full', undefined, results)
        let run = startTest('full', undefined, results, { seed: seed * 31 + t, now: NOW + t })!
        while (run.finishedAt === undefined) run = handIn(answer(startNextModule(run, NOW), 0.8, rng), results, NOW + t)
        expect(run.seenBefore).toBe(offer.seen)
        if (t < whole) expect(offer.seen).toBe(0)
        else expect(offer.seenText).toContain(`${offer.seen} of these 98`)
        const keys = run.modules.flatMap((m) => m.slots.map(keyOf)).filter((k) => k !== null)
        // Nothing of the test before as long as the pool holds two.
        if (whole >= 2) expect(keys.filter((k) => before.includes(k))).toEqual([])
        before = keys
        off.push(run.modules.reduce((n, m) => n + m.filled, 0))
        results.push(resultOf(run, NOW + t)!)
      }
      if (seed === 1) console.log(`tests in a row: ${whole} without a repeat; a level off, test by test: ${off.join(', ')}`)
    }
  })

  it('is the same test for the same seed', () => {
    const make = (seed: number) => handIn(startTest('full', undefined, [], { seed, now: NOW })!, [], NOW)
    expect(make(5)).toEqual(make(5))
    expect(make(5).modules).not.toEqual(make(6).modules)
    expect(APP_ITEMS.skills()).toHaveLength(RW.length + MATH.length)
  })
})
