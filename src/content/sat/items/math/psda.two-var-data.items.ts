import type { ChartSpec, XY } from '@/shared/plot'
import { defineSatItems } from '../../define'
import { dec, mathTemplate, range, rat, ratAdd, ratDiv, ratMul, ratToNumber, say, sayDec, toRat, type Num, type Rational } from '../../math/kit'
import type { SatStimulus } from '../../types'
import { finish, hasPlaces, lower, roundTo, showDecimal, sum, upper } from './data.helpers'

const chart = (spec: ChartSpec): SatStimulus => ({ kind: 'figure', figure: { kind: 'chart', spec } })
const plus = (a: Num, b: Num) => ratAdd(toRat(a), toRat(b))
const times = (a: Num, b: Num) => ratMul(toRat(a), toRat(b))
const isWhole = (v: Rational) => v.d === 1

/** x, y, the unit of y (plural and one), the unit of x (one), and the names on the axes. */
interface Setting {
  x: string
  y: string
  ys: string
  y1: string
  one: string
  axes: readonly [string, string]
}
const SETTINGS: readonly Setting[] = [
  { x: 'hours of practice', y: 'quiz score', ys: 'points', y1: 'point', one: 'hour', axes: ['Hours of practice', 'Quiz score'] },
  { x: 'the age of a tree in years', y: 'its height in feet', ys: 'feet', y1: 'foot', one: 'year', axes: ['Age (years)', 'Height (feet)'] },
  { x: 'the outdoor temperature in degrees', y: 'cold drinks sold', ys: 'drinks', y1: 'drink', one: 'degree', axes: ['Temperature (degrees)', 'Cold drinks sold'] },
  { x: 'the weight on a spring in grams', y: 'its length in millimeters', ys: 'millimeters', y1: 'millimeter', one: 'gram', axes: ['Weight (grams)', 'Length (millimeters)'] },
  { x: 'days since planting', y: 'plant height in centimeters', ys: 'centimeters', y1: 'centimeter', one: 'day', axes: ['Days since planting', 'Height (centimeters)'] },
]
const [SCORE, DRINKS] = [0, 2]
const pair = ({ x, y }: Setting) => `${x} ($x$) and ${y} ($y$)`

/**
 * How far seven more points stand from the line, when the point at `u` stands `e` from it: whole numbers from -3 to 3 for
 * which the line drawn IS the line of best fit (the distances and their products with x both add up to 0).
 */
function pointsAround(u: number, e: number, variant: number): XY[] {
  const xs = range(1, 10).filter((x) => x !== u)
  xs.splice(variant % 9, 1)
  xs.splice((variant * 5 + 2) % 8, 1)
  const [x6, x7] = [xs[5]!, xs[6]!]
  const all = 7 ** 5
  for (let k = 0; k < all; k++) {
    let code = (k * 7919 + variant * 131) % all
    const off = [0, 0, 0, 0, 0].map(() => {
      const digit = (code % 7) - 3
      code = Math.floor(code / 7)
      return digit
    })
    const left = -e - sum(off)
    const turn = -u * e - sum(off.map((o, i) => o * xs[i]!))
    const o7 = (turn - x6 * left) / (x7 - x6)
    const o6 = left - o7
    off.push(o6, o7)
    if (!Number.isInteger(o7) || Math.abs(o6) > 3 || Math.abs(o7) > 3) continue
    if (off.filter((o) => o === 0).length > 1 || off.filter((o) => o > 0).length < 2 || off.filter((o) => o < 0).length < 2) continue
    return [...off.map((o, i): XY => [xs[i]!, o]), [u, e] as const].sort((a, b) => a[0] - b[0])
  }
  throw new Error(`no points for u = ${u}, e = ${e}`)
}

const listed = (points: readonly XY[]) => points.map(([x, y]) => `(${x}, ${sayDec(roundToHundredths(y))})`).join(', ')
const roundToHundredths = (v: number) => rat(Math.round(v * 100), 100)

