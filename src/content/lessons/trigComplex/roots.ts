/** zt.roots: every nth root of a complex number, by modulus and argument. Always in degrees. */
import { makePart, planOf } from '@/content/parts/build'
import { frac } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { rootsCalc } from './calc'
import { partsOf } from './convert'
import { angleAnswer, circlePicture, complexTex, onAxis, rootsPicture, trigFormTex, typed } from './write'

const ROOT: Record<number, string> = { 2: 'square', 3: 'cube', 4: 'fourth', 5: 'fifth', 6: 'sixth' }
const COUNT: Record<number, string> = { 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six' }
const AXIS: Record<number, string> = { 90: 'positive imaginary', 180: 'negative real', 270: 'negative imaginary' }

/** The n nth roots of w = rootⁿ(cos arg + i sin arg). `given` says how the prompt writes w: in trig form, or as −16 or 8i. */
export function rootsDraft(n: number, root: number, arg: number, given: 'trig' | 'number'): PartsDraft {
  const size = root ** n
  const step = 360 / n
  const first = arg / n
  const all = Array.from({ length: n }, (_, k) => first + k * step)
  const halfWay = all.map((_, k) => first + (k * 180) / n)
  const kind = `${ROOT[n]!} roots`
  const w = given === 'trig' ? null : partsOf([size, 1], arg)
  const list = (degs: readonly number[]): string => degs.map(String).join(', ')
  return {
    title: `Find all the ${kind}`,
    prompt: `Find ${n === 2 ? 'both' : 'all the'} ${kind} of $w = ${w ? complexTex(typed(w[0]), typed(w[1])) : trigFormTex([size, 1], arg, 'deg')}$. Work in degrees.`,
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Modulus of each root',
          ask: `${n === 2 ? 'Both' : 'All the'} ${kind} have the same modulus. Find it.`,
          kind: 'exact',
          answer: String(root),
          hint: 'Only the modulus goes here: one number.',
          nudge: 'A root raised to the power gives w. So which number, raised to that power, gives the modulus of w?',
          ruleCard: 'zt-roots',
          reveal: [`$|w| = ${size}$, and $\\sqrt${n === 2 ? '' : `[${n}]`}{${size}} = ${root}$.`],
          wrongNote: 'Raise your number to the power and compare it with the modulus of w.',
          figureAfter: circlePicture(root),
        },
        [
          {
            id: 'zt_root_modulus_divided',
            answer: frac(size, n),
            // 16 is the one modulus here whose nth part is also its square root, and she may have taken either.
            witness: size === n ** 2 ? `That is the modulus of w divided by ${COUNT[n]!}, and also its square root. Neither one undoes a ${ROOT[n]!} power.` : 'You divided the modulus of w by the number of roots.',
          },
        ],
      ),
      makePart(
        {
          id: 'b',
          label: 'Angle between neighbors',
          ask: n === 2 ? 'The two roots are evenly spaced around a circle. How many degrees apart are they?' : 'The roots are evenly spaced around a circle. How many degrees is each one from the next?',
          kind: 'exact',
          answer: String(step),
          angle: 'deg',
          unit: '°',
          hint: 'Type a number of degrees, like 43. You do not have to type the degree sign.',
          nudge: 'Going from root to root and back to the start takes you once around the circle. How many equal steps is that?',
          ruleCard: 'zt-circle',
          reveal: [`$360^\\circ \\div ${n} = ${step}^\\circ$`],
          wrongNote: 'Count the roots, and share one trip around the circle among them.',
        },
        [step / 2 !== first && { id: 'zt_root_spacing_half', answer: String(step / 2), witness: 'You shared a half turn among the roots. They go all the way around.' }],
      ),
      makePart(
        {
          id: 'c',
          label: 'Smallest argument',
          ask: 'Each root has an argument $\\theta$ with $0^\\circ \\le \\theta < 360^\\circ$. Find the smallest one.',
          ...angleAnswer(first, 'deg'),
          nudge: 'Raising a root to the power multiplies its angle. Which angle is it that ends up on the argument of w?',
          ruleCard: 'zt-roots',
          reveal: [
            ...(w ? [`$w$ lies on the ${AXIS[arg]} axis, so its argument is $${arg}^\\circ$.`] : []),
            `$${arg}^\\circ \\div ${n} = ${first}^\\circ$`,
          ],
          wrongNote: w ? 'Find the argument of w first: on which axis does it lie? Then undo what the power does to an angle.' : 'Start from the argument of w, and undo what the power does to an angle.',
        },
        [{ id: 'zt_root_angle_unchanged', answer: String(arg), given: true, witness: 'That is the argument of w itself. The power would turn it further.' }],
      ),
      makePart(
        {
          id: 'd',
          label: `Arguments of ${n === 2 ? 'both' : 'all the'} roots`,
          ask: `List the arguments of ${n === 2 ? 'both' : 'all the'} ${kind}, each with $0^\\circ \\le \\theta < 360^\\circ$.`,
          kind: 'values',
          what: 'arguments',
          answer: all.map(String),
          angle: 'deg',
          oneTurn: true,
          hint: 'Type every angle in degrees, in any order, with a comma between them, like 43, 47.',
          nudge: 'You have one angle and the step from each root to the next. Keep going until you are back at the start.',
          ruleCard: 'zt-circle',
          reveal: [`Start at $${first}^\\circ$ and keep adding $${step}^\\circ$: $${all.map((d) => `${d}^\\circ`).join(',\\ ')}$.`],
          wrongNote: 'Every angle should be one step further than the one before it. Check how many there are and that none passes a whole turn.',
          figureAfter: rootsPicture(root, all),
        },
        [
          { id: 'zt_root_one_only', answer: String(first), witness: 'That is the argument of one root only. The others are still missing.' },
          { id: 'zt_root_spacing_half', answer: list(halfWay), witness: 'You shared a half turn among the roots, so your angles do not go all the way around.' },
        ],
      ),
    ],
    calc: rootsCalc(n, size, arg, w),
    params: { n, root, arg, given, variant: given === 'trig' ? 'w in trig form' : 'w a real or imaginary number' },
  }
}

