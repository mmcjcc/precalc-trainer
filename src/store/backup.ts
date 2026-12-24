/** Export/import of progress as JSON (she uses a phone AND a desktop). Pure. */
import { normalizeWeekly } from './compaction'
import { mergeProgress, tidied } from './merge'
import { migrateState } from './migrations'
import { dailyGoalOf, isDailyGoal, normalizeRewards } from './rewards'
import { mergeSatResults, normalizeSatResults, type SatResult } from './satResults'
import { normalizeStreak } from './selectors'
import { mergeStudySets, normalizeStudySets, type StudySet } from './studySets'
import { isThemeId } from './themes'
import {
  DEFAULT_SETTINGS,
  SCHEMA_VERSION,
  emptyRewards,
  type Ev,
  type PersistedState,
  type RewardsState,
  type Settings,
  type Streak,
  type Weekly,
} from './types'

/** Written on every new export. */
export const BACKUP_APP_ID = 'math-science-trainer'
/** Accepted on import so a file saved under the old name still loads. */
export const LEGACY_BACKUP_APP_ID = 'precalc-trainer'

export interface BackupFile {
  app: typeof BACKUP_APP_ID
  schemaVersion: number
  exportedAt: string
  settings: Settings
  events: Ev[]
  weekly: Weekly
  streak: Streak
  /** The rewards' slice (days met, folded mistake cards and masteries). Absent in a file from before the rewards. */
  rewards: RewardsState
  /**
   * Her study sets. Absent in a file from before study sets: an import then leaves this device's sets alone.
   * Present (even empty): replace takes the file's, merge keeps the newer `updatedAt` per set id.
   */
  studySets?: StudySet[]
  /** Her SAT results. Absent in an older file: an import then leaves this device's alone. A merge joins them by id. */
  satResults?: SatResult[]
}

export function buildBackup(
  state: Pick<PersistedState, 'settings' | 'events' | 'weekly' | 'streak'> & { rewards?: RewardsState; studySets?: readonly StudySet[]; satResults?: readonly SatResult[] },
  now = Date.now(),
): BackupFile {
  return {
    app: BACKUP_APP_ID,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date(now).toISOString(),
    settings: state.settings,
    events: state.events,
    weekly: state.weekly,
    streak: state.streak,
    rewards: state.rewards ?? emptyRewards(),
    studySets: state.studySets ? [...state.studySets] : [],
    satResults: state.satResults ? [...state.satResults] : [],
  }
}

export type ImportMode = 'merge' | 'replace'

export type ImportResult =
  | { ok: true; events: Ev[]; weekly: Weekly; streak: Streak; rewards: RewardsState; settings: Settings; studySets: StudySet[]; satResults: SatResult[]; added: number }
  | { ok: false; error: string }

/**
 * Settings from storage or a backup. Unknown or missing fields fall back to defaults.
 * `courseId` and `unitByCourse` are optional: a save from before classes existed loads without them.
 */
export function normalizeSettings(raw: unknown): Settings {
  const src = isRecord(raw) ? raw : {}
  const settings: Settings = { ...DEFAULT_SETTINGS }
  if (src.calculator === 'ti84' || src.calculator === 'nspire') settings.calculator = src.calculator
  if (src.askProperty === 'always' || src.askProperty === 'off') settings.askProperty = src.askProperty
  if (typeof src.testMode === 'boolean') settings.testMode = src.testMode
  if (typeof src.seenA2HS === 'boolean') settings.seenA2HS = src.seenA2HS
  if (typeof src.courseId === 'string' && src.courseId.length > 0) settings.courseId = src.courseId
  if (typeof src.mathKeypad === 'boolean') settings.mathKeypad = src.mathKeypad
  if (typeof src.rewards === 'boolean') settings.rewards = src.rewards
  if (isDailyGoal(src.dailyGoal)) settings.dailyGoal = src.dailyGoal
  if (typeof src.vibrate === 'boolean') settings.vibrate = src.vibrate
  if (typeof src.sounds === 'boolean') settings.sounds = src.sounds
  if (src.lineEntry === 'type' || src.lineEntry === 'pick') settings.lineEntry = src.lineEntry
  if (typeof src.seenStepGuide === 'boolean') settings.seenStepGuide = src.seenStepGuide
  if (isThemeId(src.theme)) settings.theme = src.theme
  if (isRecord(src.unitByCourse)) {
    const unitByCourse: Record<string, string> = {}
    for (const [key, value] of Object.entries(src.unitByCourse)) {
      if (key.length > 0 && typeof value === 'string' && value.length > 0) unitByCourse[key] = value
    }
    if (Object.keys(unitByCourse).length > 0) settings.unitByCourse = unitByCourse
  }
  return settings
}

/** Settings that belong to the device: an import keeps this device's value (or its absence, the default). */
const DEVICE_SETTINGS = ['mathKeypad', 'rewards', 'vibrate', 'sounds', 'lineEntry'] as const

/**
 * Settings after an import. Merge adds another device's work to this one, so this device keeps its
 * own settings and only takes a class or unit choice it does not have yet. Replace takes the file's
 * settings (the daily goal and the colour theme among them; a theme applies only while her log says she owns it), except
 * the ones that belong to the device or the moment: test mode
 * (imported silently, it would keep later practice out of the mastery bars), whether the add-to-home-screen
 * card was seen here, the math keypad (a phone's choice, which a backup from a computer must not undo), the
 * rewards, vibrate and sounds switches (the store app and the family web app start with rewards and sounds on and
 * off), and Guided mode's Type / Pick choice (picking is a phone's way to write lines).
 */
