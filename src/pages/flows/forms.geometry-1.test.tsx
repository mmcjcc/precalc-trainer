// @vitest-environment jsdom
// Geometry, first half (42 types): the ways a student types a right answer, the wrong ones that
// must stay wrong, and one row per known fault (FAULTS, by its id). Seeds are written in base 36, as in a problem's URL.
import { cleanup, fireEvent, render } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import { gradeGeoStage, readGeoAnswer, type GeometryAnswer } from '@/content/modules/geometry'
import { problemPath } from '@/problem/url'
import type { ModuleId } from '@/shared/types'
import { resetStoreForTests, useStore } from '@/store'
import ProblemPage from '../Problem'

type Stage = GeometryAnswer['stages'][number]

/** Every type of these lessons, with seeds whose answers differ in kind. */
const TYPES = `geoSegments/gs.addition/1 geoSegments/gs.midpoint/2 geoSegments/gs.coord/5,8,2 geoAngles/ga.addition/1
geoAngles/ga.bisector/1 geoAngles/ga.pairs/1 geoAngles/ga.words/1 geoLogic/gl.related/1 geoLogic/gl.truth/1 geoLogic/gl.laws/1
geoProof/gp.reason/1 geoProof/gp.algebraic/1 geoProof/gp.twocolumn/1 geoParallel/gl3.pairs/1 geoParallel/gl3.solve/1
geoParallel/gl3.converse/1 geoParallel/gl3.slopes/2,b,a,e,f geoPolygonAngles/gpa.triangle/1 geoPolygonAngles/gpa.polygon/3,5
geoCongruence/gc.parts/1 geoCongruence/gc.which/1 geoCongruence/gc.solve/1,2 geoIsosceles/gi.solve/1,2
geoTriangleProofs/gt.twocolumn/1 geoParallelograms/gq.props/1,2 geoParallelograms/gq.prove/1 geoParallelograms/gq.coords/1,2,9
geoSpecialQuads/gs.props/1,6 geoSpecialQuads/gs.classify/1 geoTrapezoids/gz.midseg/1 geoTrapezoids/gz.isosceles/1,9
geoQuadProofs/gpf.triangles/1 geoQuadProofs/gpf.quads/1 geoRatios/gr.proportion/9,m,x geoRatios/gr.polygons/1,3
geoSimilarTriangles/gt.prove/1 geoSimilarTriangles/gt.solve/1,8 geoProportionalParts/gp.splitter/1
geoProportionalParts/gp.bisector/3 geoSimilarProofs/gpf.similar/1 geoRightSimilar/rs.mean/3,4 geoRightSimilar/rs.altitude/2`
  .split(/\s+/)
  .map((row) => row.split('/') as [string, string, string])

function problem(moduleId: string, templateId: string, seed: string) {
  const answer = generateProblem(moduleId as ModuleId, templateId, parseInt(seed, 36)).answer
  if (answer.type !== 'geometry') throw new Error(`${templateId}: not geometry`)
  return { answer, path: problemPath(moduleId as ModuleId, templateId, parseInt(seed, 36)) }
}

