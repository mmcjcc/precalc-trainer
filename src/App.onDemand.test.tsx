// @vitest-environment jsdom
/**
 * The app as it really starts: no lesson loaded, the small pages on demand (docs/progress/content-on-demand.md). Each
 * test starts a new app with new modules; what is in storage is what she had before.
 */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/components/Graph', () => ({ Graph: () => <div data-testid="graph-stub" /> }))

const LAZY = { timeout: 120_000 }
const LONG = 300_000
const INEQ = { moduleId: 'inequalities', templateId: 'ineq.linear', seed: 7 }
const url = (p: { moduleId: string; templateId: string; seed: number }) => `/p/${p.moduleId}/${p.templateId}/${p.seed.toString(36)}`

/** A reload: every module of the app starts again, and only storage stays. */
async function start() {
  cleanup()
  vi.resetModules()
  vi.doMock('@/content/boot', () => import('@/content/catalog'))
  vi.doMock('@/pages/lazyPages', () => vi.importActual('./pages/lazyPages'))
  vi.doMock('@/pages/flows/now', () => vi.importActual('./pages/flows/now'))
  vi.doMock('@/components/WorkedExampleLater', () => vi.importActual('./components/WorkedExampleLater'))
  const [{ AppShell }, content, packs, store, retry, sets, loading] = await Promise.all([
    import('./App'),
    import('@/content'),
    import('@/content/packs'),
    import('@/store'),
    import('@/lazyRetry'),
    import('@/session/activeSet'),
    import('@/session/loadContent'),
  ])
  const loaded = () => content.MODULES.filter((m) => packs.contentLoaded(m.id)).map((m): string => m.id)
  // The first geometry or chemistry module that its class's pack alone brings, whatever it is called: not a lesson.
  const pick = (subject: string, seed: number) => {
    const m = content.MODULES.find((x) => x.subject === subject && packs.partsOf(x.id).join() === subject.toLowerCase())!
    return { moduleId: m.id as string, templateId: m.templates[0]!.id, seed }
  }
  const at = (path: string) =>
    render(
      <MemoryRouter initialEntries={[path]} key={path}>
        <AppShell />
      </MemoryRouter>,
    )
  return { ...content, ...packs, ...store, ...retry, ...sets, ...loading, loaded, pick, at }
}

type App = Awaited<ReturnType<typeof start>>

/** An attempt with a line of her work in it, saved as the app saves it. */
function workOn(app: App, p: typeof INEQ, problemId = `${p.templateId}@${p.seed}`) {
  const s = app.useStore.getState()
  s.startAttempt({ problemId, moduleId: p.moduleId, templateId: p.templateId, skill: p.moduleId as never, seed: p.seed.toString(36), difficulty: '', genVersion: app.getTemplate(p.moduleId as never, p.templateId).version })
  s.acceptStep({ text: 'my line' })
  s.flushDraft()
}

const aSet = (problems: (typeof INEQ)[], index = 0) => ({
  version: 1 as const,
  id: 'set-test',
  courseId: 'precalc',
  startedAt: Date.now(),
  timed: false,
  problems: problems.map((p) => ({ ...p, flags: '', pick: 'unit' as const })),
  index,
  attemptIds: problems.map(() => null),
  status: problems.map((_, i) => (i < index ? ('skipped' as const) : ('pending' as const))),
})

const waiting = () => screen.queryByText('Loading…')

// Every file once, so that no test waits for the transforms of a cold run.
beforeAll(async () => {
  await Promise.all([import('@/content'), import('./pages/Problem'), import('./pages/SetPage'), import('./pages/lazyPages.sync'), import('./pages/Monsters'), import('./pages/flows/now.sync')])
}, 600_000)

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.doUnmock('@/content/modules/packs/chemistry')
  vi.doUnmock('@/content/modules/packs/math')
  vi.doUnmock('@/content/catalog.generated')
  vi.doUnmock('./pages/Progress')
  vi.doUnmock('./pages/flows/InequalityFlow')
  vi.doUnmock('./components/WorkedExample')
  vi.restoreAllMocks()
})

const gone = () => {
  throw new Error('gone after a deploy')
}
const openExample = () => act(async () => void fireEvent.click(screen.getAllByRole('button', { name: /^Example/ })[0]!))
/** Her tap on the rule cards of a module page. Awaited: what suspends inside a plain `act` may never come back. */
async function openCards(): Promise<HTMLDetailsElement> {
  const details = screen.getByText(/^Rule cards for this module/).closest('details')!
  await act(async () => {
    details.open = true
    fireEvent(details, new Event('toggle'))
  })
  return details
}

