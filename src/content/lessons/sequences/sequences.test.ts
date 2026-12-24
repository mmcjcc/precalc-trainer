/** Sequences and series: the kit's standard tests, every case worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, numbersIn, readNumbers, readPlain, solveAgain, sweep, type Solved } from '@/content/parts/testing'
import type { PartsAnswer, PartsDraft } from '@/content/parts/types'
import { SEQUENCES } from '.'
import { arithmeticDraft } from './arithmetic'
import { CARDS } from './cards'
import { geometricDraft } from './geometric'
import { decimalDraft, INFINITE, sigmaDraft, writtenDraft } from './infinite'
import { MISTAKES } from './mistakes'
import { geometricSumDraft, linearSumDraft, STORIES, storyDraft } from './sums'
import { alternating, factorialDraft, factorialLetterDraft, formulaDraft, quadratic, quotient, ruleDraft, twoBackDraft } from './terms'
import { q } from './write'

lessonContract(SEQUENCES, {
  repeats: {
    'sq.geometric/a': { max: 0.2, reason: 'eleven ratios give terms that stay clean, and a printed number takes some of them away' },
    'sq.infinite/b': { max: 0.62, reason: 'the ratio of a repeating decimal is a tenth or a hundredth' },
  },
})

// --- the cases worked by hand -----------------------------------------------------------------------------------

describe('sq.terms, by hand', () => {
  it('3n² − 2', () => expectDraft(formulaDraft(quadratic(3, 0, -2)), { a: '1, 10, 25, 46', b: '298' }, { a: { sq_start_zero: '-2, 1, 10, 25' } }))
  it('(−1)ⁿ(2n + 1)', () =>
    expectDraft(formulaDraft(alternating(0, 2, 1)), { a: '-3, 5, -7, 9', b: '21' }, { a: { sq_start_zero: '1, -3, 5, -7', sq_alternating_sign: '3, 5, 7, 9', sq_sign_parity: '3, -5, 7, -9' }, b: { sq_start_zero: '-19', sq_sign_parity: '-21' } }))
  it('(2n − 1)/(n + 3)', () => expectDraft(formulaDraft(quotient(2, -1, 1, 3)), { a: '1/4, 3/5, 5/6, 1', b: '19/13' }, { a: { sq_start_zero: '-1/3, 1/4, 3/5, 5/6' } }))
  it('(−1)ⁿ⁺¹ · 3/(n + 2)', () => expectDraft(formulaDraft(alternating(1, 0, 3, 2)), { a: '1, -3/4, 3/5, -1/2', b: '-1/4' }, { b: { sq_alternating_sign: '1/4' } }))
  it('a₁ = 3, then twice the term minus 1', () => expectDraft(ruleDraft(3, 2, -1), { a: '3, 5, 9, 17', b: '65' }, { a: { sq_recursive_order: '3, 4, 6, 10', sq_first_term_skipped: '5, 9, 17, 33' }, b: { sq_recursive_order: '34', sq_first_term_skipped: '129' } }))
  it('each term the sum of the two before it', () => expectDraft(twoBackDraft(2, 5, 1, 1), { a: '2, 5, 7, 12', b: '31' }, { a: { sq_first_term_skipped: '5, 7, 12, 19' }, b: { sq_first_term_skipped: '50' } }))
  it('each term the last but one minus the last', () => expectDraft(twoBackDraft(2, 5, -1, 1), { a: '2, 5, -3, 8', b: '19' }, { a: { sq_first_term_skipped: '-3, 8, -11, 19' } }))
  it('8!/(5! · 2!)', () => expectDraft(factorialDraft(8, 5, 2), { a: '168' }, { a: { sq_factorial_cancelled: '4/5' } }))
  it('(n + 2)!/n!', () => {
    const draft = factorialLetterDraft(1, 2, 0)
    expectDraft(draft, { a: '(n + 2)(n + 1)' }, { a: { sq_factorial_cancelled: '(n + 2)/n' } })
    expect(gradePart(draft.parts[0]!, { a: 'n^2 + 3n + 2' }).verdict).toBe('correct')
    // The quotient typed again is not finished, and it is no wrong answer either.
    expect(gradePart(draft.parts[0]!, { a: '(n+2)!/n!' }).verdict).toBe('invalid')
  })
  it('(2n + 1)!/(2n − 1)!', () => expectDraft(factorialLetterDraft(2, 1, -1), { a: '2n(2n + 1)' }, { a: { sq_factorial_cancelled: '(2n + 1)/(2n - 1)' } }))
})

describe('sq.arithmetic, by hand', () => {
  it('5, 9, 13, …', () =>
    expectDraft(arithmeticDraft(q(5), q(4), 'first', 20), { a: '4', b: '4n + 1', c: '81' }, { a: { sq_difference_reversed: '-4' }, b: { sq_n_not_minus_one: '4n + 5' }, c: { sq_n_not_minus_one: '85' } }))
  it('a₄ = 17 and a₉ = 42', () =>
    expectDraft(arithmeticDraft(q(2), q(5), [4, 9], 30), { a: '5', b: '2', c: '5n - 3', d: '147' }, { a: { sq_difference_reversed: '-5', sq_gap_not_divided: '25', sq_gap_miscounted: '25/6' }, b: { sq_n_not_minus_one: '-3' }, c: { sq_n_not_minus_one: '5n + 2' }, d: { sq_n_not_minus_one: '152' } }))
  it('a₃ = 20 and a₈ = −10', () =>
    expectDraft(arithmeticDraft(q(32), q(-6), [3, 8], 15), { a: '-6', b: '32', c: '-6n + 38', d: '-52' }, { a: { sq_difference_reversed: '6', sq_gap_not_divided: '-30', sq_gap_miscounted: '-5' }, b: { sq_n_not_minus_one: '38' }, c: { sq_n_not_minus_one: '-6n + 32' }, d: { sq_n_not_minus_one: '-58' } }))
  it('1/2, 2, 7/2, …', () =>
    expectDraft(arithmeticDraft(q(1, 2), q(3, 2), 'first', 12), { a: '3/2', b: '(3/2)n - 1', c: '17' }, { a: { sq_difference_reversed: '-3/2' }, b: { sq_n_not_minus_one: '(3/2)n + 1/2' }, c: { sq_n_not_minus_one: '37/2' } }))
  it('takes the formula before it is multiplied out, and with its name in front', () => {
    const part = arithmeticDraft(q(5), q(4), 'first', 20).parts[1]!
    for (const b of ['5 + 4(n - 1)', 'a_n = 5 + (n - 1)*4', '4n+1']) expect(gradePart(part, { b }).verdict, b).toBe('correct')
  })
})

describe('sq.geometric, by hand', () => {
  it('3, 6, 12, …', () =>
    expectDraft(geometricDraft(q(3), q(2), 'first', 8), { a: '2', b: '3*2^(n-1)', c: '384' }, { a: { sq_ratio_inverted: '1/2', sq_ratio_as_difference: '3' }, b: { sq_power_n: '3*2^n', log_exp_coefficient_base: '6^(n-1)' }, c: { sq_power_n: '768' } }))
  it('a₂ = 12 and a₅ = 324', () =>
    expectDraft(geometricDraft(q(4), q(3), [2, 5], 7), { a: '3', b: '4', c: '4*3^(n-1)', d: '2916' }, { a: { sq_ratio_inverted: '1/3', sq_root_not_taken: '27' }, b: { sq_power_n: '4/3' }, c: { sq_power_n: '4*3^n', log_exp_coefficient_base: '12^(n-1)' }, d: { sq_power_n: '8748' } }))
  it('80, −40, 20, …', () =>
    expectDraft(geometricDraft(q(80), q(-1, 2), 'first', 6), { a: '-1/2', b: '80(-1/2)^(n-1)', c: '-5/2' }, { a: { sq_ratio_inverted: '-2', sq_ratio_as_difference: '-120', sq_ratio_sign_lost: '1/2' }, b: { sq_power_n: '80(-1/2)^n', log_exp_coefficient_base: '(-40)^(n-1)' }, c: { sq_power_n: '5/4' } }))
  it('64, 48, 36, …', () =>
    expectDraft(geometricDraft(q(64), q(3, 4), 'first', 5), { a: '3/4', b: '64(3/4)^(n-1)', c: '81/4' }, { a: { sq_ratio_inverted: '4/3', sq_ratio_as_difference: '-16' }, b: { sq_power_n: '64(3/4)^n', log_exp_coefficient_base: '48^(n-1)' }, c: { sq_power_n: '243/16' } }))
  it('says that the ratio is positive exactly when the gap is even', () => {
    expect(geometricDraft(q(5), q(3), [2, 4], 6).prompt).toMatch(/positive/)
    expect(geometricDraft(q(5), q(-3), [2, 5], 6).prompt).not.toMatch(/positive/)
  })
})

describe('sq.sums, by hand', () => {
  it('Σ (3k + 2), 1 to 20', () => expectDraft(linearSumDraft(3, 2, 1, 20), { a: '5; 62', b: '670' }, { b: { sq_count_off_by_one: '1273/2', sq_sum_half_dropped: '1340', sq_constant_once: '632' } }))
  it('Σ (2k − 1), 4 to 15', () =>
    expectDraft(linearSumDraft(2, -1, 4, 15), { a: '12', b: '7; 29', c: '216' }, { a: { sq_count_off_by_one: '11' }, b: { sq_sum_from_one: '1; 29' }, c: { sq_count_off_by_one: '198', sq_sum_half_dropped: '432', sq_sum_from_one: '225' } }))
  it('Σ 5 · 2^(k − 1), 1 to 6', () => expectDraft(geometricSumDraft(q(5), q(2), 1, 6, -1), { a: '315' }, { a: { sq_sum_power: '155' } }))
  it('Σ 162(1/3)^k, 0 to 4', () => expectDraft(geometricSumDraft(q(162), q(1, 3), 0, 4), { a: '5', b: '242' }, { a: { sq_count_off_by_one: '4' }, b: { sq_sum_power: '240', sq_sum_no_division: '484/3' } }))
  it('18 rows, 14 seats, 3 more each time', () => expectDraft(storyDraft(STORIES[0]!, 14, 3, 18), { a: '65', b: '711' }, { a: { sq_n_not_minus_one: '68' }, b: { sq_n_not_minus_one: '738', sq_sum_half_dropped: '1422' } }))
  it('Σ 3 · 2^k, 1 to 5', () => expectDraft(geometricSumDraft(q(3), q(2), 1, 5), { a: '6', b: '186' }, { a: { sq_infinite_first_term: '3' }, b: { sq_sum_power: '90' } }))
  it('Σ 2 · 3^k, 2 to 5: the count, the first term and the sum', () => expectDraft(geometricSumDraft(q(2), q(3), 2, 5), { a: '4', b: '18', c: '720' }, { a: { sq_count_off_by_one: '3' }, b: { sq_infinite_first_term: '2' }, c: { sq_sum_power: '234', sq_sum_no_division: '-1440' } }))
})

describe('sq.infinite, by hand', () => {
  it('12 + 4 + 4/3 + …', () => expectDraft(writtenDraft(q(12), q(1, 3)), { a: '1/3', b: 'yes', c: '18' }, { a: { sq_ratio_inverted: '3', sq_ratio_as_difference: '-8' }, c: { sq_one_plus_r: '9', sq_sum_upside: '1/18' } }))
  it('Σ 6(−2/3)^k from 1', () => expectDraft(sigmaDraft(q(6), q(-2, 3), 'hidden'), { a: '-4', b: 'yes', c: '-12/5' }, { a: { sq_infinite_first_term: '6' }, c: { sq_one_plus_r: '-12', sq_sum_upside: '-5/12' } }))
  it('5 + 15/2 + 45/4 + …', () => {
    const draft = writtenDraft(q(5), q(3, 2))
    expectDraft(draft, { a: '3/2', b: 'no' }, { a: { sq_ratio_inverted: '2/3' }, b: { sq_infinite_diverges: 'yes' } })
    expect(draft.parts).toHaveLength(2)
  })
  it('0.272727…', () => expectDraft(decimalDraft('27'), { a: '27/100', b: '1/100', c: '3/11' }, { c: { sq_repeat_truncated: '27/100', sq_one_plus_r: '27/101', sq_sum_upside: '11/3' } }))
  it('0.1666…', () => expectDraft(decimalDraft('6', '1'), { a: '3/50', b: '1/10', c: '1/6' }, { c: { sq_repeat_truncated: '4/25', sq_one_plus_r: '17/110' } }))
  it('never shows how many parts there are before the yes or no is settled', () => {
    for (const d of [writtenDraft(q(12), q(1, 3)), writtenDraft(q(5), q(3, 2)), sigmaDraft(q(6), q(1, 2), 'zero'), sigmaDraft(q(6), q(2), 'hidden')]) {
      const asked = d.parts.find((p) => p.kind === 'choice')!
      expect(d.countAfter).toBe(asked.id)
    }
    // Nor do the words of the problem or the group its worked example comes from.
    const [yes, no] = [writtenDraft(q(12), q(1, 3)), writtenDraft(q(5), q(3, 2))]
    const words = (d: PartsDraft) => [d.title, d.prompt, d.params!.variant, d.parts[1]!.ask, d.parts[1]!.kind === 'choice' && d.parts[1]!.choices]
    expect(words(yes)).toEqual(words(no))
  })
})

it('a sum whose bottom is 1 or −1 has no slip for leaving the bottom out', () => {
  for (const r of [2, 3]) expect(geometricSumDraft(q(5), q(r), 1, 6, -1).parts[0]!.traps.some((t) => t.id === 'sq_sum_no_division')).toBe(r === 3)
})

describe('what a problem shows around its parts', () => {
  it('has the same calculator steps whether an infinite series has a sum or not', () => {
    // Every word of the steps; only the series itself is hers to read.
    const steps = (d: PartsDraft) => [d.calc!.ti84, d.calc!.nspire].map((panel) => panel.map((s) => [s.title, s.why, s.caution, s.keys.replace(/seq\([^,]*,[^,]*,[^,]*,/g, 'seq(…,')]))
    const model = steps(writtenDraft(q(12), q(1, 3)))
    expect(model.map((panel) => panel.length)).toEqual([3, 3])
    const asked = sweep(SEQUENCES, INFINITE, 60).seen.filter((s) => s.draft.parts.some((p) => p.kind === 'choice'))
    expect(new Set(asked.map((s) => s.draft.parts.find((p) => p.kind === 'choice')!.answer)).size).toBe(2)
    for (const { seed, draft } of asked) expect(steps(draft), `seed ${seed}`).toEqual(model)
  })
  it('finds PROB from MATH with three presses to the right: on the TI-84 Plus CE, one to the left is FRAC', () => {
    const keys = factorialDraft(8, 5, 2).calc!.ti84[0]!.keys
    expect(keys).toMatch(/8 → MATH → ►►► PROB → 4:!/)
    expect(keys).not.toMatch(/◄/)
  })
  it('works out a sum step by step', () => {
    const last = (d: PartsDraft) => d.parts[d.parts.length - 1]!.reveal.map(readPlain).join(' ')
    // 3 · (−3)^(k − 1), 1 to 5: the power, the top and the bottom.
    for (const step of [/-243/, /732/, /1 - \(-3\) = 4/, /183/]) expect(last(geometricSumDraft(q(3), q(-3), 1, 5, -1))).toMatch(step)
    expect(last(writtenDraft(q(125), q(-2, 5)))).toMatch(/1 - \(-2\/5\) = 7\/5.*625\/7/)
    expect(last(decimalDraft('27'))).toMatch(/99\/100.*3\/11/)
    expect(last(decimalDraft('6', '1'))).toMatch(/9\/10.*1\/15.*1\/6/)
  })
  it('names both words, converge and diverge, on the card and in the catalog', () => {
    for (const text of [CARDS.find((c) => c.id === 'sq-infinite')!.body, MISTAKES.sq_infinite_diverges!.lesson]) {
      expect(text).toMatch(/converge/)
      expect(text).toMatch(/diverge/)
    }
  })
  it('speaks of the two given terms, not of neighbors, when a minus sign was dropped between them', () => {
    // a₂ = −112 and a₅ = 14
    const said = (d: PartsDraft) => d.parts[0]!.traps.find((t) => t.id === 'sq_ratio_sign_lost')!.witness
    expect(said(geometricDraft(q(224), q(-1, 2), [2, 5], 7))).toMatch(/two given terms/)
    expect(said(geometricDraft(q(224), q(-1, 2), [2, 5], 7))).not.toMatch(/from one term to the next/)
    expect(said(geometricDraft(q(80), q(-1, 2), 'first', 6))).toMatch(/from one term to the next/)
  })
})

// --- solved again from the printed words, with plain Math and none of the lesson's code -------------------------------

/** The value of a printed formula with a number for its letter: "3n^2 - 2", "6(-2/3)^k". */
function valueAt(formula: string, letter: string, value: number): number {
  const js = formula
    .replace(/[·×]/g, '*')
    .replace(new RegExp(`(?<![A-Za-z])${letter}(?![A-Za-z])`, 'g'), `(${value})`)
    .replace(/(^|\()\s*-/g, '$1-1*')
    .replace(/(?<=[\d)])\s*(?=\()/g, '*')
    .replace(/\^/g, '**')
  return Number(new Function(`return ${js}`)())
}

const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1))

