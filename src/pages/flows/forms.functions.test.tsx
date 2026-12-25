// @vitest-environment jsdom
// The ways a student types a right answer in the functions lessons (number line to factoring), one screen per problem
// type, with wrong answers beside them; then one row per known fault, named by its id.
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { problemPath } from '@/problem/url'
import { resetStoreForTests, useStore } from '@/store'
import ProblemPage from '../Problem'

vi.mock('@/components/Graph', () => ({ Graph: () => <div /> }))
afterEach(cleanup)

const fill = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
function click(name: string | RegExp) {
  const all = screen.getAllByRole('button', { name, hidden: true }) as HTMLButtonElement[]
  fireEvent.click(all.find((b) => !b.disabled) ?? all[0]!)
}
const pickRadio = (label: string | RegExp) => fireEvent.click(screen.getByLabelText(label))

type Type = (v: string) => void
interface Screen { m: string; seed: number; pre?: () => void; type: Type }
interface Row extends Screen { right: string[]; wrong: string[] }

function open(t: string, s: Screen) {
  cleanup()
  resetStoreForTests()
  render(
    <MemoryRouter initialEntries={[problemPath(s.m, t, s.seed)]}>
      <Routes>
        <Route path="/p/:moduleId/:templateId/:seed" element={<ProblemPage />} />
      </Routes>
    </MemoryRouter>,
  )
  s.pre?.()
}
/** ok: taken as right. mistake: counted against her. back: sent back with a message, nothing counted. */
function send(type: Type, v: string): { got: 'ok' | 'mistake' | 'back'; pattern?: string; message: string } {
  const from = useStore.getState().events.length
  type(v)
  const events = useStore.getState().events.slice(from) as { t: string; correct?: boolean; pattern?: string; part?: string }[]
  const message = [...document.querySelectorAll('[role=alert],[role=status],[id$=-error]')].map((n) => n.textContent ?? '').join(' ')
  const slip = events.find((e) => e.t === 'step_rejected' || (e.t === 'final_answer' && !e.correct))
  if (slip) return { got: 'mistake', pattern: slip.pattern, message }
  // With two boxes, the record of the other box alone says nothing about this one.
  const finals = events.filter((e) => e.t === 'final_answer')
  const taken = events.some((e) => e.t === 'problem_done' || e.t === 'step_accepted') || (finals.length > 0 && (!finals[0]!.part || finals.length > 1))
  return { got: taken ? 'ok' : 'back', message }
}

const box = (m: string, seed: number, label: string | RegExp, button: string | RegExp = 'Check', pre?: () => void): Screen => ({ m, seed, pre, type: (v) => { fill(label, v); click(button) } })
const lines = (...ls: string[]) => ls.forEach((l) => { fill('Next line', l); click('Check this step') })
const nextLine = (m: string, seed: number, pre?: () => void) => box(m, seed, 'Next line', 'Check this step', pre)
const oneToOne = (...ls: string[]) => () => { click('Yes, one-to-one'); click('Check'); lines(...ls) }
/** Types v in the first box, or after "| " in the second; the other box holds the right set. */
const sets = (m: string, seed: number, interval: string, builder: string, pre?: () => void): Screen => ({ m, seed, pre, type: (v) => { fill('Interval notation', v.startsWith('{') ? interval : v); fill('Set-builder notation', v.startsWith('{') ? v : builder); click('Check answer') } })
const GF = { increasing: '(-inf, -8) U (1, 8)', decreasing: '(-8, 1) U (8, inf)', globalMax: '(8, -0.5)', globalMin: 'none', localMax: '(-8, -2.75) and (8, -0.5)', localMin: '(1, -4.75)' }
const features = (key: keyof typeof GF): Screen => ({ m: 'graphFeatures', seed: 1, type: (v) => { for (const [k, t] of Object.entries({ ...GF, [key]: v })) fireEvent.change(document.getElementById(`gf-${k}`)!, { target: { value: t } }); click('Check') } })
const decompose = (seed: number): Screen => ({ m: 'composition', seed, type: (v) => { const [f, g] = v.split(' | '); fill('Outer function f', f!); fill('Inner function g', g!); click('Check') } })
/** "left 1, up 3" as step cards. */
const shifts = (seed: number): Screen => ({ m: 'transformations', seed, type: (v) => {
  // The buttons are off once the answer is taken: then nothing can be typed, and the row fails instead of going on forever.
  for (let n = screen.queryAllByRole('button', { name: /^Remove/, hidden: true }).length; n > 0; n--) click(/^Remove/)
  v.split(', ').forEach((s, i) => {
    const [word, amount] = s.split(' ') as [string, string]
    click(word === 'over' ? 'Add a reflection' : 'Add a shift')
    if (word === 'over') fill(`Reflection axis for step ${i + 1}`, amount)
    else { fill(`Direction for step ${i + 1}`, word); fill(`Amount for step ${i + 1}`, amount) }
  })
  click('Check')
} })
const lastPiece: Screen = { m: 'piecewiseRate', seed: 64, type: (v) => {
  if (!screen.queryByLabelText('Formula for piece 2')) click('Add a piece')
  const [f, c] = v.split(' | ')
  fill('Formula for piece 1', '-4x + 2'); fill('Interval for piece 1', '2 <= x < 3'); fill('Formula for piece 2', f!); fill('Interval for piece 2', c!); click('Check')
} }
const both = (a: string, av: string, b: string, pre: () => void): Screen => ({ m: 'inverses', seed: 1, pre, type: (v) => { fill(a, av); fill(b, v); click('Check both') } })
const LINEAR = ['x = -2y - 6', 'x + 6 = -2y', 'y = (x + 6)/-2']
const cubeRoots: Screen = { m: 'factoring', seed: 1, type: (v) => { fill('What is cubed in the first term', '2x'); fill('What is cubed in the second term', v); click('Check the cube roots') } }
const product = (seed: number, pre?: () => void) => box('factoring', seed, 'Factored form', 'Check the answer', pre)

