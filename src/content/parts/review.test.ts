import { describe, expect, it } from 'vitest'
import type { ErrorPatternId } from '@/shared/types'
import { makeRng } from '../rng'
import { entriesOf, gradePart } from './grade'
import type { Part, PartGrade } from './types'

/**
 * What two reviewers proved wrong in the grader, one block for each finding. Every row was a wrong verdict or a message
 * that sent her the wrong way; the rows around it hold the line on the other side.
 */

const base = { id: 'a', label: 'Answer', hint: '', nudge: '', ruleCard: 'any.card', reveal: [], wrongNote: 'Look again at the setup.', traps: [] }
type Kinds = Part extends infer P ? (P extends { kind: infer K } ? { [Q in keyof P as Q extends keyof typeof base ? never : Q]: P[Q] } & { kind: K } : never) : never
const part = (p: Kinds & Partial<Pick<Part, 'traps' | 'unit'>>): Part => ({ ...base, ...p }) as Part

const grade = (p: Part, text: string): PartGrade => gradePart(p, entriesOf(p, text))
function verdict(g: PartGrade): string {
  return g.verdict === 'correct' ? 'right' : g.verdict === 'invalid' ? 'note' : g.verdict === 'mistake' ? g.mistake : 'wrong'
}
const words = (g: PartGrade): string => (g.verdict === 'correct' ? (g.note ?? '') : g.message)

type Row = readonly [part: Part, text: string, verdict: string, message?: RegExp]
function rows(name: string, list: readonly Row[]): void {
  describe(name, () => {
    it.each(list.map(([p, text, want, message]) => [typeof p.answer === 'string' ? p.answer : p.answer.join(', '), text, want, p, message] as const))('%s: %s is %s', (_answer, text, want, p, message) => {
      const g = grade(p, text)
      expect(verdict(g), JSON.stringify(g)).toBe(want)
      if (message) expect(words(g)).toMatch(message)
    })
  })
}

const expr = (answer: string, more: object = {}, vars = ['x']) => part({ kind: 'expression', answer, vars, ...more })
const eq = (answer: string, vars = ['x', 'y']) => part({ kind: 'equation', answer, vars })
const decimal = (value: number, places: number, more: object = {}) => part({ kind: 'decimal', answer: value.toFixed(places), value, places, ...more })
const values = (...answer: string[]) => part({ kind: 'values', answer, what: 'solutions' })
const point = (...answer: string[]) => part({ kind: 'point', as: 'point', answer })
const vector = (...answer: string[]) => part({ kind: 'point', as: 'vector', answer })

rows('an absolute value whose corner is far from zero', [
  [expr('|x - 5|'), '5 - x', 'wrong'],
  [expr('|x - 5|'), 'x - 5', 'wrong'],
  [expr('|x - 5|'), '|5 - x|', 'right'],
  [expr('|x + 12|'), 'x + 12', 'wrong'],
  [expr('|x^2 - 25|'), '25 - x²', 'wrong'],
  [expr('|x^2 - 25|'), 'x² - 25', 'wrong'],
  [expr('|x^2 - 25|'), '|x - 5||x + 5|', 'right'],
  [expr('3|x + 7| - 2'), '3x + 19', 'wrong'],
  [expr('3|x + 7| - 2'), '|3x + 21| - 2', 'right'],
  [expr('|x - 6| + |x + 6|'), '12', 'wrong'],
  [expr('|x-5|/(x-5)'), '-1', 'wrong'],
  [expr('√(x^2 + 10x + 25)'), 'x + 5', 'wrong'],
  [expr('√(x^2 + 10x + 25)'), '|x + 5|', 'right'],
  [expr('2x + 8'), '|2x + 8|', 'wrong'],
  [expr('|x - 700|'), '700 - x', 'wrong'],
  [expr('((x - 9)^2)^(1/2)'), '9 - x', 'wrong'],
  [expr('|x - 41| + |x - 41.5|'), '|2x - 82.5|', 'wrong'],
  [expr('|x - y - 30|', {}, ['x', 'y']), 'y + 30 - x', 'wrong'],
  [expr('|x - y - 30|', {}, ['x', 'y']), '|y + 30 - x|', 'right'],
  [expr('|x - 10|', { sample: { x: [-10, 30] } }), '10 - x', 'wrong'],
  [expr('|n - 14|', { integers: true }, ['n']), '14 - n', 'wrong'],
  // Right all along, and still right far from zero.
  [expr('√(9 - x^2)'), '√((3 - x)(3 + x))', 'right'],
  [expr('ln(x + 1) - ln(x)'), 'ln((x + 1)/x)', 'right'],
  [expr('(x + 1)^3 - x^3'), '3x² + 3x + 1', 'right'],
  [expr('e^(2x)/(e^(2x) + 1)'), '1/(1 + e^(-2x))', 'right'],
  [expr('tan(x)'), 'sin(x)/cos(x)', 'right'],
  [expr('√(x - 20)'), '√(x-20)', 'right'],
  [expr('x/√(x^2 + 1)'), 'sin(arctan x)', 'right'],
])

