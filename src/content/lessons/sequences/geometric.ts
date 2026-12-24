/** sq.geometric: the common ratio, the first term, a formula and a later term, from the first terms or from two terms. */
import { makePart, planOf } from '@/content/parts/build'
import { tex } from '@/content/parts/format'
import type { PartsDraft, PartsTemplate } from '@/content/parts/types'
import { mixSeed, type Rng } from '@/content/rng'
import type { Given } from './arithmetic'
import { termCalc } from './calc'
import { baseTex, baseText, FORMULA_HINT, listTex, NUMBER_HINT, over, powerText, powerTex, q, qAbs, qDiv, qIsInt, qMul, qPow, qSub, qText, vt, type Q } from './write'

export function geometricDraft(first: Q, r: Q, given: Given, n: number): PartsDraft {
  const at = (k: number): Q => qMul(first, qPow(r, k - 1))
  const formula = powerText(first, r, 'n - 1')
  const multiplied = 'You used one factor of the ratio too many. The first term has no factor of it yet, so the nth term has one factor fewer than n.'
  const parts: PartsDraft['parts'] = []
  const letter = (): string => 'abcd'[parts.length]!
  const inverted = { id: 'sq_ratio_inverted', answer: qText(qDiv(q(1), r)), witness: 'You divided the wrong way around: the earlier term by the later one.' } as const
  const signLost = (look: string) => r.n < 0 && ({ id: 'sq_ratio_sign_lost', answer: qText(qAbs(r)), witness: `You dropped a minus sign. ${look}` } as const)

  if (given === 'first') {
    // With the ratio 2 the difference is the first term itself, which is printed.
    parts.push(
      makePart(
        {
          id: letter(),
          label: 'Common ratio',
          ask: 'What is the common ratio $r$?',
          kind: 'exact',
          answer: qText(r),
          hint: NUMBER_HINT,
          nudge: 'What do you multiply one term by to get the next one?',
          ruleCard: 'sq-geometric',
          reveal: [`$r = a_2 \\div a_1 = ${over(at(2), first)} = ${vt(r)}$`],
          wrongNote: 'Divide a term by the one before it, and check that the same number also leads on to the third term.',
        },
        [inverted, { id: 'sq_ratio_as_difference', answer: qText(qSub(at(2), first)), given: true, witness: 'You subtracted the two terms. In a geometric sequence you multiply to get from term to term, so divide.' }, signLost('Look at what happens to the signs from one term to the next.')],
      ),
    )
  } else {
    const [i, j] = given
    const gap = j - i
    const [x, y] = [at(i), at(j)]
    const whole = qDiv(y, x)
    parts.push(
      makePart(
        {
          id: letter(),
          label: 'Common ratio',
          ask: 'What is the common ratio $r$?',
          kind: 'exact',
          answer: qText(r),
          hint: NUMBER_HINT,
          nudge: 'How many times do you multiply by the ratio on the way from one given term to the other?',
          ruleCard: 'sq-step',
          reveal: [
            `From $a_{${i}}$ to $a_{${j}}$ you multiply by $r$ a total of $${j} - ${i} = ${gap}$ times.`,
            `$r^{${gap}} = ${over(y, x)} = ${vt(whole)}$, so $r = ${vt(r)}$${gap % 2 === 0 ? ', the positive one' : ''}.`,
          ],
          wrongNote: 'Divide the later term by the earlier one. Then ask which number, multiplied by itself that many times, gives the result.',
        },
        [inverted, { id: 'sq_root_not_taken', answer: qText(whole), witness: 'That is the factor for all the steps together. The ratio belongs to a single step, so a root is still missing.' }, signLost('The two given terms have different signs, and a positive ratio could never do that.')],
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
          nudge: 'Go back from a term you know. How many times do you divide by the ratio?',
          ruleCard: 'sq-step',
          reveal: [`$a_1 = a_{${i}} \\div r${i === 2 ? '' : `^{${i - 1}}`} = ${vt(x)} \\div ${i === 2 ? baseTex(r) : `${baseTex(r)}^{${i - 1}}`} = ${vt(first)}$`],
          wrongNote: 'Divide by the ratio once for each step back to the first term.',
        },
        [{ id: 'sq_power_n', answer: qText(qDiv(x, qPow(r, i))), witness: 'You divided by the ratio one time too many. That is the number that would stand before the first term.' }],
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
        nudge: 'Start with the first term and multiply. How many factors of the ratio does the nth term have?',
        ruleCard: 'sq-geometric',
        reveal: [`$a_n = a_1 \\cdot r^{n-1} = ${tex(formula)}$`],
        wrongNote: 'Try your formula for the first term and for the second one. It should give the numbers you know.',
      },
      [
        { id: 'sq_power_n', answer: powerText(first, r, 'n'), witness: multiplied },
        { id: 'log_exp_coefficient_base', answer: `${baseText(qMul(first, r))}^(n - 1)`, witness: 'You multiplied the first term into the ratio. Only the ratio is raised to the power; the first term is multiplied once.' },
      ],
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
        nudge: 'Your formula goes straight there. Do the power first.',
        ruleCard: 'sq-geometric',
        reveal: [`$a_{${n}} = ${powerTex(first, r, `${n - 1}`)} = ${vt(at(n))}$`],
        wrongNote: 'Raise the ratio to its power first, and multiply by the first term at the end.',
      },
      [
        { id: 'sq_power_n', answer: qText(at(n + 1)), witness: 'That is the term after it. You used as many factors of the ratio as the number of the term, and one of them is too many.' },
        r.n < 0 && { id: 'sq_ratio_sign_lost', answer: qText(qMul(q(-1), at(n))), witness: 'The size is right, but the sign is turned around. Keep the minus sign inside the parentheses when you raise the ratio to its power.' },
      ],
    ),
  )

  const goal = `Find a formula for the $n$th term, and use it to find $a_{${n}}$.`
  const positive = given !== 'first' && (given[1] - given[0]) % 2 === 0 ? ' The common ratio is positive.' : ''
  return {
    title: 'A geometric sequence',
    prompt:
      given === 'first'
        ? `The sequence $${listTex([1, 2, 3].map(at))},\\ \\ldots$ is geometric. ${goal}`
        : `In a geometric sequence, $a_{${given[0]}} = ${vt(at(given[0]))}$ and $a_{${given[1]}} = ${vt(at(given[1]))}$.${positive} ${goal}`,
    parts,
    calc: termCalc(formula, n, !qIsInt(at(n))),
    params: { first: qText(first), r: qText(r), n, variant: given === 'first' ? 'first terms' : 'two terms' },
  }
}

