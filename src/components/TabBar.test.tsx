// @vitest-environment jsdom
/**
 * Navigation by window size: in the phone layout the menu screens get the bottom tab bar, and a problem screen or a
 * running set gets none; the tablet layout (840 px and more) has the navigation rail everywhere. The tab bar is Home,
 * Practice, Monsters, Progress, More on every screen (docs/progress/phone-look.md); the rail shows Home, Study, Monsters,
 * Graph, Progress, Settings, then Ask (tutor configured) (docs/progress/phone-monsters.md, docs/progress/app-grapher.md,
 * docs/progress/app-tablet.md).
 */
import { act, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppShell } from '@/App'
import { installPointer, removePointer } from '@/components/keypadTesting'
import { problemPath } from '@/problem/url'
import { newActiveSet, saveActiveSet } from '@/session/activeSet'
import { buildSet } from '@/session/buildSet'
import { getCourse } from '@/content'
import { returningStudent } from '@/session/firstRunTesting'
import { emptyRewards, resetStoreForTests } from '@/store'
import { withStudy } from '@/study/nav'
import { resetWindowSize, setWindowSize } from './layoutTesting'
import { isNavActive, navItems, railOf, tabItems, tabOf } from './navItems'

vi.mock('@/components/Graph', () => ({ Graph: () => <div data-testid="graph-stub" /> }))

/** Lazy routes transform on first use; give them the long timeout. */
const LAZY = { timeout: 120_000 }
const PAGE_TIMEOUT = 120_000

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell />
    </MemoryRouter>,
  )
}

const tabBar = () => document.querySelector<HTMLElement>('[data-tab-bar]')
const brand = () => screen.queryByRole('link', { name: 'Math & Science Trainer' })
const tabbarHeight = () => document.documentElement.style.getPropertyValue('--tabbar-h')

beforeAll(async () => {
  await import('@/pages/Problem')
  await import('@/pages/SetPage')
  await import('@/pages/Drill')
}, 120_000)

beforeEach(() => {
  resetStoreForTests()
  returningStudent()
  localStorage.clear()
  window.scrollTo = () => {}
})

afterEach(() => {
  removePointer()
})

describe('a phone: the bottom tab bar on menu screens', () => {
  it('Home: Home, Practice, Monsters, Progress, More, icons and labels, 48 px tall, Home marked; no top navigation', { timeout: PAGE_TIMEOUT }, () => {
    installPointer(true)
    renderAt('/')
    const bar = tabBar()!
    expect(bar).toBeTruthy()
    expect(bar.getAttribute('aria-label')).toBe('Main')
    const links = within(bar).getAllByRole('link')
    expect(links.map((a) => a.textContent)).toEqual(['Home', 'Practice', 'Monsters', 'Progress', 'More'])
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/', '/c', '/monsters', '/progress', '/more'])
    for (const a of links) {
      expect(a.className).toContain('min-h-12')
      expect(a.querySelector('svg')).toBeTruthy()
    }
    const home = within(bar).getByRole('link', { name: 'Home' })
    expect(home.getAttribute('aria-current')).toBe('page')
    // The marker is a filled pill in the primary colour, its icon in white.
    expect(home.querySelector('[data-tab-marker]')!.className.split(/\s+/)).toEqual(expect.arrayContaining(['bg-navy', 'text-white']))
    expect(bar.querySelectorAll('[aria-current]')).toHaveLength(1)
    expect(bar.querySelectorAll('[data-tab-marker]')).toHaveLength(1)
    // The top text navigation is gone on a phone: one "Main" navigation, the bar.
    expect(screen.getAllByRole('navigation', { name: 'Main' })).toEqual([bar])
    expect(brand()).toBeNull()
    // The page and the toasts keep the bar's room (index.css reads --tabbar-h).
    expect(tabbarHeight()).toContain('3.5rem')
  })

  it.each([
    ['/monsters', 'Monsters'],
    ['/progress', 'Progress'],
    // The class, and what it leads to: Practice.
    ['/c', 'Practice'],
    ['/c/chemistry/ch5', 'Practice'],
    ['/m/inequalities', 'Practice'],
    // What has no tab on a phone is a row of the More page.
    ['/more', 'More'],
    ['/graph', 'More'],
    ['/settings', 'More'],
    ['/tutor-log', 'More'],
    ['/about', 'More'],
    ['/sandbox', 'Home'],
  ])('%s shows the bar with %s marked', (path, current) => {
    installPointer(true)
    renderAt(path)
    const bar = tabBar()!
    expect(bar).toBeTruthy()
    expect(within(bar).getByRole('link', { name: current }).getAttribute('aria-current')).toBe('page')
    expect(brand()).toBeNull()
  }, PAGE_TIMEOUT)

  it('the Drill (a lazy page) keeps its route and has the bar from its first frame, Practice marked', { timeout: PAGE_TIMEOUT }, async () => {
    installPointer(true)
    renderAt('/drill')
    expect(await screen.findByRole('heading', { level: 1, name: 'Properties drill' }, LAZY)).toBeTruthy()
    expect(within(tabBar()!).getByRole('link', { name: 'Practice' }).getAttribute('aria-current')).toBe('page')
    expect(within(tabBar()!).queryByRole('link', { name: 'Drill' })).toBeNull()
  })
})