const signed = (n: number) => (n < 0 ? `- ${-n}` : `+ ${n}`)

describe('one branch of |x - h| + k', () => {
  it('is never the whole graph, wherever the corner is', () => {
    const rng = makeRng(77)
    const passed: string[] = []
    for (let k = 0; k < 120; k++) {
      const [h, up] = [rng.int(-12, 12), rng.intExcept(-9, 9, [0])]
      const answer = `|x ${signed(-h)}| ${signed(up)}`
      const p = expr(answer)
      const e = eq(`y = ${answer}`)
      for (const branch of [`x ${signed(up - h)}`, `-x ${signed(up + h)}`]) {
        if (grade(p, branch).verdict === 'correct') passed.push(`${answer} <- ${branch}`)
        if (grade(e, `y = ${branch}`).verdict === 'correct') passed.push(`y = ${answer} <- y = ${branch}`)
      }
      expect(grade(p, `|${h} - x| ${signed(up)}`).verdict).toBe('correct')
      expect(grade(e, `y ${signed(-up)} = |${h} - x|`).verdict).toBe('correct')
    }
    expect(passed).toEqual([])
  })
})

rows('one branch of a curve', [
  [eq('y = |x + 5|'), 'y = x + 5', 'wrong'],
  [eq('y = |x - 40|'), 'y = 40 - x', 'wrong'],
  [eq('y = 2x + 13'), 'y = |2x + 13|', 'wrong'],
  [eq('y = 2x + 13'), '|y - 2x - 13| = 0', 'right'],
  [eq('(y + 9)^2 = 20(x + 8)'), 'y = √(20(x + 8)) - 9', 'wrong'],
  [eq('(y + 9)^2 = 20(x + 8)'), 'x = (y + 9)²/20 - 8', 'right'],
  [eq('(x + 12)^2/64 - (y - 5)^2/49 = 1'), 'x = 8√(1 + (y - 5)^2/49) - 12', 'wrong'],
  [eq('(x + 12)^2/64 - (y - 5)^2/49 = 1'), '49(x+12)² - 64(y-5)² = 3136', 'right'],
  [eq('(x - 30)^2 + (y + 40)^2 = 4'), 'y = √(4 - (x - 30)^2) - 40', 'wrong'],
])

