/**
 * Builds a practice run: which questions, in which order (drawTest.ts builds the tests). Pure: the same results and seed
 * give the same run.
 *
 * Two passes. First every slot gets a source (a template or a bank item), a level and a format, and the slots are put in
 * order, easy to hard. Then each source gets its seed, one slot after another, chosen so that the right answers spread
 * over the four places: number choices stand in order of size, so a template's right answer can sit in the same place
 * most of the time, and a run of three A's would teach her to pick A.
 */
import { parseRef } from '@/content/sat/build'
import { resolveSatItem, satPool, type SatSource } from '@/content/sat/registry'
import { satSkillIds } from '@/content/sat/skills'
import type { SatFormat, SatItem, SatLevel, SatPool, SatSection, SatSkillId } from '@/content/sat/types'
import { makeRng, type Rng } from '@/content/rng'
import type { SatResult } from '@/store/satResults'
import { groupQuotas, PRACTICE_COUNT, SECTION_ORDER, skillRunLevels, takeOne, typedPlaces } from './plan'
import type { SatModuleState, SatSlot } from './run'
import { ALL_DOMAINS, domainOfSkill, missedList, seenBankItems, skillStats, type Miss } from './stats'

/** Where the questions come from: the registry in the app, made-up sources in tests. */
export interface SatItems {
  skills: () => SatSkillId[]
  pool: (skill: SatSkillId, pool?: SatPool) => SatSource[]
  resolve: (ref: string) => SatItem | null
}

/** The app's own questions (after `loadSatItems()`). */
export const APP_ITEMS: SatItems = { skills: satSkillIds, pool: satPool, resolve: resolveSatItem }

export type PracticeKind = 'quick' | 'skill' | 'missed'

export interface AssembleOptions {
  /** 'quick': one section, or both, half and half (the default). */
  section?: SatSection | 'both'
  /** 'skill': which. */
  skill?: SatSkillId
  /** 'missed' and 'quick': fewer than ten. */
  count?: number
  /** The run this seed gives, for a page that has said how many questions it has. */
  seed?: number
}

export interface Assembled {
  /** Sections with no question at all are left out: none means there is nothing to practise. */
  modules: SatModuleState[]
  /** Questions she has met before, word for word. */
  seenBefore: number
}

/** A slot before it has its seed. */
export interface Draft {
  source: SatSource
  skill: SatSkillId
  level: SatLevel
  format: SatFormat
  redoOf?: string
  /** Tests: drawn from the test pool. */
  test?: true
  /** Tests: the one passage of its template that is meant. */
  family?: string
  /** Tests: only questions of one group may change places. */
  group?: string
}

/** The skills with something to practise on. */
export function practiceSkills(items: SatItems = APP_ITEMS): SatSkillId[] {
  return items.skills().filter((skill) => items.pool(skill, 'practice').length > 0)
}

/** A source at a level and in a format, for the list of those with nothing new left. */
const sourceKey = (d: Draft): string => [d.source.kind, d.source.id, d.level, d.format, d.redoOf ?? '', d.family ?? ''].join('/')

const nearest = (levels: readonly SatLevel[], want: SatLevel): SatLevel =>
  levels.reduce((best, l) => (Math.abs(l - want) < Math.abs(best - want) ? l : best), levels[0]!)