/** The same answer in the ways she types it, then the slips every box must turn away. */
function forms(stage: Stage): { right: string[]; wrong: string[] } {
  const a = stage.answerText
  const junk = ['', '?', 'seven', '12345678901234567890']
  if (stage.kind === 'line') {
    const flat = a.replace(/[()]/g, '')
    const upper = a.replace('y', 'Y').replace('x', 'X')
    const right = [a, a.replace(/ /g, ''), `  ${a} `, upper, a.replace(/-/g, '−'), flat, flat.replace('/', '÷'), `${a} + 0`]
    return { right, wrong: [...junk, `${a} + 1`, `-(${a.slice(4)}) = ${a[0]}`, a.slice(4), 'y = x^2'] }
  }
  if (stage.kind === 'point') {
    const [x, y] = a.slice(1, -1).split(', ') as [string, string]
    const dec = (t: string) => String(t.split('/').map(Number).reduce((p, q) => p / q))
    const right = [a, `(${x},${y})`, `( ${x} , ${y} )`, `B = ${a}`, a.replace(/-/g, '−'), `(${dec(x)}, ${dec(y)})`]
    return { right, wrong: [...junk, `(${y}, ${x})`, `(${x}, 1${dec(y).replace('-', '')})`, x, `(${x})`, `(${x}, ${y}, 0)`] }
  }
  if (a === 'undefined') return { right: [a, 'Undefined', ' undefined. '], wrong: [...junk, '0', '1'] }
  const read = readGeoAnswer(a)
  if (!read.ok || read.value.kind !== 'qty') throw new Error(a)
  const { n, d, rad } = read.value.q
  const right = [a, `  ${a} `, `x = ${a}`, `x=${a}`, `X = ${a}`, `(${a})`, a.replace('-', '−'), a.replace('-', '–')]
  const wrong = [...junk, 'x', '0', `-(${a})`, `${a} + 1`, `9${a}`]
  if (/^[A-Z]{2}$/.test(stage.label)) right.push(`${stage.label} = ${a}`, `${stage.label[1]}${stage.label[0]}=${a}`)
  if (stage.label.startsWith('m∠')) right.push(`${stage.label} = ${a}°`, `${stage.label.slice(1)}=${a}`)
  if (stage.unit) right.push(`${a}°`, `${a} deg`, `${a} Degrees.`)
  else wrong.push(`${a}°`)
  if (stage.lengthUnit === 'ft') right.push(`${a} ft`, `${a}ft`, `${a} Feet.`, `x = ${a} ft.`)
  if (stage.lengthUnit === 'ft') wrong.push(`${a} m`, `${a} inches`, `${a} ft^2`)
  if (stage.ratio) right.push(`${n}:${d}`, `${n} : ${d}`, `${n} to ${d}`, `k = ${2 * n}:${2 * d}`)
  if (stage.ratio && n !== d) wrong.push(`${d}:${n}`)
  if (rad > 1) {
    const c = n === 1 ? '' : String(n)
    right.push(`${c}sqrt(${rad})`, `${c} sqrt ${rad}`, `${c}√(${rad})`, `√${rad}*${n}`, `${n}·√${rad}`)
    wrong.push(`√${n * n * rad}`.replace(`√${rad}`, 'x'), `${c}√${rad + 1}`, (n * Math.sqrt(rad)).toFixed(2), String(Math.round(n * Math.sqrt(rad))))
  } else if (d === 1) right.push(`${a}.`, `${a}.0`, `${2 * n}/2`)
  else {
    right.push(`${2 * n}/${2 * d}`, `${n} / ${d}`, `${n}÷${d}`)
    if (n < 0) right.push(`-(${-n}/${d})`, `(${n})/${d}`, `${-n}/-${d}`)
    if (d === 2 || d === 4) right.push(String(n / d))
    wrong.push(`${d}/${n}`, `${n}/${d + 1}`)
  }
  return { right, wrong }
}

function openForm(): HTMLFormElement {
  return [...document.querySelectorAll<HTMLFormElement>('section form')].at(-1)!
}

/** Types into the open part (or picks, for a choice or a reason), finishes with Enter, and reads what the screen says. */
function enter(stage: Stage, typed: string): { verdict: 'accepted' | 'mistake' | 'sent back'; said: string } {
  const form = openForm()
  if (stage.kind === 'choice') fireEvent.click(form.querySelector(`input[value="${typed}"]`)!)
  else if (stage.kind === 'reason') fireEvent.click(form.querySelector(`[data-reason-id="${typed}"]`)!)
  else fireEvent.change(form.querySelector('input')!, { target: { value: typed } })
  const finals = () => useStore.getState().events.filter((e) => e.t === 'final_answer')
  const before = finals().length
  fireEvent.submit(form)
  const said = document.querySelector('section form [role="alert"]')?.textContent ?? ''
  const last = finals().at(-1)
  if (finals().length === before) return { verdict: 'sent back', said }
  return { verdict: last?.t === 'final_answer' && last.correct ? 'accepted' : 'mistake', said }
}

