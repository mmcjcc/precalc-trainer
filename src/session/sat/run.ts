/**
 * The run she has open (`pct.sat.run`): one at a time, saved on every answer, mark and move. This file holds its shape,
 * the changes a screen makes to it (pure, except where they say "save"), and the steps that turn a finished run into a
 * result. It never reads or writes `settings.testMode` and never uses the attempt slot, so her homework stays as it was.
 *
 * Practice and tests share all of it. What only a test does (its modules, the break, extra time) is in testRun.ts.
 */
import { resolveSatItem } from '@/content/sat/registry'
import { getSatSkill } from '@/content/sat/skills'
import { gradeTyped } from '@/content/sat/typed'
import type { Rich, SatItem, SatLevel, SatSection, SatSkillId } from '@/content/sat/types'
import { useStore, type SatAnswerRow } from '@/store'
import { metKey, type SatResult, type SatResultRow, type SatRunKind } from '@/store/satResults'
import { safeRead, safeRemove, safeWrite, STORAGE_KEYS } from '@/store/storage'
import { dayKey, SIXTY_DAYS_MS } from '@/store/time'
import { fetchSatItems } from './loadItems'
import { testSections } from './plan'

export const SAT_RUN_KEY = 'pct.sat.run'

export interface SatSlot {
  ref: string
  sig: string
  family?: string
  skill: SatSkillId
  level: SatLevel
  /** 'A' to 'D', or what she typed. */
  answer: string | null
  /** Tests: her answer when the time was up, once she goes on in extra time. */
  atTime?: string | null
  struck: string[]
  marked: boolean
  secs: number
  /** Practice: she pressed Check. The answer stays as it is from then on. */
  checked?: true
  /** When she did, and it went into the log. */
  checkedAt?: number
  /** The ref of the question she missed first. */
  redoOf?: string
}

export interface SatModuleState {
  section: SatSection
  stage: 0 | 1 | 2
  route?: 'easier' | 'harder'
  limitSecs: number | null
  usedSecs: number
  overtime?: true
  done: boolean
  /** Tests: when she handed it in. Its answers count for that day. */
  doneAt?: number
  /** Practice: slots a skill without questions left to another skill. Tests: questions of another level than planned. */
  filled: number
  slots: SatSlot[]
}

export interface SatRunState {
  v: 1
  id: string
  /** One more with every save, so an older window can tell that another one went on. */
  rev: number
  kind: SatRunKind
  mode: 'practice' | 'test'
  seed: number
  startedAt: number
  modules: SatModuleState[]
  at: { module: number; slot: number }
  /** Tests: 'between' two modules of a section, or on the 'break' between two sections. `at` is the next question then. */
  view: 'question' | 'between' | 'break'
  /** Time of day: the break runs on while the app is closed. */
  breakEndsAt?: number
  pauses: number
  awaySecs: number
  seenBefore: number
  /** When it was saved last: how long she was away, after the app was closed. */
  savedAt?: number
  finishedAt?: number
}

// ---------------------------------------------------------------------------------------------------------------
// Reading a saved run
// ---------------------------------------------------------------------------------------------------------------

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0
const maybe = (v: unknown, test: (x: unknown) => boolean) => v === undefined || test(v)
const isText = (v: unknown): v is string => typeof v === 'string'
const isAnswer = (v: unknown) => v === null || isText(v)

function isSlot(v: unknown): v is SatSlot {
  return (
    isObj(v) &&
    isText(v.ref) &&
    isText(v.sig) &&
    maybe(v.family, isText) &&
    isText(v.skill) &&
    getSatSkill(v.skill) !== undefined &&
    (v.level === 1 || v.level === 2 || v.level === 3) &&
    isAnswer(v.answer) &&
    maybe(v.atTime, isAnswer) &&
    Array.isArray(v.struck) &&
    v.struck.every(isText) &&
    typeof v.marked === 'boolean' &&
    isCount(v.secs) &&
    maybe(v.checked, (x) => x === true) &&
    maybe(v.checkedAt, isCount) &&
    maybe(v.redoOf, isText)
  )
}

