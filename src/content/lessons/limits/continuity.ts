/** lm.continuity: the value, the limit, what kind of break there is, how to repair it; and what two values say about a zero. */
import { makePart, planOf } from '@/content/parts/build'
import { gcd, tex } from '@/content/parts/format'
import type { Part, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { XY } from '@/shared/plot'
import { nearCalc, valuesCalc } from './calc'
import { about, divided, evaluated, factorText, infinite, infTex, lettered, lim, limitPart, over, picture, type Poly, polyTex, polyText, putIn, roughly, said, times, unlessLater, valueAt, valuePart } from './write'

type Kind = 'continuous' | 'removable' | 'jump' | 'infinite'

const KINDS = [
  { id: 'continuous', text: 'It is continuous' },
  { id: 'removable', text: 'It has a removable discontinuity' },
  { id: 'jump', text: 'It has a jump discontinuity' },
  { id: 'infinite', text: 'It has an infinite discontinuity' },
]

const OPENINGS = [
  (a: number) => `Look at this function at $x = ${a}$. Is there a break, and if so, what kind?`,
  (a: number) => `Test the function $f$ at $x = ${a}$.`,
  (a: number) => `What does the graph of $f$ do at $x = ${a}$? Find out from the formula.`,
] as const

interface About {
  a: number
  kind: Kind
  reveal: string
  /** The value of f(a) is printed or worked out. */
  valued: boolean
  /** One formula with a printed value at a, not two formulas that change there. */
  dotted?: boolean
}

function kindPart(id: string, { a, kind, reveal, valued, dotted }: About): Part {
  const asymptote: PartTrap = { id: 'lm_zero_as_asymptote', answer: 'infinite', witness: 'You took the zero on the bottom for an asymptote. Look at your limit: does the graph run off there?' }
  const wrong: Partial<Record<Kind, PartTrap>> = {
    continuous: { id: 'lm_called_continuous', answer: 'continuous', witness: valued ? `$f(${a})$ is a number, but that is only one of the three checks. Go through the other two.` : `You saw no break. Go through the three checks at $x = ${a}$, beginning with the value.` },
    ...(kind === 'continuous' && dotted ? { jump: { id: 'lm_printed_breaks', answer: 'jump', witness: 'You chose a jump. Do the left side and the right side head for two different heights?' }, removable: { id: 'lm_printed_breaks', answer: 'removable', witness: `You chose a break at one point. Hold your limit and the printed $f(${a})$ side by side.` }, infinite: asymptote } : {}),
    ...(kind === 'continuous' && !dotted ? { jump: { id: 'lm_piecewise_breaks', answer: 'jump', witness: 'A change of formula is not a jump yet. Compare the heights that the two formulas give at the boundary.' }, removable: { id: 'lm_piecewise_breaks', answer: 'removable', witness: 'A change of formula is not a hole. Compare the limit with the value at the boundary.' } } : {}),
    ...(kind === 'removable' ? { jump: { id: 'lm_removable_as_jump', answer: 'jump', witness: 'You chose a jump. Do the left side and the right side head for two different heights?' }, infinite: asymptote } : {}),
    ...(kind === 'jump' ? { removable: { id: 'lm_jump_as_removable', answer: 'removable', witness: `You chose a break that one value can repair. Try it: which $f(${a})$ would fit both sides?` } } : {}),
    ...(kind === 'infinite' ? { removable: { id: 'lm_infinite_as_removable', answer: 'removable', witness: 'You chose a break that one value can repair. At which height would you put the dot?' }, jump: { id: 'lm_infinite_as_jump', answer: 'jump', witness: 'You chose a jump. At a jump each side stops at a height. Which heights would that be here?' } } : {}),
  }
  return makePart(
    {
      kind: 'choice',
      id,
      label: 'What happens there',
      ask: `What is true of $f$ at $x = ${a}$?`,
      answer: kind,
      choices: KINDS,
      layout: 'stack',
      nudge: 'Hold the value and the limit side by side. Does each of them exist? Are they the same?',
      ruleCard: 'lm-kinds',
      reveal: [reveal],
      wrongNote: 'Use what you have found: the value at the point, and what each side heads for.',
    },
    Object.entries(wrong).map(([k, slip]) => k !== kind && slip),
  )
}

function pointDraft(o: { a: number; shown: string; typed: string | null; parts: ((id: string) => Part)[]; kindAt: number; variant: string; figure: Part['figureAfter'] }, opening: number): PartsDraft {
  const parts = lettered(o.parts)
  const last = parts.length - 1
  return {
    title: 'Is it continuous?',
    prompt: OPENINGS[opening % OPENINGS.length]!(o.a),
    display: [`$${o.shown}$`],
    parts: parts.map((p, i) => (i === last && o.figure ? { ...p, figureAfter: o.figure } : p)),
    // Only a hole has a last part about repairing it, so the number of parts would tell what kind of break it is.
    countAfter: String.fromCharCode(97 + o.kindAt),
    ...(o.typed === null ? {} : { calc: nearCalc(o.typed, o.a) }),
    params: { variant: o.variant, a: o.a },
  }
}

const cases = (rows: readonly (readonly [string, string])[]): string => `f(x) = \\begin{cases} ${rows.map(([f, when]) => `${f} & \\text{if } ${when}`).join(' \\\\ ')} \\end{cases}`

// --- a hole ---------------------------------------------------------------------------------------------------------

/**
 * top/(x − a) with top zero at a, and f(a) = value given on its own line, or not at all. A value that is the limit already
 * makes f continuous, so that a printed value does not always mean a hole.
 */
export function holeDraft(top: Poly, a: number, value: number | null, opening = 0): PartsDraft {
  const rest = divided(top, a)
  const height = valueAt(rest, a)
  const fits = value === height
  const line = factorText(a)
  const quotient = over(polyTex(top), line)
  const flipped = [...rest.slice(0, -1), -rest[rest.length - 1]!]
  const valueHere = (id: string): Part =>
    valuePart(
      {
        id,
        label: 'Value of the function',
        ask: `Find $f(${a})$. If there is no value, say so.`,
        answer: 'undefined',
        nudge: 'Put the number into the formula as it stands. Is there anything you cannot work out?',
        ruleCard: 'lm-continuous',
        reveal: [`At $x = ${a}$ the bottom is $${putIn([1, -a], a)} = 0$. Nothing can be divided by zero, so $f(${a})$ is undefined.`],
        wrongNote: 'Put the number into the bottom of the fraction first, before you cancel anything.',
      },
      [
        { id: 'lm_zero_over_zero_value', answer: '0', given: true, witness: 'You gave zero. The top does come out zero, but so does the bottom, and nothing can be divided by zero.' },
        { id: 'lm_zero_over_zero_value', answer: '1', given: true, witness: 'You gave one, as if zero divided by zero were one. Nothing can be divided by zero, not even zero.' },
      ],
    )
  const limit = (id: string): Part =>
    limitPart(
      {
        id,
        label: 'Limit',
        ask: `Find $${lim(a)}$.`,
        answer: String(height),
        nudge: 'Near the point, but not at it, the formula with the fraction counts. Simplify it before you substitute.',
        ruleCard: 'lm-zero-over-zero',
        // Without its result: the value that repairs the hole is the same number.
        reveal: [`$${polyTex(top)} = (${line})(${polyTex(rest)})$, so $f(x) = ${polyTex(rest)}$ for every $x$ except $${a}$.`, `Put $x = ${a}$ into $${polyTex(rest)}$: the limit is $${putIn(rest, a)}$.`],
        wrongNote: 'Factor the top, cancel, and then substitute into what is left.',
        ...(fits ? { printed: 'whether the printed value is also the limit is what the problem is about' } : {}),
      },
      [
        value !== null && { id: 'lm_value_for_limit', answer: String(value), given: true, witness: `That is $f(${a})$, the value at the point itself. The limit comes from the formula that holds around it.` },
        { id: 'lm_zero_over_zero_dne', answer: 'does not exist', witness: 'You said that there is no limit. The top and the bottom are both zero there, so there is something to cancel.' },
        { id: 'lm_zero_over_zero_zero', answer: '0', given: true, witness: 'You gave zero. That is what the top comes to before you cancel, but the bottom comes to zero there too.' },
        { id: 'lm_factor_sign', answer: String(valueAt(flipped, a)), witness: 'That is what comes out when one sign in the leftover factor is turned around. Multiply your factors out and compare them with the top.' },
      ],
    )
  const kind = (id: string): Part =>
    kindPart(id, { a, kind: fits ? 'continuous' : 'removable', valued: value !== null, dotted: true, reveal: fits ? `The limit is $${height}$, and $f(${a})$ is $${value}$ too. All three checks pass, so $f$ is continuous at $x = ${a}$.` : value === null ? `The limit is a number, but $f(${a})$ is missing. That is a hole: a removable discontinuity.` : `The limit is a number, but $f(${a}) = ${value}$ is a different one. That is a hole: a removable discontinuity.` })
  const fix = (id: string): Part =>
    makePart(
      {
        kind: 'exact',
        id,
        label: 'Repair',
        ask: value === null ? `Which value should $f(${a})$ be given, so that $f$ becomes continuous there?` : `Which value should $f(${a})$ have instead, so that $f$ becomes continuous there?`,
        answer: String(height),
        nudge: 'The dot has to sit exactly in the hole of the graph. How high is the hole?',
        ruleCard: 'lm-continuous',
        reveal: [`The value has to be the same as the limit, so $f(${a})$ has to be $${height}$.`],
        wrongNote: 'Read the third check again: which two numbers have to agree?',
      },
      [value !== null && { id: 'lm_called_continuous', answer: String(value), given: true, witness: `That is the value $f(${a})$ has now, and with it there is a break.` }],
    )
  const valued = value !== null
  return pointDraft(
    {
      a,
      shown: valued ? cases([[quotient, `x \\ne ${a}`], [String(value), `x = ${a}`]]) : `f(x) = ${quotient}`,
      typed: `(${polyText(top)})/(${line})`,
      parts: fits ? [limit, kind] : valued ? [limit, kind, fix] : [valueHere, limit, kind, fix],
      kindAt: valued ? 1 : 2,
      variant: fits ? 'value that fits' : valued ? 'hole with a value' : 'hole',
      figure: picture({ stretches: [{ f: (x) => valueAt(rest, x) }], center: a, dots: [...(fits ? [] : [{ at: [a, height] as XY, open: true }]), ...(valued ? [{ at: [a, value] as XY }] : [])], ariaLabel: fits ? `The graph of f with a filled dot on the curve at x = ${said(a)}.` : `The graph of f with a hollow dot at x = ${said(a)}${valued ? ' and a filled dot on the same vertical line' : ''}.` }),
    },
    opening,
  )
}

// --- two formulas ---------------------------------------------------------------------------------------------------

/** One formula to the left of a and another to the right; `owner` is the side that includes a. */
export function piecesDraft(left: Poly, right: Poly, a: number, owner: 'left' | 'right', opening = 0): PartsDraft {
  const heights = { left: valueAt(left, a), right: valueAt(right, a) }
  const meets = heights.left === heights.right
  const value = heights[owner]
  const other = owner === 'left' ? 'right' : 'left'
  const own = { left, right }[owner]
  const answer = meets ? String(value) : 'does not exist'
  const valueHere = (id: string): Part =>
    valuePart(
      {
        id,
        label: 'Value of the function',
        ask: `Find $f(${a})$. If there is no value, say so.`,
        answer: String(value),
        nudge: 'Only one of the two formulas includes the boundary. Which sign tells you?',
        ruleCard: 'lm-continuous',
        // The same line for a jump, where the result would give nothing away: a missing result would tell them apart.
        reveal: [`The condition $x ${owner === 'left' ? '\\le' : '\\ge'} ${a}$ includes $x = ${a}$, so $f(${a}) = ${putIn(own, a)}$. Work that out.`],
        wrongNote: 'Find the formula whose condition includes the boundary itself, and put the number into it.',
      },
      [
        { id: 'pw_piecewise_boundary', answer: String(heights[other]), witness: `You used the formula whose condition leaves $x = ${a}$ out. Look for the sign with the extra line under it.` },
        meets && { id: 'lm_condition_missed', answer: 'undefined', witness: `You said that $f$ has no value at $x = ${a}$. Read the two conditions once more, sign by sign.` },
      ],
    )
  const limit = (id: string): Part =>
    limitPart(
      {
        id,
        label: 'Limit',
        ask: `Find $${lim(a)}$.`,
        answer,
        nudge: 'The formula on the left tells where the left side heads, and the formula on the right tells where the right side heads.',
        ruleCard: 'lm-sides',
        reveal: [`From the left: $${polyTex(left)}$ heads for $${evaluated(left, a)}$. From the right: $${polyTex(right)}$ heads for $${evaluated(right, a)}$.`, meets ? `Both sides head for $${heights.left}$, so that is the limit.` : `The two sides head for different numbers, so the limit does not exist.`],
        wrongNote: 'Put the boundary into both formulas and compare the two results.',
      },
      meets
        ? [{ id: 'lm_piecewise_breaks', answer: 'does not exist', witness: 'You said that there is no limit. Put the boundary into both formulas and compare the results.' }]
        : (['left', 'right'] as const).map((side) => ({ id: 'lm_one_side_taken' as const, answer: String(heights[side]), witness: `That is where the ${side} side heads. Put the boundary into the other formula too.` })),
    )
  const kind = (id: string): Part =>
    kindPart(id, { a, kind: meets ? 'continuous' : 'jump', valued: true, reveal: meets ? `The value exists, the limit exists, and both are $${value}$. All three checks pass, so $f$ is continuous at $x = ${a}$.` : `The left side heads for $${heights.left}$ and the right side for $${heights.right}$. Two different heights make a jump discontinuity.` })
  const dots: { at: XY; open?: boolean }[] = meets ? [{ at: [a, value] }] : [{ at: [a, heights[other]], open: true }, { at: [a, value] }]
  return pointDraft(
    {
      a,
      shown: cases([[polyTex(left), `x ${owner === 'left' ? '\\le' : '<'} ${a}`], [polyTex(right), `x ${owner === 'right' ? '\\ge' : '>'} ${a}`]]),
      typed: null,
      parts: [valueHere, limit, kind],
      kindAt: 2,
      variant: meets ? 'two formulas that meet' : 'jump',
      figure: picture({ stretches: [{ f: (x) => valueAt(left, x), to: a }, { f: (x) => valueAt(right, x), from: a }], center: a, reach: 4, dots, ariaLabel: meets ? `The graph of f. Its two pieces meet in a filled dot at x = ${said(a)}.` : `The graph of f in two pieces. At x = ${said(a)} one ends in a filled dot and the other in a hollow dot at another height.` }),
    },
    opening,
  )
}

// --- an asymptote ---------------------------------------------------------------------------------------------------

/** top/(x − a), or top/(x − a)², with f(a) = value given on its own line, or not at all. */
export function breakDraft(top: Poly, a: number, squared: boolean, value: number | null = null, opening = 0): PartsDraft {
  const bottom = squared ? times([1, -a], [1, -a]) : [1, -a]
  const line = factorText(a)
  const bottomText = squared ? `(${line})^2` : line
  const f = (x: number): number => valueAt(top, x) / valueAt(bottom, x)
  const [left, right] = [Math.sign(f(a - 0.1)), Math.sign(f(a + 0.1))]
  const answer = left === right ? infinite(left) : 'does not exist'
  const n = valueAt(top, a)
  const valued = value !== null
  // Where both sides run off the same way, "f(a) = ∞" can only be named as a slip once the limit has been found.
  const limitFirst = left === right
  const quotient = over(polyTex(top), tex(bottomText))
  const valueHere = (id: string): Part =>
    valuePart(
      {
        id,
        label: 'Value of the function',
        ask: `Find $f(${a})$. If there is no value, say so.`,
        answer: 'undefined',
        nudge: 'Put the number into the formula as it stands. Is there anything you cannot work out?',
        ruleCard: 'lm-continuous',
        reveal: [`At $x = ${a}$ the bottom is $${squared ? `(${putIn([1, -a], a)})^2` : putIn([1, -a], a)} = 0$. Nothing can be divided by zero, so $f(${a})$ is undefined.`],
        wrongNote: 'Put the number into the bottom of the fraction first.',
      },
      [
        { id: 'lm_zero_bottom', answer: '0', given: true, witness: 'You gave zero. A fraction is zero when its top is zero, and here the zero is on the bottom.' },
        { id: 'lm_zero_bottom', answer: String(n), given: true, witness: `That is the top at $x = ${a}$. It still has to be divided by the bottom, so work that out too.` },
        ...[left, right].map((s) => unlessLater({ id: 'lm_infinity_as_value', answer: infinite(s), witness: `You described how the graph runs off next to $x = ${a}$. The question is about the point itself.` }, ...(limitFirst ? [] : [answer]))),
      ],
    )
  const side = (x: number, name: string): string => `Just ${name} of $${a}$, at $x = ${about(x)}$, the top is ${roughly(valueAt(top, x))} and the bottom is ${roughly(valueAt(bottom, x))}. Closer in, the quotient is a large ${f(x) > 0 ? 'positive' : 'negative'} number.`
  const limit = (id: string): Part =>
    limitPart(
      {
        id,
        label: 'Limit',
        ask: `Find $${lim(a)}$.`,
        answer,
        nudge: 'Close to the point the bottom is a tiny number and the top is not, so the size grows without end. Compare the signs on the two sides.',
        ruleCard: 'lm-nonzero-over-zero',
        reveal: [side(a - 0.1, 'left'), side(a + 0.1, 'right'), left === right ? `Both sides ${left > 0 ? 'grow' : 'fall'} without end, so the limit is $${infTex(left)}$.` : 'One side grows and the other falls without end, so the limit does not exist.'],
        wrongNote: 'Try a number a little to the left of the point and one a little to the right, and find the sign of f for both.',
      },
      [
        ...(left === right ? [] : [left, right].map((s, i): PartTrap => ({ id: 'lm_one_side_taken', answer: infinite(s), witness: `That is what happens on the ${i === 0 ? 'left' : 'right'} side only. Look at the other side as well.` }))),
        value !== null && { id: 'lm_value_for_limit', answer: String(value), given: true, witness: `That is $f(${a})$, the value at the point itself. The limit comes from the formula that holds around it.` },
        // Not lm_zero_bottom: its entry says that there is no value at a, which may still be asked.
        { id: 'lm_top_alone', answer: String(n), given: true, witness: `That is the top at $x = ${a}$. You left out that it is divided by a bottom that gets smaller and smaller.` },
      ],
    )
  const kind = (id: string): Part => kindPart(id, { a, kind: 'infinite', valued, reveal: `Next to $x = ${a}$ the graph runs off without end, along a vertical asymptote. That is an infinite discontinuity.` })
  return pointDraft(
    {
      a,
      shown: valued ? cases([[quotient, `x \\ne ${a}`], [String(value), `x = ${a}`]]) : `f(x) = ${quotient}`,
      typed: `(${polyText(top)})/(${bottomText})`,
      parts: valued ? [limit, kind] : limitFirst ? [limit, valueHere, kind] : [valueHere, limit, kind],
      kindAt: valued ? 1 : 2,
      variant: valued ? 'asymptote with a value' : squared ? 'asymptote, squared' : 'asymptote',
      figure: picture({ stretches: [{ f }], center: a, poles: [a], ...(valued ? { dots: [{ at: [a, value] as XY }] } : {}), ariaLabel: `The graph of f in two branches, one on each side of a dashed vertical line at x = ${said(a)}${valued ? ', and a filled dot on that line' : ''}.` }),
    },
    opening,
  )
}

// --- two values and a zero between them -----------------------------------------------------------------------------

const VERDICTS = [
  { id: 'zero', text: 'They prove that there is a zero in between' },
  { id: 'none', text: 'They prove that there is no zero in between' },
  { id: 'open', text: 'They do not settle whether there is a zero in between' },
]

const ASKS = [
  (from: number, to: number) => `Work out this polynomial at both ends of the interval from $x = ${from}$ to $x = ${to}$. Then say what the two values tell you about a zero in between.`,
  (from: number, to: number) => `Does this polynomial have a zero between $x = ${from}$ and $x = ${to}$? Work out the two values at the ends, and see how far they take you.`,
] as const

export function betweenDraft(p: Poly, from: number, to: number, ask = 0): PartsDraft {
  const [first, second] = [valueAt(p, from), valueAt(p, to)]
  const crosses = first * second < 0
  const valueOf = (x: number, v: number, ruleCard = 'lm-ivt') => (id: string): Part => {
    const turned = x < 0 && p.length >= 3 && p[p.length - 3] !== 0 ? v - 2 * p[p.length - 3]! * x * x : null
    return makePart(
      {
        kind: 'exact',
        id,
        label: `Value at ${said(x)}`,
        ask: `Find $f(${x})$.`,
        answer: String(v),
        nudge: 'Put the number in for every x, with parentheses around it when it is negative. Powers first, then products, then sums.',
        ruleCard,
        reveal: [`$f(${x}) = ${evaluated(p, x)}$`],
        wrongNote: 'Work out each term on its own line, and then add them up with their signs.',
      },
      [
        turned !== null && unlessLater({ id: 'neg_power_sign', answer: String(turned), witness: `That is what comes out when the square of $${x}$ is taken as negative. A negative number times itself is positive.` }, ...(x === from ? [String(second)] : [])),
      ],
    )
  }
  const word = (v: number): string => (v > 0 ? 'positive' : 'negative')
  const verdict = (id: string): Part =>
    makePart(
      {
        kind: 'choice',
        id,
        label: 'What the two values prove',
        ask: `Look only at $f(${from})$ and $f(${to})$. What do these two values prove about zeros of $f$ between $${from}$ and $${to}$?`,
        answer: crosses ? 'zero' : 'open',
        choices: VERDICTS,
        layout: 'stack',
        nudge: 'Mark the two points and draw a curve from one to the other without lifting your pencil. Then try to draw a very different one.',
        ruleCard: 'lm-ivt',
        reveal: [
          crosses
            ? `$f(${from}) = ${first}$ is ${word(first)} and $f(${to}) = ${second}$ is ${word(second)}. A polynomial has no breaks, so its graph has to cross zero in between.`
            : `$f(${from}) = ${first}$ and $f(${to}) = ${second}$ are both ${word(first)}. The graph may stay on that side of zero, or cross and come back. The two values do not settle it.`,
        ],
        wrongNote: 'Compare the signs of your two values, not their sizes.',
      },
      crosses
        ? [
            { id: 'lm_ivt_missed', answer: 'open', witness: 'You said that the two values settle nothing. Compare their signs, and remember that a polynomial has no breaks.' },
            { id: 'lm_ivt_missed', answer: 'none', witness: 'You said that there cannot be a zero. Compare the signs of the two values once more.' },
          ]
        : [
            { id: 'lm_ivt_same_sign', answer: 'zero', witness: 'You said that the graph has to cross zero. Compare the signs of the two values: does anything force it across?' },
            { id: 'lm_ivt_no_zero', answer: 'none', witness: 'You said that there cannot be a zero. Two points alone do not show what the graph does between them.' },
          ],
    )
  const f = (x: number): number => valueAt(p, x)
  const parts = lettered([valueOf(from, first), valueOf(to, second), verdict])
  const center = Math.round((from + to) / 2)
  return {
    title: 'A zero in between?',
    prompt: ASKS[ask % ASKS.length]!(from, to),
    display: [`$f(x) = ${polyTex(p)}$`],
    parts: parts.map((part, i) => (i === 2 ? { ...part, figureAfter: picture({ stretches: [{ f }], center, reach: Math.max(3, to - from), dots: [{ at: [from, first] }, { at: [to, second] }], ariaLabel: `The graph of f with a dot at x = ${said(from)} and a dot at x = ${said(to)}.` }) } : part)),
    countAfter: 'c',
    calc: valuesCalc(polyText(p), from, to),
    params: { variant: crosses ? 'opposite signs' : insideZero(p, from, to) ? 'same sign, zeros inside' : 'same sign, no zero', from, to },
  }
}

/** Whether the polynomial is zero somewhere between the two ends. */
function insideZero(p: Poly, from: number, to: number): boolean {
  let before = valueAt(p, from)
  for (let i = 1; i <= 400; i++) {
    const now = valueAt(p, from + ((to - from) * i) / 400)
    if (now === 0 || now * before < 0) return true
    before = now
  }
  return false
}

/** Whether the graph comes nearer to zero in between than at both ends. */
const dips = (p: Poly, from: number, to: number): boolean => Array.from({ length: 40 }, (_, i) => Math.abs(valueAt(p, from + ((to - from) * (i + 0.5)) / 40))).some((v) => v < 0.8 * Math.min(Math.abs(valueAt(p, from)), Math.abs(valueAt(p, to))))

// --- drawing the numbers --------------------------------------------------------------------------------------------

/** A line or a simple parabola for one of two formulas. */
function formula(rng: Rng): number[] {
  return rng.chance(0.65) ? [rng.pick([1, 1, 2, 3, -1, -1, -2]), rng.int(-7, 7)] : [rng.pick([1, 1, -1]), rng.pick([0, 0, 1, -1, 2, -2]), rng.int(-6, 6)]
}

function drawPieces(rng: Rng, meets: boolean, opening: number): PartsDraft | null {
  const a = rng.int(-4, 4)
  const left = formula(rng)
  const right = formula(rng)
  // For two formulas that meet, the constant term of the second one is what makes them meet.
  if (meets) right[right.length - 1]! += valueAt(left, a) - valueAt(right, a)
  if (Math.abs(right[right.length - 1]!) > 9 || polyText(left) === polyText(right)) return null
  if (!meets && valueAt(left, a) === valueAt(right, a)) return null
  if ([left, right].some((p) => Math.abs(valueAt(p, a)) > 15)) return null
  return piecesDraft(left, right, a, rng.chance(0.5) ? 'left' : 'right', opening)
}

function drawBetween(rng: Rng, want: string, ask: number): PartsDraft | null {
  for (let i = 0; i < 60; i++) {
    const p = rng.chance(0.5) ? [rng.pick([1, 1, 2, -1]), rng.int(-7, 7), rng.intExcept(-9, 9, [0])] : [rng.pick([1, 1, -1, 2]), rng.pick([0, 0, rng.int(-4, 4)]), rng.intExcept(-9, 9, [0]), rng.intExcept(-9, 9, [0])]
    const from = rng.int(-4, 3)
    const to = from + rng.int(1, 4)
    const [u, v] = [valueAt(p, from), valueAt(p, to)]
    if (u * v === 0 || u === v || Math.max(Math.abs(u), Math.abs(v)) > 40) continue
    if (from === 0 || to === 0) continue
    const got = u * v < 0 ? 'opposite' : insideZero(p, from, to) ? 'inside' : 'clear'
    // Without a zero, the graph at least turns toward it, so that nobody can see at a glance that there is none.
    if (got === 'clear' && !dips(p, from, to)) continue
    if (got === want) return betweenDraft(p, from, to, ask)
  }
  return null
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { valued: 16, bare: 14, fits: 5, jump: 20, pole: 5, squared: 5, dotted: 5, meets: 10, opposite: 11, inside: 4.5, clear: 4.5 })
  const opening = rng.int(0, 5)
  switch (plan) {
    case 'valued':
    case 'fits':
    case 'bare': {
      const a = rng.intExcept(-5, 5, [0])
      const rest = [rng.pick([1, 1, 1, 2, 3]), rng.intExcept(-7, 7, [0])]
      if (gcd(rest[0]!, rest[1]!) > 1 || valueAt(rest, a) === 0) return null
      return holeDraft(times([1, -a], rest), a, plan === 'bare' ? null : plan === 'fits' ? valueAt(rest, a) : rng.intExcept(-9, 9, [valueAt(rest, a)]), opening)
    }
    case 'jump':
    case 'meets':
      return drawPieces(rng, plan === 'meets', opening)
    case 'pole':
    case 'dotted':
    case 'squared': {
      const a = rng.intExcept(-5, 5, [0])
      const top = rng.chance(0.5) ? [rng.intExcept(-9, 9, [0])] : [rng.pick([1, 1, 2, -1]), rng.intExcept(-9, 9, [0])]
      const at = [a - 0.1, a, a + 0.1].map((x) => valueAt(top, x))
      return at.some((v) => Math.abs(v) < 0.5 || Math.sign(v) !== Math.sign(at[1]!)) ? null : breakDraft(top, a, plan === 'squared' || (plan === 'dotted' && rng.chance(0.5)), plan === 'dotted' ? rng.int(-9, 9) : null, opening)
    }
    default:
      return drawBetween(rng, plan, opening)
  }
}

export const CONTINUITY: PartsTemplate = {
  id: 'lm.continuity',
  title: 'Is it continuous?',
  description: 'Compare the value with the limit, name the kind of break, repair a hole, and use two values to show that there is a zero in between.',
  draw,
}
