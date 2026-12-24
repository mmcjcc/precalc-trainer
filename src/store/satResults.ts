/**
 * SAT results (`pct.satResults`): what each finished run was and how every question in it went. They have a slice of
 * their own because the event log folds after 60 days, and a practice plan runs longer than that. Pure.
 *
 * A result never changes once it is saved, so two copies (two tabs, a backup) join by id. Every result keeps its totals;
 * the rows of single questions stay for the newest 60 only (about 10 KB for a full test).
 */
import type { SatLevel, SatSection, SatSkillId } from '@/content/sat/types'

export type SatRunKind = 'full' | 'section' | 'quick' | 'skill' | 'missed'

/** One question of a run. Short names: a full test has 98 of them. */
export interface SatResultRow {
  /** The question's ref. */
  r: string
  /** Its `sig` when she answered it: another one now means the question was changed. */
  g: string
  /** The passage or sentence it is built on. */
  f?: string
  k: SatSkillId
  l: SatLevel
  /** Her answer: 'A' to 'D', or what she typed; null when blank. */
  a: string | null
  /** Right, in time. */
  ok: boolean
  /** The module it was in (an index into `modules`). */
  m: number
  /** Seconds. */
  s: number
  /** The named mistake behind a wrong answer. */
  p?: string
  /** Only when she went on in extra time: her answer when the time was up. */
  t?: string | null
  /** ... and whether the later answer is right. */
  okLate?: boolean
  /** She marked it. */
  flag?: true
  /** The question was changed while the run was open: it does not count. */
  void?: true
  /** A second go at a question she missed: the ref of the first miss. */
  redo?: string
}

export interface SatResultModule {
  section: SatSection
  /** 0 a practice set, 1 and 2 the modules of a test. */
  stage: 0 | 1 | 2
  route?: 'easier' | 'harder'
  limitSecs: number | null
  usedSecs: number
  asked: number
  right: number
  rightLate?: number
  /** Tests: blank when the time was up, also when she went on. */
  blank: number
  /** Tests: questions of another level than planned, because the pool was short of one (always of the planned skill). */
  filled?: number
  /** She ended the test before handing this module in. */
  partial?: true
}

export interface SatResult {
  v: 1
  id: string
  /** 'earlier': a set from before this feature (session/sat/migrate.ts). */
  kind: SatRunKind | 'earlier'
  mode: 'practice' | 'test'
  startedAt: number
  endedAt: number
  pauses: number
  awaySecs: number
  seenBefore: number
  modules: SatResultModule[]
  rows?: SatResultRow[]
  /**
   * Passages and sentences she met that no row here names (`metKey`): those of rows that were dropped, and the ones she
   * only looked at in a test she ended. There are only so many, so a test has to know them for good.
   */
  met?: string[]
  /** 'earlier' only: right on the first try, of the problems finished, per math domain. */
  earlier?: { domain: string; right: number; finished: number }[]
}

/**
 * What makes a reading question one she has met: the bank item, or the passage behind a generated one. Null for a question
 * with fresh numbers, of which there is no end.
 */
export function metKey(q: Pick<SatResultRow, 'r' | 'f'>): string | null {
  const bank = /^b\/([^/]+)\.\d+\//.exec(q.r)
  if (bank) return `b/${bank[1]}`
  return q.f !== undefined ? `f/${q.f}` : null
}

/** False for a test she ended before there was a result: it only keeps the passages she saw (`met`), and no list shows it. */
export const isShown = (r: Pick<SatResult, 'modules'>): boolean => r.modules.length > 0

/** Rows are kept for this many results, the newest. */
export const SAT_ROWS_KEPT = 60

const KINDS = new Set(['full', 'section', 'quick', 'skill', 'missed', 'earlier'])

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const count = (v: unknown): number => (finite(v) && v > 0 ? v : 0)

function normalizeRow(raw: unknown): SatResultRow | null {
  if (!isRecord(raw)) return null
  if (typeof raw.r !== 'string' || typeof raw.g !== 'string' || typeof raw.k !== 'string') return null
  if (raw.l !== 1 && raw.l !== 2 && raw.l !== 3) return null
  if (raw.a !== null && typeof raw.a !== 'string') return null
  if (typeof raw.ok !== 'boolean') return null
  return {
    r: raw.r,
    g: raw.g,
    k: raw.k as SatSkillId,
    l: raw.l,
    a: raw.a,
    ok: raw.ok,
    m: count(raw.m),
    s: count(raw.s),
    ...(typeof raw.f === 'string' ? { f: raw.f } : {}),
    ...(typeof raw.p === 'string' ? { p: raw.p } : {}),
    ...(raw.t === null || typeof raw.t === 'string' ? { t: raw.t } : {}),
    ...(typeof raw.okLate === 'boolean' ? { okLate: raw.okLate } : {}),
    ...(raw.flag === true ? { flag: true as const } : {}),
    ...(raw.void === true ? { void: true as const } : {}),
    ...(typeof raw.redo === 'string' ? { redo: raw.redo } : {}),
  }
}

