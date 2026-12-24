/**
 * The four kinds of curve: a quadratic, a cubic, k over x and a square root. Each knows its difference quotient at a
 * number and at x, its slope, the lines that work them out, and what every slip gives. The problem types only ask.
 */
import { frac, gcd, sum, tex } from '@/content/parts/format'
import type { PartTrap } from '@/content/parts/types'
import { around, type Drawn, derivativeOf, eachOverH, evaluated, fallingText, large, multipliedOut, multipliedOutX, ordered, over, paren, type Poly, polyText, putIn, valueAt } from './write'

export type Slip = PartTrap | false

/** One formula with the lines that lead to it and the slips on the way. */
export interface Worked {
  answer: string
  reveal: string[]
  slips: Slip[]
}

export interface Curve extends Drawn {
  variant: 'quadratic' | 'cubic' | 'reciprocal' | 'root'
  /** Of a polynomial, from the highest power down. */
  coefficients?: Poly
  /** f(x), typed. */
  text: string
  /** f(a), exact, and worked out in TeX. */
  height: (a: number) => string
  heightLine: (a: number) => string
  heightSlips: (a: number) => Slip[]
  slope: (a: number) => string
  slopeNumber: (a: number) => number
  /** Slips that a student makes on the slope as a number, without a formula in between. */
  slopeSlips: (a: number) => Slip[]
  /** f(a + h). `expanded`: it has to be multiplied out. */
  shifted: (a: number) => Worked & { expanded: boolean }
  /** (f(a + h) − f(a))/h, simplified. */
  quotient: (a: number) => Worked
  /** The last step: h goes to zero in that. */
  limitLine: (a: number) => string
  /** (f(x + h) − f(x))/h, simplified. */
  quotientX: Worked
  /** f′(x). */
  derivative: Worked
  /** f′(c) worked out in TeX. */
  slopeLine: (c: number) => string
  slopeAtSlips: (c: number) => Slip[]
}

/**
 * For answers that are only a number. A value that two different slips give, or that is the right number with its sign
 * turned, does not show what she did: then the general note is the honest one.
 */
function telling(slips: readonly Slip[], opposite?: number): Slip[] {
  const shown = slips.filter((s) => s !== false)
  return shown.filter((s) => s.answer !== String(opposite) && shown.every((o) => o.answer !== s.answer || o.witness === s.witness))
}

// --- notes that two curves share -------------------------------------------------------------------------------------

const outside = (a: number | 'x'): string => `You added $h$ to $f(${a})$. The $h$ belongs inside, next to the $${a}$: every $x$ of the formula becomes $${a} + h$.`
const forgotNote = (a: number | 'x'): string => `This is the change in height, $f(${a} + h) - f(${a})$. It still has to be divided by $h$, so that every term loses one $h$.`
const upside = 'Your formula is upside down. The conjugate turns the top into $h$, and the $h$ cancels. Look at which side of the fraction the two roots are left on.'
const signLost = 'Your answer has the wrong sign. When the two fractions become one, the second top is subtracted as a whole, so every sign in it turns around.'

// --- polynomials -----------------------------------------------------------------------------------------------------

