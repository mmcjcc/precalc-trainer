import { defineSatItems } from '../../define'
import { dec, gcd, mathTemplate, num, range, rat } from '../../math/kit'
import type { SatStimulus } from '../../types'
import { drawnAs, finish, typesExactly, upper } from './data.helpers'

/** A group sorted two ways: its name, one of them, the names of the two sortings, the rows and the columns. */
interface Sorted {
  all: string
  one: string
  by: readonly [string, string]
  rows: readonly [string, string]
  cols: readonly [string, string]
}
const TABLES: readonly Sorted[] = [
  { all: 'students at a school', one: 'student', by: ['grade', 'lunch'], rows: ['Grade 9', 'Grade 10'], cols: ['Buys lunch', 'Brings lunch'] },
  { all: 'customers at a cafe', one: 'customer', by: ['size', 'drink'], rows: ['Small', 'Large'], cols: ['Coffee', 'Tea'] },
  { all: 'members of a gym', one: 'member', by: ['time', 'activity'], rows: ['Morning', 'Evening'], cols: ['Swimming', 'Weights'] },
  { all: 'books in a library order', one: 'book', by: ['type', 'cover'], rows: ['Fiction', 'Nonfiction'], cols: ['Hardcover', 'Paperback'] },
  { all: 'visitors to a museum', one: 'visitor', by: ['age', 'tour'], rows: ['Adult', 'Child'], cols: ['Guided', 'Unguided'] },
]

const twoWay = (t: Sorted, a: number, b: number, d: number, e: number): SatStimulus => ({
  kind: 'figure',
  figure: {
    kind: 'table',
    spec: {
      caption: `${upper(t.all)}, by ${t.by[0]} and ${t.by[1]}`,
      head: ['', ...t.cols, 'Total'],
      rows: [
        [t.rows[0], a, b, a + b],
        [t.rows[1], d, e, d + e],
        ['Total', a + d, b + e, a + b + d + e],
      ].map((r) => r.map(String)),
      rowHeads: true,
    },
  },
})

/** 24/60 = 2/5, or 7/15 alone when it is in lowest terms. 101/200 is too long for the answer box, so 0.505 stands beside it. */
const fraction = (a: number, b: number) => {
  const v = rat(a, b)
  return `$\\frac{${a}}{${b}}${gcd(a, b) === 1 ? '' : ` = ${num(v)}`}${`${v.n}/${v.d}`.length > 5 && typesExactly(v) ? ` = ${dec(v)}` : ''}$`
}

const CELLS = { a: range(6, 60, 2), b: range(6, 60, 3), d: range(6, 60, 4), e: range(6, 60, 5), c: range(0, 4) }

/** 101/120 cannot be typed exactly, so such a table is not drawn. */
const table = drawnAs({
  id: 'st.pr-table',
  version: 1,
  title: 'Probability from a two-way table',
  level: 1,
  space: CELLS,
  first: { a: 50, b: 30, d: 34, e: 6, c: 0 },
  build: ({ a, b, d, e, c }) => {
    const N = a + b + d + e
    if (![60, 80, 100, 120, 150, 200].includes(N)) return null
    const t = TABLES[c]!
    const [col, other] = t.cols
    return {
      stimulus: [twoWay(t, a, b, d, e)],
      question: `The table shows the ${t.all}, by ${t.by[0]} and ${t.by[1]}. One ${t.one} is chosen at random. What is the probability that the ${t.one} is in the “${col}” column?`,
      answer: rat(a + d, N),
      pool: [
        { value: rat(a, N), slip: 'st_table_total', why: `${a} counts only the ${t.rows[0]} row. The column total is ${a + d}.` },
        { value: rat(a + b, N), slip: 'st_table_total', why: `${a + b} is the total of the ${t.rows[0]} row. Read the “${col}” column.` },
        { value: rat(b + e, N), slip: 'st_complement', why: `That is the other column, “${other}”.` },
        ...(a + d < b + e
          ? [{ value: rat(a + d, b + e), slip: 'geo_part_to_part_for_whole', why: `Divide by everyone in the table, ${N}, not by the other column.` }]
          : []),
      ],
      solution: [`Column total: ${a + d}.`, `Grand total: ${N}.`, `Probability: ${fraction(a + d, N)}.`],
    }
  },
}, (built, { a, b, d, e }) => (typesExactly(rat(a + d, a + b + d + e)) ? built : null))

const condition = mathTemplate({
  id: 'st.pr-cond',
  version: 1,
  title: 'Probability with a condition',
  level: 2,
  space: CELLS,
  first: { a: 60, b: 15, d: 54, e: 11, c: 1 },
  build: ({ a, b, d, e, c }) => {
    const N = a + b + d + e
    const row = a + b
    if (row > 100 || N % 10 !== 0 || row % 5 !== 0) return null
    const t = TABLES[c]!
    const [col, other] = t.cols
    return {
      stimulus: [twoWay(t, a, b, d, e)],
      question: `The table shows the ${t.all}, by ${t.by[0]} and ${t.by[1]}. One ${t.one} is chosen at random from the “${t.rows[0]}” row. What is the probability that the ${t.one} is in the “${col}” column?`,
      answer: rat(a, row),
      pool: [
        { value: rat(a, N), slip: 'st_table_total', why: `The choice is made only from the ${t.rows[0]} row, so divide by ${row}, not by ${N}.` },
        { value: rat(a, a + d), slip: 'st_table_total', why: `That starts from the “${col}” column. The ${t.one} is chosen from the ${t.rows[0]} row.` },
        { value: rat(b, row), slip: 'st_complement', why: `That is the probability of “${other}”.` },
        ...(a < b ? [{ value: rat(a, b), slip: 'geo_part_to_part_for_whole', why: `Divide by the whole ${t.rows[0]} row, $${a} + ${b} = ${row}$.` }] : []),
      ],
      solution: [`Row total: ${row}.`, `In the “${col}” column of that row: ${a}.`, `Probability: ${fraction(a, row)}.`],
    }
  },
})