describe('half a conic', () => {
  it('is never the whole curve', () => {
    const rng = makeRng(505)
    const passed: string[] = []
    const refused: string[] = []
    for (let k = 0; k < 60; k++) {
      const [h, v] = [rng.int(-15, 15), rng.int(-15, 15)]
      const [a, b, p] = [rng.int(2, 9), rng.int(2, 9), rng.intExcept(-6, 6, [0])]
      const X = `(x ${signed(-h)})`
      const Y = `(y ${signed(-v)})`
      const cases: [string, string[], string[]][] = [
        [`${Y}^2 = ${4 * p}${X}`, [`y = √(${4 * p}${X}) ${signed(v)}`, `y = -√(${4 * p}${X}) ${signed(v)}`], [`x = ${Y}^2/(${4 * p}) ${signed(h)}`]],
        [`${X}^2/${a * a} - ${Y}^2/${b * b} = 1`, [`x = ${a}√(1 + ${Y}^2/${b * b}) ${signed(h)}`, `y = ${b}√(${X}^2/${a * a} - 1) ${signed(v)}`], [`${Y}^2 = ${b * b}(${X}^2/${a * a} - 1)`]],
        [`${X}^2/${a * a} + ${Y}^2/${b * b} = 1`, [`y = ${b}√(1 - ${X}^2/${a * a}) ${signed(v)}`, `x = -${a}√(1 - ${Y}^2/${b * b}) ${signed(h)}`], [`|${Y}| = ${b}√(1 - ${X}^2/${a * a})`]],
      ]
      for (const [answer, halves, whole] of cases) {
        for (const half of halves) if (grade(eq(answer), half).verdict === 'correct') passed.push(`${answer} <- ${half}`)
        for (const same of whole) if (grade(eq(answer), same).verdict !== 'correct') refused.push(`${answer} <- ${same}`)
      }
    }
    expect(passed).toEqual([])
    expect(refused).toEqual([])
  })
})

const polar = ['r', 'θ']
rows('equations with a large constant', [
  [eq('y = 200/x'), 'xy = 200', 'right'],
  [eq('y = 210/x'), 'xy = 210', 'right'],
  [eq('y = 600/x'), 'xy = 600', 'right'],
  [eq('y = 210/x'), 'xy = 211', 'wrong'],
  [eq('x*y = 1200'), 'y = 1200/x', 'right'],
  [eq('x*y = 90000'), 'y = 90000/x', 'right'],
  [eq('r cos θ = 18', polar), 'r = 18/cos θ', 'right'],
  [eq('r = 18/cos θ', polar), 'r cos θ = 18', 'right'],
  [eq('r = 24/(cos θ + sin θ)', polar), 'r cosθ + r sinθ = 24', 'right'],
  [eq('r = 24/(cos θ + sin θ)', polar), 'r cosθ - r sinθ = 24', 'wrong'],
  [eq('y = 286*2^x'), 'ln y = ln 286 + x ln 2', 'right'],
  [eq('y = 286*2^x'), 'ln y = ln 286 + x ln 3', 'wrong'],
  [eq('y = 4/x'), 'xy = 4', 'right'],
  [eq('(x - 300)^2 + (y - 400)^2 = 25'), 'y = 400 + √(25 - (x-300)²)', 'wrong'],
  // Two curves nobody can draw are not the same curve.
  [eq('x^2 + y^2 = 25'), 'x² + y² = -25', 'wrong'],
])