function normalizeModule(raw: unknown): SatResultModule | null {
  if (!isRecord(raw) || (raw.section !== 'math' && raw.section !== 'rw')) return null
  if (raw.stage !== 0 && raw.stage !== 1 && raw.stage !== 2) return null
  return {
    section: raw.section,
    stage: raw.stage,
    ...(raw.route === 'easier' || raw.route === 'harder' ? { route: raw.route } : {}),
    limitSecs: finite(raw.limitSecs) ? raw.limitSecs : null,
    usedSecs: count(raw.usedSecs),
    asked: count(raw.asked),
    right: count(raw.right),
    ...(finite(raw.rightLate) ? { rightLate: count(raw.rightLate) } : {}),
    blank: count(raw.blank),
    ...(count(raw.filled) > 0 ? { filled: count(raw.filled) } : {}),
    ...(raw.partial === true ? { partial: true as const } : {}),
  }
}

function normalizeOne(raw: unknown): SatResult | null {
  if (!isRecord(raw) || raw.v !== 1) return null
  if (typeof raw.id !== 'string' || raw.id === '' || typeof raw.kind !== 'string' || !KINDS.has(raw.kind)) return null
  if (!finite(raw.startedAt) || !finite(raw.endedAt) || !Array.isArray(raw.modules)) return null
  const modules = raw.modules.map(normalizeModule)
  // A row names its module by place: with one unreadable, the places would shift.
  if (modules.some((m) => m === null)) return null
  const rows = Array.isArray(raw.rows) ? raw.rows.map(normalizeRow).filter((r): r is SatResultRow => r !== null && r.m < modules.length) : undefined
  const met = Array.isArray(raw.met) ? raw.met.filter((k): k is string => typeof k === 'string') : undefined
  const earlier = Array.isArray(raw.earlier)
    ? raw.earlier
        .filter((e): e is Record<string, unknown> & { domain: string } => isRecord(e) && typeof e.domain === 'string')
        .map((e) => ({ domain: e.domain, right: count(e.right), finished: count(e.finished) }))
    : undefined
  return {
    v: 1,
    id: raw.id,
    kind: raw.kind as SatResult['kind'],
    mode: raw.mode === 'test' ? 'test' : 'practice',
    startedAt: raw.startedAt,
    endedAt: raw.endedAt,
    pauses: count(raw.pauses),
    awaySecs: count(raw.awaySecs),
    seenBefore: count(raw.seenBefore),
    modules: modules as SatResultModule[],
    ...(rows ? { rows } : {}),
    ...(met && met.length > 0 ? { met } : {}),
    ...(earlier ? { earlier } : {}),
  }
}

/** Oldest first, and the rows of the newest 60 only (of the others, which passages they were). The same list comes back when there is nothing to change. */
function tidy(list: readonly SatResult[]): SatResult[] {
  const sorted = [...list].sort((a, b) => a.endedAt - b.endedAt || (a.id < b.id ? -1 : 1))
  const from = sorted.length - SAT_ROWS_KEPT
  const out = sorted.map((r, i) => {
    if (i >= from || !r.rows) return r
    const { rows, ...totals } = r
    const met = [...new Set([...(r.met ?? []), ...rows.flatMap((row) => metKey(row) ?? [])])]
    return met.length > 0 ? { ...totals, met } : totals
  })
  return out
}

/** The slice from storage or a backup. Anything unreadable is dropped; a missing slice is empty. */
export function normalizeSatResults(raw: unknown): SatResult[] {
  if (!Array.isArray(raw)) return []
  return mergeSatResults([], raw.map(normalizeOne).filter((r): r is SatResult => r !== null))
}

/** `b` is the better copy of the same run: it ended later, or it still has the rows. */
function better(a: SatResult, b: SatResult): SatResult {
  if (a.endedAt !== b.endedAt) return b.endedAt > a.endedAt ? b : a
  return !a.rows && b.rows ? b : a
}

/**
 * Two lists as one, by id: for a backup and for two open tabs. Nothing here is ever deleted except by a reset, so there is
 * nothing a merge could bring back by mistake. `mine` itself comes back when `theirs` adds nothing.
 */
export function mergeSatResults(mine: readonly SatResult[], theirs: readonly SatResult[]): SatResult[] {
  const byId = new Map<string, SatResult>()
  for (const r of [...mine, ...theirs]) {
    const had = byId.get(r.id)
    byId.set(r.id, had ? better(had, r) : r)
  }
  const out = tidy([...byId.values()])
  return out.length === mine.length && out.every((r, i) => r === mine[i]) ? (mine as SatResult[]) : out
}

/** The list with one more run. Adding the same run again changes nothing. */
export function addSatResultIn(list: readonly SatResult[], result: SatResult): SatResult[] {
  return mergeSatResults(list, [result])
}
