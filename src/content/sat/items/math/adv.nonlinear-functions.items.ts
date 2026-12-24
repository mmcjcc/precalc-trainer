import { defineSatItems } from '../../define'
import { coef, dec, isWhole, lin, mathTemplate, money, num, paren, point, quad, range, rat, ratAdd, ratMul, ratNeg, say, terms, type Num } from '../../math/kit'
import { factorAt, front, parabola, sum } from './advanced.helpers'
import { finish } from './data.helpers'

const upTo = (n: number) => range(-n, n).filter((v) => v !== 0)

const evaluate = mathTemplate({
  id: 'st.nf-eval',
  version: 1,
  title: 'Evaluate at a negative number',
  level: 1,
  space: { a: range(2, 7), b: upTo(9), c: upTo(12), p: range(2, 6) },
  first: { a: 4, b: 9, c: 10, p: 3 },
  build: ({ a, b, c, p }) => {
    const [first, middle] = [a * p * p, -b * p]
    const v = first + middle + c
    if (v === 0) return null
    return {
      question: `The function $f$ is defined by $f(x) = ${quad(a, b, c)}$. What is the value of $f(-${p})$?`,
      answer: v,
      pool: [
        { value: -first + middle + c, slip: 'neg_power_sign', why: `$(-${p})^2$ is ${p * p}, a positive number.` },
        { value: first - middle + c, slip: 'st_sign_lost', why: `That is $f(${p})$. The middle term is $${b} \\cdot (-${p}) = ${middle}$.` },
        { value: a * a * p * p + middle + c, slip: 'st_power_covers', why: `The square covers only the ${say(-p)}, not the ${a}: $${a} \\cdot ${p * p} = ${first}$.` },
        // Added to the reference: the answer was never the smallest or the largest.
        { value: a * 2 * p + middle + c, slip: 'st_power_covers', why: `Squaring multiplies the number by itself: $(-${p})^2 = (-${p})(-${p}) = ${p * p}$, not ${2 * p}.` },
        { value: first, slip: 'st_part_left_out', why: `That is the first term alone. The ${say(middle)} and the ${say(c)} still have to be included.` },
      ],
      solution: [`$(-${p})^2 = ${p * p}$, so the first term is ${first}.`, `Middle: $${b} \\cdot (-${p}) = ${middle}$.`, `$${sum(first, middle, c)} = ${v}$.`],
    }
  },
})

/** The start and the change, then what the function gives. */
const GROWING: readonly ((A: number, change: string) => readonly [string, string])[] = [
  (A, change) => [`A colony has ${say(A, { commas: true })} bacteria. The number ${change} each hour.`, 'the number of bacteria after $t$ hours'],
  (A, change) => [`A town has ${say(A, { commas: true })} residents. The population ${change} each year.`, 'the population after $t$ years'],
  (A, change) => [`A painting is worth ${money(A)}. Its value ${change} each year.`, 'the value, in dollars, after $t$ years'],
  (A, change) => [`A lake holds ${say(A, { commas: true })} trout. The number ${change} each year.`, 'the number of trout after $t$ years'],
  (A, change) => [`An account holds ${money(A)} and the balance ${change} each year.`, 'the balance, in dollars, after $t$ years'],
]

