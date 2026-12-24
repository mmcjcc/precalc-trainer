import { defineSatItems } from '../../define'
import { coef, gcd, isWhole, mathTemplate, money, num, paren, point, range, rat, ratToNumber, say, terms, toRat, type Num } from '../../math/kit'
import type { XY } from '@/shared/plot'
import { gridPoints, over, plane, plus, quotient, spoken, times } from './algebra.helpers'
import { finish } from './data.helpers'

const solve = mathTemplate({
  id: 'st.sy-solve',
  version: 1,
  title: 'Solve by adding the equations',
  level: 1,
  whole: true,
  space: { a: range(1, 8), b: range(1, 7), c: range(1, 8), x: [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8], y: [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8] },
  first: { a: 1, b: 6, c: 2, x: -3, y: 8 },
  build: ({ a, b, c, x, y }) => {
    if (x === y) return null
    const [e, f] = [a * x + b * y, c * x - b * y]
    const both = coef(a + c, 'x')
    return {
      question: `The solution of the system $${terms([a, 'x'], [b, 'y'])} = ${e}$ and $${terms([c, 'x'], [-b, 'y'])} = ${f}$ is $(x, y)$. What is the value of $x$?`,
      answer: x,
      pool: [
        { value: y, slip: 'st_other_question', why: 'That is $y$. The question asks for $x$.' },
        { value: rat(e - f, a + c), slip: 'st_wrong_operation', why: `Adding the left sides means adding the right sides too: $${e} + ${paren(f)} = ${e + f}$.` },
        { value: e + f, slip: 'st_stopped_early', why: `That is $${both}$. Divide by ${a + c}.` },
        { value: e + f - (a + c), slip: 'st_wrong_operation', why: `$${both}$ is ${a + c} times $x$, so undo it by dividing by ${a + c}, not by subtracting ${a + c}.` },
      ],
      solution: [`Add the equations: the $y$-terms cancel and $${both} = ${e + f}$.`, `Divide: $x = ${x}$.`],
    }
  },
})

const sum = mathTemplate({
  id: 'st.sy-sum',
  version: 1,
  title: 'The value of x + y',
  level: 2,
  space: { a: range(2, 9), b: range(1, 8), x: range(-5, 12), y: range(-5, 12) },
  first: { a: 8, b: 2, x: 1, y: 2 },
  build: ({ a, b, x, y }) => {
    if (a === b || x === y || x * y === 0 || x + y === 0) return null
    const [e, f, k] = [a * x + b * y, b * x + a * y, a + b]
    const added = `${k}x + ${k}y`
    return {
      question: `The solution of the system $${terms([a, 'x'], [b, 'y'])} = ${e}$ and $${terms([b, 'x'], [a, 'y'])} = ${f}$ is $(x, y)$. What is the value of $x + y$?`,
      answer: x + y,
      pool: [
        { value: e + f, slip: 'st_stopped_early', why: `That is $${added}$. Divide by ${k}.` },
        { value: x, slip: 'st_other_question', why: 'That is $x$ alone. The question asks for $x + y$.' },
        { value: x - y, slip: 'st_wrong_operation', why: `Subtracting the equations${Math.abs(a - b) > 1 ? ' and dividing' : ''} leads to $x - y$. Add them instead, then divide by ${k}.` },
        { value: k, slip: 'st_stopped_early', why: `That is the number in front of $x + y$ once the equations are added: $${k}(x + y) = ${e + f}$. Divide by it.` },
        ...((e + f) % 2 === 0 ? [{ value: (e + f) / 2, slip: 'st_wrong_operation', why: `Adding two equations does not call for dividing by 2. The sum is $${added}$, so divide by ${k}.` }] : []),
      ],
      solution: [`Add the equations: $${added} = ${e + f}$.`, `Divide by ${k}: $x + y = ${x + y}$. No need to find $x$ and $y$.`],
    }
  },
})

const STORIES: readonly { start: (N: number) => string; dear: string; cheap: string; total: string }[] = [
  { start: (N) => `A theater sold ${N} tickets`, dear: 'adult tickets', cheap: 'child tickets', total: 'ticket sales came to' },
  { start: (N) => `A farm stand sold ${N} baskets`, dear: 'large baskets', cheap: 'small baskets', total: 'the sales came to' },
  { start: (N) => `A club bought ${N} shirts`, dear: 'long-sleeve shirts', cheap: 'T-shirts', total: 'the bill was' },
  { start: (N) => `A store rented ${N} bikes`, dear: 'electric bikes', cheap: 'standard bikes', total: 'the rentals brought in' },
]