const predict = mathTemplate({
  id: 'st.tv-predict',
  version: 1,
  title: 'Predict from the line of best fit',
  level: 1,
  show: 'decimal',
  space: { m: [rat(1), rat(2), rat(3), rat(5), rat(5, 2), rat(3, 2)], b: [4, 5, 6, 8, 10, 12], u: range(3, 9), e: [-3, -2, 2, 3], c: range(0, 4) },
  first: { m: rat(5), b: 5, u: 8, e: -3, c: 0 },
  build: ({ m, b, u, e, c }) => {
    const at = (x: number) => plus(times(m, x), b)
    const v = at(u)
    const end = at(10)
    const step = ratToNumber(end) <= 40 ? 2 : 5
    if (!isWhole(v) || v.n % step !== 0) return null
    // The data points sit whole numbers above and below the line, and nobody sells half a drink.
    if (c === DRINKS && !isWhole(m)) return null
    const s = SETTINGS[c]!
    const points = pointsAround(u, e, b * 7 + c * 3 + u + m.n).map(([x, o]): XY => [x, ratToNumber(at(x)) + o])
    return {
      stimulus: [
        chart({
          kind: 'scatter',
          x: { label: s.axes[0], min: 0, max: 10, step: 1 },
          y: { label: s.axes[1], min: 0, max: Math.ceil((ratToNumber(end) + 3) / step) * step, step },
          points,
          fit: { m: ratToNumber(m), b },
          ariaLabel: `Scatterplot of ${s.x} and ${s.y}. Eight points: ${listed(points)}. The straight line of best fit starts at (0, ${b}) and ends at (10, ${end.n}).`,
        }),
      ],
      question: `The scatterplot shows ${pair(s)}, with a line of best fit. What $y$-value does the line predict for $x = ${u}$?`,
      answer: v,
      pool: [
        { value: v.n + e, slip: 'st_actual_for_predicted', why: `That is the data point at $x = ${u}$. The prediction is on the line.` },
        { value: at(u + 1), slip: 'st_wrong_point', why: `That is the height of the line at $x = ${u + 1}$. Go up from ${u}.` },
        { value: v.n - b, slip: 'st_part_left_out', why: `The line starts at ${b} on the $y$-axis, not at 0.` },
        { value: at(u - 1), slip: 'st_wrong_point', why: `That is the height of the line at $x = ${u - 1}$, one gridline too early. Go up from ${u}.` },
        { value: end, slip: 'st_wrong_point', why: `That is where the drawn line ends, at $x = 10$. Go up from ${u}.` },
      ],
      solution: [`Go up from $x = ${u}$ to the line.`, `Read across to the $y$-axis: ${v.n}.`],
    }
  },
})

const slope = mathTemplate({
  id: 'st.tv-slope',
  version: 1,
  title: 'What the slope of the line of best fit means',
  level: 2,
  formats: ['mc'],
  space: {
    m: [rat(6, 5), rat(3, 2), rat(9, 5), rat(12, 5), rat(5, 2), rat(16, 5), rat(7, 2), rat(21, 5), rat(24, 5)],
    b: range(4, 30),
    c: range(0, 4),
  },
  first: { m: rat(12, 5), b: 27, c: 4 },
  build: ({ m, b, c }) => {
    const s = SETTINGS[c]!
    const at1 = plus(m, b)
    const rate = sayDec(m)
    return {
      question: `A line of best fit for ${pair(s)} is $y = ${dec(m)}x + ${b}$. Which is the best interpretation of the ${rate}?`,
      answer: `For each additional ${s.one}, the predicted value goes up by ${rate} ${s.ys}.`,
      pool: [
        {
          value: `When $x$ is 0, the predicted value is ${rate} ${s.ys}.`,
          slip: 'st_rate_and_start',
          why: `At $x = 0$ the line gives ${b}. The ${rate} multiplies $x$.`,
        },
        {
          value: `For each additional ${rate} ${s.one}s, the predicted value goes up by 1 ${s.y1}.`,
          slip: 'rate_inverted',
          why: `${rate} is the change in $y$ for 1 more in $x$, not the other way round.`,
        },
        {
          value: `For $x = 1$, the predicted value is ${rate} ${s.ys}.`,
          slip: 'st_rate_and_start',
          why: `At $x = 1$ the line gives $${dec(m)} + ${b} = ${dec(at1)}$.`,
        },
        {
          value: `For each additional ${s.one}, the actual value goes up by exactly ${rate} ${s.ys}.`,
          slip: 'st_actual_for_predicted',
          why: 'The line gives predictions. The data points lie near it, some above and some below, so the actual change is not always the same.',
        },
      ],
      solution: [`Put in $x = 0$ and $x = 1$: ${b} and ${sayDec(at1)}.`, `One more in $x$ adds ${rate} to the prediction.`],
    }
  },
})

