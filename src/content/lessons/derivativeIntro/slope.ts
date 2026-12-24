/** dv.slope: f(a + h), the difference quotient, and its limit, the slope of the curve at one point. */
import { makePart, planOf } from '@/content/parts/build'
import type { PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { slopeCalc } from './calc'
import { type Curve, nextPointSlope, polyCurve, printed, reciprocalCurve, rootCurve, unclear } from './curves'
import { formulaHint, large, picture, quotientTex, said } from './write'

const PROMPTS = [
  (f: string, a: number): string => `How steep is the graph of $${f}$ at the point where $x = ${a}$? Find the slope there from the definition.`,
  (f: string, a: number): string => `Find the slope of the curve $${f.replace('f(x)', 'y')}$ at $x = ${a}$. Call the formula $f(x)$, and start with a second point that is $h$ to the right.`,
  (f: string, a: number): string => `The picture shows $${f}$ and a dashed line through two of its points. Find the slope of the curve itself at the coral dot, where $x = ${a}$.`,
] as const

export function slopeDraft(curve: Curve, a: number, prompt = 0): PartsDraft {
  const [shifted, quotient] = [curve.shifted(a), curve.quotient(a)]
  const height = curve.height(a)
  const next = curve.pole === a + 1 ? null : nextPointSlope(curve, a)
  // A root bends so little that a step of one lies on the curve: its second point is farther away.
  const second = curve.start === undefined ? a + 1 : curve.start + Math.round(2.5 * Number(height)) ** 2
  const upsideDown = 'Your fraction is upside down. The two roots stand on the bottom of your simplified formula, and they stay there when $h$ goes to $0$.'
  const wrongSign = 'Your answer has the wrong sign. Go back to your simplified formula and put $0$ in for $h$. Then look at the sign of the top and at the sign of the bottom.'
  // Her simplified formula was right already, so these two notes are about the last step only.
  const atTheEnd = (s: PartTrap): PartTrap => ({ ...s, witness: s.id === 'dv_reciprocal_sign' ? wrongSign : s.id === 'lm_conjugate_upside' ? upsideDown : s.witness })
  const figure = (tangent?: number) =>
    picture({
      curve,
      a,
      ...(curve.pole === a + 1 ? {} : { secantTo: second }),
      ...(tangent === undefined ? {} : { tangent }),
      ariaLabel: `The graph of f. A coral dot marks the point where x = ${said(a)}. A dashed line runs through it and through ${curve.start === undefined ? 'the point of the graph one unit to the right' : 'another point of the graph, farther to the right'}.${tangent === undefined ? '' : ' A coral line touches the graph at the coral dot.'}`,
    })
  return {
    title: 'The slope at a point',
    prompt: PROMPTS[prompt % PROMPTS.length]!(`f(x) = ${large(curve.text)}`, a),
    figures: [figure()],
    parts: [
      makePart(
        {
          kind: 'expression',
          id: 'a',
          label: 'Second height',
          ask: `Find $f(${a} + h)$.${shifted.expanded ? ' Multiply it out and collect the terms.' : ''}`,
          answer: shifted.answer,
          vars: ['h'],
          form: shifted.expanded ? 'expanded' : 'any',
          hint: formulaHint('h'),
          nudge: 'The $x$ of the second point is the first $x$ plus $h$. What does the formula of $f$ do with an input? Do the same with the whole sum.',
          ruleCard: 'dv-secant',
          reveal: shifted.reveal,
          wrongNote: 'Put parentheses around the whole input wherever the formula has an $x$. Then work it out again, signs included.',
        },
        shifted.slips,
      ),
      makePart(
        {
          kind: 'expression',
          id: 'b',
          label: 'Slope of the secant',
          ask: `Now find $${quotientTex(a)}$. Simplify it until $h$ can be $0$.`,
          answer: quotient.answer,
          vars: ['h'],
          at: { h: 0 },
          hint: formulaHint('h'),
          nudge: 'Subtract the two heights. What is left on top has an $h$ in it that cancels with the one below.',
          ruleCard: 'dv-order',
          reveal: quotient.reveal,
          wrongNote: 'Check two things: the whole first height is subtracted, and one $h$ is canceled. The formula still has an $h$ in it at this point.',
        },
        quotient.slips,
      ),
      makePart(
        {
          kind: 'exact',
          id: 'c',
          label: 'Slope of the curve',
          ask: `Let $h$ go to $0$. What is the slope of the curve at $x = ${a}$?`,
          answer: curve.slope(a),
          nudge: 'After simplifying, nothing stops you from putting zero in for $h$.',
          ruleCard: 'dv-limit',
          reveal: [curve.limitLine(a)],
          wrongNote: 'Put $0$ in for every $h$ of your simplified formula, and work out what is left.',
        },
        [
          { id: 'dv_value_for_slope', answer: height, witness: `That is $f(${a})$, how high the point is. The question is how steep the curve is there.` },
          ...curve.slopeSlips(a).flatMap((s) => (s && ['dv_reciprocal_sign', 'lm_conjugate_upside', 'dv_radical_two_lost'].includes(s.id) ? [atTheEnd(s)] : [])),
          next !== null && { id: 'dv_secant_for_tangent', answer: next, witness: `That is the slope of the dashed line, from $x = ${a}$ to $x = ${a + 1}$. It is your formula with $h = 1$, and $h$ is supposed to go to $0$.` },
        ],
      ),
    ].map((p, i, all) => (i === all.length - 1 ? { ...p, figureAfter: figure(curve.slopeNumber(a)) } : p)),
    calc: slopeCalc(curve.text, a),
    graphIt: curve.text,
    params: { variant: curve.variant, f: curve.text, a },
  }
}

const checked = (curve: Curve, a: number, prompt: number): PartsDraft | null => (printed(curve, a, [curve.height(a), curve.slope(a), nextPointSlope(curve, a)]) ? null : slopeDraft(curve, a, prompt))

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { quadratic: 55, cubic: 15, reciprocal: 15, root: 15 })
  const prompt = rng.int(0, PROMPTS.length - 1)
  if (plan === 'root') {
    const b = rng.chance(0.4) ? 0 : rng.intExcept(-6, 8, [0])
    const a = rng.pick([1, 2, 3, 4, 5]) ** 2 - b
    return a === 0 || a < -4 ? null : checked(rootCurve(b), a, prompt)
  }
  if (plan === 'reciprocal') return checked(reciprocalCurve(rng.intExcept(-8, 8, [0])), rng.pick([-4, -3, -2, 1, 2, 3, 4]), prompt)
  const a = rng.intExcept(-4, 4, [0])
  const curve = plan === 'cubic' ? polyCurve([1, 0, rng.chance(0.4) ? 0 : rng.intExcept(-9, 9, [0]), rng.int(-9, 9)]) : polyCurve([rng.pick([1, 1, -1, -1, 2, -2, 3, -3]), rng.chance(0.2) ? 0 : rng.intExcept(-6, 6, [0]), rng.chance(0.2) ? 0 : rng.intExcept(-9, 9, [0])])
  if (unclear(curve, a)) return null
  const slope = curve.slopeNumber(a)
  return slope === 0 || Math.abs(slope) > 30 || Math.abs(curve.f(a)) > 60 ? null : checked(curve, a, prompt)
}

export const SLOPE: PartsTemplate = {
  id: 'dv.slope',
  title: 'The slope at a point',
  description: 'Take a second point h away, find the slope between the two points, and let h go to zero.',
  draw,
}
