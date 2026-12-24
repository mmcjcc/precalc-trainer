import { defineSatItems } from '../../define'
import { dec, mathTemplate, range, rat, say } from '../../math/kit'
import { drawnAs, finish, roundTo } from './data.helpers'

/** The population, one word for its members, where they are, and what some of them do. */
interface Survey {
  all: string
  them: string
  where: string
  /** "compost at home": reads on after "that", "do not" and a number of them. */
  trait: string
}
const SURVEYS: readonly Survey[] = [
  { all: 'households in a town', them: 'households', where: 'in the town', trait: 'compost at home' },
  { all: 'students at a college', them: 'students', where: 'at the college', trait: 'work part time' },
  { all: 'members of a union', them: 'members', where: 'of the union', trait: 'favor a new schedule' },
  { all: 'trees in a park', them: 'trees', where: 'in the park', trait: 'show leaf damage' },
  { all: 'phones from a factory', them: 'phones', where: 'from the factory', trait: 'have a scratched case' },
]
/** 12,000 in a sentence. */
const many = (n: number) => say(n, { commas: true })
/** 12{,}000 in a formula. */
const manyTex = (n: number) => many(n).replace(/,/g, '{,}')

const estimate = mathTemplate({
  id: 'st.sm-estimate',
  version: 1,
  title: 'From a sample to the population',
  level: 1,
  whole: true,
  space: { n: [40, 50, 60, 80, 100, 120, 125, 150, 200, 250], k: range(6, 90, 2), f: [8, 10, 12, 15, 20, 24, 30, 40], c: range(0, 4) },
  first: { n: 150, k: 14, f: 30, c: 3 },
  build: ({ n, k, f, c }) => {
    if (k >= n || 2 * k === n) return null
    const N = n * f
    const { all, them, trait } = SURVEYS[c]!
    return {
      question: `There are ${many(N)} ${all}. In a random sample of ${n} of them, ${k} ${trait}. Based on the sample, about how many of all ${many(N)} ${them} ${trait}?`,
      answer: k * f,
      pool: [
        { value: (n - k) * f, slip: 'st_complement', why: `That estimates the ones that do not: $${n} - ${k} = ${n - k}$ in the sample.` },
        { value: N - n + k, slip: 'st_added_not_multiplied', why: `The population is ${f} times the sample. Multiply ${k} by ${f}; do not add the difference.` },
        { value: k, slip: 'st_stopped_early', why: 'That is the count in the sample. Scale it up to the population.' },
        { value: rat(k * N, n - k), slip: 'geo_part_to_part_for_whole', why: `Compare ${k} with the whole sample of ${n}.` },
        { value: k + f, slip: 'st_added_not_multiplied', why: `That adds ${f}. The population is ${f} times as large as the sample, so multiply.` },
        { value: rat(k * N, 100), slip: 'st_percent_as_amount', why: `That takes ${k}% of ${many(N)}. The ${k} is a count out of ${n}, not a percent.` },
      ],
      solution: [`Share in the sample: $\\frac{${k}}{${n}}$.`, `$${manyTex(N)} \\div ${n} = ${f}$, so scale by ${f}.`, `$${k} \\cdot ${f} = ${k * f}$.`],
    }
  },
})

/** The margin of error of a random sample of n, in whole percentage points, when p percent say yes. */
const marginOf = (n: number, p = 50) => Math.round(196 * Math.sqrt((p * (100 - p)) / 10_000 / n))