const residual = mathTemplate({
  id: 'st.tv-residual',
  version: 1,
  title: 'Actual and predicted',
  level: 2,
  show: showDecimal(1, 2),
  space: {
    m: [rat(3, 2), rat(2), rat(5, 2), rat(3), rat(4), rat(6), rat(12, 5)],
    b: range(5, 38, 3),
    u: range(4, 30, 2),
    g: range(2, 9),
    c: range(0, 4),
  },
  first: { m: rat(5, 2), b: 11, u: 8, g: 8, c: 1 },
  build: ({ m, b, u, g, c }) => {
    const v = plus(times(m, u), b)
    if (!isWhole(v) || g === b) return null
    const w = v.n + g
    if (c === SCORE && w > 100) return null
    const from1 = plus(w - b, times(m, -1))
    return {
      question: `A line of best fit for ${pair(SETTINGS[c]!)} is $y = ${dec(m)}x + ${b}$. For $x = ${u}$, the actual $y$-value in the data is ${w}. By how much is the actual value greater than the value the line predicts?`,
      answer: g,
      pool: [
        { value: v, slip: 'st_stopped_early', why: `That is the predicted value. Compare it with ${w}.` },
        { value: g + b, slip: 'st_part_left_out', why: `The prediction is $${dec(m)} \\cdot ${u} + ${b}$. Include the ${b}.` },
        { value: w + v.n, slip: 'st_other_question', why: 'That adds the two values. “How much greater” asks for their difference.' },
        ...(from1.n > 0 ? [{ value: from1, slip: 'st_step_count', why: `That uses the prediction for $x = 1$. Put in $x = ${u}$.` }] : []),
        { value: m, slip: 'st_other_question', why: `${sayDec(m)} is the slope, the predicted change for one more in $x$.` },
        {
          value: ratDiv(rat(g), m),
          slip: 'st_other_question',
          why: `That is how much farther along $x$ the line reaches ${w}. Stay at $x = ${u}$ and compare the $y$-values.`,
        },
      ],
      solution: [`Predicted: $${dec(m)} \\cdot ${u} + ${b} = ${v.n}$.`, `$${w} - ${v.n} = ${g}$.`],
    }
  },
})

const GROWING = ['a population, in thousands, at the end of each year', 'the brightness of a lamp, in lumens, at each setting', 'the number of tiles used at each stage of a pattern']
const KIND = { lin: 'Linear', exp: 'Exponential' } as const

