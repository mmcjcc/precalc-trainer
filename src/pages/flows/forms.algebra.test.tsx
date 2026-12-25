// @vitest-environment jsdom
// The ways a student writes a right answer, on the real screen, for the 39 types from quadratics to exponential models.
// In FOUND, each row is a form that was refused or misread once: it must be right, or sent back uncounted with a message that helps.
import { cleanup, fireEvent, render } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ModuleId } from '@/shared/types'
import { problemPath } from '@/problem/url'
import { resetStoreForTests, useStore } from '@/store'
import ProblemPage from '../Problem'

const MODULE: Record<string, ModuleId> = {
  cs: 'quadratics', opt: 'optimization', sd: 'polyDivision', ld: 'polyDivision', pz: 'polyZeros', rf: 'rationalFns', sc: 'signCharts',
  cx: 'complexNums', lf: 'logForms', lp: 'logProperties', ee: 'expLogEquations', eg: 'expLogGraphs', em: 'expModels',
}
interface At {
  type: string
  seed: number
  box: string
  /** Stage to open first (0 when left out). */
  stage?: number
  /** Right lines typed first, in "Next line". */
  lines?: string[]
  /** Right answers for the other boxes and choices checked together with this one. */
  fill?: Record<string, string>
  pick?: string[]
  /** The answer must finish the problem, not only be kept. */
  done?: boolean
}
const at = (type: string, seed: number, box: string, more: Partial<At> = {}): At => ({ type, seed, box, ...more })

beforeEach(() => resetStoreForTests())
afterEach(cleanup)

function tally() {
  const n = { right: 0, counted: 0, done: 0 }
  for (const e of useStore.getState().events) {
    if (e.t === 'step_accepted' || (e.t === 'final_answer' && e.correct)) n.right++
    if (e.t === 'step_rejected' || (e.t === 'final_answer' && !e.correct)) n.counted++
    if (e.t === 'problem_done') n.done++
  }
  return n
}
function open(type: string, seed: number, stage = 0) {
  cleanup()
  resetStoreForTests()
  const id = MODULE[type.split('.')[0]!]!
  if (stage) {
    // The stage is read when the page opens.
    const first = show(id, type, seed)
    useStore.getState().setFinal({ polyStage: stage })
    first.unmount()
  }
  show(id, type, seed)
}
const show = (id: ModuleId, type: string, seed: number) =>
  render(
    <MemoryRouter initialEntries={[problemPath(id, type, seed)]}>
      <Routes>
        <Route path="/p/:moduleId/:templateId/:seed" element={<ProblemPage />} />
      </Routes>
    </MemoryRouter>,
  )
const alerts = () => [...document.querySelectorAll('[role=alert]')].map((x) => x.textContent).join(' ')
// Plain DOM look-ups: queries by role take most of a second on this page.
const inputs = (radio: boolean) => [...document.querySelectorAll('input')].filter((x) => (x.type === 'radio') === radio)
function input(name: string, radio = false): HTMLInputElement {
  const el = inputs(radio).find((x) => (x.getAttribute('aria-label') ?? x.labels?.[0]?.textContent)?.trim() === name)
  if (!el) throw new Error(`no ${radio ? 'choice' : 'box'} "${name}" on the screen`)
  return el
}
function press(name: string) {
  const el = [...document.querySelectorAll('button')].find((x) => x.textContent?.trim() === name)
  if (!el) throw new Error(`no button "${name}" on the screen`)
  fireEvent.click(el)
}
const put = (box: string, value: string) => fireEvent.change(input(box), { target: { value } })
/** Types into a box and presses Enter. */
function enter(box: string, text: string) {
  put(box, text)
  fireEvent.submit(input(box).form!)
}
/** What the screen makes of these answers, typed one after another; a right one is followed by a fresh problem. */
function answers(a: At, texts: readonly string[]) {
  let onScreen = false
  return texts.map((text) => {
    if (!onScreen) {
      open(a.type, a.seed, a.stage)
      for (const line of a.lines ?? []) enter('Next line', line)
      for (const [box, v] of Object.entries(a.fill ?? {})) put(box, v)
      for (const name of a.pick ?? []) fireEvent.click(input(name, true))
    }
    const before = tally()
    enter(a.box, text)
    const now = tally()
    const right = now.right > before.right && (!a.done || now.done > 0)
    onScreen = !right
    return { text, verdict: right ? 'right' : now.counted > before.counted ? 'counted wrong' : 'sent back', says: alerts() }
  })
}

