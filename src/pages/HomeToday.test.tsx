// @vitest-environment jsdom
/**
 * Home on a phone is two pages (docs/progress/phone-look.md). Today (`/`): the app's mark and name, one card in the
 * primary colour with the class, the day's goal (rewards on) and ONE main action, "Start a set", in gold; then Resume
 * (the active set, or the unfinished problem), her unit in a few lines, the quests and her mistakes. The class
 * (`/c...`, the Practice tab): the class and the unit as two rows that open their lists, two tiles, the path, the topics.
 * A wide screen keeps both side by side, with its filled buttons.
 */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { getCourse } from '@/content'
import { setSatGateForTests } from '@/content/sat/gate'
import { installPointer, removePointer } from '@/components/keypadTesting'
import { markSlotDone, newActiveSet, nextInSet, noteSetAttempt, saveActiveSet, type ActiveSet } from '@/session/activeSet'
import { buildSet } from '@/session/buildSet'
import { returningStudent } from '@/session/firstRunTesting'
import { emptyRewards, resetStoreForTests, useStore } from '@/store'
import { Home } from './Home'

const PAGE_TIMEOUT = 120_000
/** The classes' names as this edition has them. */
const PRECALC = getCourse('precalc')!.title
const CHEM = getCourse('chemistry')!.title
const classButton = (title: string) => screen.getByRole('button', { name: `Class: ${title}. Change class` })

function renderHome(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/c" element={<Home />} />
        <Route path="/c/:courseId" element={<Home />} />
        <Route path="/c/:courseId/:unitId" element={<Home />} />
      </Routes>
    </MemoryRouter>,
  )
}

/** What the page marks as its main action. */
const mainActions = () => [...document.querySelectorAll<HTMLElement>('[data-primary-action]')]

/** Filled buttons and links that are actions (a selected class tab or unit chip is a choice, not an action). */
function primaryActions(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('button, a')].filter((el) => {
    if (el.hasAttribute('aria-pressed')) return false
    const classes = el.className.split(/\s+/)
    return classes.includes('bg-navy') && classes.includes('text-white')
  })
}

function precalcSet(): ActiveSet {
  const built = buildSet({ course: getCourse('precalc')!, events: [], rewards: emptyRewards(), now: Date.now(), seed: 77 })
  return newActiveSet(built, { now: Date.now(), timed: false })
}

/** She finished problem 1 of her set and went on to problem 2; she also left another problem unfinished. */
function seedSetAndOtherWork(): ActiveSet {
  const set = nextInSet(markSlotDone(noteSetAttempt(precalcSet(), 0, 'first'), 0))
  saveActiveSet(set)
  useStore.getState().startAttempt({
    problemId: 'inequalities/ineq.linear@1/abc',
    moduleId: 'inequalities',
    templateId: 'ineq.linear',
    skill: 'ineq.linear',
    seed: 'abc',
    difficulty: '',
    genVersion: 1,
  })
  useStore.getState().acceptStep({ text: 'x < 3' })
  return set
}

const follows = (a: Element, b: Element) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

beforeEach(() => {
  resetStoreForTests()
  returningStudent()
  localStorage.clear()
})

afterEach(() => {
  removePointer()
})