describe('the names under the icons, with the largest text of the phone', () => {
  /** Each name has 68 px; a letter takes 12 px, and a tenth more in bold. `wide`: the same bar where everything fits. */
  function measured() {
    const place = { wide: false }
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.dataset.name === undefined ? 0 : Math.round((this.textContent ?? '').length * 12 * (this.style.fontWeight === '700' ? 1.1 : 1))
    })
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => (place.wide ? 400 : 68))
    return place
  }
  afterEach(() => {
    vi.restoreAllMocks()
    resetWindowSize()
  })

  it.each([
    ['the tab bar', '[data-tab-bar]', 390, ['Home', 'Practice', 'Monsters', 'Progress', 'More']],
    ['the rail', '[data-nav-rail]', 1024, ['Home', 'Study', 'Monsters', 'Graph', 'Progress', 'Settings']],
  ] as const)('%s: all of them get smaller until the widest fits whole, measured in bold', (_, selector, width, shown) => {
    const place = measured()
    setWindowSize(width, 800, { coarse: true })
    renderAt('/')
    const bar = document.querySelector<HTMLElement>(selector)!
    // The names of eight letters ("Monsters", "Progress", and "Practice" or "Settings"): 106 px in bold for a place of 68.
    expect(bar.style.getPropertyValue('--name-fit')).toBe('0.64')
    const names = [...bar.querySelectorAll<HTMLElement>('[data-name]')]
    expect(names.map((name) => name.textContent).slice(0, shown.length)).toEqual([...shown])
    for (const name of names) {
      expect(name.className).toContain('[scale:var(--name-fit,1)]')
      expect(name.style.fontWeight).toBe('')
    }
    // The phone is turned, or the window made wider: measured again, and the names have their full size.
    place.wide = true
    act(() => {
      window.dispatchEvent(new Event('resize'))
    })
    expect(bar.style.getPropertyValue('--name-fit')).toBe('')
  }, PAGE_TIMEOUT)
})

describe('a phone: problem screens and a running set are full screen', () => {
  it('a problem has no tab bar and no top navigation, only its compact header', { timeout: PAGE_TIMEOUT }, async () => {
    installPointer(true)
    renderAt(problemPath('inequalities', 'ineq.linear', 12345))
    expect(await screen.findByRole('link', { name: /^Close, back to/ }, LAZY)).toBeTruthy()
    expect(tabBar()).toBeNull()
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(brand()).toBeNull()
    expect(tabbarHeight()).toBe('')
  })

  it('a running set has no tab bar and no top navigation', { timeout: PAGE_TIMEOUT }, async () => {
    installPointer(true)
    const built = buildSet({ course: getCourse('precalc')!, events: [], rewards: emptyRewards(), now: Date.now(), seed: 5 })
    saveActiveSet(newActiveSet(built, { now: Date.now(), timed: false }))
    renderAt('/set')
    expect(await screen.findByRole('link', { name: 'Close, back to Home. Your set is kept.' }, LAZY)).toBeTruthy()
    expect(tabBar()).toBeNull()
    expect(screen.queryByRole('navigation')).toBeNull()
  })

  it('the bar keeps its room only while it is up', { timeout: PAGE_TIMEOUT }, () => {
    installPointer(true)
    const view = renderAt('/')
    expect(tabbarHeight()).not.toBe('')
    view.unmount()
    expect(tabbarHeight()).toBe('')
  })
})

