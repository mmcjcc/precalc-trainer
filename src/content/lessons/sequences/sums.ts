/** sq.sums: sigma notation with a linear rule or a geometric one, and stories whose amounts change by the same step. */
import { makePart, planOf } from '@/content/parts/build'
import { signed, tex } from '@/content/parts/format'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import { mixSeed, type Rng } from '@/content/rng'
import { sigmaCalc } from './calc'
import { geometricSum, inside, lineText, NUMBER_HINT, over, powerText, powerTex, put, q, qIsInt, qMul, qPow, qSub, qText, vt, type Q } from './write'

const LETTERS = 'abcd'

/** The sum in sigma notation. The small space keeps the upper number apart from the rule in plain text. */
export const sigma = (from: number, to: number | '\\infty', rule: string): string => `$\\sum_{k=${from}}^{${to}}\\,${rule}$`

const TITLE = 'A sum in sigma notation'
const PROMPT = 'Find this sum without adding the terms one at a time.'

function countPart(id: string, from: number, to: number): Part {
  return makePart(
    {
      id,
      label: 'Number of terms',
      ask: 'How many terms are added?',
      kind: 'exact',
      answer: `${to - from + 1}`,
      hint: 'Type a whole number.',
      nudge: 'The number under the sigma and the number on top both have a term of their own.',
      ruleCard: 'sq-count',
      reveal: [`$${to} - ${from} + 1 = ${to - from + 1}$`],
      wrongNote: 'Count from the number under the sigma to the number on top, with both of them included.',
    },
    // From k = 0 the slip is the number on top itself.
    [{ id: 'sq_count_off_by_one', answer: `${to - from}`, ...(from === 0 ? { given: true as const } : {}), witness: 'You subtracted the two numbers and stopped there. That leaves out one of the two ends.' }],
  )
}

// --- a linear rule --------------------------------------------------------------------------------------------

/** The sum of pk + r from k = `from` to `to`. */
export function linearSumDraft(p: number, r: number, from: number, to: number): PartsDraft {
  const at = (k: number): number => p * k + r
  const n = to - from + 1
  const [first, last] = [at(from), at(to)]
  // A falling rule is written the way a book writes it: 50 - 3k.
  const rule = p < 0 ? `${r}${signed(p, 'k')}` : lineText(q(p), q(r), 'k')
  const shown = (k: number): string => (p < 0 ? `${r} - ${put(q(-p), k)}` : `${put(q(p), k)}${signed(r)}`)
  const half = q(n * (first + last), 2)
  const parts: Part[] = []
  if (from !== 1) parts.push(countPart(LETTERS[parts.length]!, from, to))
  parts.push(
    makePart(
      {
        id: LETTERS[parts.length]!,
        label: 'First and last term',
        ask: 'What are the first and the last of the numbers that are added?',
        kind: 'boxes',
        layout: 'row',
        boxes: [
          { id: 'first', label: 'First term' },
          { id: 'last', label: 'Last term' },
        ],
        answer: `${first}; ${last}`,
        hint: 'Type one number in each box.',
        nudge: 'The number under the sigma belongs to the first term, and the number on top belongs to the last one.',
        ruleCard: 'sq-formula',
        reveal: [`For $k = ${from}$: $${shown(from)} = ${first}$. For $k = ${to}$: $${shown(to)} = ${last}$.`],
        wrongNote: 'Put the number under the sigma into the rule for k. Then do the same with the number on top.',
      },
      [from !== 1 && { id: 'sq_sum_from_one', answer: `${at(1)}; ${last}`, witness: 'You started at k = 1. Look at the number under the sigma: this sum starts later.' }],
    ),
  )
  const all = (to * (at(1) + last)) / 2
  parts.push(
    makePart(
      {
        id: LETTERS[parts.length]!,
        label: 'The sum',
        ask: 'Find the sum.',
        kind: 'exact',
        answer: qText(half),
        hint: NUMBER_HINT,
        nudge: 'Pair the first term with the last one, the second with the one before the last, and so on. How many pairs are there?',
        ruleCard: 'sq-arith-sum',
        reveal: [`$S = \\dfrac{${n}}{2}\\left(${first}${last < 0 ? ` + (${last})` : ` + ${last}`}\\right) = ${vt(half)}$`],
        wrongNote: 'You need three things here: how many terms there are, the first one, and the last one.',
      },
      [
        { id: 'sq_count_off_by_one', answer: qText(q((n - 1) * (first + last), 2)), witness: 'You used one term too few. Both ends of the sum count.' },
        { id: 'sq_sum_half_dropped', answer: `${n * (first + last)}`, witness: 'You multiplied the number of terms by the first and last term together. That counts every term twice.' },
        from === 1 && { id: 'sq_constant_once', answer: `${(p * to * (to + 1)) / 2 + r}`, witness: 'You counted the number without a k only once. It belongs to every term.' },
        from !== 1 && { id: 'sq_sum_from_one', answer: `${all}`, witness: 'You added from k = 1. Look at the number under the sigma: this sum starts later.' },
      ],
    ),
  )
  return {
    title: TITLE,
    prompt: PROMPT,
    display: [sigma(from, to, `(${tex(rule)})`)],
    parts,
    calc: sigmaCalc(rule, 'k', from, to),
    params: { p, r, from, to, variant: from === 1 ? 'linear from one' : 'linear from later' },
  }
}

