/**
 * Draws the modules of a test. Everything counts the questions that are really there: a bank item is one, a generated
 * reading question is as many as it has passages in the test pool, and a math question with fresh numbers has no end.
 *
 * What a test never does: ask one question twice, ask another skill than planned, or start when a skill is short
 * (`canRun` says which). What it does when the pool is thin, in this order: new questions first; the next level of the
 * same skill when a level is short (`filled` in the module says how many); questions she has met, the oldest first. How
 * many of those there will be is known before the start (`seen`). Weak skills never steer a test. Pure.
 */
import { makeRng, mixSeed, type Rng } from '@/content/rng'
import type { SatSource } from '@/content/sat/registry'
import { getSatSkill, SAT_SKILLS } from '@/content/sat/skills'
import type { SatFormat, SatLevel, SatSection, SatSkillId } from '@/content/sat/types'
import { metKey, type SatResult } from '@/store/satResults'
import { APP_ITEMS, seeder, seedModule, type Draft, type SatItems } from './assemble'
import { dealLevels } from './deal'
import { modulePlan, stretchOf, testSections, type ModulePlan, type SatRoute, type TestKind } from './plan'
import type { SatModuleState, SatSlot } from './run'
import { metQuestions } from './stats'

const LEVELS: readonly SatLevel[] = [1, 2, 3]

type Template = SatSource & { kind: 'template' }

/** One question a test can ask: a bank item, or one passage of a template. */
interface Card {
  source: SatSource
  level: SatLevel
  /** `metKey` of the question. */
  key: string
  /** Nothing twice on one passage. */
  family: string
}

interface Stock {
  cards: Card[]
  /** Templates with fresh numbers every time. */
  endless: Template[]
}

// ---------------------------------------------------------------------------------------------------------------
// What is there
// ---------------------------------------------------------------------------------------------------------------

/** After so many draws without a new passage a template has shown them all: one is missed once in 100,000 times. */
const nothingNew = (found: number): number => 12 * found + 8

/** The passages a reading template has at a level, in the test pool. */
function passagesOf(source: Template, level: SatLevel, items: SatItems): string[] {
  // Always the same seeds, so that everybody counts the same.
  const rng = makeRng(0x5a7 + level)
  const found = new Set<string>()
  for (let idle = 0; idle < nothingNew(found.size); idle++) {
    const item = items.resolve(source.ref(rng.int(1, 0xffffffff), level, source.formats[0]!, 'test'))
    // It has nothing at this level. (A question that names no passage could come twice unnoticed: no test asks it.)
    if (item?.family === undefined) break
    if (!found.has(item.family)) idle = -1
    found.add(item.family)
  }
  return [...found].sort()
}

const stocks = new WeakMap<SatItems, Map<SatSkillId, Stock>>()

/** What the test pool holds of every skill. Counted once: the questions do not change while the app is open. */
function stocksOf(items: SatItems): Map<SatSkillId, Stock> {
  const known = stocks.get(items)
  if (known) return known
  const all = new Map<SatSkillId, Stock>()
  // A passage belongs to one skill, or two would count on the same one.
  const used = new Set<string>()
  for (const skill of items.skills()) {
    const stock: Stock = { cards: [], endless: [] }
    const add = (card: Card) => {
      if (!used.has(card.family)) stock.cards.push(card)
      used.add(card.family)
    }
    for (const source of items.pool(skill, 'test')) {
      if (source.kind === 'bank') {
        const key = `b/${source.id}`
        add({ source, level: source.level, key, family: source.family ?? key })
        continue
      }
      // Math makes fresh numbers; reading draws from the passages somebody wrote.
      if (!skill.startsWith('rw.')) stock.endless.push(source)
      else for (const level of source.levels) for (const family of passagesOf(source, level, items)) add({ source, level, key: `f/${family}`, family })
    }
    all.set(skill, stock)
  }
  stocks.set(items, all)
  return all
}

const stockOf = (skill: SatSkillId, items: SatItems): Stock => stocksOf(items).get(skill) ?? { cards: [], endless: [] }

/** How many different questions a test could ask of a skill (Infinity with fresh numbers). */
export function testStock(skill: SatSkillId, items: SatItems = APP_ITEMS): number {
  const { cards, endless } = stockOf(skill, items)
  return endless.length > 0 ? Infinity : cards.length
}

