import { defineSatItems } from '../../define'
import { M, coef, lin, mathTemplate, money, paren, range, rat, say } from '../../math/kit'
import { finish } from './data.helpers'

/** 6x + 12 with a bracket in front: 6(x + 2). */
const sign = (v: number) => (v > 0 ? '+' : '-')

const solve = mathTemplate({
  id: 'st.le1-solve',
  version: 1,
  title: 'Solve a linear equation',
  level: 1,
  whole: true,
  space: { a: range(2, 9), b: [-9, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9], c: range(1, 7), x: [-9, -8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9] },
  first: { a: 6, b: 2, c: 4, x: -5 },
  build: ({ a, b, c, x }) => {
    const d = a * (x + b) - c * x
    if (a <= c || d === 0) return null
    const [left, right, constant] = [a - c, d - a * b, Math.abs(a * b)]
    return {
      question: `What value of $x$ makes $${a}(${lin(1, b)}) = ${lin(c, d)}$ true?`,
      answer: x,
      pool: [
        { value: rat(d - b, a - c), slip: 'partial_distribute', why: `The ${a} multiplies both terms in the parentheses, so $${a} \\cdot ${paren(b)} = ${a * b}$ belongs in the equation, not ${say(b)}.` },
        { value: rat(d - a * b, a + c), slip: 'term_across_sign', why: `Subtract $${coef(c, 'x')}$ from both sides: $${coef(a, 'x')} - ${coef(c, 'x')}$, not $${coef(a, 'x')} + ${coef(c, 'x')}$.` },
        { value: d - a * b, slip: 'st_stopped_early', why: `That is where $${coef(a - c, 'x')}$ ends up. Divide by ${a - c} to get $x$.` },
        // Added to the reference: the answer was never the smallest or the largest.
        { value: -x, slip: 'st_sign_lost', why: `The sign got lost on the way: $${coef(left, 'x')} = ${right}$, so $x$ is ${x > 0 ? 'positive' : 'negative'}.` },
        { value: rat(d + a * b, left), slip: 'term_across_sign', why: `Distributing puts ${say(a * b)} on the left. ${b > 0 ? `Subtract ${constant} from` : `Add ${constant} to`} both sides: $${d} ${b > 0 ? '-' : '+'} ${constant} = ${right}$.` },
        ...(left > 1 ? [{ value: right - left, slip: 'st_wrong_operation', why: `$${coef(left, 'x')}$ means ${left} times $x$, so undo it by dividing by ${left}, not by subtracting ${left}.` }] : []),
      ],
      solution: [`Distribute: $${lin(a, a * b)} = ${lin(c, d)}$.`, `Collect: $${coef(a - c, 'x')} = ${d - a * b}$.`, `Divide: $x = ${x}$.`],
    }
  },
})

