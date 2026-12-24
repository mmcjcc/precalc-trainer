import type { ChartSpec } from '@/shared/plot'
import { defineSatItems } from '../../define'
import { dec, mathTemplate, range, rat } from '../../math/kit'
import type { SatStimulus } from '../../types'
import { and, drawnAs, finish, hasPlaces, lower, median, showDecimal, spread, sum, upper } from './data.helpers'

const chart = (spec: ChartSpec): SatStimulus => ({ kind: 'figure', figure: { kind: 'chart', spec } })
const times = (n: number) => `${n} ${n === 1 ? 'time' : 'times'}`

const MEAN: readonly ((M: number, four: string) => string)[] = [
  (M, g) => `Five hikers carry packs with a mean mass of ${M} kilograms. Four of the packs have masses of ${g} kilograms. What is the mass, in kilograms, of the fifth pack?`,
  (M, g) => `A student’s mean score on five quizzes is ${M} points. Four of the scores are ${g}. What is the fifth score?`,
  (M, g) => `The mean number of pages in five booklets is ${M}. Four of them have ${g} pages. How many pages does the fifth have?`,
  (M, g) => `Over five days, a mean of ${M} birds a day visited a feeder. On four of the days there were ${g} birds. How many were there on the fifth day?`,
]
const OFFSETS = range(-7, 7)

const missing = mathTemplate({
  id: 'st.ov-missing',
  version: 1,
  title: 'A missing value from the mean',
  level: 2,
  show: 'decimal',
  space: { M: range(8, 30), d1: OFFSETS, d2: OFFSETS, d3: OFFSETS, d4: OFFSETS, c: range(0, 3) },
  first: { M: 23, d1: 7, d2: 1, d3: 5, d4: 6, c: 1 },
  build: ({ M, d1, d2, d3, d4, c }) => {
    const ds = [d1, d2, d3, d4]
    const over = sum(ds)
    const x = M - over
    const four = ds.map((d) => M + d)
    if (new Set(ds).size < 4 || ds.includes(0) || over === 0 || x <= 1 || four.includes(x) || Math.min(...four) < 1) return null
    const total = sum(four)
    return {
      question: MEAN[c]!(M, and(four)),
      answer: x,
      pool: [
        { value: M, slip: 'st_center_mixed', why: `With ${M} added, the five values total ${total + M}, not ${5 * M}.` },
        { value: rat(total, 4), slip: 'st_center_mixed', why: `That is the mean of the four given values. The five values have to total $5 \\cdot ${M} = ${5 * M}$.` },
        { value: total, slip: 'st_stopped_early', why: `That is the total so far. Subtract it from ${5 * M}.` },
        ...(over < 0
          ? [{ value: -over, slip: 'st_step_count', why: `There are five values, so the total is $5 \\cdot ${M}$, not $4 \\cdot ${M}$.` }]
          : [{ value: over, slip: 'st_stopped_early', why: `The four given values total ${over} more than $4 \\cdot ${M}$. So the fifth one is ${over} below ${M}.` }]),
      ],
      solution: [`Total of five: $5 \\cdot ${M} = ${5 * M}$.`, `Total of four: ${total}.`, `$${5 * M} - ${total} = ${x}$.`],
    }
  },
})

/** The last number is the greatest one the values may start at: not every home on a street has 3 pets or more. */
const COUNTED: readonly (readonly [what: string, of: string, from: number])[] = [
  ['the number of pets in each home on a street', 'pets', 1],
  ['the number of goals a team scored in each match', 'goals', 1],
  ['the number of siblings of each student in a class', 'siblings', 1],
  ['the number of books each member read in a month', 'books', 4],
  ['the number of eggs in each nest', 'eggs', 4],
]
const believable = (s: number, c: number) => s <= COUNTED[c]![2]

const dotCount = (n: number) => (n === 0 ? 'no dots' : n === 1 ? '1 dot' : `${n} dots`)
const dotsAt = (values: readonly number[], counts: readonly number[]) => values.map((v, i) => `${v}: ${dotCount(counts[i]!)}`).join(', ')

