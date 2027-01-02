// @vitest-environment jsdom
/**
 * The first run on the live site: a new student gets the picker and starts at the first unit; a student who was here
 * before finds Home exactly as she left it (session/firstRun.ts).
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { questInputOf } from '@/components/quests/useQuests'
import { getCourse, unitsWithModules } from '@/content'
import { classTypes } from '@/session/buildSet'
import { defaultUnit, FIRST_UNIT_SINCE, isNewStudent, startsAtFirstUnit } from '@/session/firstRun'
import { returningStudent } from '@/session/firstRunTesting'
import { questSpecs } from '@/session/quests'
import { addDays, emptyWeeklySkill, resetStoreForTests, useStore, type Ev } from '@/store'
import { Home } from './Home'

const WELCOME = { level: 1, name: 'Welcome to Math & Science Trainer' }
const SLOW = { timeout: 120_000 }
const DAY = 86_400_000

beforeEach(() => resetStoreForTests())

function renderHome() {
  return render(
    <MemoryRouter>
      <Home />
    </MemoryRouter>,
  )
}

/** The unit Home shows for a class: what the unit's row says ("Chapter 2: Matter and change"), the class's tile pressed. */
function unitShown(course: string): string {
  expect(screen.getByRole('button', { name: getCourse(course)!.title, pressed: true })).toBeTruthy()
  return (document.querySelector('[data-unit-picker]')!.getAttribute('aria-label') ?? '').replace(/\. Change unit$/, '')
}

const old: Ev = { t: 'drill_answer', at: FIRST_UNIT_SINCE - 30 * DAY, skill: 'powers-roots', correct: true, kind: 'legal' }

describe('a new student on the live site', () => {
  it('chooses a class and "the beginning", and Home opens on the first unit', SLOW, () => {
    renderHome()
    expect(screen.getByRole('heading', WELCOME)).toBeTruthy()
    // Every class, chemistry included. The SAT is one class with both sections.
    expect(screen.getByRole('button', { name: /^Chemistry/ })).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /^SAT/ }).map((b) => b.textContent)).toEqual([expect.stringMatching(/^SAT Prep/)])
    expect((screen.getByRole('radio', { name: /TI-84/ }) as HTMLInputElement).checked).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: /^Chemistry/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Not sure? Start at the beginning' }))
    expect(unitShown('chemistry')).toMatch(/^Chapter 2: /)
    // Another class she never opened starts at its beginning too.
    fireEvent.click(screen.getByRole('button', { name: 'Honors Geometry' }))
    expect(unitShown('geometry')).toMatch(/^Unit 1: /)
  })

  it('SAT Prep asks for no unit and opens its practice', SLOW, async () => {
    renderHome()
    fireEvent.click(screen.getByRole('button', { name: /^SAT Prep/ }))
    expect(screen.queryByRole('heading', { name: 'Which unit is your class on?' })).toBeNull()
    expect(useStore.getState().settings.courseId).toBe('sat')
    expect(await screen.findByRole('heading', { name: 'Quick 10' }, { timeout: 60_000 })).toBeTruthy()
  })
})

describe('a student who was here before', () => {
  it('keeps the class and the unit she chose', SLOW, () => {
    returningStudent()
    useStore.getState().setSettings({ courseId: 'geometry', unitByCourse: { geometry: 'g4' } })
    renderHome()
    expect(screen.queryByRole('heading', WELCOME)).toBeNull()
    expect(screen.getByRole('button', { name: 'Honors Geometry', pressed: true })).toBeTruthy()
    expect(unitShown('geometry')).toMatch(/^Unit 4: /)
  })

  it('with work but nothing chosen, still opens where it always did', SLOW, () => {
    returningStudent()
    useStore.setState({ events: [old] })
    renderHome()
    expect(screen.queryByRole('heading', WELCOME)).toBeNull()
    expect(unitShown('precalc')).toMatch(/^Unit 7: /)
  })
})

describe('the path quest', () => {
  /** The units of a class the path quest points to, over a month of days before any work. */
  function questUnits(course: string): string[] {
    const types = classTypes(getCourse(course)!)
    const input = questInputOf(useStore.getState(), [])
    const units = Array.from({ length: 28 }, (_, i) => questSpecs(addDays('2027-01-01', i), input))
      .flat()
      .filter((q) => q.kind === 'pathStop')
      .map((q) => types.find((t) => t.templateId === q.skill)!.unitId)
    return [...new Set(units)]
  }

  it.each(['precalc', 'geometry', 'chemistry'])('is in the unit Home shows when none was chosen: %s, a new record and an old one', SLOW, (id) => {
    const course = getCourse(id)!
    const ready = unitsWithModules(course)
    for (const [who, createdAt, expected] of [
      ['new', new Date(FIRST_UNIT_SINCE + DAY).toISOString(), ready[0]!],
      ['old', '2026-09-15T12:00:00.000Z', defaultUnit(course, false)],
    ] as const) {
      useStore.setState((s) => ({ meta: { ...s.meta, createdAt } }))
      useStore.getState().setSettings({ courseId: id })
      const page = renderHome()
      expect(unitShown(id), who).toContain(expected.title)
      expect(questUnits(id), who).toEqual([expected.id])
      page.unmount()
    }
  })
})

describe('who is new', () => {
  const state = () => useStore.getState()

  it('anything chosen or done counts, also when the events were folded away after a long break', () => {
    expect(isNewStudent(state())).toBe(true)
    // Choosing a calculator is not a history.
    state().setSettings({ calculator: 'nspire' })
    expect(isNewStudent(state())).toBe(true)
    const with_ = (patch: object) => isNewStudent({ ...state(), ...patch })
    expect(with_({ events: [old] })).toBe(false)
    expect(with_({ weekly: { '2026-W30': { 'ineq.linear': { ...emptyWeeklySkill(), done: 2 } } } })).toBe(false)
    expect(with_({ streak: { lastDay: '2026-08-01', count: 3 } })).toBe(false)
    expect(with_({ settings: { ...state().settings, courseId: 'precalc' } })).toBe(false)
    expect(with_({ settings: { ...state().settings, unitByCourse: { precalc: 'unit2' } } })).toBe(false)
  })

  it('a device from before the rule with nothing chosen and nothing done gets the picker too', SLOW, () => {
    // Somebody who only looked in, or a parent who only reads the tutor's log: there is no work or place to keep.
    useStore.setState((s) => ({ meta: { ...s.meta, createdAt: '2026-10-01T12:00:00.000Z' } }))
    state().setSettings({ calculator: 'nspire', testMode: true })
    renderHome()
    expect(screen.getByRole('heading', WELCOME)).toBeTruthy()
    expect(state().settings).toMatchObject({ calculator: 'nspire', testMode: true })
  })

  it('the first-unit rule is for records begun after it, never for older work', () => {
    const meta = (createdAt: string) => ({ ...state().meta, createdAt })
    const after = new Date(FIRST_UNIT_SINCE + DAY).toISOString()
    expect(startsAtFirstUnit({ meta: meta(after), events: [] })).toBe(true)
    expect(startsAtFirstUnit({ meta: meta(new Date(FIRST_UNIT_SINCE - DAY).toISOString()), events: [] })).toBe(false)
    // A backup from the old device, imported on a new one.
    expect(startsAtFirstUnit({ meta: meta(after), events: [old] })).toBe(false)
    expect(startsAtFirstUnit({ meta: meta('not a date'), events: [] })).toBe(false)
  })
})
