/** sq.infinite: infinite geometric series written out, in sigma notation, and as a repeating decimal. */
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartChoice, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { partialSumsCalc, quotientCalc } from './calc'
import { firstTermPart, sigma } from './sums'
import { addedTex, inside, NUMBER_HINT, over, powerText, powerTex, q, qAbs, qAdd, qDiv, qMul, qNum, qSub, qText, vt, type Q } from './write'

const LETTERS = 'abc'

const ANSWERS: readonly PartChoice[] = [
  { id: 'yes', text: 'Yes, it has a sum' },
  { id: 'no', text: 'No, it has no sum' },
]

/** first/(1 − r) in KaTeX. */
const quotientTex = (first: Q, r: Q, top = vt(first)): string => `\\dfrac{${top}}{1 - ${inside(r)}}`

/** The second line of a worked sum: the bottom by itself, and then the division. */
const dividedLine = (first: Q, r: Q, top = vt(first)): string => {
  const bottom = qSub(q(1), r)
  return `The bottom is $1 - ${inside(r)} = ${vt(bottom)}$, so $S = ${top} \\div ${inside(bottom)} = ${vt(qDiv(first, bottom))}$.`
}

function convergesPart(id: string, r: Q): Part {
  const has = Math.abs(qNum(r)) < 1
  return makePart(
    {
      id,
      label: 'Does it have a sum?',
      ask: 'Does this infinite series have a sum?',
      kind: 'choice',
      answer: has ? 'yes' : 'no',
      choices: [...ANSWERS],
      nudge: 'What happens to the size of the terms as you go further and further along?',
      ruleCard: 'sq-infinite',
      reveal: [`The size of the ratio is $${vt(qAbs(r))}$. ${has ? 'That is less than one, so the terms shrink toward zero and the series has a sum: it converges.' : 'That is not less than one, so the terms do not shrink toward zero and the series has no sum: it diverges.'}`],
      wrongNote: 'Look at the size of the ratio, without its sign, and compare it with one.',
    },
    [!has && { id: 'sq_infinite_diverges', answer: 'yes', witness: 'You gave a sum to a series whose terms do not shrink. Then the total never settles down.' }],
  )
}

/** The slips on first/(1 − r); `before` is the part of a decimal that does not repeat. */
function sumSlips(first: Q, r: Q, before: Q = q(0)): PartTrap[] {
  return [
    { id: 'sq_one_plus_r', answer: qText(qAdd(before, qDiv(first, qAdd(q(1), r)))), witness: r.n > 0 ? 'You added the ratio on the bottom. The formula takes it away.' : 'You lost a minus sign on the bottom. Subtracting a negative ratio makes the bottom larger, not smaller.' },
    { id: 'sq_sum_upside', answer: qText(qAdd(before, qDiv(qSub(q(1), r), first))), witness: 'You turned the formula over. The first term belongs on top.' },
  ]
}

function sumPart(id: string, first: Q, r: Q): Part {
  return makePart(
    {
      id,
      label: 'The sum',
      ask: 'What is the sum?',
      kind: 'exact',
      answer: qText(qDiv(first, qSub(q(1), r))),
      hint: NUMBER_HINT,
      nudge: 'The formula for the sum needs only the first term and the ratio.',
      ruleCard: 'sq-infinite',
      reveal: [`$S = \\dfrac{a_1}{1 - r} = ${quotientTex(first, r)}$`, dividedLine(first, r)],
      wrongNote: 'Work out one minus the ratio first, and keep the sign of the ratio. Then divide.',
    },
    sumSlips(first, r),
  )
}

// --- written out ----------------------------------------------------------------------------------------------

