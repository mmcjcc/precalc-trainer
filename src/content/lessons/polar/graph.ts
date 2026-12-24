/** po.graph: which curve a polar equation draws, its axis of symmetry, how far it reaches, and how many petals it has. */
import { makePart, planOf } from '@/content/parts/build'
import { inBrackets } from '@/content/parts/format'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { polarGraphCalc } from './calc'
import { curvePicture, type Fn } from './write'

export type Shape = 'circle' | 'cardioid' | 'loop' | 'plain' | 'rose'

/** Always these five, in this order. */
const SHAPES: { id: Shape; text: string }[] = [
  { id: 'circle', text: 'Circle' },
  { id: 'cardioid', text: 'Cardioid' },
  { id: 'loop', text: 'Limaçon with an inner loop' },
  { id: 'plain', text: 'Limaçon with no inner loop' },
  { id: 'rose', text: 'Rose' },
]

const ALOUD: Record<Shape, string> = {
  circle: 'A polar grid with a circle that passes through the pole.',
  cardioid: 'A polar grid with a heart-shaped curve that touches the pole.',
  loop: 'A polar grid with a curve that passes through the pole and makes a small loop inside itself.',
  plain: 'A polar grid with a closed curve around the pole that never touches it.',
  rose: 'A polar grid with a flower of equal petals that meet at the pole.',
}

const AXES = [
  { id: 'horizontal', text: 'The horizontal axis' },
  { id: 'vertical', text: 'The vertical axis' },
]

const INSTRUCTIONS = 'Answer one part at a time. Each part is checked on its own.'

function namePart(answer: Shape, reveal: string[]): Part {
  return makePart(
    {
      id: 'a',
      label: 'Name of the curve',
      ask: 'What kind of curve is this?',
      kind: 'choice',
      choices: SHAPES,
      answer,
      nudge: 'Look at the form of the equation. Does r have one term or two? What stands beside θ? How do the numbers compare in size?',
      ruleCard: 'po-names',
      reveal,
      wrongNote: 'Count the terms on the right side. With one term, look at the number beside θ. With two, compare the sizes of the two numbers.',
    },
    [answer === 'loop' && { id: 'po_loop_missed', answer: 'plain', witness: 'You decided that this curve makes no loop. Compare the sizes of the two numbers again.' }],
  )
}

function axisPart(fn: Fn): Part {
  const right = fn === 'cos' ? 'horizontal' : 'vertical'
  return makePart(
    {
      id: 'b',
      label: 'Axis of symmetry',
      ask: 'One of the two axes is a line of symmetry of the curve. Which one?',
      kind: 'choice',
      choices: AXES,
      answer: right,
      nudge: 'Try θ and −θ: the same opening, once upward and once downward. For which function do they give the same r?',
      ruleCard: 'po-symmetry',
      reveal: [`The equation has the ${fn === 'cos' ? 'cosine' : 'sine'} in it, so the curve is symmetric about the ${right} axis.`],
      wrongNote: 'Think about which axis the function in this equation belongs to.',
    },
    [{ id: 'po_axis_swapped', answer: fn === 'cos' ? 'vertical' : 'horizontal', witness: `You matched the ${fn === 'cos' ? 'cosine with the vertical' : 'sine with the horizontal'} axis.` }],
  )
}

/** The formula after r1 =, on each calculator. */
const keys = (lead: string, size: number, fn: Fn, n = 1): [string, string] => [`${lead}${size} ${fn.toUpperCase()}( ${n === 1 ? '' : `${n} `}θ )`, `${lead.replace(/ /g, '')}${size}·${fn}(${n === 1 ? '' : `${n}`}θ)`]
const WHY = 'TRACE shows r and θ together. The farthest point from the pole and the shape of the curve are both easy to see.'

const draftOf = (rhs: string, parts: Part[], formula: [string, string], params: PartsDraft['params']): PartsDraft => ({
  title: 'Name the polar graph',
  instructions: INSTRUCTIONS,
  prompt: `Look at the polar equation $r = ${rhs}$.`,
  parts,
  // How many parts there are would tell her which curve it is.
  countAfter: 'a',
  // Every problem lists the same cards for the same reason.
  cards: ['po-names', 'po-symmetry', 'po-limacon', 'po-rose'],
  calc: polarGraphCalc(formula, WHY),
  params,
})

const withFigure = (part: Part, figureAfter: Part['figureAfter']): Part => ({ ...part, figureAfter })

