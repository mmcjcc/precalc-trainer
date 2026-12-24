import { defineSatItems } from '../../define'
import { coef, gcd, lin, mathTemplate, num, paren, quad, range, rat, say, terms } from '../../math/kit'
import { factorAt, sum } from './advanced.helpers'
import { finish } from './data.helpers'

const upTo = (n: number) => range(-n, n).filter((v) => v !== 0)
/** x^2 - (r + s)x + rs, the quadratic with the solutions r and s. */
const withRoots = (r: number, s: number) => quad(1, -(r + s), r * s)

const byFactoring = mathTemplate({
  id: 'st.ne-factor',
  version: 1,
  title: 'A quadratic that factors',
  level: 1,
  space: { r: range(1, 15), s: range(-15, -1) },
  first: { r: 3, s: -6 },
  build: ({ r, s }) => {
    if (r === -s) return null
    const [b, c] = [-(r + s), r * s]
    return {
      question: `What is the positive solution of $${withRoots(r, s)} = 0$?`,
      answer: r,
      pool: [
        { value: -s, slip: 'poly_zero_sign_reversed', why: `$x + ${-s} = 0$ gives $x = ${s}$. A solution has the opposite sign to the number in its factor.` },
        { value: s, slip: 'st_other_question', why: 'That one is a solution, but it is negative.' },
        { value: r + s, slip: 'st_other_question', why: 'That is the sum of the two solutions. Each one is found from its own factor.' },
        { value: -c, slip: 'st_other_question', why: `The two solutions multiply to ${say(c)}. Neither of them is ${-c}.` },
        // Added to the reference: the answer was never the smallest.
        { value: r - s, slip: 'st_other_question', why: 'That is how far apart the two solutions are. The question asks for the positive one alone.' },
      ],
      solution: [
        `Two numbers with product ${say(c)} and sum ${say(b)}: ${say(-r)} and ${say(-s)}.`,
        `$${factorAt(r)}${factorAt(s)} = 0$.`,
        `$x = ${r}$ or $x = ${s}$; the positive one is ${r}.`,
      ],
    }
  },
})

const byFormula = mathTemplate({
  id: 'st.ne-formula',
  version: 1,
  title: 'A solution with a square root',
  level: 2,
  formats: ['mc'],
  space: { h: upTo(9), k: [2, 3, 5, 6, 7, 10, 11, 13, 14, 15, 17, 19, 21] },
  first: { h: -5, k: 19 },
  build: ({ h, k }) => {
    const [b, c, w] = [-2 * h, h * h - k, 2 * h * h - k]
    if (c === 0 || w <= 0) return null
    const root = (a: number, under: number) => `$${a} + \\sqrt{${under}}$`
    const whole = Math.round(Math.sqrt(w))
    return {
      question: `Which of these is a solution of $${quad(1, b, c)} = 0$?`,
      answer: root(h, k),
      pool: [
        { value: root(-h, k), slip: 'st_sign_lost', why: `The formula starts with $-b$, and $b$ is ${say(b)}. So the first part is ${say(h)}.` },
        { value: root(2 * h, k), slip: 'cx_half_formula', why: `The 2 underneath divides $-b$ as well: $${-b}/2 = ${h}$.` },
        { value: whole * whole === w ? `$${h + whole}$` : root(h, w), slip: 'st_sign_lost', why: `Under the root it is $b^2 - 4ac$. Here $-4ac$ is $-4 \\cdot ${paren(c)} = ${-4 * c}$.` },
      ],
      solution: [`Move the constant: $${terms([1, 'x^2'], [b, 'x'])} = ${-c}$.`, `Complete the square: $${factorAt(h)}^2 = ${-c} + ${h * h} = ${k}$.`, `$x = ${h} \\pm \\sqrt{${k}}$.`],
    }
  },
})

const oneSolution = mathTemplate({
  id: 'st.ne-disc',
  version: 1,
  title: 'Exactly one real solution',
  level: 3,
  space: { a: [1, 2, 3, 4, 5, 8, 9], b: range(-30, 30).filter((v) => Math.abs(v) > 2) },
  first: { a: 2, b: -18 },
  build: ({ a, b }) => {
    const c = rat(b * b, 4 * a)
    if (![1, 2, 4].includes(c.d) || (a === 1 && Math.abs(b) === 4)) return null
    const last = `$c = \\frac{${b * b}}{${4 * a}}${gcd(b * b, 4 * a) === 1 ? '' : ` = ${num(c)}`}$.`
    return {
      question: `The equation $${terms([a, 'x^2'], [b, 'x'])} + c = 0$ has exactly one real solution, where $c$ is a constant. What is the value of $c$?`,
      answer: c,
      because: last,
      pool: [
        { value: rat(b * b, a), slip: 'st_quadratic_parts', why: `The discriminant is $b^2 - 4ac$. The 4 divides too: $${b * b}/(4 \\cdot ${a})$.` },
        { value: rat(-b, 2 * a), slip: 'st_other_question', why: 'That is the one solution $x$. The question asks for the constant $c$.' },
        { value: rat(-c.n, c.d), slip: 'st_sign_lost', why: '$b^2 - 4ac = 0$ gives $4ac = b^2$, which is positive.' },
        { value: rat(Math.abs(b), 4 * a), slip: 'st_quadratic_parts', why: `Square $b$: $${paren(b)}^2 = ${b * b}$.` },
        // Added to the reference: the answer was the largest or the second largest every time.
        { value: rat(b * b, 2 * a), slip: 'st_quadratic_parts', why: 'The $2a$ belongs to the bottom of the quadratic formula. In the discriminant the number is 4: $b^2 - 4ac$.' },
        // Added to the reference: the answer was never the smallest.
        ...(a > 1 ? [{ value: b * b, slip: 'st_stopped_early', why: `That is $${4 * a}c$. Divide by ${4 * a} to get $c$.` }] : []),
      ],
      solution: [
        'Exactly one real solution means $b^2 - 4ac = 0$.',
        `$${b * b} - ${4 * a}c = 0$.`,
        'With a graphing calculator: put a slider on $c$ and stop where the parabola just touches the $x$-axis.',
        last,
      ],
    }
  },
})

