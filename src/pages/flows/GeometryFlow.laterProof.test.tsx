// @vitest-environment jsdom
/** The later proofs on the screen: reasons from the longer list, a row that asks for its statement, and named slips. */
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { readMath } from '@/components/powers'
import { generateProblem } from '@/content'
import { GEO_KEYS, canonicalEntries, type GeometryAnswer } from '@/content/modules/geometry'
import { gradeGeoStage, stageDisplay } from '@/content/modules/geometry/grade'
import { reasonLabel } from '@/content/modules/geometry/reasons'
import { ERROR_PATTERNS } from '@/engine'
import { problemPath } from '@/problem/url'
import type { ModuleId } from '@/shared/types'
import { resetStoreForTests, useStore } from '@/store'
import ProblemPage from '../Problem'

const FLOW_TIMEOUT = 180_000
type Stage = GeometryAnswer['stages'][number]

const CASES: { moduleId: ModuleId; templateId: string; skeleton: string; asks: string; row: number; pick?: string }[] = [
  { moduleId: 'geoQuadProofs', templateId: 'gpf.triangles', skeleton: 'cong-to-parallel', asks: 'reasons', row: 6, pick: 'thm-alt-int' },
  { moduleId: 'geoQuadProofs', templateId: 'gpf.quads', skeleton: 'test-diagonals', asks: 'reasons', row: 4, pick: 'thm-pgm-diag' },
  { moduleId: 'geoQuadProofs', templateId: 'gpf.quads', skeleton: 'pgram-corners', asks: 'statement', row: 4 },
  { moduleId: 'geoSimilarProofs', templateId: 'gpf.similar', skeleton: 'sim-reverse', asks: 'reasons', row: 5, pick: 'sim-sides' },
  { moduleId: 'geoSimilarProofs', templateId: 'gpf.similar', skeleton: 'sim-bowtie', asks: 'statement', row: 5 },
]

function find(c: (typeof CASES)[number]) {
  for (let seed = 1; seed < 400; seed++) {
    const p = generateProblem(c.moduleId, c.templateId, seed)
    if (p.params.skeleton === c.skeleton && p.params.asks === c.asks && p.answer.type === 'geometry') {
      return { a: p.answer, path: problemPath(c.moduleId, c.templateId, seed) }
    }
  }
  throw new Error(`no ${c.skeleton}`)
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/p/:moduleId/:templateId/:seed" element={<ProblemPage />} />
        <Route path="/" element={<p>home page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const openRegion = () => screen.getAllByRole('region').at(-1)!
const nameOf = (stage: Stage, value: string) => (stage.kind === 'choice' ? stage.choices!.find((choice) => choice.id === value)!.text : reasonLabel(value))
const enter = (stage: Stage, value: string) => fireEvent.click(within(openRegion()).getByRole('radio', { name: nameOf(stage, value) }))
const finals = () => useStore.getState().events.filter((e) => e.t === 'final_answer')

beforeEach(() => resetStoreForTests())

describe.each(CASES)('later proof on screen: $skeleton, $asks', (c) => {
  it(
    'names the slip on its row, takes the fix, and shows every worked row at the end',
    () => {
      const { a, path } = find(c)
      renderAt(path)
      expect(screen.getByText((text) => text === a.prompt)).toBeTruthy()
      expect(screen.getByRole('img', { name: a.figure.ariaLabel })).toBeTruthy()
      const right = canonicalEntries(a)
      a.stages.forEach((stage, i) => {
        const check = `Check ${stage.label}`
        if (stage.note) expect(openRegion().textContent).toContain(stage.note)
        if (i === c.row - 1) {
          const wrong = c.pick ?? stage.traps[0]!.text
          const grade = gradeGeoStage(a, stage.id, wrong)
          if (grade.verdict !== 'mistake') throw new Error(`${wrong} has no name`)
          enter(stage, wrong)
          click(check)
          const alert = screen.getByRole('alert')
          const info = ERROR_PATTERNS[grade.mistake]
          expect(alert.textContent).toContain(readMath(info.title))
          expect(alert.textContent).toContain(readMath(grade.witness))
          expect(alert.textContent).not.toContain(stageDisplay(stage))
          expect(finals().at(-1)).toMatchObject({ correct: false, pattern: grade.mistake })
        }
        enter(stage, right[GEO_KEYS[stage.id]]!)
        click(check)
        expect(finals().at(-1)).toMatchObject({ correct: true })
      })
      expect(screen.getByRole('heading', { name: /Problem finished/ })).toBeTruthy()
      for (const line of a.reveal) expect(screen.getByText(line)).toBeTruthy()
    },
    FLOW_TIMEOUT,
  )
})

describe('the list of reasons', () => {
  it(
    'has the parallelogram and similarity reasons here, and not in a Unit 4 proof',
    () => {
      const view = renderAt(find(CASES[0]!).path)
      expect(within(openRegion()).getByRole('radio', { name: reasonLabel('thm-test-diag') })).toBeTruthy()
      view.unmount()
      resetStoreForTests()
      renderAt(problemPath('geoTriangleProofs', 'gt.twocolumn', 4))
      expect(within(openRegion()).getByRole('radio', { name: reasonLabel('thm-vertical') })).toBeTruthy()
      expect(within(openRegion()).queryByRole('radio', { name: reasonLabel('thm-test-diag') })).toBeNull()
    },
    FLOW_TIMEOUT,
  )

  it(
    'takes either of the two reasons books use for a product',
    () => {
      const { a } = find(CASES[3]!)
      const last = a.stages.at(-1)!
      expect(gradeGeoStage(a, last.id, 'prop-cross').verdict).toBe('correct')
      expect(gradeGeoStage(a, last.id, 'eq-mul').verdict).toBe('correct')
    },
    FLOW_TIMEOUT,
  )
})