const ROWS: Record<string, Row> = {
  'nl.read': { ...sets('numberLine', 6, '(-inf, -4) U [0, 4]', '{x | x < -4 or 0 <= x <= 4}'), right: ['[0,4]∪(−∞,−4)', '{x: x<-4 or 0≤x≤4}'], wrong: ['', '?', '(-inf, -4] U [0, 4]', '(-inf, -4) U (0, 4)', '(-inf, -4)', '(-4, -inf) U [0, 4]', '{x | x < -4}'] },
  'gf.features': { ...features('globalMax'), right: ['(8, -1/2)', '8, -.5', 'x = 8, y = -0.5', '(8, -0.5), (8, -1/2)'], wrong: ['', 'none', 'inf', '(8, -0.5) and (1, -4.75)', 'x = 8', 'x = -0.5, y = 8', '(-0.5, 8)', '(8, 0.5)', '8'] },
  'dr.domain': { ...box('domainRange', 1, 'Domain'), right: ['all real numbers', '(−∞, ∞)', 'x ∈ ℝ', 'everything'], wrong: ['', '?', '(2, inf)', 'x != 2', 'all real numbers except 2', 'all real numbers > 2', 'none', '[-inf, inf]'] },
  'dr.range': { ...box('domainRange', 1, 'Range'), right: ['y ≥ 5', '[5, infinity)'], wrong: ['', '(5, inf)', '(-inf, 5]', '[inf, 5)', '5', '(-inf, inf)'] },
  'comp.expr': { ...box('composition', 1, 'Composite formula'), right: ['(3x-2)^2+4', '8 − 12x + 9x^2'], wrong: ['', '?', '3x^2 + 10', '(3x - 2)(x^2 + 4)', '9x^2 + 12x + 8', '12345678901234567890'] },
  'comp.value': { ...box('composition', 1, 'Value of (f o g)(a)'), right: ['Undefined', 'does not exist', 'it doesn’t exist.'], wrong: ['', 'defined', 'not undefined', '1', '-1', '0', 'infinity'] },
  'comp.domain': { ...box('composition', 1, 'Domain of f o g'), right: ['x >= 5', '[5, ∞)'], wrong: ['', '(5, inf)', '[0, inf)', '(-inf, 5]', 'x > 5'] },
  'comp.decompose': { ...decompose(1), right: ['1/x^2 | -4x', '1/u | (-4x)^2'], wrong: [' | ', '-4x | 1/x^2', 'x | 1/(-4x)^2', '1/x^2 | 4x + 1'] },
  'ops.table': { ...box('functionOps', 1, 'Value'), right: ['−7', '-7.0'], wrong: ['', '7', '-1/7', '-8', 'undefined'] },
  'ops.graph': { ...box('functionOps', 1, 'Value'), right: ['12/2', '(6)'], wrong: ['', '-6', '0', '2', '?'] },
  'ops.formula': { ...box('functionOps', 1, 'Formula'), right: ['1+3x-x^2', '(-2x + 2) - (x^2 - 5x + 1)'], wrong: ['', 'x^2 - 3x - 1', '-x^2 - 7x + 3', 'x', '(√x)^2 + 2x + 1 - x^2'] },
  'tr.describe': { ...shifts(1), right: ['up 3, left 1', 'left 1.0, up +3'], wrong: ['right 1, up 3', 'left 3, up 1', 'left 1', 'left 1, up -3', 'left , up 3'] },
  // −∛x is ∛(−x): the reflection over the y-axis draws the same graph, so it is right as well.
  'tr.formula': { ...shifts(1), right: ['over x, down 6', 'over y, down 6'], wrong: ['over y, up 6', 'over x, up 6', 'down 6', 'over x, down ?'] },
  'tr.point': { ...box('transformations', 1, 'Point on g'), right: ['-2,2', '(−2, 2.0)', 'x = -2, y = 2'], wrong: ['', 'x = 2, y = -2', 'y = -2, x = 2', '(2, -2)', '(0, 2)', '(-1, -1)', '-2', '(-2, -4)'] },
  'tr.equation': { ...box('transformations', 1, 'Formula for g(x)'), right: ['3 + (x+1)^(1/3)', '∛(x + 1) + 3', '3 + ³√(x + 1)'], wrong: ['', 'cbrt(x - 1) + 3', 'cbrt(x + 1) - 3', 'cbrt(x)', 'cbrt(x + 3) + 1', 'f(x + 1) + 3'] },
  'tr.steps': { ...box('transformations', 1, 'Formula for g(x)'), right: ['-6 - cbrt(x)', '−∛(x) − 6', '-∛x - 6', '-6 - ∛x'], wrong: ['', 'cbrt(-x) - 5', '-cbrt(x) + 6', 'cbrt(x) - 6', '-(cbrt(x) - 6)', '-√x - 6', '-∛x + 6', '-6∛x'] },
  'pw.evaluate': { ...box('piecewiseRate', 1, 'Value of f(x)'), right: ['0', '0.0'], wrong: ['', '4', '6', 'undefined', '?'] },
  'pw.graph': { ...box('piecewiseRate', 7, 'f(−1)'), right: ['−3/2', '-1.5'], wrong: ['', '3/2', '-2/3', 'undefined', '-2'] },
  'pw.domain': { ...box('piecewiseRate', 1, 'Domain'), right: ['(−6,6)', '-6 < x < 6'], wrong: ['', '[-6, 6)', '(-6, 6]', '(6, -6)', '(-6, -2)', '(-inf, inf)'] },
  'pw.continuous': { ...box('piecewiseRate', 2, 'k'), right: ['7/2', '14/4', '3 1/2.', '= 3.50'], wrong: ['', '-7/2', '3 1/3', 'k = -3.5', '37/2', '2/7', '3', '?'] },
  'pw.write': { ...lastPiece, right: ['1-2x | 3≤x<5', '-2x + 1 | [3, 5)'], wrong: ['-2x + 1 | 3 < x < 5', '-2x + 1 | 3 <= x <= 5', '2x + 1 | 3 <= x < 5', ' | 3 <= x < 5', '-2x + 1 | '] },
  'arc.rate': { ...box('piecewiseRate', 1, 'Average rate of change'), right: ['7.0', '14/2'], wrong: ['', '-7', '1/7', '14', '?'] },
  'ineq.linear': { ...sets('inequalities', 1, '(1, inf)', '{x | x > 1}', () => lines('2x > 2', '1 < x')), right: ['(1,∞)', '{x | 1 < x}'], wrong: ['', '[1, inf)', '(-inf, 1)', '(inf, 1)', '{x | x >= 1}', '{x | x < 1}'] },
  'ineq.distribute': { ...nextLine('inequalities', 1), right: ['12 < 2x+10', 'x > 1'], wrong: ['', '2x + 5 > 12', '2x + 10 < 12', 'x = 1', 'hello'] },
  'ineq.fraction': { ...nextLine('inequalities', 1), right: ['y > 3.2', '5y/4 > 4'], wrong: ['', 'y < 16/5', 'y > 5', 'y > 5/16'] },
  'ineq.compound': { ...nextLine('inequalities', 1), right: ['−6 ≤ 2x ≤ −2', '-1 >= x >= -3'], wrong: ['', '0 <= 2x <= 4', '-3 < x < -1', '-3 >= x >= -1'] },
  'evenOdd.poly': { ...box('evenOdd', 1, 'f(−x) line', 'Check f(−x)'), right: ['5(-x)^3-3(-x)', '3x − 5x^3'], wrong: ['', '5x^3 - 3x', '-5x^3 - 3x', '?', '1'] },
  'evenOdd.special': { ...box('evenOdd', 2, 'f(−x) line', 'Check f(−x)'), right: ['|-x| - 2(-x)', '2x + |x|'], wrong: ['', '|x| - 2x', '-|x| + 2x', 'x'] },
  'inv.linear': { ...nextLine('inverses', 1, oneToOne('x = -2y - 6')), right: ['f^-1(x) = -x/2 - 3', 'f⁻¹(x)=-1/2x-3'], wrong: ['', 'x - 6 = -2y', 'y = -2x - 6', 'y = (x + 6)/2'] },
  'inv.cbrt-shift': { ...nextLine('inverses', 1, oneToOne()), right: ['x = ∛(3y+10) + 2', 'x - 2 = (3y + 10)^(1/3)'], wrong: ['', 'x = cbrt(3y + 10) - 2', 'x = 3y + 12'] },
  'inv.frac-linear': { ...nextLine('inverses', 1, oneToOne('x = (3/4)y + 6')), right: ['y = 4(x-6)/3', 'x − 6 = .75y'], wrong: ['', 'y = (3/4)(x - 6)', 'y = (4/3)x - 6', 'x + 6 = (3/4)y'] },
  'inv.rational': { ...nextLine('inverses', 1, oneToOne('x = 1/y + 6')), right: ['(x-6)y = 1', 'y = 1/(x − 6)'], wrong: ['', 'y = 1/x - 6', 'x + 6 = 1/y', 'y = x - 6'] },
  'inv.mobius': { ...nextLine('inverses', 1, oneToOne('x = (y + 6)/(y + 2)')), right: ['x(y+2) = y+6', 'y = (2x-6)/(1-x)'], wrong: ['', 'xy + 2 = y + 6', 'y = (2x + 6)/(1 - x)'] },
  'inv.quadratic-not': { ...both('f(2) =', '13', 'f(-2) =', () => { click('No'); pickRadio(/^An even power/); click('Check') }), right: ['13', '26/2'], wrong: ['', '-13', '5', '?'] },
  'dq.linear': { ...nextLine('diffQuotient', 1, () => { fill('f(x + h) line', 'x + h + 1'); click('Check f(x + h)') }), right: ['h/h', '(x+h+1-x-1)/h'], wrong: ['', '0', '-1', 'h', '(x + h + 1 - x + 1)/h'] },
  'dq.quadratic': { ...box('diffQuotient', 1, 'f(x + h) line', 'Check f(x + h)'), right: ['x^2+2xh+h^2+9', 'f(x+h) = 9 + (x+h)^2'], wrong: ['', 'x^2 + h^2 + 9', 'x^2 + 9 + h', 'x^2 + 9'] },
  'dq.rational': { ...box('diffQuotient', 1, 'f(x + h) line', 'Check f(x + h)'), right: ['1/(x+h+5)', '1÷(5+h+x)'], wrong: ['', '1/(x + 5) + h', '1/x + h + 5', '1/(x + 5)'] },
  'dq.radical': { ...box('diffQuotient', 1, 'f(x + h) line', 'Check f(x + h)'), right: ['√(2x+2h-6)', '(2(x+h)-6)^(1/2)'], wrong: ['', 'sqrt(2x + h - 6)', 'sqrt(2x - 6) + h', '2(x + h) - 6'] },
  'fa.gcf': { ...product(1), right: ['(6x-1)9x^3', '9*x^3*(6x − 1)'], wrong: ['', '54x^4 - 9x^3', '9x^3(6x + 1)', '9(6x^4 - x^3)', '9x^3(6x)'] },
  'fa.squares': { ...product(1, () => pickRadio(/^factors/)), right: ['(2x-9)(2x+9)', '(9 + 2x)·(−9 + 2x)'], wrong: ['', '(2x - 9)^2', '(4x - 9)(x + 9)', '4x^2 - 81', '(2x + 9)'] },
  'fa.cubes': { ...cubeRoots, right: ['3', '6/2'], wrong: ['', '27', '9', '-3', '?'] },
  'fa.trinomial': { ...product(1), right: ['(x+1)(x+3)', '(X + 3) × (X + 1)'], wrong: ['', '(x - 3)(x - 1)', '(x + 4)(x + 1)', '(x + 3) and (x + 1)', '(x + 3)'] },
  'fa.grouping': { ...product(1, () => { fill(/^First pair/, 'x^2(x + 5)'); fill(/^Second pair/, '2(x + 5)'); click('Check the pairs') }), right: ['(x^2+2)(5+x)'], wrong: ['', '(x + 5)(x^2 - 2)', 'x^2(x + 5) + 2(x + 5)', '(x + 5)^2(x^2 + 2)'] },
  'fa.complete': { ...product(1), right: ['(x^2+4)(x-3)(x+3)'], wrong: ['', '(x^2 - 9)(x^2 + 4)', '(x + 3)(x - 3)(x + 2)(x - 2)', '(x - 3)^2(x^2 + 4)'] },
}