// ---------------------------------------------------------------------------------------------------------------
// Can it start?
// ---------------------------------------------------------------------------------------------------------------

/** What a whole section asks of each skill: in math at most, since the skills of a domain take turns. */
function sectionNeeds(section: SatSection): { skill: SatSkillId; need: number }[] {
  const parts = modulePlan(section).parts.map((p, i) => ({ id: p.id, count: p.count + modulePlan(section, 'easier').parts[i]!.count }))
  if (section === 'rw') return parts.map((p) => ({ skill: p.id as SatSkillId, need: p.count }))
  return parts.flatMap((p) => {
    const skills = SAT_SKILLS.filter((k) => k.domainId === p.id)
    return skills.map((k) => ({ skill: k.id, need: Math.ceil(p.count / skills.length) }))
  })
}

export interface TestOffer {
  /** False: this build has no such section (the store app has no reading), so show nothing about it. */
  exists: boolean
  /** She can start it. */
  ok: boolean
  /** The skills with too few questions, and how many a test needs. */
  short: { skill: SatSkillId; have: number; need: number }[]
  /** Why not, in words for her. Null when it can start. */
  reason: string | null
  questions: number
  /** Without the break. */
  limitSecs: number
  /** How many of its questions she has met before: exact, whichever second modules she gets. */
  seen: number
  /** The same in words for her, or null when all are new. */
  seenText: string | null
}

const SECTION_NAME: Record<SatSection, string> = { rw: 'Reading and Writing', math: 'Math' }

/** Can this test start, and what does she have to know before it does? */
export function canRun(kind: TestKind, section: SatSection | undefined, results: readonly SatResult[], items: SatItems = APP_ITEMS): TestOffer {
  const sections = testSections(kind, section)
  const plans = sections.flatMap((s) => [modulePlan(s), modulePlan(s, 'easier')])
  const questions = plans.reduce((n, p) => n + p.count, 0)
  const limitSecs = plans.reduce((n, p) => n + p.limitSecs, 0)
  const exists = sections.every((s) => items.skills().some((k) => getSatSkill(k)?.section === s))
  if (!exists) return { exists, ok: false, short: [], reason: null, questions, limitSecs, seen: 0, seenText: null }

  const needs = sections.flatMap(sectionNeeds)
  const short = needs.map((n) => ({ ...n, have: testStock(n.skill, items) })).filter((n) => n.have < n.need)
  const met = metQuestions(results)
  const seen = needs.reduce((n, { skill, need }) => {
    const { cards, endless } = stockOf(skill, items)
    return endless.length > 0 ? n : n + Math.max(0, need - cards.filter((c) => !met.has(c.key)).length)
  }, 0)
  const ok = short.length === 0
  return {
    exists,
    ok,
    short,
    reason: ok ? null : shortText(kind, sections, short),
    questions,
    limitSecs,
    seen: ok ? seen : 0,
    seenText: ok && seen > 0 ? seenWords(seen, questions) : null,
  }
}

function shortText(kind: TestKind, sections: readonly SatSection[], short: TestOffer['short']): string {
  const name = kind === 'full' ? 'full' : SECTION_NAME[sections[0]!]
  const what = short.some((s) => getSatSkill(s.skill)?.section === 'rw') ? 'passages' : 'questions'
  const list = short.map((s) => `${getSatSkill(s.skill)?.title ?? s.skill} (${s.have} of ${s.need})`).join(', ')
  return `The ${name} test opens when more ${what} are ready. Still short: ${list}.`
}

function seenWords(seen: number, questions: number): string {
  if (seen === questions) return `You have met all ${questions} of these questions before, so the count will look better than it would on new ones.`
  return `You have met ${seen} of these ${questions} questions before, so the count may look a little better than it would on new ones.`
}

// ---------------------------------------------------------------------------------------------------------------
// Drawing one module
// ---------------------------------------------------------------------------------------------------------------

/** A question she has met costs more than any number of levels off; one she met long ago costs less than a late one. */
const MET = 1_000_000
const MET_LATER = 10_000
/** Far less than a level off: a skill gives most of the level it has most of, so nothing runs out early. */
const SPREAD = 20

