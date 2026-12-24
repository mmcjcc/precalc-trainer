import { defineSatItems } from '../../define'
import { M, coef, lin, mathTemplate, money, num, point, range, rat, say, terms, type Num } from '../../math/kit'
import { commas, gridPoints, halfPlane, linBig, plane, spoken } from './algebra.helpers'
import { drawnAs, finish } from './data.helpers'

type Symbol = '<' | '≤' | '>' | '≥'
const TEX: Readonly<Record<Symbol, string>> = { '<': '<', '≤': '\\le', '>': '>', '≥': '\\ge' }
const TURNED: Readonly<Record<Symbol, Symbol>> = { '<': '>', '≤': '≥', '>': '<', '≥': '≤' }

const solve = drawnAs({
  id: 'st.in-solve',
  version: 2,
  title: 'Solve an inequality',
  level: 1,
  formats: ['mc'],
  // The x-term is -bx: with a negative b nothing turns around, about one time in three.
  space: { a: range(-12, 20), b: [...range(2, 9), -3, -4, -5, -6], v: [-8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8], op: ['<', '≤', '>', '≥'] },
  first: { a: -5, b: 5, v: -3, op: '>' },
  build: ({ a, b, v, op }) => {
    const c = a - b * v
    if (a === 0 || c === 0 || (a + c) % b !== 0) return null
    const turns = b > 0
    const [kept, right, wrong] = [TEX[op], TEX[turns ? TURNED[op] : op], TEX[turns ? op : TURNED[op]]]
    const bx = coef(-b, 'x')
    const undo = a > 0 ? `Subtract ${a} from both sides` : `Add ${-a} to both sides`
    return {
      question: `Which inequality gives all solutions of $${terms([a, ''], [-b, 'x'])} ${kept} ${c}$?`,
      answer: `$x ${right} ${v}$`,
      pool: [
        turns
          ? { value: `$x ${wrong} ${v}$`, slip: 'no_sign_flip', why: `You divided by ${say(-b)}. Dividing by a negative turns the symbol around.` }
          : { value: `$x ${wrong} ${v}$`, slip: 'flip_on_positive', why: `You divided by ${-b}, a positive number, so the symbol stays as it is.` },
        { value: `$x ${right} ${num(rat(-(a + c), b))}$`, slip: 'term_across_sign', why: `${undo}: $${c} ${a > 0 ? '-' : '+'} ${Math.abs(a)} = ${c - a}$.` },
        { value: `$x ${right} ${-v}$`, slip: 'st_sign_lost', why: `${say(c - a)} divided by ${say(-b)} is ${say(v)}.` },
      ],
      solution: [`${undo}: $${bx} ${kept} ${c - a}$.`, `Divide by ${say(-b)} and ${turns ? 'turn' : 'keep'} the symbol: $x ${right} ${v}$.`],
    }
  },
}, (built, { a, b, v, op }) => {
  // Each symbol with each boundary, so that neither the odd symbol nor the odd number gives the answer away.
  const turns = b > 0
  const [kept, turned] = [TEX[op], TEX[TURNED[op]]]
  const [symbol, ...numbers] = built.pool
  const number = numbers[Math.abs(a + v) % 2]!
  const both = {
    value: `${number.value}`.replace(` ${turns ? turned : kept} `, ` ${turns ? kept : turned} `),
    slip: number.slip,
    why: `${number.why} ${turns ? 'Dividing by a negative turns the symbol around.' : 'Dividing by a positive keeps the symbol as it is.'}`,
  }
  return { ...built, pool: [symbol!, number, both] }
})