// --- the draw -------------------------------------------------------------------------------------------------

const RATIOS: Readonly<Record<string, Q>> = { two: q(2), three: q(3), four: q(4), five: q(5), minusTwo: q(-2), minusThree: q(-3), half: q(1, 2), third: q(1, 3), twoThirds: q(2, 3), threeQuarters: q(3, 4), minusHalf: q(-1, 2) }
const EVENLY = Object.fromEntries(Object.keys(RATIOS).map((k) => [k, 1]))
/** Keeps the choice of the ratio apart from the choice of the variant. */
const RATIO_SALT = 0x2e5

interface Fit {
  first: Q
  i: number
  j: number
  n: number
}

const LARGEST = 20000

/** The size of a first term, mostly a whole number: a small number, times enough factors of the ratio's bottom that the terms stay whole for a while. */
function firstTerms(r: Q): Q[] {
  const fronts = Array.from({ length: 11 }, (_, k) => k + 2)
  if (r.d > 1) return fronts.flatMap((front) => [1, 2, 3, 4, 5, 6].map((e) => q(front * r.d ** e))).filter((x) => x.n <= 4096)
  return [...Array.from({ length: 12 }, () => fronts.map((front) => q(front))).flat(), ...fronts.flatMap((front) => [2, 4, 5].map((d) => q(front, d))).filter((x) => x.d > 1)]
}

/** Every problem of one kind that a ratio has, so that a ratio with large powers does not run out of tries. */
const fits = new Map<string, Fit[]>()
function fitsOf(name: string, plan: 'first' | 'two'): Fit[] {
  const had = fits.get(`${name} ${plan}`)
  if (had) return had
  const r = RATIOS[name]!
  // An even gap leaves the sign open, so a negative ratio takes an odd one.
  const gaps = plan === 'first' ? [1] : r.n < 0 ? [3] : [2, 3, 4]
  const starts = plan === 'first' ? [1] : [2, 3, 4]
  const found: Fit[] = []
  for (const first of firstTerms(r)) {
    const at = (k: number): Q => qMul(first, qPow(r, k - 1))
    // What is printed should be easy to divide.
    const easy = (k: number): boolean => at(k).d <= 9 && Math.abs(at(k).n) <= 9999
    const fine = (k: number): boolean => at(k).d <= 64 && Math.abs(at(k).n) <= LARGEST * at(k).d
    for (const i of starts) {
      for (const gap of gaps) {
        const j = i + gap
        if (!(plan === 'first' ? [1, 2, 3] : [i, j]).every(easy)) continue
        for (let n = Math.max(5, j + 1); n <= 9; n++) if (fine(1) && fine(n)) found.push({ first, i, j, n })
      }
    }
  }
  fits.set(`${name} ${plan}`, found)
  return found
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { first: 50, two: 50 })
  const name = planOf(mixSeed(seed, RATIO_SALT), EVENLY)
  const { first, i, j, n } = rng.pick(fitsOf(name, plan))
  const signed = rng.chance(0.85) ? first : qMul(first, q(-1))
  return geometricDraft(signed, RATIOS[name]!, plan === 'first' ? 'first' : [i, j], n)
}

export const GEOMETRIC: PartsTemplate = {
  id: 'sq.geometric',
  title: 'Geometric sequences',
  description: 'Find the common ratio, a formula for the nth term, and a later term.',
  draw,
}