const HEIGHT = range(0, 6)

const dots = drawnAs({
  id: 'st.ov-dots',
  version: 1,
  title: 'Median from a dot plot',
  level: 1,
  show: showDecimal(1, 1),
  space: { s: range(0, 3), f0: HEIGHT, f1: HEIGHT, f2: HEIGHT, f3: HEIGHT, f4: HEIGHT, f5: HEIGHT, c: range(0, 4) },
  first: { s: 3, f0: 3, f1: 2, f2: 2, f3: 4, f4: 0, f5: 2, c: 4 },
  build: ({ s, f0, f1, f2, f3, f4, f5, c }) => {
    const f = [f0, f1, f2, f3, f4, f5]
    const n = sum(f)
    const most = Math.max(...f)
    if (n % 2 === 0 || n < 11 || n > 21 || f0 === 0 || f5 === 0 || f.filter((k) => k === most).length > 1) return null
    const values = f.map((_, i) => s + i)
    const data = spread(values, f)
    const middle = (n + 1) / 2
    const m = data[middle - 1]!
    const mode = values[f.indexOf(most)]!
    if (m === mode) return null
    const [what, of] = COUNTED[c]!
    const upTo = values.filter((v) => v <= m).map((v, i) => `${i === 0 ? dotCount(f0) : sum(f.slice(0, i + 1))} up to ${v}`)
    return {
      stimulus: [
        chart({
          kind: 'dot',
          axis: { label: `Number of ${of}`, min: s, max: s + 5, step: 1 },
          values: data,
          ariaLabel: `Dot plot of ${what}. Dots at each number of ${of}: ${dotsAt(values, f)}.`,
        }),
      ],
      question: `The dot plot shows ${what}. What is the median number of ${of}?`,
      answer: m,
      pool: [
        { value: mode, slip: 'st_center_mixed', why: `${mode} is the most common value. The median is the middle dot, number ${middle} of ${n}.` },
        { value: rat(2 * s + 5, 2), slip: 'st_center_mixed', why: 'That is the middle of the axis. Count dots, not numbers on the axis.' },
        { value: rat(sum(data), n), slip: 'st_center_mixed', why: 'That is the mean (rounded). The median is the middle value when the dots are in order.' },
        { value: 5, slip: 'st_center_for_spread', why: 'That is the range, the greatest value minus the least.' },
      ],
      solution: [`There are ${n} dots, so the middle one is number ${middle}.`, `Count from the left: ${upTo.join(', ')}.`, `Dot ${middle} is at ${m}.`],
    }
  },
}, (built, { s, c }) => (believable(s, c) ? built : null))

const SEVEN = ['the ages, in years, of the seven members of a choir group', 'the prices, in dollars, of seven used games', 'the times, in minutes, of seven runners']
const GAP = range(1, 4)