const model = mathTemplate({
  id: 'st.nf-expmodel',
  version: 1,
  title: 'Write an exponential model',
  level: 1,
  formats: ['mc'],
  space: { A: range(200, 2000, 100), p: range(2, 24), up: [1, -1], c: range(0, 4) },
  first: { A: 600, p: 13, up: -1, c: 2 },
  build: ({ A, p, up, c }) => {
    const rises = up > 0
    const [story, wanted] = GROWING[c]!(A, `${rises ? 'grows' : 'falls'} by ${p}%`)
    const [share, there] = [rat(p, 100), 100 + up * p]
    const unit = c === 0 ? 'hour' : 'year'
    /** an 8% fall, an 11% fall, an 18% fall. */
    const an = p === 8 || p === 11 || p === 18 ? 'an' : 'a'
    const f = (base: Num) => `$f(t) = ${A}(${dec(base)})^t$`
    const right = f(rat(there, 100))
    return {
      question: `${story} Which function gives ${wanted}?`,
      answer: right,
      pool: [
        { value: f(share), slip: 'st_growth_factor', why: `That keeps only ${p}% each time. ${rises ? `After ${an} ${p}% rise, there is ${there}%.` : `After ${an} ${p}% fall, ${there}% is left.`}` },
        { value: f(rat(100 - up * p, 100)), slip: 'st_direction_reversed', why: `A base ${rises ? 'below' : 'above'} 1 makes the amount ${rises ? 'shrink' : 'grow'}.` },
        { value: `$f(t) = ${A}(1 ${rises ? '+' : '-'} ${dec(share)}t)$`, slip: 'st_growth_type', why: `That changes by the same amount each time. Here each change is ${p}% of the current amount.` },
      ],
      solution: [
        rises ? `After one ${unit} there is ${there}% of the amount: multiply by ${dec(rat(there, 100))}.` : `After one ${unit}, ${there}% of the amount is left: multiply by ${dec(rat(there, 100))}.`,
        `In $t$ ${unit}s you multiply $t$ times: ${right}.`,
      ],
    }
  },
})

const COUNTED = [
  ['bacteria in a dish', 'hour'],
  ['views of a video', 'day'],
  ['algae cells in a tank', 'day'],
  ['duckweed plants on a pond', 'week'],
  ['members of a new site', 'month'],
] as const

const meaning = mathTemplate({
  id: 'st.nf-expmeaning',
  version: 1,
  title: 'What the exponent tells you',
  level: 2,
  formats: ['mc'],
  space: { A: range(20, 400, 20), b: [2, 3, 4], n: range(2, 12), c: range(0, 4) },
  first: { A: 320, b: 3, n: 12, c: 4 },
  build: ({ A, b, n, c }) => {
    if (n === b) return null
    const [what, unit] = COUNTED[c]!
    const grows = b === 2 ? 'doubles' : b === 3 ? 'triples' : 'is multiplied by 4'
    return {
      question: `The function $P(t) = ${A} \\cdot ${b}^{t/${n}}$ models the number of ${what} after $t$ ${unit}s. Which statement is the best interpretation of the ${n}?`,
      answer: `The number ${grows} every ${n} ${unit}s.`,
      because: `At $t = ${n}$ the exponent is 1, so the start has been multiplied by ${b} once: $P = ${A} \\cdot ${b}$.`,
      pool: [
        { value: `The number is multiplied by ${n} every ${b} ${unit}s.`, slip: 'st_exponent_parts', why: `The base ${b} is the multiplier. The ${n} says how long one step takes.` },
        { value: `The number goes up by ${b} every ${n} ${unit}s.`, slip: 'st_added_not_multiplied', why: `${b} is the base of a power, so each step multiplies by ${b}.` },
        { value: `The number ${grows}${b === 4 ? ' a total of' : ''} ${n} times each ${unit}.`, slip: 'st_exponent_parts', why: `At $t = ${n}$ the exponent is 1: that is one step in ${n} ${unit}s, not ${n} steps each ${unit}.` },
      ],
      solution: [`At $t = 0$, $P = ${A}$.`, `At $t = ${n}$ the exponent is 1, so $P = ${A} \\cdot ${b}$.`, `So the number is multiplied by ${b} every ${n} ${unit}s.`],
    }
  },
})