function isModule(v: unknown): v is SatModuleState {
  return (
    isObj(v) &&
    (v.section === 'math' || v.section === 'rw') &&
    (v.stage === 0 || v.stage === 1 || v.stage === 2) &&
    (v.limitSecs === null || isCount(v.limitSecs)) &&
    maybe(v.route, (x) => x === 'easier' || x === 'harder') &&
    maybe(v.overtime, (x) => x === true) &&
    isCount(v.usedSecs) &&
    typeof v.done === 'boolean' &&
    maybe(v.doneAt, isCount) &&
    isCount(v.filled) &&
    Array.isArray(v.slots) &&
    v.slots.length > 0 &&
    v.slots.every(isSlot)
  )
}

const TESTS = new Set<string>(['full', 'section'] satisfies SatRunKind[])
const KINDS = new Set<string>([...TESTS, 'quick', 'skill', 'missed'])

export function isRun(v: unknown): v is SatRunState {
  if (!isObj(v) || v.v !== 1 || !isText(v.id) || !isCount(v.rev) || !isText(v.kind) || !KINDS.has(v.kind)) return false
  if (v.mode !== (TESTS.has(v.kind) ? 'test' : 'practice')) return false
  if (v.view !== 'question' && (v.mode !== 'test' || (v.view !== 'between' && v.view !== 'break'))) return false
  if (v.view === 'break' && !isCount(v.breakEndsAt)) return false
  if (!isCount(v.seed) || !isCount(v.startedAt) || !isCount(v.pauses) || !isCount(v.awaySecs) || !isCount(v.seenBefore)) return false
  if (!maybe(v.savedAt, isCount) || !maybe(v.finishedAt, isCount)) return false
  if (!Array.isArray(v.modules) || v.modules.length === 0 || !v.modules.every(isModule)) return false
  if (v.mode === 'test' && v.modules.some((m: SatModuleState) => m.stage === 0 || m.limitSecs === null)) return false
  const at = v.at
  if (!isObj(at) || !isCount(at.module) || !isCount(at.slot)) return false
  return (v.modules as SatModuleState[])[at.module]?.slots[at.slot] !== undefined
}

/** The run this device could not save (storage blocked or full): it goes on while the app is open. */
let unsaved: SatRunState | null = null
/** What was saved when that save failed (`stampOf`): anything else there now is another window's work. */
let beside: string | null = null

const stampOf = (run: SatRunState | null): string | null => run && `${run.id}/${run.rev}`

function keepUnsaved(run: SatRunState | null): void {
  unsaved = run
  beside = run && stampOf(readStored().run)
}

/** What is under the key now; `reachable: false` when storage itself is blocked. */
function readStored(): { reachable: boolean; run: SatRunState | null } {
  try {
    const raw = window.localStorage.getItem(SAT_RUN_KEY)
    if (raw === null) return { reachable: true, run: null }
  } catch {
    return { reachable: false, run: null }
  }
  const raw = safeRead<unknown>(SAT_RUN_KEY)
  return { reachable: true, run: isRun(raw) ? raw : null }
}

/**
 * The copy in memory or the saved one. When another window saved since, the copy in memory counts only while it is the
 * one that went further: more saves of the same run.
 */
function newest(): SatRunState | null {
  const stored = readStored()
  if (!unsaved || !stored.reachable) return unsaved ?? stored.run
  if (stampOf(stored.run) !== beside) {
    const further = stored.run?.id === unsaved.id && stored.run.finishedAt === undefined && stored.run.rev < unsaved.rev
    keepUnsaved(further ? unsaved : null)
  }
  return unsaved ?? stored.run
}

/**
 * The open run, or null: none, unreadable, or one that is a result already (its key could not be removed). A run with
 * `finishedAt` is returned: `finishRun` has steps left to do.
 */
export function loadRun(): SatRunState | null {
  const run = newest()
  if (run && run.finishedAt === undefined && useStore.getState().satResults.some((r) => r.id === run.id)) return null
  return run
}

export type SaveOutcome =
  /** On this device. */
  | { how: 'saved'; run: SatRunState }
  /** Only in memory: storage is blocked or full. */
  | { how: 'memory'; run: SatRunState }
  /** Not written: another window went on with this run, ended it, or began another. */
  | { how: 'elsewhere' }

