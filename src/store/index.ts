/**
 * App store: Zustand + persist, fanned out into `pct.*` localStorage keys (see ./storage.ts).
 *
 * Persisted: meta, settings, auth, attempt (current), events (append-only), weekly, streak, rewards, studySets, satResults.
 * Transient: toasts, hydrated, storageOk, outdated, closedElsewhere, otherAttemptId.
 *
 * Several tabs may be open. Every action first takes in what the other tabs saved, then changes it, then saves it (see
 * `transacted` below and ./storage.ts), so an action can be written as if its tab were the only one.
 *
 * Selectors are pure functions in ./selectors.ts and ./rewards.ts; the hooks at the bottom memoize them.
 */
import { useMemo } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useShallow } from 'zustand/react/shallow'
import type { ChipId } from '@/shared/types'
import { ledgerOf, openKeys, withLedger } from './ledger'
import { bookOf, tidied } from './merge'
import { buildBackup, importBackup, normalizeSettings, settingsAfterImport, type ImportMode } from './backup'
import { chestOpenings, drawChestReward, ownedThemes } from './chest'
import { compact, normalizeWeekly } from './compaction'
import { dashTokens } from './dash'
import { mergeCatches } from './catches'
import { mergeMilestones } from './milestones'
import { addDays, chestRestEligible, computeRewards, dailyGoalOf, foldRewards, makeRoomAt, normalizeRewards, rewardsOn, settleDays, type RewardsView } from './rewards'
import {
  bumpStreak,
  currentStreak,
  drillAccuracy,
  firstTryRate,
  habits,
  hintRate,
  mastery,
  mergeStreak,
  moduleMastery,
  normalizeStreak,
  patternCounts,
  propertyAccuracy,
} from './selectors'
import { migrateState } from './migrations'
import { rescueText } from './rescue'
import { addSatResultIn, normalizeSatResults, type SatResult } from './satResults'
import { createFanOutStorage, PERSIST_NAME, STORAGE_KEYS, SYNC_KEY, type ClosedElsewhere } from './storage'
import {
  createStudySetIn,
  normalizeStudySets,
  recordMatchIn,
  renameStudySetIn,
  saveStudySetIn,
  type StudyDraftCard,
  type StudySet,
  type StudyWriteResult,
} from './studySets'
import { SIXTY_DAYS_MS, dayKey } from './time'
import { attemptTouched } from './touched'
import {
  EMPTY_STREAK,
  SCHEMA_VERSION,
  defaultPersisted,
  emptyRewards,
  type Attempt,
  type AttemptFinal,
  type AttemptMode,
  type AttemptStep,
  type ChestReward,
  type Ev,
  type HintRung,
  type LinePicks,
  type Meta,
  type PersistedState,
  type PropertyOutcome,
  type RewardsState,
  type Settings,
  type Weekly,
} from './types'

export * from './types'
export * from './selectors'
export * from './rewards'
export * from './milestones'
export * from './catches'
export * from './chest'
export * from './dash'
export * from './themes'
export { isShown, type SatResult, type SatResultModule, type SatResultRow, type SatRunKind } from './satResults'
export { compact, keptForGood } from './compaction'
export { STORAGE_KEYS, saveReturnTo, takeReturnTo, type ClosedElsewhere } from './storage'
export { relativeDays, daysAgo, dayKey, isoWeekKey, startOfIsoWeek } from './time'
export { attemptTouched } from './touched'
export type { ImportMode } from './backup'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ToastTone = 'info' | 'ok' | 'bad'
export interface ToastItem {
  id: number
  message: string
  tone: ToastTone
  detail?: string
}

export interface StartAttemptInput {
  problemId: string
  moduleId: string
  templateId: string
  skill: string
  seed: string
  difficulty: string
  genVersion: number
  mode?: AttemptMode
  /** "Check my own problem": her statement (the route's); every event of the attempt is marked `own`. */
  own?: string
  now?: number
}

export interface AcceptStepInput {
  text: string
  latex?: string
  propertyTag?: string
  revealed?: boolean
  /** Hint-ladder / rejection key for this step (default: the step index). */
  hintKey?: number
  /** Guided mode: picked from the cards. A line whose cards were shown (`showCards`) counts as picked anyway. */
  via?: 'card'
  /** The step type (the path step's rule card), logged where the flow offers cards. */
  rule?: string
  now?: number
}

export interface FinishAttemptInput {
  finalCorrect?: boolean
  /** Extra seconds to add on top of attempt.activeSecs. */
  secs?: number
  now?: number
}

/** One answered SAT question, as the log takes it (session/sat/run.ts makes them). */
export interface SatAnswerRow {
  /** `<run id>.<module>.<slot>`: the same question of the same run is logged once, however often it is handed in. */
  attemptId: string
  /** `sat:<skill id>`. */
  skill: string
  ok: boolean
  /** The named mistake behind a wrong answer. */
  pattern?: string
  secs: number
  mode: AttemptMode
}

export interface ProblemSummary {
  skill: string
  steps: number
  firstTry: number
  hints: number
  revealed: number
  finalCorrect: boolean
  secs: number
  streak: number
  mode: AttemptMode
  /** Lines picked from cards (Guided mode): any keeps the problem out of the mastery window. */
  picked: number
  /** Her own problem ("Check my own problem"): it stays out of the mastery window. */
  own: boolean
}

interface Transient {
  hydrated: boolean
  /** Everything in the state is saved on this device. False while storage is full or blocked. */
  storageOk: boolean
  /**
   * This device's progress was saved by a newer build of the app (or could not be read): this page neither changes it
   * nor saves anything.
   */
  outdated: boolean
  /** The problem open here was finished (or cleared by a reset) in another tab: its page says so. */
  closedElsewhere: ClosedElsewhere | null
  /** Another tab last saved this other open problem over the one here (there is one place for the open problem). */
  otherAttemptId: string | null
  toasts: ToastItem[]
}

