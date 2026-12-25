import { makeRng } from '@/content/rng'
import type { CanonicalStep, DifficultyKnobs, ProblemInstance, TemplateDef } from '@/content/types'
import { pretty } from '@/engine/functions/text'
import { rat, ratToString } from '@/notation'
import { buildInstance, step } from './build'
import { mono, shifted, sum, times } from './text'

const CLEARED = 'Multiply out the top: (√A − √B)(√A + √B) = A − B, so the square roots on top disappear. Leave the bottom factored.'
const CANCEL = 'Cancel the h on top with the h underneath (h ≠ 0).'

/** f(x) = k√(mx + c), with k or m equal to 1. */
interface Radical {
  k: number
  m: number
  c: number
  f: string
  fxh: string
  steps: CanonicalStep[]
}

const conjugateStep = (top: string, conj: string): CanonicalStep => step(`${top}(${conj})/(h(${conj}))`, 'rewrite_fraction', `Multiply the top AND the bottom by the conjugate ${pretty(conj)}.`, 'conjugate', 'multiplied by the conjugate')

/** √(mx + c): the conjugate, and then only mh is left on top. Answer m/(√(m(x + h) + c) + √(mx + c)). */
function linearInside(m: number, c: number): Radical {
  const inner0 = sum([mono(m, 1), mono(c)])
  const inner1 = m === 1 ? shifted('x + h', c) : shifted(times(m, 'x + h'), c)
  const [r0, r1] = [`sqrt(${inner0})`, `sqrt(${inner1})`]
  const conj = `${r1} + ${r0}`
  const under = `(h(${conj}))`
  const expanded = step(
    `(${sum([mono(m, 1), mono(m, 0, 1), mono(c), mono(-m, 1), mono(-c)])})/${under}`,
    'distribute',
    c === 0 ? `Distribute the ${m} into (x + h).` : `Distribute the ${m} into (x + h), and let the minus reach every term in the second parentheses.`,
    c === 0 ? 'distribute' : 'minus-parens',
    'numerator expanded',
  )
  const steps = [
    conjugateStep(`(${r1} - ${r0})`, conj),
    step(`(${inner1} - ${c === 0 ? inner0 : `(${inner0})`})/${under}`, 'distribute', CLEARED, 'conjugate', 'roots cleared on top'),
    ...(m === 1 ? [] : [expanded]),
    step(`${mono(m, 0, 1)}/${under}`, 'combine_like', `Combine like terms on top: only ${mono(m, 0, 1)} is left.`, 'combine-like', 'like terms combined'),
    step(`${m}/(${conj})`, 'simplify', CANCEL, 'factor-h', 'h canceled'),
  ]
  return { k: 1, m, c, f: r0, fxh: r1, steps }
}

/** k√x: the k waits in front while the conjugate clears the roots. Answer k/(√(x + h) + √x). */
function numberInFront(k: number): Radical {
  const [top, conj] = [`${k}(sqrt(x + h) - sqrt(x))`, 'sqrt(x + h) + sqrt(x)']
  const under = `(h(${conj}))`
  const steps = [
    step(`${top}/h`, 'factor', `Both terms on top have a ${k} in front. Factor it out and let it wait there.`, 'conjugate', 'number factored out'),
    conjugateStep(top, conj),
    step(`${k}(x + h - x)/${under}`, 'distribute', CLEARED, 'conjugate', 'roots cleared on top'),
    step(`${mono(k, 0, 1)}/${under}`, 'combine_like', `Combine like terms on top: only ${mono(k, 0, 1)} is left.`, 'combine-like', 'like terms combined'),
    step(`${k}/(${conj})`, 'simplify', CANCEL, 'factor-h', 'h canceled'),
  ]
  return { k, m: 1, c: 0, f: `${k}sqrt(x)`, fxh: `${k}sqrt(x + h)`, steps }
}

/** m and c for √(mx + c). √(4x + 4) and √(4x) are left out: a 2 would come out of the root, which is another problem. */
const INSIDES: readonly (readonly [number, number])[] = [2, 3, 4, 5].flatMap((m) => Array.from({ length: 13 }, (_, i) => [m, i - 6] as const)).filter(([m, c]) => m !== 4 || c % 4 !== 0)

/**
 * f(x) = sqrt(x + c), sqrt(mx + c) or k sqrt(x). Rationalize the NUMERATOR: multiply top and bottom by the conjugate, leave
 * the bottom factored, cancel h.
 */
export const dqRadicalTemplate: TemplateDef = {
  id: 'dq.radical',
  title: 'Radical f(x) = √x',
  description: 'Multiply by the conjugate to clear the roots on top, then the h cancels. Also √(ax + c) and k√x.',
  version: 2,
  knobs: [],
  generate(seed, knobs: DifficultyKnobs = {}): ProblemInstance {
    const rng = makeRng(seed)
    const kind = rng.next()
    const { k, m, c, f, fxh, steps } = kind < 0.25 ? linearInside(1, rng.int(-6, 6)) : kind < 0.38 ? numberInFront(rng.int(2, 5)) : linearInside(...rng.pick(INSIDES))
    const edge = ratToString(rat(-c, m))
    const from = Math.floor(-c / m)
    return buildInstance({
      templateId: 'dq.radical',
      version: 2,
      seed,
      knobs,
      f,
      fxh,
      steps,
      restrictions: ['h != 0', `x >= ${edge}`, `x + h >= ${edge}`],
      note: 'The square roots moved to the bottom, and that is fine: what matters is that no h is left underneath on its own.',
      // The number under the root goes from 1 to 4 between the two points, so f goes from k to 2k.
      secant: { x0: (1 - c) / m, h0: 3 / m },
      xDomain: [from - 1, from + (m === 1 ? 7 : 5)],
      params: { c, m, k },
    })
  },
}
