// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getCourse, modulesInUnit, shownUnits, type CourseDef, type UnitDef } from '@/content'
import { setSatGateForTests } from '@/content/sat/gate'
import { defaultUnit } from '@/session/firstRun'
import { returningStudent } from '@/session/firstRunTesting'
import { resetStoreForTests, STORAGE_KEYS, useStore, type Ev } from '@/store'
import { Home } from './Home'

function PathProbe() {
  const { pathname } = useLocation()
  return <p data-testid="path">{pathname}</p>
}

function renderHome(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <PathProbe />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/c/:courseId" element={<Home />} />
        <Route path="/c/:courseId/:unitId" element={<Home />} />
      </Routes>
    </MemoryRouter>,
  )
}

/** The selected unit's modules: "Topics in this unit" under the path (the path replaced the grid of module cards). */
function moduleList(): HTMLElement | null {
  return screen.queryByRole('region', { name: 'Topics in this unit' })
}

function moduleTitles(): string[] {
  const list = moduleList()
  return list ? within(list).getAllByRole('link').map((link) => link.getAttribute('aria-label') ?? '') : []
}

/** Where each module's link goes (each module page keeps its rule cards and every type). */
function moduleLinks(): string[] {
  const list = moduleList()
  return list ? within(list).getAllByRole('link').map((link) => link.getAttribute('href') ?? '') : []
}

/** The path's signposts: one per module with problem types (the properties drill has none), in the path's order. */
function signposts(): string[] {
  return screen.queryAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)
}

const precalc = getCourse('precalc')!
const chemistry = getCourse('chemistry')!
const geometry = getCourse('geometry')!

/** Where a returning student with no unit chosen lands in a class (session/firstRun.ts, which has its own tests). */
function landing(course: CourseDef): UnitDef {
  return defaultUnit(course, false)
}

function titlesOf(unit: UnitDef): string[] {
  return modulesInUnit(unit).map((module) => module.title)
}

/** The unit's row in the class column: it names the unit Home shows, and a click opens the list of units (a dialog in this layout). */
const unitRow = () => document.querySelector<HTMLElement>('[data-unit-picker]')!

/** The row, once it shows the unit whose name matches ("Unit 3: Title. Change unit"). */
function shownUnit(name: RegExp): HTMLElement {
  expect(unitRow().getAttribute('aria-label')).toMatch(name)
  return unitRow()
}

/** Opens the list of units and returns its rows, one button per unit, the shown one pressed. */
function unitRows(): HTMLElement[] {
  fireEvent.click(unitRow())
  return within(within(screen.getByRole('dialog')).getByRole('list')).getAllByRole('button')
}

const closeUnits = () => fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }))

/** Chooses a unit from the list. */
function chooseUnit(name: RegExp) {
  fireEvent.click(unitRows().find((row) => name.test(row.getAttribute('aria-label')!))!)
  expect(screen.queryByRole('dialog')).toBeNull()
}

/** The tile of the unit's mixed review, where the unit has one. */
const reviewTile = () => document.querySelector<HTMLElement>('[data-unit-review]')

/** The landing unit is the one the row shows. */
function expectLanding(course: CourseDef) {
  const unit = landing(course)
  expect(unitRow().getAttribute('aria-label')).toBe(`${unit.label}: ${unit.title}. Change unit`)
  expect(moduleTitles()).toEqual(titlesOf(unit))
}