rows('a fraction that still cancels', [
  [expr('(x + 3)/(x - 2)', { form: 'simplified' }), '(x²+4x+3)/(x²-x-2)', 'note', /cancel/],
  [expr('(x + 3)/(x - 2)', { form: 'simplified' }), '((x+3)(x+1))/((x-2)(x+1))', 'note', /cancel/],
  [expr('(x + 3)/(x - 2)', { form: 'simplified' }), '(2x+6)/(2x-4)', 'note', /cancel/],
  [expr('(x + 3)/(x - 2)', { form: 'simplified' }), '((x+3)(x²+1))/((x-2)(x²+1))', 'note', /cancel/],
  [expr('(x + 3)/(x - 2)', { form: 'simplified' }), '(x+3)/(x-2)', 'right'],
  [expr('(x + 3)/(x - 2)', { form: 'simplified' }), '(3+x)/(-2+x)', 'right'],
  [expr('(x + 3)/(x - 2)', { form: 'simplified' }), '1 + 5/(x-2)', 'right'],
  [expr('1/(x + 4)', { form: 'simplified' }), '(x-4)/(x²-16)', 'note', /cancel/],
  [expr('1/(x + 4)', { form: 'simplified' }), '1/(4+x)', 'right'],
  [expr('1/x', { form: 'simplified' }), '(x+1)/(x²+x)', 'note', /cancel/],
  [expr('1/(x - 2)^2', { form: 'simplified' }), '1/(x²-4x+4)', 'right'],
  [expr('1/(x^2 - 4x + 4)', { form: 'simplified' }), '1/(x-2)^2', 'right'],
  [expr('1/(x - 2)^2', { form: 'simplified' }), '(x-2)/(x-2)^3', 'note'],
  [expr('x/(x + 1)', { form: 'simplified' }), '1/(1+1/x)', 'note'],
  [expr('(2x + 1)/(3y)', { form: 'simplified' }, ['x', 'y']), '(2x+1)/(3y)', 'right'],
  [expr('(x + y)/(x - y)', { form: 'simplified' }, ['x', 'y']), '(x+y)²/(x²-y²)', 'note', /cancel/],
  // A letter on the bottom of the answer itself is no leftover, whatever stands on top.
  [expr('sin(x)/x', { form: 'simplified' }), 'sin(x)/x', 'right'],
  [expr('sin(x)/x', { form: 'simplified' }), 'x^-1 sin x', 'right'],
  [expr('(e^x - 1)/x', { form: 'simplified' }), 'e^x/x - 1/x', 'right'],
  [expr('ln(x)/(x - 1)', { form: 'simplified' }), '-ln(x)/(1-x)', 'right'],
  [expr('sqrt(x)/x', { form: 'simplified' }), '1/sqrt(x)', 'right'],
  [expr('|x|/x', { form: 'simplified' }), 'x/|x|', 'right'],
  // Nothing can be cancelled by hand here, so she is not told to.
  [expr('sin(x)/(1 + cos(x))', { form: 'simplified' }), '(1-cos x)/sin x', 'right'],
])

rows('brackets left out around the bottom of a fraction', [
  [eq('r = 6/(1 + 2cos θ)', polar), 'r=6/1+2cosθ', 'note', /two ways/],
  [eq('r = 6/(1 + 2cos θ)', polar), '6/1+2cosθ=r', 'note', /two ways/],
  [eq('y = (x + 3)/(x - 2)'), 'y=x+3/x-2', 'note', /two ways/],
  [eq('y = (x + 3)/(x - 2)'), 'y=(x+3)/x-2', 'note', /two ways/],
  [eq('y = (x + 3)/(x - 2)'), 'y=(x+3)/x+2', 'wrong'],
  [expr('1/(x - 2) + 3'), '1/x-2+3', 'note', /two ways/],
  [expr('3 + 1/(x - 2)'), '3+1/x-2', 'note', /two ways/],
  [expr('(x + 3)/(x - 2) + 5'), 'x+3/x-2+5', 'note', /two ways/],
  [expr('2/(x - 1) + 3/(x + 2)'), '2/x-1+3/x+2', 'note', /two ways/],
  [expr('ln((x + 1)/(x - 2))'), 'ln(x+1/x-2)', 'note', /two ways/],
  [expr('1/(x^2 + 2x + 5)'), '1/x^2+2x+5', 'note', /two ways/],
  [expr('1/(x - 2) + 3'), '1/x-2+4', 'wrong'],
  [expr('6/(1+2x)'), '6/1+2x', 'note', /two ways/],
])