function write(run: SatRunState, now: number): SaveOutcome {
  const next = { ...run, rev: run.rev + 1, savedAt: now }
  if (safeWrite(SAT_RUN_KEY, next)) {
    keepUnsaved(null)
    return { how: 'saved', run: next }
  }
  keepUnsaved(next)
  return { how: 'memory', run: next }
}

/** Save the run a screen works on. Use the run that comes back: its `rev` is what the next save is checked against. */
export function saveRun(run: SatRunState, now = Date.now()): SaveOutcome {
  const stored = readStored()
  const expected = unsaved?.id === run.id ? beside : stampOf(run)
  if (stored.reachable && stampOf(stored.run) !== expected) return { how: 'elsewhere' }
  return write(run, now)
}

/** Save a new run in place of any other (the screens ask first when one is open). */
export function saveNewRun(run: SatRunState, now = Date.now()): SaveOutcome {
  keepUnsaved(null)
  return write(run, now)
}

/** Forget the open run: ended without an answer, or progress was reset. */
export function clearRun(): void {
  keepUnsaved(null)
  safeRemove(SAT_RUN_KEY)
}

// ---------------------------------------------------------------------------------------------------------------
// Changing it
// ---------------------------------------------------------------------------------------------------------------

export function newRun(
  kind: SatRunKind,
  built: { modules: SatModuleState[]; seenBefore: number },
  opts: { seed: number; now: number },
): SatRunState {
  return {
    v: 1,
    id: `sat-${opts.now.toString(36)}-${(opts.seed >>> 0).toString(36)}`,
    rev: 0,
    kind,
    mode: TESTS.has(kind) ? 'test' : 'practice',
    seed: opts.seed,
    startedAt: opts.now,
    modules: built.modules,
    at: { module: 0, slot: 0 },
    view: 'question',
    pauses: 0,
    awaySecs: 0,
    seenBefore: built.seenBefore,
  }
}

export const slotAt = (run: SatRunState): SatSlot => run.modules[run.at.module]!.slots[run.at.slot]!
export const attemptIdOf = (run: Pick<SatRunState, 'id'>, module: number, slot: number): string => `${run.id}.${module}.${slot}`
/** The question on the screen, for the scratch pad and the log. */
export const currentAttemptId = (run: SatRunState): string => attemptIdOf(run, run.at.module, run.at.slot)

/** "9 of 10": over the whole run in practice, in its module on a test. */
export function runPosition(run: SatRunState): { number: number; total: number } {
  if (run.mode === 'test') return { number: run.at.slot + 1, total: run.modules[run.at.module]!.slots.length }
  const before = run.modules.slice(0, run.at.module).reduce((n, m) => n + m.slots.length, 0)
  return { number: before + run.at.slot + 1, total: run.modules.reduce((n, m) => n + m.slots.length, 0) }
}

/** Seconds left in the module she is in; null in practice. 0 in extra time. */
export function timeLeft(run: SatRunState): number | null {
  const m = run.modules[run.at.module]!
  return m.limitSecs === null ? null : Math.max(0, m.limitSecs - m.usedSecs)
}

/** She is in a module, not between two and not at the end. */
const inModule = (run: SatRunState): boolean => run.view === 'question' && run.finishedAt === undefined && !run.modules[run.at.module]!.done

/** The module's time is over, and she has neither handed it in nor gone on in extra time: "Time. On test day ...". */
export function timeUp(run: SatRunState): boolean {
  return timeLeft(run) === 0 && run.modules[run.at.module]!.overtime !== true && inModule(run)
}

/** On a test: nothing in the module may change now. */
const shut = (run: SatRunState): boolean => run.mode === 'test' && (!inModule(run) || timeUp(run))

function withSlot(run: SatRunState, change: (slot: SatSlot) => SatSlot): SatRunState {
  const modules = run.modules.map((m, i) =>
    i === run.at.module ? { ...m, slots: m.slots.map((s, k) => (k === run.at.slot ? change(s) : s)) } : m,
  )
  return { ...run, modules }
}