/** A quadratic [a, b, c], or a cubic [1, 0, b, c]. */
export function polyCurve(p: Poly): Curve {
  const cubic = p.length === 4
  const lead = p[0]!
  const b = p[p.length - 2]!
  const c = p[p.length - 1]!
  const slopes = derivativeOf(p)
  const f = (x: number): number => valueAt(p, x)
  const text = polyText(p)

  /** The same polynomial with its power of (a + h) written out the wrong way, collected in powers of h. */
  const collected = (powerOut: readonly number[], a: number, coefficientOnFirst = false): string => {
    const n = p.length - 1
    const out = around([...new Array<number>(n - 1).fill(0), b, c], a)
    const start = out.length - powerOut.length
    powerOut.forEach((v, i) => (out[start + i]! += (coefficientOnFirst && i < powerOut.length - 1 ? 1 : lead) * v))
    return fallingText(out, 'h')
  }

  const shifted = (a: number): Worked & { expanded: boolean } => {
    const answer = fallingText(around(p, a), 'h')
    const rest = [...p.slice(0, -1), 0]
    const n = p.length - 1
    const twoThoughts = c === 0 ? `That is what comes out when $${a}$ and $h$ are put in one at a time, as $f(${a}) + f(h)$. The power of $${a} + h$ has more in it than the two powers added.` : `You worked out $f(${a})$ and $f(h)$ and added them. The $${a}$ and the $h$ go in together, as $${a} + h$.`
    const square = [1, 2 * a, a * a]
    // The term with the plain x, by its name: which of the two is printed first changes with the signs.
    const plainX = Math.abs(b) === 1 ? 'the single $x$' : `the $x$ in the term $${tex(polyText([b, 0]))}$`
    const powered = cubic ? 'cubed' : 'squared'
    return {
      answer,
      expanded: true,
      reveal: [`$f(${a} + h) = ${putIn(p, `${a} + h`)}$`, `Multiplied out: $${tex(sum(multipliedOut(p, a)))}$`, `Collected: $f(${a} + h) = ${tex(answer)}$`],
      slips: [
        { id: 'dq_fx_plus_h', answer: ordered([[1, 'h'], [f(a), '']]), witness: outside(a) },
        { id: 'dq_fx_plus_fh', answer: fallingText([...rest.slice(0, -1), f(a) + c], 'h'), witness: twoThoughts },
        { id: 'power_over_sum', answer: collected(cubic ? [1, 0, 0, a ** 3] : [1, 0, a * a], a), witness: `You raised $${a}$ and $h$ to the power one at a time. $(${a} + h)^${n}$ is a product of ${cubic ? 'three' : 'two'} equal factors, so write the factors out and multiply.` },
        { id: 'dv_middle_terms', answer: collected(cubic ? [1, a, a * a, a ** 3] : [1, a, a * a], a), witness: `You have the middle of $(${a} + h)^${n}$ too few times. Write out the ${cubic ? 'three' : 'two'} factors and count how often each mixed product comes up.` },
        !cubic && Math.abs(lead) > 1 && { id: 'partial_distribute', answer: collected([square[0]!, square[1]!, square[2]!], a, true), witness: `The $${lead}$ multiplied only the first term of the square. It stands in front of all of $(${a} + h)^2$.` },
        b !== 0 && { id: 'dq_partial_sub', answer: ((): string => {
          const out = around([...p.slice(0, -2), 0, 0], a)
          out[out.length - 1]! += b * a + c
          return fallingText(out, 'h')
        })(), witness: `You put $${a} + h$ into the ${powered} term, but ${plainX} was left as $${a}$. It becomes $${a} + h$ too.` },
        b !== 0 && { id: 'dq_partial_sub', answer: ordered([[b, 'h'], [f(a), '']]), witness: `You put $${a} + h$ in for ${plainX}, but the $x$ in the ${powered} term was left as $${a}$. It becomes $${a} + h$ too.` },
      ],
    }
  }

  const quotient = (a: number): Worked => {
    const whole = around(p, a)
    const top = [...whole.slice(0, -1), 0]
    const rest = whole.slice(0, -1)
    const answer = fallingText(rest, 'h')
    const [m, k] = [rest[rest.length - 1]!, rest[0]!]
    return {
      answer,
      reveal: [
        `On top: $f(${a} + h) - f(${a}) = (${tex(fallingText(whole, 'h'))}) - ${paren(f(a))} = ${tex(fallingText(top, 'h'))}$`,
        // The last step is left to her: its constant term is the answer of the next part.
        `Divide every term by $h$, and cancel one $h$ in each: $${eachOverH(top)}$`,
      ],
      slips: [
        { id: 'dq_forgot_divide', answer: fallingText(top, 'h'), witness: forgotNote(a) },
        { id: 'dq_partial_cancel', answer: fallingText([...top.slice(0, -2), 0, m], 'h'), witness: 'Only one of your terms gave up an $h$. Dividing the top by $h$ takes one $h$ from every term.' },
        !cubic && { id: 'dq_partial_cancel', answer: fallingText([k + m, 0], 'h'), witness: 'The squared term gave up an $h$, but the other one kept it. Dividing the top by $h$ takes one $h$ from every term.' },
        f(a) !== 0 && { id: 'dv_start_not_subtracted', answer: `(${fallingText(whole, 'h')})/h`, witness: `You divided $f(${a} + h)$ by $h$. The top has to be a change in height, so $f(${a})$ is subtracted first.` },
      ],
    }
  }

  const quotientX: Worked = (() => {
    const full = cubic ? sum([[3, 'x^2'], [3, 'xh'], [1, 'h^2'], [b, '']]) : sum([[2 * lead, 'x'], [lead, 'h'], [b, '']])
    const top = cubic ? sum([[3, 'x^2h'], [3, 'xh^2'], [1, 'h^3'], [b, 'h']]) : sum([[2 * lead, 'xh'], [lead, 'h^2'], [b, 'h']])
    return {
      answer: full,
      reveal: [
        `$f(x + h) = ${putIn(p, 'x + h')}$`,
        `Multiplied out: $${tex(sum(multipliedOutX(p)))}$`,
        `Subtract $f(x) = ${tex(text)}$. What is left on top is $${tex(top)}$.`,
        `Bring out $h$ and cancel it: $${over(`h(${tex(full)})`, 'h')} = ${tex(full)}$`,
      ],
      slips: [
        { id: 'dq_forgot_divide', answer: top, witness: forgotNote('x') },
        { id: 'dq_partial_cancel', answer: cubic ? sum([[3, 'x^2'], [3, 'xh^2'], [1, 'h^3'], [b, '']]) : sum([[2 * lead, 'x'], [lead, 'h^2'], [b, '']]), witness: 'Some of your terms gave up an $h$ and others did not. Dividing the top by $h$ takes one $h$ from every term.' },
        { id: 'power_over_sum', answer: cubic ? sum([[1, 'h^2'], [b, '']]) : sum([[lead, 'h'], [b, '']]), witness: `Every product of an $x$ and an $h$ is missing. $(x + h)^${p.length - 1}$ has more in it than the two powers: write the factors out and multiply.` },
        { id: 'dv_middle_terms', answer: cubic ? sum([[1, 'x^2'], [1, 'xh'], [1, 'h^2'], [b, '']]) : sum([[lead, 'x'], [lead, 'h'], [b, '']]), witness: `You have the middle of $(x + h)^${p.length - 1}$ too few times. Write out the ${cubic ? 'three' : 'two'} factors and count how often each mixed product comes up.` },
        b !== 0 && { id: 'dq_partial_sub', answer: cubic ? sum([[3, 'x^2'], [3, 'xh'], [1, 'h^2']]) : sum([[2 * lead, 'x'], [lead, 'h']]), witness: 'Something is missing that the $x$ to the first power leaves behind. In $f(x + h)$ that $x$ becomes $x + h$ too.' },
        { id: 'dq_fx_plus_h', answer: '1', witness: 'One is what comes out when $f(x + h)$ is taken to be $f(x) + h$. The $h$ goes inside: every $x$ of the formula becomes $x + h$.' },
        { id: 'dq_fx_plus_fh', answer: `(${fallingText([...p.slice(0, -1), c], 'h')})/h`, witness: 'That is $f(h)$ divided by $h$, which comes from splitting $f(x + h)$ into $f(x) + f(h)$. The $x$ and the $h$ go in together, as $x + h$.' },
      ],
    }
  })()

  /** What each slip makes of f′(x), as coefficients. */
  const wrongSlopes: { id: PartTrap['id']; p: Poly; on: boolean; formula: string; number: string }[] = [
    {
      id: 'dv_power_not_lowered',
      p: cubic ? [3, 0, 0, b] : [2 * lead, 0, b],
      on: true,
      formula: 'You multiplied by the power and left the power as it was. Every term of the quotient has given up one factor, so the power goes down by one.',
      number: 'That comes from a derivative whose power of $x$ was not lowered. Multiplying by the power is only half of it: the power itself goes down by one.',
    },
    {
      id: 'dv_power_not_in_front',
      p: cubic ? [1, 0, b] : [lead, b],
      on: true,
      formula: 'The power went down by one, but it did not come to the front. Look at how often the product of $x$ and $h$ comes up when you multiply out.',
      number: `A factor is missing. In $(x + h)^${p.length - 1}$ the product with a single $h$ comes up ${cubic ? 'three times' : 'twice'}, and that is why the power stands in front of the derivative.`,
    },
    {
      id: 'dv_constant_kept',
      p: [...slopes.slice(0, -1), b + c],
      // With b + c = 0 nothing constant is left to see, and with b + c = −b it looks like a turned sign.
      on: c !== 0 && (b === 0 || (b + c !== 0 && b + c !== -b)),
      formula: `You kept the constant ${c < 0 ? `$-${-c}$` : `$${c}$`} in the derivative. In $f(x + h) - f(x)$ it is subtracted from itself.`,
      number: `The constant ${c < 0 ? `$-${-c}$` : `$${c}$`} is still in your slope. It only lifts or lowers the curve, and that changes no slope.`,
    },
    {
      id: 'dv_linear_term',
      p: cubic ? [3, b, 0] : [2 * lead + b, 0],
      on: b !== 0,
      formula: `The term $${tex(polyText([b, 0]))}$ kept its $x$. On its own it is a straight line, and a straight line has the same slope everywhere.`,
      number: `In your slope the term $${tex(polyText([b, 0]))}$ kept its $x$. On its own it is a straight line, and a straight line has the same slope everywhere.`,
    },
    {
      id: 'dv_linear_term',
      p: cubic ? [3, 0, 0] : [2 * lead, 0],
      on: b !== 0,
      formula: `The term $${tex(polyText([b, 0]))}$ left nothing behind. On its own it is a slanted line, so it has a slope to add.`,
      number: `In your slope the term $${tex(polyText([b, 0]))}$ left nothing behind. On its own it is a slanted line, so it has a slope to add.`,
    },
  ]
  const signOfPower = (a: number): Slip => a < 0 && cubic && { id: 'neg_power_sign', answer: String(-3 * a * a + b), witness: `The square of $${a}$ came out negative. The square of a negative number is positive.` }

  return {
    variant: cubic ? 'cubic' : 'quadratic',
    coefficients: p,
    text,
    f,
    height: (a) => String(f(a)),
    heightLine: (a) => `$f(${a}) = ${evaluated(p, a)}$`,
    heightSlips: (a) => telling([
      lead === -1 && { id: 'dv_power_first', answer: String(a * a + b * a + c), witness: 'Your term $-x^2$ came out positive. A square is never negative, and the minus in front is not squared with it: it turns the sign of the square around.' },
      // For −x² the slip above says it already.
      a < 0 && lead !== -1 && {
        id: 'neg_power_sign',
        answer: String(cubic ? -(a ** 3) + b * a + c : -lead * a * a + b * a + c),
        witness: cubic
          ? `The cube of $${a}$ came out positive. Three minus signs multiply to a minus.`
          : lead < 0
            ? `Your term $${tex(polyText([lead, 0, 0]))}$ came out positive. The square of $${a}$ is positive, and then the minus in front turns the sign around.`
            : `The square of $${a}$ came out negative. The square of a negative number is positive.`,
      },
      // With a minus in front, some square it too and some do not: (−2 · 3)² or −(2 · 3)².
      ...[1, -1].map((sign): Slip => Math.abs(lead) > 1 && (lead < 0 || sign === 1) && { id: 'dv_power_first', answer: String(sign * (lead * a) ** 2 + b * a + c), witness: `You multiplied $${a}$ by the number in front and squared afterwards. The power comes first: only the $x$ is squared.` }),
      a < 0 && b !== 0 && { id: 'dv_minus_dropped', answer: String(f(a) - 2 * b * a), witness: `Your term $${tex(polyText([b, 0]))}$ has the wrong sign. The $x$ in it stands for $${a}$, so the product has another minus in it.` },
    ], p.filter((v) => v !== 0).length > 1 ? -f(a) : undefined),
    slope: (a) => String(valueAt(slopes, a)),
    slopeNumber: (a) => valueAt(slopes, a),
    // Without an x term, the square is the only place where the sign can turn.
    slopeSlips: (a) => {
      const opposite = -valueAt(slopes, a)
      const slips = wrongSlopes.map((w): Slip => w.on && valueAt(w.p, a) !== opposite && { id: w.id, answer: String(valueAt(w.p, a)), witness: w.number })
      return telling([signOfPower(a), ...slips], b === 0 ? undefined : opposite)
    },
    shifted,
    quotient,
    limitLine: (a) => {
      const rest = around(p, a).slice(0, -1)
      return `$\\displaystyle\\lim_{h\\to 0}\\,(${tex(fallingText(rest, 'h'))}) = ${rest[rest.length - 1]}$`
    },
    quotientX,
    derivative: {
      answer: fallingText(slopes, 'x'),
      reveal: [`Let $h$ go to $0$ in $${tex(quotientX.answer)}$. Every term with an $h$ in it goes to $0$.`, `$f'(x) = ${tex(fallingText(slopes, 'x'))}$`],
      slips: wrongSlopes.map((w): Slip => w.on && { id: w.id, answer: fallingText(w.p, 'x'), witness: w.formula }),
    },
    slopeLine: (x) => `Put $x = ${x}$ into $f'(x)$: $${evaluated(slopes, x, true)}$`,
    slopeAtSlips: (x) => [signOfPower(x), !cubic && x < 0 && { id: 'dv_minus_dropped', answer: String(b - 2 * lead * x), witness: `The term with $x$ has the wrong sign. The $x$ in it stands for $${x}$, so the product has another minus in it.` }],
  }
}