/** Opens the problem on the screen and answers the parts before the one labelled `label` (default: the first). */
function open(moduleId: string, templateId: string, seed: string, label?: string): Stage {
  cleanup()
  resetStoreForTests()
  const { answer, path } = problem(moduleId, templateId, seed)
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/p/:moduleId/:templateId/:seed" element={<ProblemPage />} />
      </Routes>
    </MemoryRouter>,
  )
  const at = label ? answer.stages.findIndex((s) => s.label === label) : 0
  if (at < 0) throw new Error(`${templateId} ${seed}: no part ${label}`)
  for (const s of answer.stages.slice(0, at)) enter(s, s.answerText)
  return answer.stages[at]!
}

beforeEach(() => resetStoreForTests())

describe('right in her own words, wrong stays wrong', () => {
  it.each(TYPES)('%s %s (seeds %s)', (moduleId, templateId, seeds) => {
    const bad: string[] = []
    for (const seed of seeds.split(',')) {
      const { answer } = problem(moduleId, templateId, seed)
      for (const s of answer.stages) {
        const picks = s.kind === 'choice' || s.kind === 'reason'
        const { right, wrong } = picks ? { right: [s.answerText], wrong: ['', ...(s.choices ?? []).map((c) => c.id), ...s.traps.map((t) => t.text)] } : forms(s)
        for (const t of right) if (gradeGeoStage(answer, s.id, t).verdict !== 'correct') bad.push(`${seed} ${s.label} = ${s.answerText}: refused “${t}”`)
        for (const t of wrong) if (t !== s.answerText && gradeGeoStage(answer, s.id, t).verdict === 'correct') bad.push(`${seed} ${s.label} = ${s.answerText}: took “${t}”`)
      }
    }
    // The same on the screen, once: her slip is a mistake with words, nothing typed is not, the answer goes through.
    const stage = open(moduleId, templateId, seeds.split(',')[0]!)
    const slip = stage.kind === 'reason' ? stage.traps[0]?.text : stage.kind === 'choice' ? stage.choices!.find((c) => c.id !== stage.answerText)!.id : null
    if (slip) expect(enter(stage, slip)).toMatchObject({ verdict: 'mistake', said: expect.stringMatching(/\w/) })
    else if (slip === null) expect(enter(stage, '')).toMatchObject({ verdict: 'sent back', said: expect.stringMatching(/Type|Write/) })
    expect(enter(stage, stage.answerText).verdict).toBe('accepted')
    expect(bad).toEqual([])
  })
})

/** [type, seed, label of the part, what she types]. */
type Typed = [string, string, string, string[]]
interface Fault {
  id: string
  /** The right answer, typed: accepted, or sent back with words that match `say` and not `not`. Never a mistake. */
  right?: Typed[]
  /** A wrong answer, typed: never accepted, and the words still have to fit. */
  wrong?: Typed[]
  say?: RegExp
  not?: RegExp
}