/** Her answer to the question on the screen. Picking a crossed-out choice brings it back. A checked one stays. */
export function setAnswer(run: SatRunState, answer: string | null): SatRunState {
  const slot = slotAt(run)
  const next = answer === null || answer.trim() === '' ? null : answer
  if (slot.checked || shut(run) || (slot.answer === next && !slot.struck.includes(next ?? ''))) return run
  return withSlot(run, (s) => ({ ...s, answer: next, struck: s.struck.filter((id) => id !== next) }))
}

/** Cross a choice out, or bring it back. Crossing out the one she picked takes her pick away. */
export function toggleStruck(run: SatRunState, choice: string): SatRunState {
  if (slotAt(run).checked || shut(run)) return run
  return withSlot(run, (s) =>
    s.struck.includes(choice)
      ? { ...s, struck: s.struck.filter((id) => id !== choice) }
      : { ...s, struck: [...s.struck, choice], answer: s.answer === choice ? null : s.answer },
  )
}

export function toggleMarked(run: SatRunState): SatRunState {
  return shut(run) ? run : withSlot(run, (s) => ({ ...s, marked: !s.marked }))
}

/** Practice only: a test says nothing before its end. */
export function markChecked(run: SatRunState, now = Date.now()): SatRunState {
  return slotAt(run).checked || run.mode === 'test' ? run : withSlot(run, (s) => ({ ...s, checked: true, checkedAt: now }))
}

/** On to the next question, or null after the last (on a test: the last of this module). */
export function nextQuestion(run: SatRunState): SatRunState | null {
  const { module, slot } = run.at
  if (slot + 1 < run.modules[module]!.slots.length) return { ...run, at: { module, slot: slot + 1 } }
  if (module + 1 < run.modules.length) return { ...run, at: { module: module + 1, slot: 0 } }
  return null
}

// ---------------------------------------------------------------------------------------------------------------
// The clock
// ---------------------------------------------------------------------------------------------------------------

/** One step of the clock longer than this is a laptop that slept, not work. */
export const ASLEEP_SECS = 30
/** An absence counts as a pause from this many seconds. */
const PAUSE_SECS = 10

/** Practice: she reads the explanation. Test: she is between two modules, on the break, or the time is up. */
const clockStands = (run: SatRunState): boolean => slotAt(run).checked === true || shut(run)

/** Seconds she worked, on the question and on the module. A test's never go past the limit unless she takes extra time. */
export function addWork(run: SatRunState, secs: number): SatRunState {
  if (!(secs > 0)) return run
  // First: she may have been away also while the clock stands, between two modules. `addAway` knows when it counts.
  if (secs > ASLEEP_SECS) return addAway(run, secs)
  if (clockStands(run)) return run
  const module = run.modules[run.at.module]!
  const end = module.limitSecs !== null && !module.overtime ? module.limitSecs : Infinity
  const worked = Math.min(secs, end - module.usedSecs)
  const usedSecs = Math.min(end, module.usedSecs + secs)
  const next = withSlot(run, (s) => ({ ...s, secs: s.secs + worked }))
  return { ...next, modules: next.modules.map((m, i) => (i === run.at.module ? { ...m, usedSecs } : m)) }
}

/**
 * Seconds she was away: the tab hidden, the laptop asleep, the app closed. Between two modules too; the break has its own
 * rule (`startNextModule`), and once a module's time is up there is nothing left to pause.
 */
export function addAway(run: SatRunState, secs: number): SatRunState {
  const between = run.view === 'between' && run.finishedAt === undefined
  if (!(secs > 0) || (clockStands(run) && !between)) return run
  return { ...run, awaySecs: run.awaySecs + secs, pauses: run.pauses + (secs >= PAUSE_SECS ? 1 : 0) }
}

/** Opening a saved run: the time since its last save was time away. */
export function wakeRun(run: SatRunState, now: number): SatRunState {
  return run.savedAt === undefined ? run : addAway(run, (now - run.savedAt) / 1000)
}

// ---------------------------------------------------------------------------------------------------------------
// Right or wrong
// ---------------------------------------------------------------------------------------------------------------

/** The question of a slot, or null when it was changed or taken out since the run began: then the slot does not count. */
export function slotItem(slot: Pick<SatSlot, 'ref' | 'sig'>): SatItem | null {
  const item = resolveSatItem(slot.ref)
  return item && item.sig === slot.sig ? item : null
}