describe('screens that need no lesson', () => {
  it('Home, a module page and Progress show at once or after their own small file', async () => {
    const app = await start()
    app.at('/c/precalc')
    expect(screen.getByRole('heading', { level: 1, name: 'Math & Science Trainer' })).toBeTruthy()
    cleanup()
    app.at('/m/inequalities')
    expect(screen.getByRole('heading', { level: 1, name: app.getModule('inequalities').title })).toBeTruthy()
    cleanup()
    app.at('/progress')
    expect(waiting()).toBeTruthy()
    expect(await screen.findByRole('heading', { level: 1, name: 'Progress' }, LAZY)).toBeTruthy()
    expect(app.loaded()).toEqual([])
  }, LONG)

  it('Home offers the open problem without making it', async () => {
    const before = await start()
    workOn(before, INEQ)
    const app = await start()
    app.at('/')
    expect(screen.getAllByRole('link', { name: /continue/i }).length).toBeGreaterThan(0)
    expect(app.loaded()).toEqual([])
  }, LONG)
})

it('a page whose file is slow: "Loading…" at once, not the old page', async () => {
  let arrive = () => {}
  const file = new Promise<void>((resolve) => (arrive = resolve))
  vi.doMock('./pages/Progress', async (original) => {
    await file
    return original()
  })
  const app = await start()
  app.at('/c/precalc')
  await act(async () => {
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Progress' }))
    await new Promise((r) => setTimeout(r, 50))
  })
  expect(waiting()).toBeTruthy()
  expect(screen.queryByRole('heading', { level: 1, name: 'Math & Science Trainer' })).toBeNull()
  arrive()
  expect(await screen.findByRole('heading', { level: 1, name: 'Progress' }, LAZY)).toBeTruthy()
}, LONG)

describe('a type that is no longer offered (retireTemplate)', () => {
  const MADE_UP = { moduleId: 'inequalities', id: 'ineq.retired', title: 'An old type', description: 'Not offered.', version: 1, successor: 'ineq.linear' }
  /** The app with its own retired types and one more, so that there always is one. */
  async function startWithRetired() {
    vi.doMock('@/content/catalog.generated', async (original) => {
      const real = await original<typeof import('@/content/catalog.generated')>()
      return { ...real, RETIRED_TYPES: [...real.RETIRED_TYPES, MADE_UP] }
    })
    const app = await start()
    const { RETIRED_TYPES } = await import('@/content/catalog.generated')
    return { app, types: RETIRED_TYPES }
  }

  it('its open problem and its saved set are offered on Home, before any lesson is loaded', async () => {
    const { types } = await startWithRetired()
    expect(types.length).toBeGreaterThan(0)
    for (const t of types) {
      localStorage.clear()
      const before = (await startWithRetired()).app
      const old = { moduleId: t.moduleId, templateId: t.id, seed: 2 }
      workOn(before, old)
      const first = (await startWithRetired()).app
      first.at('/')
      expect(screen.getAllByRole('link', { name: /continue/i }).length, t.id).toBeGreaterThan(0)
      cleanup()
      first.useStore.getState().leaveAttempt()
      first.saveActiveSet(aSet([old, INEQ]))
      const second = (await startWithRetired()).app
      expect(second.loadActiveSet()?.problems, t.id).toHaveLength(2)
      second.at('/')
      expect(document.body.textContent, t.id).toMatch(/1 of 2/)
      // In no list.
      expect(second.allTemplates().some((x) => x.template.id === t.id)).toBe(false)
      expect(second.loaded()).toEqual([])
    }
  }, LONG)

  it('it keeps its name, and practice opens the type that took its place', async () => {
    const app = await start()
    const { RETIRED_TYPES } = await import('@/content/catalog.generated')
    const { skillTitle, practicePath } = await import('@/components/rewards/words')
    for (const t of RETIRED_TYPES) {
      expect(skillTitle(t.id)).toBe(t.title)
      expect(practicePath(t.id)).toContain(`/p/${t.moduleId}/${t.successor}/`)
      // Its files bring the real one: the saved problem opens.
      app.at(`/p/${t.moduleId}/${t.id}/2`)
      await vi.waitFor(() => expect(app.useStore.getState().attempt?.templateId).toBe(t.id), LAZY)
      cleanup()
    }
  }, LONG)
})