/** `d`: 0 an end value moves outward, 1 an end value moves past the middle, 2 both end values move outward by as much. */
const outlier = mathTemplate({
  id: 'st.ov-outlier',
  version: 1,
  title: 'A value changes',
  level: 2,
  formats: ['mc'],
  space: { b: range(10, 40), g1: GAP, g2: GAP, g3: GAP, g4: GAP, g5: GAP, g6: GAP, e: [7, 14, 21, 28, 35], side: ['high', 'low'], c: range(0, 2), d: range(0, 2) },
  first: { b: 34, g1: 2, g2: 3, g3: 1, g4: 2, g5: 3, g6: 4, e: 28, side: 'high', c: 1, d: 0 },
  build: ({ b, g1, g2, g3, g4, g5, g6, e, side, c, d = 0 }) => {
    const list = [b]
    for (const g of [g1, g2, g3, g4, g5, g6]) list.push(list[list.length - 1]! + g)
    const high = side === 'high'
    const [least, most, middle] = [list[0]!, list[6]!, list[3]!]
    const old = high ? most : least
    const now = high === (d !== 1) ? old + e : old - e
    const fresh = d === 2 ? [least - e, ...list.slice(1, 6), most + e] : list.map((v) => (v === old ? now : v))
    fresh.sort((x, y) => x - y)
    const middleNow = fresh[3]!
    if (fresh[0]! < 1 || new Set(fresh).size < 7 || (d === 1) !== (middleNow !== middle)) return null
    // A choir member is not 4 years old, and not 110.
    if (c === 0 && (fresh[0]! < 6 || fresh[6]! > 90)) return null
    // With both ends moved the word is only one of the wrong directions.
    const up = now > old ? 'increase' : 'decrease'
    const texts = {
      mean: `The mean will ${up}, and the median will stay the same.`,
      median: `The median will ${up}, and the mean will stay the same.`,
      both: `The mean and the median will both ${up}.`,
      neither: 'The mean and the median will both stay the same.',
    }
    const right = (['mean', 'both', 'neither'] as const)[d]!
    const total = `The total changes by ${e}, so the mean changes by $${e} \\div 7 = ${e / 7}$.`
    const cancel = `One value goes down by ${e} and the other goes up by ${e}, so the total and the mean stay the same.`
    const still = `The 4th value in order is still ${middle}.`
    const moved = `The new list in order is ${fresh.join(', ')}. Its 4th value is ${middleNow}, not ${middle}.`
    const whys: Record<keyof typeof texts, string> = [
      {
        mean: '',
        median: `The mean uses every value, so it moves. The median is the 4th value in order, still ${middle}.`,
        both: `Only one end value moved. The middle value is still ${middle}.`,
        neither: total,
      },
      { mean: moved, median: `The mean uses every value. ${total}`, both: '', neither: total },
      { mean: cancel, median: `Only the two end values moved. ${still}`, both: `One value goes down by ${e} and the other goes up by ${e}. The total is the same, and so is the 4th value.`, neither: '' },
    ][d]!
    const change = d === 2 ? `The values ${least} and ${most} were mistakes and are changed to ${least - e} and ${most + e}.` : `The value ${old} was a mistake and is changed to ${now}.`
    return {
      question: `The list ${list.join(', ')} gives ${SEVEN[c]!}. ${change} How do the mean and the median change?`,
      answer: texts[right],
      because: [
        `The total changes, so the mean ${up}s. ${still}`,
        `The total changes, so the mean ${up}s. The 4th value in order is now ${middleNow}, not ${middle}.`,
        `The two changes cancel in the total, so the mean stays. ${still}`,
      ][d]!,
      pool: (['median', 'both', 'neither', 'mean'] as const)
        .filter((k) => k !== right)
        .map((k) => ({ value: texts[k], slip: k === 'median' ? 'st_center_mixed' : 'st_outlier', why: whys[k] })),
      solution: [
        d === 1 ? `Median: the 4th of 7 values was ${middle}. In the new list, ${fresh.join(', ')}, it is ${middleNow}.` : `Median: the 4th of 7 values is ${middle} before and after.`,
        d === 2 ? `Mean: the total changes by $${e} - ${e} = 0$, so the mean stays the same.` : `Mean: the total changes by ${e}, so the mean changes by ${e / 7}.`,
      ],
    }
  },
})

const BOXED: readonly (readonly [what: string, axis: string])[] = [
  ['the ages of the players in a chess league', 'Age (years)'],
  ['the lengths, in minutes, of the talks at a conference', 'Length (minutes)'],
  ['the heights, in centimeters, of the seedlings in a tray', 'Height (centimeters)'],
  ['the numbers of customers a cafe served each hour', 'Customers in an hour'],
]

