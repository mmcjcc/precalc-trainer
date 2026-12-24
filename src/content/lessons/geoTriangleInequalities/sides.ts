/**
 * gti.sides: which lengths make a triangle.
 *
 * What the words always hold: the two known sides are the first two numbers of the prompt, except in "Which set", where
 * the four lists are the choices. "whole number" stands only where lengths are counted, "isosceles" or "two equal sides"
 * only where the perimeter is asked for.
 */
import { makePart, planOf } from '@/content/parts/build'
import { article, radical } from '@/content/parts/format'
import type { PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { triangleFigure } from './figures'
import { SCALE_NOTE, type Tri } from './write'

const LENGTH_HINT = 'Type a number, like 43.'

/** How a problem is told and drawn; none of its numbers. */
export interface Telling {
  opening: number
  /** The angles of the sketch, which is not to scale. */
  shape: readonly [number, number, number]
  look: number
}

const sketch = (a: number, b: number, t: Telling, unit: string): { figures: PartsFigure[]; givens: string[] } | null => {
  const names: Tri = ['A', 'B', 'C']
  const end = unit ? ` ${unit}` : ''
  const made = triangleFigure(names, t.shape, { sides: [`${a}${end}`, `${b}${end}`, `x${end}`] }, t.look)
  if (made?.kind !== 'geo') return null
  // The vertices have no names in these problems.
  const spec = { ...made.spec, ariaLabel: `A triangle with sides ${a}${end}, ${b}${end} and x${end}${end.endsWith('.') ? '' : '.'}`, points: made.spec.points.map((p) => ({ ...p, label: '' })) }
  return { figures: [{ kind: 'geo', spec }], givens: [SCALE_NOTE] }
}

/** The unit of the story stands beside the box, and she may type it. */
const unitOf = ({ unit }: { unit: string }) => (unit ? { unit } : {})

const RANGE_OPENINGS: readonly { say: (a: number, b: number) => string; unit: string }[] = [
  { say: (a, b) => `Two sides of a triangle have lengths $${a}$ and $${b}$. The third side has length $x$.`, unit: '' },
  { say: (a, b) => `A triangle has sides of length $${a}$, $${b}$, and $x$.`, unit: '' },
  { say: (a, b) => `A triangular garden bed has one side of $${a}$ ft and one of $${b}$ ft. The third side is $x$ ft long.`, unit: 'ft' },
  { say: (a, b) => `Three straight paths in a park form a triangle. Two of them are $${a}$ m and $${b}$ m long, and the third is $x$ m long.`, unit: 'm' },
  { say: (a, b) => `Two sticks, $${a}$ cm and $${b}$ cm long, are joined at one end. A straight string of $x$ cm between the other two ends completes a triangle.`, unit: 'cm' },
]

export function rangeDraft(a: number, b: number, t: Telling): PartsDraft | null {
  const [low, high] = [Math.min(a, b), Math.max(a, b)]
  const opening = RANGE_OPENINGS[t.opening % RANGE_OPENINGS.length]!
  const drawn = sketch(a, b, t, opening.unit)
  if (!drawn) return null
  return {
    title: 'How long is the third side?',
    prompt: `${opening.say(a, b)} Which values can $x$ have?`,
    ...drawn,
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Lower limit',
          ask: 'All the values that $x$ can have lie between two limits. $x$ is greater than which number?',
          kind: 'exact',
          answer: String(high - low),
          hint: LENGTH_HINT,
          ...unitOf(opening),
          nudge: 'Fold the shorter known side back along the longer one. What does the third side have to reach across?',
          ruleCard: 'gti-third',
          reveal: [`$x$ and $${low}$ together must be longer than $${high}$.`, `$${high} - ${low} = ${high - low}$, so $x > ${high - low}$.`],
          wrongNote: 'Make the third side shorter and shorter. When does it stop reaching?',
        },
        [
          { id: 'gti_from_zero', answer: '0', witness: 'You let the third side be as short as you like. If it is very short, it cannot join the ends of the other two sides.' },
          { id: 'gti_from_zero', answer: String(low - high), witness: `That number comes from $x + ${high} > ${low}$, which is true of every length. Another pair of sides puts a real limit on how short $x$ can be.` },
          { id: 'gti_next_whole', answer: String(high - low + 1), witness: 'That is the first whole number that works. Lengths that are not whole can be a little shorter and still work.' },
          { id: 'gti_side_as_limit', answer: String(high), given: true, witness: 'You took the longer given side as the lower limit. The third side does not have to be the longest one.' },
          { id: 'gti_side_as_limit', answer: String(low), given: true, witness: 'You took the shorter given side as the lower limit. That limit depends on both given sides.' },
        ],
      ),
      makePart(
        {
          id: 'b',
          label: 'Upper limit',
          ask: '$x$ is less than which number?',
          kind: 'exact',
          answer: String(low + high),
          hint: LENGTH_HINT,
          ...unitOf(opening),
          nudge: 'Open the two known sides as wide as they go. How long is the way from one end to the other?',
          ruleCard: 'gti-third',
          reveal: [`$${a}$ and $${b}$ together must be longer than $x$.`, `$${a} + ${b} = ${a + b}$, so $x < ${a + b}$.`],
          wrongNote: 'Two sides together have to be longer than the third side. Which two are known here?',
        },
        [
          { id: 'gti_right_triangle_upper', answer: radical(1, a * a + b * b), witness: 'You found the third side for a right angle between the two known sides. That angle can open wider.' },
          { id: 'gti_next_whole', answer: String(low + high - 1), witness: 'That is the last whole number that works. Lengths that are not whole can be a little longer and still work.' },
          { id: 'gti_side_as_limit', answer: String(high), given: true, witness: 'You took the longer given side as the upper limit. The third side is allowed to be the longest one.' },
        ],
      ),
    ],
    params: { a, b, variant: 'range' },
  }
}