const LOG1 = ['x(x - 5) = 36']
const VERTEX: Partial<At> = { fill: { Vertex: '(-3, -37)', 'Axis of symmetry': 'x = -3', 'Minimum or maximum value': '-37' }, pick: ['up', 'minimum'] }
/** where, forms that are right, answers that are not */
const TYPES: [At, string[], string[]][] = [
  [at('cs.form', 1, 'Next line', { done: true }), ['-2(x - 2)^2 + 20', 'y=20-2(x-2)^2'], ['-2(x + 2)^2 + 20']],
  [at('cs.vertex', 1, 'Vertex', VERTEX), ['-3, -37'], ['(-37, -3)']],
  [at('cs.vertex', 1, 'Axis of symmetry', VERTEX), ['X = -3.'], ['x = 3']],
  [at('opt.wall', 1, 'x', { stage: 3 }), ['26.7 ft', '80/3'], ['80']],
  [at('opt.pens', 104, 'Secondary equation'), ['3x + 4y = 550'], ['6x + 4y = 1100']],
  [at('opt.numbers', 1, 'x', { stage: 3 }), ['x = 40'], ['20']],
  [at('opt.revenue', 1, 'Price x', { stage: 3 }), ['$23.00'], ['20.50']],
  [at('sd.table', 1, 'Top row of the table'), ['2 3 -1 -1'], ['2, 3, 1, 1']],
  [at('sd.table', 1, 'Quotient', { stage: 2, fill: { Remainder: '-25' } }), ['8 - 3x + 2x^2'], ['2x^2 + 3x + 8']],
  [at('sd.value', 1, 'f(−1) =', { stage: 1 }), ['6.0'], ['-6']],
  [at('sd.factor', 1, 'Bottom row of your table'), ['1,-2,5,-20'], ['1, 2, 5, 0']],
  [at('ld.long', 1, 'That term times the divisor', { fill: { 'First term of the quotient': 'x' } }), ['-x + x^3'], ['x^3 + x']],
  [at('pz.build', 1, 'Formula for f(x)'), ['y = 3(x-4)(x+3)(x+1)^2'], ['(x + 3)(x + 1)^2(x - 4)']],
  [at('pz.rational', 1, 'Possible rational zeros'), ['±(1, 2, 4, 1/2)'], ['1, 2, 4, 1/2']],
  [at('pz.rational', 1, 'Rational zeros of f', { stage: 1 }), ['x = -0.5, x = -1, x = -4'], ['4, 1, 1/2']],
  [at('rf.features', 1155, 'Domain'), ['x != -1, x != 4/3, x != 4'], ['(-inf, inf)']],
  [at('rf.features', 1155, 'Vertical asymptotes', { stage: 1 }), ['x=4 and x=-1'], ['x = -1, x = 4/3, x = 4']],
  [at('rf.features', 2, 'Holes', { stage: 2 }), ['None'], ['(3, 0)']],
  [at('rf.features', 1155, 'x-intercepts', { stage: 4 }), ['(5,0)'], ['(0, 5)']],
  [at('rf.asymptote', 253, 'Horizontal or slant asymptote'), ['y=1.5'], ['y = 0']],
  [at('rf.equation', 2, 'Solution set'), ['{-4}', 'x = -4'], ['4']],
  [at('sc.poly', 799, 'Solution set'), ['0 ≤ x ≤ 4'], ['(0, 4)']],
  [at('sc.rational', 1213, 'Solution set'), ['x > 5 or -5/3 < x < 4/3'], ['[-5/3, 4/3] U [5, inf)']],
  [at('sc.chart', 735, 'Critical numbers'), ['-2.5, -2/3, 4/3, 4'], ['-5/2, 4']],
  [at('cx.arith', 1, 'Answer'), ['-18i + 46'], ['46', '46 + 18i']],
  [at('cx.divide', 1, 'Answer'), ['(11 - 13i)/20'], ['11/20 + 13/20 i']],
  [at('cx.powers', 1, 'Answer'), ['-12'], ['12']],
  [at('cx.quadratic', 1, 'Answer'), ['-1/2 ± i/2', '-1/2 - i/2, -1/2 + i/2'], ['0, -1']],
  [at('cx.zeros', 1, 'Answer'), ['3, -4 ± 2i'], ['3, -4 + 2i']],
  [at('lf.value', 1, 'Answer'), ['8/6'], ['2']],
  [at('lf.convert', 2, 'Answer'), ['64 = 4^(2x)'], ['64^(2x) = 4']],
  [at('lf.decimal', 1, 'Answer'), ['1.416'], ['0.7063']],
  [at('lp.expand', 1, 'Next line', { done: true }), ['ln(x)/2 - 4ln(y)'], ['ln(x)/2 + 4ln(y)']],
  [at('lp.condense', 1, 'Next line', { done: true }), ['log(y^2+4y)'], ['log(2y + 4)']],
  [at('ee.exponential', 1, 'Answer', { lines: ['x = log_3(13)'] }), ['ln(13)/ln(3)'], ['13/3']],
  [at('ee.logarithmic', 1, 'Answer', { lines: LOG1 }), ['x=9'], ['x = -4 or x = 9']],
  [at('ee.quadratic', 1, 'Answer', { lines: ['2^x = 1 or 2^x = 8'] }), ['0, 3'], ['1, 8']],
  [at('eg.features', 1, 'Range', { stage: 1 }), ['y > -6'], ['(-inf, inf)']],
  [at('eg.inverse', 1, 'f⁻¹(x)'), ['y = 1 + 2^(x/2 - 1)'], ['2^((x - 1)/2) + 2']],
  [at('em.interest', 1, 'Balance'), ['$20,537.41'], ['15462.50']],
  [at('em.halflife', 1, 'Age'), ['about 11,797 years'], ['5730']],
  [at('em.growth', 2, 'k, exactly'), ['(ln 1.5)/6'], ['ln(3/2)']],
]
describe('forms of a right answer, and wrong answers', () => {
  it.each(TYPES.map((r) => [`${r[0].type} ${r[0].box}`, ...r] as const))('%s', (_name, where, right, wrong) => {
    const said = answers(where, [...wrong, ...right]).map((r) => `${r.text}: ${r.verdict}`)
    expect(said).toEqual([...wrong.map((t) => `${t}: counted wrong`), ...right.map((t) => `${t}: right`)])
  })
  it('pz.zeros: zeros in any order, a wrong multiplicity refused', () => {
    for (const [mult, verdict] of [['1', 'right'], ['2', 'wrong']] as const) {
      open('pz.zeros', 1)
      for (let i = 0; i < 2; i++) press('Add another zero')
      for (const [i, z, m] of [[1, 'x = 3', '2'], [2, '-2', mult], [3, '−4', '2']] as const) {
        put(`Zero ${i}`, z)
        put(`Multiplicity of zero ${i}`, m)
      }
      press('Check the zeros')
      expect(tally()).toMatchObject(verdict === 'right' ? { right: 1, counted: 0 } : { right: 0, counted: 1 })
    }
  })
  it('pz.zeros: a point, or two zeros in one box, is sent back with where they go', () => {
    for (const zero of ['(3, 0)', '3, -2', '3 and -2']) {
      open('pz.zeros', 1)
      put('Zero 1', zero)
      put('Multiplicity of zero 1', '2')
      press('Check the zeros')
      expect(tally()).toMatchObject({ right: 0, counted: 0 })
      expect(alerts()).toMatch(/one zero in each row/)
    }
  })
  it.each([
    ['pz.end', 1, 'Check the ends', [0, 3], [1, 2]],
    ['eg.match', 1, 'Check', [0], [1]],
  ] as const)('%s: only choices', (type, seed, button, right, wrong) => {
    for (const picks of [right, wrong]) {
      open(type, seed)
      for (const i of picks) fireEvent.click(inputs(true)[i]!)
      press(button)
      expect(tally()).toMatchObject(picks === right ? { right: 1, counted: 0 } : { right: 0, counted: 1 })
    }
  })
})

