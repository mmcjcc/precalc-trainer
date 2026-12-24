/** dv.tangent: the height, the slope, and the line that goes through the point with that slope. */
import { makePart, planOf } from '@/content/parts/build'
import { frac, sum } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { tangentCalc } from './calc'
import { type Curve, polyCurve, printed, reciprocalCurve, rootCurve, type Slip } from './curves'
import { large, picture, quotientTex, said, valueAt } from './write'

const PROMPTS = [
  (f: string, a: number): string => `Find the equation of the tangent line to the graph of $${f}$ at $x = ${a}$.`,
  (f: string, a: number): string => `A line touches the graph of $${f}$ at the point where $x = ${a}$ and has the same slope as the graph there. What is its equation?`,
  (f: string, a: number): string => `Close to $x = ${a}$, the graph of $${f}$ is almost a straight line. Find the equation of that line, the tangent at $x = ${a}$.`,
] as const

/** A slope as a pair [top, bottom], from its text. */
const pair = (text: string): [number, number] => {
  const [n, d = 1] = text.split('/').map(Number) as [number, number?]
  return [n, d]
}

/** y = (n/d)x + (r/d), typed. */
const line = ([n, d]: [number, number], r: number): string => `y = ${sum([[pairOf(n, d), 'x'], [pairOf(r, d), '']])}`
const pairOf = (n: number, d: number): number | readonly [number, number] => {
  const [a, b] = pair(frac(n, d))
  return b === 1 ? a : [a, b]
}

/** "x - 3", "x + 3" as it is written, for a point at 3 or at −3. */
const minus = (v: string, by: number): string => `${v} ${by < 0 ? '+' : '-'} ${Math.abs(by)}`

export function tangentDraft(curve: Curve, a: number, prompt = 0): PartsDraft {
  const height = Number(curve.height(a))
  if (!Number.isInteger(height)) throw new Error(`the height at ${a} is not a whole number`)
  const [n, d] = pair(curve.slope(a))
  const slope = large(curve.slope(a))
  // The heights of all these lines at x = 0, over the slope's own bottom.
  const answer = line([n, d], height * d - n * a)
  const [wrongPoint, wrongHeight] = [height * d + n * a, -height * d - n * a]
  const steep = n === 1 && d === 1 ? '' : n === -1 && d === 1 ? '-' : slope
  const right = `y ${height < 0 ? '+' : '-'} ${Math.abs(height)} = ${steep}(${minus('x', a)})`
  const point = `$(${a}, ${height})$`
  const formula = curve.derivative.answer
  const slips: Slip[] = [
    { id: 'dv_point_sign', answer: line([n, d], wrongPoint), witness: wrongPoint === wrongHeight ? `Your line goes through the origin, but not through ${point}. One of the two coordinates has the wrong sign: the formula has $x - a$ in it, and $y - f(a)$.` : `Your line goes through $(${-a}, ${height})$ instead of ${point}. Look at the $x - a$ in the formula, and at the sign of the last product if you multiplied the parentheses out.` },
    { id: 'dv_height_sign', answer: line([n, d], wrongHeight), witness: `Your line goes through $(${a}, ${-height})$ instead of ${point}. Look at the $y - f(a)$ in the formula, and at the sign of the height if you moved it to the other side.` },
    { id: 'dv_point_as_intercept', answer: line([n, d], height * d), witness: `Your line crosses the y-axis at $${height}$. That is the height at $x = ${a}$, not at $x = 0$.` },
    { id: 'dv_point_swapped', answer: line([n, d], a * d - n * height), witness: `Your line goes through $(${height}, ${a})$. The two coordinates of the point have changed places.` },
    { id: 'dv_formula_as_slope', answer: `y = (${formula})(${minus('x', a)}) ${height < 0 ? '-' : '+'} ${Math.abs(height)}`, witness: `You used the formula $f'(x) = ${large(formula)}$ as the slope. That makes another curve. The line needs the one number $f'(${a})$.` },
  ]
  const picked = (tangent: boolean) =>
    picture({
      curve,
      a,
      ...(tangent ? { tangent: curve.slopeNumber(a) } : {}),
      ariaLabel: `The graph of f with a dot at the point where x = ${said(a)}.${tangent ? ' A line touches the graph there.' : ''}`,
    })
  const heights = curve.heightSlips(a)
  const shifted = curve.shifted(a)
  return {
    title: 'The tangent line',
    prompt: PROMPTS[prompt % PROMPTS.length]!(`f(x) = ${large(curve.text)}`, a),
    parts: [
      {
        ...makePart(
          {
            kind: 'exact',
            id: 'a',
            label: 'Height of the point',
            ask: `The line touches the graph at $x = ${a}$. How high is the point, $f(${a})$?`,
            answer: String(height),
            nudge: 'The point is on the graph, so its height comes from the formula of the graph.',
            ruleCard: 'dv-meaning',
            reveal: [curve.heightLine(a)],
            wrongNote: 'Put the number in parentheses in place of $x$, and work out powers before anything else.',
          },
          heights,
        ),
        figureAfter: picked(false),
      },
      makePart(
        {
          kind: 'exact',
          id: 'b',
          label: 'Slope of the tangent',
          ask: `Find the slope there, $f'(${a})$.`,
          answer: curve.slope(a),
          nudge: 'The tangent has the slope of the curve at that point: the limit of the difference quotient.',
          ruleCard: 'dv-definition',
          reveal: [`${shifted.expanded ? 'Multiply out and collect: ' : ''}$f(${a} + h) = ${large(shifted.answer)}$`, ...curve.quotient(a).reveal, curve.limitLine(a)],
          wrongNote: `Work out $${quotientTex(a)}$ step by step: subtract, cancel the $h$, and let $h$ go to $0$ at the end. Check the sign of every term on the way.`,
        },
        [{ id: 'dv_value_for_slope', answer: String(height), witness: `That is the height $f(${a})$ again. The slope says how steep the curve is at that point.` }, ...curve.slopeSlips(a)],
      ),
      {
        ...makePart(
          {
            kind: 'equation',
            id: 'c',
            label: 'Tangent line',
            ask: 'Write the equation of the tangent line. Any correct form is fine.',
            answer,
            vars: ['x', 'y'],
            nudge: 'You have a point and a slope. That is all a line needs.',
            ruleCard: 'dv-tangent',
            reveal: [`Through ${point} with slope $${slope}$: $${right}$`, `Multiply out and move the height over: $y = ${large(sum([[pairOf(n, d), 'x'], [pairOf(-n * a, d), ''], [height, '']]))}$`, `$${large(answer)}$`],
            wrongNote: `Test your equation: put $x = ${a}$ into it. Does it give the height of the point? Then look at the number in front of $x$: is it the slope you found?`,
          },
          slips,
        ),
        figureAfter: picked(true),
      },
    ],
    calc: tangentCalc(curve.text, a),
    graphIt: curve.text,
    params: { variant: curve.variant, f: curve.text, a },
  }
}