const COUNT_OPENINGS: readonly { say: (a: number, b: number) => string; unit: string }[] = [
  { say: (a, b) => `Two sides of a triangle have lengths $${a}$ and $${b}$. The length $x$ of the third side is a whole number.`, unit: '' },
  { say: (a, b) => `A triangle has sides of length $${a}$, $${b}$, and $x$, where $x$ is a whole number.`, unit: '' },
  { say: (a, b) => `You have ${article(a)} $${a}$ in. stick and ${article(b)} $${b}$ in. stick. For the third side of a triangle you may cut a stick of any whole number of inches, $x$ in. long.`, unit: 'in.' },
  { say: (a, b) => `A triangular frame has ${article(a)} $${a}$ cm side and ${article(b)} $${b}$ cm side. Its third side, $x$ cm long, is only sold in whole numbers of centimeters.`, unit: 'cm' },
]

export function countDraft(a: number, b: number, t: Telling): PartsDraft | null {
  const [low, high] = [Math.min(a, b), Math.max(a, b)]
  const opening = COUNT_OPENINGS[t.opening % COUNT_OPENINGS.length]!
  const drawn = sketch(a, b, t, opening.unit)
  if (!drawn) return null
  const [bottom, top] = [high - low, high + low]
  return {
    title: 'How many lengths are possible?',
    prompt: opening.say(a, b),
    ...drawn,
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Number of lengths',
          ask: 'How many different lengths can the third side have?',
          kind: 'exact',
          answer: String(2 * low - 1),
          hint: LENGTH_HINT,
          nudge: 'First find the two limits for the third side. Then count the whole numbers between them.',
          ruleCard: 'gti-third',
          reveal: [`The limits are $${high} - ${low} = ${bottom}$ and $${high} + ${low} = ${top}$, so $${bottom} < x < ${top}$.`, `The whole numbers from $${bottom + 1}$ to $${top - 1}$ work. There are $${top - 1} - ${bottom + 1} + 1 = ${2 * low - 1}$ of them.`],
          wrongNote: 'Write down the shortest and the longest whole number that work, then count from one to the other.',
        },
        [
          { id: 'gti_ends_counted', answer: String(2 * low + 1), witness: `You counted the two limits as well. With $${bottom}$ or $${top}$ the three sides lie flat on one line.` },
          { id: 'gti_ends_counted', answer: String(2 * low), witness: `$${top} - ${bottom}$ still counts one of the two limits, and neither of them makes a triangle.` },
          { id: 'gti_from_zero', answer: String(top - 1), witness: `You counted every whole number below $${top}$. The shortest of those do not reach.` },
        ],
      ),
    ],
    params: { a, b, variant: 'count' },
  }
}

