/**
 * Building a practice run (assemble.ts): what it draws, in which order, and where the right answers stand. Made-up
 * sources for the rules, the app's own questions for the proof over 1,000 runs.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { loadSatItems, resolveSatItem, type SatSource } from '@/content/sat/registry'
import { SAT_RW_SKILLS, SAT_SKILLS } from '@/content/sat/skills'
import type { SatItem, SatLevel, SatSkillId } from '@/content/sat/types'
import { makeRng } from '@/content/rng'
import type { SatResult, SatResultRow } from '@/store'
import { APP_ITEMS, assemble, openMisses, type SatItems } from './assemble'
import { groupQuotas, skillRunLevels } from './plan'
import type { SatSlot } from './run'

const ALL: SatSkillId[] = [...SAT_SKILLS.map((k) => k.id), ...SAT_RW_SKILLS.map((k) => k.id)]
const PLACES = ['A', 'B', 'C', 'D'] as const

interface Fake {
  id: string
  skill: SatSkillId
  /** Bank rows only: a template has none. */
  bank?: { level: SatLevel; pool: 'test' | 'practice'; family?: string }
  levels?: SatLevel[]
  /** How often the right answer stands at A, as single templates really do. */
  atA?: number
  families?: number
}

/** Sources that need no item file. The right place of a question follows from its seed. */
function fakeItems(fakes: readonly Fake[], skills: readonly SatSkillId[] = ALL): SatItems {
  const byId = new Map(fakes.map((f) => [f.id, f]))
  const source = (f: Fake): SatSource =>
    f.bank
      ? { kind: 'bank', id: f.id, level: f.bank.level, format: 'mc', pool: f.bank.pool, ref: (salt) => `b/${f.id}.1/${(salt >>> 0).toString(36)}` }
      : {
          kind: 'template',
          id: f.id,
          levels: f.levels ?? [1, 2, 3],
          formats: ['mc', 'typed'],
          pools: ['test', 'practice'],
          ref: (seed, level, format, pool) => `t/${f.id}.1/${(seed >>> 0).toString(36)}/${level}/${format === 'mc' ? 'm' : 't'}/${pool === 'test' ? 't' : 'p'}`,
        }
  return {
    skills: () => [...skills],
    pool: (skill, pool) => fakes.filter((f) => f.skill === skill && (!pool || !f.bank || f.bank.pool === pool)).map(source),
    resolve: (ref) => {
      const m = /^([tb])\/(.+)\.1\/([0-9a-z]+)(?:\/([123])\/([mt])\/([tp]))?$/.exec(ref)
      const f = m && byId.get(m[2]!)
      if (!m || !f) return null
      const rng = makeRng(parseInt(m[3]!, 36))
      const place = f.atA !== undefined ? (rng.chance(f.atA) ? 0 : rng.int(1, 3)) : rng.int(0, 3)
      const family = f.bank?.family ?? (f.families ? `${f.id}-${rng.int(1, f.families)}` : undefined)
      const base = {
        ref,
        sig: ref,
        section: f.skill.startsWith('rw.') ? 'rw' : 'math',
        skill: f.skill,
        level: f.bank?.level ?? Number(m[4]),
        pool: f.bank?.pool ?? 'practice',
        sourceId: f.id,
        stimulus: [],
        question: 'q',
        solution: ['s'],
        ...(family ? { family } : {}),
      }
      return (m[5] === 't'
        ? { ...base, format: 'typed', accept: ['1'], traps: [] }
        : { ...base, format: 'mc', choices: PLACES.map((id, i) => ({ id, text: id, right: i === place, why: '' })) }) as unknown as SatItem
    },
  }
}

const templates = (skill: SatSkillId, n: number, more: Partial<Fake> = {}): Fake[] => Array.from({ length: n }, (_, i) => ({ id: `${skill}-${i}`, skill, ...more }))
const slotsOf = (r: { modules: { slots: SatSlot[] }[] }) => r.modules.flatMap((m) => m.slots)
const idOf = (ref: string) => ref.split('/')[1]!

function row(r: string, k: SatSkillId, ok: boolean, more: Partial<SatResultRow> = {}): SatResultRow {
  return { r, g: 'g', k, l: 2, a: 'A', ok, m: 0, s: 30, ...more }
}
function result(id: string, endedAt: number, rows: SatResultRow[]): SatResult {
  return { v: 1, id, kind: 'quick', mode: 'practice', startedAt: endedAt - 1, endedAt, pauses: 0, awaySecs: 0, seenBefore: 0, modules: [{ section: 'math', stage: 0, limitSecs: null, usedSecs: 0, asked: rows.length, right: 0, blank: 0 }], rows }
}