// --- a geometric rule -----------------------------------------------------------------------------------------

/** The sum of a·r^(k + shift) from k = `from` to `to`; the shift is 0 or −1. */
export function geometricSumDraft(a: Q, r: Q, from: number, to: number, shift: 0 | -1 = 0): PartsDraft {
  const n = to - from + 1
  const exponent = shift === 0 ? 'k' : 'k-1'
  const first = qMul(a, qPow(r, from + shift))
  const total = geometricSum(first, r, n)
  const oneLess = qSub(q(1), r)
  const power = qPow(r, n)
  const top = qMul(first, qSub(q(1), power))
  const parts: Part[] = []
  if (from !== 1) parts.push(countPart(LETTERS[parts.length]!, from, to))
  if (from + shift !== 0) parts.push(firstTermPart(LETTERS[parts.length]!, a, r, from))
  parts.push(
    makePart(
      {
        id: LETTERS[parts.length]!,
        label: 'The sum',
        ask: 'Find the sum.',
        kind: 'exact',
        answer: qText(total),
        hint: NUMBER_HINT,
        nudge: 'Each term is the one before it times the same number. Which three things does the sum formula need?',
        ruleCard: 'sq-geo-sum',
        reveal: [
          `There are $${n}$ terms, the first one is $${vt(first)}$, and the ratio is $${vt(r)}$.`,
          `$S = \\dfrac{${front(first)}\\left(1 - ${powerOf(r, n)}\\right)}{1 - ${inside(r)}}$`,
          `The power is $${powerOf(r, n)} = ${vt(power)}$. So the top is $${front(first)}\\left(1 - ${inside(power)}\\right) = ${vt(top)}$, and the bottom is $1 - ${inside(r)} = ${vt(oneLess)}$.`,
          `$S = ${over(top, oneLess)} = ${vt(total)}$`,
        ],
        wrongNote: 'Check the first term, the ratio and the number of terms. Then work out the power before anything else.',
      },
      [
        { id: 'sq_sum_power', answer: qText(geometricSum(first, r, n - 1)), witness: 'You raised the ratio to one power less than the number of terms, so the last term is missing.' },
        // With 1 − r equal to 1 or −1 there is nothing to leave out, or only a sign.
        Math.abs(oneLess.n) !== oneLess.d && { id: 'sq_sum_no_division', answer: qText(top), witness: 'You stopped at the top of the formula. The division by one minus the ratio is missing.' },
      ],
    ),
  )
  const rule = powerText(a, r, shift === 0 ? 'k' : 'k - 1')
  return {
    title: TITLE,
    prompt: PROMPT,
    display: [sigma(from, to, powerTex(a, r, exponent))],
    parts,
    calc: sigmaCalc(rule, 'k', from, to, !qIsInt(total)),
    params: { a: qText(a), r: qText(r), from, to, shift, variant: from === 0 ? 'geometric from zero' : from + shift === 0 ? 'geometric from one' : 'geometric, first term hidden' },
  }
}

const front = (v: Q): string => (v.n < 0 ? `(${vt(v)})` : vt(v))
const powerOf = (r: Q, n: number): string => (r.n < 0 || r.d !== 1 ? `\\left(${vt(r)}\\right)^{${n}}` : `${r.n}^{${n}}`)