describe('Home on a phone: the Today screen', () => {
  it('the app’s mark and name, then ONE main action, Start a set, in gold on the card, with its line; no sales paragraph, no lists', { timeout: PAGE_TIMEOUT }, () => {
    installPointer(true)
    renderHome()
    const title = screen.getByRole('heading', { level: 1, name: 'Math & Science Trainer' })
    expect(title.className).toContain('text-xl')
    expect(title.querySelector('[data-brand-mark]')!.getAttribute('aria-hidden')).toBe('true')
    expect(screen.queryByText(/Practice that checks your work as you go/)).toBeNull()
    const start = screen.getByRole('button', { name: 'Start a set' })
    expect(start.getAttribute('aria-describedby')).toBeTruthy()
    expect(document.getElementById(start.getAttribute('aria-describedby')!)?.textContent).toBe('3 problems, about 5 minutes')
    // The one main action: gold with navy on it, on the card in the primary colour. Nothing else on the page is filled.
    expect(mainActions()).toEqual([start])
    expect(start.className.split(/\s+/)).toEqual(expect.arrayContaining(['bg-gold', 'text-navy', 'btn-chunky', 'min-h-14']))
    expect(start.closest('[data-home-hero]')).toBeTruthy()
    expect(primaryActions()).toEqual([])
    // Rewards off: the card has no goal ring, and says what the button starts.
    expect(screen.queryByRole('progressbar')).toBeNull()
    expect(screen.getByRole('region', { name: 'Today’s practice' }).contains(start)).toBe(true)
    // The class's lists, the path and the topics are the Practice page's. Home has her unit in a few lines and the way there.
    expect(screen.queryByRole('group', { name: 'Classes' })).toBeNull()
    expect(document.querySelectorAll('[data-path-stop]')).toHaveLength(0)
    expect(screen.queryByRole('region', { name: 'Topics in this unit' })).toBeNull()
    expect(screen.queryByRole('button', { name: /Practice weak spots/ })).toBeNull()
    const unit = document.querySelector<HTMLElement>('[data-home-unit]')!
    expect(unit.querySelector('[data-unit-solid]')!.textContent).toMatch(/^\d+ of \d+ types solid$/)
    expect(unit.querySelector('[data-unit-next]')!.textContent).toMatch(/^Your next set starts (in Unit \d+, )?with .+\.$/)
    expect(within(unit).getByRole('link', { name: 'Pick a topic' }).getAttribute('href')).toMatch(/^\/c\/precalc\/unit\d+$/)
  })

  it('rewards on: today’s card with Start a set on it, then Resume your set · 2 of 3, then the other unfinished problem, then her unit, then the quests and mistakes', { timeout: PAGE_TIMEOUT }, () => {
    installPointer(true)
    useStore.getState().setSettings({ rewards: true })
    seedSetAndOtherWork()
    renderHome()
    const today = screen.getByRole('region', { name: 'Today' })
    const start = screen.getByRole('button', { name: 'Start a set' })
    const resume = screen.getByRole('link', { name: 'Resume your set · 2 of 3' })
    const other = screen.getByRole('link', { name: 'Continue' })
    const unit = document.querySelector<HTMLElement>('[data-home-unit]')!
    const tasks = screen.getByRole('region', { name: 'Quests and mistakes' })
    expect(resume.getAttribute('href')).toBe('/set')
    expect(today.contains(start)).toBe(true)
    expect(within(today).getByRole('progressbar', { name: 'Today’s goal' })).toBeTruthy()
    expect(follows(today, resume)).toBe(true)
    expect(follows(resume, other)).toBe(true)
    expect(follows(other, unit)).toBe(true)
    expect(follows(unit, tasks)).toBe(true)
    // Still one main action: Resume and Continue are outlined.
    expect(mainActions()).toEqual([start])
    expect(primaryActions()).toEqual([])
  })

  it('rewards off: the button and Resume still show', { timeout: PAGE_TIMEOUT }, () => {
    installPointer(true)
    seedSetAndOtherWork()
    renderHome()
    expect(screen.queryByRole('region', { name: 'Today' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Start a set' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Resume your set · 2 of 3' })).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Quests and mistakes' })).toBeNull()
  })

  it('the class on the card opens the list of classes; the one she chooses is remembered and shown at once', { timeout: PAGE_TIMEOUT }, () => {
    installPointer(true)
    renderHome()
    const pill = classButton(PRECALC)
    expect(pill.textContent).toBe(PRECALC)
    expect(pill.closest('[data-home-hero]')).toBeTruthy()
    expect(pill.className).toContain('min-h-11')
    fireEvent.click(pill)
    const sheet = screen.getByRole('dialog', { name: 'Which class?' })
    const choices = within(within(sheet).getByRole('list', { name: 'Classes' })).getAllByRole('button')
    expect(choices.length).toBeGreaterThan(1)
    expect(choices.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent)).toEqual([`${PRECALC}✓`])
    // Each class has its picture, which is decoration.
    for (const b of choices) expect(b.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true')
    fireEvent.click(within(sheet).getByRole('button', { name: CHEM }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(useStore.getState().settings.courseId).toBe('chemistry')
    expect(classButton(CHEM)).toBeTruthy()
    expect(document.querySelector('[data-home-unit]')!.textContent).toContain(CHEM)
  })

  it('a set whose results she has seen is not offered again', { timeout: PAGE_TIMEOUT }, () => {
    installPointer(true)
    const set = precalcSet()
    saveActiveSet({ ...set, index: 3, status: ['done', 'done', 'skipped'] })
    renderHome()
    expect(screen.queryByRole('link', { name: /^Resume your set/ })).toBeNull()
  })
})

describe('Practice on a phone: the class on a page of its own', () => {
  it('/c: the class and the unit as two rows on one card, two tiles, then the path and the topics; nothing of today', { timeout: PAGE_TIMEOUT }, () => {
    installPointer(true)
    useStore.getState().setSettings({ rewards: true })
    renderHome('/c')
    expect(screen.getByRole('heading', { level: 1, name: 'Practice' })).toBeTruthy()
    expect(document.querySelector('[data-home-hero]')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Start a set' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Quests and mistakes' })).toBeNull()
    const card = document.querySelector<HTMLElement>('[data-class-unit]')!
    const rows = within(card).getAllByRole('button')
    expect(rows).toHaveLength(2)
    expect(rows[0]).toBe(classButton(PRECALC))
    expect(rows[0]!.textContent).toBe(PRECALC)
    expect(rows[1]!.hasAttribute('data-unit-picker')).toBe(true)
    for (const row of rows) {
      expect(row.getAttribute('aria-haspopup')).toBe('dialog')
      expect(row.className).toContain('min-h-14')
    }
    const tiles = document.querySelector<HTMLElement>('[data-class-actions]')!
    expect(within(tiles).getByRole('button', { name: /^Practice weak spots/ })).toBeTruthy()
    expect(within(tiles).getByRole('link', { name: /review/i }).getAttribute('href')).toMatch(/^\/review\//)
    const path = document.querySelector<HTMLElement>('[data-unit-path]')!
    expect(path.querySelectorAll('[data-path-stop]').length).toBeGreaterThan(0)
    // The unit's name stands in its row right above: the path's own heading is for a screen reader.
    expect(within(path).getByRole('heading', { level: 2, name: /^Unit \d+ · / }).className).toContain('sr-only')
    expect(path.querySelector('[data-path-solid]')!.textContent).toMatch(/^\d+ of \d+ types solid$/)
    expect(screen.getByRole('region', { name: 'Topics in this unit' })).toBeTruthy()
    expect(follows(card, tiles)).toBe(true)
    expect(follows(tiles, path)).toBe(true)
    // No filled action here either: the tiles are tinted, the stops are nodes.
    expect(primaryActions()).toEqual([])
  })

  it('the unit’s row opens the list of units, each with how much of it is solid; the one she chooses is remembered and its path shown', { timeout: PAGE_TIMEOUT }, () => {
    installPointer(true)
    renderHome('/c')
    fireEvent.click(document.querySelector<HTMLElement>('[data-unit-picker]')!)
    const picker = document.querySelector<HTMLElement>('[data-unit-picker]')!
    expect(picker.getAttribute('aria-label')).toMatch(/^Unit \d+: .+\. Change unit$/)
    const sheet = screen.getByRole('dialog', { name: `${PRECALC} units` })
    const units = within(within(sheet).getByRole('list', { name: `${PRECALC} units` })).getAllByRole('button')
    expect(units.length).toBeGreaterThan(3)
    expect(units.filter((b) => b.getAttribute('aria-pressed') === 'true')).toHaveLength(1)
    expect(units[0]!.textContent).toMatch(/^Unit 1\d+ of \d+ solid/)
    // Said in one sentence: the pieces stand side by side.
    expect(units[0]!.getAttribute('aria-label')).toMatch(/^Unit 1: .+, \d+ of \d+ types solid$/)
    fireEvent.click(units[1]!)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(useStore.getState().settings.unitByCourse?.precalc).toBe('unit2')
    expect(document.querySelector('[data-unit-picker]')!.textContent).toContain('Unit 2')
    expect(screen.getByRole('list', { name: 'Path through Unit 2' })).toBeTruthy()
  })

  it('the class’s row opens the same list of classes as the card on Home', { timeout: PAGE_TIMEOUT }, () => {
    installPointer(true)
    renderHome('/c')
    fireEvent.click(classButton(PRECALC))
    const sheet = screen.getByRole('dialog', { name: 'Which class?' })
    fireEvent.click(within(sheet).getByRole('button', { name: CHEM }))
    expect(useStore.getState().settings.courseId).toBe('chemistry')
    expect(classButton(CHEM)).toBeTruthy()
    expect(screen.getByRole('heading', { level: 1, name: 'Practice' })).toBeTruthy()
  })

  it('a link to a class and a unit opens Practice on that unit', { timeout: PAGE_TIMEOUT }, () => {
    installPointer(true)
    renderHome('/c/precalc/unit2')
    expect(screen.getByRole('heading', { level: 1, name: 'Practice' })).toBeTruthy()
    expect(document.querySelector('[data-unit-picker]')!.textContent).toContain('Unit 2')
    expect(screen.getByRole('list', { name: 'Path through Unit 2' })).toBeTruthy()
  })
})

describe('Home on a wide screen', () => {
  it('has today beside the class: one gold main action on the card, everything else quiet', { timeout: PAGE_TIMEOUT }, () => {
    seedSetAndOtherWork()
    renderHome()
    const title = screen.getByRole('heading', { level: 1, name: 'Math & Science Trainer' })
    expect(title.className).toContain('text-2xl')
    // The app's mark is on the rail, and the paragraph about the app is the welcome page's.
    expect(title.querySelector('[data-brand-mark]')).toBeNull()
    expect(screen.queryByText(/Practice that checks your work as you go/)).toBeNull()
    const today = document.querySelector<HTMLElement>('[data-home-column="today"]')!
    const start = within(today).getByRole('button', { name: 'Start a set' })
    expect(mainActions()).toEqual([start])
    expect(start.className.split(/\s+/)).toEqual(expect.arrayContaining(['bg-gold', 'text-navy', 'btn-chunky', 'min-h-14']))
    // The classes are buttons in the other column: the card names the one whose set its button starts.
    const hero = start.closest<HTMLElement>('[data-home-hero]')!
    expect(hero.querySelector('[data-hero-class]')!.textContent).toBe(PRECALC)
    expect(hero.querySelector('[data-class-switcher]')).toBeNull()
    // What she can pick up again is in the same column, outlined: nothing on the page is filled like a second main action.
    const resume = [screen.getByRole('link', { name: 'Continue' }), screen.getByRole('link', { name: 'Resume your set · 2 of 3' })]
    for (const link of resume) expect(today.contains(link)).toBe(true)
    expect(primaryActions()).toEqual([])
    // The class's column: the classes as tiles, the unit as one row, two tiles, the path, the topics.
    const column = document.querySelector<HTMLElement>('[data-home-column="class"]')!
    const classes = within(within(column).getByRole('group', { name: 'Classes' })).getAllByRole('button')
    expect(classes.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent)).toEqual([PRECALC])
    expect(column.querySelector('[data-class-switcher]')).toBeNull()
    expect(column.querySelector('[data-unit-picker]')!.getAttribute('aria-haspopup')).toBe('dialog')
    const tiles = column.querySelector<HTMLElement>('[data-class-actions]')!
    expect(within(tiles).getByRole('button', { name: /^Practice weak spots/ })).toBeTruthy()
    expect(column.querySelectorAll('[data-path-stop]').length).toBeGreaterThan(0)
    expect(within(column).getByRole('region', { name: 'Topics in this unit' })).toBeTruthy()
  })

  it('the unit’s row opens the list of units as a dialog; the one she chooses is remembered and its path shown', { timeout: PAGE_TIMEOUT }, () => {
    renderHome('/c/precalc/unit1')
    const row = () => document.querySelector<HTMLElement>('[data-unit-picker]')!
    expect(row().getAttribute('aria-label')).toMatch(/^Unit 1: .+\. Change unit$/)
    fireEvent.click(row())
    const list = screen.getByRole('dialog', { name: `${PRECALC} units` })
    expect(list.closest('[data-sheet]')!.getAttribute('data-sheet')).toBe('dialog')
    const units = within(within(list).getByRole('list', { name: `${PRECALC} units` })).getAllByRole('button')
    expect(units.filter((b) => b.getAttribute('aria-pressed') === 'true')).toHaveLength(1)
    expect(units[0]!.getAttribute('aria-label')).toMatch(/^Unit 1: .+, \d+ of \d+ types solid$/)
    fireEvent.click(units[1]!)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(useStore.getState().settings.unitByCourse?.precalc).toBe('unit2')
    expect(row().getAttribute('aria-label')).toMatch(/^Unit 2: /)
    expect(screen.getByRole('list', { name: 'Path through Unit 2' })).toBeTruthy()
  })

  it('the exam class has its own page beside today: the card has no button of its own, and none at all with rewards off', { timeout: PAGE_TIMEOUT }, async () => {
    setSatGateForTests(true)
    try {
      renderHome('/c/sat')
      // The exam's page loads by itself: wait until it is there.
      await waitFor(() => expect(screen.queryByText(/Getting the practice questions/)).toBeNull(), { timeout: 20000 })
      const today = document.querySelector<HTMLElement>('[data-home-column="today"]')!
      expect(within(today).queryByRole('button', { name: 'Start a set' })).toBeNull()
      expect(today.querySelector('[data-home-hero]')).toBeNull()
      expect(document.querySelector('[data-unit-picker]')).toBeNull()
      expect(document.querySelector('[data-class-actions]')).toBeNull()
    } finally {
      setSatGateForTests(null)
    }
  })
})