const unit1Titles = modulesInUnit(precalc.units[0]!).map((module) => module.title)
const unit2Titles = modulesInUnit(precalc.units[1]!).map((module) => module.title)
const ch7Titles = ['Ions and ionic compounds', 'Molecular compounds, acids, and hydrates']
const ch8Titles = ['Ionic and metallic bonding']
const ch9Titles = ['Covalent bonding']
const ch10Titles = ['The mole: particles, mass and gas volume', 'Percent composition and formulas']
const ch11Titles = ['Chemical reactions']
const unit3Titles = modulesInUnit(precalc.units[2]!).map((module) => module.title)
const unit4Titles = modulesInUnit(precalc.units[3]!).map((module) => module.title)
const precalcUnit5Titles = modulesInUnit(precalc.units[4]!).map((module) => module.title)
const precalcUnit6Titles = modulesInUnit(precalc.units[5]!).map((module) => module.title)
const precalcUnit7Titles = modulesInUnit(precalc.units[6]!).map((module) => module.title)
const unit5Titles = ['Parallelograms', 'Rectangles, rhombuses, and squares', 'Trapezoids, kites, and midsegments', 'Longer proofs and quadrilaterals']
const unit6Titles = ['Ratio, proportion and similar polygons', 'Similar triangles', 'Proportional parts', 'Proofs with similar triangles']
const unit7Titles = [
  'Similarity in right triangles',
  'The Pythagorean Theorem and its converse',
  'Special right triangles',
  'The tangent, sine and cosine ratios',
  'Angles of elevation and depression',
]
const unit8Titles = ['Tangents, arcs and chords', 'Inscribed and other angles', 'Segment lengths and circle equations', 'Loci and constructions']
const unit9Titles = ['Areas of polygons', 'Circles: circumference, area, arcs and sectors', 'Area ratios, shaded regions and probability']
const unit10Titles = ['Prisms and pyramids', 'Cylinders, cones and spheres', 'Composite and similar solids']
const unit11Titles = ['Coordinate geometry', 'Coordinate proofs']
const unit12Titles = ['Transformations in the plane', 'Symmetry and combined motions']

function done(at: number, moduleId: string, skill: string): Ev {
  return {
    t: 'problem_done',
    at,
    attemptId: `a${at}`,
    skill,
    moduleId,
    steps: 1,
    firstTryRate: 1,
    hints: 0,
    revealed: 0,
    finalCorrect: true,
    mode: 'normal',
    secs: 1,
  }
}

beforeEach(() => {
  // The old SAT sets, as they are until the new practice is live (pages/sat/Sat.test.tsx has what comes after).
  setSatGateForTests(false)
  resetStoreForTests()
  returningStudent()
  localStorage.removeItem('pct.review.unit1')
  localStorage.removeItem('pct.review.sat')
})

