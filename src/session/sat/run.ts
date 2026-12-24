/**
 * The run she has open (`pct.sat.run`): one at a time, saved on every answer, mark and move. This file holds its shape,
 * the changes a screen makes to it (pure, except where they say "save"), and the steps that turn a finished run into a
 * result. It never reads or writes `settings.testMode` and never uses the attempt slot, so her homework stays as it was.
 *
 * Practice only so far. The fields for a test (a second module, extra time, the break) are in the shape already, so the
 * saved form does not change when tests arrive.
 */
import { resolveSatItem } from '@/content/sat/registry'
import { getSatSkill } from '@/content/sat/skills'
import { gradeTyped } from '@/content/sat/typed'
import type { Rich, SatItem, SatLevel, SatSection, SatSkillId } from '@/content/sat/types'
import { useStore, type SatAnswerRow } from '@/store'
import type { SatResult, SatResultRow, SatRunKind } from '@/store/satResults'
import { safeRead, safeRemove, safeWrite, STORAGE_KEYS } from '@/store/storage'
import { SIXTY_DAYS_MS } from '@/store/time'
import { fetchSatItems } from './loadItems'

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
  /** Slots a skill without questions left to another skill. */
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
  view: 'question' | 'between' | 'break'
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
    isCount(v.usedSecs) &&
    typeof v.done === 'boolean' &&
    isCount(v.filled) &&
    Array.isArray(v.slots) &&
    v.slots.length > 0 &&
    v.slots.every(isSlot)
  )
}

const KINDS = new Set(['full', 'section', 'quick', 'skill', 'missed'])

export function isRun(v: unknown): v is SatRunState {
  if (!isObj(v) || v.v !== 1 || !isText(v.id) || !isCount(v.rev) || !isText(v.kind) || !KINDS.has(v.kind)) return false
  // Tests come with a later release: an app without them leaves a saved one alone and shows none.
  if (v.mode !== 'practice' || v.view !== 'question') return false
  if (!isCount(v.seed) || !isCount(v.startedAt) || !isCount(v.pauses) || !isCount(v.awaySecs) || !isCount(v.seenBefore)) return false
  if (!maybe(v.savedAt, isCount) || !maybe(v.finishedAt, isCount)) return false
  if (!Array.isArray(v.modules) || v.modules.length === 0 || !v.modules.every(isModule)) return false
  const at = v.at
  if (!isObj(at) || !isCount(at.module) || !isCount(at.slot)) return false
  return (v.modules as SatModuleState[])[at.module]?.slots[at.slot] !== undefined
}

/** The run this device could not save (storage blocked or full): it goes on while the app is open. */
let unsaved: SatRunState | null = null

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
 * The open run, or null: none, unreadable, or one that is a result already (its key could not be removed). A run with
 * `finishedAt` is returned: `finishRun` has steps left to do.
 */
export function loadRun(): SatRunState | null {
  const run = unsaved ?? readStored().run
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
    unsaved = null
    return { how: 'saved', run: next }
  }
  unsaved = next
  return { how: 'memory', run: next }
}

/** Save the run a screen works on. Use the run that comes back: its `rev` is what the next save is checked against. */
export function saveRun(run: SatRunState, now = Date.now()): SaveOutcome {
  if (unsaved?.id !== run.id) {
    const stored = readStored()
    if (stored.reachable && (stored.run?.id !== run.id || stored.run.rev !== run.rev)) return { how: 'elsewhere' }
  }
  return write(run, now)
}

/** Save a new run in place of any other (the screens ask first when one is open). */
export function saveNewRun(run: SatRunState, now = Date.now()): SaveOutcome {
  unsaved = null
  return write(run, now)
}

/** Forget the open run: ended without an answer, or progress was reset. */
export function clearRun(): void {
  unsaved = null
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
    mode: 'practice',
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

/** "9 of 10": over the whole run in practice. */
export function runPosition(run: SatRunState): { number: number; total: number } {
  const before = run.modules.slice(0, run.at.module).reduce((n, m) => n + m.slots.length, 0)
  return { number: before + run.at.slot + 1, total: run.modules.reduce((n, m) => n + m.slots.length, 0) }
}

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
  if (slot.checked || (slot.answer === next && !slot.struck.includes(next ?? ''))) return run
  return withSlot(run, (s) => ({ ...s, answer: next, struck: s.struck.filter((id) => id !== next) }))
}