describe('a problem', () => {
  it('loads, and shows', async () => {
    const app = await start()
    app.at(url(INEQ))
    expect(waiting()).toBeTruthy()
    expect(await screen.findByRole('textbox', { name: /next line/i }, LAZY)).toBeTruthy()
    expect(app.contentLoaded('inequalities')).toBe(true)
    expect(app.useStore.getState().attempt).toMatchObject({ moduleId: 'inequalities', seed: '7' })
    // Its own screen came with it, and no other.
    const { FLOW_FILES, flowFileHere } = await import('@/problem/flowFiles')
    expect(FLOW_FILES.filter(flowFileHere)).toEqual(['InequalityFlow'])
  }, LONG)

  it('of another kind than the one before it, in a set: its screen comes with it', async () => {
    const app = await start()
    const numberLine = { moduleId: 'numberLine', templateId: app.getModule('numberLine').templates[0]!.id, seed: 3 }
    app.saveActiveSet(aSet([INEQ, numberLine], 1))
    app.at('/set')
    await vi.waitFor(() => expect(app.useStore.getState().attempt?.moduleId).toBe('numberLine'), LAZY)
    const { FLOW_FILES, flowFileHere } = await import('@/problem/flowFiles')
    expect(FLOW_FILES.filter(flowFileHere).sort()).toEqual(['InequalityFlow', 'NumberLineFlow'])
  }, LONG)

  it('whose screen does not load: she is told, her work is kept, and it opens when the file is there again', async () => {
    const before = await start()
    await before.loadContent(['inequalities'])
    workOn(before, INEQ, before.generateProblem('inequalities', INEQ.templateId, INEQ.seed, {}).id)
    vi.doMock('./pages/flows/InequalityFlow', gone)
    const app = await start()
    app.setReloadForTests(vi.fn())
    // The reload the app does by itself did not help.
    sessionStorage.setItem(app.RELOADED_FOR_KEY, JSON.stringify(['content:flow:InequalityFlow']))
    app.at(url(INEQ))
    expect(await screen.findByRole('heading', { name: 'Could not load this page' }, LAZY)).toBeTruthy()
    vi.doUnmock('./pages/flows/InequalityFlow')
    const again = await start()
    again.at(url(INEQ))
    expect(await screen.findByRole('textbox', { name: /next line/i }, LAZY)).toBeTruthy()
    expect(again.useStore.getState().attempt).toMatchObject({ moduleId: 'inequalities', steps: [{ text: 'my line' }] })
  }, LONG)

  it('its worked example comes when she asks for it', async () => {
    const app = await start()
    app.at(url(INEQ))
    await screen.findByRole('textbox', { name: /next line/i }, LAZY)
    await openExample()
    expect(await screen.findByRole('button', { name: 'Another example' }, LAZY)).toBeTruthy()
  }, LONG)

  it('its worked example does not load: a line in its place, the page never reloads by itself, and she works on', async () => {
    vi.doMock('./components/WorkedExample', gone)
    const app = await start()
    const reload = vi.fn()
    app.setReloadForTests(reload)
    app.at(url(INEQ))
    const line = await screen.findByRole('textbox', { name: /next line/i }, LAZY)
    fireEvent.change(line, { target: { value: '2x =' } })
    await openExample()
    expect(await screen.findByText(/^The example could not be loaded/, {}, LAZY)).toBeTruthy()
    expect(reload).not.toHaveBeenCalled()
    expect((screen.getByRole('textbox', { name: /next line/i }) as HTMLInputElement).value).toBe('2x =')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1))
  }, LONG)

  it.each(['the problem page', 'a set'])('of another class, on %s, asks about the open geometry problem', async (where) => {
    const before = await start()
    const geo = before.pick('Geometry', 5)
    workOn(before, geo)
    const app = await start()
    expect(app.useStore.getState().attempt?.moduleId).toBe(geo.moduleId)
    const chem = app.pick('Chemistry', 5)
    if (where === 'a set') app.saveActiveSet(aSet([chem, chem, chem]))
    app.at(where === 'a set' ? '/set' : url(chem))
    const sheet = await screen.findByRole('dialog', { name: 'Unfinished problem' }, LAZY)
    expect(sheet.textContent).toContain(app.generateProblem(geo.moduleId as never, geo.templateId, geo.seed, {}).title)
    // Still hers.
    expect(app.useStore.getState().attempt).toMatchObject({ moduleId: geo.moduleId, steps: [{ text: 'my line' }] })
  }, LONG)
})