const SPENDING: readonly { price: (fee: string, rate: string) => string; has: (total: string) => string; many: string; one: string; verb: string }[] = [
  { price: (F, R) => `A fair charges ${F} to enter and ${R} for each ride`, has: (T) => `has ${T}`, many: 'rides', one: 'ride', verb: 'go on' },
  { price: (F, R) => `A bowling alley charges ${F} for a lane and ${R} for each game`, has: (T) => `has ${T}`, many: 'games', one: 'game', verb: 'play' },
  { price: (F, R) => `A copy shop charges ${F} per order plus ${R} for each booklet`, has: (T) => `can spend at most ${T}`, many: 'booklets', one: 'booklet', verb: 'order' },
  { price: (F, R) => `A museum charges one fee of ${F} for a whole group and ${R} for each audio tour`, has: (T) => `has ${T} for the group`, many: 'audio tours', one: 'audio tour', verb: 'pay for' },
]

const budget = mathTemplate({
  id: 'st.in-budget',
  version: 1,
  title: 'The greatest whole number',
  level: 2,
  space: { F: range(5, 30), R: range(3, 15), n: range(4, 18), e: range(1, 14), c: range(0, 3), N: ['Maya', 'Theo', 'Ines', 'Omar'] },
  first: { F: 29, R: 13, n: 16, e: 8, c: 0, N: 'Omar' },
  build: ({ F, R, n, e, c, N }) => {
    // e is what is left over, so the division never comes out even.
    if (e >= R) return null
    const T = F + R * n + e
    const { price, has, many, one, verb } = SPENDING[c]!
    const [fee, rate, total] = [money(F), money(R), money(T)]
    const twice = Math.floor((T - 2 * F) / R)
    return {
      question: `${price(fee, rate)}. ${N} ${has(total)}. What is the greatest number of ${many} ${N} can ${verb}?`,
      answer: n,
      pool: [
        { value: n + 1, slip: 'st_round_to_fit', why: `${n + 1} would cost ${money(F + R * (n + 1))}, more than ${total}. Round down.` },
        { value: Math.floor(T / R), slip: 'st_fixed_and_rate', why: `The ${fee} has to be paid first.` },
        { value: Math.floor((T + F) / R), slip: 'term_across_sign', why: `Subtract the ${fee} from ${total}; it is not extra money.` },
        { value: n - 1, slip: 'st_round_to_fit', why: `${n} would cost ${money(F + R * n)}, which still fits in ${total}.` },
        { value: Math.floor(T / (F + R)), slip: 'st_fixed_and_rate', why: `The ${fee} is paid once, not with every ${one}.` },
        { value: T - F, slip: 'st_stopped_early', why: `That is the money left after the ${fee}. Divide it by ${R}.` },
        // Added to the reference: the answer was never the largest.
        ...(twice > 0 ? [{ value: twice, slip: 'st_fixed_and_rate', why: `You took the ${fee} off twice. It is paid once.` }] : []),
      ],
      solution: [`$${R}n + ${F} \\le ${T}$.`, `$${R}n \\le ${T - F}$, so $n$ is at most ${n}, with ${money(e)} left over.`, `The greatest whole number is ${n}.`],
    }
  },
})

const JOBS: readonly (readonly [string, string])[] = [
  ['tutoring', 'babysitting'],
  ['mowing lawns', 'walking dogs'],
  ['stocking shelves', 'running the register'],
  ['teaching swim classes', 'lifeguarding'],
]