/** Cross a choice out, or bring it back. Crossing out the one she picked takes her pick away. */
export function toggleStruck(run: SatRunState, choice: string): SatRunState {
  if (slotAt(run).checked) return run
  return withSlot(run, (s) =>
    s.struck.includes(choice)
      ? { ...s, struck: s.struck.filter((id) => id !== choice) }
      : { ...s, struck: [...s.struck, choice], answer: s.answer === choice ? null : s.answer },
  )
}

export function toggleMarked(run: SatRunState): SatRunState {
  return withSlot(run, (s) => ({ ...s, marked: !s.marked }))
}

export function markChecked(run: SatRunState, now = Date.now()): SatRunState {
  return slotAt(run).checked ? run : withSlot(run, (s) => ({ ...s, checked: true, checkedAt: now }))
}

/** On to the next question, or null after the last. */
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

/** Seconds she worked. In practice the clock stands while she reads the explanation. */
export function addWork(run: SatRunState, secs: number): SatRunState {
  if (!(secs > 0) || slotAt(run).checked) return run
  if (secs > ASLEEP_SECS) return addAway(run, secs)
  const next = withSlot(run, (s) => ({ ...s, secs: s.secs + secs }))
  return { ...next, modules: next.modules.map((m, i) => (i === run.at.module ? { ...m, usedSecs: m.usedSecs + secs } : m)) }
}

/** Seconds she was away: the tab hidden, the laptop asleep, the app closed. */
export function addAway(run: SatRunState, secs: number): SatRunState {
  if (!(secs > 0) || slotAt(run).checked) return run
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

/** She ended it before its last question. */
export const endedEarly = (run: SatRunState): boolean => run.modules.some((m) => m.slots.some((s) => !isThrough(s)))

/** How many questions she has checked. */
export const checkedCount = (run: SatRunState): number => run.modules.reduce((n, m) => n + m.slots.filter((s) => s.checked).length, 0)

/** The result of a run as it stands: practice counts the questions she checked. Null when there is none. */
export function resultOf(run: SatRunState, endedAt: number): SatResult | null {
  const rows: SatResultRow[] = []
  const modules = run.modules.map((m, at): SatResult['modules'][number] => {
    const mine = m.slots.filter(isThrough).map((s): SatResultRow => {
      const item = slotItem(s)
      const j = item ? judge(item, s.answer) : { ok: false }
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
      }
    })
    rows.push(...mine)
    const counted = mine.filter((r) => !r.void)
    return {
      section: m.section,
      stage: m.stage,
      limitSecs: m.limitSecs,
      usedSecs: Math.round(m.usedSecs),
      asked: counted.length,
      right: counted.filter((r) => r.ok).length,
      blank: counted.filter((r) => r.a === null).length,
    }
  })
  if (!rows.some((r) => !r.void)) return null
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
    modules,
    rows,
  }
}

/** One slot as the log takes it, or null while it does not count (not checked, or changed under her). */
function answerRow(run: SatRunState, module: number, at: number): SatAnswerRow | null {
  const slot = run.modules[module]!.slots[at]!
  const item = slotItem(slot)
  if (!item || !slot.checked) return null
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

/** Log the question on the screen, once it is checked: XP, the day's streak, the mistake's monster. */
export function logChecked(run: SatRunState, now = Date.now()): void {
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
 * What noteSetDone gets (it pays a Monster Dash play), or null when the run is no set she finished: ended early, too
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
 * Returns the result's id, or null when she had answered nothing (then the run just goes).
 */
export function finishRun(run: SatRunState, now = Date.now()): string | null {
  const finishedAt = run.finishedAt ?? now
  const done = { ...run, finishedAt }
  const result = resultOf(done, finishedAt)
  if (!result) {
    clearRun()
    return null
  }
  if (run.finishedAt === undefined) write(done, now)
  const store = useStore.getState()
  store.addSatResult(result)
  // Every checked answer again, in case one never reached the log. The log knows the ones it has, but it folds what is
  // older than 60 days: an answer from before that was paid then and stays out.
  const logged = (slot: SatSlot) => (slot.checkedAt ?? run.startedAt) < now - SIXTY_DAYS_MS
  store.recordSatAnswers(
    run.modules.flatMap((m, i) => m.slots.flatMap((slot, k) => (logged(slot) ? [] : (answerRow(done, i, k) ?? [])))),
    finishedAt,
  )
  const set = setDone(done)
  if (set) store.noteSetDone({ ...set, now: finishedAt })
  if (resultSaved(run.id)) clearRun()
  // Storage is full: what it has of the run stays until the result fits (`resultWaiting`). Storage is blocked: the store's
  // own copy has to do, and only while the app is open.
  else if (readStored().run?.id !== run.id) unsaved = null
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
