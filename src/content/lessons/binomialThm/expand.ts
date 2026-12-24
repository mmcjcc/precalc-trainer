/** bn.expand: a row of Pascal's triangle, then the whole expansion. */
import { makePart, planOf } from '@/content/parts/build'
import { gcd, sum, tex } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { powerTex, row, rowCalc, type Power } from './write'

/** The letters of the term with power r on the second part, typed: "x^2 y". */
function letters(n: number, r: number, y: boolean): string {
  const one = (v: string, e: number): string => (e === 0 ? '' : e === 1 ? v : `${v}^${e}`)
  return [one('x', n - r), y ? one('y', r) : ''].filter(Boolean).join(' ')
}

const typed = (c: readonly number[], y: boolean): string => sum(c.map((x, r) => [x, letters(c.length - 1, r, y)] as const))

/** One term with its numbers still to be worked out: "6(2x)^{2}(-3)^{2}". */
function unworked({ a, b, y = false }: Power, n: number, r: number, count: number): string {
  const first = a === 1 ? 'x' : `(${a}x)`
  const second = y ? `(${b === 1 ? '' : b === -1 ? '-' : b}y)` : b < 0 || r < n ? `(${b})` : `${b}`
  const at = (base: string, e: number): string => (e === 0 ? '' : e === 1 ? base : `${base}^{${e}}`)
  return `${count === 1 ? '' : count}${at(first, n - r)}${at(second, r)}`
}

export function expandDraft(power: Power): PartsDraft {
  const { a, b, n, y = false } = power
  const numbers = row(n)
  const by = (f: (count: number, r: number) => number): string => typed(numbers.map(f), y)
  const sign = (r: number): number => (b < 0 && r % 2 === 1 ? -1 : 1)
  const answer = by((c, r) => c * a ** (n - r) * b ** r)
  const terms = numbers.map((c, r) => unworked(power, n, r, c))
  // Two terms in a formula, so that a phone can break the line between them.
  const lines: string[] = []
  for (let i = 0; i < terms.length; i += 2) lines.push(`$${i === 0 ? '' : '+ '}${terms.slice(i, i + 2).join(' + ')}$`)
  return {
    title: 'Expand a power',
    prompt: `Expand $${powerTex(power)}$ with the binomial theorem.`,
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Row of Pascal’s triangle',
          ask: 'Write the row of Pascal’s triangle that goes with this power.',
          kind: 'values',
          answer: numbers.map(String),
          what: 'numbers',
          ordered: true,
          hint: 'Type the numbers in order, with a comma between them.',
          nudge: 'How many terms will the expansion have? The row has one number for each of them.',
          ruleCard: 'bn-row',
          reveal: [`Row ${n} is $${numbers.join(',\\ ')}$. Each number inside is the sum of the two above it in $${row(n - 1).join(',\\ ')}$.`],
          wrongNote: 'Build the triangle row by row. The second number of the row you need is the power itself.',
        },
        [{ id: 'bn_row_off', answer: row(n - 1).join(', '), witness: 'That is a correct row, but one too high up. It goes with a power one smaller.' }],
      ),
      makePart(
        {
          id: 'b',
          label: 'The expansion',
          ask: 'Now write out the whole expansion.',
          kind: 'expression',
          answer,
          vars: y ? ['x', 'y'] : ['x'],
          form: 'expanded',
          hint: 'Type a sum of terms with every product worked out. Use ^ for a power.',
          nudge: 'The power of the first part goes down by one from term to term, and the power of the second part goes up by one.',
          ruleCard: 'bn-theorem',
          reveal: [lines.join(' '), `$= ${tex(answer)}$`],
          wrongNote: 'Take one term at a time: its number from the row, then both parts with their powers, then the sign.',
        },
        [
          { id: 'power_over_sum', answer: by((_c, r) => (r === 0 ? a ** n : r === n ? b ** n : 0)), witness: 'You raised each part on its own and added. All the terms in between are missing.' },
          { id: 'bn_coefficients_missing', answer: by((_c, r) => a ** (n - r) * b ** r), witness: 'Your powers are right, but the numbers from the row are missing in front of the terms.' },
          { id: 'bn_inner_not_raised', answer: by((c, r) => sign(r) * c * (r < n ? a : 1) * (r > 0 ? Math.abs(b) : 1)), witness: 'You raised only the letters. The numbers inside the binomial have to be raised to the same powers.' },
          b < 0 && { id: 'bn_inner_not_raised', answer: by((c, r) => c * (r < n ? a : 1) * (r > 0 ? b : 1)), witness: 'You raised only the letters, and you put the second number with its minus sign into every term as it is. The powers belong to these numbers too.' },
          a > 1 && { id: 'bn_inner_not_raised', answer: by((c, r) => c * (r < n ? a : 1) * b ** r), witness: 'You raised the second part, but in the first part only the letter. The number in front of x has to be raised to the same power as x.' },
          b < 0 && { id: 'bn_signs_lost', answer: by((c, r) => c * a ** (n - r) * Math.abs(b) ** r), witness: 'The sizes are right, but the minus sign got lost. It belongs to the second part and is raised with it.' },
        ],
      ),
    ],
    calc: rowCalc(power),
    params: { a, b, n, y, variant: y ? 'two letters' : 'one letter' },
  }
}

const LARGEST = 2000

function draw(rng: Rng, seed: number): PartsDraft | null {
  const n = Number(planOf(seed, { p3: 35, p4: 40, p5: 25 }).slice(1))
  const y = rng.chance(0.3)
  const a = y ? 1 : rng.int(1, 3)
  const b = rng.intExcept(-4, 4, [0])
  // (2x + 2) would be 2(x + 1): a book takes the 2 out first.
  if (gcd(a, b) > 1) return null
  return row(n).some((c, r) => c * a ** (n - r) * Math.abs(b) ** r > LARGEST) ? null : expandDraft({ a, b, n, y })
}

export const EXPAND: PartsTemplate = {
  id: 'bn.expand',
  title: 'Expand a power',
  description: 'Write a row of Pascal’s triangle and use it to expand a power of a binomial.',
  draw,
}