function once(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { quadratic: 55, cubic: 20, reciprocal: 15, root: 10 })
  const flat = planOf(seed + 7919, { no: 90, yes: 10 }) === 'yes'
  const prompt = rng.int(0, PROMPTS.length - 1)
  let curve: Curve
  let a: number
  if (plan === 'root') {
    const b = rng.chance(0.4) ? 0 : rng.intExcept(-8, 9, [0])
    curve = rootCurve(b)
    a = rng.pick([1, 2, 2, 3, 4, 4]) ** 2 - b
  } else if (plan === 'reciprocal') {
    a = rng.pick([-4, -3, -2, 1, 2, 3, 4])
    curve = reciprocalCurve(a * rng.intExcept(-6, 6, [0]))
    if (Math.abs(curve.slopeNumber(a) * a * a) > 12) return null
  } else {
    a = plan === 'cubic' ? rng.pick([-2, -1, 1, 2]) : rng.intExcept(-5, 5, [0])
    const b = rng.chance(0.15) ? 0 : rng.intExcept(-9, 9, [0])
    const front = plan === 'cubic' ? [1, 0, b] : [rng.pick([1, 1, 1, -1, -1, 2, -2, 3, -3]), b]
    // The height is drawn, and the constant of the formula follows from it, with the small heights less often:
    // the other curves have those.
    const c = rng.sign() * rng.pick([1, 2, 3, 4, 4, 5, 6, 6, 7, 7, 8, 8, 9, 9]) - valueAt([...front, 0], a)
    if (Math.abs(c) > 12) return null
    curve = polyCurve([...front, c])
  }
  const [height, slope] = [curve.f(a), curve.slopeNumber(a)]
  // Inside the standard window of a calculator, off both axes, and with a height and a slope that can be told apart.
  if (a === 0 || Math.abs(a) > 9 || height === 0 || Math.abs(height) > 9 || slope === 0 || slope === height || Math.abs(slope) > 20) return null
  if (printed(curve, a, [curve.height(a), curve.slope(a), ...[...curve.heightSlips(a), ...curve.slopeSlips(a)].map((s) => (s ? String(s.answer) : null))])) return null
  if (Math.abs(slope) === 1 && !flat) return null
  return tangentDraft(curve, a, prompt)
}

/** Many numbers do not fit: heights and slopes stay small, and none of them may stand in the prompt. So it looks for a while. */
function draw(rng: Rng, seed: number): PartsDraft | null {
  for (let i = 0; i < 25; i++) {
    const draft = once(rng, seed)
    if (draft) return draft
  }
  return null
}

export const TANGENT: PartsTemplate = {
  id: 'dv.tangent',
  title: 'The tangent line',
  description: 'Find the height and the slope at a point, then write the equation of the line that touches the graph there.',
  draw,
}