/** First pass: which source each slot gets. One picker per run, so it knows what the run has already. `empty`: the sources with nothing new left. */
function picker(rng: Rng, items: SatItems, seen: ReadonlyMap<string, number>, empty: ReadonlySet<string>) {
  const uses = new Map<string, number>()
  return {
    /** A source of this skill, or null when it has nothing left (every bank item is in the run already). */
    pick(skill: SatSkillId, level: SatLevel, format: SatFormat): Draft | null {
      const options = items
        .pool(skill, 'practice')
        .filter((s) => s.kind === 'template' || !uses.has(`b/${s.id}`))
        .map((source) => {
          const gets = source.kind === 'bank' ? source.level : nearest(source.levels, level)
          const as = source.kind === 'bank' ? source.format : source.formats.includes(format) ? format : source.formats[0]!
          return {
            draft: { source, skill, level: gets, format: as },
            // Smaller is better, one after another: not used in this run and new to her, the level, the format, long ago.
            // A question she has met word for word comes after a template's second turn.
            rank: [
              source.kind === 'template' ? (uses.get(`t/${source.id}`) ?? 0) : seen.has(source.id) ? 2 : 0,
              Math.abs(gets - level),
              as === format ? 0 : 1,
              source.kind === 'bank' ? (seen.get(source.id) ?? 0) : 0,
              rng.next(),
            ],
          }
        })
        .filter((o) => !empty.has(sourceKey(o.draft)))
      options.sort((a, b) => a.rank.reduce((d, x, i) => d || x - b.rank[i]!, 0))
      const best = options[0]?.draft
      if (!best) return null
      const key = `${best.source.kind === 'bank' ? 'b' : 't'}/${best.source.id}`
      uses.set(key, (uses.get(key) ?? 0) + 1)
      return best
    },
  }
}

/** Who stands in for a skill with nothing left: the others of its section, those of its domain first. */
function otherSkills(rng: Rng, items: SatItems, skill: SatSkillId): SatSkillId[] {
  const domain = domainOfSkill(skill)
  const others = rng.shuffle(practiceSkills(items).filter((k) => k !== skill && domainOfSkill(k)?.section === domain?.section))
  return others.sort((a, b) => Number(domainOfSkill(b) === domain) - Number(domainOfSkill(a) === domain))
}

/** Ten questions of a section: its domains by their share of the test, the skills in a domain by how weak they are. */
function quickDrafts(rng: Rng, items: SatItems, results: readonly SatResult[], section: SatSection, count: number, pick: ReturnType<typeof picker>['pick']) {
  const stat = skillStats(results)
  const domains = rng.shuffle(
    ALL_DOMAINS.filter((d) => d.section === section)
      .map((d) => ({ weight: d.share, skills: practiceSkills(items).filter((k) => domainOfSkill(k) === d) }))
      .filter((d) => d.skills.length > 0),
  )
  const quota = groupQuotas(rng, domains, count)
  const wanted: SatSkillId[] = []
  domains.forEach((domain, i) => {
    let turn = domain.skills
    for (let k = 0; k < quota[i]!; k++) {
      if (turn.length === 0) turn = domain.skills
      const { picked, rest } = takeOne(rng, turn, (skill) => 1 - stat(skill).est)
      turn = rest
      wanted.push(picked)
    }
  })
  const typed = typedPlaces(rng, wanted.length, section)
  const drafts: Draft[] = []
  let filled = 0
  for (const [i, skill] of wanted.entries()) {
    for (const k of [skill, ...otherSkills(rng, items, skill)]) {
      const draft = pick(k, stat(k).level, typed[i] ? 'typed' : 'mc')
      if (!draft) continue
      if (k !== skill) filled += 1
      drafts.push(draft)
      break
    }
  }
  return { drafts, filled }
}

function skillDrafts(rng: Rng, results: readonly SatResult[], skill: SatSkillId, pick: ReturnType<typeof picker>['pick']): Draft[] {
  const levels = skillRunLevels(skillStats(results)(skill).level)
  const typed = typedPlaces(rng, levels.length, domainOfSkill(skill)?.section ?? 'math')
  return levels.flatMap((level, i) => pick(skill, level, typed[i] ? 'typed' : 'mc') ?? [])
}

/** The misses that can come back, newest first: their template or bank item is still in the app. */
export function openMisses(results: readonly SatResult[], items: SatItems = APP_ITEMS): Miss[] {
  return missedList(results).filter((m) => redoDraft(m, items) !== null)
}

function redoDraft(miss: Miss, items: SatItems): Draft | null {
  const ref = parseRef(miss.ref)
  if (!ref) return null
  const source = items.pool(miss.skill).find((s) => s.kind === ref.kind && s.id === ref.id)
  if (!source || !items.skills().includes(miss.skill)) return null
  if (source.kind === 'bank') return { source, skill: miss.skill, level: source.level, format: source.format, redoOf: miss.ref }
  if (ref.kind !== 'template') return null
  const format = source.formats.includes(ref.format) ? ref.format : source.formats[0]!
  return { source, skill: miss.skill, level: nearest(source.levels, ref.level), format, redoOf: miss.ref }
}