solveAgain(SEQUENCES, 'sq.terms', (p): Record<string, Solved> => {
  const s = readPlain(p.prompt).replace(/\.$/, '')
  if (p.display) {
    const line = readPlain(p.display[0]!)
    if (!/n/.test(line)) {
      const [top, ...bottom] = readNumbers(line)
      return { a: Math.round(factorial(top!) / bottom.reduce((x, b) => x * factorial(b), 1)) }
    }
    // (cn + s)!/(cn + t)!: every whole step from the smaller one up, multiplied together.
    const m = /^\(?(?:\((\d*)n(?: ([+-]) (\d+))?\)|n)!\)?\/\(?(?:\((\d*)n(?: ([+-]) (\d+))?\)|n)!\)?$/.exec(line)!
    const c = Number(m[1] || 1)
    const [up, down] = [Number(`${m[2] ?? ''}${m[3] ?? 0}`), Number(`${m[5] ?? ''}${m[6] ?? 0}`)]
    return { a: Array.from({ length: up - down }, (_, i) => `(${c}n + (${down + 1 + i}))`).join('*') }
  }
  const formula = /a_n = (.+)$/.exec(s)?.[1]
  if (formula) return { a: [1, 2, 3, 4].map((n) => valueAt(formula, 'n', n)), b: valueAt(formula, 'n', 10) }
  const a = [...s.matchAll(/a_\d = (-?\d+)/g)].map((m) => Number(m[1]))
  const rule = /a_k(?:\+1)? = (.+)$/.exec(s)![1]!
  while (a.length < 6) {
    const [before, last] = [a[a.length - 2], a[a.length - 1]!]
    a.push(valueAt(rule.replace(/a_k-2/g, 'Y').replace(/a_k(?:-1)?/g, 'X').replace(/Y/g, `(${before})`), 'X', last))
  }
  return { a: a.slice(0, 4), b: a[5]! }
})

