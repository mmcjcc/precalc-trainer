/**
 * What her results say: how she does in each skill, what to work on next, and which questions she has still to put
 * right. Pure functions of `satResults`; only the rows of single questions count, never an old set from before SAT
 * practice (kind 'earlier'), and never a question that was changed while she was in it.
 */
import { parseRef } from '@/content/sat/build'
import { getSatSkill, SAT_DOMAINS, SAT_RW_DOMAINS } from '@/content/sat/skills'
import type { SatLevel, SatSection, SatSkillId } from '@/content/sat/types'
import { metKey, type SatResult, type SatResultRow } from '@/store/satResults'

/** Answers behind the "7 of last 12" and her weak spots. */
export const LAST_ANSWERS = 12
/** Answers behind the level she gets next. */
const LEVEL_ANSWERS = 8
/** Fewer answers than this in a skill say nothing about it. */
const ENOUGH = 4
/** A skill under this is something to work on. */
const WEAK_UNDER = 0.75

export interface AnyDomain {
  id: string
  unitId: string
  title: string
  share: number
  shareLabel: string
  section: SatSection
}

/** The eight domains, Reading and Writing first. */
export const ALL_DOMAINS: readonly AnyDomain[] = [
  ...SAT_RW_DOMAINS.map((d) => ({ ...d, section: 'rw' as const })),
  ...SAT_DOMAINS.map((d) => ({ ...d, section: 'math' as const })),
]

export function domainOfSkill(skill: SatSkillId): AnyDomain | undefined {
  const def = getSatSkill(skill)
  return def && ALL_DOMAINS.find((d) => d.id === def.domainId && d.section === def.section)
}

/** The seconds of a mean, over what it covers; null with nothing to average. */
export function meanSecs(rows: readonly { s: number }[]): number | null {
  return rows.length > 0 ? Math.round(rows.reduce((sum, r) => sum + r.s, 0) / rows.length) : null
}

/**
 * Every question that counts, oldest first. One she got right in extra time counts as right here, as it does in the log:
 * she can do it. Only the test's own count asks for right in time.
 */
function countedRows(results: readonly SatResult[]): SatResultRow[] {
  return [...results]
    .sort((a, b) => a.endedAt - b.endedAt)
    .flatMap((r) => (r.rows ?? []).filter((row) => !row.void).map((row) => (row.okLate === undefined ? row : { ...row, ok: row.okLate })))
}

/** Her answers in a skill, oldest first; a blank is not an answer. */
export function skillAnswers(results: readonly SatResult[], skill: SatSkillId): SatResultRow[] {
  return countedRows(results).filter((r) => r.k === skill && r.a !== null)
}

export interface SkillStat {
  /** Of her last 12 answers. */
  asked: number
  right: number
  /** 0 to 1: how sure the skill is, with a hard question right worth more and an easy one wrong costing more. */
  est: number
  /** The level she gets next. */
  level: SatLevel
}

const RIGHT_WORTH: Record<SatLevel, number> = { 1: 1, 2: 1.5, 3: 2 }
const WRONG_COSTS: Record<SatLevel, number> = { 1: 2, 2: 1.5, 3: 1 }

/**
 * Plain percent right would call her weak in what she is good at, because better skills get harder questions: hence the
 * weights by level.
 */
function statOf(answers: readonly SatResultRow[]): SkillStat {
  const last = answers.slice(-LAST_ANSWERS)
  const won = last.reduce((s, r) => s + (r.ok ? RIGHT_WORTH[r.l] : 0), 0)
  const lost = last.reduce((s, r) => s + (r.ok ? 0 : WRONG_COSTS[r.l]), 0)
  const recent = answers.slice(-LEVEL_ANSWERS)
  const share = recent.filter((r) => r.ok).length / recent.length
  return {
    asked: last.length,
    right: last.filter((r) => r.ok).length,
    est: (won + 1) / (won + lost + 2),
    level: recent.length === 0 ? 2 : share < 0.5 ? 1 : share <= 0.8 ? 2 : 3,
  }
}