export function writtenDraft(first: Q, r: Q): PartsDraft {
  const [second, third] = [qMul(first, r), qMul(first, qMul(r, r))]
  const has = Math.abs(qNum(r)) < 1
  return {
    title: 'An infinite geometric series',
    prompt: 'The terms of this geometric series go on forever.',
    display: [`$${addedTex([first, second, third])} ${qMul(third, r).n < 0 ? '-' : '+'} \\cdots$`],
    countAfter: 'b',
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Common ratio',
          ask: 'What is the common ratio $r$?',
          kind: 'exact',
          answer: qText(r),
          hint: NUMBER_HINT,
          nudge: 'What do you multiply one term by to get the next one?',
          ruleCard: 'sq-geometric',
          reveal: [`$r = a_2 \\div a_1 = ${over(second, first)} = ${vt(r)}$`],
          wrongNote: 'Divide a term by the one before it, and check that the same number also leads on to the third term.',
        },
        [
          { id: 'sq_ratio_inverted', answer: qText(qDiv(q(1), r)), witness: 'You divided the wrong way around: the earlier term by the later one.' },
          { id: 'sq_ratio_as_difference', answer: qText(qSub(second, first)), given: true, witness: 'You subtracted the two terms. In a geometric series you multiply to get from term to term, so divide.' },
          r.n < 0 && { id: 'sq_ratio_sign_lost', answer: qText(qAbs(r)), witness: 'You dropped a minus sign. Look at what happens to the signs from one term to the next.' },
        ],
      ),
      convergesPart('b', r),
      ...(has ? [sumPart('c', first, r)] : []),
    ],
    // On every problem, with a sum or without: a missing panel would answer part b.
    calc: partialSumsCalc(powerText(first, r, 'k'), 0),
    params: { first: qText(first), r: qText(r), variant: 'written out' },
  }
}

// --- sigma ----------------------------------------------------------------------------------------------------

/** Where k starts and what the exponent is: from 0 with k, from 1 with k − 1, or from 1 with k, which hides the first term. */
export type SigmaForm = 'zero' | 'shifted' | 'hidden'

export function sigmaDraft(a: Q, r: Q, form: SigmaForm): PartsDraft {
  const from = form === 'zero' ? 0 : 1
  const first = form === 'hidden' ? qMul(a, r) : a
  const has = Math.abs(qNum(r)) < 1
  const parts: Part[] = []
  if (form === 'hidden') parts.push(firstTermPart('a', a, r, 1))
  const asked = LETTERS[parts.length]!
  parts.push(convergesPart(asked, r))
  if (has) parts.push(sumPart(LETTERS[parts.length]!, first, r))
  return {
    title: 'An infinite geometric series',
    prompt: 'The terms of this series go on forever.',
    display: [sigma(from, '\\infty', powerTex(a, r, form === 'shifted' ? 'k-1' : 'k'))],
    countAfter: asked,
    parts,
    calc: partialSumsCalc(powerText(a, r, form === 'shifted' ? 'k - 1' : 'k'), from),
    params: { a: qText(a), r: qText(r), form, variant: form === 'hidden' ? 'sigma, first term hidden' : 'sigma' },
  }
}

// --- a repeating decimal --------------------------------------------------------------------------------------

