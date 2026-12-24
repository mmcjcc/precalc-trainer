import { defineSatItems } from '../../define'
import { isWhole, lin, mathTemplate, num, paren, range, rat, ratNeg, ratToNumber, say, terms, toRat } from '../../math/kit'
import { divided, over, plus, times } from './algebra.helpers'
import { finish } from './data.helpers'

const twoPoints = mathTemplate({
  id: 'st.lf-twopoints',
  version: 1,
  title: 'A third value of a linear function',
  level: 2,
  whole: true,
  space: { p: range(1, 5), run: range(2, 5), m: [-3, -2, rat(-3, 2), rat(-1, 2), rat(1, 2), rat(3, 2), 2, rat(5, 2), 3, 4], q: range(-6, 14), j: range(2, 8) },
  first: { p: 1, run: 5, m: 3, q: -6, j: 8 },
  build: ({ p, run, m, q, j }) => {
    const [r, u] = [p + run, p + run + j]
    const s = plus(q, times(m, run))
    const b = plus(q, times(m, -p))
    const change = times(m, u - p)
    const answer = plus(q, change)
    if (!isWhole(s) || !isWhole(answer) || b.n === 0) return null
    const up = toRat(m).n > 0
    return {
      question: `The function $f$ is linear, with $f(${p}) = ${q}$ and $f(${r}) = ${num(s)}$. What is the value of $f(${u})$?`,
      answer,
      pool: [
        { value: plus(q, times(s.n - q, u - p)), slip: 'rate_no_division', why: `The change of ${say(s.n - q)} happens over ${run} units of $x$. Divide by ${run} to get the change for one.` },
        { value: plus(q, ratNeg(change)), slip: 'rate_sign_flipped', why: `From $x = ${p}$ to $x = ${r}$ the outputs go ${up ? 'up' : 'down'}, so the slope is ${say(m)}.` },
        { value: times(m, u), slip: 'st_part_left_out', why: `That is only slope times ${u}. The line does not pass through the origin: $f(0) = ${num(b)}$.` },
        { value: plus(s, change), slip: 'st_step_count', why: `You started from $f(${r})$ but counted from $x = ${p}$. From $x = ${r}$ to $x = ${u}$ is only ${u - r} units.` },
        { value: plus(q, times(m, u - r)), slip: 'st_step_count', why: `You started from $f(${p})$ but counted only from $x = ${r}$. From $x = ${p}$ to $x = ${u}$ is ${u - p} units.` },
      ],
      solution: [
        `Slope: $(${num(s)} - ${paren(q)})/(${r} - ${p}) = ${num(m)}$.`,
        `From $x = ${p}$ to $x = ${u}$ is ${u - p} units, so the change is ${say(change)}.`,
        `$f(${u}) = ${q} + ${paren(change)} = ${num(answer)}$.`,
      ],
    }
  },
})

interface Story {
  /** "gives the depth of the water in a tank, in centimeters," */
  gives: string
  /** What x counts, and from when: "x minutes after the pump is turned on" */
  after: string
  /** The amount as the subject of a sentence. */
  the: string
  /** One unit of the output and one of the input. */
  out: string
  one: string
  many: string
  /** "each minute", "for each gram" */
  each: string
  /** x = 0 and x = 1 in words */
  start: string
  first: string
}

const STORIES: readonly Story[] = [
  { gives: 'the depth of the water in a tank, in centimeters,', after: '$x$ minutes after the pump is turned on', the: 'the depth of the water', out: 'centimeter', one: 'minute', many: 'minutes', each: 'each minute', start: 'when the pump is turned on', first: 'after 1 minute' },
  { gives: 'the height of a sunflower, in centimeters,', after: '$x$ weeks after it is planted outside', the: 'the height of the sunflower', out: 'centimeter', one: 'week', many: 'weeks', each: 'each week', start: 'when it is planted outside', first: 'after 1 week' },
  { gives: 'the length of a hanging spring, in millimeters,', after: 'when $x$ grams hang from it', the: 'the length of the spring', out: 'millimeter', one: 'gram', many: 'grams', each: 'for each gram', start: 'when nothing hangs from it', first: 'when 1 gram hangs from it' },
  { gives: 'the total cost of a streaming plan, in dollars,', after: 'after $x$ months', the: 'the total cost', out: 'dollar', one: 'month', many: 'months', each: 'each month', start: 'before the first month', first: 'after 1 month' },
  { gives: 'the number of pages a scanner has read', after: '$x$ minutes after a new batch starts', the: 'the page count', out: 'page', one: 'minute', many: 'minutes', each: 'each minute', start: 'when the new batch starts', first: 'after 1 minute' },
  { gives: 'the total mass of a cart, in kilograms,', after: 'when it carries $x$ boxes', the: 'the total mass', out: 'kilogram', one: 'box', many: 'boxes', each: 'for each box', start: 'when it carries no boxes', first: 'when it carries 1 box' },
  { gives: 'the distance of a sailboat from its home port, in kilometers,', after: '$x$ hours after lunch', the: 'the distance from the port', out: 'kilometer', one: 'hour', many: 'hours', each: 'each hour', start: 'right after lunch', first: '1 hour after lunch' },
  { gives: 'the temperature of an oven, in degrees,', after: '$x$ minutes after the timer starts', the: 'the temperature of the oven', out: 'degree', one: 'minute', many: 'minutes', each: 'each minute', start: 'when the timer starts', first: 'after 1 minute' },
]