// --- k over x --------------------------------------------------------------------------------------------------------

export function reciprocalCurve(k: number): Curve {
  const f = (x: number): number => k / x
  const text = `${k}/x`
  /** n/(d(a + h)) in lowest terms, with the bottom's number positive. */
  const joinedText = (sign: 1 | -1, a: number, top = ''): string => {
    const g = gcd(k, a)
    const n = (sign * k * Math.sign(a)) / g
    const d = Math.abs(a) / g
    const inner = a < 0 ? `h - ${-a}` : `${a} + h`
    const front = top === '' ? String(n) : sum([[n, top]])
    return `${front}/(${d === 1 ? inner : `${d}(${inner})`})`
  }
  const lowest = (a: number): boolean => a > 0 && gcd(k, a) === 1
  /**
   * k/(inner) − k/a combined, with the sign of the second fraction worked in: k|a| ± |k|(inner) on top, and ±|k|h is what
   * is left. `bottom` is |a|, or empty for 1.
   */
  const combined = (inner: string, bottom: string, sign: 1 | -1, first: string): string => {
    const size = Math.abs(k)
    const both = bottom === '' ? inner : `${bottom}(${inner})`
    const mark = sign === 1 ? '+' : '-'
    return `${over(String(k), inner)} ${mark} ${bottom === '' ? size : over(String(size), bottom)} = ${over(`${first} ${mark} ${size === 1 ? '' : size}(${inner})`, both)} = ${over(tex(sum([[sign * size, 'h']])), both)}`
  }
  return {
    variant: 'reciprocal',
    text,
    f,
    pole: 0,
    height: (a) => frac(k, a),
    heightLine: (a) => `$f(${a}) = ${over(String(k), String(a))}${lowest(a) ? '' : ` = ${large(frac(k, a))}`}$`,
    heightSlips: () => [],
    slope: (a) => frac(-k, a * a),
    slopeNumber: (a) => -k / (a * a),
    slopeSlips: (a) => [
      { id: 'dv_reciprocal_sign', answer: frac(k, a * a), witness: signLost },
      { id: 'dv_bottom_not_squared', answer: frac(-k, a), witness: `That is $${k}$ divided by $${a}$ once, with the sign turned. With $h$ gone, the bottom is $${paren(a)}\\cdot ${paren(a)}$.` },
      { id: 'dv_bottom_not_squared', answer: frac(-k, 2 * a), witness: `Your bottom is $${a}$ added to itself. With $h$ gone, the bottom is $${paren(a)}\\cdot ${paren(a)}$, a product.` },
    ],
    shifted: (a) => ({
      answer: `${k}/(${a} + h)`,
      expanded: false,
      reveal: [`Put $${a} + h$ in place of $x$: $f(${a} + h) = ${over(String(k), `${a} + h`)}$`],
      slips: [
        { id: 'dq_fx_plus_h', answer: ordered([[1, 'h']]) + signedNumber(k, a), witness: outside(a) },
        { id: 'dq_fx_plus_fh', answer: `${frac(k, a)} ${k < 0 ? '-' : '+'} ${Math.abs(k)}/h`, witness: `You split the fraction into $f(${a})$ and $f(h)$. The $${a}$ and the $h$ stand together under the $${k}$, as $${a} + h$.` },
      ],
    }),
    quotient: (a) => {
      const sign = k * a > 0 ? -1 : 1
      const [size, inner] = [Math.abs(a), `${a} + h`]
      const first = size === 1 || Math.abs(k) === 1 ? String(k * size) : `${k}(${size})`
      return {
        answer: joinedText(-1, a),
        reveal: [
          `On top: $${combined(inner, size === 1 ? '' : String(size), sign, first)}$`,
          `Divide by $h$: $${over(String(sign * Math.abs(k)), size === 1 ? inner : `${size}(${inner})`)}${lowest(a) ? '' : ` = ${large(joinedText(-1, a))}`}$`,
        ],
        slips: [
          { id: 'dv_reciprocal_sign', answer: joinedText(1, a), witness: signLost },
          { id: 'dq_forgot_divide', answer: joinedText(-1, a, 'h'), witness: forgotNote(a) },
          { id: 'dv_start_not_subtracted', answer: `${k}/(h(${a} + h))`, witness: `You divided $f(${a} + h)$ by $h$. The top has to be a change in height, so $f(${a})$ is subtracted first.` },
        ],
      }
    },
    limitLine: (a) => `Put $h = 0$ into $${large(joinedText(-1, a))}$: $${large(joinedText(-1, a).replace('h', '0'))} = ${large(frac(-k, a * a))}$`,
    quotientX: {
      answer: `${-k}/(x(x + h))`,
      reveal: [
        `On top: $${combined('x + h', 'x', k > 0 ? -1 : 1, tex(sum([[k, 'x']])))}$`,
        `Divide by $h$: $${over(String(-k), 'x(x + h)')}$`,
      ],
      slips: [
        { id: 'dv_reciprocal_sign', answer: `${k}/(x(x + h))`, witness: signLost },
        { id: 'dq_forgot_divide', answer: `${sum([[-k, 'h']])}/(x(x + h))`, witness: forgotNote('x') },
        { id: 'dq_fx_plus_h', answer: '1', witness: 'One is what comes out when $f(x + h)$ is taken to be $f(x) + h$. The $h$ goes inside, under the fraction line next to the $x$.' },
        { id: 'dq_fx_plus_fh', answer: `${k}/h^2`, witness: 'That is $f(h)$ divided by $h$, which comes from splitting $f(x + h)$ into $f(x) + f(h)$. The $x$ and the $h$ stay together on the bottom.' },
      ],
    },
    derivative: {
      answer: `${-k}/x^2`,
      reveal: [`Let $h$ go to $0$: $${over(String(-k), 'x(x + h)')}$ heads for $${over(String(-k), 'x\\cdot x')}$.`, `$f'(x) = ${large(`${-k}/x^2`)}$`],
      slips: [
        { id: 'dv_reciprocal_sign', answer: `${k}/x^2`, witness: 'Your answer has the wrong sign. The sign of the quotient does not change when $h$ goes to $0$.' },
        { id: 'dv_bottom_not_squared', answer: `${-k}/x`, witness: 'One of the two factors on the bottom is gone. With $h$ gone, $x + h$ turns into $x$, and the other $x$ is still there.' },
        { id: 'dv_bottom_not_squared', answer: `${-k}/(2x)`, witness: 'You added the two factors on the bottom. They are multiplied.' },
      ],
    },
    slopeLine: (c) => `Put $x = ${c}$ into $f'(x)$: $${over(String(-k), `${paren(c)}^2`)} = ${gcd(k, c * c) === 1 ? '' : `${over(String(-k), String(c * c))} = `}${large(frac(-k, c * c))}$`,
    slopeAtSlips: (c) => [
      c < 0 && { id: 'neg_power_sign', answer: frac(k, c * c), witness: `Your bottom came out negative. It is the square of $${c}$, and the square of a negative number is positive.` },
      { id: 'dv_bottom_not_squared', answer: frac(-k, c), witness: `You divided by $${c}$ once. The bottom of your formula is a square.` },
      { id: 'dv_bottom_not_squared', answer: frac(-k, 2 * c), witness: `Your bottom is $${c}$ doubled. The bottom of your formula is a square: $${c}$ times itself.` },
    ],
  }
}

