// @vitest-environment jsdom
/**
 * Random taps, typing, keys, waiting and going back, on the whole app: nothing may take a page down or throw, everything
 * that can be tapped has a name a screen reader can say, and an app the phone closed in the middle of a problem opens
 * with her work in it. Opt-in; how to run it stands in vitest.odd.config.mjs. A run is fixed by its name, so a failure
 * comes back: ODD=fa.gcf for the run of one problem type, ODD=app-37 for run 37 of the whole app. ODD_ROUND=2 taps other
 * things in every run.
 */
import { act, cleanup, fireEvent, render } from '@testing-library/react'
// @ts-expect-error Comes with @testing-library/dom; its package.json does not lead TypeScript to its types.
import { computeAccessibleName } from 'dom-accessibility-api'
import { MemoryRouter, useLocation, useNavigate, type NavigateFunction } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { COURSES, generateProblem, MODULES } from '@/content'
import { compileExpression } from '@/engine/math'
import { problemPath } from '@/problem/url'
import { returningStudent } from '@/session/firstRunTesting'
import type { ModuleId } from '@/shared/types'
import { resetStoreForTests, useStore } from '@/store'
import { AppShell } from './App'

vi.mock('@/components/Graph', () => ({ Graph: () => <div data-testid="graph-stub" /> }))

const STEPS = Number(process.env.ODD_STEPS ?? 150)
const APP_RUNS = 64
const ROUND = process.env.ODD_ROUND ?? '1'
/** `ODD_REOPEN=0.2`: close and reopen the app before every fifth step, not only now and then. */
const REOPEN = Number(process.env.ODD_REOPEN ?? 0)

const only = process.env.ODD ?? ''
const [part = 1, parts = 1] = (process.env.ODD_PART ?? '1/1').split('/').map(Number)
const RUNS = [
  ...MODULES.flatMap((m) => m.templates.map((t) => ({ name: t.id, moduleId: m.id as ModuleId | null }))),
  ...Array.from({ length: APP_RUNS }, (_, i) => ({ name: `app-${i + 1}`, moduleId: null })),
]
  .filter((r) => only === '' || only.split(',').some((o) => o === r.name || o === r.moduleId))
  .filter((_, i) => i % parts === part - 1)