/** Every skill's numbers at once: one pass over the results. A skill without an answer has `asked: 0`. */
export function skillStats(results: readonly SatResult[]): (skill: SatSkillId) => SkillStat {
  const by = new Map<SatSkillId, SatResultRow[]>()
  for (const row of countedRows(results)) {
    if (row.a === null) continue
    const had = by.get(row.k)
    if (had) had.push(row)
    else by.set(row.k, [row])
  }
  return (skill) => statOf(by.get(skill) ?? [])
}

export interface NextSkill {
  skill: SatSkillId
  /** 'weak': her answers say so. 'new': she has not tried it, which says nothing about her. */
  why: 'weak' | 'new'
  asked: number
  right: number
}

/**
 * Up to three skills to work on: the weak ones first, by how much they cost on the test (their domain's share), then ones
 * she has not tried, one domain after another. `skills`: the ones that have questions.
 */
export function nextSkills(results: readonly SatResult[], skills: readonly SatSkillId[], count = 3): NextSkill[] {
  const stat = skillStats(results)
  const all = skills.map((skill) => ({ skill, share: domainOfSkill(skill)?.share ?? 0, domain: domainOfSkill(skill)?.id, ...stat(skill) }))
  const weak = all
    .filter((x) => x.asked >= ENOUGH && x.est < WEAK_UNDER)
    .sort((a, b) => (1 - b.est) * b.share - (1 - a.est) * a.share)
    .map((x) => ({ skill: x.skill, why: 'weak' as const, asked: x.asked, right: x.right }))
  const place = new Map<string | undefined, number>()
  const untried = all
    .filter((x) => x.asked === 0)
    .map((x) => {
      const turn = place.get(x.domain) ?? 0
      place.set(x.domain, turn + 1)
      return { ...x, turn }
    })
    .sort((a, b) => a.turn - b.turn || b.share - a.share)
    .map((x) => ({ skill: x.skill, why: 'new' as const, asked: 0, right: 0 }))
  return [...weak, ...untried].slice(0, count)
}

/** One question to put right. */
export interface Miss {
  /** The ref she missed first: what a second go names in `redo`. */
  ref: string
  skill: SatSkillId
  level: SatLevel
}

/** Two orders of a bank item's choices are the same question; every template ref is a question of its own. */
function questionKey(ref: string): string {
  const r = parseRef(ref)
  return r?.kind === 'bank' ? `b/${r.id}` : ref
}

/**
 * The questions she got wrong or left blank, newest first, each once, until a second go at it is right. A wrong second go
 * adds nothing: the first miss is still on the list.
 */
export function missedList(results: readonly SatResult[]): Miss[] {
  const open = new Map<string, Miss>()
  for (const row of countedRows(results)) {
    if (row.redo !== undefined) {
      if (row.ok) open.delete(questionKey(row.redo))
      continue
    }
    if (row.ok) continue
    const key = questionKey(row.r)
    const had = open.get(key)
    open.delete(key)
    open.set(key, had ?? { ref: row.r, skill: row.k, level: row.l })
  }
  return [...open.values()].reverse()
}

/** Every reading question she has met (`metKey`), with when she met it last. */
export function metQuestions(results: readonly SatResult[]): Map<string, number> {
  const met = new Map<string, number>()
  for (const result of results) {
    for (const key of [...(result.rows ?? []).map(metKey), ...(result.met ?? [])]) {
      if (key !== null) met.set(key, Math.max(met.get(key) ?? 0, result.endedAt))
    }
  }
  return met
}

/** Every bank item she has met, by its id, with when she met it last. */
export function seenBankItems(results: readonly SatResult[]): Map<string, number> {
  return new Map([...metQuestions(results)].flatMap(([key, at]) => (key.startsWith('b/') ? [[key.slice(2), at] as const] : [])))
}
