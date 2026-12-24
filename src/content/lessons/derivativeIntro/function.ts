/** dv.function: the same three steps with x in place of a number, so that the answer is a formula for every slope. */
import { makePart, planOf } from '@/content/parts/build'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { slopeCalc } from './calc'
import { type Curve, polyCurve, printed, reciprocalCurve, rootCurve } from './curves'
import { formulaHint, large, picture, quotientTex, said } from './write'

const PROMPTS = [
  (f: string): string => `Use the limit definition to find the derivative of $${f}$.`,
  (f: string): string => `Let $${f}$. Find a formula for the slope of its graph at any $x$. Work from the limit definition of the derivative.`,
  (f: string): string => `Find $f'(x)$ for $${f}$. Start from the definition, not from a rule you may already know.`,
] as const

export function functionDraft(curve: Curve, c: number, prompt = 0): PartsDraft {
  const { quotientX: quotient, derivative } = curve
  return {
    title: 'The derivative from its definition',
    prompt: PROMPTS[prompt % PROMPTS.length]!(`f(x) = ${large(curve.text)}`),
    parts: [
      makePart(
        {
          kind: 'expression',
          id: 'a',
          label: 'Difference quotient',
          ask: `Find $${quotientTex('x')}$. Simplify it until $h$ can be $0$.`,
          answer: quotient.answer,
          vars: ['x', 'h'],
          at: { h: 0 },
          hint: formulaHint('x and h'),
          nudge: 'Work out $f(x + h)$ on paper first. Subtract all of $f(x)$, and look for the $h$ that cancels.',
          ruleCard: 'dv-order',
          reveal: quotient.reveal,
          wrongNote: 'Try an easy number for $x$ and one for $h$ in the quotient and in your formula. The two results have to match. The formula still has an $h$ in it at this point: letting $h$ go to $0$ is the next step.',
        },
        quotient.slips,
      ),
      makePart(
        {
          kind: 'expression',
          id: 'b',
          label: 'Derivative',
          ask: "Let $h$ go to $0$. What is $f'(x)$?",
          answer: derivative.answer,
          vars: ['x'],
          hint: formulaHint('x'),
          nudge: 'Only $h$ goes to zero. The $x$ stays, because the slope changes from point to point.',
          ruleCard: 'dv-definition',
          reveal: derivative.reveal,
          wrongNote: 'Go back to your quotient, put $0$ in for every $h$, and leave each $x$ as it is.',
        },
        derivative.slips,
      ),
      {
        ...makePart(
          {
            kind: 'exact',
            id: 'c',
            label: 'Slope at one point',
            ask: `Find $f'(${c})$.`,
            answer: curve.slope(c),
            nudge: 'The derivative is a formula for slopes. Which formula does the number go into, $f$ or the new one?',
            ruleCard: 'dv-meaning',
            reveal: [curve.slopeLine(c)],
            wrongNote: 'Put the number into the derivative you just found, in parentheses, and work it out step by step.',
          },
          [{ id: 'dv_value_for_slope', answer: curve.height(c), witness: `That is $f(${c})$, the height of the curve at $x = ${c}$. The little mark in $f'(${c})$ asks for the slope there.` }, ...curve.slopeAtSlips(c)],
        ),
        figureAfter: picture({ curve, a: c, tangent: curve.slopeNumber(c), ariaLabel: `The graph of f. A coral line touches it at the dot where x = ${said(c)}.` }),
      },
    ],
    calc: slopeCalc(curve.text, c),
    graphIt: curve.text,
    params: { variant: curve.variant, f: curve.text, c },
  }
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { quadratic: 55, cubic: 15, reciprocal: 15, root: 15 })
  const prompt = rng.int(0, PROMPTS.length - 1)
  if (plan === 'root') {
    const b = rng.chance(0.4) ? 0 : rng.intExcept(-8, 9, [0])
    const c = rng.pick([1, 2, 3, 4, 5, 6, 7, 8]) ** 2 - b
    return c === 0 || c < -5 || c > 64 ? null : functionDraft(rootCurve(b), c, prompt)
  }
  if (plan === 'reciprocal') {
    const k = rng.intExcept(-8, 8, [0])
    const c = rng.pick([-4, -3, -2, -1, 1, 2, 3, 4])
    return functionDraft(reciprocalCurve(k), c, prompt)
  }
  const c = rng.intExcept(-5, 5, [0])
  // A cubic always has an x term: without one, the worked quotient would print the derivative, 3x², as a term of its own.
  const curve =
    plan === 'cubic' ? polyCurve([1, 0, rng.intExcept(-6, 6, [0]), rng.int(-6, 6)]) : polyCurve([rng.intExcept(-6, 6, [0]), rng.chance(0.15) ? 0 : rng.intExcept(-6, 6, [0]), rng.chance(0.2) ? 0 : rng.intExcept(-6, 6, [0])])
  const slope = curve.slopeNumber(c)
  return slope === 0 || printed(curve, c, [curve.height(c), slope]) || Math.abs(slope) > 60 ? null : functionDraft(curve, c, prompt)
}

export const FUNCTION: PartsTemplate = {
  id: 'dv.function',
  title: 'The derivative from its definition',
  description: 'Simplify the difference quotient with x in it, let h go to zero, and use the formula at a point.',
  draw,
}