/** Seeds tried for a slot before another slot goes first, or its answer stands elsewhere. */
const TRIES = 60
/** ... and when one passage of a template with a handful of them is meant. */
const TRIES_FAMILY = 400
/** The right answer never stands in the same place this many times in a row. */
const TOO_MANY = 4
const PLACES = ['A', 'B', 'C', 'D'] as const

/** A question for a slot. `wanted`: its right answer stands where it should (a typed one has no place). */
interface Found {
  item: SatItem
  place: string | null
  wanted: boolean
}

/** Second pass: seeds, with the right answers spread over the four places. `taken`: what may not come again. */
export function seeder(rng: Rng, items: SatItems, empty: Set<string>, taken: { families?: Iterable<string>; sigs?: Iterable<string> } = {}) {
  const past: string[] = []
  const families = new Set<string>(taken.families)
  const sigs = new Set<string>(taken.sigs)

  const tooMany = (place: string) => past.length >= TOO_MANY - 1 && past.slice(1 - TOO_MANY).every((p) => p === place)

  // Each place is drawn by itself, whatever came before: practice shows her the right letter after every question, so a
  // run that holds each letter equally often could be counted out. A place that no question could take is drawn again
  // later, or places that few templates can reach would come too seldom.
  const owed: string[] = []
  function draw(): string {
    const i = owed.findIndex((p) => !tooMany(p))
    return i >= 0 ? owed.splice(i, 1)[0]! : rng.pick(PLACES.filter((p) => !tooMany(p)))
  }
  let wanted = draw()

  /** A question of this draft, its right answer in the wanted place if it can be, or null when none may be used. */
  function find(draft: Draft, anyPlace: boolean): Found | null {
    const { source } = draft
    // Looking again in a source that had nothing new would only cost her time.
    if (empty.has(sourceKey(draft))) return null
    let best: Found | null = null
    let any = false
    const missed = draft.redoOf !== undefined && draft.source.kind === 'template' ? items.resolve(draft.redoOf)?.sig : undefined
    for (let t = 0; t < (draft.family === undefined ? TRIES : TRIES_FAMILY); t++) {
      const seed = rng.int(1, 0xffffffff)
      // A template question she missed comes back from the practice pool, whichever pool it was in.
      const ref = source.kind === 'bank' ? source.ref(seed) : source.ref(seed, draft.level, draft.format, draft.test ? 'test' : 'practice')
      const item = items.resolve(ref)
      if (!item) {
        if (source.kind === 'bank') break
        continue
      }
      if (draft.family !== undefined && item.family !== draft.family) continue
      if (item.sig === missed || sigs.has(item.sig) || (item.family !== undefined && families.has(item.family))) {
        // Another order of the choices is still the same passage.
        if (source.kind === 'bank') break
        continue
      }
      any = true
      if (item.format === 'typed') return { item, place: null, wanted: true }
      const place = item.choices.find((c) => c.right)!.id
      if (tooMany(place) && !anyPlace) continue
      if (place === wanted) return { item, place, wanted: true }
      best ??= { item, place, wanted: false }
    }
    if (!any) empty.add(sourceKey(draft))
    return best
  }

  return {
    find,
    take({ item, place }: Found, draft: Draft): SatSlot {
      sigs.add(item.sig)
      if (item.family !== undefined) families.add(item.family)
      if (place !== null) {
        past.push(place)
        if (place !== wanted) owed.push(wanted)
        wanted = draw()
      }
      return {
        ref: item.ref,
        sig: item.sig,
        ...(item.family !== undefined ? { family: item.family } : {}),
        skill: item.skill,
        level: item.level,
        answer: null,
        struck: [],
        marked: false,
        secs: 0,
        ...(draft.redoOf !== undefined ? { redoOf: draft.redoOf } : {}),
      }
    },
  }
}