interface Plan {
  n: number
  given: 'trig' | 'number'
}
const PLANS = {
  trig2: { n: 2, given: 'trig' },
  number2: { n: 2, given: 'number' },
  trig3: { n: 3, given: 'trig' },
  number3: { n: 3, given: 'number' },
  trig4: { n: 4, given: 'trig' },
  number4: { n: 4, given: 'number' },
  trig5: { n: 5, given: 'trig' },
  number5: { n: 5, given: 'number' },
  trig6: { n: 6, given: 'trig' },
  number6: { n: 6, given: 'number' },
} as const satisfies Record<string, Plan>

/** The moduli of the roots: |w| stays a power she can recognize, and never 4 for a square root, where 4/2 is also √4. */
const radii = (n: number): number[] => (n === 2 ? [3, 4, 5] : n === 3 ? [2, 3, 4, 5] : [2, 3])

function draw(rng: Rng, seed: number): PartsDraft | null {
  // −16 and −81 are the only numbers on an axis whose fourth roots have whole angles, so they come up less often.
  const plan = planOf(seed, { trig2: 7, number2: 8, trig3: 18, number3: 22, trig4: 26, number4: 4, trig5: 5, number5: 3, trig6: 4, number6: 3 })
  const { n, given } = PLANS[plan]
  const args = Array.from({ length: 71 }, (_, i) => 5 * (i + 1)).filter((arg) =>
    given === 'number' ? onAxis(arg) && arg % n === 0 : !onAxis(arg) && arg % (5 * n) === 0 && arg !== 360 / n,
  )
  return rootsDraft(n, rng.pick(radii(n)), rng.pick(args), given)
}

export const ROOTS: PartsTemplate = {
  id: 'zt.roots',
  title: 'Every nth root',
  description: 'Find the modulus, the spacing and all the angles of the nth roots of a complex number.',
  draw,
}