/** " + 1/2" or " - 3" behind an h. */
function signedNumber(k: number, a: number): string {
  const t = frac(k, a)
  return t.startsWith('-') ? ` - ${t.slice(1)}` : ` + ${t}`
}

// --- a square root ---------------------------------------------------------------------------------------------------

/** f(x) = √(x + b). Every a that is asked about makes x + b a square number. */
export function rootCurve(b = 0): Curve {
  const f = (x: number): number => Math.sqrt(x + b)
  const under = polyText([1, b])
  const text = `sqrt(${under})`
  const more = `sqrt(${sum([[1, 'x'], [1, 'h'], [b, '']])})`
  const root = (a: number): number => {
    const r = Math.sqrt(a + b)
    if (!Number.isInteger(r) || r === 0) throw new Error(`√(${a} + ${b}) is not a whole number`)
    return r
  }
  const shiftedText = (a: number): string => `sqrt(${a + b} + h)`
  const T = { f: `\\sqrt{${under}}`, more: `\\sqrt{${sum([[1, 'x'], [1, 'h'], [b, '']])}}` }
  const at = (a: number): string => `\\sqrt{${a + b} + h}`
  /** The root of a number that is put in: √(5 + 4) = √9 = 3. */
  const rootOf = (a: number): string => `${b === 0 ? '' : `\\sqrt{${a} ${b < 0 ? '-' : '+'} ${Math.abs(b)}} = `}\\sqrt{${a + b}}`
  return {
    variant: 'root',
    text,
    f,
    start: -b,
    height: (a) => String(root(a)),
    heightLine: (a) => `$f(${a}) = ${rootOf(a)} = ${root(a)}$`,
    heightSlips: (a) => [b !== 0 && a + b !== 1 && { id: 'dv_root_not_taken', answer: String(a + b), witness: `You worked out what is under the root, $${a} ${b < 0 ? '-' : '+'} ${Math.abs(b)}$. The square root of it still has to be taken.` }],
    slope: (a) => frac(1, 2 * root(a)),
    slopeNumber: (a) => 1 / (2 * root(a)),
    slopeSlips: (a) => [
      { id: 'lm_conjugate_upside', answer: String(2 * root(a)), witness: 'Your fraction is upside down. After you multiply by the conjugate, look at which side of the fraction the two roots are left on.' },
      { id: 'dv_radical_two_lost', answer: frac(1, root(a)), witness: 'Your bottom has the root only once. When $h$ goes to $0$, the bottom is one root plus another one just like it.' },
      a + b !== 1 && { id: 'dv_root_not_taken', answer: frac(1, 2 * (a + b)), witness: `Your bottom is $${a + b}$ doubled. The square root of $${a + b}$ still has to be taken.` },
    ],
    shifted: (a) => ({
      answer: shiftedText(a),
      expanded: false,
      reveal: [`Put $${a} + h$ in place of $x$: $f(${a} + h) = ${b === 0 ? '' : `\\sqrt{(${a} + h) ${b < 0 ? '-' : '+'} ${Math.abs(b)}} = `}${at(a)}$`],
      slips: [
        { id: 'dq_fx_plus_h', answer: ordered([[1, 'h'], [root(a), '']]), witness: outside(a) },
        b === 0 && { id: 'dq_fx_plus_fh', answer: `${root(a)} + sqrt(h)`, witness: `You took two roots, $f(${a})$ and $f(h)$, and added them. The $${a}$ and the $h$ stand together under one root.` },
        b !== 0 && { id: 'power_over_sum', answer: `${root(a)} + sqrt(h)`, witness: 'You took the root of each term on its own. The root of a sum is not the sum of the roots, so everything stays under one root.' },
      ],
    }),
    quotient: (a) => ({
      answer: `1/(${shiftedText(a)} + ${root(a)})`,
      reveal: [
        `Multiply the top and the bottom by the conjugate $${at(a)} + ${root(a)}$. On top: $(${at(a)} - ${root(a)})(${at(a)} + ${root(a)}) = (${a + b} + h) - ${a + b} = h$`,
        `Cancel the $h$: $${over('h', `h(${at(a)} + ${root(a)})`)} = ${over('1', `${at(a)} + ${root(a)}`)}$`,
      ],
      slips: [
        { id: 'lm_conjugate_upside', answer: `${shiftedText(a)} + ${root(a)}`, witness: upside },
        { id: 'dq_forgot_divide', answer: `h/(${shiftedText(a)} + ${root(a)})`, witness: forgotNote(a) },
        { id: 'dq_forgot_divide', answer: `${shiftedText(a)} - ${root(a)}`, witness: forgotNote(a) },
        { id: 'dv_start_not_subtracted', answer: `${shiftedText(a)}/h`, witness: `You divided $f(${a} + h)$ by $h$. The top has to be a change in height, so $f(${a})$ is subtracted first.` },
      ],
    }),
    limitLine: (a) => `$\\displaystyle\\lim_{h\\to 0}\\,${over('1', `${at(a)} + ${root(a)}`)} = ${over('1', `\\sqrt{${a + b}} + ${root(a)}`)} = ${over('1', `${root(a)} + ${root(a)}`)} = ${over('1', String(2 * root(a)))}$`,
    quotientX: {
      answer: `1/(${more} + ${text})`,
      reveal: [
        `Multiply the top and the bottom by the conjugate $${T.more} + ${T.f}$. On top: $(${T.more} - ${T.f})(${T.more} + ${T.f}) = (${sum([[1, 'x'], [1, 'h'], [b, '']])}) - ${b === 0 ? 'x' : `(${under})`} = h$`,
        `Cancel the $h$: $${over('h', `h(${T.more} + ${T.f})`)} = ${over('1', `${T.more} + ${T.f}`)}$`,
      ],
      slips: [
        { id: 'lm_conjugate_upside', answer: `${more} + ${text}`, witness: upside },
        { id: 'dq_forgot_divide', answer: `h/(${more} + ${text})`, witness: forgotNote('x') },
        { id: 'dq_forgot_divide', answer: `${more} - ${text}`, witness: forgotNote('x') },
        { id: 'dq_fx_plus_h', answer: '1', witness: 'One is what comes out when $f(x + h)$ is taken to be $f(x) + h$. The $h$ goes inside, under the root.' },
        { id: 'power_over_sum', answer: 'sqrt(h)/h', witness: 'That comes from taking the root of $h$ on its own. The root of a sum is not the sum of the roots, so $h$ stays under one root with the rest.' },
      ],
    },
    derivative: {
      answer: `1/(2${text})`,
      reveal: [`Let $h$ go to $0$: $${T.more}$ turns into $${T.f}$, so the bottom is $${T.f} + ${T.f}$.`, `$f'(x) = ${over('1', `2${T.f}`)}$`],
      slips: [
        { id: 'dv_radical_two_lost', answer: `1/${text}`, witness: 'Your bottom has the root only once. When $h$ goes to $0$, the bottom is one root plus another one just like it.' },
        { id: 'lm_conjugate_upside', answer: `2${text}`, witness: 'Your formula is upside down. The two roots stood on the bottom of the quotient, and they stay there.' },
      ],
    },
    slopeLine: (c) => `Put $x = ${c}$ into $f'(x)$: $${b === 0 ? '' : `${over('1', `2\\sqrt{${c} ${b < 0 ? '-' : '+'} ${Math.abs(b)}}`)} = `}${over('1', `2\\sqrt{${c + b}}`)} = ${over('1', `2\\cdot ${root(c)}`)} = ${over('1', String(2 * root(c)))}$`,
    slopeAtSlips: (c) => [
      c + b !== 1 && { id: 'dv_root_not_taken', answer: frac(1, 2 * (c + b)), witness: `You doubled $${c + b}$ itself. The bottom of your formula has the square root of it.` },
      { id: 'dv_radical_two_lost', answer: frac(1, root(c)), witness: 'The factor in front of the root is missing from your bottom.' },
    ],
  }
}