const model = mathTemplate({
  id: 'st.tv-model',
  version: 1,
  title: 'Linear or exponential?',
  level: 2,
  formats: ['mc'],
  space: { k: ['lin', 'exp'], up: [1, -1], A: range(10, 80, 2), d: range(3, 15), b: [2, 3, 4], c: range(0, 2) },
  first: { k: 'lin', up: 1, A: 80, d: 3, b: 2, c: 1 },
  build: ({ k, up, A, d, b, c }) => {
    // The step d belongs to the linear tables and the factor b to the others. These limits make both kinds about as common.
    if (k === 'lin' ? b !== 2 : A > 30) return null
    const linear = k === 'lin'
    const rows = [0, 1, 2, 3, 4]
    let ys = rows.map((x) => (linear ? A + up * d * x : A * b ** x))
    if (!linear && up < 0) ys = ys.reverse()
    if (Math.min(...ys) <= 0) return null
    const name = (type: 'lin' | 'exp', way: number) => `${KIND[type]} and ${way > 0 ? 'increasing' : 'decreasing'}`
    const other = linear ? 'exp' : 'lin'
    const steps = ys.slice(1).map((y, i) => say(y - ys[i]!, { commas: true })).join(', ')
    const goes = up > 0 ? 'up' : 'down'
    return {
      stimulus: [
        {
          kind: 'figure',
          figure: { kind: 'table', spec: { caption: upper(GROWING[c]!), head: ['x', 'y'], rows: rows.map((x) => [String(x), say(ys[x]!, { commas: true })]), rowHeads: true } },
        },
      ],
      question: `The table shows ${GROWING[c]!}. Which type of function models the relationship between $x$ and $y$ exactly?`,
      answer: name(k, up),
      because: `The ${linear ? 'differences' : 'ratios'} are equal, and $y$ goes ${goes}: ${lower(name(k, up))}.`,
      pool: [
        {
          value: name(other, up),
          slip: 'st_growth_type',
          why: `The differences are ${steps}: ${linear ? 'equal, so the change is linear.' : 'not equal. Look at the ratios.'}`,
        },
        { value: name(k, -up), slip: 'st_direction_reversed', why: `As $x$ goes up, $y$ goes ${goes}.` },
        { value: name(other, -up), slip: 'st_growth_type', why: 'Check both: are the differences or the ratios equal, and does $y$ go up or down?' },
      ],
      solution: [
        `Differences: ${steps}.`,
        `${linear ? 'They are equal' : `Ratios: each value is ${up > 0 ? `${b} times the one before` : `the one before divided by ${b}`}`}, and $y$ goes ${goes}: ${lower(name(k, up))}.`,
      ],
    }
  },
})

/** Half units above and below the trend, at x = 1, 2, 3, 4, 6, 7, 8, 9. */
const SCATTER: readonly (readonly number[])[] = [
  [1, -1, 0, 1, -1, 1, -1, 0],
  [-1, 1, 0, -1, 1, -1, 0, 1],
  [0, 1, -1, 1, 0, -1, 1, -1],
  [1, 0, -1, -1, 1, 1, 0, -1],
  [-1, 0, 1, 1, -1, -1, 1, 0],
  [0, -1, 1, 0, -1, 1, -1, 1],
]

