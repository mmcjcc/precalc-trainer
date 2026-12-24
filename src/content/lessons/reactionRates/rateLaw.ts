/** kr.rateLaw: orders from three trials, then k, its unit, and the rate at two new concentrations. */
import { makePart, planOf, rounded } from '@/content/parts/build'
import { fixed, pretty, sci, tex, toFigs } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { RATE_UNIT } from './rate'

const TWO = { figs: 2 } as const
type Two = readonly [number, number]

export interface Trials {
  /** Coefficients of A, B and D. */
  coefficients: readonly [number, number, number]
  orders: Two
  /** [A] and [B] in trial 1, mol/L. */
  first: Two
  /** What trial 2 multiplies [A] by, and trial 3 [B]. */
  times: Two
  k: number
  /** [A] and [B] of the last part. */
  at: Two
}

/** Drops the binary dust of a product of decimals. */
const clean = (x: number): number => Number(x.toPrecision(12))

const UNITS = [
  { id: 'first', text: '1/s' },
  { id: 'second', text: 'L/(mol·s)' },
  { id: 'third', text: 'L²/(mol²·s)' },
  { id: 'rate', text: RATE_UNIT },
] as const

const COUNT = ['zero', 'one', 'two', 'three']
const GROWS: Record<number, string> = { 1: 'does not change', 2: 'doubles', 3: 'triples', 4: 'becomes four times as large', 9: 'becomes nine times as large' }

/** The three rates as a table prints them: all with two figures or all with three, and all in one way of writing. */
export function rateTexts(rates: readonly number[]): string[] {
  const figs = rates.every((r) => clean(Number(r.toPrecision(2))) === clean(r)) ? 2 : 3
  const small = rates.some((r) => r < 0.001)
  return rates.map((r) => (small ? sci(r, figs) : fixed(r, figs - 1 - Math.floor(Math.log10(r) + 1e-9))))
}

/** Two figures the way a student types them: 60 and not "60.", and 1.3 x 10^2 where the zero of 130 could count. */
const twoFigures = (x: number): string => (x >= 99.5 ? sci(x, 2) : x >= 9.95 ? fixed(x, 0) : toFigs(x, 2))
const about = (x: number) => ({ answer: twoFigures(x), value: x })