/**
 * Whether one of these answers stands in the prompt as it is: as the x that is asked about, or in the formula. A number in
 * front of x or in a power does not count. The kit would turn such a draw down as well; asking here first is much faster.
 */
export function printed(curve: Curve, a: number, answers: readonly (string | number | null)[]): boolean {
  const standing = new Set([String(Math.abs(a)), ...(curve.text.match(/(?<![\^\d])\d+(?![\dx])/g) ?? [])])
  return answers.some((v) => v !== null && standing.has(String(v).replace('-', '')))
}

/**
 * Whether two mistakes in f(a + h) for ax² + bx + c meet in one formula: the x of the term bx was left as it was, and the
 * middle of the square is missing, is there only once, or has the wrong sign. No note could say which one it was.
 */
export const unclear = (curve: Curve, a: number): boolean => {
  if (curve.variant !== 'quadratic') return false
  const [lead, b] = curve.coefficients as [number, number, number]
  return b !== 0 && (b === lead * a || b === 2 * lead * a || (a < 0 && b === 4 * lead * a))
}

/** The slope of the dashed line through the points at a and at a + 1, or null when it is not a tidy number. */
export const nextPointSlope = (curve: Curve, a: number): string | null => {
  if (curve.variant === 'root') return null
  if (curve.variant === 'reciprocal') return a + 1 === 0 ? null : frac(-Number(curve.text.split('/')[0]), a * (a + 1))
  return String(curve.f(a + 1) - curve.f(a))
}