rows('π beside a letter', [
  [expr('sin(πx)'), 'sinπx', 'right'],
  [expr('sin(πx)'), 'sin(xπ)', 'right'],
  [expr('3cos(πx/6) + 2'), '3cos(xπ/6)+2', 'right'],
  [expr('3cos(πx/6) + 2'), '3cosπx/6+2', 'note', /two ways/],
  [expr('n·cos(πn)', { integers: true }, ['n']), 'n·cos(nπ)', 'right'],
  [expr('2πrh', {}, ['r', 'h']), '2rhπ', 'right'],
  [expr('2πrh', {}, ['r', 'h']), '2rπh', 'right'],
  [expr('πr^2', {}, ['r']), 'rπr', 'right'],
  [expr('π·θ', {}, ['θ']), 'θπ', 'right'],
])

const eq2 = (answer: string) => eq(answer, ['t', 'y'])
rows('a formula with a rounded base', [
  [expr('200e^(0.35t)', {}, ['t']), '200(1.4190675)^t', 'note', /round/],
  [expr('200e^(0.35t)', {}, ['t']), '200(1.419)^t', 'note', /round/],
  [expr('200e^(0.35t)', {}, ['t']), '200(1.42)^t', 'wrong'],
  [expr('1000(1 + 0.06/12)^(12t)', {}, ['t']), '1000(1.0616778)^t', 'note', /round/],
  [expr('1000(1 + 0.06/12)^(12t)', {}, ['t']), '1000(1.06)^t', 'wrong'],
  [expr('1000(1 + 0.06/12)^(12t)', {}, ['t']), '1000(1.005)^(12t)', 'right'],
  [expr('80*0.5^(t/12)', {}, ['t']), '80e^(-0.0578t)', 'note', /round/],
  [expr('5(1/2)^(t/5)', {}, ['t']), '5e^(-0.1386t)', 'note'],
  [expr('0.5x + 1000'), '0.51x + 1000', 'wrong'],
  [eq2('y = 200e^(0.35t)'), 'y = 200(1.419)^t', 'note', /round/],
  [eq2('y = 1000(1 + 0.06/12)^(12t)'), 'y = 1000(1.06)^t', 'wrong'],
])

rows('thousands commas in a list or a point', [
  [values('1200', '300'), '1,200, 300', 'right'],
  [values('1200', '300'), '1,200 and 300', 'right'],
  [values('1200', '300'), '1,200,300', 'note', /comma/],
  [values('1500'), '1,500', 'right'],
  [values('1', '200'), '1,200', 'right'],
  [values('1', '200'), '1, 200', 'right'],
  [values('1200'), '1, 200', 'wrong'],
  [part({ kind: 'values', what: 'terms', ordered: true, answer: ['1000', '1200', '1440'] }), '$1,000, $1,200, $1,440', 'right'],
  [point('1200', '5'), '(1,200, 5)', 'right'],
  [point('1200', '5'), '(1,300, 5)', 'wrong'],
  [point('1', '200'), '(1,200)', 'right'],
])

rows('an angle in the other unit', [
  [decimal(0.5236, 2, { angle: 'rad' }), '30°', 'note', /degrees/],
  [decimal(0.5236, 2, { angle: 'rad' }), '30', 'note', /degrees/],
  [decimal(0.5236, 2, { angle: 'rad' }), '30.0°', 'note', /degrees/],
  [decimal(0.5236, 2, { angle: 'rad' }), '40', 'wrong'],
  [decimal(1.0472, 2, { angle: 'rad' }), '60°', 'note', /degrees/],
  [decimal(0.349066, 2, { angle: 'rad' }), '20°', 'note', /degrees/],
  [decimal(0.0873, 2, { angle: 'rad' }), '5°', 'note', /degrees/],
  [decimal(0.0873, 2, { angle: 'rad' }), '5', 'wrong'],
  [decimal(0.5236, 2, { angle: 'rad' }), '0.52 rad', 'right'],
  [decimal(30, 1, { angle: 'deg' }), '0.52 rad', 'note', /radians/],
  [part({ kind: 'exact', answer: '5π/6', angle: 'rad' }), '5π/6 rad', 'right'],
  [part({ kind: 'exact', answer: '5π/6', angle: 'rad' }), '5π/6 radians', 'right'],
  [part({ kind: 'exact', answer: '150', angle: 'deg', unit: '°' }), '5π/6 radians', 'note', /radians/],
  [part({ kind: 'values', what: 'angles', answer: ['π/6', '5π/6'], angle: 'rad' }), 'π/6 rad, 5π/6 rad', 'right'],
])

