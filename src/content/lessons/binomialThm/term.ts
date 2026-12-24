/** bn.term: the coefficient of one term, named by its power of x or by its place, without writing out the rest. */
import { makePart, planOf } from '@/content/parts/build'
import { gcd } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { choose, chooseTex, powerTex, raised, termCalc, type Power } from './write'

const PLACES = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth']

/** How the term is named: by the power of x in it, or by its place from the highest power down. */
export type Asked = 'power' | 'place'

export function termDraft(power: Power, r: number, asked: Asked): PartsDraft {
  const { a, b, n } = power
  const m = n - r
  const place = r + 1
  const count = choose(n, r)
  const sign = b < 0 && r % 2 === 1 ? -1 : 1
  const coefficient = (s: number): number => choose(n, s) * a ** (n - s) * b ** s
  const answer = coefficient(r)
  const wrongR = asked === 'power' ? m : place
  const wanted = asked === 'power' ? `the term with $x^{${m}}$` : `the ${PLACES[place]} term`
  const factors = [chooseTex(n, r), ...(a === 1 ? [] : [raised(a, m)]), raised(b, r)].join(' \\cdot ')
  const worked = [`${count}`, ...(a === 1 ? [] : [`${a ** m}`]), b ** r < 0 ? `(${b ** r})` : `${b ** r}`].join(' \\cdot ')
  return {
    title: 'One term of an expansion',
    prompt:
      asked === 'power'
        ? `Find the coefficient of $x^{${m}}$ in the expansion of $${powerTex(power)}$.`
        : `The expansion of $${powerTex(power)}$ is written with the highest power of $x$ first. Find the coefficient of the ${PLACES[place]} term.`,
    parts: [
      makePart(
        {
          id: 'a',
          label: 'The power r',
          ask: `In ${wanted}, what is $r$, the power on the second part of the binomial?`,
          kind: 'exact',
          answer: `${r}`,
          hint: 'Type a whole number.',
          nudge: asked === 'power' ? 'In every term the two powers add up to the same number. Which number?' : 'What is the power on the second part in the very first term?',
          ruleCard: 'bn-term',
          reveal: [asked === 'power' ? `The two powers add up to ${n}, so $r = ${n} - ${m} = ${r}$.` : `In the first term the second part has power zero, so in the ${PLACES[place]} term $r = ${place} - 1 = ${r}$.`],
          wrongNote: asked === 'power' ? 'Start from the power that x has in this term. The rest of the whole power belongs to the second part.' : 'Write down the powers on the second part for the first few terms, and count along.',
        },
        [
          asked === 'power' && { id: 'bn_r_is_power', answer: `${m}`, witness: 'That is the power on x. The question is about the power on the second part.' },
          asked === 'place' && { id: 'bn_term_number_as_r', answer: `${place}`, witness: 'That is the number of the term. The powers on the second part start at zero, not at one.' },
        ],
      ),
      makePart(
        {
          id: 'b',
          label: 'The number from Pascal’s triangle',
          ask: `Find $${chooseTex(n, 'r')}$ for that $r$.`,
          kind: 'exact',
          answer: `${count}`,
          hint: 'Type a whole number.',
          nudge: 'It counts choices, and the order inside a choice does not matter.',
          ruleCard: 'bn-choose',
          reveal: [`$${chooseTex(n, r)} = \\dfrac{${n}!}{${r}!\\,${m}!} = ${count}$`],
          wrongNote: 'Use the row of Pascal’s triangle for this power, or the formula with factorials. In a row, start counting at zero.',
        },
        [{ id: 'bn_permutation', answer: `${Array.from({ length: r }, (_, i) => n - i).reduce((x, y) => x * y, 1)}`, witness: 'You counted every order separately. One more division is missing.' }],
      ),
      makePart(
        {
          id: 'c',
          label: 'The coefficient',
          ask: 'Now find the whole coefficient of that term.',
          kind: 'exact',
          answer: `${answer}`,
          hint: 'Type a whole number, with a minus sign if it has one.',
          nudge: 'Besides the number from the triangle, what else in this term is a number?',
          ruleCard: 'bn-theorem',
          reveal: [`$${factors} = ${worked}$`, `$= ${answer}$`],
          wrongNote: 'Multiply three things: the number from the triangle and the two inner numbers, each raised to its own power.',
        },
        [
          { id: 'bn_power_dropped', answer: `${count}`, witness: 'That is the number from the triangle alone. The numbers inside the binomial belong to the coefficient too.' },
          { id: 'bn_wrong_r', answer: `${coefficient(wrongR)}`, witness: asked === 'power' ? 'You used the power on x as r, so the two powers traded places.' : 'You used the number of the term as r. That gives the term after it.' },
          { id: 'bn_inner_not_raised', answer: `${sign * count * a * Math.abs(b)}`, witness: 'You multiplied by the numbers inside the binomial, but you did not raise them to their powers.' },
          b < 0 && { id: 'bn_inner_not_raised', answer: `${count * a * b}`, witness: 'You multiplied by the numbers inside the binomial, but you did not raise them to their powers.' },
          a > 1 && { id: 'bn_inner_not_raised', answer: `${count * a * b ** r}`, witness: 'You raised the second number, but not the number in front of x. It has a power of its own.' },
          b < 0 && { id: 'bn_signs_lost', answer: `${Math.abs(answer)}`, witness: 'The size is right, but the sign is not. The minus sign belongs to the second part and is raised with it.' },
        ],
      ),
    ],
    calc: termCalc(power, r),
    params: { a, b, n, r, variant: asked === 'power' ? 'by the power of x' : 'by its place' },
  }
}

const LARGEST = 100_000

/**
 * Every power and every r that make a problem, each as often as the others. With r below 2 the slip that counts orders gives
 * the right number, and with r = n − 1 the number from the triangle is n itself.
 */
const PAIRS = [5, 6, 7, 8, 9].flatMap((n) => Array.from({ length: n - 3 }, (_, i) => [n, i + 2] as const))

function draw(rng: Rng, seed: number): PartsDraft | null {
  const asked = planOf(seed, { power: 65, place: 35 })
  const [n, r] = rng.pick(PAIRS)
  const [a, b] = [rng.int(1, 3), rng.intExcept(-4, 4, [0])]
  if (asked === 'power' && r === n - r) return null
  // (2x + 2) would be 2(x + 1), and with (x + 1) only the number from the triangle is left.
  if (gcd(a, b) > 1) return null
  if (a === 1 && Math.abs(b) === 1) return null
  const size = (s: number): number => choose(n, s) * a ** (n - s) * Math.abs(b) ** s
  // When the next term has a number of the same size, taking r = k gives the right one, or the right one without its sign.
  if (asked === 'place' && size(r + 1) === size(r)) return null
  return size(r) > LARGEST ? null : termDraft({ a, b, n }, r, asked)
}

export const TERM: PartsTemplate = {
  id: 'bn.term',
  title: 'One term of an expansion',
  description: 'Find the coefficient of a single term of an expansion without writing out the others.',
  draw,
}