it('the rule cards are counted at once and come when she opens them', async () => {
  const app = await start()
  app.at('/m/inequalities')
  expect(screen.getByText(`Rule cards for this module (${app.ruleCardCount('inequalities')})`)).toBeTruthy()
  expect(document.querySelectorAll('details li')).toHaveLength(0)
  const details = await openCards()
  await vi.waitFor(() => expect(details.querySelectorAll('li').length).toBe(app.ruleCardCount('inequalities')), LAZY)
  expect(within(details).getByText(app.getModule('inequalities').ruleCards[0]!.title)).toBeTruthy()
}, LONG)

describe('rule cards that do not load', () => {
  const inTheList = () => within(screen.getByText(/^Rule cards for this module/).closest('details')!)

  it('after a new release the page reloads once, and the list she opened is open again', async () => {
    vi.doMock('@/content/modules/packs/math', gone)
    const app = await start()
    const reload = vi.fn()
    app.setReloadForTests(reload)
    app.at('/m/inequalities')
    await openCards()
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1), LAZY)
    vi.doUnmock('@/content/modules/packs/math')
    // A reload ends the page without a word; `start` takes it down, and that would tidy up after her tap.
    const kept = { ...sessionStorage }
    const again = await start()
    for (const [key, value] of Object.entries(kept)) sessionStorage.setItem(key, value as string)
    await act(async () => void again.at('/m/inequalities'))
    expect(screen.getByText(/^Rule cards for this module/).closest('details')!.open).toBe(true)
    expect(await inTheList().findAllByRole('listitem', {}, LAZY)).toHaveLength(again.ruleCardCount('inequalities'))
    // Only for that reload: the next visit finds the list closed, as always.
    cleanup()
    again.at('/m/inequalities')
    expect(screen.getByText(/^Rule cards for this module/).closest('details')!.open).toBe(false)
  }, LONG)

  it('without a connection: a line in the list and "Try again", and the page keeps its one heading', async () => {
    vi.doMock('@/content/modules/packs/math', gone)
    const app = await start()
    const reload = vi.fn()
    app.setReloadForTests(reload, () => Promise.resolve(false))
    app.at('/m/inequalities')
    await openCards()
    expect(await inTheList().findByText(/^The rule cards could not be loaded/, {}, LAZY)).toBeTruthy()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    fireEvent.click(inTheList().getByRole('button', { name: 'Try again' }))
    expect(await inTheList().findByText(/this page was not reloaded/)).toBeTruthy()
    expect(reload).not.toHaveBeenCalled()
  }, LONG)
})

it('the results of a set name its problems after a reload', async () => {
  const before = await start()
  const problems = [INEQ, before.pick('Geometry', 5), before.pick('Chemistry', 5)]
  before.saveActiveSet(aSet(problems, 3))
  const app = await start()
  app.at('/set')
  await screen.findByRole('heading', { level: 1, name: /set/i }, LAZY)
  const title = (p: typeof INEQ) => app.generateProblem(p.moduleId as never, p.templateId, p.seed, {}).title
  for (const p of problems) expect(document.body.textContent).toContain(title(p))
}, LONG)

