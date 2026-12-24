/** tm.multiple: one trig function of 2x, 3x or x/2, solved on one full turn. */
import { makePart, planOf } from '@/content/parts/build'
import { tex } from '@/content/parts/format'
import type { PartChoice, PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { sampleFunction } from '@/engine/plot'
import type { PlotItem } from '@/shared/plot'
import { crossingCalc } from './calc'
import { angle, anglesIn, byAngle, degrees, keysOf, listTex, minus, q, quotient, RADIANS_HINT, scaled, sumOf, times, whole, type Fn, type Q, type Surd } from './write'

/** 0.5 is x/2. */
export type Times = 2 | 3 | 0.5

const INSIDE: Record<Times, { tex: string; plain: string; keys: string }> = {
  2: { tex: '2x', plain: '2x', keys: '2X' },
  3: { tex: '3x', plain: '3x', keys: '3X' },
  0.5: { tex: '\\dfrac{x}{2}', plain: '(x/2)', keys: 'X/2' },
}

export interface Multiple {
  fn: Fn
  k: Times
  /** a·fn(kx) + b = 0. */
  a: Surd
  b: Surd
  /** The order of the three intervals on screen: the one for x itself, the right one, and the one that goes the wrong way. */
  order?: readonly number[]
  prompt?: string
}

const PROMPTS = ['Find every solution with $0 \\le x < 2\\pi$.', 'Solve for $x$. Give every solution in the interval $0 \\le x < 2\\pi$.', 'Solve the equation for $0 \\le x < 2\\pi$.'] as const

const TURN = q(360)

/** How the graph meets the line: shown once every solution is found. */
function crossings(fn: Fn, k: Times, value: number, solutions: readonly Q[]): PartsFigure {
  const top = fn === 'tan' ? 3 : 1.5
  const window = { x: [0, 2 * Math.PI] as [number, number], y: [-top, top] as [number, number] }
  const poles = fn === 'tan' ? Array.from({ length: 6 }, (_, i) => ((2 * i + 1) * Math.PI) / 2 / k).filter((x) => x < 2 * Math.PI) : []
  const items: PlotItem[] = [
    ...poles.map((x): PlotItem => ({ kind: 'line', through: [x, 0], slope: 'vertical', color: 'gray', dashed: true })),
    { kind: 'curve', pieces: sampleFunction((x) => Math[fn](k * x), window, { breaks: poles }) },
    { kind: 'line', through: [0, value], slope: 0, color: 'coral' },
    ...solutions.map((d): PlotItem => ({ kind: 'point', at: [(degrees(d) * Math.PI) / 180, value], color: 'coral' })),
  ]
  return { kind: 'plot', spec: { ...window, square: false, xPi: 2, items, ariaLabel: `The graph of y = ${fn} ${INSIDE[k].plain} over one full turn with a horizontal line, and a dot at every place where they meet.` } }
}

export function multipleDraft({ fn, k, a, b, order = [0, 1, 2], prompt = PROMPTS[0] }: Multiple): PartsDraft {
  const inside = INSIDE[k]
  const name = `\\${fn} ${inside.tex}`
  // Hints and messages are plain text; only the prompt, the questions, the choices and the worked lines hold math.
  const kx = k === 0.5 ? 'x/2' : inside.plain
  const value = quotient(minus(b), a)
  const half = k === 0.5
  const card = half ? 'tm-half' : 'tm-multiple'
  const undo = k === 0.5 ? q(2) : q(1, k)

  // The angles of the first turn; then of every turn that kx goes through (for x/2, only up to half a turn).
  const first = anglesIn(fn, value)
  const turns = half ? [0] : Array.from({ length: k }, (_, t) => t)
  const inTurn = (list: readonly Q[], t: number): Q[] => list.map((d) => q(d.n + t * TURN.n * d.d, d.d))
  const inner = half ? first.filter((d) => degrees(d) < 180) : turns.flatMap((t) => inTurn(first, t))
  const onePerTurn = half ? inner.slice(0, 1) : turns.map((t) => inTurn(first, t)[0]!)
  const solve = (list: readonly Q[]): Q[] => byAngle(list.map((d) => scaled(d, undo)))
  const all = solve(inner)
  const typed = (list: readonly Q[]): string => list.map(angle).join(', ')

  const ends = ([1, k, 1 / k] as const).map((m) => tex(angle(m === 1 ? TURN : scaled(TURN, m < 1 ? q(1, Math.round(1 / m)) : q(m)))))
  const intervals: PartChoice[] = [
    { id: 'one', text: `$[0,\\ ${ends[0]})$` },
    { id: 'right', text: `$[0,\\ ${ends[1]})$` },
    { id: 'other', text: `$[0,\\ ${ends[2]})$` },
  ]
  // −1/√2 before it becomes −√2/2; and the first line already says it all when nothing is left to simplify.
  const raw = a[1] === 1 ? '' : `${b[0] < 0 ? '' : '-'}\\dfrac{${sumOf([[[Math.abs(b[0]), b[1]], '']])}}{${sumOf([[a, '']])}} = `
  const later = turns.slice(1).map((t) => listTex(inTurn(first, t)))

  return {
    title: half ? 'An equation in half of x' : 'An equation in a multiple of x',
    prompt,
    display: [`$${sumOf([[a, name], [b, '']])} = 0$`],
    parts: [
      makePart(
        {
          id: 'a',
          label: `Value of ${fn} ${inside.plain}`,
          ask: `First solve for $${name}$. What number does it equal?`,
          kind: 'exact',
          answer: value,
          hint: 'Type a whole number, a fraction like 43/2, or a radical like (3√11)/2.',
          nudge: 'Treat the whole trig function as one unknown. What do you undo first, and what second?',
          ruleCard: card,
          reveal: [`$${sumOf([[a, name]])} = ${sumOf([[minus(b), '']])}$, so $${name} = ${raw}${tex(value)}$.`],
          wrongNote: 'Move the constant to the other side first. Then divide by the number in front of the function.',
        },
        [{ id: 'term_across_sign', answer: quotient(b, a), witness: 'You moved the constant across the equals sign, but it kept its old sign.' }],
      ),
      makePart(
        {
          id: 'b',
          label: `Interval for ${kx}`,
          ask: `While $x$ runs through $0 \\le x < 2\\pi$, which interval does $${inside.tex}$ run through?`,
          kind: 'choice',
          answer: 'right',
          choices: order.map((i) => intervals[i]!),
          nudge: 'Think of the last values of x, just before the end of its interval. What does the angle inside the function reach there?',
          ruleCard: card,
          reveal: [`Multiply every part of $0 \\le x < 2\\pi$ by $${half ? '\\tfrac{1}{2}' : k}$: $0 \\le ${inside.tex} < ${ends[1]}$.`],
          wrongNote: `Take an x close to the end of its interval and work out ${kx} for it. That is where your interval has to end.`,
        },
        [{ id: 'tm_turn_not_stretched', answer: 'one', witness: `That is the interval for x itself. The angle inside the function is ${kx}.` }],
      ),
      makePart(
        {
          id: 'c',
          label: `Values of ${kx}`,
          ask: `List every value of $${inside.tex}$ in that interval that makes the equation true.`,
          kind: 'values',
          what: 'angles',
          answer: inner.map(angle),
          angle: 'rad',
          hint: RADIANS_HINT,
          nudge: half ? 'In which quadrants does the function have that sign? Then look at where the interval stops.' : 'In which quadrants does the function have that sign? After the first turn, keep going around until the interval ends.',
          ruleCard: card,
          reveal: half
            ? [`One full turn has $${listTex(first)}$. ${inner.length === first.length ? 'All of them lie' : `Only $${listTex(inner)}$ lies`} below $\\pi$.`]
            : [`The first turn has $${inside.tex} = ${listTex(first)}$.`, `Add $2\\pi$ to each: $${later[0]!}$.${later[1] ? ` Add $2\\pi$ again: $${later[1]}$.` : ''}`],
          wrongNote: 'Find the reference angle and put it into the right quadrants. Then check that every angle lies in the interval and that none is missing.',
        },
        [
          { id: 'tm_turn_not_stretched', answer: typed(first), witness: half ? `You listed the angles of a whole turn, but ${kx} does not get that far.` : `You stopped after the first turn, but ${kx} goes around more than once.` },
          { id: 'te_one_quadrant', answer: typed(onePerTurn), witness: half ? 'You found one angle. The function has the same value in another quadrant.' : 'You found one angle in each turn. The function has the same value in another quadrant.' },
        ],
      ),
      makePart(
        {
          id: 'd',
          label: 'All solutions',
          ask: 'Now list every solution $x$.',
          kind: 'values',
          what: 'solutions',
          answer: all.map(angle),
          angle: 'rad',
          hint: RADIANS_HINT,
          nudge: `Each angle in your list is a value of ${kx}. What turns it into x?`,
          ruleCard: card,
          reveal: [`${half ? 'Multiply' : 'Divide'} each angle by $${half ? 2 : k}$: $x = ${listTex(all)}$.`],
          wrongNote: 'Do the same thing to every angle in your list. Then put one of your answers back into the equation to test it.',
          figureAfter: crossings(fn, k, Math[fn]((degrees(inner[0]!) * Math.PI) / 180), all),
        },
        [
          { id: 'tm_turn_not_stretched', answer: typed(solve(first)), witness: half ? `You also doubled an angle that ${kx} never reaches.` : 'You used only the angles of the first turn.' },
          half && { id: 'tm_k_wrong_way', answer: typed(inner.map((d) => scaled(d, q(1, 2)))), witness: 'You cut each angle in half. Each of them is already only half of x.' },
          { id: 'tm_k_not_divided', answer: typed(inner), witness: `Those are the values of ${kx}. You still have to get from there to x.` },
          { id: 'te_one_quadrant', answer: typed(solve(onePerTurn)), witness: half ? 'You kept only one of the angles.' : 'You kept only one angle from each turn.' },
        ],
      ),
    ],
    calc: crossingCalc(keysOf([[a, `${fn}(${inside.keys})`], [b, '']]), '0'),
    params: { fn, k, value, variant: `${fn === 'tan' ? 'tangent' : 'sine or cosine'} of ${kx}` },
  }
}

// --- the draw --------------------------------------------------------------------------------------------------------

/** For each size of the value: the smallest pairs a, b with b/a equal to it, and what they may be multiplied by. */
const WAVE = [
  { pairs: [[whole(2), whole(1)]], most: 5 },
  { pairs: [[whole(2), [1, 2]], [[1, 2], whole(1)]], most: 3 },
  { pairs: [[whole(2), [1, 3]], [[2, 3], whole(3)]], most: 3 },
] as const satisfies readonly Size[]
const TANGENT = [
  // Never tan 2x − 1 = 0 or √3 tan 2x − 3 = 0: there the value stands in the equation.
  { pairs: [[whole(1), whole(1)]], least: 2, most: 7 },
  { pairs: [[whole(1), [1, 3]]], least: 2, most: 5 },
  { pairs: [[[1, 3], whole(1)], [whole(3), [1, 3]]], most: 3 },
] as const satisfies readonly Size[]

interface Size {
  pairs: readonly (readonly [Surd, Surd])[]
  least?: number
  most: number
}

const PLANS = { 'sin 2': 22, 'cos 2': 22, 'tan 2': 11, 'sin 3': 10, 'cos 3': 10, 'tan 3': 5, 'sin 0.5': 8, 'cos 0.5': 8, 'tan 0.5': 4 }

function draw(rng: Rng, seed: number): PartsDraft {
  const [fn, times_] = planOf(seed, PLANS).split(' ') as [Fn, string]
  const k = Number(times_) as Times
  const size: Size = rng.pick<Size>(fn === 'tan' ? TANGENT : WAVE)
  const m = whole(rng.int(size.least ?? 1, size.most))
  const [a, b] = rng.pick(size.pairs)
  // sin(x/2) is never negative while x is below one full turn.
  const negative = !(fn === 'sin' && k === 0.5) && rng.chance(0.5)
  return multipleDraft({ fn, k, a: times(m, a), b: times(m, negative ? b : minus(b)), order: rng.shuffle([0, 1, 2]), prompt: rng.pick(PROMPTS) })
}

export const MULTIPLE: PartsTemplate = {
  id: 'tm.multiple',
  title: 'Equations in 2x, 3x or x/2',
  description: 'Find every solution on one full turn when the angle inside the function is a multiple of x.',
  draw,
}