const gas = ['P', 'V', 'n', 'R', 'T']
rows('letters side by side after a slash', [
  [expr('n*R*T/P', {}, gas), 'nR/PT', 'note', /two ways/],
  [expr('n*R*T/P', {}, gas), 'nRT/P', 'right'],
  [expr('n*R*T/P', {}, gas), '(nR/P)T', 'right'],
  [expr('n*R*T/P', {}, gas), 'nR/P*T', 'right'],
  [expr('P*V*R/n', {}, gas), 'PV/nR', 'note', /two ways/],
  [expr('P*V/(n*R)', {}, gas), 'PV/nR', 'note', /two ways/],
  [expr('x/2'), '1/2x', 'right'],
  [expr('2x/3'), '2/3x', 'right'],
  [expr('5π/6 + x'), '5/6π + x', 'right'],
  [eq('V = n*R*T/P', [...gas]), 'V = nR/PT', 'note', /two ways/],
])

describe('a semicolon inside a box', () => {
  const p = part({ kind: 'boxes', answer: '1; 2', layout: 'row', boxes: [{ id: 'x', label: 'x' }, { id: 'y', label: 'y' }] })
  it('never fills the next box', () => {
    expect(gradePart(p, { 'a.x': '1;2', 'a.y': '9' }).verdict).toBe('invalid')
    expect(gradePart(p, { 'a.x': '1;2', 'a.y': '' }).verdict).toBe('invalid')
    expect(gradePart(p, { 'a.x': '1', 'a.y': '2' }).verdict).toBe('correct')
  })
  it('names the box that cannot be read, and the first empty one', () => {
    expect(gradePart(p, { 'a.x': '1', 'a.y': '3..' })).toMatchObject({ verdict: 'invalid', box: 'y' })
    expect(gradePart(p, { 'a.x': '1', 'a.y': '' })).toMatchObject({ verdict: 'invalid', box: 'y' })
  })
})

const interval = (answer: string) => part({ kind: 'interval', answer })
rows('a set in her own letters and words', [
  [interval('[4, ∞)'), 't ≥ 4', 'right'],
  [interval('[4, ∞)'), 'h>=4', 'right'],
  [interval('[4, ∞)'), 'θ ≥ 4', 'right'],
  [interval('[4, ∞)'), '4 ≤ t', 'right'],
  [interval('[4, ∞)'), 't > 4', 'wrong'],
  [interval('(2, 5]'), '2<t≤5', 'right'],
  [interval('(-∞, -3) ∪ (3, ∞)'), 't < -3 or t > 3', 'right'],
  [interval('[4, ∞)'), 'no solution', 'wrong'],
  [interval('[4, ∞)'), 'none', 'wrong'],
  [interval('∅'), 'no solution', 'right'],
  [interval('∅'), 'none', 'right'],
  [interval('(-∞, ∞)'), 'any real number', 'right'],
  [interval('(-∞, ∞)'), 'all real numbers', 'right'],
  [interval('[4, ∞)'), 'any real number', 'wrong'],
  [interval('[4, ∞)'), 'more than four', 'note', /Write it like/],
  [interval('[4, ∞)'), 't ≥ 4 and h', 'note'],
])

describe('no message speaks of a box that is not there', () => {
  it.each(['banana', 't', '4', '2<', 'x ≥', '[-√3, √3]', 'some <= 2', 'x', '(2 5)', '[4, )'])('%s', (text) => {
    const g = grade(interval('[4, ∞)'), text)
    expect(g.verdict).toBe('invalid')
    expect(words(g)).not.toMatch(/set-builder|belongs in/)
  })
})

