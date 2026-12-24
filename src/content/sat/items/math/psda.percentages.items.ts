import { ratAdd, ratMul, ratSub } from '@/notation/rational'
import { defineSatItems } from '../../define'
import { dec, isWhole, mathTemplate, money, range, rat, sayDec, toRat, type Num, type Rational } from '../../math/kit'
import { exactDecimal } from '../../typed'
import { finish } from './data.helpers'

/** A percent as a choice: 35, 56.3 (one decimal place, half up), and 0.35 for the decimal somebody forgot to multiply. */
const percent = (v: Rational) => `$${dec(v.n < v.d ? v : rat(Math.floor((20 * v.n + v.d) / (2 * v.d)), 10))}$`
const over100 = (v: number) => rat(v, 100)

const PART: readonly ((N: number, n: number) => string)[] = [
  (N, n) => `Of the ${N} seeds in a tray, ${n} sprouted. What percent of the seeds sprouted?`,
  (N, n) => `A team has played ${N} matches and won ${n}. What percent of its matches has it won?`,
  (N, n) => `A survey reached ${N} homes, and ${n} of them have a garden. What percent of the homes have a garden?`,
  (N, n) => `A shelf holds ${N} books, and ${n} are mysteries. What percent of the books are mysteries?`,
]
const NO_SIGN = ' (Leave out the percent sign.)'

const part = mathTemplate({
  id: 'st.pc-part',
  version: 1,
  title: 'What percent?',
  level: 1,
  show: percent,
  space: {
    N: [20, 25, 40, 50, 60, 75, 80, 120, 125, 150, 160, 200, 240, 250, 300, 400],
    p: [5, 8, 10, 12, 15, 16, 20, 24, 28, 30, 32, 35, 36, 40, 45, 48, 55, 60, 64, 65, 70, 72, 75, 80, 85],
    c: range(0, 3),
  },
  first: { N: 200, p: 35, c: 0 },
  build: ({ N, p, c }) => {
    const n = (N * p) / 100
    if (!Number.isInteger(n)) return null
    return {
      question: PART[c]!(N, n) + NO_SIGN,
      answer: p,
      pool: [
        { value: 100 - p, slip: 'st_complement', why: `That is the percent for the other ${N - n}.` },
        { value: rat(100 * n, N - n), slip: 'geo_part_to_part_for_whole', why: `Compare ${n} with all ${N}, not with the other ${N - n}.` },
        { value: rat(n, N), slip: 'st_percent_as_amount', why: 'That is the decimal. Multiply by 100 for the percent.' },
        { value: rat(N, n), slip: 'st_ratio_inverted', why: `That is ${N} ÷ ${n}, the whole over the part. Divide the part by the whole, then multiply by 100.` },
        { value: n, slip: 'st_percent_as_amount', why: `${n} is the count itself. A percent says how many that is out of every 100.` },
      ],
      solution: [`$${n} \\div ${N} = ${dec(rat(n, N))}$.`, `As a percent: ${p}%.`],
    }
  },
})

const SALE: readonly ((p: number, price: string) => string)[] = [
  (p, price) => `A jacket is on sale for ${p}% off. The sale price is ${price}. What was the price, in dollars, before the sale?`,
  (p, price) => `A phone is marked down ${p}% and now costs ${price}. What did it cost, in dollars, before the markdown?`,
  (p, price) => `A ticket bought early costs ${p}% less than the full price. An early ticket is ${price}. What is the full price, in dollars?`,
]

/** A price as a choice: 46 or 46.75. A price has cents, so other decimals are not offered. */
const cents = (v: Rational) => {
  const text = exactDecimal(v) ?? ''
  return `$${text.includes('.') ? text.replace(/\.(\d)$/, '.$10') : text}$`
}
const toCents = (v: Rational) => rat(Math.floor((200 * v.n + v.d) / (2 * v.d)), 100)

