/**
 * Tests only: several browser tabs of the app over one localStorage. Each tab is its own copy of the store module, with
 * its own `window`; the storage and its quota are shared; a write queues a `storage` event for every other tab, which
 * the test delivers when it likes, or never (a tab that was asleep).
 */
import { vi } from 'vitest'
import type { Ev } from './types'

type StoreModule = typeof import('./index')
export type Tab = StoreModule & {
  name: string
  /** Do something in this tab, then let its microtasks run. */
  run: <T>(fn: (s: ReturnType<StoreModule['useStore']['getState']>) => T) => Promise<T>
  /** The storage events of the other tabs' writes arrive. */
  deliver: () => Promise<void>
  /** She comes back to this tab. */
  show: () => Promise<void>
  state: () => ReturnType<StoreModule['useStore']['getState']>
}

interface FakeEvent {
  key: string | null
}

export class Browser {
  data = new Map<string, string>()
  quota = Infinity
  writes = 0
  private tabs: { name: string; queue: FakeEvent[]; listeners: Map<string, Set<(e: FakeEvent) => void>>; window: unknown; document: unknown }[] = []

  get(key: string): unknown {
    const raw = this.data.get(key)
    return raw === undefined ? undefined : JSON.parse(raw)
  }

  /** A write from outside any tab of this build (an older build's tab, the developer tools). */
  foreignWrite(key: string, value: string): void {
    this.data.set(key, value)
    for (const t of this.tabs) t.queue.push({ key })
  }

  close(name: string): void {
    this.tabs = this.tabs.filter((t) => t.name !== name)
  }

  /** Everything queued for the other tabs is lost. */
  dropEvents(): void {
    for (const t of this.tabs) t.queue = []
  }

  async open(name: string, opts: { boot?: boolean } = {}): Promise<Tab> {
    this.close(name)
    const listeners = new Map<string, Set<(e: FakeEvent) => void>>()
    const on = (type: string, fn: (e: FakeEvent) => void) => {
      if (!listeners.has(type)) listeners.set(type, new Set())
      listeners.get(type)!.add(fn)
    }
    const off = (type: string, fn: (e: FakeEvent) => void) => listeners.get(type)?.delete(fn)
    const tell = (key: string) => {
      this.writes += 1
      for (const t of this.tabs) if (t.name !== name) t.queue.push({ key })
    }
    const data = () => this.data
    const localStorage = {
      get length() {
        return data().size
      },
      key: (i: number) => [...this.data.keys()][i] ?? null,
      getItem: (k: string) => this.data.get(k) ?? null,
      setItem: (k: string, v: string) => {
        let total = v.length + k.length
        for (const [a, b] of this.data) if (a !== k) total += a.length + b.length
        if (total > this.quota) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError')
        this.data.set(k, v)
        tell(k)
      },
      removeItem: (k: string) => {
        if (this.data.delete(k)) tell(k)
      },
      clear: () => this.data.clear(),
    }
    const entry = {
      name,
      queue: [] as FakeEvent[],
      listeners,
      window: { localStorage, sessionStorage: localStorage, addEventListener: on, removeEventListener: off },
      document: { visibilityState: 'visible', addEventListener: on, removeEventListener: off },
    }
    this.tabs.push(entry)
    const enter = () => {
      vi.stubGlobal('window', entry.window)
      vi.stubGlobal('document', entry.document)
    }
    const settle = async () => {
      for (let i = 0; i < 6; i++) await Promise.resolve()
    }
    enter()
    vi.resetModules()
    const mod = await import('./index')
    const emit = (type: string, e: FakeEvent) => {
      for (const fn of [...(listeners.get(type) ?? [])]) fn(e)
    }
    const tab: Tab = {
      ...mod,
      name,
      state: () => mod.useStore.getState(),
      run: async (fn) => {
        enter()
        const out = fn(mod.useStore.getState())
        await settle()
        return out
      },
      deliver: async () => {
        enter()
        for (const e of entry.queue.splice(0)) {
          emit('storage', e)
          await settle()
        }
      },
      show: async () => {
        enter()
        emit('visibilitychange', { key: null })
        await settle()
      },
    }
    if (opts.boot !== false) await tab.run(() => mod.bootStore())
    return tab
  }