export interface Judged {
  ok: boolean
  /** The named mistake that gives her answer. */
  slip?: string
  /** What is wrong with her answer (never set when it is right). */
  why?: Rich
}

/** Her answer against the question. A blank is not right. */
export function judge(item: SatItem, answer: string | null): Judged {
  if (answer === null) return { ok: false }
  if (item.format === 'mc') {
    const choice = item.choices.find((c) => c.id === answer)
    if (!choice || choice.right) return { ok: choice !== undefined }
    return { ok: false, ...(choice.slip !== undefined ? { slip: choice.slip } : {}), why: choice.why }
  }
  const grade = gradeTyped(answer, item)
  if (grade.verdict === 'right') return { ok: true }
  if (grade.verdict !== 'wrong') return { ok: false }
  const why = grade.why ?? grade.note
  return { ok: false, ...(grade.slip !== undefined ? { slip: grade.slip } : {}), ...(why !== undefined ? { why } : {}) }
}

// ---------------------------------------------------------------------------------------------------------------
// The end
// ---------------------------------------------------------------------------------------------------------------

/** A question she is through with: checked, or changed under her. */
const isThrough = (slot: SatSlot) => slot.checked === true || slotItem(slot) === null

/** Does the result have a row for this question? On a test: every one of a module she handed in, else what she answered. */
const hasRow = (run: SatRunState, m: SatModuleState, slot: SatSlot): boolean =>
  run.mode === 'test' ? m.done || slot.answer !== null : isThrough(slot)

/** She ended it before its last question, or before she handed in its last module. */
export function endedEarly(run: SatRunState): boolean {
  if (run.mode !== 'test') return run.modules.some((m) => m.slots.some((s) => !isThrough(s)))
  const sections = testSections(run.kind === 'full' ? 'full' : 'section')
  return run.modules.length < 2 * sections.length || run.modules.some((m) => !m.done)
}

/** How many answers ending it now would keep: the ones she has checked, or on a test all she has given. */
export const checkedCount = (run: SatRunState): number =>
  run.modules.reduce((n, m) => n + m.slots.filter((s) => (run.mode === 'test' ? s.answer !== null : s.checked)).length, 0)

/** Does ending it now leave a result? On a test also when all she did was hand in a module, blank as it was. */
export const leavesResult = (run: SatRunState): boolean => checkedCount(run) > 0 || (run.mode === 'test' && run.modules.some((m) => m.done))

/**
 * Tests: the passages (`metKey`) she looked at and left, in a module she ended the test in. No answer, but no new question
 * either the next time.
 */
function lookedAt(run: SatRunState): string[] {
  if (run.mode !== 'test') return []
  return run.modules.flatMap((m) => m.slots.flatMap((s) => (s.secs > 0 && !hasRow(run, m, s) ? (metKey({ r: s.ref, f: s.family }) ?? []) : [])))
}

/** Her answer when the time was up: the one that counts. */
const answerInTime = (m: SatModuleState, slot: SatSlot): string | null => (m.overtime ? (slot.atTime ?? null) : slot.answer)

/** Right in time, of the questions that count: what decides the second module. */
export function rightInTime(m: SatModuleState): { right: number; counted: number } {
  const verdicts = m.slots.flatMap((slot) => {
    const item = slotItem(slot)
    return item ? [judge(item, answerInTime(m, slot)).ok] : []
  })
  return { right: verdicts.filter(Boolean).length, counted: verdicts.length }
}

/**
 * The result of a run as it stands: practice counts the questions she checked, a test the modules she handed in and
 * whatever she answered in the one that was open (`partial`). Null when there is none.
 */