const reverse = mathTemplate({
  id: 'st.pc-reverse',
  version: 1,
  title: 'The price before the discount',
  level: 2,
  show: cents,
  space: { p: [5, 10, 15, 20, 25, 30, 35, 40, 45, 60, 70, 75], O: range(20, 500, 5), c: range(0, 2) },
  first: { p: 20, O: 80, c: 0 },
  build: ({ p, O, c }) => {
    const P = (O * (100 - p)) / 100
    if (!Number.isInteger(P)) return null
    const more = toCents(ratMul(rat(P), over100(100 + p)))
    const left = dec(over100(100 - p))
    return {
      question: SALE[c]!(p, money(P)),
      answer: O,
      pool: [
        { value: more, slip: 'st_percent_base', why: `The ${p}% was taken from the old price, not from ${money(P)}. Check: ${p}% off ${money(more)} is not ${money(P)}.` },
        { value: toCents(ratMul(rat(P), over100(100 - p))), slip: 'st_percent_base', why: `${money(P)} already has the ${p}% taken off. The old price is higher.` },
        { value: P + p, slip: 'st_percent_as_amount', why: `${p}% is not ${money(p)}. It is ${p} hundredths of the old price.` },
        { value: toCents(rat(100 * P, p)), slip: 'st_wrong_operation', why: `${money(P)} is not ${p}% of the old price. It is the ${100 - p}% that is left.` },
        { value: toCents(ratMul(rat(P), over100(200 - p))), slip: 'st_percent_base', why: `That puts ${100 - p}% of ${money(P)} on top of it. What came off was ${p}% of the old price.` },
        { value: toCents(rat(100 * O, 100 - p)), slip: 'st_step_count', why: `That divides by ${left} twice. Once gives the old price: $${P} \\div ${left}$.` },
      ],
      solution: [`After ${p}% off, ${100 - p}% is left: $${left} \\cdot x = ${P}$.`, `$x = ${P} \\div ${left} = ${O}$.`],
    }
  },
})

const TWICE: readonly ((p: number, q: number) => string)[] = [
  (p, q) => `A shop raises the price of a lamp by ${p}%, then takes ${q}% off the new price. The final price is what percent of the first price?`,
  (p, q) => `The number of visitors to a park rose ${p}% one year and fell ${q}% the next. The number at the end is what percent of the number at the start?`,
  (p, q) => `A tank’s water level went up ${p}% on Monday and then down ${q}% on Tuesday. The level on Tuesday night is what percent of the level before Monday?`,
]

const twice = mathTemplate({
  id: 'st.pc-twice',
  version: 1,
  title: 'One percent change after another',
  level: 3,
  show: 'decimal',
  space: { p: [10, 20, 25, 30, 40, 50, 60, 80], q: [5, 10, 15, 20, 25, 30, 40, 50], c: range(0, 2) },
  first: { p: 20, q: 10, c: 0 },
  build: ({ p, q, c }) => {
    const v = over100((100 + p) * (100 - q))
    const w = over100((100 - p) * (100 + q))
    const oneDecimal = (r: Rational) => isWhole(ratMul(r, rat(10)))
    if (!oneDecimal(v) || !oneDecimal(w) || (v.n === 100 && v.d === 1)) return null
    const change = ratSub(v, rat(100))
    const off = over100(q * (100 + p))
    return {
      question: TWICE[c]!(p, q) + NO_SIGN,
      answer: v,
      pool: [
        { value: 100 + p - q, slip: 'st_added_not_multiplied', why: `The ${q}% is taken from the new, larger amount, so the two percents do not simply combine.` },
        { value: w, slip: 'st_direction_reversed', why: `First up ${p}%, which is $\\times ${dec(over100(100 + p))}$; then down ${q}%, which is $\\times ${dec(over100(100 - q))}$.` },
        { value: 100 + p, slip: 'st_stopped_early', why: `That is after the first change. Now take ${q}% off it.` },
        { value: change.n < 0 ? rat(-change.n, change.d) : change, slip: 'st_other_question', why: 'That is the change. The question asks what percent the final amount is of the first.' },
        { value: 100 - q, slip: 'st_part_left_out', why: `That is only the second change. It starts from ${100 + p}, the amount after the first one.` },
        { value: over100((100 + p) * (100 + q)), slip: 'st_direction_reversed', why: `The second change goes down, so take ${q}% off ${100 + p}. Do not add it.` },
      ],
      solution: [`Start with 100. Up ${p}%: ${100 + p}.`, `${q}% of ${100 + p} is ${sayDec(off)}.`, `$${100 + p} - ${dec(off)} = ${dec(v)}$.`],
    }
  },
})