const lineAndParabola = mathTemplate({
  id: 'st.ne-linquad',
  version: 1,
  title: 'A line and a parabola',
  level: 2,
  space: { r: range(1, 8), s: range(-8, -1), m: upTo(5), d: upTo(9) },
  first: { r: 1, s: -5, m: -3, d: -6 },
  build: ({ r, s, m, d }) => {
    const [b, c] = [m - (r + s), r * s + d]
    if (b === 0 || c === 0 || r === -s) return null
    const [curve, line] = [quad(1, b, c), lin(m, d)]
    return {
      question: `The graphs of $y = ${curve}$ and $y = ${line}$ cross at two points. One of them, $(p, q)$, has $p > 0$. What is the value of $q$?`,
      answer: m * r + d,
      pool: [
        { value: r, slip: 'st_other_question', why: 'That is $p$, the $x$-coordinate. Put it into the line to get $q$.' },
        { value: m * s + d, slip: 'st_other_question', why: `That is the $y$-value at $x = ${s}$. The question wants the point with positive $x$.` },
        { value: m * r, slip: 'st_part_left_out', why: `At $x = ${r}$ the term $${coef(m, 'x')}$ is ${say(m * r)}. The ${say(d)} is still to come.` },
      ],
      solution: [`Set them equal: $${curve} = ${line}$.`, `$${withRoots(r, s)} = 0$, so $x = ${r}$ or $x = ${s}$.`, `At $x = ${r}$: $y = ${sum(m * r, d)} = ${m * r + d}$.`],
    }
  },
})

const squareRoot = mathTemplate({
  id: 'st.ne-radical',
  version: 1,
  title: 'An equation with a square root',
  level: 3,
  space: { c: range(-6, 8), u: range(1, 9), v: range(1, 9) },
  first: { c: -1, u: 4, v: 1 },
  build: ({ c, u, v }) => {
    const [a, r, s] = [u - v, c + u, c - v]
    const b = u * u - a * r
    if (a === 0 || a === 1 || c === 0 || b === 0 || r * s === 0) return null
    const [under, right] = [lin(a, b), lin(1, -c)]
    return {
      question: `What is the solution of $\\sqrt{${under}} = ${right}$?`,
      answer: r,
      pool: [
        { value: s, slip: 'st_extra_root', why: `Check it: at $x = ${s}$ the left side is $\\sqrt{${v * v}} = ${v}$, but the right side is ${say(-v)}.` },
        { value: r + s, slip: 'st_extra_root', why: 'That adds the two numbers from the quadratic. Only one of them makes the first equation true.' },
        { value: rat(c + b, 1 - a), slip: 'op_on_one_term', why: `Squaring has to happen on both sides: $(${right})^2$, not $${right}$.` },
        { value: -s, slip: 'st_sign_lost', why: `$(${right})^2$ has the middle term $${coef(-2 * c, 'x')}$. Check the signs when you factor.` },
        // Added to the reference: the answer was the largest or the second largest nine times in ten.
        { value: u * u, slip: 'st_other_question', why: `That is the value of $${under}$ at the solution. The question asks for $x$ itself.` },
        { value: rat(-b, a), slip: 'st_part_left_out', why: `That makes the left side 0, but the right side, $${right}$, is not 0 there.` },
      ],
      solution: [
        `Square both sides: $${under} = ${quad(1, -2 * c, c * c)}$.`,
        `Collect: $${withRoots(r, s)} = 0$, so $x = ${r}$ or $x = ${s}$.`,
        `Check: $x = ${r}$ gives $\\sqrt{${u * u}} = ${u}$, true. $x = ${s}$ gives $${v} = ${-v}$, false.`,
      ],
    }
  },
})