/** The terms a prompt gives, by their numbers. */
function givenTerms(s: string): [number, number][] {
  const listed = /The sequence (.+?), \.\.\./.exec(s)
  const value = (t: string): number => (t.includes('/') ? Number(t.split('/')[0]) / Number(t.split('/')[1]) : Number(t))
  if (listed) return listed[1]!.split(', ').map((t, i) => [i + 1, value(t)])
  return [...s.matchAll(/a_(\d+) = (-?\d+(?:\/\d+)?)/g)].map((m) => [Number(m[1]), value(m[2]!)])
}
const wanted = (s: string): number => Number(/to find a_(\d+)/.exec(s)![1])

solveAgain(SEQUENCES, 'sq.arithmetic', (p) => {
  const s = readPlain(p.prompt)
  const given = givenTerms(s)
  const [[i, x], [j, y]] = [given[0]!, given[given.length - 1]!]
  const slope = (y - x) / (j - i)
  // Reckoned from the last given term, not from the first one of the sequence.
  const at = (n: number): number => y + (n - j) * slope
  return { [p.parts[0]!.id]: slope, ...(p.parts.length === 4 ? { b: at(1), c: `${y} + (${slope})(n - ${j})`, d: at(wanted(s)) } : { b: `${y} + (${slope})(n - ${j})`, c: at(wanted(s)) }) }
})

