/**
 * App store: Zustand + persist, fanned out into `pct.*` localStorage keys (see ./storage.ts).
 *
 * Persisted: meta, settings, auth, attempt (current), events (append-only), weekly, streak, rewards, studySets, satResults.
 * Transient: toasts, hydrated, storageOk.
 *
 * Selectors are pure functions in ./selectors.ts and ./rewards.ts; the hooks at the bottom memoize them.
 */
import { useMemo } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useShallow } from 'zustand/react/shallow'
import type { ChipId } from '@/shared/types'
import { buildBackup, importBackup, normalizeSettings, settingsAfterImport, type ImportMode } from './backup'
import { chestOpenings, drawChestReward, ownedThemes } from './chest'
import { compact } from './compaction'
import { dashTokens } from './dash'
import { mergeCatches } from './catches'
import { mergeMilestones } from './milestones'
import { addDays, chestRestEligible, computeRewards, dailyGoalOf, foldRewards, normalizeRewards, rewardsOn, settleDays, type RewardsView } from './rewards'
import {
  bumpStreak,
  currentStreak,
  drillAccuracy,
  firstTryRate,
  habits,
  hintRate,
  mastery,
  moduleMastery,
  patternCounts,
  propertyAccuracy,
} from './selectors'
import { addSatResultIn, mergeSatResults, normalizeSatResults, type SatResult } from './satResults'
import { createFanOutStorage, PERSIST_NAME, safeRead, STORAGE_KEYS } from './storage'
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
  type PersistedState,
  type PropertyOutcome,
  type RewardsState,
  type Settings,
  type Streak,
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
export type { SatResult, SatResultModule, SatResultRow, SatRunKind } from './satResults'
export { compact, keptForGood } from './compaction'
export { STORAGE_KEYS, saveReturnTo, takeReturnTo } from './storage'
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
  storageOk: boolean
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
   * One finished Monster Dash run (pages/Dash.tsx): logs `dash_run` — spending one of today's play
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
  exportJson: () => string
  importJson: (text: string, mode: ImportMode) => { ok: true; added: number } | { ok: false; error: string }
  /** Settle the rewards' days (store/rewards.ts `settleDays`), then fold and delete events older than 60 days. */
  compactNow: (now?: number) => number
  // transient
  toast: (message: string, opts?: { tone?: ToastTone; detail?: string }) => number
  dismissToast: (id: number) => void
  markHydrated: () => void
  onStorageError: (keys: string[]) => void
}

export type StoreState = PersistedState & Transient & Actions

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const DRAFT_DEBOUNCE_MS = 500
let draftTimer: ReturnType<typeof setTimeout> | null = null
let pendingDraft: string | null = null
let toastSeq = 1

