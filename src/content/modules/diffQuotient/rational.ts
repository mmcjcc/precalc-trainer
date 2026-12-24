import { rat, ratToString } from '@/notation'
import { makeRng } from '@/content/rng'
import type { DifficultyKnobs, ProblemInstance, TemplateDef } from '@/content/types'
import { gcd } from '../explog/text'
import { buildInstance, step, type DqBuild } from './build'
import { mono, sum, times } from './text'

export type RationalShape = Omit<DqBuild, 'templateId' | 'version' | 'seed' | 'knobs'> & { templateId: 'dq.rational'; note: string; fxh: string; params: Record<string, number> }

/**
 * k/(mx + c). Path: combine the fractions on top over (mx + c)(mx + mh + c), distribute, combine (only -kmh survives),
 * divide by h, cancel. Answer: -km/((mx + c)(mx + mh + c)). Her own functions (own.ts) are built here too.
 */
export function rationalShape(k: number, m: number, c: number): RationalShape {
  const d0 = sum([mono(m, 1), mono(c)])
  const d1 = sum([mono(m, 1), mono(m, 0, 1), mono(c)])
  const f = `${k}/${m === 1 && c === 0 ? 'x' : `(${d0})`}`
  const fxh = `${k}/(${d1})`
  const den = m === 1 && c === 0 ? 'x(x + h)' : `(${d0})(${d1})`
  const top1 = `${times(k, d0)} ${k > 0 ? '-' : '+'} ${times(Math.abs(k), d1)}`
  const top2 = sum([mono(k * m, 1), mono(k * c), mono(-k * m, 1), mono(-k * m, 0, 1), mono(-k * c)])
  const answer = `${-k * m}/(${den})`
  const steps = [
    step(`((${top1})/(${den}))/h`, 'rewrite_fraction', `Subtract the two fractions on top over the common denominator ${den}.`, 'common-denominator', 'fractions combined'),
    step(`((${top2})/(${den}))/h`, 'distribute', 'Distribute on top, and let the minus reach every term.', 'minus-parens', 'numerator expanded'),
    step(`(${mono(-k * m, 0, 1)}/(${den}))/h`, 'combine_like', 'Combine like terms on top: only the h term survives.', 'combine-like', 'like terms combined'),
    step(`${mono(-k * m, 0, 1)}/(h${den})`, 'rewrite_fraction', 'Dividing by h is multiplying by 1/h: the h joins the denominator.', 'common-denominator', 'divided by h'),
    step(answer, 'simplify', 'Cancel the h on top with the h underneath (h ≠ 0). Leave the denominator factored.', 'factor-h', 'h cancelled'),
  ]
  const shown = ratToString(rat(-c, m))
  const near = Math.ceil(-c / m)
  return {
    templateId: 'dq.rational',
    f,
    fxh,
    steps,
    restrictions: ['h != 0', `x != ${shown}`, `x + h != ${shown}`],
    note: 'The answer keeps its h, and x and x + h must both stay away from the vertical asymptote.',
    secant: { x0: near + 1, h0: 2 },
    xDomain: [near - 4, near + 5],
    params: { a: k, c, m },
  }
}

/** f(x) = a/x, a/(x + c), or a/(mx + c) with m = 2 or 3. */
export const dqRationalTemplate: TemplateDef = {
  id: 'dq.rational',
  title: 'Rational f(x) = a/x',
  description: 'Combine the fractions on top first, then the h cancels. Also a/(x + c) and a/(2x + c).',
  version: 2,
  knobs: [{ key: 'negativeLead', label: 'Negative numerator', default: undefined }],
  generate(seed, knobs: DifficultyKnobs = {}): ProblemInstance {
    const rng = makeRng(seed)
    const negative = knobs.negativeLead === true || (knobs.negativeLead !== false && rng.chance(0.3))
    const a = (negative ? -1 : 1) * rng.pick([1, 2, 3, 4, 5, 6])
    const kind = rng.next()
    const m = kind < 0.55 ? 1 : rng.pick([2, 3])
    // A number shared by m and c would come out in front, which is another problem.
    const shifts = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].filter((c) => gcd(m, c) === 1)
    const c = kind < 0.2 ? 0 : rng.pick(shifts)
    return buildInstance({ version: 2, seed, knobs, ...rationalShape(a, m, c) })
  },
}
