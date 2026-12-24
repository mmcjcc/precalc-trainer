/** lm.infinite: what a rational function does far out, and on the two sides of a vertical asymptote. */
import { planOf } from '@/content/parts/build'
import { frac, gcd, power, term, tex } from '@/content/parts/format'
import type { Part, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { farCalc } from './calc'
import { about, degree, infinite, infTex, large, lettered, lim, limitPart, over, picture, roughly, type Poly, polyTex, polyText, times, unlessLater, valueAt, zeros } from './write'

export interface Quotient {
  top: Poly
  /** The bottom as it is written: a list of factors, or one polynomial. */
  factors: readonly Poly[]
  /** The first factor is squared. */
  squared?: boolean
}

const bottomOf = ({ factors, squared }: Quotient): Poly => [...factors, ...(squared ? [factors[0]!] : [])].reduce<number[]>((p, q) => times(p, q), [1])
const bottomText = ({ factors, squared }: Quotient): string => (squared ? `(${polyText(factors[0]!)})^2` : factors.length === 1 ? polyText(factors[0]!) : factors.map((f) => `(${polyText(f)})`).join(''))

const leadTerm = (p: Poly): string => term(p[0]!, power('x', degree(p), ''))

interface Far {
  answer: string
  diff: number
  ratio: string
  /** The sign of the leading ratio far out on that side. */
  sign: number
}
function far(top: Poly, bottom: Poly, side: 1 | -1): Far {
  const diff = degree(top) - degree(bottom)
  const sign = Math.sign(top[0]! / bottom[0]!) * (side < 0 && diff % 2 !== 0 ? -1 : 1)
  const ratio = frac(top[0]!, bottom[0]!)
  return { answer: diff < 0 ? '0' : diff === 0 ? ratio : infinite(sign), diff, ratio, sign }
}

/** The leading terms divided: "3/2", "-x", "-1/x". */
function leading(top: Poly, bottom: Poly): string {
  const diff = degree(top) - degree(bottom)
  const [n, d] = [top[0]!, bottom[0]!]
  if (diff === 0) return large(frac(n, d))
  const g = gcd(n, d) * Math.sign(d)
  if (diff > 0) return d / g === 1 ? tex(term(n / g, power('x', diff))) : over(tex(term(n / g, power('x', diff))), String(d / g))
  return over(String(n / g), tex(term(d / g, power('x', -diff))))
}

/** One end. `later` holds the answers still to come, which no message may give. */
function endPart(id: string, q: Quotient, side: 1 | -1, later: readonly string[], first: Far | null): Part {
  const { top } = q
  const bottom = bottomOf(q)
  const { answer, diff, ratio, sign } = far(top, bottom, side)
  const [n, d] = [top[degree(top)]!, bottom[degree(bottom)]!]
  const where = side > 0 ? 'far to the right' : 'far to the left'
  const reduced = leading(top, bottom)
  // When the other end, still to come, has the same number, this line shows the work without its result.
  const kept = later.includes(answer) && diff <= 0
  const slips: (PartTrap | false)[] = [
    diff === 0 && n !== 0 && d !== 0 && { id: 'rf_ratio_not_leading', answer: frac(n, d), witness: 'You divided the two constant terms. Far out they hardly count: the terms with the highest powers are much larger.' },
    diff === 0 && { id: 'rf_degree_rule', answer: '0', witness: 'You gave zero, which goes with a lower degree on top. Count the two degrees again, with every factor multiplied out.' },
    first !== null && diff !== 0 && diff % 2 !== 0 && { id: 'lm_ends_same', answer: first.answer, witness: 'You gave both ends the same answer. Put a large negative number into the leading terms and count the minus signs.' },
    diff !== 0 && { id: 'lm_ratio_unequal', answer: ratio, witness: 'You divided the leading coefficients. The highest powers on top and on the bottom are not the same here, so they do not cancel.' },
    diff > 0 && { id: 'lm_end_one_part', answer: '0', witness: 'You gave zero, as if only the bottom were growing. Compare how fast the top grows.' },
    ...(diff <= 0 ? [1, -1].map((s): PartTrap => ({ id: 'lm_end_one_part', answer: infinite(s), witness: 'You let the fraction grow without end, as if only the top were growing. Compare how fast the bottom grows.' })) : []),
    diff > 0 && { id: 'lm_end_sign', answer: infinite(-sign), witness: `The size does grow without end, but look at the sign: put a large ${side > 0 ? 'positive' : 'negative'} number into the leading terms.` },
    diff === 0 && side < 0 && { id: 'lm_end_sign', answer: frac(-top[0]!, bottom[0]!), witness: 'You changed the sign for the left end. Look at which power of $x$ is left once the leading terms are divided.' },
  ]
  const grows = `$${reduced}$ ${sign > 0 ? 'grows without end' : 'falls without end'}`
  return limitPart(
    {
      id,
      label: side > 0 ? 'Far to the right' : 'Far to the left',
      ask: `Find $${lim(side > 0 ? '∞' : '-∞')}$.`,
      answer,
      nudge: side > 0 ? 'For a huge x, which term of the top is the largest? And which one of the bottom?' : 'The leading terms decide here too. What does a large negative number do to the power that is left?',
      ruleCard: 'lm-end',
      reveal: [
        `${where.replace('f', 'F')} only the leading terms count: $${over(tex(leadTerm(top)), tex(leadTerm(bottom)))}${over(tex(leadTerm(top)), tex(leadTerm(bottom))) === reduced || (kept && diff === 0) ? '' : ` = ${reduced}`}$.`,
        diff === 0 ? (kept ? 'The powers cancel. What is left is the ratio of the two leading coefficients, and that is the limit.' : `The powers cancel, so the limit is $${reduced}$.`) : diff < 0 ? (kept ? 'A fixed number over something whose size grows without end shrinks away to nothing.' : 'A fixed number over something whose size grows without end shrinks to $0$. The limit is $0$.') : `${where.replace('f', 'F')} ${grows}, so the limit is $${infTex(sign)}$.`,
      ],
      wrongNote: 'Find the highest power on top and the highest power on the bottom, and compare them.',
    },
    slips.map((s) => s && unlessLater(s, ...later)),
  )
}

function sidePart(id: string, q: Quotient, a: number, side: 'left' | 'right', signs: { left: number; right: number }, later: readonly string[]): Part {
  const bottom = bottomOf(q)
  const x = side === 'left' ? a - 0.1 : a + 0.1
  const [n, d] = [valueAt(q.top, x), valueAt(bottom, x)]
  const sign = signs[side]
  const word = (v: number): string => (v > 0 ? 'positive' : 'negative')
  return limitPart(
    {
      id,
      label: side === 'left' ? 'Limit from the left' : 'Limit from the right',
      ask: `Find $${lim(a, side)}$.`,
      answer: infinite(sign),
      nudge: 'The bottom is almost zero there and the top is not, so the size grows without end. Only the sign is left to find.',
      ruleCard: 'lm-nonzero-over-zero',
      reveal: [
        `Try $x = ${about(x)}$, just ${side} of $${a}$. The top is ${roughly(n)}, ${word(n)}. The bottom is ${roughly(d)}, ${word(d)}.`,
        `${n > 0 ? 'Positive' : 'Negative'} over ${word(d)} is ${word(sign)}. Closer in, the bottom shrinks to zero, so the limit is $${infTex(sign)}$.`,
      ],
      wrongNote: `Pick a number a little to the ${side} of the point. Find the sign of the top and the sign of the bottom there.`,
    },
    [
      q.squared === true && unlessLater({ id: 'lm_square_sign', answer: infinite(-sign), witness: `Look at the sign again. The squared factor $${tex(bottomText(q))}$ is a square, so the sign comes from the top alone.` }, ...later),
      q.squared !== true && side === 'right' && signs.left !== sign && { id: 'lm_sides_swapped', answer: infinite(signs.left), witness: `That is what the graph does on the left of $x = ${a}$. Take a number a little larger than $${a}$.` },
    ],
  )
}

const PROMPTS = [
  (a: number | null) => (a === null ? 'What does this function do far to the right, and far to the left?' : `What does this function do far out, and what does it do close to $x = ${a}$?`),
  () => 'Find what $f(x)$ heads for in each case below. The answer can be a number, $\\infty$ or $-\\infty$.',
  () => 'Describe this function with limits, one part at a time.',
] as const

function quotientDraft(q: Quotient, parts: Part[], variant: string, a: number | null, prompt: number): PartsDraft {
  const { top } = q
  const bottom = bottomOf(q)
  const { diff, ratio } = far(top, bottom, 1)
  const poles = [...new Set(q.factors.flatMap(zeros))]
  const settles = diff < 0 ? 0 : diff === 0 ? top[0]! / bottom[0]! : undefined
  const last = parts.length - 1
  const center = a ?? 0
  return {
    title: 'Limits with infinity',
    prompt: PROMPTS[prompt % 3]!(a),
    display: [`$f(x) = ${over(polyTex(top), tex(bottomText(q)))}$`],
    parts: parts.map((p, i) =>
      i === last
        ? {
            ...p,
            figureAfter: picture({
              stretches: [{ f: (x) => valueAt(top, x) / valueAt(bottom, x) }],
              center,
              reach: a === null ? 8 : 7,
              poles,
              ...(settles === undefined ? {} : { settles }),
              ariaLabel: `The graph of f, with ${poles.length === 0 ? 'no break' : poles.length === 1 ? 'a dashed vertical line where it runs off' : 'dashed vertical lines where it runs off'}${settles === undefined ? '' : `. Far out it settles on the height ${diff < 0 ? 'zero' : ratio.replace('-', '−')}`}.`,
            }),
          }
        : p,
    ),
    calc: farCalc(`(${polyText(top)})/(${bottomText(q)})`, a),
    params: { variant, ...(a === null ? {} : { a }) },
  }
}

const degrees = (diff: number): string => (diff < 0 ? 'top lower' : diff === 0 ? 'degrees equal' : 'top higher')

/** x → ∞, then both sides of the asymptote at the zero `a` of the first factor. */
export function asymptoteDraft(q: Quotient, a: number, prompt = 0): PartsDraft {
  const bottom = bottomOf(q)
  const f = (x: number): number => valueAt(q.top, x) / valueAt(bottom, x)
  const signs = { left: Math.sign(f(a - 0.1)), right: Math.sign(f(a + 0.1)) }
  const [left, right] = [infinite(signs.left), infinite(signs.right)]
  return quotientDraft(
    q,
    lettered([(id) => endPart(id, q, 1, [left, right], null), (id) => sidePart(id, q, a, 'left', signs, [right]), (id) => sidePart(id, q, a, 'right', signs, [])]),
    `${degrees(degree(q.top) - degree(bottom))}, ${q.squared ? 'squared factor' : 'asymptote'}`,
    a,
    prompt,
  )
}

/** x → ∞ and x → −∞. */
export function endsDraft(q: Quotient, prompt = 0): PartsDraft {
  const bottom = bottomOf(q)
  const plus = far(q.top, bottom, 1)
  const minus = far(q.top, bottom, -1)
  return quotientDraft(q, lettered([(id) => endPart(id, q, 1, [minus.answer], null), (id) => endPart(id, q, -1, [], plus)]), `${degrees(plus.diff)}, both ends`, null, prompt)
}

// --- drawing the numbers --------------------------------------------------------------------------------------------

/** A polynomial of this degree with whole coefficients, two or three terms, and a constant term. */
function someTop(rng: Rng, deg: number): number[] {
  const lead = rng.pick([1, 1, 2, 3, 4, 5, 6, -1, -2, -3, -4, -5, -6])
  if (deg === 0) return [rng.intExcept(-9, 9, [0, 1])]
  const middle = Array.from({ length: deg - 1 }, () => 0)
  if (middle.length > 0 && rng.chance(0.5)) middle[rng.int(0, middle.length - 1)] = rng.intExcept(-6, 6, [0])
  return [lead, ...middle, rng.intExcept(-9, 9, [0])]
}

const wholeFactor = (...p: number[]): boolean => p.reduce((g, c) => gcd(g, c), 0) === 1

function drawAsymptote(rng: Rng, diff: number, prompt: number): PartsDraft | null {
  const squared = rng.chance(0.3)
  const a = rng.intExcept(-5, 5, [0])
  const second = !squared && (diff < 0 ? rng.chance(0.7) : rng.chance(0.4))
  // The second factor has its zero well away from the asymptote that is asked about.
  const m = rng.pick([1, 1, 2, 3])
  const other = [m, rng.intExcept(-7, 7, [0])]
  if (second && (Math.abs(-other[1]! / m - a) < 1 || !wholeFactor(...other))) return null
  // Without a second factor, a number in front of x − a keeps the ratios from always being whole.
  const front = squared || second ? 1 : rng.pick([1, 1, 2, 3])
  const first = [front, -front * a]
  const factors = second ? [[1, -a], other] : front === 1 ? [first] : [[front, -front * a]]
  const deg = (squared || second ? 2 : 1) + diff
  if (deg > 3) return null
  const top = someTop(rng, deg)
  if (!wholeFactor(...top, ...(front === 1 ? [] : [front]))) return null
  const values = [a - 0.1, a, a + 0.1].map((x) => valueAt(top, x))
  if (values.some((v) => Math.sign(v) !== Math.sign(values[1]!) || Math.abs(v) < 0.4)) return null
  if (second && valueAt(top, -other[1]! / m) === 0) return null
  // Half of the products are multiplied out, so that she has to find the factor herself.
  const written: Quotient = second && rng.chance(0.4) ? { top, factors: [times(factors[0]!, other)] } : { top, factors, squared }
  return asymptoteDraft(written, a, prompt)
}

function drawEnds(rng: Rng, diff: number, prompt: number): PartsDraft | null {
  const deg = diff < 0 ? 2 : rng.pick([1, 2, 2])
  const lead = rng.pick([1, 1, 2, 3, 4, 5])
  const bottom = deg === 2 ? [lead, rng.pick([0, 0, rng.int(-3, 3)]), rng.int(1, 9)] : [lead, rng.intExcept(-9, 9, [0])]
  // A quadratic without zeros, so that nothing but the two ends is going on.
  if (deg === 2 && bottom[1]! ** 2 >= 4 * bottom[0]! * bottom[2]!) return null
  const top = someTop(rng, deg + diff)
  if (deg === 1 && valueAt(top, -bottom[1]! / lead) === 0) return null
  if (!wholeFactor(...top, ...bottom)) return null
  return endsDraft({ top, factors: [bottom] }, prompt)
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { 'near -1': 21, 'near 0': 28, 'near 1': 21, 'ends -1': 5, 'ends 0': 9, 'ends 1': 13, 'ends 2': 3 })
  const [where, by] = plan.split(' ') as ['near' | 'ends', string]
  const prompt = rng.int(0, 5)
  return where === 'near' ? drawAsymptote(rng, Number(by), prompt) : drawEnds(rng, Number(by), prompt)
}

export const INFINITE: PartsTemplate = {
  id: 'lm.infinite',
  title: 'Infinity in limits',
  description: 'Compare degrees for the limits far to the right and left, and find the signs on the two sides of a vertical asymptote.',
  draw,
}