export function rateLawDraft({ coefficients, orders, first, times, k, at }: Trials): PartsDraft {
  const [m, n] = orders
  const law = ([a, b]: Two, p = m, q = n) => clean(a ** p * b ** q)
  const rows: Two[] = [first, [clean(first[0] * times[0]), first[1]], [first[0], clean(first[1] * times[1])]]
  const rates = rows.map((row) => clean(k * law(row)))
  const shown = rateTexts(rates)
  const conc = (x: number) => fixed(x, 2)
  const factors: Two = [times[0] ** m, times[1] ** n]
  const total = m + n
  const answer = clean(k * law(at))
  const lead = (c: number) => (c === 1 ? '' : String(c))
  const powers = (a: string, b: string) => [m > 0 ? `(${a})${m > 1 ? `^{${m}}` : ''}` : '', n > 0 ? `(${b})${n > 1 ? `^{${n}}` : ''}` : ''].join('')
  const orderLine = (letter: 'A' | 'B', trial: number, i: 0 | 1) =>
    `From trial 1 to trial ${trial}, [${letter}] ${GROWS[times[i]]!} and the rate ${GROWS[factors[i]]!}. Since $${times[i]}^{${orders[i]}} = ${factors[i]}$, the order in ${letter} is $${orders[i]}$.`
  const growth = 'You gave the number of times the rate grew. The order is the exponent that turns the growth of the concentration into the growth of the rate.'
  const noPowers = 'You divided the rate by [A] times [B]. The orders belong on the concentrations first, as exponents.'
  const right = UNITS[total - 1]!
  return {
    title: 'Rate law from trials',
    prompt: `The rate law of this reaction has the form $\\text{rate} = k[\\text{A}]^{m}[\\text{B}]^{n}$. The orders $m$ and $n$ come from data. The table shows the initial rate in three trials at the same temperature.`,
    display: [`${lead(coefficients[0])}A + ${lead(coefficients[1])}B → ${lead(coefficients[2])}D`],
    figures: [
      {
        kind: 'table',
        spec: {
          head: ['Trial', '[A] (mol/L)', '[B] (mol/L)', `Initial rate (${RATE_UNIT})`],
          rows: rows.map((row, i) => [String(i + 1), conc(row[0]), conc(row[1]), pretty(shown[i]!)]),
          rowHeads: true,
        },
      },
    ],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Orders',
          ask: 'What is the order in A, and what is the order in B?',
          kind: 'boxes',
          answer: `${m}; ${n}`,
          boxes: [
            { id: 'A', label: 'Order in A' },
            { id: 'B', label: 'Order in B' },
          ],
          layout: 'row',
          hint: 'Type a whole number in each box. An order can also be zero.',
          nudge: 'Find two trials where only one concentration changes. What happens to the rate from one to the other?',
          ruleCard: 'kr-order',
          reveal: [orderLine('A', 2, 0), orderLine('B', 3, 1)],
          wrongNote: 'Compare two trials that differ in one concentration only, and ask which exponent explains the change of the rate.',
        },
        [
          { id: 'kr_factor_as_order', answer: `${factors[0]}; ${factors[1]}`, witness: growth },
          { id: 'kr_order_from_coefficients', answer: `${coefficients[0]}; ${coefficients[1]}`, witness: 'You copied the coefficients of the equation. For a whole reaction the orders can only be found from data.' },
          { id: 'kr_factor_as_order', answer: `${factors[0]}; ${n}`, witness: growth },
          { id: 'kr_factor_as_order', answer: `${m}; ${factors[1]}`, witness: growth },
        ],
      ),
      makePart(
        {
          id: 'b',
          label: 'Rate constant k',
          ask: 'Find the rate constant $k$, to two significant figures. The next part asks for its unit.',
          ...rounded(k, TWO),
          answer: twoFigures(k),
          hint: 'Type a decimal number like 0.43.',
          nudge: 'Every trial must obey the rate law. Put the numbers of one trial into it, and k is the only thing you do not know.',
          ruleCard: 'kr-k',
          reveal: [`Trial 1: $k = \\frac{${tex(shown[0]!)}}{${powers(conc(first[0]), conc(first[1]))}} = ${tex(twoFigures(k))}$`],
          wrongNote: 'Take one whole trial, and give each concentration the order you found as its exponent.',
        },
        [
          ...rows.map((row, i) => ({ id: 'kr_k_no_powers' as const, ...about(clean(rates[i]! / law(row, 1, 1))), witness: noPowers })),
          { id: 'kr_k_inverted', ...about(clean(1 / k)), witness: 'You divided the concentrations by the rate. To get k alone, the rate goes on top.' },
        ],
      ),
      makePart(
        {
          id: 'c',
          label: 'Unit of k',
          ask: 'What is the unit of $k$?',
          kind: 'choice',
          answer: right.id,
          choices: UNITS.map(({ id, text }) => ({ id, text })),
          layout: 'grid',
          nudge: 'The unit of k has to turn the units of the concentrations, with their exponents, into the unit of a rate.',
          ruleCard: 'kr-k',
          reveal: [`The orders add up to $${total}$, so $k$ has the unit of a rate divided by ${['mol/L', '(mol/L)²', '(mol/L)³'][total - 1]!}.`, `That leaves ${right.text}.`],
          wrongNote: 'Write the rate law with units in place of the numbers, and see what is missing.',
        },
        UNITS.map((u, i) => u !== right && {
          id: 'kr_k_units' as const,
          answer: u.id,
          witness: u.id === 'rate' ? 'That is the unit of the rate itself. It would fit k only if no concentration mattered at all.' : `That unit fits a rate law whose orders add up to ${COUNT[i + 1]!}. Add up the orders you found.`,
        }),
      ),
      makePart(
        {
          id: 'd',
          label: 'Rate at new concentrations',
          ask: `Find the rate when $[\\text{A}] = ${conc(at[0])}$ mol/L and $[\\text{B}] = ${conc(at[1])}$ mol/L, to two significant figures.`,
          ...rounded(answer, TWO),
          answer: twoFigures(answer),
          unit: RATE_UNIT,
          hint: 'Type a decimal number like 0.43.',
          nudge: 'You have the whole rate law now, with its orders and its k. What goes in for the concentrations?',
          ruleCard: 'kr-order',
          reveal: [`$${tex(twoFigures(k))} \\times ${powers(conc(at[0]), conc(at[1])).replace(')(', ') \\times (').replace(/\}\(/, '} \\times (')} ${clean(Number(answer.toPrecision(2))) === answer ? '=' : '\\approx'} ${tex(twoFigures(answer))}$`],
          wrongNote: 'Put k and the two new concentrations into the rate law, each concentration with its own order.',
        },
        [{ id: 'kr_rate_no_powers', ...about(clean(k * law(at, 1, 1))), witness: 'You multiplied k by [A] and by [B]. Each concentration needs its order as an exponent before you multiply.' }],
      ),
    ],
    params: { coefficients: coefficients.join(', '), orders: orders.join(', '), first: first.join(', '), times: times.join(', '), k, at: at.join(', '), variant: orders.join(' and ') },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