/** Where the right answers of a run stand; a typed question has no place. */
function places(slots: readonly SatSlot[], resolve: SatItems['resolve']): string[] {
  return slots.flatMap((s) => {
    const item = resolve(s.ref)!
    return item.format === 'mc' ? [item.choices.find((c) => c.right)!.id] : []
  })
}
function longestRow(list: readonly string[]): number {
  let best = 0
  let now = 0
  list.forEach((x, i) => {
    now = i > 0 && x === list[i - 1] ? now + 1 : 1
    best = Math.max(best, now)
  })
  return best
}

describe('groupQuotas', () => {
  const four = [0.35, 0.35, 0.15, 0.15].map((weight) => ({ weight }))
  it('gives each group its share, at least one, the rest by largest remainder', () => {
    expect(groupQuotas(makeRng(1), four, 8)).toEqual([3, 3, 1, 1])
    expect(groupQuotas(makeRng(1), four, 22)).toEqual([8, 8, 3, 3])
    expect(groupQuotas(makeRng(1), four, 10)).toEqual([4, 4, 1, 1])
    expect(groupQuotas(makeRng(1), four, 5).reduce((a, b) => a + b)).toBe(5)
  })
  it('with fewer questions than groups draws that many groups, one question each', () => {
    const q = groupQuotas(makeRng(3), four, 2)
    expect([...q].sort()).toEqual([0, 0, 1, 1])
  })
})