export function resultOf(run: SatRunState, endedAt: number): SatResult | null {
  const rows: SatResultRow[] = []
  const modules = run.modules.flatMap((m, at): SatResult['modules'] => {
    const mine = m.slots.filter((s) => hasRow(run, m, s)).map((s): SatResultRow => {
      const item = slotItem(s)
      const last = item ? judge(item, s.answer) : { ok: false }
      // In extra time the row has both answers: `ok` is the one in time, the mistake is the one she ended with.
      const j = item && m.overtime ? { ...last, ok: judge(item, answerInTime(m, s)).ok } : last
      return {
        r: s.ref,
        g: s.sig,
        k: s.skill,
        l: s.level,
        a: s.answer,
        ok: j.ok,
        m: at,
        s: Math.round(s.secs),
        ...(s.family !== undefined ? { f: s.family } : {}),
        ...('slip' in j && j.slip !== undefined ? { p: j.slip } : {}),
        ...(s.marked ? { flag: true as const } : {}),
        ...(item ? {} : { void: true as const }),
        ...(s.redoOf !== undefined ? { redo: s.redoOf } : {}),
        ...(m.overtime ? { t: answerInTime(m, s), okLate: last.ok } : {}),
      }
    })
    const test = run.mode === 'test'
    // The module that was drawn and never begun.
    if (test && !m.done && mine.length === 0) return []
    rows.push(...mine)
    const counted = mine.filter((r) => !r.void)
    return [
      {
        section: m.section,
        stage: m.stage,
        ...(m.route ? { route: m.route } : {}),
        limitSecs: m.limitSecs,
        usedSecs: Math.round(m.usedSecs),
        asked: counted.length,
        right: counted.filter((r) => r.ok).length,
        ...(m.overtime ? { rightLate: counted.filter((r) => r.okLate).length } : {}),
        blank: counted.filter((r) => (m.overtime ? r.t : r.a) === null).length,
        ...(test && m.filled > 0 ? { filled: m.filled } : {}),
        ...(test && !m.done ? { partial: true as const } : {}),
      },
    ]
  })
  return rows.some((r) => !r.void) ? { ...resultHead(run, endedAt), modules, rows } : null
}

/**
 * What stays of a test that leaves no result: the passages she saw, or null when there were none. It is kept among the
 * results, and no list shows it (`isShown`).
 */
export function seenOnly(run: SatRunState, endedAt: number): SatResult | null {
  const head = resultHead(run, endedAt)
  return head.met ? { ...head, modules: [] } : null
}

/** What a result says of the run as a whole, and the passages it has no row for. */
function resultHead(run: SatRunState, endedAt: number): Omit<SatResult, 'modules' | 'rows'> {
  const met = lookedAt(run)
  return {
    v: 1,
    id: run.id,
    kind: run.kind,
    mode: run.mode,
    startedAt: run.startedAt,
    endedAt,
    pauses: run.pauses,
    awaySecs: Math.round(run.awaySecs),
    seenBefore: run.seenBefore,
    ...(met.length > 0 ? { met } : {}),
  }
}

/**
 * One slot as the log takes it, or null while it does not count: not checked, or changed under her. On a test: blank. An
 * answer from extra time counts there, right or wrong.
 */
function answerRow(run: SatRunState, module: number, at: number): SatAnswerRow | null {
  const slot = run.modules[module]!.slots[at]!
  const item = slotItem(slot)
  if (!item || (run.mode === 'test' ? slot.answer === null : !slot.checked)) return null
  const j = judge(item, slot.answer)
  return {
    attemptId: attemptIdOf(run, module, at),
    skill: `sat:${slot.skill}`,
    ok: j.ok,
    ...(j.slip !== undefined ? { pattern: j.slip } : {}),
    secs: slot.secs,
    mode: run.mode === 'test' ? 'timed' : 'normal',
  }
}

/** Practice: log the question on the screen, once it is checked: XP, the day's streak, the mistake's monster. */
export function logChecked(run: SatRunState, now = Date.now()): void {
  // A test is logged at its end, all at once.
  if (run.mode === 'test') return
  const row = answerRow(run, run.at.module, run.at.slot)
  if (row) useStore.getState().recordSatAnswers([row], now)
}

/** Answers faster than this are taps, not work. */
const TAP_SECS = 5
/** As many questions as a class set has problems: a shorter run is no set. */
const SET_LEAST = 3
/** Fewer right answers than this share are guesses, not a set worth a play. */
const SET_RIGHT = 1 / 3

/**
 * What noteSetDone gets (it pays a play in the running game), or null when the run is no set she finished: ended early, too
 * short, nearly all wrong, or half of it tapped through. A question that was changed under her is not part of the set.
 */