const ISOSCELES_OPENINGS: readonly { say: (a: number, b: number) => string; unit: string }[] = [
  { say: (a, b) => `Two sides of an isosceles triangle have lengths $${a}$ and $${b}$.`, unit: '' },
  { say: (a, b) => `An isosceles triangle has a side of $${a}$ cm and a side of $${b}$ cm.`, unit: 'cm' },
  { say: (a, b) => `A triangular flag has two equal sides. One of its sides is $${a}$ in. long, and another is $${b}$ in. long.`, unit: 'in.' },
  // The equal sides are at least twice the third one: the thing has to be tall and narrow.
  { say: (a, b) => `Seen from the front, the spire of a church is a triangle with two equal sides. One side of this triangle is $${a}$ m, and another is $${b}$ m.`, unit: 'm' },
]

/** `first` is the length named first. */
export function isoscelesDraft(first: number, second: number, opening: number): PartsDraft {
  const [a, b] = [Math.min(first, second), Math.max(first, second)]
  const telling = ISOSCELES_OPENINGS[opening % ISOSCELES_OPENINGS.length]!
  return {
    title: 'Perimeter of an isosceles triangle',
    prompt: telling.say(first, second),
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Perimeter',
          ask: 'Find the perimeter of the triangle.',
          kind: 'exact',
          answer: String(a + 2 * b),
          hint: LENGTH_HINT,
          ...unitOf(telling),
          nudge: 'One of the two lengths comes twice. Try each one, and ask whether the three sides close up.',
          ruleCard: 'gti-sides',
          reveal: [`Sides $${a}$, $${a}$, $${b}$: $${a} + ${a} = ${2 * a}$, which is not more than $${b}$. These do not make a triangle.`, `Sides $${a}$, $${b}$, $${b}$: $${a} + ${b} = ${a + b}$, which is more than $${b}$. The perimeter is $${a} + ${b} + ${b} = ${a + 2 * b}$.`],
          wrongNote: 'Write down all three sides first. Then test the two shorter ones against the longest.',
        },
        [
          { id: 'gti_impossible_isosceles', answer: String(2 * a + b), witness: `You used $${a}$ twice. $${a} + ${a}$ is not more than $${b}$, so those three sides do not close up.` },
          { id: 'gti_third_side_missing', answer: String(a + b), witness: 'You added the two given lengths. The triangle has one more side.' },
        ],
      ),
    ],
    params: { a, b, variant: 'isosceles' },
  }
}

const SET_PROMPTS = [
  'Only one of these sets of lengths can be the three sides of a triangle.',
  'You want to build a triangle from three straight sticks. Only one of these sets of lengths, in inches, will do.',
  'Four students each wrote down three lengths in centimeters. Only one of them can draw a triangle with those sides.',
  'Three of these sets of lengths cannot form a triangle, however you arrange them.',
] as const

export type Three = readonly [number, number, number]