const expression = mathTemplate({
  id: 'st.le1-expr',
  version: 1,
  title: 'The value of an expression',
  level: 2,
  space: { p: range(2, 8), q: [-11, -8, -7, -5, -3, 3, 4, 5, 7, 9, 11], u: range(3, 23), m: range(2, 5), n: [-9, -7, -4, -2, 1, 3, 5, 6, 8] },
  first: { p: 7, q: 9, u: 14, m: 5, n: 3 },
  build: ({ p, q, u, m, n }) => {
    // u is the value of px; x itself may be a fraction.
    const r = u + q
    if (r <= 0) return null
    return {
      question: `If $${lin(p, q)} = ${r}$, what is the value of $${lin(m * p, n)}$?`,
      answer: m * u + n,
      pool: [
        { value: rat(u, p), slip: 'st_other_question', why: `That is $x$. The question asks for $${lin(m * p, n)}$.` },
        { value: m * u, slip: 'st_stopped_early', why: `That is $${coef(m * p, 'x')}$. The ${say(n)} still has to be included.` },
        { value: m * r + n, slip: 'op_on_one_term', why: `Multiplying by ${m} has to reach the ${say(q)} as well: take it away before you scale.` },
        // Added to the reference: the answer was the third choice half of the time.
        { value: u + n, slip: 'st_other_question', why: `That is $${lin(p, n)}$. The question has $${coef(m * p, 'x')}$, so multiply ${u} by ${m} first.` },
        { value: m * u - n, slip: 'st_sign_lost', why: `$${coef(m * p, 'x')}$ is ${m * u}. The question then ${n > 0 ? `adds ${n}` : `subtracts ${-n}`}.` },
        { value: m * (u + n), slip: 'st_wrong_operation', why: `Only $${coef(p, 'x')}$ is multiplied by ${m}. The ${say(n)} stands in the question as it is.` },
        { value: m * (r + q) + n, slip: 'term_across_sign', why: `$${coef(p, 'x')}$ is $${r} ${q > 0 ? '-' : '+'} ${Math.abs(q)} = ${u}$: ${q > 0 ? `subtract ${q} from` : `add ${-q} to`} both sides.` },
      ],
      solution: [`Isolate the $x$-term: $${coef(p, 'x')} = ${u}$.`, `Multiply by ${m}: $${coef(m * p, 'x')} = ${m * u}$.`, `Include ${say(n)}: ${say(m * u + n)}.`],
    }
  },
})

const FEES: readonly ((fee: string, rate: string, total: string) => string)[] = [
  (F, R, T) => `A kayak shop charges a flat fee of ${F} plus ${R} for each hour. A rental cost ${T} in all. How many hours did it last?`,
  (F, R, T) => `A party room costs ${F} to reserve and ${R} for each guest. One party cost ${T}. How many guests came?`,
  (F, R, T) => `A print shop charges a setup fee of ${F} and ${R} for each poster. An order cost ${T}. How many posters were in it?`,
  (F, R, T) => `A climbing gym charges ${F} to join and ${R} for each visit. A member has paid ${T} so far. How many visits has the member made?`,
  (F, R, T) => `A van rental costs ${F} plus ${R} for each day. A family paid ${T}. For how many days did they rent the van?`,
  (F, R, T) => `A pottery studio charges ${F} for clay and ${R} for each class. A student paid ${T}. How many classes did the student take?`,
]

const story = mathTemplate({
  id: 'st.le1-story',
  version: 1,
  title: 'Fixed fee plus a rate',
  level: 1,
  whole: true,
  space: { c: range(0, 5), F: range(12, 96, 4), R: range(4, 30), n: range(3, 12) },
  first: { c: 3, F: 16, R: 8, n: 8 },
  build: ({ c, F, R, n }) => {
    // Two amounts with the same number could not be told apart in the explanations.
    if (F === R) return null
    const T = F + R * n
    const [fee, rate, total] = [money(F), money(R), money(T)]
    const twice = Math.floor((T - 2 * F) / R)
    /** The same mistake when the division leaves a remainder: she rounds, because the answer has to be a whole number. */
    const rounded = (top: number, bottom: number, slip: string, why: string) =>
      top % bottom === 0 ? [] : [{ value: Math.floor(top / bottom), slip, why: `You divided ${money(top)} by ${money(bottom)} and rounded down. ${why}` }]
    return {
      question: FEES[c]!(fee, rate, total),
      answer: n,
      pool: [
        { value: rat(T, R), slip: 'st_fixed_and_rate', why: `The ${fee} is paid once, before any of the ${rate} charges. Take it off first.` },
        { value: rat(T + F, R), slip: 'term_across_sign', why: `The ${fee} is already inside the ${total}, so subtract it; do not add it again.` },
        { value: T - F, slip: 'st_stopped_early', why: `That is the money left for the ${rate} charges. Divide it by ${R}.` },
        { value: n - 1, slip: 'st_fixed_and_rate', why: `You took one ${rate} charge away together with the ${fee}. Take away only the ${fee}.` },
        { value: rat(T, F + R), slip: 'st_fixed_and_rate', why: `The ${fee} is paid once, so it is not part of the charge that repeats.` },
        // Added to the reference: too few of its values were whole, so the answer was mostly the second choice.
        ...rounded(T, R, 'st_fixed_and_rate', `Take the ${fee} off first: it is paid once.`),
        ...rounded(T + F, R, 'term_across_sign', `The ${fee} is already inside the ${total}, so subtract it.`),
        ...rounded(T, F + R, 'st_fixed_and_rate', `The ${fee} is paid once; only the ${rate} repeats.`),
        ...(twice > 0 ? [{ value: twice, slip: 'st_fixed_and_rate', why: `You took the ${fee} off twice. It is paid once.` }] : []),
      ],
      solution: [`Write the total: $${R}n + ${F} = ${T}$.`, `Subtract the fixed part: $${R}n = ${T - F}$.`, `Divide: $n = ${n}$.`],
    }
  },
})

