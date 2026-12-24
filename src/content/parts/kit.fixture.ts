/**
 * A small lesson for the kit's own tests: three templates that between them use most kinds of parts, written the way a
 * real lesson is written. Tests build it; nothing in the app imports it.
 */
import type { PlotSpec } from '@/shared/plot'
import type { ErrorPatternId } from '@/shared/types'
import type { Rng } from '../rng'
import { HINTS, frac, plural, pretty, radical } from './format'
import type { LessonDef, Part, PartsDraft, PartsTemplate } from './types'

const slip = (id: string) => id as ErrorPatternId

/** From P to Q: the component form, its length and its direction in words. */
function vectorDraft(rng: Rng): PartsDraft | null {
  const [px, py, qx, qy] = [rng.int(-9, 9), rng.int(-9, 9), rng.int(-9, 9), rng.int(-9, 9)]
  const a = qx - px
  const b = qy - py
  if (a === 0 || b === 0 || Math.abs(a) === Math.abs(b)) return null
  const size = a * a + b * b
  const plot = (items: PlotSpec['items']): PlotSpec => ({
    x: [-10, 10],
    y: [-10, 10],
    items: [{ kind: 'point', at: [px, py], label: 'P' }, { kind: 'point', at: [qx, qy], label: 'Q' }, ...items],
    ariaLabel: 'A coordinate plane with the points P and Q.',
  })
  return {
    title: 'A vector between two points',
    prompt: `A vector starts at $P(${px}, ${py})$ and ends at $Q(${qx}, ${qy})$.`,
    figures: [{ kind: 'plot', spec: plot([]) }],
    parts: [
      {
        id: 'a',
        label: 'Component form',
        ask: 'Write the vector in component form.',
        kind: 'point',
        as: 'vector',
        answer: [`${a}`, `${b}`],
        hint: HINTS.point,
        nudge: 'Subtract the starting point from the ending point, one coordinate at a time.',
        ruleCard: 'fx-component',
        reveal: [`$\\langle ${qx} - (${px}), ${qy} - (${py})\\rangle = \\langle ${a}, ${b}\\rangle$`],
        wrongNote: 'Check each subtraction, and which point the vector ends at.',
        figureAfter: { kind: 'plot', spec: plot([{ kind: 'vector', from: [px, py], to: [qx, qy], color: 'coral' }]) },
        traps: [{ id: slip('fx_reversed'), answer: `⟨${-a}, ${-b}⟩`, witness: 'You subtracted the ending point from the starting point, so this vector runs from Q to P.' }],
      },
      {
        id: 'b',
        label: 'Magnitude',
        ask: 'How long is the vector?',
        kind: 'exact',
        answer: radical(1, size),
        hint: HINTS.exact,
        nudge: 'The components are the legs of a right triangle, and the vector is its hypotenuse.',
        ruleCard: 'fx-size',
        reveal: [`$\\sqrt{(${a})^2 + (${b})^2} = \\sqrt{${size}}$`],
        wrongNote: 'Square each component, add, and then think about what is left to do.',
        traps: [
          { id: slip('fx_no_root'), answer: `${size}`, witness: 'You added the squares. That is the square of the length.' },
          { id: slip('fx_added'), answer: `${Math.abs(a) + Math.abs(b)}`, witness: 'You added the two components. The vector takes the short way across.' },
        ],
      },
    ],
    params: { px, py, qx, qy, variant: 'points' },
  }
}

/** A rounded division, and a choice whose two answers are equally common. */
function rateDraft(rng: Rng): PartsDraft | null {
  const miles = rng.int(101, 399)
  const hours = rng.int(3, 9)
  const speed = miles / hours
  const answer = (Math.floor(speed * 10 + 0.5) / 10).toFixed(1)
  const upside = hours / miles
  // The side is drawn first, so that neither answer is the better guess.
  const limit = 5 * Math.round(speed / 5) + 10 * rng.sign()
  if (limit < 15) return null
  const faster = speed > limit
  return {
    title: 'Average speed',
    prompt: `A truck goes ${plural(miles, 'mile')} in ${plural(hours, 'hour')}.`,
    givens: [`The speed limit is ${limit} miles per hour.`],
    parts: [
      {
        id: 'a',
        label: 'Average speed',
        ask: 'Find the average speed, to the nearest tenth.',
        kind: 'decimal',
        answer,
        value: speed,
        places: 1,
        unit: 'mi/h',
        hint: HINTS.decimal,
        nudge: 'Miles per hour means the miles divided by the hours.',
        ruleCard: 'fx-rate',
        reveal: [`$${miles} \\div ${hours} \\approx ${answer}$`],
        wrongNote: 'Look at which number is divided by which.',
        traps: [{ id: slip('fx_upside_down'), answer: upside.toFixed(3), value: upside, witness: 'You divided the hours by the miles. That is hours per mile.' }],
      },
      {
        id: 'b',
        label: 'Compare',
        ask: 'Did the average speed stay under the limit?',
        kind: 'choice',
        answer: faster ? 'over' : 'under',
        choices: [
          { id: 'under', text: 'It stayed under the limit' },
          { id: 'over', text: 'It went over the limit' },
        ],
        hint: HINTS.choice,
        nudge: 'Put the two speeds in order.',
        ruleCard: 'fx-rate',
        reveal: [`$${answer} ${faster ? '>' : '<'} ${limit}$`],
        wrongNote: 'Compare the two speeds again.',
        traps: [],
      },
    ],
    params: { miles, hours, limit, variant: 'speed' },
  }
}