/** The four sets as they are shown, each in any order. */
export function setDraft(sets: readonly (readonly number[])[], opening: number): PartsDraft {
  const ids = ['p', 'q', 'r', 's']
  const sorted = sets.map((s) => [...s].sort((x, y) => x - y) as unknown as Three)
  const good = sorted.findIndex(([a, b, c]) => a + b > c)
  const [a, b, c] = sorted[good]!
  return {
    title: 'Which lengths make a triangle?',
    prompt: SET_PROMPTS[opening % SET_PROMPTS.length]!,
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Set of lengths',
          ask: 'Which set makes a triangle?',
          kind: 'choice',
          answer: ids[good]!,
          choices: sets.map((s, i) => ({ id: ids[i]!, text: s.map((n) => `$${n}$`).join(', ') })),
          nudge: 'One test for each set is enough. Which two lengths have to be longer together than the one that is left?',
          ruleCard: 'gti-sides',
          reveal: [`$${a} + ${b} = ${a + b}$, which is more than $${c}$.`, 'In every other set, the two shorter lengths together are not longer than the longest one.'],
          wrongNote: 'In that set, find the longest length first. Then add the other two.',
        },
        sorted.map(([p, q, r], i) =>
          p + q === r
            ? { id: 'gti_equal_sum', answer: ids[i]!, witness: `$${p} + ${q}$ is exactly $${r}$, so the two shorter sides lie flat along the longest one.` }
            : p + q < r && { id: 'gti_one_pair_checked', answer: ids[i]!, witness: `$${p} + ${r}$ is more than $${q}$, but that test has the longest side in it. The two shorter sides do not reach.` },
        ),
      ),
    ],
    params: { good, sets: sorted.map((s) => s.join(',')).join(' '), variant: 'set' },
  }
}

// --- the draw -------------------------------------------------------------------------------------------------

function three(rng: Rng, slack: number): number[] {
  // slack = the two shorter sides together, less the longest
  const c = rng.int(9, 28)
  const total = c + slack
  const a = rng.int(Math.max(2, slack + 1), Math.floor(total / 2))
  return [a, total - a, c]
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const variant = planOf(seed, { range: 35, count: 20, isosceles: 20, set: 25 })
  const opening = rng.int(0, 19)
  if (variant === 'set') {
    const sets = [three(rng, rng.int(1, 4)), three(rng, 0), three(rng, -rng.int(1, 4)), three(rng, -rng.int(1, 4))]
    // The other three sets hold no second triangle, and no set comes twice.
    if (sets.some(([a, b, c]) => a! < 2 || b! >= c!) || new Set(sets.map((s) => [...s].sort((x, y) => x - y).join())).size < 4) return null
    return setDraft(rng.shuffle(sets).map((s) => rng.shuffle(s)), opening)
  }
  if (variant === 'isosceles') {
    const a = rng.int(3, 14)
    const b = rng.int(2 * a, Math.min(30, 2 * a + 12))
    return rng.chance(0.5) ? isoscelesDraft(a, b, opening) : isoscelesDraft(b, a, opening)
  }
  const low = variant === 'count' ? rng.int(4, 15) : rng.int(3, 27)
  // Not 2 apart where lengths are counted: "every one below the sum" and "the two limits as well" would be one number.
  const high = low + rng.int(variant === 'count' ? 3 : 2, Math.min(20, 30 - low))
  // Twice the shorter side is a slip of both, and must not be the longer side that the problem prints.
  if (high === 2 * low) return null
  const angle = rng.int(48, 66)
  const other = rng.int(48, 66)
  const telling: Telling = { opening, shape: [angle, other, 180 - angle - other], look: rng.int(0, 19) }
  const [a, b] = rng.chance(0.5) ? [low, high] : [high, low]
  return variant === 'count' ? countDraft(a, b, telling) : rangeDraft(a, b, telling)
}

export const SIDES: PartsTemplate = {
  id: 'gti.sides',
  title: 'Lengths that make a triangle',
  description: 'Find how long the third side can be, count the possible lengths, and pick the lengths that close up.',
  draw,
}
