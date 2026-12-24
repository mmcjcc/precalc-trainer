// @vitest-environment jsdom
/**
 * A lesson that adds a problem type to a module that already exists (`extendModule`): the new type plays on the parts
 * screen under that module, and nothing about the module's own problem types changes. The lesson exists only here.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { speciesOf } from '@/components/monsters/species'
import { generateProblem, getCourse, getModule } from '@/content'
import { ownConstructor } from '@/content/own'
import { extendModule, lessonExtensions, lessonMistakes, lessonOf, lessonSubject } from '@/content/parts/define'
import { FIXTURE_LESSON, RATE, VECTOR } from '@/content/parts/kit.fixture'
import type { ModuleExtension, PartsAnswer } from '@/content/parts/types'
import { ERROR_PATTERNS } from '@/engine'
import { buildTutorContext } from '@/problem/tutorContext'
import { problemPath } from '@/problem/url'
import { buildWorkedExample } from '@/problem/workedExample'
import type { ErrorPatternId, ModuleId } from '@/shared/types'
import { classTypes } from '@/session/buildSet'
import { resetStoreForTests } from '@/store'
import { ModulePage } from '../Module'
import ProblemPage from '../Problem'

const MODULE: ModuleId = 'obliqueTriangles'
const before = getModule(MODULE)
const problemsBefore = before.templates.map((t) => t.generate(7, {}))

/** The kit's fixture templates under other ids; the vector's length opens one of the module's own cards. */
const own = before.ruleCards[0]!.id
const EXTENSION: ModuleExtension = {
  id: 'extFixture',
  module: MODULE,
  templates: [
    { ...RATE, id: 'ext.rate' },
    {
      ...VECTOR,
      id: 'ext.vector',
      draw: (rng, seed) => {
        const d = VECTOR.draw(rng, seed)
        return d && { ...d, parts: d.parts.map((p) => (p.id === 'b' ? { ...p, ruleCard: own } : p)) }
      },
    },
  ],
  cards: FIXTURE_LESSON.cards,
  mistakes: FIXTURE_LESSON.mistakes,
  blurb: 'The module, with two more problem types.',
}
const made = extendModule(EXTENSION)

const show = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/p/:moduleId/:templateId/:seed" element={<ProblemPage />} />
        <Route path="/m/:moduleId" element={<ModulePage />} />
      </Routes>
    </MemoryRouter>,
  )

const slip = 'fx_upside_down' as ErrorPatternId

beforeEach(() => resetStoreForTests())
afterEach(cleanup)

describe('the module', () => {
  it('has the new types after its own, the new cards after its own, and the new blurb', () => {
    expect(getModule(MODULE)).toBe(made)
    expect(made.templates.map((t) => t.id)).toEqual([...before.templates.map((t) => t.id), 'ext.rate', 'ext.vector'])
    expect(made.ruleCards.map((c) => c.id)).toEqual([...before.ruleCards, ...FIXTURE_LESSON.cards].map((c) => c.id))
    expect(made).toMatchObject({ title: before.title, order: before.order, blurb: EXTENSION.blurb })
  })

  it('draws the same old problems from the same seeds', () => {
    expect(before.templates.map((t) => generateProblem(MODULE, t.id, 7))).toEqual(problemsBefore)
  })

  it('may be extended again without a second copy, and refuses an id that is there already', () => {
    expect(extendModule(EXTENSION).templates).toHaveLength(before.templates.length + 2)
    expect(lessonExtensions().filter((x) => x.id === 'extFixture')).toHaveLength(1)
    const other = { ...EXTENSION, id: 'extOther', mistakes: {} }
    expect(() => extendModule({ ...other, cards: [], templates: [{ ...RATE, id: before.templates[0]!.id }] })).toThrow(/declared twice/)
    expect(() => extendModule({ ...other, templates: [], cards: [before.ruleCards[0]!] })).toThrow(/declared twice/)
    expect(() => extendModule({ ...other, templates: [] })).toThrow(/fx-component is declared twice/)
    expect(() => extendModule({ ...other, cards: [] })).toThrow(/already belongs to extFixture/)
    expect(lessonExtensions().some((x) => x.id === 'extOther')).toBe(false)
  })

  it('lets one folder extend a second module and keep the mistakes of both', () => {
    const mistakes = { fxb_other: FIXTURE_LESSON.mistakes.fx_added! }
    extendModule({ id: 'extFixture', module: 'polyZeros', templates: [], cards: [], mistakes })
    expect(ERROR_PATTERNS['fxb_other' as ErrorPatternId]).toBeDefined()
    expect(ERROR_PATTERNS[slip]).toBeDefined()
    expect(lessonMistakes().filter((m) => m.lessonId === 'extFixture')).toHaveLength(Object.keys(FIXTURE_LESSON.mistakes).length + 1)
  })

  it('is in every list that is made from its problem types', () => {
    const types = classTypes(getCourse('precalc')!).filter((t) => t.moduleId === MODULE)
    expect(types.map((t) => t.templateId)).toEqual(made.templates.map((t) => t.id))
    show(`/m/${MODULE}`)
    expect(document.body.textContent).toContain(before.templates[0]!.title)
    expect(document.body.textContent).toContain(RATE.title)
    expect(ownConstructor(MODULE)).toBe(ownConstructor('obliqueTriangles'))
    expect(speciesOf(slip)?.id).toBe('upside')
    expect(lessonSubject('extFixture')).toBe(before.subject)
  })
})

describe('its problems', () => {
  it('a new one plays on the parts screen, and a slip opens the lesson’s card', () => {
    const p = generateProblem(MODULE, 'ext.rate', 4)
    const a = p.answer as PartsAnswer
    expect(p.id.startsWith(`${MODULE}/ext.rate@`)).toBe(true)
    show(problemPath(MODULE, 'ext.rate', 4))
    const input = screen.getByRole('textbox', { name: a.parts[0]!.label })
    fireEvent.change(input, { target: { value: a.parts[0]!.traps[0]!.answer } })
    fireEvent.click(screen.getByRole('button', { name: `Check ${a.parts[0]!.label}` }))
    expect(screen.getByRole('alert').textContent).toContain('Upside-down rate')
    fireEvent.change(input, { target: { value: a.parts[0]!.answer as string } })
    fireEvent.click(screen.getByRole('button', { name: `Check ${a.parts[0]!.label}` }))
    expect(screen.getByRole('heading', { name: /^Part 2 of 2/ })).toBeTruthy()
  })

  it('may open the module’s own cards', () => {
    expect(lessonOf('ext.vector')!.cards.some((c) => c.id === own)).toBe(true)
    expect((generateProblem(MODULE, 'ext.vector', 4).answer as PartsAnswer).ruleCards).toContain(own)
  })

  it('an old one still opens on its own screen', () => {
    show(problemPath(MODULE, before.templates[0]!.id, 7))
    expect(screen.getByRole('heading', { level: 1, name: problemsBefore[0]!.title })).toBeTruthy()
    expect(document.querySelector('[data-part]')).toBeNull()
  })

  it('both have a worked example and a tutor who knows the problem', () => {
    for (const id of [before.templates[0]!.id, 'ext.rate']) {
      const p = generateProblem(MODULE, id, 7)
      expect(buildWorkedExample(p)?.kind, id).toBe('parts')
      const ctx = buildTutorContext(p, null, null, false)
      expect(ctx.statement.length, id).toBeGreaterThan(20)
      expect(ctx.answer, id).toBeTruthy()
    }
  })
})