const RISE: readonly ((A: number, B: number) => string)[] = [
  (A, B) => `The number of members of a chess club went from ${A} to ${B}. What was the percent increase?`,
  (A, B) => `A plant grew from ${A} millimeters to ${B} millimeters. By what percent did its height increase?`,
  (A, B) => `A bakery sold ${A} loaves in May and ${B} loaves in June. What was the percent increase from May to June?`,
]

const change = mathTemplate({
  id: 'st.pc-change',
  version: 1,
  title: 'Percent increase',
  level: 2,
  show: percent,
  space: {
    A: [20, 24, 25, 30, 40, 48, 50, 60, 64, 75, 80, 90, 96, 120, 125, 150, 160, 180, 200, 240, 250, 300, 320, 400, 500],
    p: [5, 10, 12, 15, 16, 20, 25, 30, 35, 40, 45, 50, 60, 75, 80, 120, 125, 140, 150],
    c: range(0, 2),
  },
  first: { A: 80, p: 25, c: 0 },
  build: ({ A, p, c }) => {
    const B = (A * (100 + p)) / 100
    if (!Number.isInteger(B)) return null
    return {
      question: RISE[c]!(A, B) + NO_SIGN,
      answer: p,
      pool: [
        { value: rat(100 * (B - A), B), slip: 'st_percent_base', why: `Compare the change with where it started, ${A}, not with ${B}.` },
        { value: 100 + p, slip: 'st_percent_base', why: `${B} is ${100 + p}% of ${A}. The increase is the part above 100%.` },
        { value: B - A, slip: 'st_percent_as_amount', why: `That is the change itself. Divide it by ${A}.` },
        ...(p < 100 ? [{ value: over100(p), slip: 'st_percent_as_amount', why: 'That is the decimal. Multiply by 100 for the percent.' }] : []),
        { value: rat(100 * A, B), slip: 'st_percent_base', why: `That is ${A} as a percent of ${B}. The question is about the change, ${B - A}, as a percent of ${A}.` },
      ],
      solution: [`Change: $${B} - ${A} = ${B - A}$.`, `$${B - A} \\div ${A} = ${dec(over100(p))}$, so ${p}%.`],
    }
  },
})

const factor = mathTemplate({
  id: 'st.pc-factor',
  version: 1,
  title: 'Percent greater, as a multiplier',
  level: 3,
  formats: ['mc'],
  space: { p: range(105, 395, 5), L: [['a', 'b'], ['m', 'n'], ['p', 'q'], ['x', 'y'], ['r', 's']] },
  first: { p: 250, L: ['p', 'q'] },
  build: ({ p, L }) => {
    if (p % 100 === 0) return null
    const [a, b] = L as [string, string]
    const times = (v: Num) => `$${a} = ${dec(v)}${b}$`
    const whole = ratAdd(rat(1), over100(p))
    return {
      question: `The positive number $${a}$ is ${p}% greater than the positive number $${b}$. Which equation shows the relationship between $${a}$ and $${b}$?`,
      answer: times(whole),
      pool: [
        { value: times(over100(p)), slip: 'st_growth_factor', why: `That says $${a}$ is ${p}% of $${b}$. “Greater than” adds the $${b}$ itself: 100% + ${p}%.` },
        { value: times(ratAdd(rat(1), rat(p, 1000))), slip: 'st_percent_as_amount', why: `${p}% is ${dec(over100(p))}, not ${dec(rat(p, 1000))}.` },
        { value: times(toRat(100 + p)), slip: 'st_percent_as_amount', why: `${100 + p}% as a multiplier is ${dec(whole)}.` },
      ],
      solution: [`${p}% of $${b}$ is $${dec(over100(p))}${b}$.`, `$${a} = ${b} + ${dec(over100(p))}${b} = ${dec(whole)}${b}$.`],
    }
  },
})

export default defineSatItems({ skill: 'psda.percentages', templates: [part, reverse, change, twice, factor].map(finish) })
