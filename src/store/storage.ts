/**
 * localStorage adapter: one `pct.*` key per persisted slice, every read/write in try/catch.
 * The in-memory store keeps working when storage is unavailable (private mode, quota).
 */
import type { PersistStorage, StorageValue } from 'zustand/middleware'
import { joinStudySets, mergeProgress, tidied } from './merge'
import { dailyGoalOf } from './rewards'
import { mergeSatResults } from './satResults'
import { bumpStreak } from './selectors'
import type { StudySet } from './studySets'
import { dayKey } from './time'
import { EMPTY_STREAK, SCHEMA_VERSION, emptyRewards, type Meta, type PersistedSlice, type PersistedState } from './types'

export const STORAGE_KEYS: Record<PersistedSlice, string> = {
  meta: 'pct.meta',
  settings: 'pct.settings',
  auth: 'pct.auth',
  attempt: 'pct.attempt.current',
  events: 'pct.events',
  weekly: 'pct.weekly',
  streak: 'pct.streak',
  rewards: 'pct.rewards',
  studySets: 'pct.studySets',
  satResults: 'pct.satResults',
}

export const SLICES = Object.keys(STORAGE_KEYS) as PersistedSlice[]

/** The name the persist middleware is registered under (not itself a storage key). */
export const PERSIST_NAME = 'pct'

function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null
    const s = window.localStorage
    // Touching a property proves access is allowed (Safari private mode throws on use).
    void s.length
    return s
  } catch {
    return null
  }
}

export function safeRead<T>(key: string): T | undefined {
  try {
    const raw = getStorage()?.getItem(key)
    if (raw == null) return undefined
    return JSON.parse(raw) as T
  } catch {
    return undefined
  }
}