const model = mathTemplate({
  id: 'st.in-model',
  version: 1,
  title: 'Choose the system',
  level: 2,
  formats: ['mc'],
  space: { H: range(8, 30, 2), A: range(12, 30), B: range(9, 24), E: range(150, 500, 50), c: range(0, 3), N: ['Lena', 'Marcus', 'Priya', 'Diego'] },
  first: { H: 8, A: 26, B: 11, E: 150, c: 2, N: 'Marcus' },
  build: ({ H, A, B, E, c, N }) => {
    if (A === B || Math.max(A, B) * H < E || Math.min(A, B) * H >= E) return null
    const [a, b] = JOBS[c]!
    const pay = `${A}x + ${B}y`
    const system = (hours: Symbol, dollars: Symbol, p: number, q: number) => `$x + y ${TEX[hours]} ${p}$ and $${pay} ${TEX[dollars]} ${q}$`
    return {
      question: `${N} earns ${money(A)} an hour ${a} and ${money(B)} an hour ${b}. Next month ${N} can work at most ${H} hours and wants to earn at least ${money(E)}. With $x$ hours ${a} and $y$ hours ${b}, which system models this?`,
      answer: system('≤', '≥', H, E),
      because: `At most ${H} hours is $x + y \\le ${H}$, and at least ${money(E)} is $${pay} \\ge ${E}$.`,
      pool: [
        { value: system('≥', '≤', H, E), slip: 'st_at_least_at_most', why: `“At most ${H} hours” means ${H} or fewer: ≤.` },
        { value: system('≤', '≤', H, E), slip: 'st_at_least_at_most', why: `“At least ${money(E)}” means ${money(E)} or more: ≥.` },
        { value: system('≤', '≥', E, H), slip: 'st_count_for_cost', why: `$x + y$ counts hours, so it goes with ${H}. $${pay}$ is dollars, so it goes with ${E}.` },
      ],
      solution: [`Hours: $x + y \\le ${H}$.`, `Money: $${pay} \\ge ${E}$.`],
    }
  },
})

const pointIn = mathTemplate({
  id: 'st.in-point',
  version: 1,
  title: 'A point in the solution',
  level: 2,
  formats: ['mc'],
  space: { m: range(1, 3), b: [-6, -5, -4, -3, -2, -1, 1], n: range(1, 3), c: range(4, 12), x: range(-3, 4), y: range(-4, 8) },
  first: { m: 1, b: -3, n: 1, c: 11, x: 0, y: 8 },
  build: ({ m, b, n, c, x, y }) => {
    const first = (p: number, q: number) => q > m * p + b
    const second = (p: number, q: number) => q <= -n * p + c
    if (!first(x, y) || !second(x, y) || (first(y, x) && second(y, x)) || Math.abs(x) === Math.abs(y)) return null
    // One point above the second line, and one on the first line.
    const high = c - n * x + 2
    const [onX, onY] = [x + 1, m * (x + 1) + b]
    if (!first(x, high) || !second(onX, onY) || Math.abs(high) > 14) return null
    const at = (p: number, q: number) => `$${point(p, q)}$`
    const broken = first(y, x) ? `${x} \\le ${c - n * y}` : `${x} > ${m * y + b}`
    return {
      question: `Which point $(x, y)$ is a solution of the system $y > ${lin(m, b)}$ and $y \\le ${lin(-n, c)}$?`,
      answer: at(x, y),
      because: `Both inequalities are true at ${at(x, y)}: $${y} > ${m * x + b}$ and $${y} \\le ${c - n * x}$.`,
      pool: [
        { value: at(x, high), slip: 'st_part_left_out', why: `It fits the first inequality only: ${say(high)} is more than ${say(c - n * x)}.` },
        { value: at(onX, onY), slip: 'endpoint_type', why: `It is on the line $y = ${lin(m, b)}$. The symbol > leaves the line out.` },
        { value: at(y, x), slip: 'gf_swapped_coordinates', why: `In a point, $x$ comes first: this one has $x = ${y}$ and $y = ${x}$, and $${broken}$ is false.` },
      ],
      solution: [`Test ${at(x, y)} in the first: $${y} > ${m * x + b}$, true.`, `In the second: $${y} \\le ${c - n * x}$, true. Both hold, so ${at(x, y)} is a solution.`],
    }
  },
})