const story = mathTemplate({
  id: 'st.sy-story',
  version: 1,
  title: 'Two kinds, two totals',
  level: 2,
  whole: true,
  space: { A: range(7, 25), B: range(3, 15), x: range(8, 60), y: range(10, 80), c: range(0, 3) },
  first: { A: 23, B: 12, x: 23, y: 17, c: 2 },
  build: ({ A, B, x, y, c }) => {
    const [N, R] = [x + y, A * x + B * y]
    if (A - B < 3 || x === y || N % 10 !== 0) return null
    const { start, dear, cheap, total } = STORIES[c]!
    const gap = R - B * N
    return {
      question: `${start(N)}: ${dear} at ${money(A)} each and ${cheap} at ${money(B)} each. In all, ${total} ${money(R)}. How many of them were ${dear}?`,
      answer: x,
      pool: [
        { value: y, slip: 'st_other_question', why: `That is the number of ${cheap}. The question asks for the ${dear}.` },
        { value: N / 2, slip: 'st_equal_parts', why: `An even split would come to ${money((N / 2) * (A + B))}, not ${money(R)}.` },
        { value: rat(gap, A), slip: 'st_wrong_operation', why: `Trading one kind for the other changes the total by $${A} - ${B} = ${A - B}$, so divide by ${A - B}.` },
        { value: gap, slip: 'st_stopped_early', why: `That is how many dollars are missing if all ${N} are ${cheap}. Divide it by the ${money(A - B)} that each trade adds.` },
        { value: A - B, slip: 'st_stopped_early', why: `That is how many dollars one trade adds. Divide the missing ${money(gap)} by it.` },
      ],
      solution: [
        `With $x$ ${dear} and $y$ ${cheap}: $x + y = ${N}$ and $${A}x + ${B}y = ${R}$.`,
        `If all ${N} were ${cheap}: $${B} \\cdot ${N} = ${B * N}$, which is ${gap} too little.`,
        `$${gap} \\div ${A - B} = ${x}$.`,
      ],
    }
  },
})

const noSolution = mathTemplate({
  id: 'st.sy-nosol',
  version: 1,
  title: 'A system with no solution',
  level: 3,
  space: { a: [-9, -8, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 8, 9], b: range(2, 8), d: range(2, 12), c: [4, 7, 10], e: [5, 9, 11] },
  first: { a: 2, b: 4, d: 7, c: 10, e: 5 },
  build: ({ a, b, d, c, e }) => {
    // c·d = e·b would make it one line, with infinitely many solutions.
    if (b === d || c * d === e * b || (gcd(b, d) === 1 && b > 5)) return null
    const k = rat(a * d, b)
    return {
      question: `In the system $${terms([a, 'x'], [b, 'y'])} = ${c}$ and $kx + ${d}y = ${e}$, $k$ is a constant. The system has no solution. What is the value of $k$?`,
      answer: k,
      pool: [
        { value: rat(-a * d, b), slip: 'st_sign_lost', why: `The lines need the same slope, sign included: $${num(rat(-a, b))}$ for both.` },
        { value: a + d - b, slip: 'st_added_not_multiplied', why: `${b} becomes ${d} by multiplying by $${num(rat(d, b))}$, not by ${d > b ? 'adding' : 'subtracting'} ${Math.abs(d - b)}. Do the same to ${say(a)}.` },
        { value: rat(a * b, d), slip: 'st_ratio_inverted', why: `The scale from the first equation to the second is $${quotient(d, b)}$, not $${quotient(b, d)}$.` },
      ],
      solution: [
        'No solution: the lines are parallel, so the $x$- and $y$-coefficients keep one ratio.',
        `$\\frac{k}{${a}} = ${quotient(d, b)}$.`,
        `$k = ${num(k)}$. The constants do not keep the ratio, so the lines are different.`,
      ],
    }
  },
})