export function safeWrite(key: string, value: unknown): boolean {
  try {
    const s = getStorage()
    if (!s) return false
    s.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function safeRemove(key: string): boolean {
  try {
    const s = getStorage()
    if (!s) return false
    s.removeItem(key)
    return true
  } catch {
    return false
  }
}

export type StorageErrorHandler = (failedKeys: string[]) => void

// ---------------------------------------------------------------------------
// The slices, shared by every open tab
// ---------------------------------------------------------------------------

/**
 * How two tabs share the slices without losing work.
 *
 * Every action first reads what the other tabs wrote (`pull`), then changes that, then writes it (`setItem`). All three
 * happen in one go, so a write normally contains everything stored before it, and a tab can take the other tab's slices
 * as they are: new events, a compaction, a reset and a deleted study set all arrive the same way.
 *
 * `pct.sync` proves that this is so. It is written last, and says which tabs' writes the writer had seen (`seen`: a
 * tab's id and how many times it had written) and what each slice looked like (`prints`). The stored slices are taken as
 * they are only when the record knows this tab's last write, describes what is stored, and this tab has nothing left to
 * save. Otherwise both sides are merged event by event (./merge.ts): after a write that failed (a full disk), after two
 * tabs wrote in the same instant, and after a tab running an older build of the app wrote (it keeps no record). Then the
 * stored log and the stored counters may come from two writers; ./ledger.ts tells what is in both.
 * A tab that takes slices as they are writes nothing, so two tabs never answer each other for ever.
 */
export const SYNC_KEY = 'pct.sync'

interface SyncRecord {
  seen: Record<string, number>
  prints: Partial<Record<PersistedSlice, string>>
  /**
   * The same as `seen` for the study sets alone. It also holds when only their own print fits: a set deleted since is
   * known as deleted, whatever happened to the rest.
   */
  sawSets?: Record<string, number>
  /** `meta.epoch` and `epochAt` once more, for when `pct.meta` is lost. Null: not known (`meta.epochUnknown`). */
  epoch?: number | null
  epochAt?: number
  /**
   * Slices a starting tab found missing or unreadable, each under an id of its own. The stored ones hold what that tab
   * could save of them; a tab that was open before still has them whole, puts them back and drops the entry.
   */
  lost?: Partial<Record<PersistedSlice, string>>
}

/** The other slices are merged event by event anyway when something is wrong with the record. */
const CAN_BE_LOST: readonly PersistedSlice[] = ['studySets', 'settings']

/** Tabs remembered in `seen`; a tab that dropped out merges instead of taking (the careful path), nothing worse. */
const MAX_SEEN = 24

/** A slice that could not be read is copied here before anything is written over it. */
export const BAD_PREFIX = 'pct.bad.'

/** These are one fact in four places (a folded event leaves the log and enters the counters): written all or none. */
const TOGETHER: readonly PersistedSlice[] = ['events', 'weekly', 'streak', 'rewards']

/** The stored attempt no longer belongs to this tab's page: finished in another tab, or gone with a reset there. */
export interface ClosedElsewhere {
  attemptId: string
  why: 'finished' | 'reset'
}

export interface Pulled {
  /** What to put into this tab's state (maybe nothing: then a set still saves what is missing). */
  patch: Partial<PersistedState>
  closed?: ClosedElsewhere
  /** Another tab saved a different open problem over this tab's. */
  otherAttemptId?: string
}

export interface StorageHooks {
  /** Checked slices from raw ones; a missing slice gets its default. */
  normalize: (raw: Partial<Record<PersistedSlice, unknown>>) => PersistedState
  /** After each round of writes: the keys that could not be saved (none: everything is saved). */
  onResult: StorageErrorHandler
  /** A stored slice could not be read; a copy was kept. `rescued`: part of it could still be read. */
  onUnreadable: (slice: PersistedSlice, rescued: boolean) => void
  /** The stored slices are from a newer build: nothing is written from here on. */
  onNewerSchema: () => void
  /** Another tab wrote and this one has something to save: pull, then set. */
  onConflict: () => void
}

function randomId(): string {
  return Math.random().toString(36).slice(2, 10)
}

function readRaw(s: Storage, key: string): string | null {
  try {
    return s.getItem(key)
  } catch {
    return null
  }
}

function isQuota(e: unknown): boolean {
  return typeof e === 'object' && e !== null && /quota/i.test(`${(e as { name?: unknown }).name} ${(e as { message?: unknown }).message}`)
}

/** Length and a hash of the end: the log grows at its end. The other slices are small, and hashed whole. */
function printOf(slice: PersistedSlice, raw: string | null): string {
  if (raw === null) return ''
  let h = 0
  for (let i = slice === 'events' ? Math.max(0, raw.length - 256) : 0; i < raw.length; i++) h = (Math.imul(h, 31) + raw.charCodeAt(i)) | 0
  return `${raw.length}:${h}`
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function parseRecord(raw: string | null): SyncRecord | null {
  if (raw === null) return null
  try {
    const v = JSON.parse(raw) as unknown
    return isObject(v) && isObject(v.seen) && isObject(v.prints) ? (v as unknown as SyncRecord) : null
  } catch {
    return null
  }
}

const IS_LIST: Partial<Record<PersistedSlice, true>> = { events: true, studySets: true, satResults: true }

/** The whole items at the front of a list that was cut off. */
function readableItems(raw: string): unknown[] {
  if (!raw.startsWith('[')) return []
  let end = raw.length
  for (let tries = 0; tries < 50; tries++) {
    end = raw.lastIndexOf('}', end - 1)
    if (end < 0) return []
    try {
      return JSON.parse(`${raw.slice(0, end + 1)}]`) as unknown[]
    } catch {
      /* that brace was not the end of an item */
    }
  }
  return []
}

function parseSlice(slice: PersistedSlice, raw: string): { ok: true; value: unknown } | { ok: false; items?: unknown[] } {
  try {
    const value = JSON.parse(raw) as unknown
    if (slice === 'attempt' && value === null) return { ok: true, value }
    if (IS_LIST[slice] ? Array.isArray(value) : isObject(value)) return { ok: true, value }
    return { ok: false }
  } catch {
    const items = IS_LIST[slice] ? readableItems(raw) : []
    return items.length > 0 ? { ok: false, items } : { ok: false }
  }
}

/** Device-only extras that can go when the disk is full: first the tutor threads of finished problems, then old scratch pads. */
function dropExtras(s: Storage, step: 'threads' | 'pads', openAttemptId: string | undefined): boolean {
  const prefix = step === 'threads' ? 'pct.tutor.' : 'pct.scratch.'
  const keys: string[] = []
  for (let i = 0; i < s.length; i++) {
    const key = s.key(i)
    if (key && key.startsWith(prefix) && key !== `${prefix}${openAttemptId}`) keys.push(key)
  }
  let dropped = false
  for (const key of keys) {
    if (step === 'threads' && safeRead<{ finished?: boolean }>(key)?.finished !== true) continue
    dropped = safeRemove(key) || dropped
  }
  return dropped
}

function epochOf(meta: Meta | undefined): number {
  return typeof meta?.epoch === 'number' ? meta.epoch : 0
}

type EpochFields = Pick<Meta, 'epoch' | 'epochAt' | 'epochUnknown'>

function epochFields(meta: EpochFields): EpochFields {
  return { epoch: meta.epoch, epochAt: meta.epochAt, epochUnknown: meta.epochUnknown }
}

/** What the record says of the epoch when `pct.meta` is lost. */
function epochInRecord(record: SyncRecord | null): EpochFields {
  if (typeof record?.epoch !== 'number') return { epoch: undefined, epochAt: undefined, epochUnknown: true }
  return { epoch: record.epoch || undefined, epochAt: record.epochAt, epochUnknown: undefined }
}

/** Together with a log that was started anew, the finishes she made after that. */
function withLateWork(from: PersistedState, other: PersistedState, goal: number): PersistedState {
  const whole = tidied(from, goal)
  const since = from.meta.epochAt
  const events = since === undefined ? [] : other.events.filter((e) => e.at > since)
  if (events.length === 0) return whole
  const streak = events.reduce((s, e) => (e.t === 'problem_done' && e.mode === 'normal' ? bumpStreak(s, dayKey(e.at)) : s), { ...EMPTY_STREAK })
  const { added: _added, ...progress } = mergeProgress(whole, { events, weekly: {}, streak, rewards: emptyRewards() }, { a: goal, b: goal })
  return { ...whole, ...progress }
}

/**
 * Two tabs' slices where neither can simply be taken (see above). `base`: the study sets both had last. `lost`: stored
 * slices that are only what was left of them (SyncRecord), so `mine` is the whole one.
 */
function joinTabs(
  stored: PersistedState,
  mine: PersistedState,
  mineUnsaved: (slice: PersistedSlice) => boolean,
  base: readonly StudySet[],
  lost: ReadonlySet<PersistedSlice>,
): PersistedState {
  const settings = mineUnsaved('settings') || lost.has('settings') ? mine.settings : stored.settings
  const auth = mineUnsaved('auth') ? mine.auth : stored.auth
  const studySets = joinStudySets(lost.has('studySets') ? [] : base, mine.studySets, stored.studySets)
  const goal = dailyGoalOf(settings)
  const unknown = Boolean(stored.meta.epochUnknown || mine.meta.epochUnknown)
  if (!unknown && epochOf(stored.meta) !== epochOf(mine.meta)) {
    // One side threw the log away on purpose: its slices stand, and only what was done after that is added.
    const [from, other] = epochOf(stored.meta) > epochOf(mine.meta) ? [stored, mine] : [mine, stored]
    const since = from.meta.epochAt
    const satResults = mergeSatResults(from.satResults, since === undefined ? [] : other.satResults.filter((r) => r.endedAt > since))
    return { ...withLateWork(from, other, goal), settings, auth, studySets, satResults }
  }
  const { events, weekly, streak, rewards } = mergeProgress(stored, mine, { a: goal, b: goal })
  const meta: Meta = { ...mine.meta, ...stored.meta }
  if ((mine.meta.lastBackupAt ?? '') > (meta.lastBackupAt ?? '')) meta.lastBackupAt = mine.meta.lastBackupAt
  if (mine.meta.createdAt < meta.createdAt) meta.createdAt = mine.meta.createdAt
  if (unknown) Object.assign(meta, epochFields(stored.meta.epochUnknown ? mine.meta : stored.meta))
  // A finished run never changes, so two lists join by id.
  const satResults = mergeSatResults(stored.satResults, mine.satResults)
  return { meta, settings, auth, attempt: stored.attempt, events, weekly, streak, rewards, studySets, satResults }
}

export interface FanOutStorage extends PersistStorage<PersistedState> {
  /** Forget everything about what is stored, as a newly opened tab (tests). */
  reset: () => void
  /** The slices just read are in the state: from now on only what changes is written, and the slices in `changed`. */
  noteLoaded: (state: PersistedState, changed?: readonly PersistedSlice[]) => void
  /**
   * What the other tabs saved since this tab last looked, to be set into the state before it changes. Null: nothing.
   * Every slice is compared, not only the record: a tab with an older build keeps none.
   */
  pull: (state: PersistedState) => Pulled | null
  /** Everything in the state is saved (the open problem aside). */
  isSaved: (state: PersistedState) => boolean
  /** A reset: the open problem in storage goes with the next write, even when another tab put it there. */
  clearStoredAttempt: () => void
  /** The stored slices could not be brought into the state: they stay as they are, and this tab does not write. */
  leaveAlone: () => void
  /** This tab does not write: the stored slices are from a newer build of the app, or were left alone. */
  isReadOnly: () => boolean
}

/**
 * Fan-out PersistStorage: the persist middleware hands us the whole persisted object; we write only
 * the slices whose reference changed since the last write (immutable updates mean unchanged slices
 * keep their identity), so typing a draft never re-serializes the event log.
 */
export function createFanOutStorage(hooks: StorageHooks): FanOutStorage {
  let tab = randomId()
  /** How many times this tab has written. */
  let writes = 0
  let seen: Record<string, number> = {}
  let sawSets: Record<string, number> = {}
  let syncRaw: string | null = null
  /** The stored text of each slice, as last read or written. */
  let raws: Partial<Record<PersistedSlice, string | null>> = {}
  /** The state's object that each stored slice holds. A slice whose state object is another one is not saved yet. */
  let written: Partial<Record<PersistedSlice, unknown>> = {}
  /** Slices that had nothing stored when this tab loaded, as it filled them in: not her work, so nothing to save. */
  let untouched: Partial<Record<PersistedSlice, unknown>> = {}
  /** The study sets this tab and the others certainly both had. */
  let baseSets: readonly StudySet[] = []
  /** The study sets this tab saved, each with the write it was: they are common once another tab has seen that write. */
  let savedSets: { write: number; sets: readonly StudySet[] }[] = []
  /** The lost slices nobody has put back yet, and the ones this tab started without or has dealt with. */
  let lost: Partial<Record<PersistedSlice, string>> = {}
  let lostBefore = new Set<string>()
  /** The stored record does not cover this tab's last write, or not what is stored: the next set writes a new one. */
  let owesRecord = false
  let newer = false
  /** Unreadable slices that could not be copied: never written over. */
  let locked = new Set<PersistedSlice>()

  function reset(): void {
    tab = randomId()
    writes = 0
    seen = {}
    syncRaw = null
    raws = {}
    written = {}
    untouched = {}
    sawSets = {}
    baseSets = []
    savedSets = []
    lost = {}
    lostBefore = new Set()
    owesRecord = false
    newer = false
    locked = new Set()
  }

  /** Copy an unreadable slice aside, then clear its place. False: it could not be copied, and stays where it is. */
  function setAside(s: Storage, slice: PersistedSlice, raw: string): boolean {
    const key = STORAGE_KEYS[slice]
    const bad = BAD_PREFIX + slice
    const old = readRaw(s, bad)
    try {
      // One copy per slice: the longer one holds more of her work.
      if (old === null || old.length < raw.length) {
        try {
          s.setItem(bad, raw)
        } catch {
          // Nearly full: the copy can only have the place of the slice itself.
          s.removeItem(key)
          s.setItem(bad, raw)
        }
      }
      s.removeItem(key)
      return true
    } catch {
      try {
        if (readRaw(s, key) === null) s.setItem(key, raw)
        if (old !== null && readRaw(s, bad) === null) s.setItem(bad, old)
      } catch {
        /* nothing more can be done here; the caller tells her */
      }
      locked.add(slice)
      return false
    }
  }

  /** A stored slice's value; undefined when there is none or it cannot be read (then a copy is kept). */
  function readSlice(s: Storage, slice: PersistedSlice, raw: string | null): unknown {
    if (raw === null) return undefined
    const r = parseSlice(slice, raw)
    if (r.ok) return r.value
    if (locked.has(slice)) return r.items
    const moved = setAside(s, slice, raw)
    if (moved) raws[slice] = null
    hooks.onUnreadable(slice, r.items !== undefined)
    return r.items
  }

  function write(slices: readonly PersistedSlice[], state: PersistedState, put: (key: string, text: string | null) => boolean): boolean {
    if (slices.some((k) => locked.has(k))) return false
    const done: PersistedSlice[] = []
    const texts: Partial<Record<PersistedSlice, string | null>> = {}
    for (const slice of slices) {
      const v = state[slice]
      const text = v === undefined || v === null ? null : JSON.stringify(v)
      if (put(STORAGE_KEYS[slice], text)) {
        texts[slice] = text
        done.push(slice)
        continue
      }
      // All or none: what was there goes back.
      for (const k of done) put(STORAGE_KEYS[k], raws[k] ?? null)
      return false
    }
    for (const slice of slices) {
      raws[slice] = texts[slice]
      written[slice] = state[slice]
    }
    return true
  }

  return {
    getItem: (): StorageValue<PersistedState> | null => {
      raws = {}
      written = {}
      newer = false
      const s = getStorage()
      if (!s) return null
      syncRaw = readRaw(s, SYNC_KEY)
      const partial: Partial<Record<PersistedSlice, unknown>> = {}
      // The version first: a newer build's slices are read as well as this one can, and never touched.
      for (const slice of SLICES) raws[slice] = readRaw(s, STORAGE_KEYS[slice])
      if (SLICES.every((k) => raws[k] === null)) return null
      const meta = raws.meta ? parseSlice('meta', raws.meta) : null
      const stamped = meta?.ok ? (meta.value as { schemaVersion?: unknown }).schemaVersion : undefined
      const version = typeof stamped === 'number' ? stamped : SCHEMA_VERSION
      if (version > SCHEMA_VERSION) {
        newer = true
        hooks.onNewerSchema()
      }
      const stored = parseRecord(syncRaw)
      const whole = stored && intact(stored) ? stored : null
      const unread: Partial<Record<PersistedSlice, boolean>> = {}
      for (const slice of SLICES) {
        const raw = raws[slice] ?? null
        unread[slice] = raw !== null && !parseSlice(slice, raw).ok
        const r = newer && raw !== null ? parseSlice(slice, raw) : null
        const v = newer ? (r?.ok ? r.value : undefined) : readSlice(s, slice, raw)
        if (v !== undefined) partial[slice] = v
      }
      if (partial.meta === undefined && !newer) partial.meta = epochInRecord(stored)
      seen = whole ? { ...whole.seen } : {}
      sawSets = setsFit(stored) ? { ...stored?.sawSets } : {}
      lost = { ...stored?.lost }
      for (const slice of CAN_BE_LOST) {
        if (!newer && raws[slice] == null && (unread[slice] || stored?.prints[slice])) lost[slice] = randomId()
      }
      lostBefore = new Set(Object.values(lost))
      return { state: partial as unknown as PersistedState, version }
    },

    noteLoaded: (state, changed = []): void => {
      baseSets = state.studySets
      untouched = {}
      for (const slice of SLICES) if (raws[slice] == null) untouched[slice] = state[slice]
      // Slices of an older schema were changed on the way in: they are all written.
      const meta = raws.meta ? parseSlice('meta', raws.meta) : null
      const old = meta?.ok && ((meta.value as { schemaVersion?: number }).schemaVersion ?? SCHEMA_VERSION) < SCHEMA_VERSION
      if (old) return
      for (const slice of SLICES) {
        if (raws[slice] == null || changed.includes(slice)) continue
        if (slice === 'attempt' && state.attempt === null) continue // a finished one is cleared from its place
        written[slice] = state[slice]
      }
      if (raws.attempt == null) written.attempt = state.attempt
    },

    setItem: (_name, value): void => {
      if (newer) return
      const state = value.state
      const unsaved = SLICES.filter((k) => state[k] !== written[k])
      if (unsaved.length === 0 && !owesRecord) return
      const s = getStorage()
      if (!s) {
        hooks.onResult(unsaved.map((k) => STORAGE_KEYS[k]))
        return
      }
      const moved = (k: PersistedSlice) => readRaw(s, STORAGE_KEYS[k]) !== (raws[k] ?? null)
      if (readRaw(s, SYNC_KEY) !== syncRaw || unsaved.some(moved)) {
        hooks.onConflict()
        return
      }
      let extras: ('threads' | 'pads')[] = ['threads', 'pads']
      const put = (key: string, text: string | null): boolean => {
        for (;;) {
          try {
            if (text === null) s.removeItem(key)
            else s.setItem(key, text)
            return true
          } catch (e) {
            if (!isQuota(e)) return false
            let freed = false
            while (!freed && extras.length > 0) {
              freed = dropExtras(s, extras[0]!, state.attempt?.id)
              extras = extras.slice(1)
            }
            if (!freed) return false
          }
        }
      }
      const failed: PersistedSlice[] = []
      const together = TOGETHER.filter((k) => unsaved.includes(k))
      // A reset or a replace: the mark that throws the old log away is saved with the new log, or not at all.
      if (unsaved.includes('meta') && epochOf(state.meta) !== epochOf(written.meta as Meta | undefined)) together.push('meta')
      // The open problem is cleared only once its finish is in the saved log.
      const closing = unsaved.includes('attempt') && state.attempt === null
      const groups: PersistedSlice[][] = [closing ? [...together, 'attempt'] : together]
      for (const k of unsaved) if (!together.includes(k) && !(closing && k === 'attempt')) groups.push([k])
      let wrote = owesRecord
      for (const group of groups) {
        if (group.length === 0) continue
        if (write(group, state, put)) wrote = true
        else failed.push(...group)
      }
      if (wrote) {
        writes += 1
        seen = noted(seen)
        if (written.studySets === state.studySets) sawSets = noted(sawSets)
        if (written.studySets && savedSets.at(-1)?.sets !== written.studySets) savedSets.push({ write: writes, sets: written.studySets as StudySet[] })
        const { epoch, epochAt, epochUnknown } = (written.meta as Meta | undefined) ?? state.meta
        const record: SyncRecord = {
          seen,
          sawSets,
          prints: Object.fromEntries(SLICES.map((k) => [k, printOf(k, raws[k] ?? null)])),
          epoch: epochUnknown ? null : (epoch ?? 0),
          ...(epochAt !== undefined ? { epochAt } : {}),
          ...(Object.keys(lost).length > 0 ? { lost } : {}),
        }
        const text = JSON.stringify(record)
        if (put(SYNC_KEY, text)) syncRaw = text
        owesRecord = false
      }
      hooks.onResult(failed.map((k) => STORAGE_KEYS[k]))
    },

    removeItem: (): void => {
      for (const slice of SLICES) safeRemove(STORAGE_KEYS[slice])
      safeRemove(SYNC_KEY)
      reset()
    },

    reset,

    clearStoredAttempt: () => {
      delete written.attempt
    },

    leaveAlone: () => {
      newer = true
    },

    isReadOnly: () => newer,

    isSaved: (state) => !newer && SLICES.every((k) => k === 'attempt' || state[k] === written[k]),

    pull: (state): Pulled | null => {
      if (newer) return null
      const s = getStorage()
      if (!s) return null
      const recordRaw = readRaw(s, SYNC_KEY)
      const before = raws
      const wasWritten = written
      const now: Partial<Record<PersistedSlice, string | null>> = {}
      for (const slice of SLICES) now[slice] = readRaw(s, STORAGE_KEYS[slice])
      const changed = SLICES.filter((k) => now[k] !== (before[k] ?? null) || (now[k] !== null && wasWritten[k] === undefined))
      if (SLICES.every((k) => now[k] === null)) {
        // The site's data was cleared while the app is open: this tab still has it all, and saves it again.
        const had = SLICES.some((k) => before[k] != null)
        raws = {}
        written = {}
        syncRaw = recordRaw
        seen = {}
        sawSets = {}
        return had ? { patch: {} } : null
      }
      if (changed.includes('meta') && now.meta) {
        const meta = parseSlice('meta', now.meta)
        const version = meta.ok ? (meta.value as { schemaVersion?: unknown }).schemaVersion : undefined
        if (typeof version === 'number' && version > SCHEMA_VERSION) {
          newer = true
          hooks.onNewerSchema()
          return null
        }
      }
      raws = now
      const record = parseRecord(recordRaw)
      const whole = record !== null && intact(record)
      const sawWrite = record?.seen[tab] ?? 0
      const known = writes === 0 || sawWrite >= writes
      syncRaw = recordRaw
      if (whole) seen = { ...seen, ...record.seen }
      const sawMySets = setsFit(record) ? (record?.sawSets?.[tab] ?? 0) : 0
      if (setsFit(record)) sawSets = { ...sawSets, ...record?.sawSets }
      owesRecord = !(whole && known)
      const theirsLost = Object.entries(record?.lost ?? {}) as [PersistedSlice, string][]
      const putBack = new Set(theirsLost.filter(([, id]) => !lostBefore.has(id)).map(([slice]) => slice))
      if (record) lost = Object.fromEntries(theirsLost.filter(([slice]) => !putBack.has(slice)))
      for (const [, id] of theirsLost) lostBefore.add(id)
      if (putBack.size > 0) owesRecord = true
      if (changed.length === 0 && putBack.size === 0) return owesRecord ? { patch: {} } : null

      const raw: Partial<Record<PersistedSlice, unknown>> = {}
      const missing: PersistedSlice[] = []
      for (const slice of changed) {
        const v = readSlice(s, slice, now[slice] ?? null)
        if (v !== undefined) raw[slice] = v
        if (raws[slice] == null && slice !== 'attempt') missing.push(slice)
      }
      const read = hooks.normalize(raw)
      // What is stored now: the slices that changed, and the ones this tab knows already.
      const stored = { ...read } as PersistedState
      for (const slice of SLICES) {
        if (!changed.includes(slice) && wasWritten[slice] !== undefined) Object.assign(stored, { [slice]: wasWritten[slice] })
      }
      if (missing.includes('meta')) stored.meta = { ...state.meta, ...epochInRecord(record) }
      const unsaved = (k: PersistedSlice) => missing.includes(k) || (state[k] !== wasWritten[k] && state[k] !== untouched[k])
      const attemptUnsaved = unsaved('attempt')
      const nothingToSave = !SLICES.some((k) => k !== 'attempt' && unsaved(k))
      const common = savedSets.filter((x) => x.write <= sawMySets).at(-1)
      if (known) baseSets = (wasWritten.studySets as StudySet[] | undefined) ?? baseSets
      else if (common) baseSets = common.sets
      savedSets = savedSets.filter((x) => x === common || x.write > sawMySets)
      const take = whole && known && nothingToSave && putBack.size === 0

      const next = take ? stored : joinTabs(stored, state, unsaved, setsFit(record) ? baseSets : [], putBack)
      written = {}
      for (const slice of SLICES) if (raws[slice] != null) written[slice] = stored[slice]
      if (raws.attempt == null) written.attempt = null
      baseSets = stored.studySets

      const patch: Partial<PersistedState> = {}
      for (const slice of SLICES) {
        if (slice === 'attempt' || next[slice] === state[slice]) continue
        if (take && !changed.includes(slice)) continue
        Object.assign(patch, { [slice]: next[slice] })
      }
      if (patch.settings && !unsaved('settings') && patch.settings.testMode !== state.settings.testMode) {
        // Test mode goes with the page: a timed review in the other tab must not make this tab's problems timed.
        patch.settings = { ...patch.settings, testMode: state.settings.testMode }
        written.settings = patch.settings
      }

      // The open problem belongs to this tab, except where the other tab works on the same one.
      const out: Pulled = { patch }
      const mine = state.attempt
      const theirs = stored.attempt
      const about = (t: 'problem_done' | 'problem_abandoned') => next.events.some((e) => e.t === t && e.attemptId === mine?.id)
      if (!mine) {
        if (theirs) written.attempt = null
      } else if (about('problem_done')) {
        patch.attempt = null
        out.closed = { attemptId: mine.id, why: 'finished' }
        written.attempt = theirs?.id === mine.id ? theirs : null
      } else if (theirs?.id === mine.id) {
        if (attemptUnsaved) written.attempt = theirs
        else patch.attempt = theirs
      } else if (theirs === null && epochOf(stored.meta) > epochOf(state.meta)) {
        patch.attempt = null
        out.closed = { attemptId: mine.id, why: 'reset' }
        written.attempt = null
      } else {
        // The other tab's problem is in the one place there is: this tab's goes there when she next works on it, not
        // now, or two tabs would write over each other for ever. An empty place takes it right away, unless she has
        // left this problem in the other tab.
        if (!attemptUnsaved && (theirs || about('problem_abandoned'))) written.attempt = mine
        if (theirs && changed.includes('attempt')) out.otherAttemptId = theirs.id
      }
      return out
    },
  }

  /** The record describes exactly what is stored: its writer was the last to write, and finished. */
  function intact(record: SyncRecord): boolean {
    return SLICES.every((k) => (record.prints[k] ?? '') === printOf(k, raws[k] ?? null))
  }

  /** The record describes the stored study sets. */
  function setsFit(record: SyncRecord | null): boolean {
    return record !== null && record.prints.studySets === printOf('studySets', raws.studySets ?? null)
  }

  /** With this tab's own last write in it. */
  function noted(writesSeen: Record<string, number>): Record<string, number> {
    const others = Object.entries(writesSeen).filter(([name]) => name !== tab)
    return Object.fromEntries([...others.slice(-(MAX_SEEN - 1)), [tab, writes]])
  }
}

/** sessionStorage `returnTo` for the PIN gate (never in localStorage, never in URLs). */
const RETURN_TO_KEY = 'pct.returnTo'
export function saveReturnTo(path: string): void {
  try {
    window.sessionStorage.setItem(RETURN_TO_KEY, path)
  } catch {
    /* ignore */
  }
}
export function takeReturnTo(): string | null {
  try {
    const v = window.sessionStorage.getItem(RETURN_TO_KEY)
    window.sessionStorage.removeItem(RETURN_TO_KEY)
    return v
  } catch {
    return null
  }
}