const missing = mathTemplate({
  id: 'st.pr-missing',
  version: 1,
  title: 'A count from a probability',
  level: 3,
  whole: true,
  space: { q: range(3, 9), p: range(1, 8), k: range(3, 20), c: range(0, 4) },
  first: { q: 5, p: 2, k: 20, c: 2 },
  build: ({ q, p, k, c }) => {
    if (p >= q || gcd(p, q) > 1 || 2 * p === q) return null
    const rest = q - p
    const b = rest * k
    const t = TABLES[c]!
    const [row] = t.rows
    const [col, other] = t.cols
    return {
      question: `A table sorts the ${t.all} by ${t.by[0]} and ${t.by[1]}. In the “${row}” row, every ${t.one} is counted under either “${col}” or “${other}”, and ${b} of them are under “${other}”. If one ${t.one} is chosen at random from the “${row}” row, the probability that the ${t.one} is under “${col}” is $\\frac{${p}}{${q}}$. How many in the “${row}” row are under “${col}”?`,
      answer: p * k,
      pool: [
        { value: rat(b * p, q), slip: 'geo_part_to_part_for_whole', why: `$\\frac{${p}}{${q}}$ is a fraction of the whole row. The ${b} are the other $\\frac{${rest}}{${q}}$.` },
        { value: q * k, slip: 'st_other_question', why: `That is the whole “${row}” row. The question asks for “${col}” only.` },
        { value: rat(b * rest, p), slip: 'st_ratio_inverted', why: `${b} is ${rest} of the ${q} shares, so one share is ${k}. “${col}” has ${p}.` },
        { value: k, slip: 'st_stopped_early', why: `That is one share. “${col}” has ${p} shares.` },
        { value: b, slip: 'st_other_question', why: `That is the number under “${other}”, which is given. The question asks for “${col}”.` },
        {
          value: b + p - rest,
          slip: 'st_added_not_multiplied',
          why: `The two counts are in the ratio ${p} to ${rest}. That does not make them ${Math.abs(p - rest)} apart.`,
        },
      ],
      solution: [
        `“${other}” is $\\frac{${q}}{${q}} - \\frac{${p}}{${q}} = \\frac{${rest}}{${q}}$ of the row.`,
        `$${b} \\div ${rest} = ${k}$ for each of the ${q} equal shares.`,
        `$${p} \\cdot ${k} = ${p * k}$.`,
      ],
    }
  },
})

const BAGS: readonly (readonly [things: string, holder: string, one: string, colors: readonly [string, string, string]])[] = [
  ['marbles', 'bag', 'marble', ['red', 'green', 'blue']],
  ['pens', 'drawer', 'pen', ['black', 'blue', 'red']],
  ['raffle tickets', 'box', 'ticket', ['yellow', 'white', 'pink']],
  ['beads', 'jar', 'bead', ['silver', 'gold', 'copper']],
]

const not = mathTemplate({
  id: 'st.pr-not',
  version: 1,
  title: 'Probability of “not”',
  level: 1,
  space: { a: range(3, 18), b: range(2, 15), d: range(2, 15), c: range(0, 3) },
  first: { a: 15, b: 6, d: 13, c: 0 },
  build: ({ a, b, d, c }) => {
    const N = a + b + d
    if (N > 40 || new Set([a, b, d]).size < 3) return null
    const [things, holder, one, [p, q, r]] = BAGS[c]!
    return {
      question: `A ${holder} holds ${a} ${p}, ${b} ${q} and ${d} ${r} ${things}. One ${one} is taken at random. What is the probability that it is not ${p}?`,
      answer: rat(b + d, N),
      pool: [
        { value: rat(a, N), slip: 'st_complement', why: `That is the probability that it is ${p}.` },
        { value: rat(2, 3), slip: 'st_equal_parts', why: 'The three colors are not equally common. Count the pieces, not the colors.' },
        { value: rat(b, N), slip: 'st_table_total', why: `${upper(r)} ones are not ${p} either: $${b} + ${d} = ${b + d}$.` },
        { value: rat(a + b, N), slip: 'st_other_question', why: `That is the probability that it is not ${r}. The question asks for not ${p}.` },
      ],
      solution: [`Not ${p}: $${b} + ${d} = ${b + d}$.`, `All: ${N}.`, `Probability: ${fraction(b + d, N)}.`],
    }
  },
})

export default defineSatItems({ skill: 'psda.probability', templates: [table, not, condition, missing].map(finish) })