const noSolution = mathTemplate({
  id: 'st.le1-nosol',
  version: 1,
  title: 'No solution',
  level: 3,
  space: { a: range(2, 8), c: range(2, 7), d: [-7, -5, -4, -3, -2, 2, 3, 4, 5, 7], e: range(1, 9), f: [-9, -6, -1, 1, 6, 9] },
  first: { a: 2, c: 3, d: -3, e: 3, f: 6 },
  build: ({ a, c, d, e, f }) => {
    // f = ad would leave every x a solution; ac = e would leave no x at all.
    if (f === a * d || a * c === e) return null
    const k = a * c - e
    const ex = coef(e, 'x')
    return {
      question: `In the equation $${a}(${lin(c, d)}) - ${ex} = kx ${sign(f)} ${Math.abs(f)}$, $k$ is a constant. The equation has no solution. What is the value of $k$?`,
      answer: k,
      pool: [
        { value: a * c + e, slip: 'term_across_sign', why: `The $${ex}$ is subtracted, so the $x$-terms on the left combine to $${coef(k, 'x')}$.` },
        { value: a * c, slip: 'st_part_left_out', why: `The $- ${ex}$ also belongs to the $x$-terms on the left.` },
        { value: c - e, slip: 'partial_distribute', why: `The ${a} multiplies $${coef(c, 'x')}$ too: $${a} \\cdot ${c} = ${a * c}$.` },
        { value: a + c - e, slip: 'st_added_not_multiplied', why: `Distributing multiplies: $${a} \\cdot ${coef(c, 'x')}$ is $${coef(a * c, 'x')}$, not $${coef(a + c, 'x')}$.` },
        { value: -k, slip: 'st_sign_lost', why: `The left side has $${coef(a * c, 'x')} - ${ex}$, in that order.` },
      ],
      solution: [
        `Simplify the left side: $${lin(k, a * d)}$.`,
        'No solution means equal $x$-coefficients and different constants.',
        `So $k = ${k}$, and $${a * d} \\ne ${f}$.`,
      ],
    }
  },
})

const MEET: readonly ((A: number, B: number, p: number, q: number) => string)[] = [
  (A, B, p, q) =>
    `Tank A holds ${A} liters and drains at ${p} liters per minute. Tank B holds ${B} liters and fills at ${q} liters per minute. After how many minutes do the tanks hold the same amount?`,
  (A, B, p, q) =>
    `The sand in one container is ${A} millimeters deep and drops ${p} millimeters each minute. The sand in a second container is ${B} millimeters deep and rises ${q} millimeters each minute. After how many minutes is the sand equally deep in both?`,
  (A, B, p, q) =>
    `One oven is at ${A} degrees and cools ${p} degrees each minute. Another is at ${B} degrees and warms ${q} degrees each minute. After how many minutes are the ovens at the same temperature?`,
]