/** Which skills are asked, how often. In math the skills of a domain take turns, over both modules of the section. */
function skillCounts(plan: ModulePlan, earlier: readonly SatSlot[], runSeed: number): { skill: SatSkillId; count: number }[] {
  if (plan.section === 'rw') return plan.parts.map((p) => ({ skill: p.id as SatSkillId, count: p.count }))
  // The same order in both modules, so that the second goes on where the first stopped.
  const order = makeRng(mixSeed(runSeed, 0x7a)).shuffle(SAT_SKILLS)
  return plan.parts.flatMap((part) => {
    const skills = order.filter((k) => k.domainId === part.id).map((k) => ({ skill: k.id, count: 0, had: earlier.filter((s) => s.skill === k.id).length }))
    for (let i = 0; i < part.count; i++) {
      const next = skills.reduce((best, k) => (k.had + k.count < best.had + best.count ? k : best))
      next.count += 1
    }
    return skills.filter((k) => k.count > 0).map(({ skill, count }) => ({ skill, count }))
  })
}

export interface DrawInput {
  section: SatSection
  /** The second module: which one. Leave it out for the first. */
  route?: SatRoute
  /** The questions of the modules before this one, of both sections. */
  earlier: readonly SatSlot[]
  results: readonly SatResult[]
  /** The run's seed: the module's own is made from it. */
  seed: number
}

/** A module ready to be asked, or null when a skill is short. `seen`: how many of its questions she has met before. */
export function drawModule(input: DrawInput, items: SatItems = APP_ITEMS): { module: SatModuleState; seen: number } | null {
  const plan = modulePlan(input.section, input.route)
  // A template that turns out the same numbers too often could leave a slot empty: another seed then.
  for (let go = 0; go < 4; go++) {
    const rng = makeRng(mixSeed(input.seed, 0x100 + input.earlier.length * 8 + go))
    const slots = drawSlots(rng, plan, input, items)
    if (slots === null) return null
    if (slots.length < plan.count) continue
    const met = metQuestions(input.results)
    const off = LEVELS.reduce((n, l) => n + Math.max(0, plan.levels[l] - slots.filter((s) => s.level === l).length), 0)
    return {
      module: {
        section: plan.section,
        stage: plan.stage,
        ...(input.route ? { route: input.route } : {}),
        limitSecs: plan.limitSecs,
        usedSecs: 0,
        done: false,
        filled: off,
        slots,
      },
      seen: slots.filter((s) => met.has(metKey({ r: s.ref, f: s.family }) ?? '')).length,
    }
  }
  return null
}