const box = mathTemplate({
  id: 'st.ov-box',
  version: 1,
  title: 'Read a box plot',
  level: 1,
  space: { mn: range(2, 30, 2), a: range(2, 12, 2), b: range(2, 10, 2), d: range(2, 10, 2), e: range(2, 14, 2), c: range(0, 3) },
  first: { mn: 12, a: 12, b: 4, d: 8, e: 8, c: 0 },
  build: ({ mn, a, b, d, e, c }) => {
    const [q1, m, q3, max] = [mn + a, mn + a + b, mn + a + b + d, mn + a + b + d + e]
    if (b === d || max > 60) return null
    const [what, axis] = BOXED[c]!
    return {
      stimulus: [
        chart({
          kind: 'box',
          axis: { label: axis, min: mn - 2, max: max + 2, step: 2 },
          plots: [{ min: mn, q1, median: m, q3, max }],
          ariaLabel: `Box plot of ${what}. The left end is at ${mn}, the box goes from ${q1} to ${q3} with a line at ${m}, and the right end is at ${max}.`,
        }),
      ],
      question: `The box plot summarizes ${what}. What is the interquartile range?`,
      answer: b + d,
      pool: [
        { value: max - mn, slip: 'st_spread_mixed', why: 'That is the range, from the end of one whisker to the other. The interquartile range is the length of the box.' },
        { value: b, slip: 'st_spread_mixed', why: 'That is the box up to the median line. Go on to the right edge.' },
        { value: q3, slip: 'st_center_for_spread', why: `That is the upper quartile. Subtract the lower quartile, ${q1}.` },
        { value: m, slip: 'st_center_for_spread', why: 'That is the median, the line inside the box. The question asks for a spread.' },
        { value: d, slip: 'st_spread_mixed', why: 'That is only the part of the box after the median line. Start at the left edge.' },
      ],
      solution: [`Box edges: ${q1} and ${q3}.`, `$${q3} - ${q1} = ${b + d}$.`],
    }
  },
})

/** Dots over five values in a row: two symmetric shapes, with the same mean and the same range. */
const SHAPES: readonly (readonly [readonly number[], readonly number[]])[] = [
  [[1, 2, 6, 2, 1], [4, 2, 0, 2, 4]],
  [[1, 3, 5, 3, 1], [5, 1, 1, 1, 5]],
  [[1, 1, 8, 1, 1], [3, 2, 2, 2, 3]],
  [[1, 2, 7, 2, 1], [4, 1, 3, 1, 4]],
  [[2, 2, 6, 2, 2], [5, 2, 0, 2, 5]],
  [[1, 4, 4, 4, 1], [4, 3, 0, 3, 4]],
  [[1, 2, 8, 2, 1], [3, 3, 1, 3, 3]],
  [[1, 3, 6, 3, 1], [6, 1, 0, 1, 6]],
  [[2, 3, 5, 3, 2], [6, 1, 1, 1, 6]],
  [[1, 1, 9, 1, 1], [4, 2, 1, 2, 4]],
]
const variance = (f: readonly number[]) => sum(f.map((n, i) => n * (i - 2) ** 2)) / sum(f)

const sd = mathTemplate({
  id: 'st.ov-sd',
  version: 1,
  title: 'Compare two spreads',
  level: 2,
  formats: ['mc'],
  space: { s: range(0, 20), k: range(0, 9), flip: [0, 1], w: [['Group A', 'Group B'], ['Class 1', 'Class 2'], ['Set P', 'Set Q']] },
  first: { s: 2, k: 2, flip: 1, w: ['Group A', 'Group B'] },
  build: ({ s, k, flip, w }) => {
    const pair = SHAPES[k]!
    const [x, y] = flip ? [pair[1], pair[0]] : pair
    const [A, B] = w as [string, string]
    const [big, small] = variance(x) > variance(y) ? [A, B] : [B, A]
    const values = range(s, s + 4)
    const plot = (name: string, f: readonly number[]) =>
      chart({
        kind: 'dot',
        title: name,
        axis: { label: 'Value', min: s, max: s + 4, step: 1 },
        values: spread(values, f),
        ariaLabel: `Dot plot for ${name}. Dots at each value: ${dotsAt(values, f)}.`,
      })
    return {
      stimulus: [plot(A, x), plot(B, y)],
      question: `The dot plots show the data for ${A} and ${B}. Which statement compares the standard deviations of the two data sets?`,
      answer: `The standard deviation of ${big} is greater than that of ${small}.`,
      pool: [
        {
          value: `The standard deviation of ${small} is greater than that of ${big}.`,
          slip: 'st_spread_mixed',
          why: `Most dots near the middle means values close to the mean, which is a small spread. ${small} has that shape.`,
        },
        {
          value: 'The standard deviations are equal because the ranges are equal.',
          slip: 'st_spread_mixed',
          why: 'The range uses only the two end values. The standard deviation uses every dot.',
        },
        {
          value: 'The standard deviations are equal because the means are equal.',
          slip: 'st_center_for_spread',
          why: 'The mean says where the center is. The standard deviation says how far the values are from it.',
        },
      ],
      solution: [`Both sets have mean ${s + 2} and range 4.`, `${big} has more dots at the ends and fewer in the middle, so its values are farther from the mean.`],
    }
  },
})