export function seedModule(drafts: readonly Draft[], seeds: ReturnType<typeof seeder>, instead: (draft: Draft) => Draft | null): SatSlot[] {
  const left = [...drafts]
  const slots: SatSlot[] = []
  const put = (i: number, found: Found | null): boolean => {
    if (!found) return false
    slots.push(seeds.take(found, left[i]!))
    left.splice(i, 1)
    return true
  }
  while (left.length > 0) {
    const first = seeds.find(left[0]!, false)
    if (!first?.wanted) {
      // Its answer cannot stand where it should: another question of the same level that can goes first.
      const { level, group } = left[0]!
      const swapped = left.some((draft, i) => {
        if (i === 0 || draft.level !== level || draft.group !== group || draft.format !== 'mc') return false
        const found = seeds.find(draft, false)
        return found?.wanted === true && put(i, found)
      })
      if (swapped) continue
    }
    if (put(0, first)) continue
    // It can only stand in the same place a fourth time: a later one goes first.
    if (left.some((draft, i) => i > 0 && draft.group === left[0]!.group && put(i, seeds.find(draft, false)))) continue
    const other = instead(left[0]!)
    if (other) {
      left[0] = other
      continue
    }
    // Nothing else to ask: better the place a fourth time than no question. A repeated passage is left out.
    if (!put(0, seeds.find(left[0]!, true))) left.shift()
  }
  return slots
}

export function assemble(kind: PracticeKind, opts: AssembleOptions, results: readonly SatResult[], seed: number, items: SatItems = APP_ITEMS): Assembled {
  const rng = makeRng(seed || 1)
  const seen = seenBankItems(results)
  const empty = new Set<string>()
  const { pick } = picker(rng, items, seen, empty)
  const count = opts.count ?? PRACTICE_COUNT
  const planned: { section: SatSection; drafts: Draft[]; filled: number }[] = []

  if (kind === 'skill' && opts.skill) {
    const section = domainOfSkill(opts.skill)?.section ?? 'math'
    planned.push({ section, drafts: skillDrafts(rng, results, opts.skill, pick), filled: 0 })
  } else if (kind === 'missed') {
    const drafts = openMisses(results, items)
      .slice(0, count)
      .flatMap((m) => redoDraft(m, items) ?? [])
    for (const section of SECTION_ORDER) planned.push({ section, drafts: drafts.filter((d) => domainOfSkill(d.skill)?.section === section), filled: 0 })
  } else if (kind === 'quick') {
    const want = opts.section ?? 'both'
    const have = SECTION_ORDER.filter((s) => (want === 'both' || want === s) && practiceSkills(items).some((k) => domainOfSkill(k)?.section === s))
    have.forEach((section, i) => {
      const share = Math.floor(count / have.length) + (i < count % have.length ? 1 : 0)
      planned.push({ section, ...quickDrafts(rng, items, results, section, share, pick) })
    })
  }

  // Easy to hard inside each section, as on the test (a missed run keeps the newest first).
  if (kind !== 'missed') for (const p of planned) p.drafts.sort((a, b) => a.level - b.level)
  const seeds = seeder(rng, items, empty)
  // A slot whose source gives nothing new gets another source of its skill, a few times in a run; in a quick run, which
  // promises ten, another skill's when its own has none left.
  let spare = count
  function instead(draft: Draft, module: { filled: number }): Draft | null {
    if (draft.redoOf !== undefined || spare <= 0) return null
    spare -= 1
    const same = pick(draft.skill, draft.level, draft.format)
    if (same || kind !== 'quick') return same
    for (const skill of otherSkills(rng, items, draft.skill)) {
      const other = pick(skill, draft.level, draft.format)
      if (!other) continue
      module.filled += 1
      return other
    }
    return null
  }
  const modules = planned
    .map((p): SatModuleState => {
      const slots = seedModule(p.drafts, seeds, (draft) => instead(draft, p))
      return { section: p.section, stage: 0, limitSecs: null, usedSecs: 0, done: false, filled: p.filled, slots }
    })
    .filter((m) => m.slots.length > 0)
  const seenBefore = modules.reduce((n, m) => n + m.slots.filter((s) => seen.has(parseRef(s.ref)!.id)).length, 0)
  return { modules, seenBefore }
}
