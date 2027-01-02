// @vitest-environment jsdom
/**
 * The store app's first run: which calculator, which class, then which unit; Home opens on the choice. The live site's
 * is WelcomeFamily.test.tsx.
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getCourse, unitsWithModules } from '@/content'
import { CALC_LABEL } from '@/shared/types'
import { resetStoreForTests, useStore } from '@/store'
import { Home } from './Home'
import { courseBlurb } from './Welcome'

vi.mock('@/edition', () => ({
  EDITION: 'store',
  STORE: true,
}))

beforeEach(resetStoreForTests)

function renderHome(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <main id="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/c/:courseId" element={<Home />} />
        </Routes>
      </main>
    </MemoryRouter>,
  )
}

describe('the store app’s first run', () => {
  it('asks for the calculator and the class, then the unit, and Home opens on that choice', { timeout: 120_000 }, () => {
    renderHome()
    expect(screen.getByRole('heading', { level: 1, name: 'Welcome to High School Helper' })).toBeTruthy()
    // No focus is taken on the first load.
    expect(document.activeElement).toBe(document.body)
    // A calculator alone does not end the picker.
    fireEvent.click(screen.getByRole('radio', { name: CALC_LABEL.nspire }))
    fireEvent.click(screen.getByRole('button', { name: /^Geometry/ }))
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: 'Which unit is your class on?' }))
    const geometry = getCourse('geometry')!
    const third = unitsWithModules(geometry)[2]!
    fireEvent.click(screen.getByRole('button', { name: `${third.label}: ${third.title}` }))
    const settings = useStore.getState().settings
    expect(settings.courseId).toBe('geometry')
    expect(settings.unitByCourse?.geometry).toBe(third.id)
    expect(settings.calculator).toBe('nspire')
    // Home itself now, on that class, with focus on its heading.
    expect(screen.queryByRole('heading', { name: 'Welcome to High School Helper' })).toBeNull()
    expect(screen.getByRole('button', { name: /Start a set/ })).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: 'High School Helper' }))
  })

  it('offers every class; the exam practice asks for no unit and opens at once', { timeout: 120_000 }, async () => {
    renderHome()
    // Each class: its picture (decoration), its name, and two lines of what it covers.
    const classes = screen.getAllByRole('listitem').map((li) => li.querySelector('span.text-lg')!.textContent)
    for (const li of screen.getAllByRole('listitem')) expect(li.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true')
    expect(classes).toEqual(['Precalculus', 'Chemistry', 'Geometry', 'College Exam Prep'])
    const exam = screen.getByRole('button', { name: /^College Exam Prep/ })
    expect(exam.textContent).toMatch(/Math, and Reading and Writing: .*practice tests/)
    fireEvent.click(exam)

    expect(useStore.getState().settings.courseId).toBe('sat')
    expect(screen.queryByRole('heading', { name: 'Welcome to High School Helper' })).toBeNull()
    expect(screen.getByRole('button', { name: 'College Exam Prep', pressed: true })).toBeTruthy()
    expect(await screen.findByRole('heading', { name: 'Quick 10' }, { timeout: 60_000 })).toBeTruthy()
  })

  it('Back returns to the classes; "Not sure?" starts at the first unit', { timeout: 120_000 }, () => {
    renderHome()
    fireEvent.click(screen.getByRole('button', { name: /^Precalculus/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Welcome to High School Helper' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /^Precalculus/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Not sure? Start at the beginning' }))
    const precalc = getCourse('precalc')!
    expect(useStore.getState().settings.unitByCourse?.precalc).toBe(unitsWithModules(precalc)[0]!.id)
  })

  it('never shows once she has chosen a class, done anything, or followed a class link', { timeout: 120_000 }, () => {
    useStore.getState().setSettings({ courseId: 'precalc' })
    const a = renderHome()
    expect(screen.queryByRole('heading', { name: 'Welcome to High School Helper' })).toBeNull()
    a.unmount()
    resetStoreForTests()
    useStore.setState({ events: [{ t: 'drill_answer', at: Date.now(), skill: 'f', correct: true, kind: 'legal' }] })
    const b = renderHome()
    expect(screen.queryByRole('heading', { name: 'Welcome to High School Helper' })).toBeNull()
    b.unmount()
    resetStoreForTests()
    renderHome('/c/geometry')
    expect(screen.queryByRole('heading', { name: 'Welcome to High School Helper' })).toBeNull()
  })

  it('says what each class covers, from its units', () => {
    const blurb = courseBlurb(getCourse('precalc')!)
    expect(blurb.startsWith('Functions and their graphs, ')).toBe(true)
    expect(courseBlurb(getCourse('chemistry')!)).toMatch(/^[A-Z][^A-Z]+, /)
    // The practice has both sections, though the class's own units are math alone.
    expect(courseBlurb(getCourse('sat')!)).toMatch(/Reading and Writing/)
  })
})
