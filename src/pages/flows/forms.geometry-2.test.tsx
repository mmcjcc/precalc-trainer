// @vitest-environment jsdom
// Geometry, second half (39 types): the ways a student types a right answer, the wrong ones that must not pass, and
// one row per known fault (FAULTS, by its id). Seeds are in base 36, as in a problem's URL. Forms are split by " ; ".
import { cleanup, fireEvent, render, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import { gradeGeoStage, type GeometryAnswer } from '@/content/modules/geometry'
import { problemPath } from '@/problem/url'
import type { ModuleId } from '@/shared/types'
import { resetStoreForTests, useStore } from '@/store'
import ProblemPage from '../Problem'

type Stage = GeometryAnswer['stages'][number]

/** module/template/seed, then for each part: the right forms, the wrong ones. A part that is a pick lists its choices. */
const TYPES: readonly (readonly [string, ...(readonly [string, string])[]])[] = [
  ['geoPythagorean/py.side/1', ['10 ; TC = 10 ; CT=10.0 ; (10) ; +10 ; 20/2', '-10 ; 1/10 ; 100 ; 14 ; 10 or 5 ; 10°']],
  ['geoPythagorean/py.side/3', ['2√34 ; x = 2sqrt(34) ; 2 sqrt 34 ; 2*√34 ; 2·√(34) ; √34×2', '√136 ; 11.66 ; √34 ; -2√34 ; 136']],
  ['geoPythagorean/py.classify/1', ['Right', 'Acute ; Obtuse ; Not a triangle']],
  ['geoPythagorean/py.apply/2', ['37.6 ; 37.6 m ; 37.6m. ; 37.60 meters ; 37.59', '37.5 ; 38 ; 3√157 ; 37.6 ft ; 37.6 cm ; 37.6 m² ; 111.2 ; -37.6']],
  ['geoPythagorean/py.apply/1', ['222 ; 222 ft ; 222FT ; 222 feet ; 222.3 foot', '223 ; 220 ; 222 m ; 222 in ; 222 sq ft ; 66']],
  ['geoSpecialRight/sp.special/1', ['(13√2)/2 ; 13√2/2 ; 13/2√2 ; 6.5√2 ; x = (13/2)*sqrt(2) ; 1/2·13√2', '13/√2 ; 9.19 ; 13√2 ; 13/2 ; (13√2)/4']],
  ['geoSpecialRight/sp.special/8', ['6 ; x = 6', '6√3 ; 12'], ['6√3 ; y = 6sqrt(3)', '6 ; 10.39']],
  ['geoTrigRatios/tr.ratio/1', ['65/72 ; 65 / 72 ; 65÷72 ; (65)/(72)', '130/144 ; 0.90 ; 72/65 ; 65/97 ; -65/72']],
  ['geoTrigRatios/tr.ratio/5', ['sine ratio', 'tangent ratio ; cosine ratio']],
  ['geoTrigRatios/tr.side/1', ['11.7 ; BR = 11.7 ; 11.72 ; 11.720454', '11.8 ; 12 ; -11.7 ; 34.0 ; 11.7°']],
  ['geoTrigRatios/tr.angle/2', ['64.0 ; 64.0° ; 64.0 degrees ; m∠Q = 64.01', '64.1 ; 26 ; 1.1 ; 0.9 ; 63']],
  ['geoElevDepress/el.story/1', ['160.9 ; 160.9 m ; x = 160.88', '161 ; 26.3 ; 160.9 ft ; 160.9° ; 160.8']],
  ['geoElevDepress/el.two/1', ['104 ; 104m ; 103.7 meters', '103 ; 100 ; 34 ; 104 ft']],
  ['geoTangentChords/tc.tangent/1', ['17 ; PT = 17 ; TP=17.0', '5 ; -17 ; 18']],
  ['geoTangentChords/tc.arcs/3', ['116 ; 116° ; 116 deg ; ∠AU = 116', '244 ; 116/2 ; 64']],
  ['geoTangentChords/tc.chords/1', ['6 ; OD = 6 ; 6.', '36 ; 2√41 ; 6 cm² ; 6°']],
  ['geoCircleAngles/ia.inscribed/1', ['63 ; m∠ACZ = 63° ; ∠ZCA=63 ; 63 Degrees', '126 ; 27 ; 63π']],
  ['geoCircleAngles/ia.inside/1', ['56 ; 56 degrees', '24 ; 112 ; 48']],
  ['geoCircleAngles/ia.outside/2', ['150 ; 150°', '62 ; 97 ; 30']],
  ['geoCircleMeasures/cm.lengths/1', ['11 ; FB = 11', '35/4 ; 15 ; 1/11']],
  ['geoCircleMeasures/cm.equation/1', ['(2, -3) ; (2,−3) ; ( 2.0 , –3 )', '(-2, 3) ; (-3, 2) ; (2, 3) ; 2 ; (2, -3, 0)'], ['7 ; r = 7', '49 ; 14 ; (2, -3)']],
  ['geoPolygonArea/ar.basic/1', ['12 ; h = 12 ; 24/2', '15 ; 6 ; 12 in² ; -12']],
  ['geoPolygonArea/ar.basic/i', ['153/2 ; 76½ m² ; 76½m² ; 76½ ; 76.5 ; A = 76.50 ; 153 / 2', '153 ; 306 ; 2/153 ; 77 ; 76¼ m² ; 76½ m ; 67½ m²']],
  ['geoPolygonArea/ar.special/1', ['(17√3)/2 ; 8.5sqrt(3) ; 17/2 √3', '17√3 ; 17/2 ; 14.72'], ['(289√3)/4 ; 289√3/4', '(289√3)/2 ; (17√3)/2 ; 289/4']],
  ['geoPolygonArea/ar.regular/1', ['8√3 ; a = 8 √3', '16 ; 8 ; 13.86'], ['384√3 ; 384sqrt(3)', '768√3 ; 96 ; 384 in√3']],
  ['geoCircleArea/ca.circle/1', ['6π ; 6pi ; 6 PI ; C = 6*π ; π·6', '6 ; 18.85 ; 9π ; 12π ; 6π√2'], ['9π ; A = 9 pi', '9 ; 6π ; 81π']],
  ['geoCircleArea/ca.sector/2', ['(15π)/2 ; 15pi/2 ; 7.5π ; 15/2π ; (15/2)π', '15/2 ; 30π/4 ; 20π ; 23.56'], ['(75π)/2 ; 37.5pi', '(15π)/2 ; 75/2 ; 100π']],
  ['geoCircleArea/ca.segment/1', ['4π', '16π ; 4'], ['8 ; 8.0', '16 ; 4π - 8'], ['4π - 8 ; -8+4pi ; 4(π − 2) ; (4π) - (8)', '4π ; 4π + 8 ; 8 - 4π ; 4.57']],
  ['geoAreaRatios/ra.shared/1', ['11/5 ; 11:5 ; 11 to 5 ; 11 : 5 ; 2.2 ; 22/10', '5/11 ; 5:11 ; 121/25 ; 11/16']],
  ['geoAreaRatios/ra.similar/1', ['8/9 ; 8:9 ; 8 TO 9 ; k = 8/9', '9/8 ; 9:8 ; 64/81 ; 0.89']],
  ['geoAreaRatios/ra.shaded/6', ['120 - 9π ; 120-9pi ; -9π + 120 ; 3(40 - 3π)', '9π - 120 ; 120 + 9π ; 120 ; 111π ; 91.7']],
  ['geoAreaRatios/ra.chance/4', ['(4π)/99 ; 4pi/99 ; 4/99 π', '4/99 ; 1 - 4π/99 ; 0.13 ; 99/(4π)']],
  ['geoPrismsPyramids/sv.prism/4', ['420 + 98√3 ; 98sqrt(3)+420 ; 14(30 + 7√3)', '420 ; 420 + 49√3 ; 420 - 98√3 ; 589.74']],
  ['geoPrismsPyramids/sv.pyramid/4', ['2√41', '6 ; 164 ; 12.8'], ['64√41', '128√41 ; 2√41'], ['64√41 + 256', '64√41 ; 320√41'], ['2560/3 ; V = 2560 / 3', '2560 ; 853.33 ; 3/2560']],
  ['geoPrismsPyramids/sv.reverse/1', ['11 ; h=11', '33 ; 22 ; 11/3']],
  ['geoCoordinate/cg.partition/5', ['(-17/6, 19/6) ; (−17/6,19/6) ; ( -34/12 , 19/6 )', '(19/6, -17/6) ; (17/6, 19/6) ; -17/6, 19/6 ; (-17/6, 3)']],
  ['geoCoordinate/cg.vector/2', ['1 ; a = 1', '-1 ; 6 ; (1, 6)'], ['6 ; b = 6', '-6 ; 1'], ['√37 ; sqrt 37 ; 1√37', '37 ; 7 ; 6.08 ; -√37']],
  ['geoCoordinate/cg.figure/1', ['8 + 2√13 ; 2√13+8 ; 2(4 + √13)', '10√13 ; 34 ; 18 ; 15.2'], ['12', '8 + 2√13 ; 4√13 ; 24']],
  ['geoCoordinate/cg.classify/1', ['5/3 ; m = 5 / 3', '3/5 ; -5/3 ; 5'], ['√34 ; AB = sqrt(34)', '34 ; 5.83'], ['Square', 'Parallelogram ; Rectangle ; Trapezoid']],
  ['geoTransform/tf.reflect/1', ['(3, 1) ; (3.0,1)', '(-3, -1) ; (1, 3) ; 3'], ['(-2, 4) ; (−2, 4)', '(4, -2)'], ['(-6, -2)', '(6, 2) ; (-2, -6)']],
  ['geoTransform/tf.translate/1', ['-13 ; a = −13 ; -(13)', '13 ; -4 ; 0'], ['-4 ; –4', '4 ; -13']],
  ['geoTransform/tf.rotate/4', ['(-3, -6) ; (−3,−6)', '(3, 6) ; (6, 3) ; (-6, -3) ; (-3 -6)']],
  ['geoTransform/tf.dilate/1', ['(-5/2, 4) ; (-2.5, 4) ; (−5/2,8/2)', '(5/2, 4) ; (4, -5/2) ; (-2, 4) ; (-3, 9/2)']],
  ['geoTransform/tf.compose/1', ['(2, -1) ; ( 2 , −1 )', '(2, 7) ; (-2, 1) ; (-1, 2)']],
]

/** Never an answer, in any box. */
const JUNK = ['', '?', 'seven', '12345678901234567890', '1/0', '√', 'y = 2x + 1']

/** `right`: accepted. `fair`: accepted, or sent back without counting as a mistake. `not`: must not pass. A pattern: sent back with words that say this. */
type Want = 'right' | 'fair' | 'not' | RegExp

/** id, problem, part (from 0), what she types, what must happen. */
const FAULTS: readonly (readonly [string, string, number, string, Want])[] = [
  ['mixed-number', 'geoPolygonArea/ar.basic/i', 0, '76 1/2', 'fair'],
  ['mixed-number', 'geoSpecialRight/sp.special/c', 1, '19 1/2', 'fair'],
  ['mixed-number', 'geoCircleArea/ca.sector/2', 0, '7 1/2 π', 'fair'],
  ['mixed-number', 'geoTransform/tf.dilate/6', 0, '(4 1/2, -4 1/2)', 'fair'],
  ['mixed-number', 'geoTrigRatios/tr.ratio/3', 0, '2 1/3', /^(?!.*21\/3)/],
  ['rounded-tenth', 'geoSpecialRight/sp.special/3', 0, '2.8', 'fair'],
  ['rounded-tenth', 'geoCoordinate/cg.classify/1', 0, '1.7', 'fair'],
  ['rounded-point', 'geoCoordinate/cg.partition/5', 0, '(-2.83, 3.17)', 'fair'],
  ['rounding-named-radian', 'geoTrigRatios/tr.side/k', 0, '25', /nearest tenth/],
  ['plus-minus', 'geoCoordinate/cg.vector/1', 1, '±6', 'not'],
  ['plus-minus', 'geoTransform/tf.translate/1', 0, '±13', 'not'],
  ['plus-minus', 'geoCircleArea/ca.segment/1', 2, '4π ± 8', 'not'],
  ['plus-minus', 'geoCircleMeasures/cm.equation/1', 0, '(2, ±3)', 'not'],
  ['near-miss', 'geoCircleAngles/ia.inscribed/1', 0, '63.5', /^(?!.*Give the exact value)/],
  ['near-miss', 'geoPolygonArea/ar.basic/i', 0, '77.0', /^(?!.*Give the exact value)/],
  ['units', 'geoPolygonArea/ar.basic/1', 0, '12 in', 'right'],
  ['units', 'geoPolygonArea/ar.basic/a', 0, '169 cm²', 'right'],
  ['units', 'geoCircleArea/ca.circle/1', 0, '6π inches', 'right'],
  ['units', 'geoPrismsPyramids/sv.prism/3', 0, '441 ft^3', 'right'],
  ['units', 'geoTangentChords/tc.chords/1', 0, '6cm', 'right'],
  ['units', 'geoPythagorean/py.apply/3', 0, '31.24"', 'right'],
  ['wrong-unit', 'geoPythagorean/py.apply/1', 0, '222 cm', /^(?!.*not meters).*feet/],
  ['wrong-unit', 'geoPythagorean/py.apply/1', 0, '222 in', /feet/],
  ['wrong-unit', 'geoPythagorean/py.apply/2', 0, '37.6 cm', /meters/],
  ['comma-in-number', 'geoElevDepress/el.story/4', 0, '1,176.2', 'right'],
  ['comma-in-number', 'geoPolygonArea/ar.regular/i', 0, '2,184', 'right'],
  ['comma-in-number', 'geoPythagorean/py.side/1', 0, '10, 5', /^(?!.*[Pp]oint)/],
  ['full-stop', 'geoCircleArea/ca.circle/1', 0, '6π.', 'right'],
  ['full-stop', 'geoTransform/tf.reflect/1', 0, '(3, 1).', 'right'],
  ['full-stop', 'geoTrigRatios/tr.side/1', 0, '11.7.', 'right'],
  ['point-name', 'geoTransform/tf.reflect/1', 0, "A'(3, 1)", 'right'],
  ['point-name', 'geoTransform/tf.reflect/1', 0, 'A′ = (3, 1)', 'right'],
  ['point-name', 'geoCoordinate/cg.partition/2', 0, 'P(1, -2)', 'right'],
  ['approx-sign', 'geoTrigRatios/tr.side/1', 0, 'x ≈ 11.7', 'right'],
  ['approx-sign', 'geoPythagorean/py.apply/2', 0, '≈ 37.6 m', 'right'],
  ['name-in-words', 'geoTangentChords/tc.arcs/3', 0, 'arc AU = 116', 'right'],
  ['name-in-words', 'geoCircleAngles/ia.inscribed/1', 0, '<ACZ = 63', 'right'],
  ['name-in-words', 'geoPolygonArea/ar.basic/a', 0, 'Area = 169', 'right'],
  ['name-in-words', 'geoTrigRatios/tr.ratio/1', 0, 'tan U = 65/72', 'right'],
  ['name-in-words', 'geoPythagorean/py.side/1', 0, 'tc = 10', 'right'],
  ['look-alikes', 'geoTrigRatios/tr.angle/1', 0, '65º', 'right'],
  ['look-alikes', 'geoPythagorean/py.side/3', 0, '2•√34', 'right'],
  ['x-for-times', 'geoPythagorean/py.side/3', 0, '2 x √34', 'right'],
  ['dropped-zero', 'geoPythagorean/py.apply/9', 0, '41.4', /^(?!.*too far)/],
  // Beside every form the grader learned to read: a value one step away, written the same way, still does not pass.
  ['mixed-number', 'geoPolygonArea/ar.basic/i', 0, '76 1/3', 'not'],
  ['mixed-number', 'geoPolygonArea/ar.basic/i', 0, '-76 1/2', 'not'],
  ['mixed-number', 'geoCircleArea/ca.sector/2', 0, '7 1/2', 'not'],
  ['mixed-number', 'geoCircleArea/ca.sector/2', 0, '7 1/3 π', 'not'],
  ['mixed-number', 'geoTransform/tf.dilate/6', 0, '(4 1/2, 4 1/2)', 'not'],
  ['rounded-tenth', 'geoCoordinate/cg.classify/1', 0, '1.6', 'not'],
  ['rounded-tenth', 'geoCoordinate/cg.classify/1', 0, '1.7', 'not'],
  ['rounded-point', 'geoCoordinate/cg.partition/5', 0, '(-2.83, 3.18)', /^(?!.*(?:close|exact))/],
  ['rounded-point', 'geoCoordinate/cg.partition/5', 0, '(3.17, -2.83)', 'not'],
  ['units', 'geoPolygonArea/ar.basic/1', 0, '12 cm', /inches/],
  ['units', 'geoPolygonArea/ar.basic/a', 0, '169 cm', /square centimeters/],
  ['units', 'geoPolygonArea/ar.basic/a', 0, '168 cm²', 'not'],
  ['units', 'geoPrismsPyramids/sv.prism/3', 0, '441 ft²', /cubic feet/],
  ['units', 'geoTangentChords/tc.arcs/3', 0, '116 ft', /degrees/],
  ['units', 'geoAreaRatios/ra.similar/1', 0, '8/9 cm', 'not'],
  ['comma-in-number', 'geoPolygonArea/ar.regular/i', 0, '2,185', 'not'],
  ['comma-in-number', 'geoPolygonArea/ar.regular/i', 0, '21,84', 'not'],
  ['comma-in-number', 'geoPolygonArea/ar.regular/i', 0, '2,184; 3', /one number/],
  ['full-stop', 'geoTrigRatios/tr.side/1', 0, '11.8.', 'not'],
  ['point-name', 'geoTransform/tf.reflect/1', 0, "A'(1, 3)", 'not'],
  ['point-name', 'geoTransform/tf.reflect/1', 0, "A'3, 1", 'not'],
  ['approx-sign', 'geoTrigRatios/tr.side/1', 0, 'x ≈ 11.8', 'not'],
  ['approx-sign', 'geoPythagorean/py.side/3', 0, '≈ 11.66', 'not'],
  ['name-in-words', 'geoTrigRatios/tr.ratio/1', 0, 'cos U = 65/72', /tangent ratio/],
  ['name-in-words', 'geoTrigRatios/tr.ratio/1', 0, 'tan U = 72/65', 'not'],
  ['name-in-words', 'geoPolygonArea/ar.basic/a', 0, 'Area = 168', 'not'],
  ['name-in-words', 'geoPythagorean/py.side/1', 0, '2x = 10', 'not'],
  ['look-alikes', 'geoTrigRatios/tr.angle/1', 0, '66º', 'not'],
  ['x-for-times', 'geoPythagorean/py.side/3', 0, '34 x √2', 'not'],
  ['x-for-times', 'geoPythagorean/py.side/3', 0, '2x + √34', 'not'],
  ['dropped-zero', 'geoPythagorean/py.apply/9', 0, '41.3', 'not'],
]

function open(where: string) {
  const [moduleId, templateId, seed36] = where.split('/') as [ModuleId, string, string]
  const seed = parseInt(seed36, 36)
  const { answer } = generateProblem(moduleId, templateId, seed)
  if (answer.type !== 'geometry') throw new Error(`${where}: not geometry`)
  cleanup()
  resetStoreForTests()
  render(
    <MemoryRouter initialEntries={[problemPath(moduleId, templateId, seed)]}>
      <Routes>
        <Route path="/p/:moduleId/:templateId/:seed" element={<ProblemPage />} />
      </Routes>
    </MemoryRouter>,
  )
  return answer
}

/** Answers the open part, with the button or with the Enter key; says what was logged and what she reads. */
function check(stage: Stage, text: string, enter = false): { verdict: 'right' | 'wrong' | 'note'; message: string } {
  const form = document.querySelector('form')!
  if (stage.kind === 'choice') fireEvent.click(within(form).getByRole('radio', { name: text }))
  else fireEvent.change(form.querySelector('input')!, { target: { value: text } })
  const log = () => useStore.getState().events.flatMap((e) => (e.t === 'final_answer' ? [e.correct] : []))
  const before = log().length
  if (enter) fireEvent.submit(form)
  else fireEvent.click(form.querySelector('button[type=submit]')!)
  const added = log().slice(before)
  const message = document.querySelector('form [role=alert]')?.textContent ?? ''
  return { verdict: added.length === 0 ? 'note' : added[0] ? 'right' : 'wrong', message }
}

const split = (forms: string) => forms.split(' ; ')
const display = (stage: Stage) => stage.choices?.find((c) => c.id === stage.answerText)?.text ?? stage.answerText

beforeEach(() => resetStoreForTests())

describe('typed answers, geometry, second half', () => {
  it.each(TYPES.map(([where, ...parts]) => ({ where, parts })))('$where', ({ where, parts }) => {
    const answer = open(where)
    expect(parts).toHaveLength(answer.stages.length)
    answer.stages.forEach((stage, i) => {
      const [right, wrong] = parts[i]!.map(split) as [string[], string[]]
      // The screen hands the grader what she typed, letter for letter: the bulk goes straight to it, one of each kind is typed.
      if (stage.kind !== 'choice') {
        const grade = (text: string) => [text, gradeGeoStage(answer, stage.id, text).verdict]
        for (const text of right) expect(grade(`  ${text} `)).toEqual([`  ${text} `, 'correct'])
        for (const text of [...JUNK, ...wrong]) expect(grade(text)).not.toEqual([text, 'correct'])
        expect(check(stage, '').verdict).toBe('note')
      }
      expect(check(stage, wrong[0]!).verdict).not.toBe('right')
      // The first part with the button, a later one (or the only one of every other row) with the Enter key.
      expect(check(stage, right.at(-1)!, i > 0 || where.length % 2 === 0).verdict).toBe('right')
    })
  })
})

describe('known faults, geometry, second half', () => {
  it.each(FAULTS)('%s: %s part %i, typed %s', (_id, where, part, text, want) => {
    const answer = open(where)
    for (const stage of answer.stages.slice(0, part)) check(stage, display(stage))
    const got = check(answer.stages[part]!, text)
    if (want === 'right') expect(got).toMatchObject({ verdict: 'right' })
    else if (want === 'fair') expect(got).not.toMatchObject({ verdict: 'wrong' })
    else if (want === 'not') expect(got).not.toMatchObject({ verdict: 'right' })
    else expect(got.message).toMatch(want)
  })
})