const graph = mathTemplate({
  id: 'st.in-graph',
  version: 1,
  title: 'The inequality for a shaded region',
  level: 2,
  formats: ['mc'],
  space: { m: [-3, -2, 2, 3], b: [-6, -4, -3, -2, 2, 3, 4, 6], op: ['<', '≤', '>', '≥'] },
  first: { m: -3, b: -6, op: '≤' },
  build: ({ m, b, op }) => {
    const above = op === '>' || op === '≥'
    const dashed = op === '<' || op === '>'
    const other: Symbol = { '<': '≤', '≤': '<', '>': '≥', '≥': '>' }[op] as Symbol
    const [style, side] = [dashed ? 'dashed' : 'solid', above ? 'above' : 'below']
    const rule = (slope: Num, symbol: Symbol) => `$y ${TEX[symbol]} ${lin(slope, b)}$`
    const [p, q] = gridPoints(m, b).slice(0, 2).sort((s, t) => s[0] - t[0])
    return {
      question: 'The shaded region shows the solutions of an inequality in the $xy$-plane. Which inequality is it?',
      stimulus: plane(`The coordinate plane with x and y from −8 to 8. A ${style} straight line passes through ${spoken(p!)} and ${spoken(q!)}. The region ${side} the line is shaded.`, [
        { kind: 'region', points: halfPlane(m, b, above), color: 'teal' },
        { kind: 'line', through: [0, b], slope: m, color: 'navy', ...(dashed ? { dashed } : {}) },
      ]),
      answer: rule(m, op),
      pool: [
        { value: rule(m, TURNED[op]), slip: 'wrong_side', why: `The shading is ${side} the line, so $y$ is ${above ? 'greater' : 'less'}.` },
        { value: rule(m, other), slip: 'endpoint_type', why: `The line is ${style}, so its points are ${dashed ? 'left out' : 'included'}.` },
        { value: rule(rat(1, m), op), slip: 'geo_slope_inverted', why: `The line changes ${Math.abs(m)} in $y$ for each 1 in $x$, so its slope is ${say(m)}.` },
      ],
      solution: [`Boundary: $y = ${lin(m, b)}$.`, `${dashed ? 'Dashed' : 'Solid'} line, shaded ${side}: ${rule(m, op)}.`],
    }
  },
})

const corner = mathTemplate({
  id: 'st.in-corner',
  version: 1,
  title: 'The highest point allowed',
  level: 3,
  whole: true,
  // 1,020 in the question and in the choices.
  show: (v) => M(commas(num(v))),
  space: { m: range(2, 15), n: range(1, 12), t: range(3, 60) },
  first: { m: 5, n: 12, t: 25 },
  build: ({ m, n, t }) => {
    if (m === n) return null
    const c = (m + n) * t
    const [falling, rising] = [linBig(-m, c), coef(n, 'x')]
    return {
      question: `In the $xy$-plane, a point $(a, b)$ is in the solution set of the system $y \\le ${falling}$ and $y \\le ${rising}$. What is the greatest possible value of $b$?`,
      answer: n * t,
      pool: [
        { value: t, slip: 'st_other_question', why: `That is the $x$-coordinate of the corner. $b$ is the $y$-coordinate: $${n} \\cdot ${t}$.` },
        { value: c, slip: 'st_wrong_point', why: 'At $x = 0$ the second inequality allows only $y \\le 0$. The highest point is where the lines cross.' },
        { value: rat(n * c, Math.abs(m - n)), slip: 'st_wrong_operation', why: `$${falling} = ${rising}$ gives $${linBig(0, c)} = ${coef(m + n, 'x')}$: the $x$-terms add.` },
        { value: m * t, slip: 'st_wrong_point', why: `At the corner, $b$ comes from $y = ${rising}$, so multiply ${t} by ${n}, not by ${m}.` },
        ...(n > 1 ? [{ value: n + t, slip: 'st_wrong_operation', why: `$${rising}$ means ${n} times $x$, so at the corner $b$ is $${n} \\cdot ${t}$, not $${n} + ${t}$.` }] : []),
      ],
      solution: [
        'One line rises and one falls, so the highest allowed point is where they cross.',
        `$${falling} = ${rising}$, so $x = ${t}$.`,
        'Or graph both lines in the calculator and read the crossing.',
        `$b = ${n} \\cdot ${t} = ${commas(String(n * t))}$.`,
      ],
    }
  },
})

export default defineSatItems({ skill: 'alg.linear-inequalities', templates: [solve, budget, model, pointIn, graph, corner].map(finish) })