const equation = mathTemplate({
  id: 'st.tv-equation',
  version: 1,
  title: 'Choose the line of best fit',
  level: 2,
  formats: ['mc'],
  space: {
    m: [rat(-2), rat(-3, 2), rat(-4, 5), rat(-3, 5), rat(-1, 2), rat(1, 2), rat(3, 5), rat(4, 5), rat(3, 2), rat(2)],
    b: range(2, 19),
    pat: range(0, 5),
  },
  first: { m: rat(4, 5), b: 4, pat: 4 },
  build: ({ m, b, pat }) => {
    const at = (x: number) => ratToNumber(m) * x + b
    if (![1, 9].every((x) => at(x) >= 1 && at(x) <= 19)) return null
    const points = [1, 2, 3, 4, 6, 7, 8, 9].map((x, i): XY => [x, ratToNumber(roundTo(plus(plus(times(m, x), b), rat(SCATTER[pat]![i]!, 2)), 2))])
    const line = (k: Num, start: number) => `$y = ${dec(k)}x ${start < 0 ? '-' : '+'} ${Math.abs(start)}$`
    const over5 = times(m, 5)
    const size = over5.n < 0 ? rat(-over5.n, over5.d) : over5
    return {
      stimulus: [
        chart({
          kind: 'scatter',
          x: { label: 'x', min: 0, max: 10, step: 1 },
          y: { label: 'y', min: 0, max: 20, step: 2 },
          points,
          ariaLabel: `Scatterplot of eight points: ${listed(points)}.`,
        }),
      ],
      question: 'The scatterplot shows the relationship between two variables, $x$ and $y$. Which equation is the best model for the data?',
      answer: line(m, b),
      because: `The trend meets the $y$-axis near ${b}, and its slope is about ${sayDec(m)}.`,
      pool: [
        {
          value: line(times(m, -1), b),
          slip: 'st_sign_lost',
          why: `The points ${m.n > 0 ? 'rise' : 'fall'} from left to right, so the slope is ${m.n > 0 ? 'positive' : 'negative'}.`,
        },
        {
          value: line(roundTo(ratDiv(rat(1), m), 2), b),
          slip: 'geo_slope_inverted',
          why: `Pick two places on the trend: $y$ changes by about ${sayDec(size)} while $x$ changes by 5.`,
        },
        { value: line(m, -b), slip: 'st_wrong_point', why: `Follow the trend back to $x = 0$: it meets the $y$-axis near ${b}, above 0.` },
      ],
      solution: [`The trend meets the $y$-axis near ${b}.`, `Over 5 units of $x$ it changes by about ${sayDec(over5)}, so the slope is about ${sayDec(m)}.`],
    }
  },
})

const change = mathTemplate({
  id: 'st.tv-rate',
  version: 1,
  title: 'Predicted change from two points of the line',
  level: 2,
  show: showDecimal(2, 1),
  space: {
    p: range(1, 6),
    run: [4, 5, 8, 10],
    m: [rat(3, 2), rat(2), rat(5, 2), rat(3), rat(7, 2), rat(4), rat(9, 2), rat(6, 5), rat(8, 5), rat(12, 5)],
    q: range(5, 30),
    k: [2, 3, 4, 5, 6, 7, 10, 12, 15, 20],
    c: range(0, 4),
  },
  first: { p: 3, run: 10, m: rat(4), q: 17, k: 15, c: 1 },
  build: ({ p, run, m, q, k, c }) => {
    const rise = times(m, run)
    const v = times(m, k)
    if (!isWhole(rise) || k === run || !hasPlaces(v, 1)) return null
    const [r, s] = [p + run, q + rise.n]
    return {
      question: `For ${pair(SETTINGS[c]!)}, the line of best fit passes through $(${p}, ${q})$ and $(${r}, ${s})$. By how much does the predicted $y$-value go up when $x$ goes up by ${k}?`,
      answer: v,
      pool: [
        { value: rise, slip: 'rate_no_division', why: `That is the change for ${run} more in $x$. The question asks about ${k} more.` },
        { value: m, slip: 'st_stopped_early', why: `That is the change for 1 more in $x$. Multiply by ${k}.` },
        { value: ratDiv(rat(k), m), slip: 'rate_inverted', why: `The slope is the change in $y$ over the change in $x$: ${rise.n} over ${run}.` },
        { value: plus(q, v), slip: 'st_other_question', why: `That is a $y$-value, the prediction for $x = ${p + k}$. The question asks only for the change.` },
        { value: rise.n * k, slip: 'rate_no_division', why: `The ${rise.n} is the change for ${run} more in $x$, not for 1 more. Divide by ${run} before you multiply by ${k}.` },
      ],
      solution: [`Slope: $\\frac{${s} - ${q}}{${r} - ${p}} = \\frac{${rise.n}}{${run}} = ${dec(m)}$.`, `For ${k} more in $x$: $${k} \\cdot ${dec(m)} = ${dec(v)}$.`],
    }
  },
})