function setDone(run: SatRunState): { setId: string; done: string[]; skipped: number } | null {
  if (endedEarly(run)) return null
  const counted = run.modules.flatMap((m, i) =>
    m.slots.flatMap((slot, k) => {
      const item = slotItem(slot)
      return item ? [{ slot, ok: judge(item, slot.answer).ok, id: attemptIdOf(run, i, k) }] : []
    }),
  )
  if (counted.length < SET_LEAST || counted.filter((c) => c.ok).length < counted.length * SET_RIGHT) return null
  const answered = counted.filter(({ slot }) => slot.answer !== null)
  if (answered.filter(({ slot }) => slot.secs < TAP_SECS).length * 2 >= answered.length) return null
  return { setId: run.id, done: answered.map((a) => a.id), skipped: counted.length - answered.length }
}

/** Is the result on this device, not only in this window's memory? */
function resultSaved(id: string): boolean {
  const list = safeRead<unknown>(STORAGE_KEYS.satResults)
  return Array.isArray(list) && list.some((r) => isObj(r) && r.id === id)
}

/**
 * End the run and keep what she did. The steps stand in this order and each may run again, so nothing is lost or paid
 * twice when the app closes between two of them: say it is finished, keep the result, log the answers, note the set, and
 * only once the result is safely on the device let go of the run. Call it after `fetchSatItems()`.
 * Returns the result's id, or null when there is none (then the run just goes; a test leaves behind which passages she saw).
 */
export function finishRun(run: SatRunState, now = Date.now()): string | null {
  const finishedAt = run.finishedAt ?? now
  const done = { ...run, finishedAt }
  const result = resultOf(done, finishedAt)
  const store = useStore.getState()
  if (!result) {
    const seen = seenOnly(done, finishedAt)
    if (seen) store.addSatResult(seen)
    clearRun()
    return null
  }
  // A test is finished by its last hand-in, which may not be saved yet.
  const stored = run.finishedAt === undefined ? null : readStored().run
  if (run.finishedAt === undefined || (stored?.id === run.id && stored.finishedAt === undefined)) write(done, now)
  store.addSatResult(result)
  // Every checked answer again, in case one never reached the log. The log knows the ones it has, but it folds what is
  // older than 60 days: an answer from before that was paid then and stays out.
  const folded = (at: number) => at < now - SIXTY_DAYS_MS
  if (run.mode === 'test') {
    // A test's answers all go in at its end, but each module on the day she did it (one she never handed in: the day she
    // left it), or a test that ends past midnight would leave the evening without a day in her streak.
    const days = new Map<number, SatAnswerRow[]>()
    run.modules.forEach((m, i) => {
      const worked = m.doneAt ?? run.savedAt ?? finishedAt
      const early = dayKey(worked) < dayKey(finishedAt) && worked >= finishedAt - SIXTY_DAYS_MS
      const at = early ? worked : finishedAt
      days.set(at, [...(days.get(at) ?? []), ...m.slots.flatMap((_, k) => answerRow(done, i, k) ?? [])])
    })
    for (const [at, rows] of days) if (!folded(at)) store.recordSatAnswers(rows, at)
  } else {
    const rows = run.modules.flatMap((m, i) => m.slots.flatMap((slot, k) => (folded(slot.checkedAt ?? run.startedAt) ? [] : (answerRow(done, i, k) ?? []))))
    store.recordSatAnswers(rows, finishedAt)
  }
  const set = setDone(done)
  if (set) store.noteSetDone({ ...set, now: finishedAt })
  if (resultSaved(run.id)) clearRun()
  // Storage is full: what it has of the run stays until the result fits (`resultWaiting`). Storage is blocked: the store's
  // own copy has to do, and only while the app is open.
  else if (readStored().run?.id !== run.id) keepUnsaved(null)
  return run.id
}

/** The last run is finished, but this device had no room for its result: a new run would take the place of all it has. */
export function resultWaiting(): boolean {
  const run = loadRun()
  return run?.finishedAt !== undefined && !resultSaved(run.id)
}

/** A run that was finished but not put away (the app closed in between): put it away. Null when there is none. */
export async function settleRun(): Promise<string | null> {
  const run = loadRun()
  if (run?.finishedAt === undefined) return null
  await fetchSatItems()
  return finishRun(run)
}