  /**
   * Two tabs act in the same instant: neither sees the other's writes, and of each key one of the two writes stays.
   * `last` says whose, by key.
   */
  async race(first: () => Promise<unknown>, second: () => Promise<unknown>, last: (key: string) => 'first' | 'second'): Promise<void> {
    const before = new Map(this.data)
    await first()
    const one = this.data
    this.data = new Map(before)
    await second()
    const two = this.data
    const out = new Map(before)
    for (const key of new Set([...before.keys(), ...one.keys(), ...two.keys()])) {
      const was = before.get(key)
      const a = one.get(key)
      const b = two.get(key)
      const value = a === was ? b : b === was ? a : last(key) === 'first' ? a : b
      if (value === undefined) out.delete(key)
      else out.set(key, value)
    }
    this.data = out
  }
}

export interface SolveOptions {
  skill?: string
  lines?: number
  pattern?: string
  mode?: 'normal' | 'timed'
  /** The final answer was wrong. */
  wrong?: boolean
}

/** One whole problem in a tab, at `at` (a minute long). */
export async function solve(tab: Tab, at: number, opts: SolveOptions = {}): Promise<void> {
  const skill = opts.skill ?? 'ineq.linear'
  await tab.run((s) => {
    s.startAttempt({
      problemId: `inequalities/${skill}@1/${at.toString(36)}`,
      moduleId: 'inequalities',
      templateId: skill,
      skill,
      seed: at.toString(36).slice(-6),
      difficulty: '',
      genVersion: 1,
      mode: opts.mode ?? 'normal',
      now: at,
    })
    for (let i = 0; i < (opts.lines ?? 2); i++) s.acceptStep({ text: `x < ${i}`, now: at + 1000 * (i + 1) })
    if (opts.pattern) s.rejectStep(opts.pattern, at + 40_000)
    s.recordFinalAnswer({ correct: !opts.wrong, now: at + 50_000 })
    s.finishAttempt({ now: at + 60_000 })
  })
}

/**
 * A tab that still runs the build from before the tabs shared their work: it read the storage once, when it was opened,
 * and writes its own whole log over whatever is stored. It keeps no record (`pct.sync`).
 */
export function oldBuildTab(web: Browser) {
  let events = (web.get('pct.events') as Ev[] | undefined) ?? []
  return {
    solve(at: number, opts: { skill?: string; lines?: number } = {}): void {
      const skill = opts.skill ?? 'ineq.linear'
      const attemptId = `inequalities/${skill}@1/old#${at.toString(36)}`
      const lines = Array.from({ length: opts.lines ?? 2 }, (_, i): Ev => ({
        t: 'step_accepted',
        at: at + 1000 * (i + 1),
        attemptId,
        skill,
        stepIdx: i,
        firstTry: true,
        revealed: false,
        property: 'skipped',
      }))
      events = [
        ...events,
        ...lines,
        {
          t: 'problem_done',
          at: at + 60_000,
          attemptId,
          skill,
          moduleId: 'inequalities',
          steps: lines.length,
          firstTryRate: 1,
          hints: 0,
          revealed: 0,
          finalCorrect: true,
          mode: 'normal',
          secs: 60,
        },
      ]
      web.foreignWrite('pct.events', JSON.stringify(events))
    },
  }
}

/** Accepted lines: in the log (undone ones too) and in the counters. */
export function stepsIn(s: { events: readonly { t: string }[]; weekly: import('./types').Weekly }): number {
  let n = s.events.filter((e) => e.t === 'step_accepted').length
  for (const skills of Object.values(s.weekly)) for (const w of Object.values(skills)) n += w.steps
  return n
}

/** Finished problems: in the log and in the counters. */
export function finished(s: { events: readonly { t: string }[]; weekly: import('./types').Weekly }): number {
  let n = s.events.filter((e) => e.t === 'problem_done').length
  for (const skills of Object.values(s.weekly)) for (const w of Object.values(skills)) n += w.done
  return n
}