const repeated = mathTemplate({
  id: 'st.nf-double',
  version: 1,
  title: 'Repeated doubling or tripling',
  level: 2,
  space: { A: [5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50], b: [2, 3], h: [2, 3, 4, 5, 6, 8, 10, 12, 15, 20], k: [3, 4, 5, 6] },
  first: { A: 50, b: 3, h: 6, k: 5 },
  build: ({ A, b, h, k }) => {
    // 3^3 and 2^4 are the same number the other way round.
    if (k ** b === b ** k) return null
    const [v, hours] = [A * b ** k, h * k]
    return {
      question: `A sample starts with ${A} cells, and the number of cells ${b === 2 ? 'doubles' : 'triples'} every ${h} hours. How many cells are there after ${hours} hours?`,
      answer: v,
      pool: [
        { value: A * b * k, slip: 'st_growth_type', why: `That adds the same amount each time. Use ${b} as a factor ${k} times.` },
        { value: A * k ** b, slip: 'st_exponent_parts', why: `The ${b} is multiplied by itself ${k} times: $${b}^${k}$, not $${k}^${b}$.` },
        { value: v * b, slip: 'st_step_count', why: `${hours} hours hold ${k} steps of ${h} hours, so use the factor ${b} exactly ${k} times.` },
        { value: v / b, slip: 'st_step_count', why: `${hours} hours hold ${k} steps of ${h} hours. That is one step short.` },
        // Added to the reference: the answer was the largest or the second largest nine times in ten.
        { value: A * (b + 1) ** k, slip: 'st_growth_factor', why: `That multiplies by ${b + 1} each time. ${b === 2 ? 'Doubling' : 'Tripling'} means ${b} times the amount in all: the factor is ${b}, not $1 + ${b}$.` },
      ],
      solution: [`Steps: $${hours} \\div ${h} = ${k}$.`, `$${A} \\cdot ${b}^${k} = ${A} \\cdot ${b ** k} = ${v}$.`],
    }
  },
})

const vertexAndPoint = mathTemplate({
  id: 'st.nf-vertex-point',
  version: 1,
  title: 'A parabola from its vertex and a point',
  level: 3,
  space: { a: [-3, -2, -1, 1, 2, 3, 4, rat(1, 2), rat(-1, 2)], h: upTo(6), k: upTo(9), w: [-3, -2, -1, 1, 2, 3] },
  first: { a: -1, h: 4, k: -3, w: -3 },
  build: ({ a: lead, h, k, w }) => {
    const a = typeof lead === 'number' ? rat(lead) : lead
    const p = h + w
    const [q, v] = [ratAdd(ratMul(a, rat(w * w)), rat(k)), ratAdd(ratMul(a, rat(h * h)), rat(k))]
    // p = 2h is the mirror of the y-intercept: its height would be the answer.
    if (p === 0 || a.n === a.d || p === 2 * h || !isWhole(q) || q.n === 0 || !isWhole(v)) return null
    const square = lin(1, -h)
    const last = `${num(a)} \\cdot ${h * h} ${k > 0 ? '+' : '-'} ${Math.abs(k)}`
    return {
      question: `The graph of the quadratic function $f$ has its vertex at $${point(h, k)}$ and passes through $${point(p, q)}$. What is the value of $f(0)$?`,
      answer: v,
      pool: [
        { value: h * h + k, slip: 'poly_lead_coefficient_omitted', why: `That takes $a = 1$. The point $${point(p, q)}$ gives $a = ${num(a)}$.` },
        { value: ratAdd(rat((q.n - k) * h * h, w), rat(k)), slip: 'st_part_left_out', why: `$${square}$ is squared, so divide by $${paren(w)}^2 = ${w * w}$.` },
        { value: k, slip: 'st_wrong_point', why: `${say(k)} is the height at the vertex, $x = ${h}$. The question asks at $x = 0$.` },
        { value: ratAdd(ratMul(ratNeg(a), rat(h * h)), rat(k)), slip: 'st_sign_lost', why: `$(0 - ${paren(h)})^2 = ${h * h}$ is positive, so $f(0) = ${last}$.` },
        // Added to the reference: the answer was the largest almost half of the time.
        { value: (q.n - k) * h * h + k, slip: 'st_stopped_early', why: `At $${point(p, q)}$ you get $${coef(w * w, 'a')} = ${q.n - k}$. Divide by ${w * w} to find $a$.` },
      ],
      solution: [
        `$f(x) = a(${square})^2 ${k > 0 ? '+' : '-'} ${Math.abs(k)}$.`,
        `At $${point(p, q)}$: $${num(q)} = ${terms([w * w, 'a'], [k, ''])}$, so $a = ${num(a)}$.`,
        `$f(0) = ${last} = ${num(v)}$.`,
      ],
    }
  },
})