/** Hard: back from a data point to the line, then along the line. */
const fromPoint = mathTemplate({
  id: 'st.tv-from-point',
  version: 1,
  title: 'From a data point to a prediction',
  level: 3,
  show: 'decimal',
  space: {
    m: [rat(3, 2), rat(5, 2), rat(7, 2), rat(9, 2), rat(6, 5), rat(8, 5), rat(12, 5), rat(14, 5)],
    run: [2, 4, 5, 6, 8, 10],
    /** The line's height at u, and how far the data point is from it. */
    V: range(20, 60),
    g: range(2, 9),
    side: [1, -1],
    u: range(4, 14),
    j: [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12],
    c: range(0, 4),
  },
  first: { m: rat(5, 2), run: 4, V: 31, g: 8, side: 1, u: 8, j: 6, c: 1 },
  build: ({ m, run, V, g, side, u, j, c }) => {
    const rise = times(m, run)
    const move = times(m, j)
    const v = plus(V, move)
    const t = u + j
    const w = V + side * g
    const start = plus(V, times(m, -u))
    // The line meets the y-axis above 0, and a quiz has 100 points.
    if (!isWhole(rise) || !hasPlaces(v, 1) || t < 1 || Math.abs(j) === run || ratToNumber(start) < 3) return null
    if (c === SCORE && Math.max(w, ratToNumber(v)) > 100) return null
    const s = SETTINGS[c]!
    const [where, line] = side > 0 ? ['above', 'below'] : ['below', 'above']
    const steps = Math.abs(j)
    const way = Math.sign(j)
    const tooFast = V + rise.n * j
    const oneJump = V + way * rise.n
    const sign = (n: number) => (n > 0 ? '+' : '-')
    return {
      question: `A scatterplot shows ${pair(s)}. Its line of best fit goes up by ${rise.n} ${s.ys} for every ${run} ${s.one}s. The data point $(${u}, ${w})$ is ${g} ${s.ys} ${where} the line. What $y$-value does the line predict for $x = ${t}$?`,
      answer: v,
      pool: [
        { value: plus(w, move), slip: 'st_actual_for_predicted', why: `That starts from the data point. At $x = ${u}$ the line is ${g} ${line} the point, so start from ${V}.` },
        {
          value: plus(w + side * g, move),
          slip: 'st_sign_lost',
          why: `The point is ${where} the line, so the line is ${side > 0 ? 'lower' : 'higher'} than the point: $${w} ${sign(-side)} ${g}$, not $${w} ${sign(side)} ${g}$.`,
        },
        { value: V, slip: 'st_stopped_early', why: `That is the prediction for $x = ${u}$. The question asks for $x = ${t}$.` },
        ...(tooFast > 0 ? [{ value: tooFast, slip: 'rate_no_division', why: `The line goes up by ${rise.n} for ${run} more in $x$, not for 1 more. Divide by ${run} first.` }] : []),
        { value: times(m, t), slip: 'st_part_left_out', why: `That is the slope times ${t}. The line does not start at 0, so go on from a height you know.` },
        ...(oneJump > 0 ? [{ value: oneJump, slip: 'st_step_count', why: `That moves ${run} along $x$. From ${u} to ${t} it is ${steps}.` }] : []),
        ...(way < 0 ? [{ value: plus(V, times(m, steps)), slip: 'st_direction_reversed', why: `From $x = ${u}$ to $x = ${t}$ is a step back, so the prediction goes down.` }] : []),
      ],
      solution: [
        `At $x = ${u}$ the line is ${g} ${line} the point: $${w} ${sign(-side)} ${g} = ${V}$.`,
        `Slope: $${rise.n} \\div ${run} = ${dec(m)}$.`,
        `From $x = ${u}$ to $x = ${t}$: $${V} ${sign(j)} ${steps} \\cdot ${dec(m)} = ${dec(v)}$.`,
      ],
    }
  },
})

export default defineSatItems({ skill: 'psda.two-var-data', templates: [predict, slope, residual, model, equation, change, fromPoint].map(finish) })