const FORM_WANTED = /exact value|integer or a fraction|simplest radical/i
const FAULTS: Fault[] = [
  {
    id: 'mixed-number',
    right: [
      ['geoParallel/gl3.slopes', 'b', 'Slope', ['-1 1/4']],
      ['geoParallelograms/gq.coords', '1', 'Slope of AB', ['-1 1/2']],
      ['geoRatios/gr.proportion', 'x', 'x', ['6 2/3', 'x = 6 2/3']],
      ['geoRatios/gr.polygons', '2', 'Scale factor', ['1 1/3']],
      ['geoSimilarTriangles/gt.solve', '1f', 'x', ['12 1/2', '12 1/2 ft']],
      ['geoSegments/gs.coord', '5', 'Midpoint', ['(-8 1/2, 4 1/2)']],
    ],
    say: /mixed number|improper/i,
  },
  { id: 'mixed-number-in-line', right: [['geoParallel/gl3.slopes', '8', 'Equation', ['y = -1 2/5x + 6', 'y = -(1 2/5)x + 6']]], say: /mixed number|improper/i },
  {
    id: 'one-key fractions and names',
    right: [
      ['geoParallel/gl3.slopes', '1c', 'Equation', ['y = 3½x - 6', 'y = (3½)x - 6', 'y = 3 1/2 x - 6']],
      ['geoSegments/gs.addition', '1', 'x', ['x: 16', 'x is 16']],
      ['geoSegments/gs.coord', '2', 'B', ['(-2; 5)', 'x = -2, y = 5', 'B(-2; 5)', 'B: (-2, 5)']],
      ['geoParallelograms/gq.coords', '9', 'Midpoint of SU', ['(-1; -1½)', '(-1, -3⁄2)']],
    ],
    say: /^$/,
  },
  { id: 'rounded-slope-in-line', right: [['geoParallel/gl3.slopes', '2', 'Equation', ['y = -0.43x + 6', 'y = -0.429x + 6']]], say: /exact|fraction/i },
  {
    id: 'one-decimal-place',
    right: [
      ['geoParallel/gl3.slopes', 'l', 'Slope', ['1.3']],
      ['geoRatios/gr.polygons', '4', 'Scale factor', ['1.7']],
      ['geoRatios/gr.proportion', 'p', 'f/s', ['1.8']],
    ],
    say: FORM_WANTED,
  },
  { id: 'thousands-comma', right: [['geoPolygonAngles/gpa.polygon', 'e', 'The sum', ['2,340', '2,340°']]], not: /point/i },
  {
    id: 'point-with-its-name',
    right: [
      ['geoSegments/gs.coord', '2', 'B', ['B(-2, 5)', 'B(-2,5)']],
      ['geoParallelograms/gq.coords', '9', 'Midpoint of SU', ['M(-1, -1.5)', 'Midpoint = (-1, -1.5)']],
    ],
    not: /parentheses around/i,
  },
  {
    id: 'full-stop',
    right: [
      ['geoSegments/gs.coord', '2', 'B', ['(-2, 5).']],
      ['geoSegments/gs.coord', '8', 'Distance', ['sqrt(41).']],
      ['geoSimilarTriangles/gt.solve', '1f', 'x', ['12.5.']],
      ['geoParallel/gl3.slopes', '1', 'Equation', ['y = -1/4x.']],
    ],
    say: /period|full stop/i,
  },
  { id: 'undefined-in-other-words', right: [['geoParallel/gl3.slopes', 'a', 'Slope', ['none', 'DNE', 'no slope', 'does not exist']]], not: /asks for a number|Type an integer/ },
  {
    id: 'calculator-decimal-too-long',
    right: [
      ['geoSegments/gs.coord', '8', 'Distance', ['6.403124237', '6.4031242374328485']],
      ['geoParallel/gl3.slopes', '6', 'Slope', ['.2857142857']],
      ['geoRightSimilar/rs.mean', '4', 'Geometric mean', ['10.39230485']],
    ],
    say: FORM_WANTED,
  },
  {
    id: 'x-as-times-sign',
    right: [
      ['geoSegments/gs.coord', 'q', 'Distance', ['4x√5', '4 x sqrt(5)']],
      ['geoRatios/gr.proportion', '9', 'Geometric mean', ['4x√5']],
    ],
    not: /xsqrt|still has x in it/,
  },
  {
    id: 'name-before-the-value',
    right: [
      ['geoAngles/ga.addition', '1', 'm∠ABC', ['m<ABC = 145', '<ABC = 145', 'angle ABC = 145']],
      ['geoSegments/gs.addition', '1', 'AC', ['ac = 91']],
      ['geoParallel/gl3.slopes', '6', 'Slope', ['Slope = 2/7']],
      ['geoRatios/gr.proportion', 'i', 'u/d', ['u/d = 1/4']],
    ],
    not: /can’t read|Type an integer/,
  },
  {
    id: 'cm-read-as-m',
    wrong: [
      ['geoSimilarTriangles/gt.solve', '1', 'x', ['10 cm']],
      ['geoSimilarTriangles/gt.solve', '2', 'x', ['8 cm']],
    ],
    not: /not meters|“c”/,
  },
  {
    id: 'wrong-decimal-called-close',
    wrong: [
      ['geoAngles/ga.addition', '1', 'm∠ABC', ['144.5']],
      ['geoSegments/gs.addition', '1', 'AC', ['90.5']],
      ['geoRatios/gr.polygons', '1', 'Perimeter of △TRS', ['84.5']],
    ],
    not: /calculator decimal/,
  },
  // Beside every form the grader learned to read: a value one step away, written the same way, still does not pass.
  {
    id: 'near misses of those forms',
    wrong: [
      ['geoParallel/gl3.slopes', 'b', 'Slope', ['1 1/4', '-1 3/4', '-1.3']],
      ['geoRatios/gr.proportion', 'x', 'x', ['6 1/3', '-6 2/3', '62/3', '6.6', '6.8']],
      ['geoSimilarTriangles/gt.solve', '1f', 'x', ['12 1/3', '12 1/3 ft', '12 1/2 m']],
      ['geoSegments/gs.coord', '5', 'Midpoint', ['(4 1/2, -8 1/2)', '(-8 1/2, 4 1/3)']],
      ['geoParallel/gl3.slopes', '8', 'Equation', ['y = 1 2/5x + 6', 'y = -1 3/5x + 6', 'y = -1.4x + 7.']],
      ['geoParallel/gl3.slopes', '2', 'Equation', ['y = -0.45x + 6', 'y = 0.43x + 6', 'y = -0.43x + 5', 'y = ±0.43x + 6']],
      ['geoPolygonAngles/gpa.polygon', 'e', 'The sum', ['2,341', '23,40', '2,34', '2340 sides', '2 340 1']],
      ['geoSegments/gs.coord', '2', 'B', ['B(5, -2)', 'B(-2, -5).', 'B = -2, 5', '(±2, 5)']],
      ['geoSegments/gs.coord', '8', 'Distance', ['6.503124237', '41.', '±sqrt(41)', '6.4 ft']],
      ['geoParallel/gl3.slopes', 'a', 'Slope', ['0', '1/0', 'no', 'undefined 0']],
      ['geoParallel/gl3.slopes', '1c', 'Equation', ['y = 7½x - 6', 'y = 3¼x - 6', 'y = -3½x - 6', 'y = 31/2x - 6']],
      ['geoSegments/gs.addition', '1', 'x', ['x: 17', 'x is 61', 'x is not 16', 'y: 17']],
      ['geoSegments/gs.coord', '2', 'B', ['(5; -2)', 'x = 5, y = -2', 'x = -2', 'B(-2; -5)', '-2; -5']],
      ['geoSegments/gs.coord', 'q', 'Distance', ['5x√4', '4x5', '4x + √5']],
      ['geoAngles/ga.addition', '1', 'm∠ABC', ['m<ABC = 144', '2x = 145', '145 = 144', '145 ft', '1,45']],
    ],
  },
]