rows('entries that are not an answer at all', [
  [expr('3t + 2', {}, ['t']), '1/0', 'note', /no value/],
  [expr('3t + 2', {}, ['t']), '0/0', 'note', /no value/],
  [expr('3t + 2', {}, ['t']), '√(-4)', 'note', /no value/],
  [expr('3t + 2', {}, ['t']), '1/(2-2)', 'note', /no value/],
  [expr('3t + 2', {}, ['t']), '1e', 'note'],
  [expr('3t + 2', {}, ['t']), '√(t - 6)', 'wrong'],
  [part({ kind: 'complex', answer: ['2 + 3i'] }), '3 3', 'note', /space/],
  [part({ kind: 'complex', answer: ['2 + 3i'] }), '2 3', 'note', /space/],
  [part({ kind: 'complex', answer: ['23'] }), '2 3', 'note', /space/],
  [part({ kind: 'complex', answer: ['2 + 3i'] }), '2 + 3 i', 'right'],
  [part({ kind: 'reading', answer: '64', value: 64, tol: 2 }), '62-66', 'note', /one number/],
  [part({ kind: 'reading', answer: '-4', value: -4, tol: 1 }), '62-66', 'note', /one number/],
  [part({ kind: 'reading', answer: '-4', value: -4, tol: 1 }), '-4', 'right'],
  [part({ kind: 'reading', answer: '0.002', value: 0.002, tol: 0.0001 }), '2e-3', 'right'],
  [part({ kind: 'reading', answer: '0.002', value: 0.002, tol: 0.0001 }), '2 x 10^-3', 'right'],
])

const roundedVector = part({ kind: 'point', as: 'vector', answer: ['12.3', '-8.6'], places: 1, values: [12.31, -8.58] })
rows('a rounded number in another dress', [
  [decimal(-32.77, 1), '- 32.8', 'right'],
  [decimal(-32.77, 1), '(-32.8)', 'right'],
  [decimal(-32.77, 1), '-(32.8)', 'right'],
  [decimal(-32.77, 1), '(32.8)', 'wrong'],
  [decimal(12.31, 1), '≈12.3', 'right'],
  [decimal(12.31, 1), '~ 12.3', 'right'],
  [decimal(12.31, 1), '12,3', 'note', /point/],
  [decimal(12000, 0), '12,000', 'right'],
  [roundedVector, '⟨12.3, - 8.6⟩', 'right'],
  [roundedVector, '12.3i + (-8.6)j', 'right'],
  [part({ kind: 'exact', answer: '5' }), '≈5', 'right'],
])

rows('a leading minus that belongs to the base', [
  [expr('(-1)^n', { integers: true }, ['n']), '-1^n', 'note', /two ways/],
  [expr('(-1)^n*n', { integers: true }, ['n']), '-1^n·n', 'note', /two ways/],
  [expr('5*(-2)^(n-1)', { integers: true }, ['n']), '5·-2^(n-1)', 'note', /two ways/],
  [expr('x^2'), '-x^2', 'wrong'],
  [expr('(-1)^n', { integers: true }, ['n']), '1^n', 'wrong'],
])

rows('squares that have the same solutions', [
  [eq('y = 2x - 5'), '(y-2x+5)²=0', 'right'],
  [eq('y = 0'), 'y^2=0', 'right'],
  [eq('y = 2x - 5'), '(y-2x+5)(x-1)²=0', 'wrong'],
  [eq('y = 2x - 5'), '(y-2x+5)(x-60)=0', 'wrong'],
])