function iso(now: number): string {
  return new Date(now).toISOString()
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/** Fill every slice with defaults so a partially-corrupt storage never crashes the app. */
function mergePersisted(persisted: unknown, current: StoreState): StoreState {
  const p = isPlainObject(persisted) ? (persisted as Partial<PersistedState>) : {}
  const base = defaultPersisted()
  const settings = normalizeSettings(p.settings)
  const events = Array.isArray(p.events) ? (p.events as unknown[]).filter((e): e is Ev => isPlainObject(e) && typeof e.t === 'string' && typeof e.at === 'number') : []
  const weekly: Weekly = isPlainObject(p.weekly) ? (p.weekly as Weekly) : {}
  const streak: Streak = isPlainObject(p.streak) && typeof p.streak.count === 'number' ? (p.streak as Streak) : { ...EMPTY_STREAK }
  const attempt = isPlainObject(p.attempt) && typeof p.attempt.id === 'string' && Array.isArray(p.attempt.steps) ? (p.attempt as Attempt) : null
  return {
    ...current,
    meta: { ...base.meta, ...(isPlainObject(p.meta) ? p.meta : {}), schemaVersion: SCHEMA_VERSION },
    settings,
    auth: { ok: isPlainObject(p.auth) && p.auth.ok === true },
    attempt,
    events,
    weekly,
    streak,
    rewards: normalizeRewards(p.rewards),
    studySets: normalizeStudySets(p.studySets),
    satResults: normalizeSatResults(p.satResults),
  }
}

/** The rewards slice with the days settled under the goal in `settings` (a new object only when something changed). */
function settled(s: Pick<PersistedState, 'rewards' | 'events' | 'settings'>, now: number): RewardsState {
  return settleDays(s.rewards, s.events, dailyGoalOf(s.settings), now)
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

const fanOut = createFanOutStorage((keys) => {
  // Deferred: the store may not exist yet on the very first write.
  queueMicrotask(() => useStore.getState().onStorageError(keys))
})

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      ...defaultPersisted(),
      hydrated: false,
      storageOk: true,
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
        const prev = get().attempt
        const events = get().events.slice()
        // A problem she only opened is not an attempt: leaving it is not "unfinished".
        if (prev && (prev.problemId !== input.problemId || prev.difficulty !== input.difficulty) && attemptTouched(prev, events)) {
          events.push({ t: 'problem_abandoned', at: now, attemptId: prev.id, skill: prev.skill, ...ownMark(prev) })
        }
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
        set({ attempt, events })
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
          events: [...s.events, ev],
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
        set({ attempt: touch({ ...a, currentRejections: a.currentRejections + 1, rejectionsByIdx }, now), events: [...s.events, ev] })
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
        set({ attempt: touch({ ...a, currentRejections: a.currentRejections + 1, rejectionsByIdx, picks }, now), events: [...s.events, ev] })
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
          events: [...s.events, ev],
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
        set({ attempt: touch({ ...a, hintsUsed }, now), events: [...s.events, ev] })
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
        set({ attempt: touch({ ...a, final }, now), events: [...s.events, ev] })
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
        set({ attempt: null, events: [...s.events, ev], streak })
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
        set({ attempt: null, events: [...s.events, ev] })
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
        set((s) => ({ events: [...s.events, ev] }))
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
          return { events: [...s.events, ev] }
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
        set({ events: [...s.events, ev] })
        return reward
      },
      noteDashRun: ({ runner, score, now = Date.now() }) => {
        let accepted = false
        set((s) => {
          if (dashTokens(s.events, dayKey(now)) <= 0) return {}
          accepted = true
          const ev: Ev = { t: 'dash_run', at: now, runner, score }
          const best = s.rewards.dashBest ?? 0
          const rewards = score > best ? { ...s.rewards, dashBest: score } : s.rewards
          return { events: [...s.events, ev], rewards }
        })
        return accepted
      },

      // --- SAT practice -----------------------------------------------------
      recordSatAnswers: (rows, now = Date.now()) =>
        set((s) => {
          const logged = new Set(s.events.flatMap((e) => (e.t === 'problem_done' && e.moduleId === 'sat' ? [e.attemptId] : [])))
          const fresh = rows.filter((r) => !logged.has(r.attemptId))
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
          // A run from an earlier day that is put away only now: the streak has gone on since. (A last day that is still to
          // come is a clock that ran ahead once: that one starts over.)
          const day = dayKey(now)
          const past = day < s.streak.lastDay && s.streak.lastDay <= dayKey(Date.now())
          return { events: [...s.events, ...evs], streak: past ? s.streak : bumpStreak(s.streak, day) }
        }),
      addSatResult: (result) =>
        set((s) => {
          // With what is on the device: another window may have finished a run since this one read the list.
          const stored = normalizeSatResults(safeRead(STORAGE_KEYS.satResults))
          const satResults = addSatResultIn(mergeSatResults(s.satResults, stored), result)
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
      noteStudyLearned: (setId, cardId, now = Date.now()) => set((s) => ({ events: [...s.events, { t: 'study_learned', setId, cardId, at: now }] })),
      noteStudyRound: (setId, mode, now = Date.now()) => set((s) => ({ events: [...s.events, { t: 'study_round', setId, mode, at: now }] })),

      // --- maintenance ------------------------------------------------------
      resetProgress: () => {
        if (draftTimer) clearTimeout(draftTimer)
        pendingDraft = null
        set({ attempt: null, events: [], weekly: {}, streak: { ...EMPTY_STREAK }, rewards: emptyRewards(), satResults: [] })
      },

      exportJson: () => {
        const s = get()
        const now = Date.now()
        const json = JSON.stringify(buildBackup(s, now), null, 2)
        set({ meta: { ...s.meta, lastBackupAt: iso(now) } })
        return json
      },

      importJson: (text, mode) => {
        const s = get()
        const r = importBackup(s, text, mode)
        if (!r.ok) return { ok: false, error: r.error }
        const settings = settingsAfterImport(s.settings, r.settings, mode)
        // The imported log is read again from where the slice stopped settling (a merge goes back to the earlier one).
        const rewards = settled({ rewards: r.rewards, events: r.events, settings }, Date.now())
        set({ events: r.events, weekly: r.weekly, streak: r.streak, settings, rewards, studySets: r.studySets, satResults: r.satResults })
        return { ok: true, added: r.added }
      },

      compactNow: (now = Date.now()) => {
        const s = get()
        // The days are settled before any event goes (and on every start, so a past day keeps how it went).
        let rewards = settled(s, now)
        const r = compact(s.events, s.weekly, now)
        if (r.folded > 0) rewards = foldRewards(rewards, s.events, now - SIXTY_DAYS_MS)
        if (r.folded > 0) set({ events: r.events, weekly: r.weekly, rewards })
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
      onStorageError: (keys) => {
        const s = get()
        if (!s.storageOk) return
        set({ storageOk: false })
        s.toast('Progress could not be saved on this device.', {
          tone: 'bad',
          detail: `Storage is blocked or full (${keys.join(', ')}). The app keeps working — export a backup from Progress before you close it.`,
        })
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
      merge: (persisted, current) => mergePersisted(persisted, current),
      migrate: (persisted) => persisted as PersistedState, // v1 is the first schema; add steps here.
      onRehydrateStorage: () => (state) => {
        state?.markHydrated()
      },
    },
  ),
)

/** Run once at app start: compaction + hydration flag (safe to call again). */
export function bootStore(now = Date.now()): void {
  const s = useStore.getState()
  if (!s.hydrated) s.markHydrated()
  s.compactNow(now)
}

/** Tests: wipe memory + storage back to defaults. */
export function resetStoreForTests(): void {
  if (draftTimer) clearTimeout(draftTimer)
  draftTimer = null
  pendingDraft = null
  useStore.persist.clearStorage()
  fanOut.reset()
  useStore.setState({ ...defaultPersisted(), hydrated: true, storageOk: true, toasts: [] })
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