/** r = a + b cos θ or r = a + b sin θ, with a > 0 and b of either sign. */
export function limaconDraft(a: number, b: number, fn: Fn): PartsDraft {
  const size = Math.abs(b)
  const shape: Shape = a === size ? 'cardioid' : a < size ? 'loop' : 'plain'
  const compared = {
    cardioid: `The two numbers are the same size, $${a}$, so $r$ shrinks to $0$ but never goes below: a cardioid.`,
    loop: `$${a}$ is smaller than $${size}$, so $r$ goes below $0$ for some angles and the curve makes an inner loop.`,
    plain: `$${a}$ is larger than $${size}$, so $r$ never gets down to $0$ and there is no inner loop.`,
  }[shape]
  const top = b > 0 ? '1' : '-1'
  const lead = `${a} ${b < 0 ? '−' : '+'} `
  const largest = makePart(
    {
      id: 'c',
      label: 'Largest |r|',
      ask: 'How far from the pole does the curve get? Give the largest value of $|r|$.',
      kind: 'exact',
      answer: `${a + size}`,
      nudge: 'Between which two values does the function run? Try both of them in the equation.',
      ruleCard: 'po-limacon',
      reveal: [`$|r|$ is largest when $\\${fn}\\theta = ${top}$.`, `Then $r = ${a} ${b < 0 ? '-' : '+'} ${size}\\cdot ${inBrackets(top)} = ${a + size}$.`],
      wrongNote: 'Put in the largest and the smallest value the function can have, and see which one takes you farther from the pole.',
    },
    [{ id: 'po_max_first_number', answer: `${a}`, given: true, witness: 'You gave the first number of the equation. That is r where the function is zero, and the curve goes farther than that.' }],
  )
  const f = fn === 'cos' ? Math.cos : Math.sin
  return draftOf(
    `${a} ${b < 0 ? '-' : '+'} ${size}\\${fn}\\theta`,
    [namePart(shape, ['Two terms, a number and a multiple of a function of $\\theta$: this belongs to the limaçon family.', compared]), axisPart(fn), withFigure(largest, curvePicture((t) => a + b * f(t), a + size, ALOUD[shape]))],
    keys(lead, size, fn),
    { a, b, fn, variant: shape },
  )
}

/** r = a cos nθ or r = a sin nθ, with n from 2 on. */
export function roseDraft(a: number, n: number, fn: Fn): PartsDraft {
  const even = n % 2 === 0
  const petals = makePart(
    {
      id: 'b',
      label: 'Number of petals',
      ask: 'How many petals does the curve have?',
      kind: 'exact',
      answer: `${even ? 2 * n : n}`,
      nudge: 'Look at the number beside θ. Is it even or odd? For one of the two, half of the petals are drawn on top of the others.',
      ruleCard: 'po-rose',
      reveal: [even ? `The number beside $\\theta$ is $${n}$, an even number, so there are twice as many petals: $2\\cdot ${n} = ${2 * n}$.` : `The number beside $\\theta$ is $${n}$, an odd number, so there are $${n}$ petals. The second half of the turn draws the same ones again.`],
      wrongNote: 'The number beside θ decides, and even numbers follow a different rule from odd ones.',
    },
    [
      even
        ? { id: 'po_petals_not_doubled', answer: `${n}`, given: true, witness: 'You took the number beside θ as it stands. For an even number the petals with negative r fall in new places.' }
        : { id: 'po_petals_doubled', answer: `${2 * n}`, witness: 'You doubled the number beside θ. For an odd number the petals with negative r land on petals that are already there.' },
    ],
  )
  const f = fn === 'cos' ? Math.cos : Math.sin
  return draftOf(
    `${a}\\${fn} ${n}\\theta`,
    [namePart('rose', [`One term, and $\\theta$ is multiplied by a number inside the function: a rose.`]), withFigure(petals, curvePicture((t) => a * f(n * t), a, ALOUD.rose))],
    keys('', a, fn, n),
    { a, n, fn, variant: 'rose' },
  )
}

/** r = a cos θ or r = a sin θ. */
export function circleDraft(a: number, fn: Fn): PartsDraft {
  const f = fn === 'cos' ? Math.cos : Math.sin
  return draftOf(
    `${a}\\${fn}\\theta`,
    [namePart('circle', [`One term, and no number beside $\\theta$: a circle through the pole.`]), withFigure(axisPart(fn), curvePicture((t) => a * f(t), a, ALOUD.circle))],
    keys('', a, fn),
    { a, fn, variant: 'circle' },
  )
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { cardioid: 25, loop: 20, plain: 20, rose: 25, circle: 10 })
  const fn: Fn = rng.chance(0.5) ? 'cos' : 'sin'
  const a = rng.int(2, 9)
  if (plan === 'rose') return roseDraft(a, rng.int(2, 6), fn)
  if (plan === 'circle') return circleDraft(a, fn)
  if (plan === 'cardioid') return limaconDraft(a, rng.sign() * a, fn)
  const other = rng.int(2, 9)
  if (a === other) return null
  const [small, large] = [Math.min(a, other), Math.max(a, other)]
  return plan === 'loop' ? limaconDraft(small, rng.sign() * large, fn) : limaconDraft(large, rng.sign() * small, fn)
}

export const GRAPH: PartsTemplate = {
  id: 'po.graph',
  title: 'Name the polar graph',
  description: 'Recognize a circle, a cardioid, a limaçon or a rose from its equation, and say how it lies and how far it reaches.',
  draw,
}