describe('right and wrong answers, type by type', () => {
  it.each(Object.entries(ROWS))('%s', (t, row) => {
    open(t, row)
    for (const w of row.wrong) expect.soft(send(row.type, w).got, `wrong, typed ${JSON.stringify(w)}`).not.toBe('ok')
    row.right.forEach((r, i) => {
      if (i > 0) open(t, row)
      const { got, message } = send(row.type, r)
      expect.soft(got, `right, typed ${JSON.stringify(r)}: ${message}`).toBe('ok')
    })
  })
})

const OK = 'ok'
/** She may be asked for another form, but it is not a mistake. */
const FAIR = 'fair'
const dq = ROWS['dq.linear']!
const FAULTS: [id: string, type: string, screen: Screen, typed: string, want: string | RegExp][] = [
  ['square-brackets', 'dq.linear', dq, '[x + h + 1 - x - 1]/h', OK],
  ['square-brackets', 'comp.expr', ROWS['comp.expr']!, '[(3x - 2)^2 + 4]', OK],
  ['plus-minus', 'inv.linear', nextLine('inverses', 1, oneToOne()), 'x = -2y+-6', OK],
  ['plus-minus', 'inv.linear', nextLine('inverses', 1, oneToOne()), 'x = -2y+6', /^$/],
  ['plus-minus', 'evenOdd.poly', ROWS['evenOdd.poly']!, '3x+-5x^3', OK],
  ['plus-minus', 'dq.quadratic', ROWS['dq.quadratic']!, 'x^2+2xh+h^2+-9+18', OK],
  ['plus-minus', 'dq.linear', dq, '(x+h+1+-x+-1)/h', OK],
  ['plus-minus', 'ineq.distribute', ROWS['ineq.distribute']!, '2x+10+-12>0', OK],
  ['plus-minus', 'comp.expr', ROWS['comp.expr']!, '9x^2+-12x+8', OK],
  ['plus-minus', 'comp.decompose', decompose(2), 'sqrt(x) | -3 + -2x', OK],
  ['mixed-number', 'tr.point', box('transformations', 2, 'Point on g'), '(1 1/2, 1)', FAIR],
  ['mixed-number', 'pw.graph', ROWS['pw.graph']!, '-1 1/2', FAIR],
  ['mixed-number', 'ineq.fraction', ROWS['ineq.fraction']!, 'y > 3 1/5', FAIR],
  ['gf-mixed-number', 'gf.features', features('localMin'), '(1, -4 3/4)', FAIR],
  ['gf-unread-counted', 'gf.features', features('globalMin'), 'D.N.E.', FAIR],
  ['gf-unread-counted', 'gf.features', features('globalMax'), 'x = 8, y = -0.5', FAIR],
  ['gf-unread-counted', 'gf.features', features('increasing'), 'x < -8 or 1 < x < 8', FAIR],
  ['inv-check-counted', 'inv.linear', both('f(-1) =', '-4', 'f⁻¹(f(-1)) =', oneToOne(...LINEAR)), 'x = -1', FAIR],
  ['inv-check-counted', 'inv.quadratic-not', ROWS['inv.quadratic-not']!, 'f(-2) = 13', FAIR],
  ['inv-true-reason', 'inv.quadratic-not', { m: 'inverses', seed: 1, type: (v) => { click('No'); pickRadio(v); click('Check') } }, 'A horizontal line crosses the graph twice (fails the horizontal line test)', FAIR],
  ['cube-with-power', 'fa.cubes', cubeRoots, '(3)^3', FAIR],
  ['dq-leading-plus', 'dq.linear', dq, '+1', OK],
  ['strict-sign-named-reciprocal', 'ineq.linear', nextLine('inequalities', 1, () => lines('2x > 2')), 'x >= 1', /reciprocal/i],
  ['pw-k-forms', 'pw.continuous', ROWS['pw.continuous']!, '3.5', OK],
  ['pw-k-forms', 'pw.continuous', ROWS['pw.continuous']!, 'k = 7/2', OK],
  ['pw-domain-one-message', 'pw.domain', ROWS['pw.domain']!, '(6, -6)', /Type the set in interval notation/],
  ['pw-write-one-message', 'pw.write', lastPiece, '-2x + 1 | if 3 <= x < 5', /Each row needs a formula in x and one interval/],
  ['no-such-box', 'dr.domain', ROWS['dr.domain']!, 'any real number', /set-builder box/],
  ['not-equal-list', 'dr.domain', box('domainRange', 4, 'Domain'), 'x ≠ -5, -3', OK],
  ['not-equal-list', 'comp.domain', box('composition', 4, 'Domain of f o g'), '{x ∈ ℝ | x ≠ -1}', OK],
  ['superscripts', 'comp.expr', ROWS['comp.expr']!, '9x² - 12x + 8', OK],
  ['equal-before-less', 'ineq.linear', nextLine('inequalities', 4), '3x =< -12', /point the same way/],
  ['words-as-letters', 'comp.value', ROWS['comp.value']!, 'D.N.E.', OK],
  ['set-forms', 'dr.domain', box('domainRange', 6, 'Domain'), '{x ∈ ℝ | x =< 3}.', OK],
  ['set-forms', 'dr.domain', box('domainRange', 6, 'Domain'), 'Domain: (-inf; 3]', OK],
  ['set-forms', 'nl.read', ROWS['nl.read']!, '{x | (x < -4) or x >= 0, x <= 4}.', OK],
  ['set-forms', 'nl.read', ROWS['nl.read']!, 'x < -4 or 0 <= x <= 4', /box/],
  ['gf-mixed-number', 'gf.features', features('localMin'), '(1, -4 3/4).', OK],
  ['gf-unread-counted', 'gf.features', features('globalMin'), 'there is none', OK],
  ['gf-unread-counted', 'gf.features', features('globalMax'), '{(8; -0.5)}', OK],
  ['gf-unread-counted', 'gf.features', features('globalMax'), '[8, -0.5]', FAIR],
  ['gf-unread-counted', 'gf.features', features('localMax'), '(-8, -2.75) or (8, -0.5)', FAIR],
  ['gf-unread-counted', 'gf.features', features('localMax'), 'hello', FAIR],
  ['pw-write-one-message', 'pw.write', lastPiece, 'y = -2x + 1. | for 3 <= x < 5', OK],
  ['cube-with-power', 'fa.cubes', cubeRoots, '3^3', FAIR],
  ['cube-with-power', 'fa.cubes', cubeRoots, '27', /already written/],
  ['point-forms', 'tr.point', ROWS['tr.point']!, '(x, y) = (-2, 2).', OK],
  ['point-forms', 'tr.point', ROWS['tr.point']!, '[-2, 2]', FAIR],
  ['point-mixed-and-long-decimals', 'tr.point', box('transformations', 8, 'Point on g'), '(-1, 2.3333333333333335)', FAIR],
  ['root-without-parentheses', 'tr.steps', ROWS['tr.steps']!, '−∛x − 6', FAIR],
  ['step-amounts', 'tr.describe', shifts(1), 'left 1., up 3.', OK],
  ['decompose-letters', 'comp.decompose', decompose(1), '1/g^2 | -4x', OK],
  ['words-as-letters', 'fa.squares', product(11, () => pickRadio(/^factors/)), 'does not factor', /Unknown letter/],
  ['point-with-equals', 'tr.point', ROWS['tr.point']!, 'x = -2, y = 2', /not an equation/],
  ['decompose-false-match', 'comp.decompose', decompose(2), '-2x - 3 | sqrt(x)', /matches h\(x\) where both are defined/],
]

describe('known faults', () => {
  it.each(FAULTS)('%s: %s', (_id, t, s, typed, want) => {
    open(t, s)
    const r = send(s.type, typed)
    if (want === OK) expect(r.got, r.message).toBe('ok')
    else if (want === FAIR) expect(r.got, r.message).not.toBe('mistake')
    else expect(r.message).not.toMatch(want)
  })
})