const graph = mathTemplate({
  id: 'st.sy-graph',
  version: 1,
  title: 'The solution on a graph',
  level: 1,
  formats: ['mc'],
  space: { m1: [1, 2, -1, -2, rat(1, 2)], m2: [-3, -1, -2, 1, rat(-1, 2), 3], x0: [-5, -4, -3, -2, 2, 3, 4, 5], y0: [-5, -4, -3, -2, 2, 3, 4, 5] },
  first: { m1: 1, m2: rat(-1, 2), x0: -4, y0: -5 },
  build: ({ m1, m2, x0, y0 }) => {
    const starts = [m1, m2].map((m) => plus(y0, times(m, -x0)))
    const [b1, b2] = [starts[0]!, starts[1]!]
    if (ratToNumber(toRat(m1)) === ratToNumber(toRat(m2)) || Math.abs(x0) === Math.abs(y0)) return null
    if (starts.some((b) => !isWhole(b) || Math.abs(b.n) > 8) || b1.n === 0) return null
    /** Where the line meets the y-axis and one more grid point, in order from left to right, and never the crossing. */
    const two = (m: Num, b: Num) => {
      const points: XY[] = gridPoints(m, b).filter(([x]) => x !== x0).slice(0, 2)
      return points.sort((p, q) => p[0] - q[0]).map(spoken).join(' and ')
    }
    const at = `$${point(x0, y0)}$`
    return {
      question: 'The graphs of the two equations in a system are shown in the $xy$-plane. What is the solution $(x, y)$ of the system?',
      stimulus: plane(`The coordinate plane with x and y from −8 to 8, and two straight lines that cross. The solid line passes through ${two(m1, b1)}. The dashed line passes through ${two(m2, b2)}.`, [
        { kind: 'line', through: [0, b1.n], slope: ratToNumber(toRat(m1)), color: 'navy' },
        { kind: 'line', through: [0, b2.n], slope: ratToNumber(toRat(m2)), color: 'coral', dashed: true },
      ]),
      answer: at,
      pool: [
        { value: `$${point(y0, x0)}$`, slip: 'gf_swapped_coordinates', why: 'The first number is the $x$-coordinate: how far left or right.' },
        { value: `$${point(0, b1)}$`, slip: 'st_wrong_point', why: 'That is where one line crosses the $y$-axis. The solution is where the two lines cross each other.' },
        { value: `$${point(-x0, y0)}$`, slip: 'st_wrong_point', why: `The lines cross to the ${x0 > 0 ? 'right' : 'left'} of the $y$-axis, so $x$ is ${x0 > 0 ? 'positive' : 'negative'}.` },
      ],
      solution: ['The solution is the point on both lines.', `They cross at ${at}.`],
    }
  },
})

const crossing = mathTemplate({
  id: 'st.sy-point',
  version: 1,
  title: 'A constant from the crossing point',
  level: 3,
  whole: true,
  space: { m: [-5, -4, -3, -2, 2, 3, 4, 5], A: range(2, 8), B: [-5, -4, -3, -2, 2, 3, 4, 5], p: [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6], y: range(-9, 9) },
  first: { m: 2, A: 6, B: 4, p: 3, y: -9 },
  build: ({ m, A, B, p, y }) => {
    const [C, k] = [A * p + B * y, y - m * p]
    if (y === 0 || k === 0 || C === 0 || A === -m * B) return null
    return {
      question: `In the $xy$-plane, the lines $y = ${coef(m, 'x')} + k$ and $${terms([A, 'x'], [B, 'y'])} = ${C}$ meet at a point with $x$-coordinate ${say(p)}, where $k$ is a constant. What is the value of $k$?`,
      answer: k,
      pool: [
        { value: y, slip: 'st_other_question', why: 'That is the $y$-coordinate of the point. Put the point into the first line to get $k$.' },
        { value: y + m * p, slip: 'term_across_sign', why: `$${y} = ${m * p} + k$, so ${m * p < 0 ? 'add' : 'subtract'} ${Math.abs(m * p)}.` },
        { value: plus(over(C, B), -m * p), slip: 'st_part_left_out', why: `At $x = ${p}$ the term $${coef(A, 'x')}$ is ${say(A * p)}, not 0. Use it to find $y$.` },
        { value: -k, slip: 'st_sign_lost', why: `$k$ is $${y} - ${paren(m * p)}$, in that order.` },
        { value: B * y - m * p, slip: 'st_stopped_early', why: `You used ${say(B * y)} for $y$, but that is $${coef(B, 'y')}$. Divide by ${say(B)} first.` },
      ],
      solution: [
        `Second line at $x = ${p}$: $${A * p} ${B > 0 ? '+' : '-'} ${coef(Math.abs(B), 'y')} = ${C}$, so $y = ${y}$.`,
        `First line: $${y} = ${m} \\cdot ${paren(p)} + k$.`,
        `$k = ${y} - ${paren(m * p)} = ${k}$.`,
      ],
    }
  },
})

export default defineSatItems({ skill: 'alg.systems-linear', templates: [solve, graph, sum, story, noSolution, crossing].map(finish) })