const meaning = mathTemplate({
  id: 'st.lf-meaning',
  version: 1,
  title: 'What a number in the model means',
  level: 1,
  formats: ['mc'],
  space: { c: range(0, 7), m: range(2, 12), b: range(15, 90, 5), ask: ['slope', 'start'] },
  first: { c: 7, m: 11, b: 75, ask: 'slope' },
  build: ({ c, m, b, ask }) => {
    const s = STORIES[c]!
    const The = s.the[0]!.toUpperCase() + s.the.slice(1)
    const units = (n: number) => `${n} ${s.out}${n === 1 ? '' : 's'}`
    const question = `The function $f(x) = ${lin(m, b)}$ gives ${s.gives} ${s.after}. What does the ${ask === 'slope' ? m : b} mean in this situation?`
    const rises = (n: number) => `${The} goes up by ${units(n)} ${s.each}.`
    const starts = (n: number) => `${The} is ${units(n)} ${s.start}.`
    const atOne = (n: number) => `${The} is ${units(n)} ${s.first}.`
    if (ask === 'slope') {
      return {
        question,
        answer: rises(m),
        pool: [
          { value: starts(m), slip: 'st_rate_and_start', why: `At $x = 0$ the function gives ${b}. The ${m} multiplies $x$, so it is a change for each ${s.one}.` },
          { value: `${The} goes up by ${units(1)} for every ${m} ${s.many}.`, slip: 'rate_inverted', why: `The ${m} counts ${s.out}s for one ${s.one}, not ${s.many} for one ${s.out}.` },
          { value: atOne(m), slip: 'st_rate_and_start', why: `At $x = 1$ the total is $${m} + ${b} = ${m + b}$. The ${m} is only the change.` },
        ],
        solution: [`Put in $x = 0$: $f(0) = ${b}$, the starting value.`, `Each time $x$ grows by 1, $f(x)$ grows by ${m}.`],
      }
    }
    return {
      question,
      answer: starts(b),
      pool: [
        { value: rises(b), slip: 'st_rate_and_start', why: `The change for each ${s.one} is the number multiplying $x$, which is ${m}.` },
        { value: atOne(b), slip: 'st_rate_and_start', why: `At $x = 1$ the function gives $${m} + ${b} = ${m + b}$. The ${b} is the value at $x = 0$.` },
        { value: `It takes ${b} ${s.many} for ${s.the} to reach ${units(1)}.`, slip: 'st_wrong_point', why: `The ${b} is an output, measured in ${s.out}s, not a number of ${s.many}.` },
      ],
      solution: [`Put in $x = 0$: $f(0) = ${b}$.`, `So ${b} is the output before any ${s.one} is counted.`],
    }
  },
})

const table = mathTemplate({
  id: 'st.lf-table',
  version: 1,
  title: 'The equation behind a table',
  level: 1,
  formats: ['mc'],
  space: { x0: range(1, 4), k: range(2, 4), m: [-4, -3, -2, 2, 3, 4, 5, 6], b: [-9, -7, -5, -3, 3, 5, 7, 8, 11] },
  first: { x0: 3, k: 3, m: -4, b: -9 },
  build: ({ x0, k, m, b }) => {
    if (b === m) return null
    const f = (x: number) => m * x + b
    const xs = [0, 1, 2, 3].map((i) => x0 + i * k)
    const rule = (slope: number, start: number) => `$f(x) = ${lin(slope, start)}$`
    return {
      question: 'The table shows four values of the linear function $f$. Which equation defines $f$?',
      stimulus: [{ kind: 'figure', figure: { kind: 'table', spec: { caption: 'The linear function f', head: ['x', ...xs.map((x) => say(x))], rows: [['f(x)', ...xs.map((x) => say(f(x)))]], rowHeads: true } } }],
      answer: rule(m, b),
      pool: [
        { value: rule(m * k, f(x0) - m * k * x0), slip: 'rate_no_division', why: `The outputs change by ${say(m * k)} while $x$ changes by ${k}. Divide: the slope is ${say(m)}.` },
        { value: rule(m, f(x0)), slip: 'st_rate_and_start', why: `${say(f(x0))} is the value at $x = ${x0}$. The constant is the value at $x = 0$.` },
        { value: rule(b, m), slip: 'st_rate_and_start', why: `The slope multiplies $x$. Here the slope is ${say(m)} and the constant is ${say(b)}.` },
      ],
      solution: [`Slope: $${m * k} \\div ${k} = ${m}$.`, `Use one pair of values: $${f(x0)} = ${m} \\cdot ${x0} + b$, so $b = ${b}$.`, `So $f(x) = ${lin(m, b)}$. Check another pair: $f(${xs[2]!}) = ${f(xs[2]!)}$.`],
    }
  },
})