solveAgain(SEQUENCES, 'sq.geometric', (p) => {
  const s = readPlain(p.prompt)
  const given = givenTerms(s)
  const [[i, x], [j, y]] = [given[0]!, given[1]!]
  const factor = y / x
  expect(factor > 0 || (j - i) % 2 === 1).toBe(true)
  const r = Math.sign(factor) * Math.abs(factor) ** (1 / (j - i))
  const at = (n: number): number => y * r ** (n - j)
  const formula = `(${at(1)})*(${r})^(n - 1)`
  return p.parts.length === 4 ? { a: r, b: at(1), c: formula, d: at(wanted(s)) } : { a: r, b: formula, c: at(wanted(s)) }
})

/** The parts of a sum differ from problem to problem, so they are answered by what they ask for. */
const byLabel = (p: PartsAnswer, answers: Record<string, Solved>): Record<string, Solved | undefined> => Object.fromEntries(p.parts.map((part) => [part.id, answers[part.label]]))

const SIGMA = /^Σ_k=(\d+)\^\(?(\d+|∞)\)? (.+)$/

solveAgain(SEQUENCES, 'sq.sums', (p) => {
  if (p.display) {
    const [, from, to, rule] = SIGMA.exec(readPlain(p.display[0]!))!
    const terms: number[] = []
    for (let k = Number(from); k <= Number(to); k++) terms.push(valueAt(rule!, 'k', k))
    const [first, last] = [terms[0]!, terms[terms.length - 1]!]
    return byLabel(p, { 'Number of terms': terms.length, 'First and last term': [first, last], 'First term': first, 'The sum': terms.reduce((x, y) => x + y, 0) })
  }
  const numbers = readNumbers(p.prompt) as [number, number, number]
  const rows = /rows/.test(p.prompt)
  const [n, first, step] = rows ? numbers : [numbers[2], numbers[0], numbers[1]]
  let [amount, total] = [first, first]
  for (let k = 1; k < n; k++) total += amount += /fewer/.test(p.prompt) ? -step : step
  return { a: amount, b: total }
})

solveAgain(SEQUENCES, 'sq.infinite', (p) => {
  if (!p.display) {
    // 0.lead block block block: the digits themselves, read far enough out.
    const [, lead, block] = /0\.(\d*?)(\d+?)\2\2\.\.\./.exec(readPlain(p.prompt))!
    const first = Number(`0.${'0'.repeat(lead!.length)}${block}`)
    return { a: first, b: 10 ** -block!.length, c: Number(`0.${lead}${block!.repeat(12)}`) }
  }
  const line = readPlain(p.display[0]!)
  const sigma = SIGMA.exec(line)
  const [first, second] = sigma ? [0, 1].map((i) => valueAt(sigma[3]!, 'k', Number(sigma[1]) + i)) : numbersIn(line).map((t) => t.signed)
  const r = second! / first!
  // No formula: the terms are added until they no longer matter, or it is clear that they always will.
  let [term, total] = [first!, 0]
  for (let i = 0; i < 400; i++, term *= r) total += term
  const has = Math.abs(term) < 1e-9
  return byLabel(p, { 'Common ratio': r, 'First term': first!, 'Does it have a sum?': has ? 'yes' : 'no', 'The sum': total })
})