const absolute = mathTemplate({
  id: 'st.ne-abs',
  version: 1,
  title: 'An absolute value equation',
  level: 2,
  space: { a: range(2, 8), h: upTo(12), w: range(1, 15) },
  first: { a: 7, h: 8, w: 4 },
  build: ({ a, h, w }) => {
    const [inside, c] = [lin(a, -a * h), a * w]
    return {
      question: `What is the sum of the solutions of $|${inside}| = ${c}$?`,
      answer: 2 * h,
      pool: [
        { value: h + w, slip: 'st_part_left_out', why: `That is one solution. The inside can also equal ${say(-c)}.` },
        { value: h - w, slip: 'st_other_question', why: 'That is only one of the two solutions. The question asks for their sum.' },
        { value: 0, slip: 'st_part_left_out', why: `The two solutions are the same distance from ${say(h)}, not from 0.` },
        { value: 2 * w, slip: 'st_other_question', why: 'That is the distance between the solutions. The question asks for their sum.' },
      ],
      solution: [`$${inside} = ${c}$ gives $x = ${h + w}$.`, `$${inside} = ${-c}$ gives $x = ${h - w}$.`, `Sum: $${h + w} + ${paren(h - w)} = ${2 * h}$.`],
    }
  },
})

/** What the formula gives, then its letters: W = u(v + nt). */
const FORMULAS = [
  ['the pay $P$, in dollars, for a job', 'P', 'r', 'b', 'h'],
  ['the cost $C$, in dollars, of a group trip', 'C', 'g', 't', 'm'],
  ['the volume $V$, in liters, in a set of tanks', 'V', 'n', 's', 'k'],
  ['the length $L$, in meters, of a fence', 'L', 'p', 'a', 'w'],
  ['the energy $E$, in joules, used by some lamps', 'E', 'q', 'u', 'z'],
  ['the mass $M$, in grams, of a batch of parts', 'M', 'c', 'f', 'd'],
] as const

const literal = mathTemplate({
  id: 'st.ne-literal',
  version: 1,
  title: 'Solve a formula for one letter',
  level: 2,
  formats: ['mc'],
  space: { i: range(0, 5), n: range(2, 12) },
  first: { i: 1, n: 11 },
  build: ({ i, n }) => {
    const [what, W, u, v, t] = FORMULAS[i]!
    const shared = `\\frac{${W}}{${u}}`
    const right = `$${t} = \\frac{${shared} - ${v}}{${n}}$`
    return {
      question: `The formula $${W} = ${u}(${v} + ${n}${t})$ gives ${what}. All the letters stand for positive numbers. Which equation gives $${t}$ in terms of the other letters?`,
      answer: right,
      pool: [
        // The space in "11 g" is not drawn; it puts the brackets into the plain text, (C - t)/(11g).
        { value: `$${t} = \\frac{${W} - ${v}}{${n} ${u}}$`, slip: 'partial_distribute', why: `$${u}$ multiplies $${v}$ too. Divide by $${u}$ before you subtract $${v}$.` },
        { value: `$${t} = \\frac{${shared} + ${v}}{${n}}$`, slip: 'term_across_sign', why: `$${v}$ is added inside, so subtract it on the way out.` },
        { value: `$${t} = ${n}\\left(${shared} - ${v}\\right)$`, slip: 'st_wrong_operation', why: `$${t}$ is multiplied by ${n}. Undo it by dividing.` },
      ],
      solution: [`Divide by $${u}$: $${shared} = ${v} + ${n}${t}$.`, `Subtract $${v}$: $${shared} - ${v} = ${n}${t}$.`, `Divide by ${n}: ${right}.`],
    }
  },
})

const tangent = mathTemplate({
  id: 'st.ne-tangent',
  version: 1,
  title: 'A horizontal line that touches once',
  level: 3,
  space: { a: [1, 2, 3, 4, -1, -2, -3], h: upTo(8), k: range(-20, 20) },
  first: { a: -1, h: 7, k: 17 },
  build: ({ a, h, k }) => {
    const [b, c] = [-2 * a * h, a * h * h + k]
    if (k === 0 || h === k || c === 0) return null
    const last = `$y = ${k}$ there, so $k = ${k}$.`
    return {
      question: `In the $xy$-plane, the line $y = k$ meets the graph of $y = ${quad(a, b, c)}$ at exactly one point, where $k$ is a constant. What is the value of $k$?`,
      answer: k,
      because: last,
      pool: [
        { value: c, slip: 'st_wrong_point', why: `${say(c)} is the height at $x = 0$. The line through it meets the parabola twice.` },
        { value: h, slip: 'poly_cs_vertex_swapped', why: 'That is the $x$-coordinate of the turning point. The line $y = k$ needs its height.' },
        { value: c + a * h * h, slip: 'st_sign_lost', why: `Put $x = ${h}$ into the equation with its signs: $${sum(a * h * h, b * h, c)}$.` },
      ],
      solution: [
        'A horizontal line meets a parabola exactly once only at the turning point.',
        `$x = -b/(2a) = ${h}$.`,
        'With a graphing calculator: graph the parabola and read its turning point.',
        last,
      ],
    }
  },
})

export default defineSatItems({
  skill: 'adv.nonlinear-equations',
  templates: [byFactoring, byFormula, lineAndParabola, absolute, literal, oneSolution, squareRoot, tangent].map(finish),
})