function drawSlots(rng: Rng, plan: ModulePlan, { earlier, results, seed }: DrawInput, items: SatItems): SatSlot[] | null {
  const met = metQuestions(results)
  const times = [...new Set(met.values())].sort((a, b) => a - b)
  const age = new Map(times.map((t, i) => [t, i]))
  const metCost = (c: Card) => (met.has(c.key) ? MET + MET_LATER * age.get(met.get(c.key)!)! : 0)

  const taken = new Set(earlier.flatMap((s) => s.family ?? []))
  const inRun = new Set(earlier.flatMap((s) => metKey({ r: s.ref, f: s.family }) ?? []))
  const wanted = skillCounts(plan, earlier, seed).map(({ skill, count }) => {
    const stock = stockOf(skill, items)
    const cards = rng.shuffle(stock.cards.filter((c) => !taken.has(c.family) && !inRun.has(c.key))).sort((a, b) => metCost(a) - metCost(b))
    return { skill, count, cards, endless: stock.endless }
  })

  const dealt = dealLevels(
    wanted.map(({ count, cards, endless }) => {
      const costs = (level: SatLevel): number[] => {
        const mine = cards.filter((c) => c.level === level).map(metCost)
        const more = endless.some((s) => s.levels.includes(level)) ? new Array<number>(count).fill(0) : []
        const all = [...more, ...mine]
        const fresh = all.filter((c) => c === 0).length
        // A little chance, or every test would share the levels out in the same way.
        return all.map((c, i) => c + (SPREAD * (2 * i + 1)) / Math.max(1, fresh) + rng.next())
      }
      return { count, costs: { 1: costs(1), 2: costs(2), 3: costs(3) } }
    }),
    plan.levels,
  )
  if (!dealt) return null

  const uses = new Map<string, number>()
  for (const s of earlier) countUse(uses, s.ref)
  const usesOf = (s: SatSource) => uses.get(s.id) ?? 0
  const drafts: Draft[] = []
  /** The next question of a skill at a level, in a format if it can be. */
  const take = (i: number, level: SatLevel, format: SatFormat): Draft | null => {
    const { skill, cards, endless } = wanted[i]!
    const group = plan.section === 'math' ? `${level}` : `${stretchOf(skill)} ${level}`
    const atLevel = endless.filter((s) => s.levels.includes(level))
    const inFormat = atLevel.filter((s) => s.formats.includes(format))
    const fresh = inFormat.length > 0 ? inFormat : atLevel
    if (fresh.length > 0) {
      const least = Math.min(...fresh.map(usesOf))
      const source = rng.pick(fresh.filter((s) => usesOf(s) === least))
      uses.set(source.id, least + 1)
      return { source, skill, level, format: formatOf(source, format), test: true, group }
    }
    const mine = cards.filter((c) => c.level === level)
    if (mine.length === 0) return null
    // Cheapest first; among equals the kind of question she had least.
    const cheapest = metCost(mine[0]!)
    const equal = mine.filter((c) => metCost(c) === cheapest)
    const card = equal.reduce((best, c) => (usesOf(c.source) < usesOf(best.source) ? c : best))
    cards.splice(cards.indexOf(card), 1)
    uses.set(card.source.id, usesOf(card.source) + 1)
    return {
      source: card.source,
      skill,
      level,
      format: formatOf(card.source, format),
      test: true,
      ...(card.source.kind === 'template' ? { family: card.family } : {}),
      group,
    }
  }

  const places = dealt.flatMap((levels, i) => LEVELS.flatMap((level) => Array.from({ length: levels[level] }, () => ({ i, level }))))
  const canType = ({ i, level }: { i: number; level: SatLevel }) =>
    wanted[i]!.endless.some((s) => s.levels.includes(level) && s.formats.includes('typed'))
  const order = rng.shuffle(places)
  const typed = new Set(order.filter(canType).slice(0, plan.typed))
  // The typed ones first: fewer templates can make them.
  for (const place of [...typed, ...order.filter((p) => !typed.has(p))]) {
    const draft = take(place.i, place.level, typed.has(place) ? 'typed' : 'mc')
    if (draft) drafts.push(draft)
  }

  // Reading stretch by stretch, each from easy to hard; math from easy to hard. Equals in any order.
  const stretches = [...new Set(wanted.map((w) => stretchOf(w.skill)))]
  const rank = (d: Draft) => (plan.section === 'math' ? 0 : stretches.indexOf(stretchOf(d.skill)) * 10) + d.level
  const inOrder = rng.shuffle(drafts).sort((a, b) => rank(a) - rank(b))

  const seeds = seeder(rng, items, new Set(), {
    families: earlier.flatMap((s) => s.family ?? []),
    // Fresh numbers that came out as they did once before are not fresh.
    sigs: [...earlier.map((s) => s.sig), ...results.flatMap((r) => (r.rows ?? []).flatMap((row) => (metKey(row) === null ? [row.g] : [])))],
  })
  let spare = plan.count
  return seedModule(inOrder, seeds, (draft) => {
    spare -= 1
    const i = wanted.findIndex((w) => w.skill === draft.skill)
    const near = [...LEVELS].sort((a, b) => Math.abs(a - draft.level) - Math.abs(b - draft.level))
    if (spare < 0) return null
    for (const level of near) {
      const other = take(i, level, draft.format)
      if (other) return other
    }
    return null
  })
}

function countUse(uses: Map<string, number>, ref: string): void {
  const id = /^[tb]\/([^/]+)\.\d+\//.exec(ref)?.[1]
  if (id !== undefined) uses.set(id, (uses.get(id) ?? 0) + 1)
}

const formatOf = (source: SatSource, wanted: SatFormat): SatFormat =>
  source.kind === 'bank' ? source.format : source.formats.includes(wanted) ? wanted : source.formats[0]!