const COUNT = range(1, 9)

const frequency = drawnAs({
  id: 'st.ov-freq',
  version: 1,
  title: 'Mean from a frequency table',
  level: 2,
  show: showDecimal(3, 2),
  space: { s: range(0, 4), f0: COUNT, f1: COUNT, f2: COUNT, f3: COUNT, c: range(0, 4) },
  first: { s: 2, f0: 9, f1: 1, f2: 6, f3: 9, c: 4 },
  build: ({ s, f0, f1, f2, f3, c }) => {
    const f = [f0, f1, f2, f3]
    const n = sum(f)
    if (![10, 16, 20, 25].includes(n)) return null
    const v = f.map((_, i) => s + i)
    const total = sum(v.map((x, i) => x * f[i]!))
    const mean = rat(total, n)
    if (!hasPlaces(mean, 2) || 2 * total === (2 * s + 3) * n) return null
    const [what, of] = COUNTED[c]!
    return {
      stimulus: [
        {
          kind: 'figure',
          figure: { kind: 'table', spec: { caption: upper(what), head: [`Number of ${of}`, 'Frequency'], rows: v.map((x, i) => [String(x), String(f[i])]), rowHeads: true } },
        },
      ],
      question: `The table shows ${what}. What is the mean number of ${of}?`,
      answer: mean,
      pool: [
        {
          value: rat(2 * s + 3, 2),
          slip: 'st_frequency_ignored',
          why: `That treats each row as one item. The value ${v[0]} occurs ${times(f0)} and ${v[3]} occurs ${times(f3)}.`,
        },
        { value: median(spread(v, f)), slip: 'st_center_mixed', why: 'That is the median, the middle value. The mean is the total divided by the number of data values.' },
        { value: rat(total, 4), slip: 'st_frequency_ignored', why: `Divide by the number of data values, ${n}, not by the 4 rows.` },
        { value: rat(n, 4), slip: 'st_frequency_ignored', why: 'That is the average of the counts. Multiply each value by its count first.' },
        { value: rat(sum(v), n), slip: 'st_frequency_ignored', why: `That adds each value only once and then divides by ${n}. Count each value as often as it occurs.` },
      ],
      solution: [`Total: $${v.map((x, i) => `${x} \\cdot ${f[i]}`).join(' + ')} = ${total}$.`, `Number of values: ${n}.`, `$${total} \\div ${n} = ${dec(mean)}$.`],
    }
  },
}, (built, { s, c }) => (believable(s, c) ? built : null))

const BARS: readonly (readonly [what: string, axis: string, of: string])[] = [
  ['the masses, in grams, of a sample of shells', 'Mass (grams)', 'shells'],
  ['the waiting times, in minutes, at a clinic', 'Waiting time (minutes)', 'patients'],
  ['the ages, in years, of the people on a tour', 'Age (years)', 'people'],
  ['the lengths, in centimeters, of the fish in a pond', 'Length (centimeters)', 'fish'],
]
const BAR = range(1, 12)

/** The total, the number of the middle value, the running totals, the bar with the median and the tallest bar. */
function readBars(f: readonly number[]) {
  const n = sum(f)
  const k = (n + 1) / 2
  const running = f.map((_, j) => sum(f.slice(0, j + 1)))
  return { n, k, running, i: running.findIndex((r) => r >= k), tallest: f.indexOf(Math.max(...f)) }
}

