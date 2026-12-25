// @vitest-environment jsdom
// The trig lessons (32 types): the ways a student types a right answer, the wrong ones that must stay wrong, and one
// row per known fault on the real screen (FAULTS, by its id). Seeds are in base 36, as in a problem's URL.
import { cleanup, fireEvent, render } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import { gradeAmPart } from '@/content/modules/angleMeasure'
import { gradeItPart } from '@/content/modules/inverseTrig'
import { gradeOtPart } from '@/content/modules/obliqueTriangles'
import { gradeOgPart } from '@/content/modules/otherTrigGraphs'
import { gradeRtPart } from '@/content/modules/rightTriangle'
import { gradeSgPart } from '@/content/modules/sinusoids'
import { gradeTePart } from '@/content/modules/trigEquations'
import { gradeTfPart } from '@/content/modules/trigFormulas'
import { gradeTiPart } from '@/content/modules/trigIdentities'
import { gradeUcPart } from '@/content/modules/unitCircle'
import { verifyTrigStep } from '@/engine/trig'
import { trigIdentitiesStepContext } from '@/problem/cardSources'
import { problemPath } from '@/problem/url'
import type { ModuleId } from '@/shared/types'
import { resetStoreForTests, useStore } from '@/store'
import ProblemPage from '../Problem'

interface Part {
  id: string
  kind: string
  answerText: string
  forms: string[]
  traps: { text: string }[]
  choices?: { value: string }[]
}
type Grade = { verdict: string; message?: string; witness?: string }
type Grader = (answer: never, partId: string, typed: string) => Grade

const GRADERS: Record<string, Grader> = {
  angleMeasure: gradeAmPart as Grader,
  rightTriangle: gradeRtPart as Grader,
  unitCircle: gradeUcPart as Grader,
  sinusoids: gradeSgPart as Grader,
  otherTrigGraphs: gradeOgPart as Grader,
  inverseTrig: gradeItPart as Grader,
  trigIdentities: gradeTiPart as Grader,
  trigFormulas: gradeTfPart as Grader,
  trigEquations: gradeTePart as Grader,
  obliqueTriangles: gradeOtPart as Grader,
}

/** Every type with typed boxes or choices, with seeds whose answers differ in kind. */
const TYPES = `angleMeasure/am.convert/1,3,8 angleMeasure/am.coterminal/1 angleMeasure/am.reference/1,2 angleMeasure/am.arc/1,6,7
rightTriangle/rt.ratios/1,2 rightTriangle/rt.special/2,6 rightTriangle/rt.side/1 rightTriangle/rt.angle/1
unitCircle/uc.exact/1,6 unitCircle/uc.point/1,7 unitCircle/uc.given/1,2 unitCircle/uc.solve/1,2
sinusoids/sg.features/1,7 sinusoids/sg.equation/1,3 sinusoids/sg.model/1,3
otherTrigGraphs/og.features/1,6,7 otherTrigGraphs/og.match/1 inverseTrig/it.evaluate/1,3,4,6 inverseTrig/it.compose/3,6,7
trigIdentities/ti.express/1,2 trigFormulas/ta.sumdiff/1,2 trigFormulas/ta.double/1 trigFormulas/ta.half/1,4
trigEquations/te.linear/1,4 trigEquations/te.factor/1,q obliqueTriangles/ot.sines/1 obliqueTriangles/ot.ambiguous/1,3
obliqueTriangles/ot.cosines/1 obliqueTriangles/ot.area/1 obliqueTriangles/ot.choose/1`
  .split(/\s+/)
  .map((row) => row.split('/') as [string, string, string])

function problem(moduleId: string, templateId: string, seed: string) {
  const p = generateProblem(moduleId as ModuleId, templateId, parseInt(seed, 36))
  return { p, stages: (p.answer as unknown as { stages: Part[] }).stages, path: problemPath(moduleId as ModuleId, templateId, parseInt(seed, 36)) }
}

const JUNK = ['', '?', 'hello', '12345678901234567890']