const TWO = { lines: LOG1 }
const QUAD: Partial<At> = { lines: ['2^x = 1 or 2^x = 8'] }
const NO_SET_BUILDER = /^(?!.*set-builder).*interval/i
/** name, where and what was typed, what a message that sends it back must say (none: only "right" will do) */
const FOUND: [string, [At, string[]][], RegExp?][] = [
  ['tilde-approx', [[at('em.halflife', 1, 'Age'), ['~11797']], [at('lf.value', 1, 'Answer'), ['~4/3']], [at('opt.wall', 2, 'x', { stage: 3 }), ['~149']], [at('lf.decimal', 1, 'Answer'), ['~1.4160']]], /~/],
  ['trailing-dot-whole-number', [[at('em.halflife', 1, 'Age'), ['11797.']], [at('em.halflife', 4, 'Age'), ['11460.']], [at('em.growth', 2, 'Population after 8 years', { stage: 2 }), ['118478.']]]],
  ['decimal-in-parentheses', [[at('lf.decimal', 1, 'Answer'), ['(1.4160)']], [at('em.interest', 1, 'Balance'), ['(20537.41)']], [at('ee.exponential', 2, 'Answer', { lines: ['(1.02)^x = 3'] }), ['(55.478)']]]],
  ['decimal-in-parentheses-optimization', [[at('opt.wall', 1, 'x', { stage: 3 }), ['(26.7)']]]],
  ['square-brackets', [[at('eg.inverse', 3, 'f⁻¹(x)'), ['5^[x - 1] - 4']], [at('ee.logarithmic', 1, 'Next line'), ['x[x - 5] = 36']], [at('cs.form', 1, 'Next line'), ['-2[x - 2]^2 + 20']]], /parenthes/i],
  ['mixed-number', [[at('lf.value', 1, 'Answer'), ['1 1/3']], [at('rf.asymptote', 253, 'Horizontal or slant asymptote'), ['y = 1 1/2']], [at('pz.rational', 2, 'Rational zeros of f', { stage: 1 }), ['-1 1/2']], [at('eg.features', 3, 'y-intercept', { stage: 3 }), ['(0, -1 3/4)']]], /fraction|mixed/i],
  ['rational-zeros-separators', [[at('pz.rational', 1, 'Rational zeros of f', { stage: 1 }), ['-4; -1; -1/2', '-4 -1 -1/2', '-4 and -1 and -1/2']]], /comma/i],
  ['equation-line-two-solutions', [[at('ee.logarithmic', 1, 'Next line', TWO), ['x = -4; x = 9', 'x = -4 and x = 9', 'x = -4, x = 9']], [at('ee.quadratic', 1, 'Next line'), ['2^x = 1 and 2^x = 8']]], /\bor\b/],
  ['equation-answer-separators', [[at('ee.quadratic', 1, 'Answer', QUAD), ['0 3', '0; 3', 'x = 0, 3', '(0, 3)']]], /\bor\b|comma/],
  ['intercept-bare-number', [[at('rf.features', 1155, 'x-intercepts', { stage: 4 }), ['5']], [at('rf.features', 1155, 'y-intercept', { stage: 5 }), ['5/12']]], /point/i],
  ['critical-numbers-order', [[at('sc.chart', 735, 'Critical numbers'), ['4, 4/3, -2/3, -5/2']]], /least to greatest/],
  ['convert-exponent-brackets', [[at('lf.convert', 2, 'Answer'), ['4^2x = 64']]], /parenthes/i],
  ['feet-mark', [[at('opt.wall', 1, 'x', { stage: 3 }), ["26.7'"]]]],
  ['plus-minus-without-space', [[at('cx.arith', 1, 'Answer'), ['46+-18i']], [at('sd.table', 1, 'Quotient', { stage: 2, fill: { Remainder: '-25' } }), ['2x^2+-3x+8']], [at('opt.wall', 1, 'Final equation', { stage: 2 }), ['A = 160x+-3x^2']]]],
  ['superscript-powers', [[at('cs.form', 1, 'Next line', { done: true }), ['-2(x - 2)² + 20']], [at('pz.build', 1, 'Formula for f(x)'), ['3(x + 3)(x + 1)²(x - 4)']], [at('lf.convert', 5, 'Answer'), ['5² = 25']]], /\^/],
  ['log-subscript-digits', [[at('lf.convert', 7, 'Answer'), ['log₅(3125) = 5']], [at('eg.inverse', 2, 'f⁻¹(x)'), ['log₄(x - 2) - 3']]], /log_/],
  ['full-stop-at-the-end', [[at('pz.build', 1, 'Formula for f(x)'), ['3(x + 3)(x + 1)^2(x - 4).']], [at('lf.decimal', 1, 'Answer'), ['1.4160.']], [at('rf.features', 1155, 'x-intercepts', { stage: 4 }), ['(5, 0).']], [at('rf.features', 2, 'Holes', { stage: 2 }), ['none.']], [at('rf.equation', 1, 'Solution set'), ['No solution.']], [at('sc.poly', 799, 'Solution set'), ['[0, 4].']], [at('cx.arith', 1, 'Answer'), ['46 - 18i.']]], /period|full stop/i],
  ['approx-sign', [[at('lf.decimal', 1, 'Answer'), ['≈ 1.4160']], [at('ee.exponential', 2, 'Answer', { lines: ['(1.02)^x = 3'] }), ['x ≈ 55.478']]]],
  ['complex-reader', [[at('cx.quadratic', 1, 'Answer'), ['(-1 ± i)/2', 'x = -1/2 ± 1/2 i', '-1/2 + 1/2 i or -1/2 - 1/2 i']], [at('cx.divide', 1, 'Answer'), ['0.55 - 0.65i']]], /comma|fraction|leave out/i],
  ['set-builder-box-message', [[at('sc.rational', 1213, 'Solution set'), ['x ∈ (-5/3, 4/3) U (5, inf)']], [at('rf.equation', 2, 'Solution set'), ['x = {-4}']], [at('rf.features', 1155, 'Domain'), ['Domain: (-inf, -1) U (-1, 4/3) U (4/3, 4) U (4, inf)']]], NO_SET_BUILDER],
  ['inequality-separators', [[at('sc.rational', 1213, 'Solution set'), ['-5/3 < x < 4/3, x > 5']], [at('sc.poly', 799, 'Solution set'), ['x => 0 and x =< 4', '0 =< x =< 4']]], /\bor\b/],
  ['formula-with-capital-y', [[at('cs.form', 1, 'Next line', { done: true }), ['Y = -2(x - 2)^2 + 20']], [at('rf.asymptote', 253, 'Horizontal or slant asymptote'), ['Y = 3/2', '3/2 = y']]]],
  ['axis-turned-round', [[at('cs.vertex', 1, 'Axis of symmetry', VERTEX), ['-3 = x', 'x + 3 = 0']]], /x = a number/],
  ['asymptotes-joined-with-or', [[at('rf.features', 1155, 'Vertical asymptotes', { stage: 1 }), ['x = -1 or x = 4']]], /comma/i],
  ['critical-numbers-joined-with-and', [[at('sc.chart', 735, 'Critical numbers'), ['-5/2 and -2/3 and 4/3 and 4']]], /comma/i],
  ['one-plus-minus-for-the-list', [[at('pz.rational', 1, 'Possible rational zeros'), ['±1, 2, 4, 1/2']]], /in front of every number/],
  ['numbers-with-spaces', [[at('pz.rational', 1, 'Rational zeros of f', { stage: 1 }), ['-4 -1 -1/2', '-1/2 -1 -4']], [at('sc.chart', 735, 'Critical numbers'), ['-5/2 -2/3 4/3 4']], [at('sc.chart', 39, 'Critical numbers'), ['-5 3/2']], [at('pz.rational', 2, 'Rational zeros of f', { stage: 1 }), ['-1 1/2']]]],
  ['point-as-x-and-y', [[at('eg.features', 3, 'y-intercept', { stage: 3 }), ['x = 0, y = -7/4', 'x = 0 and y = -1.75', '(0; -7/4)', '(x, y) = (0, -7/4)']], [at('eg.features', 2, 'x-intercept', { stage: 3 }), ['x = 32, y = 0', '(32; 0)']]]],
  ['none-with-a-period', [[at('pz.rational', 10, 'Rational zeros of f', { stage: 1 }), ['none.', 'None.']]]],
  ['number-in-brackets', [[at('lf.decimal', 1, 'Answer'), ['[1.4160]']], [at('em.halflife', 1, 'Age'), ['[11797]']], [at('opt.wall', 2, 'x', { stage: 3 }), ['[149]']]]],
  ['root-sign-on-a-letter', [[at('lp.condense', 1, 'Next line', { done: true }), ['log((√y)^2(y + 4))']]]],
  ['yards-abbreviated', [[at('opt.wall', 2, 'x', { stage: 3 }), ['149 yds']]]],
]
describe('found: right answers that were refused', () => {
  it.each(FOUND)('%s', (_id, places, helps) => {
    const bad = places.flatMap(([where, typed]) => answers(where, typed).map((r) => ({ type: where.type, ...r })))
      .filter((r) => r.verdict !== 'right' && !(r.verdict === 'sent back' && helps?.test(r.says)))
    expect(bad).toEqual([])
  })
})
/** Beside each form of FOUND, answers that look like it and are wrong. Counted or sent back, but never right. */
const NEAR: [At, string[]][] = [
  [at('em.halflife', 1, 'Age'), ['~12000', '11,979', '-11797.', '(5730)', '1.1797']],
  [at('lf.value', 1, 'Answer'), ['~1.3', '1 3/4', '4 1/3', '11/3', '-1 1/3', '≈ 3/4']],
  [at('lf.decimal', 1, 'Answer'), ['(1.4150)', '≈ -1.4160', '14160.', '1,416']],
  [at('opt.wall', 1, 'x', { stage: 3 }), ["62.7'", '26.7 yd', '(27.6)', '-26.7']],
  [at('opt.wall', 2, 'x', { stage: 3 }), ['~43', '149 ft']],
  [at('opt.wall', 1, 'Final equation', { stage: 2 }), ['A = 160x+3x²', 'A = 160x ± 3x^2', 'A = -160x+-3x^2']],
  [at('cs.form', 1, 'Next line'), ['-2[x + 2]^2 + 20', '-2(x - 2)³ + 20', 'Y = -2(x - 2)^2 - 20']],
  [at('cs.vertex', 1, 'Axis of symmetry', VERTEX), ['3 = x', 'x - 3 = 0', '-3 = y']],
  [at('rf.asymptote', 253, 'Horizontal or slant asymptote'), ['y = 11/2', 'y = 1 1/3', '3/2 = x', 'Y = 2/3']],
  [at('rf.features', 1155, 'Domain'), ['Domain: (-inf, -1) U (4/3, 4) U (4, inf)']],
  [at('rf.features', 1155, 'Vertical asymptotes', { stage: 1 }), ['x = 1 or x = 4', 'x = -1 or y = 4', 'x = -1']],
  [at('rf.features', 1155, 'x-intercepts', { stage: 4 }), ['(0, 5).', '-5', '(5, 0), (0, 5)']],
  [at('rf.features', 1155, 'y-intercept', { stage: 5 }), ['12/5', '(5/12, 0).']],
  [at('rf.equation', 2, 'Solution set'), ['x = {4}', '{-4, 4}', 'x = {}']],
  [at('pz.build', 1, 'Formula for f(x)'), ['3(x + 3)²(x + 1)(x - 4)', '3(x + 3)(x + 1)²(x + 4).']],
  [at('pz.rational', 1, 'Possible rational zeros'), ['±1, 2, 4', '±1, -2, 4, 1/2', '±1 2 4']],
  [at('pz.rational', 1, 'Rational zeros of f', { stage: 1 }), ['-4; 1; -1/2', '-4 -1', '-4 and -1', '-4 -1 1/2']],
  [at('pz.rational', 2, 'Rational zeros of f', { stage: 1 }), ['-11/2', '1 1/2']],
  [at('sd.table', 1, 'Quotient', { stage: 2, fill: { Remainder: '-25' } }), ['2x^2+-3x+-8', '2x²+3x+8']],
  [at('sc.poly', 799, 'Solution set'), ['x > 0 and x < 4', '0 =< x', '[0, 4).', 'x <= 0 or x => 4']],
  [at('sc.rational', 1213, 'Solution set'), ['x ∈ [-5/3, 4/3) U (5, inf)', '-5/3 < x < 4/3 and x > 5', '-5/3 < x < 4/3 or x => 5']],
  [at('sc.chart', 735, 'Critical numbers'), ['-5/2 and -2/3 and 4/3', '-5/2; -2/3; 4/3; -4']],
  [at('cx.arith', 1, 'Answer'), ['46 ± 18i', '46+18i.', '-46+-18i', '-18 + 46i']],
  [at('cx.divide', 1, 'Answer'), ['0.55 + 0.65i', '0.6 - 0.7i', '0.65 - 0.55i']],
  [at('cx.quadratic', 1, 'Answer'), ['(1 ± i)/2', '-1 ± i/2', '(-1 ± i)/4', '(-1 + i)/2', '-1/2 + 1/2 i and -1/2 + 1/2 i']],
  [at('lf.convert', 2, 'Answer'), ['4²x = 64', '4^(x) = 64']],
  [at('lf.convert', 7, 'Answer'), ['log₅(5) = 3125', 'log₃(125) = 5']],
  [at('ee.logarithmic', 1, 'Next line', TWO), ['x = 4 and x = 9', 'x = 4; x = -9', 'x = -4, 9, 36']],
  [at('ee.logarithmic', 1, 'Answer', TWO), ['-4', 'x = 9 or -4', '(-9)']],
  [at('ee.quadratic', 1, 'Answer', QUAD), ['(0, 8)', '0 and 1', '{1; 8}', '0; 3; 8']],
  [at('eg.features', 3, 'y-intercept', { stage: 3 }), ['(0, 1 3/4)', '(-1 3/4, 0)', '(0, -13/4)']],
  [at('pz.rational', 2, 'Rational zeros of f', { stage: 1 }), ['-1 1/3', '-1 -1/2', '1 -1/2']],
  [at('pz.rational', 10, 'Rational zeros of f', { stage: 1 }), ['-1.', 'none, 1', 'not none']],
  [at('sc.chart', 735, 'Critical numbers'), ['-5/2 -2/3 4/3', '-5/2 -2/3 4/3 -4', '-5/2 -2/3 4 1/3 4']],
  [at('sc.chart', 39, 'Critical numbers'), ['5 3/2', '-5 2/3', '-13/2', '-5 1/2']],
  [at('eg.features', 3, 'y-intercept', { stage: 3 }), ['x = -7/4, y = 0', 'x = 0, y = 7/4', 'x = 0', '(-7/4; 0)', 'y = -7/4, x = 1']],
  [at('lf.decimal', 1, 'Answer'), ['[1.4150]', '[1.4160, 1]', '[-1.4160]']],
  [at('em.halflife', 1, 'Age'), ['[5730]']],
  [at('lp.condense', 1, 'Next line', { done: true }), ['log(√y(y + 4))']],
  [at('eg.inverse', 2, 'f⁻¹(x)'), ['log₂(x - 4) - 3', 'log₄(x + 2) - 3']],
  [at('eg.inverse', 3, 'f⁻¹(x)'), ['5^[x + 1] - 4', '5^x - 1 - 4']],
]
const JUNK = ['?', 'a word', '12345678901234567890', '1/0', '((', ',', '±', '|', '½½', '--']
describe('found: wrong answers', () => {
  it.each(NEAR.map((r) => [`${r[0].type} ${r[0].seed} ${r[0].box}`, ...r] as const))('near misses: %s', (_name, where, typed) => {
    expect(answers(where, [...typed, ...JUNK]).filter((r) => r.verdict === 'right')).toEqual([])
  })
  it('none-accepts-any-number', () => {
    for (const [box, stage] of [['Holes', 2], ['x-intercepts', 4]] as const) expect(answers(at('rf.features', 2, box, { stage }), ['7'])[0]!.verdict).not.toBe('right')
  })
  it('inverse-message-contradicts-itself', () => {
    expect(answers(at('eg.inverse', 1, 'f⁻¹(x)'), ['2log_2(x - 1) + 2'])[0]!.says).not.toMatch(/send (\S+) back to (\S+), but your formula gives \2 at x = \1/)
  })
  it('equation-shown-in-internal-form', () => {
    expect(answers(at('ee.logarithmic', 1, 'Answer', TWO), ['77'])[0]!.says).not.toMatch(/log\(x,\s?6\)/)
  })
})