export function settingsAfterImport(current: Settings, imported: Settings, mode: ImportMode): Settings {
  if (mode === 'replace') {
    const next: Settings = { ...imported, testMode: current.testMode, seenA2HS: current.seenA2HS }
    if (current.seenStepGuide === undefined) delete next.seenStepGuide
    else next.seenStepGuide = current.seenStepGuide
    const keep = <K extends (typeof DEVICE_SETTINGS)[number]>(key: K) => {
      delete next[key]
      const mine = current[key]
      if (mine !== undefined) next[key] = mine
    }
    for (const key of DEVICE_SETTINGS) keep(key)
    return next
  }
  const next: Settings = { ...current }
  const courseId = current.courseId ?? imported.courseId
  if (courseId) next.courseId = courseId
  const unitByCourse = { ...imported.unitByCourse, ...current.unitByCourse }
  if (Object.keys(unitByCourse).length > 0) next.unitByCourse = unitByCourse
  return next
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function isEvent(v: unknown): v is Ev {
  return isRecord(v) && typeof v.t === 'string' && typeof v.at === 'number'
}

export function parseBackup(text: string): { ok: true; backup: BackupFile } | { ok: false; error: string } {
  let file: unknown
  try {
    file = JSON.parse(text)
  } catch {
    return { ok: false, error: 'That is not valid JSON. Paste the whole export, from { to }.' }
  }
  if (!isRecord(file) || (file.app !== BACKUP_APP_ID && file.app !== LEGACY_BACKUP_APP_ID)) {
    return { ok: false, error: `That file is not a Math & Science Trainer export (missing "app": "${BACKUP_APP_ID}").` }
  }
  const schemaVersion = typeof file.schemaVersion === 'number' ? file.schemaVersion : 1
  if (schemaVersion > SCHEMA_VERSION) {
    return { ok: false, error: `That export is from a newer version (schema ${schemaVersion}); update this app first.` }
  }
  const raw = migrateState(file, schemaVersion)
  const events = Array.isArray(raw.events) ? raw.events.filter(isEvent) : []
  return {
    ok: true,
    backup: {
      app: BACKUP_APP_ID,
      schemaVersion: SCHEMA_VERSION,
      exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '',
      settings: normalizeSettings(raw.settings),
      events,
      weekly: normalizeWeekly(raw.weekly),
      streak: normalizeStreak(raw.streak),
      rewards: normalizeRewards(raw.rewards),
      ...(Object.prototype.hasOwnProperty.call(raw, 'studySets') ? { studySets: normalizeStudySets(raw.studySets) } : {}),
      ...(Array.isArray(raw.satResults) ? { satResults: normalizeSatResults(raw.satResults) } : {}),
    },
  }
}

/**
 * The study sets after an import: replace takes the file's (when it has any at all), merge keeps the newer copy of each.
 */
function studySetsAfter(
  current: readonly StudySet[] | undefined,
  imported: StudySet[] | undefined,
  mode: ImportMode,
): StudySet[] {
  const mine = current ?? []
  if (imported === undefined) return [...mine]
  if (mode === 'replace') return imported
  return mergeStudySets(mine, imported)
}

function satResultsAfter(current: readonly SatResult[] | undefined, imported: SatResult[] | undefined, mode: ImportMode): SatResult[] {
  const mine = current ?? []
  if (imported === undefined) return [...mine]
  return mode === 'replace' ? imported : mergeSatResults(mine, imported)
}

/**
 * The progress after an import. Replace takes the file's; merge adds what this device does not have yet, in the log or
 * (work this device or the file folded long ago) in the counters, and counts nothing twice: see ./merge.ts. The caller
 * settles the rewards' days again over the merged log.
 */
export function importBackup(
  current: Pick<PersistedState, 'events' | 'weekly' | 'streak'> & {
    rewards?: RewardsState
    studySets?: readonly StudySet[]
    satResults?: readonly SatResult[]
    settings?: Settings
  },
  text: string,
  mode: ImportMode,
): ImportResult {
  const parsed = parseBackup(text)
  if (!parsed.ok) return parsed
  // "Copy my progress" hands out what is stored as it is: a log and counters of two writers are made whole here.
  const b = tidied(parsed.backup, dailyGoalOf(parsed.backup.settings))
  if (mode === 'replace') {
    return {
      ok: true,
      events: b.events.slice().sort((x, y) => x.at - y.at),
      weekly: b.weekly,
      streak: b.streak,
      rewards: b.rewards,
      settings: b.settings,
      studySets: studySetsAfter(current.studySets, b.studySets, 'replace'),
      satResults: satResultsAfter(current.satResults, b.satResults, 'replace'),
      added: b.events.length,
    }
  }
  const r = mergeProgress(
    { events: current.events, weekly: current.weekly, streak: current.streak, rewards: current.rewards ?? emptyRewards() },
    b,
    { a: dailyGoalOf(current.settings ?? DEFAULT_SETTINGS), b: dailyGoalOf(b.settings) },
  )
  return {
    ok: true,
    ...r,
    settings: b.settings,
    studySets: studySetsAfter(current.studySets, b.studySets, 'merge'),
    satResults: satResultsAfter(current.satResults, b.satResults, 'merge'),
  }
}