describe('what a run draws', () => {
  const math = fakeItems(SAT_SKILLS.flatMap((k) => templates(k.id, 3)))
  const both = fakeItems(ALL.flatMap((k) => templates(k, 3)))

  it('is the same run for the same seed, and another for another', () => {
    expect(assemble('quick', {}, [], 7, both)).toEqual(assemble('quick', {}, [], 7, both))
    expect(assemble('quick', {}, [], 7, both)).not.toEqual(assemble('quick', {}, [], 8, both))
  })

  it('quick: ten of one section by the test shares, or five and five', () => {
    const one = assemble('quick', { section: 'math' }, [], 5, math)
    expect(one.modules.map((m) => [m.section, m.slots.length])).toEqual([['math', 10]])
    const count = (d: string) => slotsOf(one).filter((s) => SAT_SKILLS.find((k) => k.id === s.skill)!.domainId === d).length
    expect([count('algebra'), count('advanced-math'), count('data-analysis'), count('geometry-trig')]).toEqual([4, 4, 1, 1])
    const two = assemble('quick', {}, [], 5, both)
    expect(two.modules.map((m) => [m.section, m.slots.length])).toEqual([
      ['rw', 5],
      ['math', 5],
    ])
  })

  it('quick: leans toward a weak skill of a domain', () => {
    const weak = [result('w', 10, Array.from({ length: 12 }, (_, i) => row(`t/x.1/${i + 1}/2/m/p`, 'geo.circles', false)))]
    const strong = [result('s', 10, Array.from({ length: 12 }, (_, i) => row(`t/x.1/${i + 1}/2/m/p`, 'geo.circles', true)))]
    const hits = (results: SatResult[]) =>
      Array.from({ length: 300 }, (_, i) => slotsOf(assemble('quick', { section: 'math' }, results, i + 1, math)).filter((s) => s.skill === 'geo.circles').length).reduce((a, b) => a + b, 0)
    expect(hits(weak)).toBeGreaterThan(2 * hits(strong))
  })

  it('skill: ten from easy to hard around her level, no template twice before each had its turn', () => {
    const run = assemble('skill', { skill: 'geo.circles' }, [], 9, fakeItems(templates('geo.circles', 4)))
    expect(slotsOf(run).map((s) => s.level)).toEqual([...skillRunLevels(2)])
    const uses = new Map<string, number>()
    for (const s of slotsOf(run)) uses.set(idOf(s.ref), (uses.get(idOf(s.ref)) ?? 0) + 1)
    expect([...uses.values()].sort()).toEqual([2, 2, 3, 3])
  })

  it('takes the nearest level a template has', () => {
    const run = assemble('skill', { skill: 'geo.circles' }, [], 9, fakeItems(templates('geo.circles', 2, { levels: [2] })))
    expect(new Set(slotsOf(run).map((s) => s.level))).toEqual(new Set([2]))
  })

  it('fills a skill with nothing left from its own domain, and counts it', () => {
    const bank = (id: string, skill: SatSkillId): Fake => ({ id, skill, bank: { level: 2, pool: 'practice' } })
    const run = assemble('quick', { section: 'rw' }, [], 4, fakeItems([bank('w1', 'rw.wic'), ...templates('rw.tsp', 3), ...templates('rw.trans', 1)]))
    expect(slotsOf(run)).toHaveLength(10)
    expect(slotsOf(run).filter((s) => s.skill === 'rw.wic').length).toBeLessThanOrEqual(1)
  })

  it('quick: stays ten long when a skill has fewer passages than its share', () => {
    const items = fakeItems([...templates('rw.trans', 1, { families: 1 }), ...templates('rw.tsp', 2), ...templates('rw.form', 2)])
    for (let seed = 1; seed <= 50; seed++) {
      const run = assemble('quick', { section: 'rw' }, [], seed, items)
      expect(slotsOf(run)).toHaveLength(10)
      expect(slotsOf(run).filter((s) => s.skill === 'rw.trans')).toHaveLength(1)
      expect(run.modules[0]!.filled).toBeGreaterThan(0)
    }
  })

  it('bank items: never twice, the unseen first, then the one seen longest ago; never a test item', () => {
    const items = fakeItems([
      ...['b1', 'b2', 'b3', 'b4'].map((id): Fake => ({ id, skill: 'rw.wic', bank: { level: 2, pool: 'practice' } })),
      { id: 'secret', skill: 'rw.wic', bank: { level: 2, pool: 'test' } },
    ])
    const all = assemble('skill', { skill: 'rw.wic' }, [], 3, items)
    expect(slotsOf(all).map((s) => idOf(s.ref)).sort()).toEqual(['b1.1', 'b2.1', 'b3.1', 'b4.1'])
    expect(all.seenBefore).toBe(0)
    // Met: b1 long ago, b2 lately. One slot of quick: an unseen one.
    const met = [result('old', 100, [row('b/b1.1/1', 'rw.wic', true)]), result('new', 200, [row('b/b2.1/1', 'rw.wic', true)])]
    for (let seed = 1; seed <= 30; seed++) {
      expect(['b3.1', 'b4.1']).toContain(idOf(slotsOf(assemble('quick', { section: 'rw', count: 1 }, met, seed, items))[0]!.ref))
    }
    const allMet = [...met, result('new2', 300, [row('b/b3.1/1', 'rw.wic', true), row('b/b4.1/1', 'rw.wic', true)])]
    const again = assemble('quick', { section: 'rw', count: 1 }, allMet, 5, items)
    expect(idOf(slotsOf(again)[0]!.ref)).toBe('b1.1')
    expect(again.seenBefore).toBe(1)
  })

  it('never builds two questions on one passage', () => {
    const items = fakeItems(templates('rw.trans', 2, { families: 4 }))
    for (let seed = 1; seed <= 50; seed++) {
      const families = slotsOf(assemble('skill', { skill: 'rw.trans' }, [], seed, items)).map((s) => s.family)
      expect(new Set(families).size).toBe(families.length)
      expect(families.length).toBe(8)
    }
  })

  it('gives nothing when there is nothing', () => {
    expect(assemble('quick', {}, [], 1, fakeItems([])).modules).toEqual([])
    expect(assemble('missed', {}, [], 1, math).modules).toEqual([])
  })
})

describe('what she missed', () => {
  const items = fakeItems([...templates('geo.circles', 1), { id: 'b1', skill: 'rw.wic', bank: { level: 3, pool: 'test' } }])
  const missed = [result('r', 50, [row('t/geo.circles-0.1/5/3/m/t', 'geo.circles', false, { l: 3 }), row('b/b1.1/2', 'rw.wic', false), row('t/gone.1/5/3/m/t', 'geo.circles', false)])]

  it('comes back as the same bank question, or as a sibling with new numbers; what is gone stays away', () => {
    expect(openMisses(missed, items)).toHaveLength(2)
    const slots = slotsOf(assemble('missed', {}, missed, 11, items))
    const bank = slots.find((s) => s.skill === 'rw.wic')!
    expect(idOf(bank.ref)).toBe('b1.1')
    expect(bank.redoOf).toBe('b/b1.1/2')
    const sibling = slots.find((s) => s.skill === 'geo.circles')!
    expect(sibling.ref).toMatch(/^t\/geo\.circles-0\.1\/[0-9a-z]+\/3\/m\/p$/)
    expect(sibling.redoOf).toBe('t/geo.circles-0.1/5/3/m/t')
  })
})