// The layout moved (docs/progress/app-tablet.md): from 840 px the top navigation gave way to the navigation rail. jsdom
// without matchMedia is that layout; NavRail.test.tsx checks the rail at each window size.
describe('the tablet layout (jsdom’s own window) has the navigation rail', () => {
  it('Home: the rail with the app’s mark and the same destinations; Home marked; no tab bar', { timeout: PAGE_TIMEOUT }, () => {
    renderAt('/')
    expect(tabBar()).toBeNull()
    expect(brand()).toBeTruthy()
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(nav.closest('[data-nav-rail]')).toBeTruthy()
    expect(within(nav).getAllByRole('link').map((a) => a.textContent)).toEqual(['Home', 'Study', 'Monsters', 'Graph', 'Progress', 'Settings'])
    expect(within(nav).getByRole('link', { name: 'Home' }).getAttribute('aria-current')).toBe('page')
  })

  it('a problem keeps the rail too', { timeout: PAGE_TIMEOUT }, async () => {
    renderAt(problemPath('inequalities', 'ineq.linear', 12345))
    expect(await screen.findByRole('button', { name: 'shortcuts (?)' }, LAZY)).toBeTruthy()
    expect(screen.getByRole('navigation', { name: 'Main' }).closest('[data-nav-rail]')).toBeTruthy()
    expect(brand()).toBeTruthy()
    expect(tabBar()).toBeNull()
  })
})

describe('five tabs on a phone', () => {
  it('fit a 360 px screen, and the longest label still fits a tab', () => {
    const items = tabItems()
    expect(items.map((t) => t.label)).toEqual(['Home', 'Practice', 'Monsters', 'Progress', 'More'])
    // The bar's side padding is 4 px each side; each tab is flex-1 with 2 px of padding each side.
    const tabWidth = (360 - 8) / items.length
    // Inter at 12 px, overestimated on purpose: 8 px a capital, 9.5 px an m or w, 6.6 px any other letter.
    const width = (label: string) => [...label].reduce((w, c) => w + (/[A-Z]/.test(c) ? 8 : /[mw]/.test(c) ? 9.5 : 6.6), 0)
    for (const t of items) expect(width(t.label) + 4).toBeLessThan(tabWidth)
    // The pill behind the icon is 56 px and shrinks to the tab (max-w-full) if it must.
    expect(tabWidth).toBeGreaterThan(56)
  })
})

describe('which item is current', () => {
  const items = tabItems()

  it('the tab bar always marks the page’s tab; the rail is as it was', () => {
    expect(items.map((i) => i.label)).toEqual(['Home', 'Practice', 'Monsters', 'Progress', 'More'])
    expect(items.map((i) => i.to)).toEqual(['/', '/c', '/monsters', '/progress', '/more'])
    // The rail: its five, then Ask while the tutor is configured. Nothing links to the Sandbox.
    expect(navItems(true).map((i) => i.label)).toEqual(['Home', 'Monsters', 'Graph', 'Progress', 'Settings', 'Ask'])
    expect(navItems(false).map((i) => i.label)).toEqual(['Home', 'Monsters', 'Graph', 'Progress', 'Settings'])
    expect(tabOf('/', items)).toBe('/')
    expect(tabOf('/monsters', items)).toBe('/monsters')
    expect(tabOf('/progress', items)).toBe('/progress')
    // The class and what it leads to: its units, a module page, the unit review, the drill, Ask, her own problem, the exam's pages.
    for (const path of ['/c', '/c/precalc/unit2', '/m/inequalities', '/review/unit1', '/drill', '/ask', '/own/inequalities', '/sat/skill/x']) {
      expect(tabOf(path, items)).toBe('/c')
    }
    // What the More page leads to.
    for (const path of ['/more', '/graph', '/study', '/study/abc/learn', '/settings', '/about', '/tutor-log', '/tutor-log/3']) {
      expect(tabOf(path, items)).toBe('/more')
    }
    expect(tabOf('/sandbox', items)).toBe('/')
    expect(tabOf('/nowhere', items)).toBeNull()
    // The rail's list has neither Practice nor More: the class's pages mark Home, Settings has About and the tutor's log,
    // and Study (added by the rail, after Home) and the grapher are items of their own.
    const shown = withStudy(navItems(false))
    expect(shown.map((i) => i.label)).toEqual(['Home', 'Study', 'Monsters', 'Graph', 'Progress', 'Settings'])
    for (const path of ['/c/precalc/unit2', '/m/inequalities', '/review/unit1', '/drill', '/ask', '/sandbox']) expect(tabOf(path, shown)).toBe('/')
    expect(tabOf('/tutor-log', shown)).toBe('/settings')
    expect(tabOf('/about', shown)).toBe('/settings')
    expect(tabOf('/graph', shown)).toBe('/graph')
    expect(tabOf('/study', shown)).toBe('/study')
    expect(tabOf('/study/abc/learn', shown)).toBe('/study')
    expect(railOf('/study/abc/match', shown)).toBe('/study')
    expect(tabOf('/nowhere', shown)).toBeNull()
    // The top navigation: unchanged (a module page marks nothing there).
    expect(isNavActive('/m/inequalities', '/', true)).toBe(false)
    expect(isNavActive('/c/chemistry', '/', true)).toBe(true)
    expect(isNavActive('/progress', '/progress')).toBe(true)
  })
})