interface Actions {
  // settings / auth
  setSettings: (patch: Partial<Settings>) => void
  unlock: () => void
  lock: () => void
  // attempt lifecycle
  startAttempt: (input: StartAttemptInput) => Attempt
  acceptStep: (input: AcceptStepInput) => AttemptStep | null
  answerProperty: (stepIdx: number, outcome: 'correct' | 'wrong', chip?: ChipId) => void
  /** `key`: the ladder key the rejection counts against (default: the next step index). */
  rejectStep: (pattern?: string, now?: number, key?: number) => void
  /**
   * Guided mode: the cards for this line are on the screen (`key`: the line, default the next step index). From now on
   * the line counts as picked however she enters it.
   */
  showCards: (key?: number) => void
  /** Guided mode: a wrong card picked: `step_rejected` with its named mistake and `via: 'card'`; it leaves the cards. */
  rejectCard: (input: { pattern?: string; text: string; key?: number; now?: number }) => void
  /** Guided mode: "Type it yourself instead" (true) or back to the cards (false), for a line whose cards were shown. */
  typeCardLine: (typing: boolean, key?: number) => void
  undoStep: () => AttemptStep | null
  useHint: (stepIdx: number, rung: 1 | 2 | 3, now?: number) => void
  /** Debounced 500 ms; flushed by acceptStep/finish/abandon. */
  setDraft: (text: string) => void
  flushDraft: () => void
  setFinal: (patch: Partial<AttemptFinal>) => void
  /** `part`: which box, for a check that grades several boxes each time (see `final_answer.part`). */
  recordFinalAnswer: (input: { correct: boolean; pattern?: string; via?: 'builder' | 'text'; part?: string; now?: number }) => void
  setNudged: () => void
  setSwapped: (swapped?: boolean) => void
  addActiveSecs: (secs: number) => void
  finishAttempt: (input?: FinishAttemptInput) => ProblemSummary | null
  abandonAttempt: (now?: number) => void
  /**
   * Leave the open attempt without starting another (a problem skipped in a set): `problem_abandoned` when she has
   * done anything in it, as when another problem starts; nothing at all when she only opened it.
   */
  leaveAttempt: (now?: number) => void
  // drill
  recordDrillAnswer: (skill: string, correct: boolean, kind: 'property' | 'legal', now?: number) => void
  // celebrations
  /** Streak milestones now celebrated (store/milestones.ts): kept in the rewards' slice so each happens once. */
  noteMilestones: (milestones: readonly number[]) => void
  /** Mistake Monsters caught for the first time (store/catches.ts): kept in the rewards' slice so each catch shows once. */
  noteCatches: (patterns: readonly string[]) => void
  // daily quests and the chest (docs/progress/phone-quests.md)
  /**
   * A set ended: she saw its results (pages/SetPage.tsx, after its one break). Logs `set_done` once per set, which the
   * daily quests read.
   */
  noteSetDone: (input: { setId: string; done: readonly string[]; skipped: number; now?: number }) => void
  /**
   * Open the chest of `day` (today's, or yesterday's on the next day): draws its reward (store/chest.ts) and logs
   * `chest_opened`. The caller shows the chest only when that day's three quests are done (session/quests.ts). Null when
   * that chest was opened already or the day is neither today nor yesterday.
   */
  openChest: (day: string, now?: number) => ChestReward | null
  /**
   * One finished run in the running game (pages/Dash.tsx): logs `dash_run` — spending one of today's play
   * tokens (src/dash/tokens.ts) — and keeps the best score. False when no token is left today.
   */
  noteDashRun: (input: { runner: string; score: number; now?: number }) => boolean
  // SAT practice (docs/progress/sat-engine.md)
  /**
   * SAT questions she answered: one checked question in practice, every answered one when a test ends. Each is one
   * `final_answer` and one `problem_done`; ids already in the log are left out, so handing the same rows in again adds
   * nothing. The day counts for the streak in both modes.
   */
  recordSatAnswers: (rows: readonly SatAnswerRow[], now?: number) => void
  /** A finished run's result (store/satResults.ts), beside those another window saved. The same run again changes nothing. */
  addSatResult: (result: SatResult) => void
  // study sets (src/store/studySets.ts)
  createStudySet: (input: { title: string; cards?: readonly StudyDraftCard[]; source?: StudySet['source']; now?: number }) => StudyWriteResult
  renameStudySet: (id: string, title: string, now?: number) => StudyWriteResult
  saveStudySet: (id: string, input: { title: string; cards: readonly StudyDraftCard[]; now?: number }) => StudyWriteResult
  deleteStudySet: (id: string) => void
  /** Store `ms` only when it is faster than the set's best match. */
  recordStudyMatch: (id: string, ms: number, now?: number) => void
  noteStudyLearned: (setId: string, cardId: string, now?: number) => void
  noteStudyRound: (setId: string, mode: 'flash' | 'learn' | 'match' | 'test', now?: number) => void
  // maintenance
  resetProgress: () => void
  /** `kept: false`: the text is not saved anywhere yet, so "Last backup" waits for `noteBackup`. */
  exportJson: (opts?: { kept?: boolean }) => string
  noteBackup: () => void
  /** `unsaved`: the import is in this tab, but this device had no room to save it. */
  importJson: (text: string, mode: ImportMode) => { ok: true; added: number; unsaved?: true } | { ok: false; error: string }
  /**
   * Settle the rewards' days (store/rewards.ts `settleDays`), then fold and delete events older than 60 days (`fold`
   * false: only settle).
   */
  compactNow: (now?: number, fold?: boolean) => number
  // transient
  toast: (message: string, opts?: { tone?: ToastTone; detail?: string }) => number
  dismissToast: (id: number) => void
  markHydrated: () => void
  /** After a round of writes: the keys that could not be saved (none: all is saved). */
  noteStorage: (failedKeys: string[]) => void
  noteUnreadable: (slice: string, rescued: boolean) => void
  noteOutdated: () => void
}

export type StoreState = PersistedState & Transient & Actions

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const DRAFT_DEBOUNCE_MS = 500
const OUTDATED = 'a newer version of the app saved the progress on this device. Reload this page first, then import.'
/** Her words for a slice that could not be read. */
const UNREADABLE: Record<string, string> = {
  settings: 'your settings',
  attempt: 'the problem you had open',
  studySets: 'your study sets',
  satResults: 'your exam practice results',
}
let draftTimer: ReturnType<typeof setTimeout> | null = null
let pendingDraft: string | null = null
let toastSeq = 1