const graphed = mathTemplate({
  id: 'st.nf-parabola',
  version: 1,
  title: 'The equation of a graphed parabola',
  level: 2,
  formats: ['mc'],
  space: { a: [rat(1), rat(-1), rat(2), rat(-2), rat(1, 2), rat(-1, 2)], r: range(-6, 6), s: range(-6, 6) },
  first: { a: rat(1, 2), r: -1, s: 3 },
  build: ({ a, r, s }) => {
    if (r >= s || r * s === 0 || Math.abs(r) === Math.abs(s) || (s - r) % 2 !== 0) return null
    const height = ratMul(a, rat(((s - r) / 2) ** 2))
    if (!isWhole(height) || Math.abs(height.n) > 9) return null
    const equation = (lead: Num, u: number, v: number) => `$y = ${front(lead)}${factorAt(u)}${factorAt(v)}$`
    const [up, right] = [a.n > 0, equation(a, r, s)]
    return {
      question: 'The graph of a quadratic function is shown in the $xy$-plane. Which equation could define the function?',
      stimulus: parabola(a, r, s),
      answer: right,
      because: `The graph crosses the $x$-axis at ${say(r)} and ${say(s)}, and it opens ${up ? 'up' : 'down'}.`,
      pool: [
        { value: equation(a, -r, -s), slip: 'poly_zero_sign_reversed', why: `At $x = ${r}$ the factor has to be 0, so it is $${lin(1, -r)}$.` },
        { value: equation(ratNeg(a), r, s), slip: 'st_sign_lost', why: `The parabola opens ${up ? 'up' : 'down'}, so the number in front is ${up ? 'positive' : 'negative'}.` },
        { value: equation(a, -r, s), slip: 'st_sign_lost', why: `The graph crosses at ${say(s)} and at ${say(r)}. Check the sign for ${say(r)}.` },
      ],
      solution: [`It crosses the $x$-axis at ${say(r)} and ${say(s)}: factors $${lin(1, -r)}$ and $${lin(1, -s)}$.`, `It opens ${up ? 'up' : 'down'}: ${right}.`],
    }
  },
})

const least = mathTemplate({
  id: 'st.nf-min',
  version: 1,
  title: 'The least value from the zeros',
  level: 3,
  space: { a: range(1, 5), r: range(-9, 7), s: range(-7, 13) },
  first: { a: 5, r: -4, s: 12 },
  build: ({ a, r, s }) => {
    if (r >= s || (s - r) % 2 !== 0 || r * s === 0 || r + s === 0) return null
    const [g, m] = [(s - r) / 2, (r + s) / 2]
    const v = -a * g * g
    const lead = a > 1 ? a : ''
    const last = `$f(${m}) = ${lead}(${m - r})(${m - s}) = ${v}$.`
    return {
      question: `The function $f$ is defined by $f(x) = ${lead}${factorAt(r)}${factorAt(s)}$. What is the minimum value of $f(x)$?`,
      answer: v,
      because: last,
      pool: [
        { value: m, slip: 'poly_cs_vertex_swapped', why: `That is where the minimum happens. The minimum value is $f(${m})$.` },
        { value: a * r * s, slip: 'st_wrong_point', why: `That is $f(0)$. The lowest point is halfway between the zeros, at $x = ${m}$.` },
        { value: -g * g, slip: 'poly_lead_coefficient_omitted', why: `That is the product of the two factors alone. Multiply it by the ${a} in front.` },
        { value: -v, slip: 'st_sign_lost', why: `At $x = ${m}$ one factor is ${m - r} and the other is ${say(m - s)}, so the product is negative.` },
        { value: -a * (s - r) ** 2, slip: 'st_quadratic_parts', why: `The lowest point is halfway between the zeros, so each factor there is ${g} in size, not ${s - r}.` },
        // Added to the reference: the answer was the smallest or the second smallest every time.
        { value: -a * g * (s - r), slip: 'st_quadratic_parts', why: `Only one factor was halved. At $x = ${m}$ both factors are ${g} in size, and ${s - r} is the whole distance between the zeros.` },
        // Added to the reference: the answer was almost never the largest.
        ...(a > 1 ? [{ value: -((a * g) ** 2), slip: 'st_power_covers', why: `You squared the ${a} as well. It multiplies the product once: $${a} \\cdot ${g} \\cdot (${-g})$.` }] : []),
      ],
      solution: [`Zeros: ${say(r)} and ${say(s)}. Halfway: $x = ${m}$.`, 'With a graphing calculator: graph $f$ and read the lowest point.', last],
    }
  },
})