describe('faults', () => {
  it.each(FAULTS.map((f) => [f.id, f] as const))('%s', (_id, fault) => {
    const bad: string[] = []
    for (const [rows, isRight] of [[fault.right ?? [], true], [fault.wrong ?? [], false]] as const) {
      for (const [type, seed, label, list] of rows) {
        const [moduleId, templateId] = type.split('/') as [string, string]
        let stage: Stage | null = null
        for (const typed of list) {
          stage ??= open(moduleId, templateId, seed, label)
          const got = enter(stage, typed)
          if (got.verdict === 'accepted') stage = null
          const fits = (fault.say?.test(got.said) ?? true) && !(fault.not?.test(got.said) ?? false)
          const ok = isRight ? got.verdict === 'accepted' || (got.verdict === 'sent back' && fits) : got.verdict !== 'accepted' && fits
          if (!ok) bad.push(`${templateId} ${seed} ${label} “${typed}”: ${got.verdict}, ${got.said}`)
        }
      }
    }
    expect(bad).toEqual([])
  })

  it('reason-search-by-words', () => {
    const missed: string[] = []
    for (const [moduleId, templateId, words, id] of [
      ['geoTriangleProofs', 'gt.twocolumn', 'CPCTC', 'thm-cpctc'],
      ['geoProof', 'gp.reason', 'congruent segments definition', 'def-cong-seg'],
      ['geoProof', 'gp.twocolumn', 'definition segment bisector', 'def-seg-bisector'],
      ['geoQuadProofs', 'gpf.quads', 'converse alternate interior', 'thm-alt-int-conv'],
    ] as const) {
      open(moduleId, templateId, '1')
      const box = document.querySelector<HTMLInputElement>('section form input[type="search"]')!
      fireEvent.change(box, { target: { value: words } })
      if (!document.querySelector(`[data-reason-id="${id}"]`)) missed.push(`${templateId} “${words}”: ${openForm().querySelector('[role="radiogroup"]')!.textContent}`)
    }
    expect(missed).toEqual([])
  })
})