/**
 * How many of a hundred draws are kept, by the tallest bar and the bar with the median, counted from the nearer end. Then the
 * median is in the middle bar, in the tallest bar and in the one beside the tallest in about a third of the questions each.
 */
const KEPT: Record<string, number> = { '0-1': 85, '0-2': 60, '1-1': 70, '1-2': 25, '2-2': 25 }
const keptOf = (tallest: number, i: number) => KEPT[tallest > 2 || (tallest === 2 && i > 2) ? `${4 - tallest}-${4 - i}` : `${tallest}-${i}`] ?? 100

const histogram = drawnAs({
  id: 'st.ov-hist',
  version: 1,
  title: 'The interval with the median',
  level: 3,
  formats: ['mc'],
  space: { st: [0, 10, 20, 50], wd: [5, 10, 20], f0: BAR, f1: BAR, f2: BAR, f3: BAR, f4: BAR, c: range(0, 3), u: range(0, 99) },
  first: { st: 10, wd: 10, f0: 1, f1: 12, f2: 1, f3: 10, f4: 5, c: 3, u: 0 },
  build: ({ st, wd, f0, f1, f2, f3, f4, c }) => {
    const f = [f0, f1, f2, f3, f4]
    const { n, k, running, i, tallest } = readBars(f)
    const most = f[tallest]!
    if (n % 2 === 0 || n < 21 || n > 45 || f.filter((x) => x === most).length > 1 || (c === 2 && st + 5 * wd > 100)) return null
    const from = (j: number) => st + j * wd
    const interval = (j: number) => `At least ${from(j)} but less than ${from(j + 1)}`
    const [what, axis, of] = BARS[c]!
    return {
      stimulus: [
        chart({
          kind: 'histogram',
          x: { label: axis, min: st, max: from(5), step: wd },
          y: { label: `Number of ${of}`, min: 0, max: most > 8 ? most + (most % 2) : most, step: most > 8 ? 2 : 1 },
          bins: f.map((count, j) => ({ from: from(j), to: from(j + 1), count })),
          ariaLabel: `Histogram of ${what}. Heights of the five bars: ${f.map((count, j) => `${from(j)} to ${from(j + 1)}: ${count}`).join(', ')}.`,
        }),
      ],
      question: `The histogram shows ${what}. Each bar includes its left endpoint and leaves out its right one. In which interval is the median?`,
      answer: interval(i),
      pool: [
        ...[0, 1, 2, 3, 4]
          .filter((j) => j !== i)
          .map((j) =>
            j === tallest
              ? { value: interval(j), slip: 'st_center_mixed', why: `The tallest bar holds the most values, not the middle one. The middle is value ${k} of ${n}.` }
              : j === 2
                ? { value: interval(j), slip: 'st_center_mixed', why: 'That is the middle of the axis. Count the values in the bars.' }
                : {
                    value: interval(j),
                    slip: 'st_step_count',
                    why:
                      j < i
                        ? `Up to the end of this bar there are only ${running[j]} values. The middle one is number ${k}, further right.`
                        : `The bars before this one already hold ${running[j - 1]} values. The middle one is number ${k}, further left.`,
                  },
          ),
      ],
      solution: [`Number of values: $${f.join(' + ')} = ${n}$. The middle one is number ${k}.`, `Running totals: ${running.join(', ')}.`, `Value ${k} is ${lower(interval(i))}.`],
    }
  },
}, (built, { st, wd, f0, f1, f2, f3, f4, c, u }) => {
  const { i, tallest } = readBars([f0, f1, f2, f3, f4])
  // The fish are 10 to 60 centimeters long.
  return u >= keptOf(tallest, i) || (c === 3 && (st < 10 || st + 5 * wd > 60)) ? null : built
})

export default defineSatItems({ skill: 'psda.one-var-data', templates: [dots, box, missing, outlier, sd, frequency, histogram].map(finish) })