const shift = mathTemplate({
  id: 'st.nf-shift',
  version: 1,
  title: 'Shift a parabola',
  level: 2,
  formats: ['mc'],
  space: { a: [1, 2, 3, -1, -2], c: upTo(7), h: upTo(7), k: upTo(7) },
  first: { a: 3, c: 5, h: -6, k: -2 },
  build: ({ a, c, h, k }) => {
    if (Math.abs(c) === Math.abs(k) || Math.abs(h) === Math.abs(k)) return null
    const g = (inside: number, outside: number) => `$g(x) = ${terms([a, `${factorAt(inside)}^2`], [outside, ''])}$`
    const units = (v: number, plus: string, minus: string) => `${Math.abs(v)} unit${Math.abs(v) > 1 ? 's' : ''} ${v > 0 ? plus : minus}`
    const [across, along] = [units(h, 'right', 'left'), units(k, 'up', 'down')]
    const right = g(h, c + k)
    return {
      question: `The function $f$ is defined by $f(x) = ${terms([a, 'x^2'], [c, ''])}$. The graph of $g$ is the graph of $f$ shifted ${across} and ${along}. Which equation defines $g$?`,
      answer: right,
      because: `${across} puts $${lin(1, -h)}$ inside. ${along} makes the constant $${sum(c, k)} = ${c + k}$.`,
      pool: [
        { value: g(-h, c + k), slip: 'tr_h_shift_reversed', why: `A shift ${h > 0 ? 'right' : 'left'} puts $${lin(1, -h)}$ inside.` },
        { value: g(h, c - k), slip: 'tr_v_shift_reversed', why: `A shift ${k > 0 ? 'up adds' : 'down subtracts'} ${Math.abs(k)}: $${sum(c, k)} = ${c + k}$.` },
        { value: g(k, c + h), slip: 'tr_shift_wrong_axis', why: 'Left and right go inside with $x$. Up and down go outside.' },
      ],
      solution: [`${across}: replace $x$ by $${lin(1, -h)}$.`, `${along}: the constant becomes ${say(c + k)}.`, `${right}.`],
    }
  },
})

const fromTable = mathTemplate({
  id: 'st.nf-table-factor',
  version: 1,
  title: 'A factor from a table',
  level: 2,
  formats: ['mc'],
  space: { r: upTo(6), v: upTo(8), u: range(-7, 7), w: upTo(9), z: upTo(9) },
  first: { r: -4, v: -2, u: 7, w: -7, z: -7 },
  build: ({ r, v, u, w, z }) => {
    const outputs = new Map([[0, v], [r, 0], [u, r], [-r, w], [v, z]])
    if (outputs.size < 5) return null
    const rows = [...outputs].sort(([x], [y]) => x - y)
    const right = `$${lin(1, -r)}$`
    return {
      question: 'The table shows some values of the polynomial function $p$. Which expression must be a factor of $p(x)$?',
      stimulus: [
        {
          kind: 'figure',
          figure: {
            kind: 'table',
            spec: { caption: 'Some values of the function p', head: ['x', ...rows.map(([x]) => say(x))], rows: [['p(x)', ...rows.map(([, y]) => say(y))]], rowHeads: true },
          },
        },
      ],
      answer: right,
      because: `The table gives $p(${r}) = 0$, and ${right} is the factor that is 0 at $x = ${r}$.`,
      pool: [
        { value: `$${lin(1, r)}$`, slip: 'poly_zero_sign_reversed', why: `That factor is 0 at $x = ${-r}$, but $p(${-r}) = ${w}$.` },
        { value: `$${lin(1, -v)}$`, slip: 'st_wrong_point', why: `${say(v)} is the output at $x = 0$. A factor comes from an input whose output is 0.` },
        { value: `$${lin(1, -u)}$`, slip: 'gf_swapped_coordinates', why: `$p(${u}) = ${r}$, not 0. Look for the 0 in the row of outputs.` },
      ],
      solution: [`Find the output 0: $p(${r}) = 0$.`, `So ${right} is a factor.`],
    }
  },
})

export default defineSatItems({
  skill: 'adv.nonlinear-functions',
  templates: [evaluate, model, meaning, repeated, graphed, shift, fromTable, vertexAndPoint, least].map(finish),
})