describe('Home: classes and units', () => {
  it('shows one button per ready class (including SAT Math Prep), none behind a scroll bar; the units are one row that opens their list', () => {
    renderHome()
    expect(screen.getByRole('heading', { level: 1, name: 'Math & Science Trainer' })).toBeTruthy()
    const tabs = within(screen.getByRole('group', { name: 'Classes' })).getAllByRole('button')
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      'Honors Precalculus',
      'Chemistry',
      'Honors Geometry',
      'SAT Math Prep',
      'SAT Reading & Writing',
    ])
    expect(screen.queryByRole('button', { name: 'Geometry' })).toBeNull()
    // The classes are tiles in a container: two by two on a narrow column, all in one row on a wide one. Nothing
    // scrolls sideways, so no class hides behind a scroll bar (review 2026-10-26).
    const tablist = screen.getByRole('group', { name: 'Classes' })
    expect(tablist.closest('.\\@container')).toBeTruthy()
    expect(tablist.className).toMatch(/grid-cols-2/)
    expect(tablist.className).not.toMatch(/overflow-x-auto/)
    for (const tab of tabs) expect(tab.className).toMatch(/min-h-12/)
    // The units are one row that opens their list, each with how much of it is solid: no row of buttons to scroll.
    expect(screen.queryByRole('group', { name: 'Honors Precalculus units' })).toBeNull()
    expect(unitRow().getAttribute('aria-haspopup')).toBe('dialog')
    const rows = unitRows()
    expect(rows).toHaveLength(shownUnits(precalc).length)
    expect(rows.filter((row) => row.getAttribute('aria-pressed') === 'true')).toHaveLength(1)
    expect(screen.getByRole('dialog', { name: 'Honors Precalculus units' })).toBeTruthy()
  })

  it('has a toggle button per class, all in the Tab order; choosing one shows its last unit to a returning student', () => {
    renderHome()
    const classes = screen.getByRole('group', { name: 'Classes' })
    const button = (name: string) => within(classes).getByRole('button', { name })
    expect(screen.queryByRole('tablist')).toBeNull()
    expect(button('Honors Precalculus').getAttribute('aria-pressed')).toBe('true')
    expect(moduleTitles()).toEqual(precalcUnit7Titles)

    fireEvent.click(button('Chemistry'))
    expect(button('Chemistry').getAttribute('aria-pressed')).toBe('true')
    expect(within(classes).getAllByRole('button', { pressed: true })).toHaveLength(1)
    expect(moduleTitles()).toEqual(ch11Titles)

    fireEvent.click(button('Honors Geometry'))
    expect(moduleTitles()).toEqual(unit12Titles)

    fireEvent.click(button('SAT Reading & Writing'))
    expect(button('SAT Reading & Writing').getAttribute('aria-pressed')).toBe('true')
    expect(reviewTile()?.textContent ?? '').not.toMatch(/^Unit 1 review/)
    for (const b of within(classes).getAllByRole('button')) expect(b.tabIndex).toBe(0)
  })

  it('opens each class on its first unit for a student who began after that rule', () => {
    resetStoreForTests()
    useStore.getState().setSettings({ courseId: 'precalc' })
    renderHome()
    expect(moduleTitles()).toEqual(unit1Titles)
    fireEvent.click(screen.getByRole('button', { name: 'Honors Geometry' }))
    expect(moduleTitles()).toEqual(['Segments, midpoints and distance', 'Angles and angle pairs'])
    expect(useStore.getState().settings.unitByCourse?.geometry).toBe('g1')
  })

  it('links to the About page at its foot, and nowhere to the Sandbox', () => {
    renderHome()
    expect(screen.getByRole('link', { name: /^About this app/ }).getAttribute('href')).toBe('/about')
    expect(document.querySelector('a[href="/sandbox"]')).toBeNull()
  })

  it('shows keyboard focus on the SAT set sizes', () => {
    renderHome('/c/sat')
    for (const n of ['8', '12', '22']) {
      expect(screen.getByRole('radio', { name: n }).closest('label')!.className).toContain('has-[:focus-visible]:outline-gold')
    }
  })

  it('shows Honors Geometry Units 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, and 12', () => {
    renderHome('/c/geometry')
    expect(screen.getByRole('button', { name: 'Honors Geometry', pressed: true })).toBeTruthy()
    expectLanding(geometry)
    const titles = [
      'Tools of geometry',
      'Reasoning and proof',
      'Parallel and perpendicular lines',
      'Triangles',
      'Quadrilaterals',
      'Similarity',
      'Right triangles',
      'Circles',
      'Areas of plane figures',
      'Surface area and volume',
      'Coordinate geometry',
      'Transformations',
    ]
    const rows = unitRows()
    expect(rows.map((row) => row.getAttribute('aria-label')!.replace(/, \d+ of \d+ types? solid$/, ''))).toEqual(titles.map((title, i) => `Unit ${i + 1}: ${title}`))
    for (const row of rows) expect(row.textContent).not.toMatch(/Coming soon/)
    expect(rows.filter((row) => row.getAttribute('aria-pressed') === 'true')).toHaveLength(1)
    for (const n of [8, 9, 10]) expect(rows[n]!.getAttribute('aria-pressed')).toBe('false')
    closeUnits()
    expect(screen.queryByText(/Nothing to practice here yet/)).toBeNull()
    chooseUnit(/Unit 1\b/)
    expect(moduleTitles()).toEqual(['Segments, midpoints and distance', 'Angles and angle pairs'])
    chooseUnit(/Unit 2\b/)
    expect(moduleTitles()).toEqual(['Conditionals and logic', 'Properties and proofs'])
    chooseUnit(/Unit 3\b/)
    expect(moduleTitles()).toEqual(['Parallel lines and transversals', 'Angles of triangles and polygons'])
    chooseUnit(/Unit 4\b/)
    expect(moduleTitles()).toEqual(['Congruent triangles', 'Isosceles and equilateral triangles', 'Proving triangles congruent', 'Medians, altitudes and centers', 'Inequalities in triangles'])
    chooseUnit(/Unit 5\b/)
    expect(moduleTitles()).toEqual(unit5Titles)
    chooseUnit(/Unit 6\b/)
    expect(moduleTitles()).toEqual(unit6Titles)
    chooseUnit(/Unit 7\b/)
    expect(moduleTitles()).toEqual(unit7Titles)
    chooseUnit(/Unit 8\b/)
    expect(moduleTitles()).toEqual(unit8Titles)
    chooseUnit(/Unit 9\b/)
    expect(moduleTitles()).toEqual(unit9Titles)
    chooseUnit(/Unit 10\b/)
    expect(moduleTitles()).toEqual(unit10Titles)
    chooseUnit(/Unit 11\b/)
    expect(moduleTitles()).toEqual(unit11Titles)
    chooseUnit(/Unit 12\b/)
    expect(moduleTitles()).toEqual(unit12Titles)
  })

  it('shows only the selected unit, with the Unit 1 review tile on precalc Unit 1 only', () => {
    renderHome()
    // A returning student with no unit chosen lands on the last one she knew (Unit 7). Unit 1 is one press away.
    expectLanding(precalc)
    expect(moduleTitles()).toEqual(precalcUnit7Titles)
    expect(moduleTitles()[0]).toBe('Laws of sines and cosines')
    expect(shownUnit(/Unit 7/).textContent).toMatch(/Applications of trigonometry/)
    chooseUnit(/Unit 6/)
    expect(moduleTitles()).toEqual(precalcUnit6Titles)
    expect(moduleTitles()).toEqual(['Fundamental trig identities', 'Sum, difference, double and half angles', 'Solving trigonometric equations'])
    expect(signposts()).toEqual(precalcUnit6Titles)
    expect(shownUnit(/Unit 6/).textContent).toMatch(/Analytic trigonometry/)
    chooseUnit(/Unit 5/)
    expect(moduleTitles()).toEqual(precalcUnit5Titles)
    expect(moduleTitles()).toEqual(['Graphs of sine and cosine', 'Graphs of tangent, cotangent, secant and cosecant', 'Inverse trigonometric functions'])
    expect(signposts()).toEqual(precalcUnit5Titles)
    expect(shownUnit(/Unit 5/).textContent).toMatch(/Graphs of the trigonometric functions/)
    chooseUnit(/Unit 4/)
    expect(moduleTitles()).toEqual(unit4Titles)
    expect(moduleTitles()).toEqual(['Angles and radian measure', 'Right triangle trigonometry', 'The unit circle and trig functions of any angle'])
    expect(shownUnit(/Unit 4/).textContent).toMatch(/Trigonometric functions/)
    expect(reviewTile()?.textContent ?? '').not.toMatch(/^Unit 1 review/)
    chooseUnit(/Unit 1\b/)
    expect(moduleTitles()).toEqual(unit1Titles)
    expect(moduleTitles().at(-1)).toBe('Difference quotient')
    expect(moduleTitles().indexOf('Domain and range')).toBe(moduleTitles().indexOf('Reading a graph') + 1)
    // The path signposts every module with problem types, in the same order; the drill is in the list only.
    expect(signposts()).toEqual(unit1Titles.filter((title) => title !== 'Properties drill'))
    expect(moduleTitles()).toContain('Properties drill')
    // The review's tile comes before the path (its first signpost) and the module list.
    const review = reviewTile()!
    expect(review.textContent).toMatch(/^Unit 1 review/)
    const firstModule = screen.getAllByRole('heading', { level: 3 })[0]!
    expect(review.compareDocumentPosition(firstModule) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(review.compareDocumentPosition(moduleList()!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(review.getAttribute('href')).toBe('/review/unit1')

    fireEvent.click(screen.getByRole('button', { name: 'Chemistry' }))
    expect(reviewTile()?.textContent ?? '').not.toMatch(/^Unit 1 review/)
    expect(screen.queryByRole('heading', { name: 'Difference quotient' })).toBeNull()
    expectLanding(chemistry)
    chooseUnit(/Chapter 11/)
    expect(moduleTitles()).toEqual(ch11Titles)
    expect(signposts()).toEqual(ch11Titles)
    expect(moduleLinks()).toEqual(['/m/reactions'])

    chooseUnit(/Chapter 10/)
    expect(moduleTitles()).toEqual(ch10Titles)
    expect(signposts()).toEqual(ch10Titles)
    expect(moduleLinks()).toEqual(['/m/moles', '/m/chemFormulas'])

    chooseUnit(/Chapter 9/)
    expect(moduleTitles()).toEqual(ch9Titles)
    expect(signposts()).toEqual(ch9Titles)
    expect(moduleLinks()).toEqual(['/m/covalentBonding'])

    chooseUnit(/Chapter 8/)
    expect(moduleTitles()).toEqual(ch8Titles)
    expect(signposts()).toEqual(ch8Titles)
    expect(moduleLinks()).toEqual(['/m/ionicBonding'])

    chooseUnit(/Chapter 7/)
    expect(moduleTitles()).toEqual(ch7Titles)
    expect(moduleLinks()).toEqual(['/m/ionicNames', '/m/molecularAcids'])

    chooseUnit(/Chapter 6/)
    expect(moduleTitles()).toEqual(['The periodic table'])
    expect(moduleLinks()).toEqual(['/m/periodic'])

    chooseUnit(/Chapter 3/)
    expect(moduleTitles()).toEqual(['Significant figures', 'Units, density and temperature'])
    expect(moduleLinks()).toEqual(['/m/sigFigs', '/m/unitConversion'])
    expect(reviewTile()?.textContent ?? '').not.toMatch(/^Unit 1 review/)

    chooseUnit(/Chapter 4/)
    expect(moduleTitles()).toEqual(['Atomic structure'])
    expect(moduleLinks()).toEqual(['/m/atoms'])

    fireEvent.click(screen.getByRole('button', { name: 'Honors Precalculus' }))
    // Unit 2 has modules now (completing the square first), so it is no longer "coming soon".
    chooseUnit(/Unit 2/)
    expect(moduleTitles()).toEqual(unit2Titles)
    expect(moduleTitles()).toContain('Completing the square')
    expect(screen.queryByText('Nothing to practice here yet: this unit is being built.')).toBeNull()
    expect(moduleLinks()).toContain('/m/quadratics')
    // The factoring review comes first in Unit 2, before completing the square.
    expect(moduleLinks()[0]).toBe('/m/factoring')
    expect(moduleTitles()[0]).toBe('Factoring polynomials')
    expect(reviewTile()?.textContent ?? '').not.toMatch(/^Unit 1 review/)
    expect(screen.queryByRole('heading', { name: 'Difference quotient' })).toBeNull()
    expect(shownUnit(/Unit 2/).textContent).not.toMatch(/Coming soon/)

    chooseUnit(/Unit 3/)
    expect(moduleTitles()).toEqual(unit3Titles)
    expect(moduleTitles()).toEqual([
      'Logarithms and exponential form',
      'Properties of logarithms',
      'Exponential and logarithmic equations',
      'Graphs of exponential and logarithmic functions',
      'Exponential growth and decay',
    ])
    expect(signposts()).toEqual(unit3Titles)
    expect(moduleLinks()).toContain('/m/logForms')
    expect(shownUnit(/Unit 3/).textContent).not.toMatch(/Coming soon/)
    expect(reviewTile()?.textContent ?? '').not.toMatch(/^Unit 1 review/)
  })

  it('keeps the choice in the store across a remount and a reload of saved settings', async () => {
    const first = renderHome()
    fireEvent.click(screen.getByRole('button', { name: 'Chemistry' }))
    chooseUnit(/Chapter 4/)
    expect(useStore.getState().settings.courseId).toBe('chemistry')
    expect(useStore.getState().settings.unitByCourse).toEqual({ chemistry: 'ch4' })
    first.unmount()

    const second = renderHome()
    expect(screen.getByRole('button', { name: 'Chemistry', pressed: true })).toBeTruthy()
    expect(shownUnit(/Chapter 4/)).toBeTruthy()
    expect(moduleTitles()).toEqual(['Atomic structure'])
    const saved = localStorage.getItem(STORAGE_KEYS.settings)
    expect(saved).toMatch(/"courseId":"chemistry"/)
    expect(saved).toMatch(/"ch4"/)
    second.unmount()

    resetStoreForTests()
    localStorage.setItem(STORAGE_KEYS.settings, saved!)
    await useStore.persist.rehydrate()
    renderHome()
    expect(screen.getByRole('button', { name: 'Chemistry', pressed: true })).toBeTruthy()
    expect(shownUnit(/Chapter 4/)).toBeTruthy()
    expect(moduleTitles()).toEqual(['Atomic structure'])
    expect(useStore.getState().settings.calculator).toBe('ti84')
  })

  it('opens on the class of the latest event, and for an older record on the unit that class always opened on', () => {
    useStore.setState({
      events: [
        done(1, 'inequalities', 'ineq.linear'),
        done(2, 'sigFigs', 'sf.mixed'),
        { t: 'drill_answer', at: 3, skill: 'powers-roots', correct: true, kind: 'legal' },
      ],
    })
    renderHome()
    expect(screen.getByRole('button', { name: 'Chemistry', pressed: true })).toBeTruthy()
    expectLanding(chemistry)
    // The computed default is not written until she picks a class or opens a real deep link.
    expect(useStore.getState().settings.courseId).toBeUndefined()
  })

  it('breaks a tie by the later event, and ignores an event that belongs to no class', () => {
    useStore.setState({
      events: [done(5, 'sigFigs', 'sf.count'), done(5, 'inequalities', 'ineq.linear')],
    })
    renderHome()
    expect(screen.getByRole('button', { name: 'Honors Precalculus', pressed: true })).toBeTruthy()
  })

  it('opens /c/chemistry/ch5 on that class and unit, and an unknown id falls back', () => {
    const linked = renderHome('/c/chemistry/ch5')
    expect(screen.getByRole('button', { name: 'Chemistry', pressed: true })).toBeTruthy()
    expect(shownUnit(/Chapter 5/)).toBeTruthy()
    expect(moduleTitles()).toEqual(['Electrons and light', 'Quantum numbers and orbitals'])
    expect(reviewTile()?.textContent ?? '').not.toMatch(/^Unit 1 review/)
    expect(useStore.getState().settings.courseId).toBe('chemistry')
    expect(useStore.getState().settings.unitByCourse?.chemistry).toBe('ch5')
    linked.unmount()

    resetStoreForTests()
    returningStudent()
    const unknown = renderHome('/c/not-a-class/nope')
    expect(screen.getByRole('heading', { level: 1, name: 'Math & Science Trainer' })).toBeTruthy()
    expect(screen.queryByText(/not found/i)).toBeNull()
    expect(screen.getByRole('button', { name: 'Honors Precalculus', pressed: true })).toBeTruthy()
    expect(useStore.getState().settings.courseId).toBeUndefined()
    unknown.unmount()

    resetStoreForTests()
    returningStudent()
    renderHome('/c/chemistry/missing')
    expect(screen.getByRole('button', { name: 'Chemistry', pressed: true })).toBeTruthy()
    expectLanding(chemistry)
    expect(useStore.getState().settings.unitByCourse?.chemistry).toBe(landing(chemistry).id)
  })

  it('keeps Continue above the tabs, weak spots under them, and draws weak spots only from the selected class', () => {
    useStore.getState().startAttempt({
      problemId: 'inequalities/ineq.linear@1/abc',
      moduleId: 'inequalities',
      templateId: 'ineq.linear',
      skill: 'ineq.linear',
      seed: 'abc',
      difficulty: '',
      genVersion: 1,
    })
    renderHome()
    const continueLink = screen.getByRole('link', { name: 'Continue' })
    const tablist = screen.getByRole('group', { name: 'Classes' })
    expect(continueLink.compareDocumentPosition(tablist) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(continueLink.getAttribute('href')).toBe('/p/inequalities/ineq.linear/abc')

    const weak = screen.getByRole('button', { name: /^Practice weak spots/ })
    // It belongs to the selected class: a tile under the class tiles and the unit's row.
    expect(tablist.compareDocumentPosition(weak) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(unitRow().compareDocumentPosition(weak) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    const random = vi.spyOn(Math, 'random').mockReturnValue(0)
    try {
      fireEvent.click(screen.getByRole('button', { name: /^Practice weak spots/ }))
      expect(screen.getByTestId('path').textContent).toMatch(/^\/p\/numberLine\//)
    } finally {
      random.mockRestore()
    }
  })

  it('weak spots will not leave the selected class', () => {
    renderHome()
    fireEvent.click(screen.getByRole('button', { name: 'Chemistry' }))
    const random = vi.spyOn(Math, 'random').mockReturnValue(0)
    try {
      fireEvent.click(screen.getByRole('button', { name: /^Practice weak spots/ }))
      const path = screen.getByTestId('path').textContent ?? ''
      expect(path.startsWith('/p/matter/')).toBe(true)
      expect(path.includes('ineq')).toBe(false)
      expect(path.includes('numberLine')).toBe(false)
    } finally {
      random.mockRestore()
    }
  })

  it('renders the SAT Math Prep header, the practice set above the four domain cards, their skills, and the notice', () => {
    renderHome('/c/sat')
    expect(screen.getByRole('button', { name: 'SAT Math Prep', pressed: true })).toBeTruthy()

    const header = screen.getByRole('region', { name: 'About the SAT Math section' })
    expect(header.textContent).toMatch(/Algebra \(about 35%\)/)
    expect(header.textContent).toMatch(/Advanced Math \(about 35%\)/)
    expect(header.textContent).toMatch(/Problem-Solving and Data Analysis \(about 15%\)/)
    expect(header.textContent).toMatch(/Geometry and Trigonometry \(about 15%\)/)
    expect(header.textContent).not.toMatch(/predicted score|score prediction|200.*800/i)

    const practiceSetHeading = screen.getByRole('heading', { name: 'SAT practice set' })
    const algebraHeading = screen.getByRole('heading', { name: 'Algebra' })
    // SAT practice set card appears above the domain cards.
    expect(practiceSetHeading.compareDocumentPosition(algebraHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Start SAT practice set' })).toBeTruthy()

    // On a wide class column (a desktop window) the cards pair up: About with the practice set, the domains two by
    // two; the queries are on the section's own container so a phone stays one column.
    expect(document.querySelector('[data-sat-home]')!.className).toContain('@container')
    const pair = header.closest('.grid') as HTMLElement
    expect(pair.className).toContain('@4xl:grid-cols-2')
    expect(within(pair).getByRole('heading', { name: 'SAT practice set' })).toBeTruthy()
    expect(document.querySelector('[data-sat-domains]')!.className).toContain('@4xl:grid-cols-2')

    // All four domain cards are rendered with their test shares and Practice <domain> buttons.
    const algebraCard = screen.getByRole('region', { name: 'Algebra' })
    expect(algebraCard.textContent).toMatch(/About 35% of the test/)
    expect(within(algebraCard).getByRole('button', { name: 'Practice Algebra' })).toBeTruthy()

    const advCard = screen.getByRole('region', { name: 'Advanced Math' })
    expect(advCard.textContent).toMatch(/About 35% of the test/)
    expect(within(advCard).getByRole('button', { name: 'Practice Advanced Math' })).toBeTruthy()

    const dataCard = screen.getByRole('region', { name: 'Problem-Solving and Data Analysis' })
    expect(dataCard.textContent).toMatch(/About 15% of the test/)
    expect(within(dataCard).getByRole('button', { name: 'Practice Problem-Solving and Data Analysis' })).toBeTruthy()

    const geoCard = screen.getByRole('region', { name: 'Geometry and Trigonometry' })
    expect(geoCard.textContent).toMatch(/About 15% of the test/)
    expect(within(geoCard).getByRole('button', { name: 'Practice Geometry and Trigonometry' })).toBeTruthy()

    // A skill no class teaches is not in these sets, and says so; nothing promises that it is coming.
    const row = (card: HTMLElement, title: string) => within(card).getByText(title).closest('li')!.textContent
    expect(row(algebraCard, 'Linear functions')).toBe('Linear functions')
    expect(row(algebraCard, 'Linear equations in one variable')).toBe('Linear equations in one variableNot in these sets')
    expect(row(geoCard, 'Area and volume')).toBe('Area and volume')
    expect(document.querySelector('[data-sat-home]')!.textContent).not.toMatch(/coming/i)

    expect(screen.getByText(/SAT® is a trademark registered by the College Board, which is not affiliated with/)).toBeTruthy()
  })

  it('shows the SAT notice on both SAT classes and nowhere else', () => {
    const notice = () => screen.queryByText(/SAT® is a trademark/)
    renderHome('/c/satrw')
    expect(notice()).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Chemistry' }))
    expect(notice()).toBeNull()
  })

  it('a timed SAT set leaves the Test mode setting alone', () => {
    renderHome('/c/sat')
    fireEvent.click(screen.getByRole('switch', { name: 'Optional timer' }))
    fireEvent.click(screen.getByRole('button', { name: 'Start SAT practice set' }))
    expect(JSON.parse(localStorage.getItem('pct.review.sat')!).timed).toBe(true)
    expect(useStore.getState().settings.testMode).toBe(false)
    localStorage.removeItem('pct.review.sat')
  })

  it('remembers SAT Math Prep and its selected domain unit across visits, without showing Coming soon on domain tabs', () => {
    const first = renderHome()
    fireEvent.click(screen.getByRole('button', { name: 'SAT Math Prep' }))
    for (const row of unitRows()) expect(row.textContent).not.toMatch(/Coming soon/)
    closeUnits()
    chooseUnit(/Domain 2/)
    expect(useStore.getState().settings.courseId).toBe('sat')
    expect(useStore.getState().settings.unitByCourse?.sat).toBe('sat-advanced-math')
    first.unmount()

    renderHome()
    expect(screen.getByRole('button', { name: 'SAT Math Prep', pressed: true })).toBeTruthy()
    expect(shownUnit(/Domain 2/)).toBeTruthy()
  })
})