rows('a vector typed another way', [
  [vector('1/√17', '4/√17'), '1/√17 <1,4>', 'note', /Multiply/],
  [vector('√17/17', '4√17/17'), '√17/17<1,4>', 'note', /Multiply/],
  [vector('3/5', '-4/5'), '1/5<3,-4>', 'note', /Multiply/],
  [vector('3', '-9'), '3<1,-3>', 'note', /Multiply/],
  [vector('2', '-1'), '-<-2,1>', 'note', /Multiply/],
  [vector('√17/17', '4√17/17'), '(1/(2√17))<2,8>', 'note', /Multiply/],
  [vector('2', '8'), 'v = <2,8>', 'right'],
  [vector('2', '8'), '<2, 8', 'note', /closing bracket is missing/],
  [vector('2', '8'), '⟨2, 8', 'note', /closing bracket is missing/],
  [vector('2', '8'), '2, 8>', 'note', /opening bracket is missing/],
  [vector('2', '8'), '(2, 8)i', 'note', /after the closing parenthesis/],
  [vector('3', '4'), '⟨1, 2⟩ + ⟨2, 2⟩', 'note'],
  [vector('2', '-3'), '2i - 3j', 'right'],
])

const eastNorth = part({ kind: 'point', as: 'vector', answer: ['336.1', '74.0'], places: 1, values: [336.12, 74.02], unit: 'mi/h' })
rows('compass letters', [
  [eastNorth, '336.1 E, 74 N', 'note', /letters/],
  [eastNorth, 'E 336.1, N 74.0', 'note', /letters/],
  [eastNorth, '336.1, 74.0', 'right'],
  [decimal(77.58, 1, { angle: 'deg', unit: '°' }), 'N 77.6 E', 'note', /one angle/],
  [decimal(77.58, 1, { angle: 'deg', unit: '°' }), '77.6° east of north', 'note', /one angle/],
  [part({ kind: 'point', as: 'vector', answer: ['3', '4'], unit: 'N' }), '3 N, 4 N', 'right'],
])

rows('units spelled out', [
  [decimal(4527.6, 0, { unit: 'ft·lb' }), '4528 ft lb', 'right'],
  [decimal(4527.6, 0, { unit: 'ft·lb' }), '4528 ft-lb', 'right'],
  [decimal(4527.6, 0, { unit: 'ft·lb' }), '4528 foot-pounds', 'right'],
  [decimal(82.21, 1, { unit: 'lb' }), '82.2 pounds', 'right'],
  [decimal(82.21, 1, { unit: 'lb' }), '82.2lbs', 'right'],
  [decimal(0.753, 2, { unit: 'mi' }), '0.75 miles', 'right'],
  [decimal(16.52, 1, { unit: 'mph' }), '16.5 mi/h', 'right'],
  [decimal(16.52, 1, { unit: 'mi/h' }), '16.5 mph', 'right'],
  [decimal(16.52, 1, { unit: 'mi/h' }), '16.5 miles per hour', 'right'],
  [decimal(16.52, 1, { unit: 'mi/h' }), '16.5 km/h', 'note'],
  [decimal(7.23, 1, { unit: 'm/s' }), '7.2 meters per second', 'right'],
  [decimal(7.23, 1, { unit: 'm' }), '7.2 miles', 'note'],
])

it('names no slip that is not there', () => {
  const p = part({ kind: 'values', answer: ['1200', '300'], what: 'solutions', traps: [{ id: 'some_slip' as ErrorPatternId, answer: '1300, 300', witness: 'You did that.' }] })
  expect(verdict(grade(p, '1,300, 300'))).toBe('some_slip')
})

rows('a unit behind the brackets', [
  [part({ kind: 'point', as: 'vector', answer: ['336.1', '95.3'], places: 1, values: [336.08, 95.26], unit: 'mi/h' }), '<336.1, 95.3> mph', 'right'],
  [part({ kind: 'point', as: 'vector', answer: ['2', '8'], unit: 'N' }), '<2, 8> newtons', 'right'],
  [part({ kind: 'point', as: 'vector', answer: ['2', '8'], unit: 'N' }), '<2, 8> lb', 'note', /after the closing bracket/],
])