function iso(now: number): string {
  return new Date(now).toISOString()
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/** Every slice checked, a missing or unreadable one filled with its default, so a corrupt storage never crashes the app. */
function normalizeSlices(persisted: unknown): PersistedState {
  const p = isPlainObject(persisted) ? (persisted as Partial<PersistedState>) : {}
  const base = defaultPersisted()
  const meta: Partial<Meta> = isPlainObject(p.meta) ? p.meta : {}
  // A record with no start date is older than we can say, not begun now (session/firstRun.ts). Only an empty device is new.
  const createdAt = typeof meta.createdAt === 'string' ? meta.createdAt : isPlainObject(persisted) ? iso(0) : base.meta.createdAt
  const settings = normalizeSettings(p.settings)
  const events = Array.isArray(p.events) ? (p.events as unknown[]).filter((e): e is Ev => isPlainObject(e) && typeof e.t === 'string' && typeof e.at === 'number') : []
  const weekly = normalizeWeekly(p.weekly)
  const streak = normalizeStreak(p.streak)
  const attempt = isPlainObject(p.attempt) && typeof p.attempt.id === 'string' && Array.isArray(p.attempt.steps) ? (p.attempt as Attempt) : null
  return {
    meta: { ...base.meta, ...meta, createdAt, schemaVersion: SCHEMA_VERSION },
    settings,
    auth: { ok: isPlainObject(p.auth) && p.auth.ok === true },
    // Finished already (another tab saved its copy of the open problem afterwards): not offered again.
    attempt: attempt && events.some((e) => e.t === 'problem_done' && e.attemptId === attempt.id) ? null : attempt,
    events,
    weekly,
    streak,
    rewards: normalizeRewards(p.rewards),
    studySets: normalizeStudySets(p.studySets),
    satResults: normalizeSatResults(p.satResults),
  }
}

/**
 * The log with new events at its end. Where the clock was ahead before and is right again, the rewards' marks lie in
 * the future: they move back first, or the new events would earn nothing (store/rewards.ts `makeRoomAt`). With a clock
 * that is behind, the counters note that they do not hold these events yet (./ledger.ts).
 */
function logged(s: Pick<PersistedState, 'events' | 'rewards' | 'weekly'>, ...added: Ev[]): Pick<PersistedState, 'events' | 'rewards' | 'weekly'> {
  const { events, rewards } = makeRoomAt(s, Math.min(...added.map((e) => e.at)))
  const ledger = ledgerOf(s.weekly)
  const late = ledger ? openKeys(added, ledger.through) : []
  const weekly = ledger && late.length > 0 ? withLedger(s.weekly, ledger.through, [...ledger.open, ...late]) : s.weekly
  return { events: [...events, ...added], rewards, weekly }
}

/** The mark of a log that was started anew (a reset, a replace import). */
function nextEpoch(meta: PersistedState['meta']): PersistedState['meta'] {
  const now = Date.now()
  // With the old mark lost, a number that no count of resets reaches.
  return { ...meta, epoch: meta.epochUnknown ? now : (meta.epoch ?? 0) + 1, epochAt: now, epochUnknown: undefined }
}

/** The slices just read held a log and counters of two writers (./merge.ts `tidied`): what was made whole is not saved yet. */
let untidy = false

/** Actions that only touch this tab: they need nothing from the others first. */
const THIS_TAB_ONLY = new Set(['toast', 'dismissToast', 'markHydrated', 'noteStorage', 'noteUnreadable', 'noteOutdated', 'setDraft'])

/** Actions running now: one action calling another is one change. */
let running = 0

/** Every action takes in what the other tabs saved before it reads the state. */
function transacted<T extends object>(state: T): T {
  const out: Record<string, unknown> = Object.fromEntries(Object.entries(state))
  for (const [name, value] of Object.entries(state)) {
    if (typeof value !== 'function' || THIS_TAB_ONLY.has(name)) continue
    out[name] = (...args: unknown[]): unknown => {
      if (running === 0) syncTabs()
      running += 1
      try {
        return (value as (...a: unknown[]) => unknown)(...args)
      } finally {
        running -= 1
      }
    }
  }
  return out as T
}

/** The rewards slice with the days settled under the goal in `settings` (a new object only when something changed). */
function settled(s: Pick<PersistedState, 'rewards' | 'events' | 'settings'>, now: number): RewardsState {
  return settleDays(s.rewards, s.events, dailyGoalOf(s.settings), now)
}

/** Ask the browser not to clear this site's data on its own. False where it cannot be asked. */
function askToKeepStorage(): boolean {
  try {
    const storage = typeof navigator === 'undefined' ? undefined : navigator.storage
    if (typeof storage?.persist !== 'function') return false
    storage.persist().catch(() => {})
    return true
  } catch {
    return false
  }
}

function touch(attempt: Attempt, now: number): Attempt {
  return { ...attempt, lastActiveAt: iso(now) }
}

/** Her own problem's events carry `own` ("Check my own problem"); a generated problem's carry nothing new. */
function ownMark(attempt: Pick<Attempt, 'own'>): { own?: true } {
  return attempt.own !== undefined ? { own: true } : {}
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

// Deferred: the store may not exist yet on the very first read and write.
const fanOut = createFanOutStorage({
  normalize: normalizeSlices,
  onResult: (failed) => queueMicrotask(() => useStore.getState().noteStorage(failed)),
  onUnreadable: (slice, rescued) => queueMicrotask(() => useStore.getState().noteUnreadable(slice, rescued)),
  onNewerSchema: () => queueMicrotask(() => useStore.getState().noteOutdated()),
  onConflict: () => queueMicrotask(() => syncTabs()),
})

export const useStore = create<StoreState>()(
  persist(
    (set, get) => transacted<StoreState>({
      ...defaultPersisted(),
      hydrated: false,
      storageOk: true,
      outdated: false,
      closedElsewhere: null,
      otherAttemptId: null,
      toasts: [],

      // --- settings / auth --------------------------------------------------
      setSettings: (patch) =>
        set((s) => {
          const settings = { ...s.settings, ...patch }
          // A new daily goal applies from today: the days before keep how they went under the old one.
          if (dailyGoalOf(settings) === dailyGoalOf(s.settings)) return { settings }
          const rewards = settled(s, Date.now())
          return rewards === s.rewards ? { settings } : { settings, rewards }
        }),
      unlock: () => set({ auth: { ok: true } }),
      lock: () => set({ auth: { ok: false } }),

      // --- attempt ----------------------------------------------------------
      startAttempt: (input) => {
        const now = input.now ?? Date.now()
        const s = get()
        const prev = s.attempt
        // A problem she only opened is not an attempt: leaving it is not "unfinished".
        const left =
          prev && (prev.problemId !== input.problemId || prev.difficulty !== input.difficulty) && attemptTouched(prev, s.events)
            ? logged(s, { t: 'problem_abandoned', at: now, attemptId: prev.id, skill: prev.skill, ...ownMark(prev) })
            : {}
        const attempt: Attempt = {
          id: `${input.problemId}#${now.toString(36)}`,
          problemId: input.problemId,
          moduleId: input.moduleId,
          templateId: input.templateId,
          skill: input.skill,
          seed: input.seed,
          difficulty: input.difficulty,
          genVersion: input.genVersion,
          mode: input.mode ?? (get().settings.testMode ? 'timed' : 'normal'),
          startedAt: iso(now),
          lastActiveAt: iso(now),
          steps: [],
          hintsUsed: {},
          draft: '',
          nudged: false,
          swapped: false,
          currentRejections: 0,
          rejectionsByIdx: {},
          activeSecs: 0,
          ...(input.own !== undefined ? { own: input.own } : {}),
        }
        pendingDraft = null
        if (draftTimer) clearTimeout(draftTimer)
        set({ attempt, ...left, closedElsewhere: null })
        return attempt
      },

      acceptStep: (input) => {
        const s = get()
        const a = s.attempt
        if (!a) return null
        const now = input.now ?? Date.now()
        if (draftTimer) clearTimeout(draftTimer)
        pendingDraft = null
        const key = String(input.hintKey ?? a.steps.length)
        // Rung 3 ("Show the step") marks the step shown whether or not "Use this line" was clicked.
        const revealed = Boolean(input.revealed) || (a.hintsUsed[key] ?? 0) >= 3
        const tries = a.rejectionsByIdx ? (a.rejectionsByIdx[key] ?? 0) : a.currentRejections
        // Guided mode: a line kept after its cards were shown counts as picked, however she entered it.
        const via = input.via ?? (a.picks?.[key] ? ('card' as const) : undefined)
        const step: AttemptStep = {
          idx: a.steps.length,
          text: input.text,
          latex: input.latex,
          accepted: true,
          firstTry: tries === 0 && !revealed,
          revealed,
          property: s.settings.askProperty === 'off' ? 'off' : 'skipped',
          propertyTag: input.propertyTag,
          ...(via ? { via } : {}),
        }
        const ev: Ev = {
          t: 'step_accepted',
          at: now,
          attemptId: a.id,
          skill: a.skill,
          stepIdx: step.idx,
          firstTry: step.firstTry,
          revealed: step.revealed,
          property: step.property,
          ...(via ? { via } : {}),
          ...(input.rule ? { rule: input.rule } : {}),
          ...ownMark(a),
        }
        set({
          attempt: touch({ ...a, steps: [...a.steps, step], draft: '', currentRejections: 0 }, now),
          ...logged(s, ev),
        })
        return step
      },

      answerProperty: (stepIdx, outcome, chip) => {
        const s = get()
        const a = s.attempt
        if (!a) return
        const steps = a.steps.map((st) => (st.idx === stepIdx ? { ...st, property: outcome as PropertyOutcome, chip } : st))
        // Patch the matching step_accepted event (same attempt, same step) in place.
        const events = s.events.slice()
        for (let i = events.length - 1; i >= 0; i--) {
          const e = events[i]!
          if (e.t === 'step_accepted' && e.attemptId === a.id && e.stepIdx === stepIdx) {
            events[i] = { ...e, property: outcome }
            break
          }
        }
        set({ attempt: { ...a, steps }, events })
      },

      rejectStep: (pattern, now = Date.now(), key) => {
        const s = get()
        const a = s.attempt
        if (!a) return
        const ev: Ev = { t: 'step_rejected', at: now, attemptId: a.id, skill: a.skill, stepIdx: a.steps.length, pattern, ...ownMark(a) }
        const k = String(key ?? a.steps.length)
        const rejectionsByIdx = { ...a.rejectionsByIdx, [k]: (a.rejectionsByIdx?.[k] ?? 0) + 1 }
        set({ attempt: touch({ ...a, currentRejections: a.currentRejections + 1, rejectionsByIdx }, now), ...logged(s, ev) })
      },

      showCards: (key) => {
        const a = get().attempt
        if (!a) return
        const k = String(key ?? a.steps.length)
        if (a.picks?.[k]) return
        set({ attempt: { ...a, picks: { ...a.picks, [k]: { wrong: [] } } } })
      },

      rejectCard: ({ pattern, text, key, now = Date.now() }) => {
        const s = get()
        const a = s.attempt
        if (!a) return
        const ev: Ev = { t: 'step_rejected', at: now, attemptId: a.id, skill: a.skill, stepIdx: a.steps.length, pattern, via: 'card', ...ownMark(a) }
        const k = String(key ?? a.steps.length)
        const rejectionsByIdx = { ...a.rejectionsByIdx, [k]: (a.rejectionsByIdx?.[k] ?? 0) + 1 }
        const line: LinePicks = a.picks?.[k] ?? { wrong: [] }
        const picks = { ...a.picks, [k]: { ...line, wrong: line.wrong.includes(text) ? line.wrong : [...line.wrong, text] } }
        set({ attempt: touch({ ...a, currentRejections: a.currentRejections + 1, rejectionsByIdx, picks }, now), ...logged(s, ev) })
      },

      typeCardLine: (typing, key) => {
        const a = get().attempt
        if (!a) return
        const k = String(key ?? a.steps.length)
        const line = a.picks?.[k]
        if (!line || Boolean(line.typing) === typing) return
        const next: LinePicks = { wrong: line.wrong, ...(typing ? { typing: true } : {}) }
        set({ attempt: { ...a, picks: { ...a.picks, [k]: next } } })
      },

      undoStep: () => {
        const s = get()
        const a = s.attempt
        if (!a || a.steps.length === 0) return null
        const now = Date.now()
        const last = a.steps[a.steps.length - 1]!
        const ev: Ev = { t: 'step_undone', at: now, attemptId: a.id, skill: a.skill, stepIdx: last.idx, ...ownMark(a) }
        set({
          attempt: touch({ ...a, steps: a.steps.slice(0, -1), draft: last.text, currentRejections: 0 }, now),
          ...logged(s, ev),
        })
        return last
      },

      useHint: (stepIdx, rung, now = Date.now()) => {
        const s = get()
        const a = s.attempt
        if (!a) return
        const prev = a.hintsUsed[String(stepIdx)] ?? 0
        const hintsUsed = { ...a.hintsUsed, [String(stepIdx)]: Math.max(prev, rung) as HintRung }
        const ev: Ev = { t: 'hint', at: now, attemptId: a.id, skill: a.skill, stepIdx, rung, ...ownMark(a) }
        set({ attempt: touch({ ...a, hintsUsed }, now), ...logged(s, ev) })
      },

      setDraft: (text) => {
        pendingDraft = text
        if (draftTimer) clearTimeout(draftTimer)
        draftTimer = setTimeout(() => {
          draftTimer = null
          get().flushDraft()
        }, DRAFT_DEBOUNCE_MS)
      },

      flushDraft: () => {
        if (draftTimer) {
          clearTimeout(draftTimer)
          draftTimer = null
        }
        if (pendingDraft === null) return
        const text = pendingDraft
        pendingDraft = null
        const a = get().attempt
        if (!a || a.draft === text) return
        set({ attempt: touch({ ...a, draft: text }, Date.now()) })
      },

      setFinal: (patch) => {
        const a = get().attempt
        if (!a) return
        set({ attempt: { ...a, final: { ...a.final, ...patch } } })
      },

      recordFinalAnswer: ({ correct, pattern, via, part, now = Date.now() }) => {
        const s = get()
        const a = s.attempt
        if (!a) return
        const ev: Ev = { t: 'final_answer', at: now, attemptId: a.id, skill: a.skill, correct, pattern, via, ...(part !== undefined ? { part } : {}), ...ownMark(a) }
        const final: AttemptFinal = {
          ...a.final,
          correct,
          everWrong: Boolean(a.final?.everWrong) || !correct,
          firstCorrect: a.final?.firstCorrect ?? correct,
        }
        set({ attempt: touch({ ...a, final }, now), ...logged(s, ev) })
      },

      setNudged: () => {
        const a = get().attempt
        if (a && !a.nudged) set({ attempt: { ...a, nudged: true } })
      },

      setSwapped: (swapped = true) => {
        const a = get().attempt
        if (a && a.swapped !== swapped) set({ attempt: { ...a, swapped } })
      },

      addActiveSecs: (secs) => {
        const a = get().attempt
        if (a && secs > 0) set({ attempt: { ...a, activeSecs: a.activeSecs + secs } })
      },

      finishAttempt: (input = {}) => {
        const s = get()
        const a = s.attempt
        if (!a) return null
        const now = input.now ?? Date.now()
        if (draftTimer) clearTimeout(draftTimer)
        pendingDraft = null
        const steps = a.steps.length
        const firstTry = a.steps.filter((st) => st.firstTry).length
        // A rung-3 reveal on an answer-only problem counts as one revealed item (final.revealed).
        const revealed = a.steps.filter((st) => st.revealed).length + (a.final?.revealed ? 1 : 0)
        const hints = s.events.filter((e) => e.t === 'hint' && e.attemptId === a.id).length
        // Decided by the attempt: one wrong final answer / verdict / check anywhere makes it false.
        const finalCorrect = (input.finalCorrect ?? a.final?.correct ?? true) && !a.final?.everWrong
        const secs = Math.round(a.activeSecs + (input.secs ?? 0))
        const picked = a.steps.filter((st) => st.via === 'card').length
        const ev: Ev = {
          t: 'problem_done',
          at: now,
          attemptId: a.id,
          skill: a.skill,
          moduleId: a.moduleId,
          steps,
          // Answer-only problems: first try = the first final-answer check was right.
          firstTryRate: steps > 0 ? firstTry / steps : a.final?.firstCorrect === true ? 1 : 0,
          hints,
          revealed,
          finalCorrect,
          mode: a.mode,
          secs,
          ...(picked > 0 ? { picked } : {}),
          ...ownMark(a),
        }
        const streak = a.mode === 'normal' ? bumpStreak(s.streak, dayKey(now)) : s.streak
        // Asked once, now that there is something to lose: the browser then clears this site last, not first.
        const asked = !s.meta.askedPersist && askToKeepStorage()
        set({ attempt: null, ...logged(s, ev), streak, ...(asked ? { meta: { ...s.meta, askedPersist: true as const } } : {}) })
        return {
          skill: a.skill,
          steps,
          firstTry,
          hints,
          revealed,
          finalCorrect,
          secs,
          streak: currentStreak(streak, now),
          mode: a.mode,
          picked,
          own: a.own !== undefined,
        }
      },

      abandonAttempt: (now = Date.now()) => {
        const s = get()
        const a = s.attempt
        if (!a) return
        if (draftTimer) clearTimeout(draftTimer)
        pendingDraft = null
        const ev: Ev = { t: 'problem_abandoned', at: now, attemptId: a.id, skill: a.skill, ...ownMark(a) }
        set({ attempt: null, ...logged(s, ev) })
      },

      leaveAttempt: (now = Date.now()) => {
        // A draft typed in the last moments counts as work: put it on the attempt before deciding.
        get().flushDraft()
        const s = get()
        const a = s.attempt
        if (!a) return
        if (attemptTouched(a, s.events)) {
          s.abandonAttempt(now)
          return
        }
        set({ attempt: null })
      },

      // --- drill ------------------------------------------------------------
      recordDrillAnswer: (skill, correct, kind, now = Date.now()) => {
        const ev: Ev = { t: 'drill_answer', at: now, skill, correct, kind }
        set((s) => logged(s, ev))
      },

      // --- celebrations -----------------------------------------------------
      noteMilestones: (milestones) =>
        set((s) => {
          const merged = mergeMilestones(s.rewards.milestones, milestones)
          const had = s.rewards.milestones ?? []
          if (merged.length === had.length && merged.every((m, i) => m === had[i])) return {}
          return { rewards: { ...s.rewards, milestones: merged } }
        }),
      noteCatches: (patterns) =>
        set((s) => {
          const merged = mergeCatches(s.rewards.caught, patterns)
          const had = s.rewards.caught ?? []
          if (merged.length === had.length && merged.every((p, i) => p === had[i])) return {}
          return { rewards: { ...s.rewards, caught: merged } }
        }),

      // --- daily quests and the chest ---------------------------------------
      noteSetDone: ({ setId, done, skipped, now = Date.now() }) =>
        set((s) => {
          if (s.events.some((e) => e.t === 'set_done' && e.setId === setId)) return {}
          const ev: Ev = { t: 'set_done', at: now, setId, done: [...done], skipped }
          return logged(s, ev)
        }),
      openChest: (day, now = Date.now()) => {
        const s = get()
        const today = dayKey(now)
        if (day !== today && day !== addDays(today, -1)) return null
        if (chestOpenings(s.events).has(day)) return null
        // What she has right now decides what the day's draw can give (a rest day she may hold, a theme she lacks).
        const view = rewardsViewOf(s, now)
        const reward = drawChestReward(day, { owned: ownedThemes(s.events), restEligible: chestRestEligible(view, s.events, now) })
        const ev: Ev = { t: 'chest_opened', at: now, day, reward }
        set(logged(s, ev))
        return reward
      },
      noteDashRun: ({ runner, score, now = Date.now() }) => {
        let accepted = false
        set((s) => {
          if (dashTokens(s.events, dayKey(now)) <= 0) return {}
          accepted = true
          const ev: Ev = { t: 'dash_run', at: now, runner, score }
          const best = s.rewards.dashBest ?? 0
          const next = logged(s, ev)
          return score > best ? { ...next, rewards: { ...next.rewards, dashBest: score } } : next
        })
        return accepted
      },

      // --- SAT practice -----------------------------------------------------
      recordSatAnswers: (rows, now = Date.now()) =>
        set((s) => {
          const inLog = new Set(s.events.flatMap((e) => (e.t === 'problem_done' && e.moduleId === 'sat' ? [e.attemptId] : [])))
          const fresh = rows.filter((r) => !inLog.has(r.attemptId))
          if (fresh.length === 0) return {}
          const evs = fresh.flatMap((r): Ev[] => [
            { t: 'final_answer', at: now, attemptId: r.attemptId, skill: r.skill, correct: r.ok, ...(r.pattern && !r.ok ? { pattern: r.pattern } : {}) },
            {
              t: 'problem_done',
              at: now,
              attemptId: r.attemptId,
              skill: r.skill,
              moduleId: 'sat',
              steps: 0,
              firstTryRate: r.ok ? 1 : 0,
              hints: 0,
              revealed: 0,
              finalCorrect: r.ok,
              mode: r.mode,
              secs: Math.round(r.secs),
            },
          ])
          // Answers from an earlier day that come in only now: that day joins the streak that has gone on since. (A last day
          // that is still to come is a clock that ran ahead once: that one starts over.)
          const day = dayKey(now)
          const past = day < s.streak.lastDay && s.streak.lastDay <= dayKey(Date.now())
          return { ...logged(s, ...evs), streak: past ? mergeStreak(s.streak, { lastDay: day, count: 1 }) : bumpStreak(s.streak, day) }
        }),
      addSatResult: (result) =>
        set((s) => {
          const satResults = addSatResultIn(s.satResults, result)
          return satResults === s.satResults ? {} : { satResults }
        }),

      // --- study sets -------------------------------------------------------
      createStudySet: (input) => {
        let result: StudyWriteResult = { ok: false, error: 'Give the set a title.' }
        set((s) => {
          const built = createStudySetIn(s.studySets, input)
          result = built.result
          return built.result.ok ? { studySets: built.sets } : {}
        })
        return result
      },
      renameStudySet: (id, title, now) => {
        let result: StudyWriteResult = { ok: false, error: 'That study set is not on this device.' }
        set((s) => {
          const built = renameStudySetIn(s.studySets, id, title, now)
          result = built.result
          return built.result.ok ? { studySets: built.sets } : {}
        })
        return result
      },
      saveStudySet: (id, input) => {
        let result: StudyWriteResult = { ok: false, error: 'That study set is not on this device.' }
        set((s) => {
          const built = saveStudySetIn(s.studySets, id, input)
          result = built.result
          return built.result.ok ? { studySets: built.sets } : {}
        })
        return result
      },
      deleteStudySet: (id) => set((s) => ({ studySets: s.studySets.filter((set) => set.id !== id) })),
      recordStudyMatch: (id, ms, now) =>
        set((s) => {
          const studySets = recordMatchIn(s.studySets, id, ms, now)
          return studySets === s.studySets ? {} : { studySets: [...studySets] }
        }),
      noteStudyLearned: (setId, cardId, now = Date.now()) => set((s) => logged(s, { t: 'study_learned', setId, cardId, at: now })),
      noteStudyRound: (setId, mode, now = Date.now()) => set((s) => logged(s, { t: 'study_round', setId, mode, at: now })),

      // --- maintenance ------------------------------------------------------
      resetProgress: () => {
        if (draftTimer) clearTimeout(draftTimer)
        pendingDraft = null
        const { meta } = get()
        fanOut.clearStoredAttempt()
        set({
          meta: nextEpoch(meta),
          attempt: null,
          events: [],
          weekly: {},
          streak: { ...EMPTY_STREAK },
          rewards: emptyRewards(),
          satResults: [],
        })
      },

      exportJson: ({ kept = true } = {}) => {
        const s = get()
        // The saved slices are newer than this build can read: they go out exactly as they are.
        if (s.outdated) return rescueText()
        const now = Date.now()
        const json = JSON.stringify(buildBackup(s, now), null, 2)
        if (kept) s.noteBackup()
        return json
      },

      noteBackup: () => {
        const s = get()
        if (!s.outdated) set({ meta: { ...s.meta, lastBackupAt: iso(Date.now()) } })
      },

      importJson: (text, mode) => {
        const s = get()
        if (s.outdated) return { ok: false, error: OUTDATED }
        const r = importBackup(s, text, mode)
        if (!r.ok) return { ok: false, error: r.error }
        const settings = settingsAfterImport(s.settings, r.settings, mode)
        // The imported log is read again from where the slice stopped settling (a merge goes back to the earlier one).
        const rewards = settled({ rewards: r.rewards, events: r.events, settings }, Date.now())
        // A replace throws this device's log away: other tabs must not bring it back.
        const meta = mode === 'replace' ? nextEpoch(s.meta) : s.meta
        set({
          meta,
          events: r.events,
          weekly: r.weekly,
          streak: r.streak,
          settings,
          rewards,
          studySets: r.studySets,
          satResults: r.satResults,
        })
        return { ok: true, added: r.added, ...(fanOut.isSaved(get()) ? {} : { unsaved: true as const }) }
      },

      compactNow: (now = Date.now(), fold = true) => {
        const s = get()
        if (s.outdated) return 0
        // A start with the clock ahead settled days that have not come yet: they are open again.
        const yesterday = addDays(dayKey(now), -1)
        const from = s.rewards.settledThrough > yesterday ? { ...s, rewards: { ...s.rewards, settledThrough: yesterday } } : s
        // The days are settled before any event goes (and on every start, so a past day keeps how it went).
        let rewards = settled(from, now)
        // Counters an older build folded do not say what is in them: from now on they do.
        const book = bookOf(s, now)
        const weekly = book.sure ? s.weekly : withLedger(s.weekly, book.through, book.open)
        const r = fold ? compact(s.events, weekly, now) : { events: s.events, weekly, folded: 0 }
        if (r.folded > 0) rewards = foldRewards(rewards, s.events, now - SIXTY_DAYS_MS)
        if (r.folded > 0 || weekly !== s.weekly) set({ events: r.events, weekly: r.weekly, rewards })
        else if (rewards !== s.rewards) set({ rewards })
        return r.folded
      },

      // --- transient --------------------------------------------------------
      toast: (message, opts) => {
        const id = toastSeq++
        set((s) => ({ toasts: [...s.toasts, { id, message, tone: opts?.tone ?? 'info', detail: opts?.detail }] }))
        return id
      },
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
      markHydrated: () => set({ hydrated: true }),
      noteStorage: (failedKeys) => {
        const s = get()
        const ok = failedKeys.length === 0
        if (ok === s.storageOk) return
        set({ storageOk: ok })
        if (ok) {
          s.toast('Saving works again.', { tone: 'ok', detail: 'Everything you did on this page is saved on this device now.' })
          return
        }
        s.toast('Progress could not be saved on this device.', {
          tone: 'bad',
          detail: `Storage is blocked or full (${failedKeys.join(', ')}). The app keeps working. Export a backup from Progress before you close it.`,
        })
      },
      noteUnreadable: (slice, rescued) => {
        const what = UNREADABLE[slice] ?? 'your progress'
        get().toast(rescued ? `Part of ${what} could not be read.` : `The saved copy of ${what} could not be read.`, {
          tone: 'bad',
          detail: `${rescued ? 'The rest of it is here.' : 'The app started that part again.'} The unreadable copy is kept on this device, so do not clear this site's data. If you have a backup, import it on the Progress page and choose Merge.`,
        })
      },
      noteOutdated: () => {
        if (get().outdated) return
        set({ outdated: true })
      },
    }),
    {
      name: PERSIST_NAME,
      version: SCHEMA_VERSION,
      storage: fanOut,
      partialize: (s): PersistedState => ({
        meta: s.meta,
        settings: s.settings,
        auth: s.auth,
        attempt: s.attempt,
        events: s.events,
        weekly: s.weekly,
        streak: s.streak,
        rewards: s.rewards,
        studySets: s.studySets,
        satResults: s.satResults,
      }),
      merge: (persisted, current) => {
        const read = normalizeSlices(persisted)
        const whole = tidied(read, dailyGoalOf(read.settings))
        untidy = whole !== read
        return { ...current, ...whole }
      },
      // Steps live in ./migrations.ts. A newer schema than this build's is read as well as it can be and never written.
      migrate: (persisted, from) => migrateState(persisted as Record<string, unknown>, from) as unknown as PersistedState,
      onRehydrateStorage: () => (state, error) => {
        if (!state) {
          // The state holds the defaults now: written out, they would replace everything she has.
          console.error('The saved progress could not be read.', error)
          fanOut.leaveAlone()
          queueMicrotask(() => useStore.getState().noteOutdated())
          return
        }
        fanOut.noteLoaded(state, untidy ? ['events', 'rewards'] : [])
        state.markHydrated()
      },
    },
  ),
)

// A direct setState (tests, problem/workedExample.ts) takes in the other tabs' work first, as an action does.
const setHere = useStore.setState
useStore.setState = ((...args: Parameters<typeof setHere>) => {
  if (running === 0) syncTabs()
  setHere(...args)
}) as typeof setHere

/**
 * Take in what other tabs of the app saved since this one last looked. Nothing is written unless this tab has something
 * the stored slices lack.
 */
export function syncTabs(): void {
  const got = fanOut.pull(useStore.getState())
  if (!got) return
  const { patch, closed, otherAttemptId } = got
  setHere({ ...patch, ...(closed ? { closedElsewhere: closed } : {}), ...(otherAttemptId ? { otherAttemptId } : {}) })
}

const SLICE_KEYS = new Set<string>(Object.values(STORAGE_KEYS))
/** A slice changed and no record followed: it was written by a tab that keeps none. */
const NO_RECORD_MS = 400

let stopListening: (() => void) | null = null

/** Follow the other tabs while this one is open. */
function listenToTabs(): void {
  if (stopListening || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return
  let timer: ReturnType<typeof setTimeout> | null = null
  const cancel = () => {
    if (timer) clearTimeout(timer)
    timer = null
  }
  const onStorage = (e: StorageEvent) => {
    // The record is written last, so everything it describes is there.
    if (e.key === SYNC_KEY) {
      cancel()
      syncTabs()
    } else if (e.key === null || SLICE_KEYS.has(e.key)) {
      cancel()
      timer = setTimeout(() => syncTabs(), NO_RECORD_MS)
    }
  }
  // A tab that was asleep may have missed the events.
  const onShow = () => {
    if (document.visibilityState !== 'hidden') syncTabs()
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener('pageshow', onShow)
  document.addEventListener('visibilitychange', onShow)
  stopListening = () => {
    cancel()
    window.removeEventListener('storage', onStorage)
    window.removeEventListener('pageshow', onShow)
    document.removeEventListener('visibilitychange', onShow)
  }
}

/**
 * Has she worked on a day before today, less than 60 days ago? If not, "60 days ago" may come from a wrong clock: the
 * log could be last week's.
 */
function workedLately(events: readonly Ev[], now: number): boolean {
  const today = dayKey(now)
  return events.some((e) => e.at >= now - SIXTY_DAYS_MS && dayKey(e.at) < today)
}

/**
 * Run once at app start (safe to call again): follow the other tabs, settle the days, fold the old events.
 *
 * With no work in the last 60 days before today, this start does not fold: it notes the day, and a start on a later day
 * does. A long break costs a day, and a clock that is wrong for one day costs nothing.
 */
export function bootStore(now = Date.now()): void {
  const s = useStore.getState()
  if (!s.hydrated) s.markHydrated()
  listenToTabs()
  syncTabs()
  const { events, meta, outdated } = useStore.getState()
  if (outdated || fanOut.isReadOnly()) return
  if (untidy) {
    untidy = false
    setHere({})
  }
  const today = dayKey(now)
  const waited = meta.foldAfter !== undefined && meta.foldAfter < today
  if (events.length === 0 || waited || workedLately(events, now)) {
    s.compactNow(now)
    // The note has done its work: the next gap waits its own day.
    if (meta.foldAfter !== undefined) setHere((st) => ({ meta: { ...st.meta, foldAfter: undefined } }))
    return
  }
  s.compactNow(now, false)
  if (meta.foldAfter !== today && compact(events, {}, now).folded > 0) setHere((st) => ({ meta: { ...st.meta, foldAfter: today } }))
}

/** Tests: wipe memory + storage back to defaults. */
export function resetStoreForTests(): void {
  if (draftTimer) clearTimeout(draftTimer)
  draftTimer = null
  pendingDraft = null
  stopListening?.()
  stopListening = null
  useStore.persist.clearStorage()
  fanOut.reset()
  setHere({ ...defaultPersisted(), hydrated: true, storageOk: true, outdated: false, closedElsewhere: null, otherAttemptId: null, toasts: [] })
}

// ---------------------------------------------------------------------------
// Hooks (memoized selector wrappers)
// ---------------------------------------------------------------------------

export const useSettings = (): Settings => useStore((s) => s.settings)
export const useAttempt = (): Attempt | null => useStore((s) => s.attempt)
export const useEvents = (): Ev[] => useStore((s) => s.events)
export const useWeekly = (): Weekly => useStore((s) => s.weekly)
export const useToasts = (): ToastItem[] => useStore((s) => s.toasts)

export function useMastery(skill: string) {
  const events = useEvents()
  return useMemo(() => mastery(events, skill), [events, skill])
}

export function useModuleMastery(skills: string[]) {
  const events = useEvents()
  const key = skills.join('\0')
  return useMemo(() => moduleMastery(events, key ? key.split('\0') : []), [events, key])
}

export function usePatternCounts(now?: number) {
  const { events, weekly } = useStore(useShallow((s) => ({ events: s.events, weekly: s.weekly })))
  return useMemo(() => patternCounts(events, weekly, now ?? Date.now()), [events, weekly, now])
}

export function useHabits() {
  const { events, weekly } = useStore(useShallow((s) => ({ events: s.events, weekly: s.weekly })))
  return useMemo(() => habits(events, weekly), [events, weekly])
}

export function useHintRate(skill?: string) {
  const { events, weekly } = useStore(useShallow((s) => ({ events: s.events, weekly: s.weekly })))
  return useMemo(() => hintRate(events, weekly, skill), [events, weekly, skill])
}

export function useFirstTryRate(skill?: string) {
  const { events, weekly } = useStore(useShallow((s) => ({ events: s.events, weekly: s.weekly })))
  return useMemo(() => firstTryRate(events, weekly, skill), [events, weekly, skill])
}

export function usePropertyAccuracy(skill?: string) {
  const { events, weekly } = useStore(useShallow((s) => ({ events: s.events, weekly: s.weekly })))
  return useMemo(() => propertyAccuracy(events, weekly, skill), [events, weekly, skill])
}

export function useDrillAccuracy(kind?: 'property' | 'legal') {
  const { events, weekly } = useStore(useShallow((s) => ({ events: s.events, weekly: s.weekly })))
  return useMemo(() => drillAccuracy(events, weekly, kind), [events, weekly, kind])
}

export function useStreak(): number {
  const streak = useStore((s) => s.streak)
  return useMemo(() => currentStreak(streak), [streak])
}

/** "Rewards (XP, daily goal, streak)" is on (the edition's default until she sets it). */
export const useRewardsOn = (): boolean => useStore((s) => rewardsOn(s.settings))

let viewCache: { events: Ev[]; rewards: RewardsState; goal: number; day: string; view: RewardsView } | null = null

/**
 * The rewards view of a store state (XP, today, streak, cards), cached on the last state it was asked for: Home, the
 * finish sheet and the vibrate ticks all read the same one.
 */
export function rewardsViewOf(s: Pick<PersistedState, 'events' | 'rewards' | 'settings'>, now = Date.now()): RewardsView {
  const goal = dailyGoalOf(s.settings)
  const day = dayKey(now)
  const c = viewCache
  if (c && c.events === s.events && c.rewards === s.rewards && c.goal === goal && c.day === day) return c.view
  const view = computeRewards(s.events, s.rewards, goal, now)
  viewCache = { events: s.events, rewards: s.rewards, goal, day, view }
  return view
}

export function useRewards(): RewardsView {
  const { events, rewards, settings } = useStore(useShallow((s) => ({ events: s.events, rewards: s.rewards, settings: s.settings })))
  return useMemo(() => rewardsViewOf({ events, rewards, settings }), [events, rewards, settings])
}