const meet = mathTemplate({
  id: 'st.le1-meet',
  version: 1,
  title: 'When are the two equal?',
  level: 2,
  whole: true,
  space: { B: range(20, 120, 10), t: range(4, 15), p: range(2, 12), q: range(2, 12), c: range(0, 2) },
  first: { B: 70, t: 5, p: 6, q: 2, c: 2 },
  build: ({ B, t, p, q, c }) => {
    const A = B + (p + q) * t
    if (p <= q || A - p * t <= 0) return null
    return {
      question: MEET[c]!(A, B, p, q),
      answer: t,
      pool: [
        { value: rat(A - B, p - q), slip: 'st_wrong_operation', why: `One goes down while the other goes up, so the gap closes by $${p} + ${q} = ${p + q}$ each time.` },
        { value: rat(A + B, p + q), slip: 'st_wrong_operation', why: `The gap to close is $${A} - ${B} = ${A - B}$, not the sum of the two starting values.` },
        { value: A - p * t, slip: 'st_other_question', why: 'That is the amount they share at that moment. The question asks for the time.' },
        { value: p + q, slip: 'st_stopped_early', why: `That is how much of the gap closes each time. Divide the gap, ${A - B}, by it.` },
        { value: t - 1, slip: 'st_step_count', why: `After ${t - 1} minutes they are still ${p + q} apart, so one more is needed.` },
        { value: p - q, slip: 'st_other_question', why: 'That is how much faster one changes than the other. The question asks for the time.' },
        { value: rat(A - B, 2 * p), slip: 'st_equal_parts', why: `They do not meet halfway: one changes by ${p} and the other by ${q} each time.` },
      ],
      solution: [`Set them equal: $${A} - ${p}t = ${B} + ${q}t$.`, `Collect: $${A - B} = ${p + q}t$.`, `Divide: $t = ${t}$.`],
    }
  },
})

const always = mathTemplate({
  id: 'st.le1-always',
  version: 1,
  title: 'True for every value of x',
  level: 3,
  whole: true,
  space: { a: range(2, 9), k: [-9, -8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], e: range(1, 12), b: [-9, -7, -5, -4, -3, -2, 2, 3, 4, 5, 7, 9] },
  first: { a: 3, k: 4, e: 2, b: 5 },
  build: ({ a, k, e, b }) => {
    const c = a * k - e
    if (c === 0) return null
    const ex = coef(e, 'x')
    return {
      question: `In the equation $${a}(kx ${sign(b)} ${Math.abs(b)}) - ${ex} = ${lin(c, a * b)}$, $k$ is a constant. The equation is true for every value of $x$. What is the value of $k$?`,
      answer: k,
      pool: [
        { value: c + e, slip: 'st_stopped_early', why: `That is $${a}k$, the whole $x$-coefficient after distributing. Divide by ${a}.` },
        { value: rat(c - e, a), slip: 'term_across_sign', why: `$${a}k - ${e} = ${c}$, so add ${e} to both sides.` },
        { value: c + e - a, slip: 'partial_distribute', why: `The ${a} multiplies $kx$, so the coefficient is $${a}k$, not $${a} + k$.` },
        { value: rat(c, a), slip: 'st_part_left_out', why: `The $- ${ex}$ on the left counts too.` },
        { value: -k, slip: 'st_sign_lost', why: `$${a}k = ${c + e}$, so $k$ has the same sign as ${say(c + e)}.` },
        // Added to the reference: the answer was never the smallest.
        { value: c, slip: 'st_stopped_early', why: `That is the whole $x$-coefficient on the right. On the left it is $${a}k - ${e}$: set the two equal and solve for $k$.` },
      ],
      solution: [
        `Left side: $(${a}k - ${e})x ${sign(b)} ${Math.abs(a * b)}$.`,
        `True for every $x$ means the $x$-coefficients match: $${a}k - ${e} = ${c}$.`,
        `$${a}k = ${c + e}$, so ${M(`k = ${k}`)}.`,
      ],
    }
  },
})

export default defineSatItems({ skill: 'alg.linear-eq-1v', templates: [solve, story, expression, meet, noSolution, always].map(finish) })