const DRAINS: readonly { say: (V: number, w: number, n: number) => string; unit: string; what: string }[] = [
  { say: (V, w, n) => `A water tank holds ${V} liters. It loses ${w} liters every ${n} minutes. Which function gives the number of liters left after $t$ minutes?`, unit: 'minute', what: 'amount' },
  { say: (V, w, n) => `A drone starts at a height of ${V} meters and comes down ${w} meters every ${n} seconds. Which function gives its height, in meters, after $t$ seconds?`, unit: 'second', what: 'height' },
  { say: (V, w, n) => `A phone plan starts the month with ${V} minutes of calls. A user spends ${w} minutes every ${n} days. Which function gives the minutes left after $t$ days?`, unit: 'day', what: 'amount' },
  { say: (V, w, n) => `A bakery has ${V} kilograms of flour and uses ${w} kilograms every ${n} hours. Which function gives the kilograms left after $t$ hours?`, unit: 'hour', what: 'amount' },
]

const model = mathTemplate({
  id: 'st.lf-model',
  version: 1,
  title: 'Write the function',
  level: 2,
  formats: ['mc'],
  space: { V: range(120, 600, 30), w: range(3, 20), n: range(2, 8), c: range(0, 3) },
  first: { V: 300, w: 6, n: 2, c: 3 },
  build: ({ V, w, n, c }) => {
    const r = rat(w, n)
    // w/n is in lowest terms already, or whole, and the total stays above 0 for the first 10 units of time.
    if ((r.d !== n && r.d !== 1) || (r.n === 1 && r.d === 1) || ratToNumber(r) * 10 > V) return null
    const { say: story, unit, what } = DRAINS[c]!
    const f = (slope: ReturnType<typeof rat>) => `$f(t) = ${terms([V, ''], [slope, 't'])}$`
    return {
      question: story(V, w, n),
      answer: f(rat(-w, n)),
      pool: [
        { value: f(rat(-w)), slip: 'rate_no_division', why: `${w} is the change over ${n} ${unit}s. Divide by ${n} for the change in one ${unit}.` },
        { value: f(rat(-n, w)), slip: 'rate_inverted', why: `The rate is amount over time, $\\frac{${w}}{${n}}$, not time over amount.` },
        { value: f(r), slip: 'st_direction_reversed', why: `The ${what} goes down, so the rate is subtracted.` },
      ],
      because: `It starts at ${V} and goes down by ${say(r)} each ${unit}.`,
      solution: [`Start: ${V}.`, `Rate: $${w} \\div ${n} = ${num(r)}$ each ${unit}, going down.`, `${f(rat(-w, n))}.`],
    }
  },
})

const step = mathTemplate({
  id: 'st.lf-step',
  version: 1,
  title: 'A rule for every step',
  level: 3,
  whole: true,
  space: { k: range(2, 6), d: [-12, -9, -8, -6, -4, 4, 6, 8, 9, 10, 12, 15], p: range(1, 5), q: range(-5, 20), j: range(2, 6) },
  first: { k: 3, d: 12, p: 5, q: 9, j: 4 },
  build: ({ k, d, p, q, j }) => {
    const r = p + j * k
    const stops = Array.from({ length: j + 1 }, (_, i) => p + i * k)
    return {
      question: `For the linear function $f$, $f(x + ${k}) = f(x) ${d > 0 ? '+' : '-'} ${Math.abs(d)}$ for every value of $x$, and $f(${p}) = ${q}$. What is the value of $f(${r})$?`,
      answer: q + d * j,
      pool: [
        { value: q + d * (r - p), slip: 'rate_no_division', why: `$f$ changes by ${say(d)} for every ${k} units of $x$, not for every 1.` },
        { value: q + d, slip: 'st_step_count', why: `That is $f(${p + k})$, one step. From ${p} to ${r} there are ${j} steps.` },
        { value: over(d * r, k), slip: 'st_part_left_out', why: `That is slope times ${r}. Start from $f(${p}) = ${q}$ instead.` },
        { value: q + d * (j + 1), slip: 'st_step_count', why: `${stops.slice(0, -1).join(', ')} and ${r} are ${j + 1} numbers, but there are only ${j} steps between them.` },
        { value: d * j, slip: 'st_part_left_out', why: `That is only the change from $f(${p})$ to $f(${r})$. Add it to $f(${p}) = ${q}$.` },
      ],
      solution: [`Slope: $${divided(d, k)}$.`, `From ${p} to ${r}: ${r - p} units, or ${j} steps of ${k}.`, `$${q} + ${j} \\cdot ${paren(d)} = ${q + d * j}$.`],
    }
  },
})

export default defineSatItems({ skill: 'alg.linear-functions', templates: [meaning, table, twoPoints, model, step].map(finish) })