describe('where the right answers stand', () => {
  /**
   * She who reads nothing and picks the letter that was right least often so far in this run (practice shows it after
   * every question), ties by chance. Luck is 0.25.
   */
  function guesses(list: readonly string[]): number[] {
    const used = [0, 0, 0, 0]
    return list.map((p) => {
      const least = Math.min(...used)
      const mine = PLACES.filter((_, i) => used[i] === least)
      used[PLACES.indexOf(p as 'A')]! += 1
      return mine.includes(p as 'A') ? 1 / mine.length : 0
    })
  }

  /** Runs `make` that many times and checks every run. */
  function prove(name: string, runs: number, make: (seed: number) => SatSlot[], resolve: SatItems['resolve'], oneSkill = false) {
    const tally: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 }
    let worst = 0
    let asked = 0
    let hits = 0
    let last = 0
    for (let seed = 1; seed <= runs; seed++) {
      const list = places(make(seed * 7919), resolve)
      asked += list.length
      worst = Math.max(worst, longestRow(list))
      const hit = guesses(list)
      hits += hit.reduce((a, b) => a + b, 0) / runs / list.length
      last += hit.at(-1)! / runs
      for (const p of list) tally[p]! += 1
    }
    console.log(`${name}: ${asked} questions with choices in ${runs} runs, ${JSON.stringify(tally)}, longest row ${worst}, guessed ${hits.toFixed(3)}, on the last ${last.toFixed(3)}`)
    // Never the same place four times in a row.
    expect(worst).toBeLessThan(4)
    // Over all runs each place gets its quarter. (In a set of one skill it depends on its templates: of the six for linear
    // equations only two can ever put the right answer first, so the band there is the one the item files are held to.)
    const low = oneSkill ? 0.15 : 0.22
    const high = oneSkill ? 0.35 : 0.28
    for (const p of PLACES) {
      expect(tally[p]! / asked).toBeGreaterThan(low)
      expect(tally[p]! / asked).toBeLessThan(high)
    }
    // And inside one run counting the letters tells her nothing.
    expect(hits).toBeLessThan(0.3)
    expect(last).toBeLessThan(0.3)
  }

  it('spreads over the four places when every template puts the right answer at A 81 percent of the time', () => {
    const items = fakeItems(SAT_SKILLS.flatMap((k) => templates(k.id, 3, { atA: 0.81 })))
    prove('81 percent at A', 1000, (seed) => slotsOf(assemble('quick', { section: 'math' }, [], seed, items)), items.resolve)
  })

  it('goes to another source when one can only stand in the same place', () => {
    const items = fakeItems([...templates('geo.circles', 1, { atA: 1 }), ...templates('geo.circles', 1).map((f) => ({ ...f, id: 'free' }))])
    for (let seed = 1; seed <= 200; seed++) {
      const slots = slotsOf(assemble('skill', { skill: 'geo.circles' }, [], seed, items))
      expect(slots.length).toBe(10)
      expect(longestRow(places(slots, items.resolve))).toBeLessThan(4)
    }
  })

  describe('with the questions the app has', () => {
    beforeAll(() => loadSatItems({ drafts: true }), 120_000)
    const cases: [string, number, (seed: number) => SatSlot[]][] = [
      ['Quick 10, math', 1000, (seed) => slotsOf(assemble('quick', { section: 'math' }, [], seed))],
      ['Quick 10, both', 600, (seed) => slotsOf(assemble('quick', {}, [], seed))],
      ['Percentages', 600, (seed) => slotsOf(assemble('skill', { skill: 'psda.percentages' }, [], seed))],
      ['Linear equations', 600, (seed) => slotsOf(assemble('skill', { skill: 'alg.linear-eq-1v' }, [], seed))],
      ['Text structure and purpose', 1000, (seed) => slotsOf(assemble('skill', { skill: 'rw.tsp' }, [], seed))],
      ['Boundaries', 600, (seed) => slotsOf(assemble('skill', { skill: 'rw.boundaries' }, [], seed))],
    ]
    it.each(cases)('%s: %i runs', { timeout: 240_000 }, (name, runs, make) => prove(name, runs, make, resolveSatItem, !name.startsWith('Quick')))

    it('has every question of a run from the practice pool, and no question twice', () => {
      for (let seed = 1; seed <= 100; seed++) {
        const slots = slotsOf(assemble('quick', {}, [], seed, APP_ITEMS))
        expect(slots.length).toBe(10)
        expect(new Set(slots.map((s) => s.sig)).size).toBe(slots.length)
        for (const s of slots) expect(resolveSatItem(s.ref)!.pool).toBe('practice')
      }
    })
  })
})