/** The first term when k does not start where the exponent is zero. Also used by sq.infinite. */
export function firstTermPart(id: string, a: Q, r: Q, from: number): Part {
  const first = qMul(a, qPow(r, from))
  return makePart(
    {
      id,
      label: 'First term',
      ask: 'What is the first of the numbers that are added?',
      kind: 'exact',
      answer: qText(first),
      hint: NUMBER_HINT,
      nudge: 'The first term is the one for the number under the sigma. Put it in for k.',
      ruleCard: 'sq-formula',
      reveal: [`For $k = ${from}$: $${from === 1 ? `${vt(a)}${r.n < 0 || r.d !== 1 ? '' : ' \\cdot '}${r.n < 0 || r.d !== 1 ? `\\left(${vt(r)}\\right)` : r.n}` : powerTex(a, r, `${from}`)} = ${vt(first)}$`],
      wrongNote: 'Put the number under the sigma in for k, and work out the power first.',
    },
    [{ id: 'sq_infinite_first_term', answer: qText(a), given: true, witness: 'That is the number in front. It would be the first term only if k started at zero.' }],
  )
}

// --- a story --------------------------------------------------------------------------------------------------

export interface Story {
  id: string
  title: string
  prompt: (first: number, step: number, n: number) => string
  /** What the last amount and the total are called, and how they are asked for. */
  last: { label: string; ask: string }
  total: { label: string; ask: string }
  unit: string
  /** +1 when the amounts grow, −1 when they shrink. */
  way: 1 | -1
  first: readonly [number, number]
  step: readonly [number, number]
  rows: readonly [number, number]
}

export const STORIES: readonly Story[] = [
  {
    id: 'seats',
    title: 'Rows of seats',
    prompt: (a, d, n) => `A theater has ${n} rows of seats. The first row has ${a} seats, and each row after that has ${d} more seats than the row in front of it.`,
    last: { label: 'Seats in the last row', ask: 'How many seats are in the last row?' },
    total: { label: 'All the seats', ask: 'How many seats does the theater have in all?' },
    unit: 'seats',
    way: 1,
    first: [10, 24],
    step: [2, 5],
    rows: [12, 30],
  },
  {
    id: 'logs',
    title: 'Stacked logs',
    prompt: (a, d, n) => `Logs are stacked in ${n} rows. The bottom row has ${a} logs, and each row above it has ${d} ${d === 1 ? 'log' : 'logs'} fewer than the row below.`,
    last: { label: 'Logs in the top row', ask: 'How many logs are in the top row?' },
    total: { label: 'All the logs', ask: 'How many logs are in the whole stack?' },
    unit: 'logs',
    way: -1,
    first: [18, 48],
    step: [1, 3],
    rows: [8, 16],
  },
  {
    id: 'savings',
    title: 'Saving a little more each week',
    prompt: (a, d, n) => `You save \\$${a} in the first week. Every week after that, you save \\$${d} more than the week before. You keep this up for ${n} weeks.`,
    last: { label: 'Saved in the last week', ask: 'How much do you save in the last week?' },
    total: { label: 'Saved in all', ask: 'How much do you save in all?' },
    unit: 'dollars',
    way: 1,
    first: [5, 30],
    step: [2, 6],
    rows: [10, 30],
  },
  {
    id: 'running',
    title: 'Running a little longer each day',
    prompt: (a, d, n) => `You run for ${a} minutes on the first day. On every day after that, you run ${d} minutes longer than the day before. You do this for ${n} days.`,
    last: { label: 'Minutes on the last day', ask: 'How many minutes do you run on the last day?' },
    total: { label: 'Minutes in all', ask: 'How many minutes do you run in all?' },
    unit: 'minutes',
    way: 1,
    first: [8, 20],
    step: [2, 4],
    rows: [8, 16],
  },
]

