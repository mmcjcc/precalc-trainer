/** sq.arithmetic: the common difference, the first term, a formula and a far term, from the first terms or from two terms. */
import { makePart, planOf } from '@/content/parts/build'
import { tex } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { termCalc } from './calc'
import { FORMULA_HINT, inside, lineText, listTex, NUMBER_HINT, plus, put, q, qAdd, qIsInt, qMul, qNeg, qNum, qSub, qText, vt, type Q } from './write'

/** What the problem prints: the first terms, or two terms by their numbers. */
export type Given = 'first' | readonly [number, number]

/** The multiple of a step that leads from one term to another: "3d", "d". */
const steps = (k: number, letter: string): string => `${k === 1 ? '' : k}${letter}`

export function arithmeticDraft(first: Q, d: Q, given: Given, n: number): PartsDraft {
  const at = (k: number): Q => qAdd(first, qMul(d, q(k - 1)))
  const constant = qSub(first, d)
  const formula = lineText(d, constant)
  const oneStepMore = 'You took one step too many. The first term is reached with no steps at all, so to get to the nth term you take one step less than n.'
  const letter = (): string => 'abcd'[parts.length]!
  const parts: PartsDraft['parts'] = []

  if (given === 'first') {
    parts.push(
      makePart(
        {
          id: letter(),
          label: 'Common difference',
          ask: 'What is the common difference $d$?',
          kind: 'exact',
          answer: qText(d),
          hint: NUMBER_HINT,
          nudge: 'What do you add to one term to get the next one?',
          ruleCard: 'sq-arithmetic',
          reveal: [`$d = a_2 - a_1 = ${vt(at(2))} - ${inside(first)} = ${vt(d)}$`],
          wrongNote: 'Subtract two neighboring terms, the later one minus the earlier one.',
        },
        [{ id: 'sq_difference_reversed', answer: qText(qNeg(d)), witness: 'You subtracted the later term from the earlier one, so the sign is turned around.' }],
      ),
    )
  } else {
    const [i, j] = given
    const [x, y] = [at(i), at(j)]
    const change = qSub(y, x)
    parts.push(
      makePart(
        {
          id: letter(),
          label: 'Common difference',
          ask: 'What is the common difference $d$?',
          kind: 'exact',
          answer: qText(d),
          hint: NUMBER_HINT,
          nudge: 'How many steps lead from one given term to the other? Together, those steps make the whole change.',
          ruleCard: 'sq-step',
          reveal: [`From $a_{${i}}$ to $a_{${j}}$ there are $${j} - ${i} = ${j - i}$ steps.`, `$d = \\dfrac{a_{${j}} - a_{${i}}}{${j - i}} = \\dfrac{${vt(y)} - ${inside(x)}}{${j - i}} = ${vt(d)}$`],
          wrongNote: 'Find the change from the earlier term to the later one, and share it out evenly over the steps between them.',
        },
        [
          { id: 'sq_difference_reversed', answer: qText(qNeg(d)), witness: 'You subtracted the later term from the earlier one, so the sign is turned around.' },
          { id: 'sq_gap_not_divided', answer: qText(change), witness: 'That is the change over all the steps together. The common difference belongs to a single step.' },
          { id: 'sq_gap_miscounted', answer: qText(qMul(change, q(1, j - i + 1))), witness: 'You divided by the number of terms, counting both given ones. Count the steps between them.' },
        ],
      ),
    )
    parts.push(
      makePart(
        {
          id: letter(),
          label: 'First term',
          ask: 'What is the first term $a_1$?',
          kind: 'exact',
          answer: qText(first),
          hint: NUMBER_HINT,
          nudge: 'Go back from a term you know. How many steps is it from the first term?',
          ruleCard: 'sq-step',
          reveal: [`$a_1 = a_{${i}} - ${steps(i - 1, 'd')} = ${vt(x)} - ${i === 2 ? inside(d) : put2(i - 1, d)} = ${vt(first)}$`],
          wrongNote: 'Take away the common difference once for each step back to the first term.',
        },
        [{ id: 'sq_n_not_minus_one', answer: qText(qSub(x, qMul(d, q(i)))), witness: 'You went back one step too many. That is the number that would stand before the first term.' }],
      ),
    )
  }

  parts.push(
    makePart(
      {
        id: letter(),
        label: 'Formula',
        ask: 'Write a formula for the $n$th term, $a_n$.',
        kind: 'expression',
        answer: formula,
        vars: ['n'],
        integers: true,
        hint: FORMULA_HINT,
        nudge: 'Start at the first term and take steps. How many steps is it to the nth term?',
        ruleCard: 'sq-arithmetic',
        reveal: [`$a_n = a_1 + (n - 1)d = ${vt(first)} ${d.n < 0 ? '-' : '+'} (n - 1)${Math.abs(qNum(d)) === 1 ? '' : `(${vt(q(Math.abs(d.n), d.d))})`} = ${tex(formula)}$`],
        wrongNote: 'Try your formula for the first term and for the second one. It should give the numbers you know.',
      },
      [{ id: 'sq_n_not_minus_one', answer: lineText(d, first), witness: oneStepMore }],
    ),
  )
  parts.push(
    makePart(
      {
        id: letter(),
        label: 'The term you want',
        ask: `Find $a_{${n}}$.`,
        kind: 'exact',
        answer: qText(at(n)),
        hint: NUMBER_HINT,
        nudge: 'Your formula goes straight there.',
        ruleCard: 'sq-arithmetic',
        reveal: [`$a_{${n}} = ${put(d, n)}${plus(constant)} = ${vt(at(n))}$`],
        wrongNote: 'Put the number of the term into your formula, and multiply before you add.',
      },
      [{ id: 'sq_n_not_minus_one', answer: qText(at(n + 1)), witness: 'That is the term after it. You took as many steps as the number of the term, and one of them is too many.' }],
    ),
  )

  const goal = `Find a formula for the $n$th term, and use it to find $a_{${n}}$.`
  return {
    title: 'An arithmetic sequence',
    prompt: given === 'first' ? `The sequence $${listTex([1, 2, 3].map(at))},\\ \\ldots$ is arithmetic. ${goal}` : `In an arithmetic sequence, $a_{${given[0]}} = ${vt(at(given[0]))}$ and $a_{${given[1]}} = ${vt(at(given[1]))}$. ${goal}`,
    parts,
    calc: termCalc(formula, n, !qIsInt(at(n))),
    params: { first: qText(first), d: qText(d), n, variant: given === 'first' ? 'first terms' : 'two terms' },
  }
}

/** "3(5)", "3(-6)", "3(\frac{1}{2})". */
const put2 = (k: number, d: Q): string => `${k}\\left(${vt(d)}\\right)`

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { first: 35, two: 65 })
  const half = rng.chance(0.2)
  const d = half ? q(rng.pick([-9, -7, -5, -3, -1, 1, 3, 5, 7, 9]), 2) : q(rng.intExcept(-9, 9, [0]))
  const first = half && rng.chance(0.5) ? q(rng.int(-15, 15) * 2 + 1, 2) : q(rng.intExcept(-40, 40, [0]))
  const n = rng.int(12, 50)
  if (plan === 'first') return arithmeticDraft(first, d, 'first', n)
  const i = rng.int(2, 8)
  const j = i + rng.int(3, 7)
  return n - j < 3 ? null : arithmeticDraft(first, d, [i, j], n)
}

export const ARITHMETIC: PartsTemplate = {
  id: 'sq.arithmetic',
  title: 'Arithmetic sequences',
  description: 'Find the common difference, a formula for the nth term, and a term far down the list.',
  draw,
}
