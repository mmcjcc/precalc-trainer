/**
 * Loading lessons when they are needed (docs/progress/content-on-demand.md). A screen that shows problems waits behind
 * components/ContentGate.tsx, which asks here; pages/prefetch.ts asks ahead, while she looks at Home.
 */
import { contentLoaded, importPart, partsOf } from '@/content/packs'
import { ChunkError, FORGET_AFTER_MS, importWithRetry, mayReloadFor } from '@/lazyRetry'
import { flowFileHere, flowFilesOf, importFlowFile, type FlowFile } from '@/problem/flowFiles'

export { contentLoaded }

interface Load {
  promise: Promise<void>
  /** When it failed. A failure is remembered long enough for React to show it, as for a page (src/lazyRetry.ts). */
  failedAt: number | null
  /** A screen waits for it, so its failure is that screen's to show. */
  awaited: boolean
}

/** By part, and by the list of parts one screen waits for: `use()` needs the same promise at every render. */
const loads = new Map<string, Load>()

/** React reads this mark on a promise: `use()` then goes on at once, without a "Loading…" in between. */
const kept = (p: Promise<void>): Promise<void> => Object.assign(p, { status: 'fulfilled', value: undefined })

function remember(key: string, awaited: boolean, start: () => Promise<unknown>): Load {
  const old = loads.get(key)
  if (old && (old.failedAt === null || Date.now() - old.failedAt <= FORGET_AFTER_MS)) {
    old.awaited ||= awaited
    return old
  }
  const load: Load = { promise: Promise.resolve(), failedAt: null, awaited }
  load.promise = start().then(
    () => void kept(load.promise),
    (error: unknown) => {
      load.failedAt = Date.now()
      // Nobody has seen it: the first screen that needs this part starts afresh.
      if (!load.awaited && loads.get(key) === load) loads.delete(key)
      throw error
    },
  )
  // Whoever waits hears of a failure; with nobody waiting it is not an error of the page.
  load.promise.catch(() => {})
  loads.set(key, load)
  return load
}

const FLOW = 'flow:'
/** A pack, a lesson ('lesson:vectors'), or a problem screen ('flow:PartsFlow'). */
const fetchPart = (part: string) => (part.startsWith(FLOW) ? importFlowFile(part.slice(FLOW.length) as FlowFile) : importPart(part))

const loadPart = (part: string, awaited: boolean) => remember(part, awaited, () => importWithRetry(() => fetchPart(part), `content:${part}`))

const inOrder = (list: readonly string[]): string[] => [...new Set(list)].sort()

/** The same promise for the same list. */
function loadParts(list: readonly string[], awaited: boolean): Promise<void> {
  const parts = inOrder(list)
  if (parts.length === 1) return loadPart(parts[0]!, awaited).promise
  // Each part is asked for even when the list is known, so that a part loading ahead is now waited for.
  const all = parts.map((part) => loadPart(part, awaited).promise)
  return remember(parts.join(' '), awaited, () => Promise.all(all)).promise
}

/**
 * For `use()`: the load a screen waits for, or has waited for. A component that has waited must call `use()` again when
 * it goes on, with the same promise (React's rule), so it asks here at every render. Null when nobody ever had to wait.
 */
function untilHere(list: readonly string[], here: boolean): Promise<void> | null {
  if (!here) return loadParts(list, true)
  const load = loads.get(inOrder(list).join(' '))
  return load && load.failedAt === null ? load.promise : null
}

/**
 * Everything these modules need, loaded: their pack, the lessons that add to them. A module this build does not have (a
 * retired one in a saved set) is left out. Rejects with a `ChunkError`. The same promise for the same list.
 */
export function loadContent(moduleIds: readonly string[], { ahead = false }: { ahead?: boolean } = {}): Promise<void> {
  return loadParts(moduleIds.flatMap(partsOf), !ahead)
}

/** For `use()`, when it is not null: until `loadContent` has loaded these modules. */
export const untilContent = (moduleIds: readonly string[]) => untilHere(moduleIds.flatMap(partsOf), moduleIds.every(contentLoaded))

const flowParts = (moduleIds: readonly string[]) => moduleIds.flatMap(flowFilesOf).map((file) => FLOW + file)
const problemParts = (moduleIds: readonly string[]) => [...moduleIds.flatMap(partsOf), ...flowParts(moduleIds)]

/** The same for a screen that shows their problems: the lessons, and the screens those are worked on. */
export function loadProblems(moduleIds: readonly string[], { ahead = false }: { ahead?: boolean } = {}): Promise<void> {
  return loadParts(problemParts(moduleIds), !ahead)
}

/** Can a problem of this module be made and shown? */
export function problemsLoaded(moduleId: string): boolean {
  return contentLoaded(moduleId) && flowFilesOf(moduleId).every(flowFileHere)
}

/** The same for `loadProblems`. */
export const untilProblems = (moduleIds: readonly string[]) => untilHere(problemParts(moduleIds), moduleIds.every(problemsLoaded))

/** The same for one problem screen, when the module of the problem did not say it needs this one (a type no longer offered). */
export const untilFlow = (file: FlowFile) => untilHere([FLOW + file], flowFileHere(file))

/** Modules whose files could not be had, and nothing the app can do by itself will bring them. */
const without = new Set<string>()
/** By the load it waits for: `use()` needs the same promise at every render. */
const orWithout = new WeakMap<Promise<void>, Promise<void>>()

/**
 * For the other problem she has open: loaded, or known not to be there, and then the app only knows its name. It still
 * rejects when a reload may bring the files (a new release): the error screen does that first.
 */
export function loadOrGoWithout(moduleId: string): Promise<void> {
  const load = loadContent([moduleId])
  let wait = orWithout.get(load)
  if (!wait) {
    const started = load.catch((error: unknown) => {
      if (error instanceof ChunkError && navigator.onLine !== false && mayReloadFor(error)) throw error
      without.add(moduleId)
    })
    wait = started
    started.then(() => kept(started)).catch(() => {})
    orWithout.set(load, wait)
  }
  return wait
}

/** The same for the other problem she has open: until its module is loaded, or known not to be there. */
export function untilContentOrWithout(moduleId: string): Promise<void> | null {
  if (!contentLoaded(moduleId) && !goesWithout(moduleId)) return loadOrGoWithout(moduleId)
  const load = loads.get(inOrder(partsOf(moduleId)).join(' '))
  return (load && orWithout.get(load.promise)) ?? null
}

/** The app went on without this module's files. Until it reloads, only a screen that shows the module asks for them again. */
export function goesWithout(moduleId: string): boolean {
  return without.has(moduleId) && !contentLoaded(moduleId)
}

/** Tests: forget what is loading or has failed. What has loaded stays loaded. */
export function resetContentLoadsForTests(): void {
  loads.clear()
  without.clear()
}