const interval = drawnAs({
  id: 'st.sm-interval',
  version: 1,
  title: 'What a margin of error says',
  level: 2,
  formats: ['mc'],
  space: { p: range(22, 78), m: range(2, 7), n: [200, 300, 400, 500, 800, 1000], c: range(0, 3) },
  first: { p: 75, m: 5, n: 300, c: 1 },
  build: ({ p, m, n, c }) => {
    const { all, them, where, trait } = SURVEYS[c]!
    const between = `between ${p - m}% and ${p + m}%`
    return {
      question: `From a random sample of ${n} ${all}, researchers estimate that ${p}% of all the ${them} ${where} ${trait}, with a margin of error of ${m} percentage points. Which conclusion is the most reasonable?`,
      answer: `It is plausible that ${between} of all the ${them} ${where} ${trait}.`,
      pool: [
        {
          value: `Exactly ${p}% of all the ${them} ${where} ${trait}.`,
          slip: 'st_margin',
          why: `A sample gives an estimate. The margin of ${m} points says how far off it may well be.`,
        },
        {
          value: `It is plausible that ${between} of the ${n} ${them} in the sample ${trait}.`,
          slip: 'st_margin',
          why: 'In the sample the percent is known exactly. The interval is about the whole population.',
        },
        {
          value: `The data for ${m}% of the ${n} ${them} in the sample are wrong.`,
          slip: 'st_margin',
          why: 'The margin comes from sampling by chance. It does not count mistakes in the data.',
        },
      ],
      solution: [`$${p} - ${m} = ${p - m}$ and $${p} + ${m} = ${p + m}$.`, 'The interval describes plausible values for the whole population.'],
    }
  },
}, (built, { p, m, n }) => (m === marginOf(n, p) ? built : null))

const size = drawnAs({
  id: 'st.sm-size',
  version: 1,
  title: 'A smaller margin of error',
  level: 2,
  formats: ['mc'],
  space: { n: [50, 60, 70, 80, 90, 100, 110, 120, 140, 150, 160, 180, 200, 250, 300, 400, 500], f: [4, 5, 6, 8], m: range(4, 14), c: range(0, 2) },
  first: { n: 100, f: 4, m: 10, c: 1 },
  build: ({ n, f, m, c }) => {
    const { all, them } = SURVEYS[c]!
    return {
      question: `A random sample of ${n} ${all} gave an estimate with a margin of error of ${m} percentage points. Which change would most likely give a smaller margin of error?`,
      answer: `Use a random sample of ${n * f} ${them}.`,
      because: 'A larger random sample has less chance variation, so its margin of error is smaller.',
      pool: [
        { value: `Use a random sample of ${n / 2} ${them}.`, slip: 'st_margin', why: 'Fewer in the sample means more chance variation, so a larger margin.' },
        {
          value: `Use the first ${n * f} ${them} that offer to take part.`,
          slip: 'st_sample_quality',
          why: 'Size alone is not enough. A sample that is not random can lean one way, and a margin of error does not describe that.',
        },
        {
          value: `Use the same ${n} ${them} a second time.`,
          slip: 'st_sample_quality',
          why: 'The same sample gives the same information. New random members are needed.',
        },
      ],
      solution: ['The margin of error gets smaller as a random sample gets larger.', `${n * f} is ${f} times ${n}, still chosen at random.`],
    }
  },
}, (built, { n, m }) => (m === marginOf(n) ? built : null))

const count = mathTemplate({
  id: 'st.sm-count',
  version: 1,
  title: 'The greatest plausible count',
  level: 2,
  whole: true,
  space: { N: range(500, 9000, 100), p: range(15, 80), m: range(2, 7), c: range(0, 4) },
  first: { N: 3200, p: 43, m: 4, c: 0 },
  build: ({ N, p, m, c }) => {
    const { all, them, where, trait } = SURVEYS[c]!
    /** So many percent of the population; N is a multiple of 100. */
    const part = (percent: number) => (N / 100) * percent
    return {
      question: `Of the ${many(N)} ${all}, an estimated ${p}% ${trait}, with a margin of error of ${m} percentage points. Based on this, what is the greatest plausible number of ${them} ${where} that ${trait}?`,
      answer: part(p + m),
      pool: [
        { value: part(p), slip: 'st_margin', why: `That is the estimate itself. The margin allows up to ${p + m}%.` },
        { value: part(p) + m, slip: 'st_percent_as_amount', why: `The margin is ${m} percentage points, not ${m} ${them}.` },
        { value: part(p - m), slip: 'st_margin', why: 'That is the least plausible number.' },
        {
          value: roundTo(rat(N * p * (100 + m), 10000), 0),
          slip: 'st_percent_base',
          why: `Add the points first: $${p} + ${m} = ${p + m}$ percent of the whole ${many(N)}.`,
        },
        { value: part(p + 2 * m), slip: 'st_margin', why: `The ${m} points are already the distance on each side. Add them once.` },
        ...(p + 10 * m <= 100
          ? [{ value: part(p + 10 * m), slip: 'st_percent_as_amount', why: `That adds $${dec(rat(m, 10))}$ of the ${them}. A margin of ${m} percentage points is only $${dec(rat(m, 100))}$ of them.` }]
          : []),
        { value: part(100 - p + m), slip: 'st_complement', why: `That is the greatest plausible number that do not ${trait}.` },
      ],
      solution: [`Top of the interval: ${p}% + ${m}% = ${p + m}%.`, `$${dec(rat(p + m, 100))} \\cdot ${manyTex(N)} = ${part(p + m)}$.`],
    }
  },
})