/** The same answer in the ways she types it, then the slips the box must turn away. */
function forms(part: Part): { right: string[]; wrong: string[] } {
  const a = part.answerText
  const traps = part.traps.map((t) => t.text)
  if (part.kind === 'choice') return { right: [a], wrong: part.choices!.map((c) => c.value).filter((v) => v !== a) }
  const typed = [a, ` ${a} `, `${a}.`, a.replace(/ /g, ''), a.replace(/-/g, '−'), a.replace(/π/g, 'pi'), a.replace(/√(\d+)/g, 'sqrt($1)'), ...part.forms]
  const junk = [...JUNK, ...traps]
  if (part.kind === 'angles' || (part.kind === 'family' && a.includes(','))) {
    const list = a.replace(/x = /g, '').split(', ')
    const right = [...typed, list.join(' and '), [...list].reverse().join(','), `x = ${list.join(', ')}`, list.map((v) => `x = ${v}`).join(' or '), list.join('; ')]
    return { right, wrong: [...junk, list.slice(1).join(', '), `${list.join(', ')}, 1`, `-(${list[0]})`] }
  }
  if (part.kind === 'family') {
    const flat = a.replace('kπ', 'πk')
    return { right: [...typed, flat, flat.replace('x = ', ''), a.replace(/k/g, 'n'), `${a}, k an integer`], wrong: [...junk, a.replace(/ \+.*/, ''), a.replace('kπ', 'k')] }
  }
  if (part.kind === 'interval') {
    const right = [...typed, a.replace(/∞/g, 'inf').replace('∪', 'U')]
    const ends = /^\[(.+), (.+)\]$/.exec(a)
    if (ends) right.push(`${ends[1]} ≤ y ≤ ${ends[2]}`, `${ends[1]}<=y<=${ends[2]}`)
    return { right, wrong: [...junk, a.replace('[', '('), a.replace(']', ')'), ends ? `[${ends[2]}, ${ends[1]}]` : '(-∞, ∞)'] }
  }
  if (part.kind === 'points') return { right: [...typed, a.replace(/\), /g, '); ')], wrong: [...junk, a.replace(/, \([^(]*$/, ''), `${a}, (9, 9)`] }
  if (part.kind === 'shift') {
    if (a === 'none') return { right: [...typed, 'None', 'no phase shift', '0'], wrong: [...junk, '1 right'] }
    const [size, way] = a.split(' ') as [string, string]
    return { right: [...typed, `${way} ${size}`, `${size} to the ${way}`, `${size} units to the ${way}`], wrong: [...junk, `${size} ${way === 'left' ? 'right' : 'left'}`, `${size} up`] }
  }
  if (part.kind === 'midline') return { right: [...typed, a.replace('y = ', ''), a.replace('y', 'Y')], wrong: [...junk, a.replace('y', 'x'), `${a}1`] }
  if (part.kind === 'function' || a.includes('=')) {
    const right = part.kind === 'function' && a.includes('=') ? [a.replace(/^\S+/, 'y'), a.replace(/cos|sin/, (f) => f.toUpperCase())] : []
    return { right: [...typed, ...right], wrong: [...junk, a.includes('=') ? `${a} + 1` : `(${a}) + 1`] }
  }
  if (/[a-z]/.test(a)) return { right: ['undefined', 'DNE', 'does not exist', 'No Value', ' none. '], wrong: [...JUNK, '0', 'π', ...traps] }
  const right = [...typed, `+${a}`.replace('+-', '-'), `(${a})`, `(${a}).`, `x = ${a}`, `x ≈ ${a}`, `= ${a}`, `The answer is ${a}`]
  if (/^-?\d+\/\d+$/.test(a)) right.push(a.replace(/(\d+)\/(\d+)/, (_, n, d) => `${2 * n}/${2 * d}`), a.replace('/', '÷'))
  const wrong = [...junk, `2x = ${a}`, `not ${a}`, `±${a}`, `-(${a})`, `(${a}) + 1`, `${a}%`]
  if (part.kind === 'decimal') wrong.push(a.replace(/\.\d*[1-9]\d*$/, ''), a.replace(/(\d)$/, (d) => String((Number(d) + 5) % 10)))
  return { right, wrong }
}

describe.each(TYPES)('%s %s, seeds %s', (moduleId, templateId, seeds) => {
  it('takes her ways of writing it and turns the slips away', () => {
    const got: string[] = []
    for (const seed of seeds.split(',')) {
      const { p, stages } = problem(moduleId, templateId, seed)
      for (const part of stages) {
        const { right, wrong } = forms(part)
        const grade = (t: string) => GRADERS[moduleId]!(p.answer as never, part.id, t)
        for (const t of new Set(right)) if (grade(t).verdict !== 'correct') got.push(`${seed} ${part.id}: refused «${t}» (${grade(t).message ?? grade(t).witness})`)
        for (const t of new Set(wrong)) if (!right.includes(t) && grade(t).verdict === 'correct') got.push(`${seed} ${part.id}: accepted «${t}» for ${part.answerText}`)
      }
    }
    expect(got).toEqual([])
  })
})

/** The two line-by-line types: the next line she writes, after the start of the problem. */
const LINES: [string, string, string[], string[]][] = [
  ['ti.simplify', '2', ['sin x', 'sinx', 'Sin(x)', '(sin x)^2/sin x', 'sin²x/sinx', '(1/cosx − cosx)·cot(x)', '((1-cos^2(x))/cos x)(cos x ÷ sin x)', 'secx cotx - cosx cotx'], ['-sin x', 'cos x', '1', '1/sin x', '√(sin²x)']],
  ['ti.verify', '2', ['cosx(1+sinx)/(1-sin^2x)', '(1+sin x)/cos x', '1/cos x + sin x/cos x', '(cos x + cos x sin x)/(1 - sin² x)'], ['sec x + tan x', 'cos x/1 - cos x/sin x', 'sec x tan x', 'cos x/(1 + sin x)']],
]

it.each(LINES)('trigIdentities %s, seed %s: takes her lines and turns the slips away', (templateId, seed, right, wrong) => {
  const { p } = problem('trigIdentities', templateId, seed)
  const check = (t: string) => verifyTrigStep(p.start ?? '', t, trigIdentitiesStepContext(p)!).verdict
  expect(right.filter((t) => check(t) !== 'equivalent')).toEqual([])
  expect([...wrong, ...JUNK].filter((t) => check(t) === 'equivalent')).toEqual([])
})

/**
 * More ways of writing, box by box: taken, sent back uncounted with these words, or counted as a mistake (a pattern id
 * when the app names one). The near misses stand beside each form.
 */
const BOXES: [type: string, seed: string, box: string, taken: string[], back: [string, RegExp][], counted: [string, string | null][]][] = [
  ['rightTriangle/rt.side', '1', 'x', ['(39.02)', '+39.02', 'x ≈ 39.02', 'x is 39.02', '39.02 = x', 'height = 39.02.'], [['x', /x = and the number/], ['1951/50', /asks for a decimal/], ['39.02 cm²', /unit/], ['2x = 39.02', /name, an equals sign/], ['±39.02', /choose the sign/]], [['(-39.02)', null], ['x ≈ 40', null]]],
  ['obliqueTriangles/ot.sines', '1', 'third', ['∠C = 59°', 'angle C = 59', 'C ≈ 59°', 'm∠C=59°.'], [['59 units', /without a unit/], ['twice C = 59', /name, an equals sign/]], [['m∠C = 58°', null]]],
  ['obliqueTriangles/ot.sines', '1', 'side', ['side a = 18.6', 'a ≈ 18.6', '(18.6)', '18.6 units'], [['18.6 square units', /unit/], ['18.6°', /degree sign/], ['93/5', /asks for a decimal/]], [['a ≈ 18.2', null]]],
  ['obliqueTriangles/ot.area', '1', 'area', ['194 units²', '194 sq. units', '194 units^2', '194 units squared', 'area = 194.0', 'Area: 194.0'], [['194 units', /unit/], ['194 cm', /unit/]], [['area = 184.0', null]]],
  ['angleMeasure/am.arc', '6', 'answer', ['4805π/18 ft squared', '4805π/18 sq feet', '4805π/18 sq. ft.', '4805π/18 square foot'], [['4805π/18 ft', /unit/], ['4805π/18 cm²', /unit/]], [['4806π/18 ft²', null]]],
  ['rightTriangle/rt.special', '6', 'y', ['4 1/2', '4.5', 'y = 4 1/2'], [['4 3/2', /operation between/], ['y ≈', /after the equals sign/]], [['-4 1/2', null], ['5 1/2', null]]],
  ['sinusoids/sg.features', '1', 'period', ['period = 3π', '3π units'], [['540', /in degrees/], ['540°', /in degrees/]], [['541', null], ['3', null]]],
  ['sinusoids/sg.features', '1', 'shift', ['moved right π/2', 'shifts π/2 to the right', 'π/2, right', 'right π/2 units', 'π/2 radians right', 'It shifts to the right by π/2.'], [['90 right', /in degrees/], ['right', /size of the shift/], ['left right π/2', /size of the shift/]], [['shifts left π/2', 'trig_shift_wrong_way'], ['moved right π/3', 'trig_shift_not_divided'], ['there is no phase shift', null]]],
  ['sinusoids/sg.features', '7', 'shift', ['there is none', 'it does not shift', '0 units', 'No shift.'], [['it does not shift π/2', /read/]], [['shifts right π/2', null]]],
  ['sinusoids/sg.features', '1', 'range', ['1 ≤ f(x) ≤ 5', 'y ∈ [1, 5]', 'Range: [1, 5]', '{y | 1 ≤ y ≤ 5}', 'y ≥ 1, y ≤ 5'], [['1 to 5', /interval/], ['1, 3', /^[^\d]*$/], ['1; 3', /^[^\d]*$/], ['between', /^[^\d]*$/]], [['y ∈ (1, 5)', null], ['1 < f(x) ≤ 5', null], ['y ≤ 1, y ≥ 5', null]]],
  ['sinusoids/sg.features', '1', 'midline', ['3 = y', 'the midline is y = 3'], [['3 = x', /horizontal line/], ['x = 3', /horizontal line/], ['f = 3', /y/]], [['x-axis', 'trig_midline_zero'], ['the x-axis', 'trig_midline_zero'], ['y = -3', null]]],
  ['sinusoids/sg.features', '3', 'midline', ['x-axis', 'the x-axis', 'y = 0', '0 = y'], [['0 = x', /horizontal line/], ['y-axis', /horizontal line/]], [['y = 1', null]]],
  ['sinusoids/sg.equation', '2', 'equation', ['y = ½cos(2(x - π/4)) + 1', 'y = ½ cos(2(x - ¼π)) + 1', 'y = 1⁄2 cos(2(x - π/4)) + 1'], [], [['y = ¼cos(2(x - π/4)) + 1', null], ['y = 1½cos(2(x - π/4)) + 1', null]]],
  ['unitCircle/uc.exact', '6', 'answer', ['-½', '−½', '-1∕2'], [], [['½', 'trig_sign_quadrant'], ['-¼', null], ['-1½', null]]],
  ['rightTriangle/rt.ratios', 'd', 'tan', ['¾', '3⁄4'], [], [['¼', null], ['1¾', null]]],
  ['otherTrigGraphs/og.features', '6', 'range', ['f(x) ≤ -4 or f(x) ≥ -2', 'y ≤ -4, y ≥ -2'], [], [['y ≥ -4, y ≤ -2', 'trig_sec_range_as_sinusoid'], ['y ∈ (-∞, -4) ∪ (-2, ∞)', null]]],
  ['otherTrigGraphs/og.features', '6', 'asymptotes', ['±π/4', 'x ∈ {-π/4, π/4}', 'x1 = -π/4, x2 = π/4', 'x = -π/4, and x = π/4.'], [['-0.79, 0.79', /calculator decimals/], ['0.79', /calculator decimals/], ['-45, 45', /in degrees/], ['(-π/4, π/4)', /without brackets or parentheses/]], [['±π/3', null], ['-0.5, 0.5', null], ['-45, 46', null]]],
  ['otherTrigGraphs/og.features', '1', 'asymptotes', ['x = π/2 ± kπ', '±π/2 + kπ'], [['x = 1.57 + 3.14k', /calculator decimals/], ['90 + 180k', /in degrees/]], [['1.57 + 1.57k', null], ['90 + 90k', null]]],
  ['otherTrigGraphs/og.features', '7', 'asymptotes', ['-1/3, 1 2/3'], [['-0.333, 1.667', /calculator decimals/]], [['-1/3, 1 1/3', null]]],
  ['unitCircle/uc.solve', '1', 'solutions', ['240°, and 300°', '{240, 300}', 'θ = 240° or θ = 300°.', 'θ ∈ {240°, 300°}'], [['[240, 300]', /without brackets or parentheses/], ['±60', /instead of ±/]], [['240°, and 310°', null]]],
  ['trigEquations/te.linear', '1', 'isolate', ['sin x = .5', 'sin(x) = 0.50', '0.5 = sin x.'], [['sin x - 1/2 = 0', /by itself/], ['sin θ = 1/2', /variable here is x/], ['1/2', /equals sign/]], [['sin x = -1/2', null], ['cos x = 0.5', null]]],
  ['trigEquations/te.linear', '1', 'solutions', ['π/6 and 5π/6', 'x1 = π/6, x2 = 5π/6', '1/6 π, 5/6 π', 'π/6, 5 π/6'], [['π/6 5π/6', /Put a comma/], ['0.52, 2.62', /not decimals/], ['0.17π, 0.83π', /not decimals/], ['30, 150', /multiple of π/]], [['π/6', 'te_one_quadrant'], ['0.5π, 5π/6', null]]],
  ['trigEquations/te.factor', '1', 'all', ['x = π/2, 7π/6, or 11π/6', '0.5π, 7π/6, 11π/6'], [['(π/2, 7π/6, 11π/6)', /without brackets or parentheses/]], [['π/2', null], ['7π/6, 11π/6', null], ['7π/6', 'te_one_quadrant'], ['π/2, 11π/6', 'te_one_quadrant'], ['π/2, 7π/6, 5π/6', null]]],
  ['inverseTrig/it.evaluate', '4', 'value', ['not possible', 'impossible', 'no solution', 'There is no value', 'it is undefined', 'no such angle', 'N/A', 'error'], [['maybe', /read/]], [['0', 'trig_inverse_outside_domain']]],
  ['inverseTrig/it.evaluate', '1', 'value', [], [], [['no solution', null]]],
  ['trigFormulas/ta.sumdiff', '1', 'value', [], [['0.259', /exact value/]], []],
  ['trigIdentities/ti.express', '4', 'expr', ['√(1 - sin²θ).', 'sqrt(1 - (sin θ)^2)', '√(1 - SIN²Θ)'], [['√(1 - sin θ²)', /sine of θ²/], ['√(1 - sin(θ^2))', /sine of θ²/], ['±√(1 - sin²θ)', /one sign/], ['hello', /can’t read/]], [['√(1 - sin θ)', 'trig_pythag_no_square']]],
]

it.each(BOXES)('%s, seed %s, box %s: taken, sent back, counted', (type, seed, box, taken, back, counted) => {
  const [moduleId, templateId] = type.split('/') as [string, string]
  const { p } = problem(moduleId, templateId, seed)
  const grade = (t: string) => GRADERS[moduleId]!(p.answer as never, box, t) as Grade & { mistake?: string }
  const got: string[] = []
  for (const t of taken) if (grade(t).verdict !== 'correct') got.push(`refused «${t}» (${grade(t).message ?? grade(t).witness})`)
  for (const [t, words] of back) if (grade(t).verdict !== 'invalid' || !words.test(grade(t).message!)) got.push(`«${t}» was ${grade(t).verdict}: ${grade(t).message ?? grade(t).witness}`)
  for (const [t, id] of counted) {
    const g = grade(t)
    if (g.verdict !== (id ? 'mistake' : 'wrong') || (id && g.mistake !== id)) got.push(`«${t}» was ${g.verdict} ${g.mistake ?? ''}: ${g.message ?? g.witness}`)
  }
  expect(got).toEqual([])
})

/** id, type, seed, box (`line`: the next line of a step type), what she types, and what the screen may not do with it:
 *  'take': the answer is right and has to be taken; a pattern: she may be sent back, uncounted, but not with these words. */
const FAULTS: [string, string, string, string, string, 'take' | RegExp][] = [
  ['decimal-brackets', 'rightTriangle/rt.side', '1', 'x', '(39.02)', 'take'],
  ['graph-list-decimals', 'otherTrigGraphs/og.features', '6', 'asymptotes', '-0.785, 0.785', /not the vertical asymptotes/],
  ['graph-degrees', 'sinusoids/sg.features', '1', 'period', '540°', /number, not an angle/],
  ['graph-degrees', 'otherTrigGraphs/og.features', '1', 'asymptotes', 'x = 90 + 180k', /not the vertical asymptotes/],
  ['square-after-angle', 'trigIdentities/ti.express', '4', 'expr', '√(1 - sinθ^2)', /^✗ Not quiteSolve/],
  ['square-after-angle', 'trigIdentities/ti.verify', '1', 'line', '1 - sinx^2', /fundamental identity applies/],
  ['guessed-slip', 'trigIdentities/ti.verify', '2', 'line', 'sec x', /reciprocal of sin is csc/],
  ['one-factor-only', 'trigEquations/te.factor', '1', 'all', 'π/2', /One quadrant is not the whole list/],
  ['trailing-stop', 'rightTriangle/rt.ratios', '1', 'side', '√29.', 'take'],
  ['trailing-stop', 'trigEquations/te.factor', '1', 'first', '7π/6, 11π/6.', 'take'],
  ['trailing-stop', 'trigIdentities/ti.simplify', '2', 'line', 'sin x.', 'take'],
  ['trailing-stop', 'sinusoids/sg.features', '1', 'range', '[1, 5].', 'take'],
  ['garbled-cant', 'trigIdentities/ti.express', '1', 'expr', '±√(csc²θ − 1)', /can’θ/],
  ['approx-label', 'obliqueTriangles/ot.cosines', '1', 'angle', 'A ≈ 42.9°', 'take'],
  ['point-words', 'rightTriangle/rt.side', '1', 'x', 'x ≈ 39.02', /numbers of this point/],
  ['point-words', 'unitCircle/uc.solve', '2', 'solutions', 'x ∈ {5π/6, 11π/6}', /numbers of this point/],
  ['long-name', 'obliqueTriangles/ot.sines', '1', 'third', 'm∠C = 59°', 'take'],
  ['units-word', 'obliqueTriangles/ot.area', '1', 'area', '194.0 square units', 'take'],
  ['units-word', 'angleMeasure/am.arc', '6', 'answer', '4805π/18 feet²', 'take'],
  ['isolate-half', 'trigEquations/te.linear', '1', 'isolate', 'sin x = 0.5', 'take'],
  ['isolate-name', 'trigEquations/te.linear', '1', 'isolate', '2 sin x = 1', /^This doesn’t count as an attemptName the function/],
  ['mixed-number', 'rightTriangle/rt.special', '6', 'y', '4 1/2', /Put an operation between/],
  ['range-words', 'sinusoids/sg.features', '1', 'range', '1 ≤ f(x) ≤ 5', /1 isn't a set/],
  ['range-words', 'otherTrigGraphs/og.features', '6', 'range', 'y ∈ (-∞, -4] ∪ [-2, ∞)', 'take'],
  ['shift-words', 'sinusoids/sg.features', '1', 'shift', 'shifts right π/2', 'take'],
  ['no-shift-words', 'sinusoids/sg.features', '7', 'shift', 'There is no phase shift', 'take'],
  ['list-comma-and', 'trigEquations/te.factor', '1', 'all', 'π/2, 7π/6, and 11π/6', 'take'],
  ['list-brackets', 'unitCircle/uc.solve', '1', 'solutions', '(240°, 300°)', /missing its partner/],
  ['points-in-braces', 'sinusoids/sg.features', '7', 'keypoints', '{(0, -3), (π/3, -2), (2π/3, -3), (π, -4), (4π/3, -3)}', /Write each point in parentheses/],
  ['plus-minus', 'otherTrigGraphs/og.features', '6', 'asymptotes', 'x = ±π/4', 'take'],
  ['none-words', 'inverseTrig/it.evaluate', '4', 'value', 'not possible', /Type a number/],
]

// Plain selectors, not getByRole: the role queries take most of this file's time.
const press = () => fireEvent.click([...document.querySelectorAll('button')].find((b) => /^Check( this line)?$/.test(b.textContent!.trim()))!)
function send(typed: string) {
  fireEvent.change(document.querySelector('form input:not([type=radio]):not(:disabled)')!, { target: { value: typed } })
  press()
}

const tries = () => useStore.getState().events.filter((e) => ['final_answer', 'step_accepted', 'step_rejected'].includes(e.t))

/** Opens the problem, answers the boxes before this one rightly, types into it and reads what the screen says. */
function onScreen(type: string, seed: string, box: string, typed: string): { taken: boolean; says: string } {
  const [moduleId, templateId] = type.split('/') as [string, string]
  const { stages, path } = problem(moduleId, templateId, seed)
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/p/:moduleId/:templateId/:seed" element={<ProblemPage />} />
      </Routes>
    </MemoryRouter>,
  )
  if (box === 'line') send(typed)
  else {
    for (const part of stages) {
      if (part.id === box) {
        send(typed)
        break
      }
      if (part.kind === 'choice') {
        const i = part.choices!.findIndex((c) => c.value === part.answerText)
        fireEvent.click(document.querySelectorAll('form input[type=radio]:not(:disabled)')[i]!)
        press()
      } else send(part.answerText)
    }
  }
  const last = tries().at(-1)
  const says = [...document.querySelectorAll('[role=alert]')].map((e) => e.textContent).join(' ')
  return { taken: !says && (last?.t === 'step_accepted' || (last?.t === 'final_answer' && last.correct)), says }
}

describe('known faults, on the screen', () => {
  beforeEach(() => {
    cleanup()
    resetStoreForTests()
  })

  it.each(FAULTS)('%s: %s seed %s, %s, «%s»', (_id, type, seed, box, typed, fault) => {
    const { taken, says } = onScreen(type, seed, box, typed)
    if (fault === 'take') expect(says).toBe('')
    else expect(says).not.toMatch(fault)
    if (fault === 'take') expect(taken).toBe(true)
  }, 60_000)
})