const DIGITS = [1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8]
/** A zero order in 35 % of the problems. */
const ORDERS = { '1 0': 8.75, '0 1': 8.75, '2 0': 8.75, '0 2': 8.75, '1 1': 21.7, '2 1': 21.7, '1 2': 21.6 }

function draw(rng: Rng, seed: number): PartsDraft | null {
  const orders = planOf(seed, ORDERS).split(' ').map(Number) as [number, number]
  const first: Two = [rng.pick([0.1, 0.2, 0.3]), rng.pick([0.1, 0.2, 0.3])]
  const times: Two = [rng.pick([2, 3]), rng.pick([2, 3])]
  const k = clean(rng.pick(DIGITS) * 10 ** rng.int(-2, 2))
  const coefficients = [rng.int(1, 3), rng.int(1, 3), rng.int(1, 2)] as const
  // An equation has the smallest whole numbers, and here it never shows the orders.
  if (coefficients.every((c) => c === 2) || (coefficients[0] === orders[0] && coefficients[1] === orders[1])) return null
  const rows: Two[] = [first, [first[0] * times[0], first[1]], [first[0], first[1] * times[1]]]
  const rates = rows.map(([a, b]) => clean(k * a ** orders[0] * b ** orders[1]))
  if (rates.some((r) => clean(Number(r.toPrecision(3))) !== r || r < 1e-5 || r > 9.9)) return null
  const at: Two = [rng.int(1, 6) / 10, rng.int(1, 6) / 10]
  if (rows.some(([a, b]) => Math.abs(a - at[0]) < 1e-9 && Math.abs(b - at[1]) < 1e-9)) return null
  // An answer she could copy from the table or the questions, or one on a rounding edge, would be turned away later anyway.
  const answer = clean(k * at[0] ** orders[0] * at[1] ** orders[1])
  const two = (x: number) => Number(x.toPrecision(2))
  const printed = [1, 2, 3, ...rows.flat(), ...rates, ...at].map(two)
  if (printed.includes(k) || printed.includes(two(answer))) return null
  if (Math.abs(((answer / 10 ** (Math.floor(Math.log10(answer) + 1e-9) - 1)) % 1) - 0.5) < 1e-3) return null
  return rateLawDraft({ coefficients, orders, first, times, k, at })
}

export const RATE_LAW: PartsTemplate = {
  id: 'kr.rateLaw',
  title: 'Rate law from trials',
  description: 'Find the orders from a table of trials, then the rate constant with its unit, and use the finished rate law.',
  draw,
}