/** Samples with the margin of error such a sample really has (about 100 / √n). */
const SAMPLES = [
  { n: 200, m: 7 },
  { n: 250, m: 6 },
  { n: 400, m: 5 },
  { n: 500, m: 4 },
  { n: 1000, m: 3 },
] as const

/** Hard: from a count in the sample to the least plausible count of the OTHERS in the population. */
const least = mathTemplate({
  id: 'st.sm-least',
  version: 1,
  title: 'The least plausible count of the others',
  level: 3,
  whole: true,
  space: { s: SAMPLES, N: range(8000, 40000, 500), p: range(24, 76), c: range(0, 4) },
  first: { s: SAMPLES[2], N: 12000, p: 35, c: 0 },
  build: ({ s: { n, m }, N, p, c }) => {
    const k = (n * p) / 100
    // At 50% the two groups are the same size, and asking for the others would test nothing.
    if (!Number.isInteger(k) || p === 50) return null
    const { all, them, where, trait } = SURVEYS[c]!
    const others = 100 - p
    const part = (percent: number) => (N / 100) * percent
    return {
      question: `In a random sample of ${many(n)} of the ${many(N)} ${all}, ${k} ${trait}. The margin of error is ${m} percentage points. Based on this, what is the least plausible number of ${them} ${where} that do not ${trait}?`,
      answer: part(others - m),
      pool: [
        { value: part(others + m), slip: 'st_margin', why: `That is the greatest plausible number that do not. For the least, take the ${m} points away.` },
        { value: part(others), slip: 'st_margin', why: `That is the estimate itself, ${others}% of ${many(N)}. The margin allows ${m} points fewer.` },
        { value: part(p - m), slip: 'st_other_question', why: `That is the least plausible number that ${trait}. The question asks about the ones that do not.` },
        { value: part(p + m), slip: 'st_stopped_early', why: `That is the greatest plausible number that ${trait}. Take it away from ${many(N)}.` },
        { value: part(others) - m, slip: 'st_percent_as_amount', why: `The margin is ${m} percentage points, not ${m} ${them}.` },
        { value: rat(n * (others - m), 100), slip: 'st_other_question', why: `That is a count for the ${many(n)} in the sample. The question asks about all ${many(N)} ${them}.` },
        { value: part(others - 2 * m), slip: 'st_margin', why: `The ${m} points are already the distance on each side. Take them away once.` },
      ],
      solution: [
        `In the sample, $${k} \\div ${manyTex(n)} = ${dec(rat(k, n))}$, so ${p}% do and ${others}% do not.`,
        `Bottom of the interval for the ones that do not: ${others}% − ${m}% = ${others - m}%.`,
        `$${dec(rat(others - m, 100))} \\cdot ${manyTex(N)} = ${part(others - m)}$.`,
      ],
    }
  },
})

export default defineSatItems({ skill: 'psda.inference', templates: [estimate, interval, size, count, least].map(finish) })