/** 0.(block)(block)..., or 0.(lead)(block)(block)... when a digit stands in front of the repeating part. */
export function decimalDraft(block: string, lead = ''): PartsDraft {
  const repeating = `0.${lead}${block.repeat(3)}\\ldots`
  const [size, moved] = [10 ** block.length, 10 ** lead.length]
  const first = q(Number(block), size * moved)
  const r = q(1, size)
  const before = lead === '' ? q(0) : q(Number(lead), moved)
  const tail = qDiv(first, qSub(q(1), r))
  const whole = qAdd(before, tail)
  const named = block.length === 1 ? `digit ${block}` : `block ${block}`
  const raw = `\\dfrac{${Number(block)}}{${size * moved}}`
  const top = raw.replace('dfrac', 'frac')
  const series = `$S = ${quotientTex(first, r, top)}$`
  return {
    title: 'A repeating decimal as a fraction',
    prompt: `In $${repeating}$ the ${named} repeats forever${lead === '' ? '' : `, but the ${lead} in front of it does not`}. The repeating ${block.length === 1 ? 'digits' : 'blocks'}, each in its own place, are the terms of an infinite geometric series.`,
    // Said on every seed of the template: on the other kinds of problem the number of parts would answer a question.
    countAfter: 'a',
    parts: [
      makePart(
        {
          id: 'a',
          label: 'First term',
          ask: 'What is the first term of that series?',
          kind: 'exact',
          answer: qText(first),
          hint: 'Type a fraction in lowest terms, like 43/2, or a decimal.',
          nudge: 'The first term is the first repeating block. Which decimal place does its last digit stand in?',
          ruleCard: 'sq-repeating',
          reveal: [`The first repeating block alone is $0.${lead === '' ? '' : '0'.repeat(lead.length)}${block}${raw.includes(`{${first.n}}{${first.d}}`) ? ` = ${raw}` : ` = ${raw} = ${vt(first)}`}$.`],
          wrongNote: 'Take the first repeating block by itself, and leave each of its digits in its own decimal place.',
        },
      ),
      makePart(
        {
          id: 'b',
          label: 'Common ratio',
          ask: 'What is the common ratio $r$?',
          kind: 'exact',
          answer: qText(r),
          hint: 'Type a fraction in lowest terms, like 43/2, or a decimal.',
          nudge: 'The next block has the same digits. How many places further to the right does it stand?',
          ruleCard: 'sq-repeating',
          reveal: [`Each block stands ${block.length === 1 ? 'one place' : 'two places'} further to the right than the one before it, so $r = ${vt(r)}$.`],
          wrongNote: 'Compare one block with the next one. Moving digits to the right makes them worth less.',
        },
        [{ id: 'sq_ratio_inverted', answer: qText(qDiv(q(1), r)), witness: 'That leads from a block back to the one before it. The ratio leads on to the next block.' }],
      ),
      makePart(
        {
          id: 'c',
          label: 'The decimal as a fraction',
          ask: 'Write the whole decimal as a fraction.',
          kind: 'exact',
          answer: qText(whole),
          hint: 'Type a fraction in lowest terms, like 43/2.',
          nudge: lead === '' ? 'Add up the infinite series.' : 'Add up the infinite series. Then add the digit that does not repeat.',
          ruleCard: 'sq-repeating',
          reveal: lead === '' ? [series, dividedLine(first, r, top)] : [`The repeating part is ${series}.`, dividedLine(first, r, top), `Then add the digit in front: $\\dfrac{${lead}}{${moved}} + ${vt(tail)} = ${vt(whole)}$`],
          wrongNote: lead === '' ? 'Use the formula for an infinite geometric series with your first term and your ratio.' : 'Find the sum of the repeating part. Then add the digit in front of it, with its own place value.',
        },
        [{ id: 'sq_repeat_truncated', answer: qText(qAdd(before, first)), witness: 'You stopped after the first block. The blocks after it add a little more.' }, ...sumSlips(first, r, before)],
      ),
    ],
    calc: quotientCalc(qText(first), `1 - ${qText(r)}`, lead === '' ? '' : qText(before)),
    params: { block, lead, variant: lead === '' ? 'repeating decimal' : 'repeating decimal with a digit in front' },
  }
}

// --- the draw -------------------------------------------------------------------------------------------------

const SHRINKING: readonly Q[] = [q(1, 2), q(1, 3), q(2, 3), q(1, 4), q(3, 4), q(1, 5), q(2, 5), q(3, 5), q(4, 5), q(-1, 2), q(-1, 3), q(-2, 3), q(-1, 4), q(-3, 4), q(-1, 5), q(-2, 5)]
const GROWING: readonly Q[] = [q(2), q(3), q(3, 2), q(4, 3), q(5, 2), q(5, 3), q(5, 4), q(-2), q(-3), q(-3, 2), q(-4, 3), q(-5, 2)]

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { written: 18, writtenNo: 17, sigma: 12, sigmaNo: 11, hidden: 6, hiddenNo: 6, block: 17, mixed: 13 })
  if (plan === 'block') {
    if (rng.chance(0.15)) return decimalDraft(`${rng.int(1, 8)}`)
    const [x, y] = [rng.int(0, 9), rng.int(0, 9)]
    return x === y ? null : decimalDraft(`${x}${y}`)
  }
  if (plan === 'mixed') {
    const [lead, digit] = [rng.int(1, 9), rng.int(1, 8)]
    return lead === digit ? null : decimalDraft(`${digit}`, `${lead}`)
  }
  const no = plan.endsWith('No')
  const r = rng.pick(no ? GROWING : SHRINKING)
  const first = q(rng.int(2, 12) * r.d ** rng.int(0, 2) * (rng.chance(0.85) ? 1 : -1))
  if (Math.abs(first.n) > 200) return null
  if (plan === 'written' || plan === 'writtenNo') return qMul(first, qMul(r, r)).d > 9 ? null : writtenDraft(first, r)
  const form = plan === 'hidden' || plan === 'hiddenNo' ? 'hidden' : rng.chance(0.5) ? 'zero' : 'shifted'
  return qMul(first, r).d > 9 ? null : sigmaDraft(first, r, form)
}

export const INFINITE: PartsTemplate = {
  id: 'sq.infinite',
  title: 'Infinite geometric series',
  description: 'Decide whether an infinite geometric series has a sum, find it, and turn a repeating decimal into a fraction.',
  draw,
}