describe('loading ahead, from Home', () => {
  async function home(saveData: boolean) {
    const app = await start()
    Object.defineProperty(navigator, 'connection', { value: { saveData }, configurable: true })
    const prefetch = await import('@/pages/prefetch')
    prefetch.allowPrefetchForTests(true)
    vi.useFakeTimers({ toFake: ['setTimeout'] })
    app.at('/c/chemistry')
    expect(screen.getByRole('list', { name: /^Path through/ })).toBeTruthy()
    vi.advanceTimersByTime(5_000)
    vi.useRealTimers()
    return app
  }
  afterEach(async () => {
    vi.useRealTimers()
    // What is still being fetched would arrive in the next test's app.
    ;(await import('@/pages/prefetch')).allowPrefetchForTests(false)
    Reflect.deleteProperty(navigator, 'connection')
  })

  it('from a problem opened by its link, too (what and in which order: pages/prefetch.test.ts)', async () => {
    const app = await start()
    const prefetch = await import('@/pages/prefetch')
    prefetch.allowPrefetchForTests(true)
    app.at(url(INEQ))
    // The class of the problem is fetched as well, not only its own lesson.
    await vi.waitFor(() => expect(prefetch.modulesOfCourse('precalc').filter((id) => !app.contentLoaded(id))).toEqual([]), LAZY)
  }, LONG)

  it('brings the lessons of the class on the screen', async () => {
    const app = await home(false)
    const chem = app.pick('Chemistry', 5).moduleId
    await vi.waitFor(() => expect(app.loaded()).toContain(chem), LAZY)
    // And no other class's: the problem screen brings some modules by itself, so ask what was planned.
    const { modulesOfCourse } = await import('@/pages/prefetch')
    expect([...new Set(modulesOfCourse('chemistry').flatMap(app.partsOf))]).not.toContain('geometry')
    expect([...new Set(modulesOfCourse('chemistry').flatMap(app.partsOf))]).toContain('chemistry')
  }, LONG)

  it('not when she asked the phone to save data', async () => {
    const app = await home(true)
    await new Promise((r) => setTimeout(r, 300))
    expect(app.loaded()).toEqual([])
  }, LONG)
})

it('Monsters has the lesson of every mistake, whatever class it is from', async () => {
  const app = await start()
  app.at('/monsters')
  expect(await screen.findByRole('heading', { level: 1, name: /monster/i }, LAZY)).toBeTruthy()
  const { SPECIES } = await import('@/components/monsters/species')
  const { ERROR_PATTERNS } = await import('@/engine/matchers/catalog')
  const texts = ERROR_PATTERNS as Record<string, { lesson: string } | undefined>
  expect(SPECIES.flatMap((s) => s.variants).filter((id) => !texts[id]?.lesson)).toEqual([])
}, LONG)

it('a lesson that does not load: she is told, nothing is lost, and Try again brings it', async () => {
  vi.doMock('@/content/modules/packs/chemistry', gone)
  const app = await start()
  const reload = vi.fn()
  app.setReloadForTests(reload)
  const chem = app.pick('Chemistry', 5)
  // The one reload the app does by itself is behind her already.
  sessionStorage.setItem(app.RELOADED_FOR_KEY, JSON.stringify(['content:chemistry']))
  app.at(url(chem))
  expect(await screen.findByRole('heading', { name: 'Could not load this page' }, LAZY)).toBeTruthy()
  expect(screen.getByRole('navigation', { name: 'Main' })).toBeTruthy()
  expect(app.loaded()).not.toContain(chem.moduleId)
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1))
  // The reload, with the file there again.
  vi.doUnmock('@/content/modules/packs/chemistry')
  const again = await start()
  again.at(url(chem))
  await vi.waitFor(() => expect(again.useStore.getState().attempt?.moduleId).toBe(chem.moduleId), LAZY)
}, LONG)

it('the lesson of her open problem is gone: another problem still opens, and asks about it by its name', async () => {
  const before = await start()
  const chem = before.pick('Chemistry', 5)
  workOn(before, chem)
  vi.doMock('@/content/modules/packs/chemistry', gone)
  const app = await start()
  app.setReloadForTests(vi.fn())
  // The reload the app does by itself did not help.
  sessionStorage.setItem(app.RELOADED_FOR_KEY, JSON.stringify(['content:chemistry']))
  app.at(url(INEQ))
  const sheet = await screen.findByRole('dialog', { name: 'Unfinished problem' }, LAZY)
  expect(sheet.textContent).toContain(app.getTemplate(chem.moduleId as never, chem.templateId).title)
  expect(app.useStore.getState().attempt).toMatchObject({ moduleId: chem.moduleId, steps: [{ text: 'my line' }] })
  // Back to it: its page says what is wrong, and her work is still there.
  // At once, not the old problem until the file has failed.
  await act(async () => {
    fireEvent.click(within(sheet).getByRole('button', { name: 'Back to it' }))
    await new Promise((r) => setTimeout(r, 50))
  })
  expect(screen.queryByRole('textbox', { name: /next line/i })).toBeNull()
  expect(await screen.findByRole('heading', { name: 'Could not load this page' }, LAZY)).toBeTruthy()
  expect(app.useStore.getState().attempt).toMatchObject({ moduleId: chem.moduleId, steps: [{ text: 'my line' }] })
}, LONG)