/** x² + bx + c = 0: the factors, and the solutions. */
function quadraticDraft(rng: Rng): PartsDraft | null {
  const r = rng.intExcept(-9, 9, [0])
  const s = rng.intExcept(-9, 9, [0, r, -r])
  const b = -(r + s)
  const c = r * s
  const shifted = (n: number) => (n > 0 ? `(x - ${n})` : `(x + ${-n})`)
  const side = `x^2 ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}x ${c < 0 ? '-' : '+'} ${Math.abs(c)}`
  const both: Part[] = [
    {
      id: 'a',
      label: 'Factored form',
      ask: 'Factor the left side.',
      kind: 'expression',
      answer: `${shifted(r)}${shifted(s)}`,
      vars: ['x'],
      form: 'factored',
      hint: HINTS.expression,
      nudge: 'Look for two numbers whose product is the constant and whose sum is the middle coefficient.',
      ruleCard: 'fx-factor',
      reveal: [`$${side} = ${shifted(r)}${shifted(s)}$`],
      wrongNote: 'Multiply your factors out and compare the middle term.',
      traps: [{ id: slip('fx_factor_signs'), answer: `${shifted(-r)}${shifted(-s)}`, witness: 'Your constant is right, but the middle term comes out with the other sign.' }],
    },
    {
      id: 'b',
      label: 'Solutions',
      ask: 'Solve the equation.',
      kind: 'values',
      what: 'solutions',
      answer: [`${r}`, `${s}`],
      hint: HINTS.values,
      nudge: 'A product is zero exactly when one of its factors is zero.',
      ruleCard: 'fx-factor',
      reveal: [`$x = ${r}$ or $x = ${s}$`],
      wrongNote: 'Set each factor equal to zero and solve.',
      traps: [{ id: slip('fx_root_signs'), answer: `${-r}, ${-s}`, witness: 'You read the numbers straight from the factors. Solving each factor turns the sign around.' }],
    },
  ]
  return {
    title: 'A quadratic equation',
    prompt: 'Solve the equation by factoring.',
    display: [`$${side} = 0$`],
    parts: both,
    promise: [slip(rng.chance(0.5) ? 'fx_factor_signs' : 'fx_root_signs')],
    params: { r, s, variant: 'whole' },
  }
}

export const VECTOR: PartsTemplate = { id: 'fx.vector', title: 'A vector between two points', description: 'Component form and magnitude.', draw: vectorDraft }
export const RATE: PartsTemplate = { id: 'fx.rate', title: 'Average speed', description: 'Divide, round and compare.', draw: rateDraft }
export const QUADRATIC: PartsTemplate = { id: 'fx.quadratic', title: 'Solve by factoring', description: 'Factor, then solve.', version: 2, draw: quadraticDraft }

export const FIXTURE_LESSON: LessonDef = {
  id: 'kitFixture',
  title: 'The kit’s own fixture',
  blurb: 'Vectors, speeds and quadratics, for the tests of the parts kit.',
  order: 999,
  templates: [VECTOR, RATE, QUADRATIC],
  cards: [
    { id: 'fx-component', title: 'From one point to another', body: 'End minus start, one coordinate at a time.', example: `From (0, 0) to (43, 47): ${pretty('⟨43, 47⟩')}` },
    { id: 'fx-size', title: 'The size of a vector', body: 'Square each component, add, and take the square root.', example: '|v| = √(a² + b²)' },
    { id: 'fx-reverse', title: 'Direction matters', body: 'The vector from Q to P is the opposite of the vector from P to Q.' },
    { id: 'fx-rate', title: 'A rate', body: 'A rate is an amount divided by the time it took.', example: `${frac(43, 2)} miles per hour` },
    { id: 'fx-factor', title: 'A product that is zero', body: 'When a product is zero, one of its factors is zero.', example: '(x − a)(x − b) = 0 → x = a or x = b' },
  ],
  mistakes: {
    fx_reversed: { title: 'Start minus end', lesson: 'A vector is where it ends minus where it starts.', example: 'P − Q → Q − P', species: 'spin', card: 'fx-reverse' },
    fx_no_root: { title: 'The square of the length', lesson: 'The sum of the squares is the square of the length. Take its square root.', example: 'a² + b² → √(a² + b²)', species: 'radical' },
    fx_added: { title: 'The legs, not the hypotenuse', lesson: 'Adding the components walks along both legs. The vector goes straight across.', example: 'a + b → √(a² + b²)', species: 'radical' },
    fx_upside_down: { title: 'Upside-down rate', lesson: 'Miles per hour is miles divided by hours, in the order the words say.', example: 'hours/miles → miles/hours', species: 'upside' },
    fx_factor_signs: { title: 'Signs turned in the factors', lesson: 'The two numbers must add up to the middle coefficient, sign included.', example: '(x + a)(x + b) → (x − a)(x − b)', species: 'sign' },
    fx_root_signs: { title: 'The sign inside the factor', lesson: 'x − a is zero when x is a, not when x is the opposite of a.', example: 'x − a = 0: x = −a → x = a', species: 'sign' },
  },
}