// ---- a random number that is the same every time ----
type Rng = () => number
function rngOf(text: string): Rng {
  let s = 2166136261
  for (const c of text) s = Math.imul(s ^ c.codePointAt(0)!, 16777619)
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const pick = <T,>(r: Rng, list: readonly T[]): T => list[Math.floor(r() * list.length)]!

// ---- the devices: a phone, a tablet on its side, a computer ----
function device(kind: 'phone' | 'tablet' | 'computer') {
  window.matchMedia = ((query: string) => ({
    matches: /pointer:\s*coarse/.test(query) ? kind !== 'computer' : /min-width: 1440px/.test(query) ? kind === 'computer' : /min-width/.test(query) ? kind !== 'phone' : false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
}

const errors: string[] = []
const heard = (e: ErrorEvent) => errors.push(String((e.error as Error | undefined)?.stack ?? e.message))

/** Controls without a name, and ids used twice (a label would then point at the wrong box). */
const flaws = new Set<string>()
let looked = new WeakSet<Element>()
function look() {
  for (const el of document.body.querySelectorAll(TAPPABLE)) {
    if (looked.has(el) || !usable(el) || el.closest('[aria-hidden="true"]')) continue
    looked.add(el)
    if (computeAccessibleName(el).trim() === '') flaws.add(`no name: ${el.outerHTML.replace(/class="[^"]*"/g, '').slice(0, 220)}`)
  }
  const ids = new Set<string>()
  for (const { id } of document.querySelectorAll('[id]')) {
    if (ids.has(id)) flaws.add(`two elements with the id ${id}`)
    ids.add(id)
  }
}

/** Where two states first differ, the order of the keys aside. */
function difference(a: unknown, b: unknown, at = 'state'): string | null {
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const d = difference((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${at}.${k}`)
      if (d) return d
    }
    return null
  }
  return Object.is(a, b) ? null : `${at}: ${JSON.stringify(a)?.slice(0, 200)} -> ${JSON.stringify(b)?.slice(0, 200)}`
}

let path = '/'
let search = ''
let go: NavigateFunction = () => {}
function Where() {
  const at = useLocation()
  go = useNavigate()
  path = at.pathname
  search = at.search
  return null
}

beforeAll(async () => {
  // Every page once, so that a run never waits for a file.
  await Promise.all([
    import('./pages/Problem'), import('./pages/Review'), import('./pages/SetPage'), import('./pages/Drill'), import('./pages/Monsters'),
    import('./content/mistakeTexts').then((m) => m.loadMistakeTexts()), import('./pages/Dash'), import('./pages/Grapher'), import('./pages/OwnBuilder'),
    import('./pages/OwnProblem'), import('./pages/sat/SatRun'), import('./pages/sat/SatSkill'), import('./pages/sat/SatResult'), import('./pages/Sandbox'),
    import('./pages/AskAnything'), import('./pages/About'),
  ])
}, 600_000)

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  resetStoreForTests()
  errors.length = 0
  flaws.clear()
  looked = new WeakSet()
  window.addEventListener('error', heard)
  vi.spyOn(console, 'error').mockImplementation((...args) => {
    const thrown = args.find((a) => a instanceof Error) as Error | undefined
    const said = args.map((a) => String(a).slice(0, 160)).join(' | ')
    // A link to a problem that does not exist goes Home with a note, and is written down.
    if (!/not wrapped in act|Not implemented|not configured to support act|^A problem link could not be opened/.test(said)) errors.push(`${said.slice(0, 500)}\n${thrown?.stack ?? ''}`)
  })
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  // What jsdom leaves out.
  window.scrollTo = () => {}
  HTMLCanvasElement.prototype.getContext = () => null
  URL.createObjectURL = () => 'blob:test'
  URL.revokeObjectURL = () => {}
  vi.useFakeTimers({
    toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'],
    now: new Date('2026-12-26T16:00:00'),
  })
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  window.removeEventListener('error', heard)
  vi.restoreAllMocks()
  delete (window as { matchMedia?: unknown }).matchMedia
})

const TAPPABLE = 'button, a[href], input, textarea, select, summary, [role="button"], [role="radio"], [role="checkbox"], [role="tab"], [role="switch"]'
const usable = (el: Element) => !(el as HTMLButtonElement).disabled && !el.closest('[hidden], [inert]') && !/^https?:/.test(el.getAttribute('href') ?? '')
const isBox = (el: Element): el is HTMLInputElement | HTMLTextAreaElement =>
  el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !/^(checkbox|radio|range|file|button|submit|hidden|color)$/.test((el as HTMLInputElement).type))

const nameOf = (el: Element) => {
  const text = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 50)
  return `${el.tagName.toLowerCase()} "${text}"`
}

const ODD = ['3!', '.', '-', '(', '1/0', 'x', '=', ',', '√(', 'constructor', '99999999999999999999', '😀', ' ', '', 'none', '|', '<', '{x | x', '\\', 'log_', '1e999', '-(-(.']
const NUMBERS = ['0', '1', '-1', '2', '-3', '1/2', '0.5', '12', '100', '-2/3', '7.25']
const FILES = ['', '{}', 'null', '[]', 'not a file', '{"v":1}', '{"app":"precalc-trainer","events":[null,1,{}],"settings":7}', 'term\tdefinition\na\tb\n']

/** Every short text in the answer of the problem on the screen: now and then the right one lands in the right box. */
const known = new Map<string, string[]>()
function answersHere(): string[] {
  const m = /^\/p\/([^/]+)\/([^/]+)\/([^/]+)$/.exec(path)
  if (!m) return []
  const cached = known.get(path)
  if (cached) return cached
  const found = new Set<string>()
  const walk = (v: unknown, depth: number) => {
    if (typeof v === 'string') {
      if (v.length > 0 && v.length < 40) found.add(v)
    } else if (typeof v === 'number') found.add(String(v))
    else if (Array.isArray(v)) v.forEach((x) => walk(x, depth + 1))
    else if (v && typeof v === 'object' && depth < 6) for (const [k, x] of Object.entries(v)) if (!/lesson|note|nudge|reveal|explan|title|prompt|witness/i.test(k)) walk(x, depth + 1)
  }
  try {
    walk(generateProblem(m[1] as ModuleId, m[2]!, parseInt(m[3]!, 36)).answer, 0)
  } catch {
    // An address with no such problem.
  }
  known.set(path, [...found].slice(0, 80))
  return known.get(path)!
}

/** An answer as a calculator gives it: 2.617993877991494 for 5π/6, or with fewer places. The answer itself when it is no number. */
function asDecimal(r: Rng, text: string): string {
  try {
    const v: unknown = compileExpression(text).compile().evaluate({})
    if (typeof v !== 'number' || !Number.isFinite(v)) return text
    return r() < 0.4 ? String(v) : v.toFixed(Math.floor(r() * 12))
  } catch {
    return text
  }
}

function textFor(r: Rng): string {
  const here = answersHere()
  const n = r()
  if (here.length > 0 && n < 0.15) return asDecimal(r, pick(r, here))
  if (here.length > 0 && n < 0.65) return pick(r, here)
  return n < 0.85 ? pick(r, NUMBERS) : pick(r, ODD)
}

function tap(el: Element) {
  fireEvent.pointerDown(el)
  fireEvent.mouseDown(el)
  if (el instanceof HTMLElement && el.tabIndex >= 0) el.focus()
  fireEvent.pointerUp(el)
  fireEvent.mouseUp(el)
  fireEvent.click(el)
}

/** Do something to one thing on the screen; says what. */
function touch(r: Rng, el: Element): string {
  if (isBox(el)) {
    const text = textFor(r)
    el.focus()
    fireEvent.change(el, { target: { value: text } })
    if (r() < 0.3) fireEvent.keyDown(el, { key: 'Enter', code: 'Enter' })
    return `type «${text}» into ${nameOf(el)}`
  }
  if (el.tagName === 'SELECT') {
    const options = [...(el as HTMLSelectElement).options]
    if (options.length > 0) fireEvent.change(el, { target: { value: pick(r, options).value } })
    return `choose in ${nameOf(el)}`
  }
  if ((el as HTMLInputElement).type === 'file') {
    const text = pick(r, FILES)
    fireEvent.change(el, { target: { files: [new File([text], 'backup.json', { type: 'application/json' })] } })
    return `file «${text}»`
  }
  if ((el as HTMLInputElement).type === 'range') {
    const { min, max } = el as HTMLInputElement
    fireEvent.change(el, { target: { value: String(Number(min || 0) + r() * (Number(max || 100) - Number(min || 0))) } })
    return `slide ${nameOf(el)}`
  }
  tap(el)
  return `tap ${nameOf(el)}`
}

const FORWARD = /^(check|keep|next|continue|start|show|nudge|hint|done|submit|finish|got it|ok|yes|leave|back to it|skip|try|new|another|practice|i got|begin)/i
const KEYS = ['Enter', 'Escape', 'Tab', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', ' ', 'h', '?', '1', '2', 'z', 'Backspace']

function routes(r: Rng): string {
  const course = pick(r, COURSES)
  const module = pick(r, MODULES.filter((m) => m.templates.length > 0))
  return pick(r, [
    '/', '/progress', '/settings', '/monsters', '/dash', '/graph', '/drill', '/c/sat', '/sat/run', '/sat/result/none', '/study', '/study/import', '/set', '/ask', '/tutor-log', '/sandbox',
    '/about', '/nowhere', `/c/${course.id}`, `/c/${course.id}/${pick(r, course.units).id}`, `/m/${module.id}`, `/own/${module.id}`, `/review/${pick(r, course.units).id}`,
    problemPath(module.id as ModuleId, pick(r, module.templates).id, 1 + Math.floor(r() * 1e6)), `/p/${module.id}/nothing/1`,
  ])
}

it.each(RUNS.map((run) => [run.name, run] as const))('%s', async (name, run) => {
  const r = rngOf(`${name} ${ROUND}`)
  const wait = async (ms: number) => {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms)
    })
  }
  vi.stubGlobal('fetch', async () => {
    if (r() < 0.4) throw new TypeError('Failed to fetch')
    return new Response(pick(r, ['{}', 'null', '<html></html>', '{"configured":true}', '{"error":"offline"}']), { status: pick(r, [200, 200, 401, 404, 500, 503]) })
  })
  device(pick(r, ['phone', 'phone', 'tablet', 'computer'] as const))
  if (run.moduleId !== null || r() < 0.7) returningStudent()
  useStore.setState((s) => ({ settings: { ...s.settings, rewards: r() < 0.5, lineEntry: r() < 0.5 ? 'pick' : 'type', testMode: r() < 0.15 } }))

  let seed = 1 + Math.floor(r() * 1e6)
  const start = run.moduleId === null ? pick(r, ['/', routes(r)]) : problemPath(run.moduleId, name, seed)
  const openApp = (at: string) =>
    render(
      <MemoryRouter initialEntries={[at]}>
        <Where />
        <AppShell />
      </MemoryRouter>,
    )
  openApp(start)
  await wait(50)

  /** The phone closed the app, and she opens it again where she was: what was stored is all there is. */
  const restart = async () => {
    const at = `${path}${search}`
    const right = marks()
    cleanup()
    useStore.getState().flushDraft()
    const kept = () => JSON.parse(JSON.stringify(useStore.getState())) as Record<string, unknown>
    const before = kept()
    await useStore.persist.rehydrate()
    const lost = difference(before, kept())
    if (lost) flaws.add(`closing the app at ${at} changed ${lost}`)
    const open = useStore.getState().attempt
    openApp(at)
    await wait(50)
    const now = useStore.getState().attempt
    if (open && at.startsWith('/p/') && now?.problemId === open.problemId && JSON.stringify(now.steps) !== JSON.stringify(open.steps)) {
      const lines = (x: typeof open) => JSON.stringify(x.steps.map((step) => step.text))
      flaws.add(`the lines of ${open.problemId} changed on opening the app again: ${lines(open)} -> ${lines(now)}\n after ${did.slice(-14).join('\n   ')}`)
    }
    if (open && at.startsWith('/p/') && now?.id === open.id) {
      await wait(400)
      const still = marks()
      if (still.length < right.length) flaws.add(`gone after opening ${at} again: ${right.filter((mark) => !still.includes(mark)).join(' | ')}`)
    }
  }

  const did: string[] = [`open ${start}`]
  /**
   * The check marks on the page with the words around them: what she has got right in this problem so far. Not the
   * marks that only answer the last tap: the note under a line, the digits and the two sets of an answer that is not
   * whole yet (what she wrote stays), the keypad's Check key, an open example.
   */
  const marks = (): string[] => {
    const found: string[] = []
    const texts = document.createTreeWalker(document.getElementById('main') ?? document.body, NodeFilter.SHOW_TEXT)
    while (texts.nextNode()) {
      if (!texts.currentNode.nodeValue?.includes('✓')) continue
      let box = texts.currentNode.parentElement
      if (box?.closest('button, [aria-label^="Example"]')) continue
      while (box?.parentElement && (box.textContent ?? '').trim().length < 12) box = box.parentElement
      if (/^✓ ?(Kept|This line is still equal|Interval matches|Solution set|Set-builder)/.test((box?.textContent ?? '').trim())) continue
      found.push(`${box?.closest('section, form, fieldset, li, [data-work-line]')?.getAttribute('aria-label') ?? ''}: ${(box?.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 90)}`)
    }
    return found
  }
  const steps = run.moduleId === null ? STEPS * 3 : STEPS
  for (let i = 0; i < steps && errors.length === 0; i++) {
    if (REOPEN > 0 && r() < REOPEN) {
      await restart()
      did.push('close the app and open it again')
    }
    const main = document.getElementById('main') ?? document.body
    const all = [...document.body.querySelectorAll(TAPPABLE)].filter(usable)
    const inside = all.filter((el) => main.contains(el) && (run.moduleId === null || el.tagName !== 'A'))
    const forward = all.filter((el) => el.tagName !== 'A' && FORWARD.test((el.getAttribute('aria-label') ?? el.textContent ?? '').trim()))
    const boxes = all.filter(isBox)
    const n = r()
    if (run.moduleId !== null && !path.startsWith('/p/')) {
      const to = problemPath(run.moduleId, name, ++seed)
      await act(async () => go(to))
      did.push(`go to ${to}`)
    } else if (n < 0.22 && boxes.length > 0) {
      did.push(touch(r, pick(r, boxes)))
    } else if (n < 0.34 && boxes.length > 0) {
      for (const el of boxes) if (el.isConnected && usable(el)) did.push(touch(r, el))
      const check = forward.find((el) => el.isConnected && usable(el) && /^(check|keep)/i.test(nameOf(el).split('"')[1] ?? ''))
      if (check) did.push(touch(r, check))
    } else if (n < 0.55 && forward.length > 0) {
      did.push(touch(r, pick(r, forward)))
    } else if (n < 0.86 && inside.length > 0) {
      did.push(touch(r, pick(r, inside)))
    } else if (n < 0.9) {
      const key = pick(r, KEYS)
      fireEvent.keyDown(document.activeElement ?? document.body, { key, code: key })
      did.push(`key ${key}`)
    } else if (n < 0.95) {
      const ms = pick(r, [300, 5_000, 60_000, 600_000])
      await wait(ms)
      did.push(`wait ${ms / 1000} s`)
    } else if (n < 0.965) {
      await act(async () => go(-1))
      did.push('back')
    } else if (n < 0.975) {
      await restart()
      did.push('close the app and open it again')
    } else if (all.length > 0 && run.moduleId === null && n < 0.99) {
      const to = routes(r)
      await act(async () => go(to))
      did.push(`go to ${to}`)
    } else if (all.length > 0) {
      did.push(touch(r, pick(r, run.moduleId === null ? all : all.filter((el) => el.tagName !== 'A'))))
    }
    await wait(20)
    if (i % 6 === 0) look()
    if (/hit a snag|Something went wrong|Could not load this page/.test(document.body.textContent ?? '')) errors.push('the error screen')
  }
  if (errors.length > 0) {
    const last = did.slice(-12).join('\n   ')
    const what = errors.slice(0, 2).map((e) => e.split('\n').slice(0, 7).join('\n     ').slice(0, 900)).join('\n   ')
    expect.fail(`at ${path}, step ${did.length}:\n   ${last}\n ERROR ${what}`)
  }
  expect([...flaws]).toEqual([])
}, 600_000)