export function storyDraft(story: Story, first: number, step: number, n: number): PartsDraft {
  const d = story.way * step
  const at = (k: number): number => first + (k - 1) * d
  const last = at(n)
  const total = q(n * (first + last), 2)
  return {
    title: story.title,
    prompt: story.prompt(first, step, n),
    parts: [
      makePart(
        {
          id: 'a',
          label: story.last.label,
          ask: story.last.ask,
          kind: 'exact',
          answer: `${last}`,
          unit: story.unit,
          hint: 'Type a whole number.',
          nudge: 'The first amount is given. How many times does it change on the way to the last one?',
          ruleCard: 'sq-arithmetic',
          reveal: [`It changes $${n} - 1 = ${n - 1}$ times: $${first} ${d < 0 ? '-' : '+'} ${step === 1 ? n - 1 : `${n - 1} \\cdot ${step}`} = ${last}$.`],
          wrongNote: 'Start with the first amount, and count how many changes there are after it.',
        },
        [{ id: 'sq_n_not_minus_one', answer: `${at(n + 1)}`, witness: 'You counted one change too many. The first amount is there before anything has changed.' }],
      ),
      makePart(
        {
          id: 'b',
          label: story.total.label,
          ask: story.total.ask,
          kind: 'exact',
          answer: qText(total),
          unit: story.unit,
          hint: 'Type a whole number.',
          nudge: 'Pair the first amount with the last one, the second with the one before the last, and so on.',
          ruleCard: 'sq-arith-sum',
          reveal: [`$S = \\dfrac{${n}}{2}(${first} + ${last}) = ${vt(total)}$`],
          wrongNote: 'You need the number of amounts, the first one and the last one.',
        },
        [
          { id: 'sq_n_not_minus_one', answer: qText(q(n * (first + at(n + 1)), 2)), witness: 'Your last amount has one change too many in it, so the total is off as well.' },
          { id: 'sq_sum_half_dropped', answer: `${n * (first + last)}`, witness: 'You multiplied the number of amounts by the first and the last one together. That counts every amount twice.' },
        ],
      ),
    ],
    calc: sigmaCalc(d < 0 ? `${first} - ${step === 1 ? '' : step}(k - 1)` : `${first} + ${step === 1 ? '' : step}(k - 1)`, 'k', 1, n),
    params: { story: story.id, first, step, n, variant: 'story' },
  }
}

// --- the draw -------------------------------------------------------------------------------------------------

const SUM_RATIOS: Readonly<Record<string, Q>> = { two: q(2), three: q(3), four: q(4), minusTwo: q(-2), minusThree: q(-3), half: q(1, 2), third: q(1, 3), twoThirds: q(2, 3), minusHalf: q(-1, 2), threeHalves: q(3, 2) }
const EVENLY = Object.fromEntries(Object.keys(SUM_RATIOS).map((k) => [k, 1]))
const RATIO_SALT = 0x3a1

function drawGeometric(rng: Rng, seed: number, from: number, shift: 0 | -1): PartsDraft | null {
  // From k = 2 the powers of 4 are too large, or as many as a printed 4 already says.
  const name = planOf(mixSeed(seed, RATIO_SALT), EVENLY)
  const r = SUM_RATIOS[from === 2 && name === 'four' ? 'three' : name]!
  const n = rng.int(4, Math.abs(r.n) > 2 || r.d > 2 ? 6 : 8)
  const to = from + n - 1
  // The last exponent, so that the last term comes out whole or nearly so.
  const a = q(rng.int(2, r.d > 1 ? 4 : 9) * (r.d > 1 ? r.d ** Math.max(1, to + shift - rng.int(0, 1)) : 1))
  const total = geometricSum(qMul(a, qPow(r, from + shift)), r, n)
  // 4 · 4^k is one power, and no book writes it as two.
  if (a.n > 2048 || (r.d === 1 && a.n === r.n) || total.d > 9 || Math.abs(total.n) > 20000 * total.d) return null
  return geometricSumDraft(a, r, from, to, shift)
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { linearOne: 23, linearLater: 22, geoZero: 14, geoOne: 9, geoHidden: 7, geoTwo: 5, story: 20 })
  if (plan === 'linearOne' || plan === 'linearLater') {
    const from = plan === 'linearOne' ? 1 : rng.int(2, 6)
    const to = from - 1 + rng.int(5, 40)
    const falling = rng.chance(0.2)
    const p = falling ? -rng.int(1, 5) : rng.int(1, 9)
    const r = falling ? rng.int(10, 60) : rng.intExcept(-9, 9, [0])
    // A first term of 0 would look like a slip of the lesson's, and it adds nothing.
    return p * from + r === 0 ? null : linearSumDraft(p, r, from, to)
  }
  if (plan === 'story') {
    const story = rng.pick(STORIES)
    const [first, step, n] = [rng.int(...story.first), rng.int(...story.step), rng.int(...story.rows)]
    return first + story.way * step * n < 2 ? null : storyDraft(story, first, step, n)
  }
  if (plan === 'geoZero') return drawGeometric(rng, seed, 0, 0)
  if (plan === 'geoOne') return drawGeometric(rng, seed, 1, -1)
  return drawGeometric(rng, seed, plan === 'geoTwo' ? 2 : 1, 0)
}

export const SUMS: PartsTemplate = {
  id: 'sq.sums',
  title: 'Partial sums',
  description: 'Read sigma notation, count its terms, and add an arithmetic or a geometric series with a formula.',
  draw,
}
