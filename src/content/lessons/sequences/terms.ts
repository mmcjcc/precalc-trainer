/** sq.terms: terms from a formula, terms from a recursive rule, and quotients of factorials. */
import { makePart, planOf } from '@/content/parts/build'
import { poly, signed, sum, term, tex } from '@/content/parts/format'
import type { Part, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { factorialCalc, listCalc, repeatCalc } from './calc'
import { listText, NUMBER_HINT, plus, put, q, qAbs, qDiv, qEq, qIsInt, qNeg, qText, vt, type Q } from './write'

const LIST_HINT = 'Type the four terms in order, with a comma between them.'

/** "a_1 = ... = 1" for the terms from one number to another, two on each line. */
function workedTerms(from: number, line: readonly string[]): string[] {
  const out: string[] = []
  for (let i = 0; i < line.length; i += 2) out.push(line.slice(i, i + 2).map((t, j) => `$a_{${from + i + j}} = ${t}$`).join(', '))
  return out
}

const fourTerms = (answer: readonly Q[], more: { nudge: string; ruleCard: string; reveal: string[]; wrongNote: string }, slips: readonly (PartTrap | false)[]): Part =>
  makePart({ id: 'a', label: 'First four terms', ask: 'Write the first four terms, in order.', kind: 'values', answer: answer.map(qText), what: 'terms', ordered: true, hint: LIST_HINT, ...more }, slips)

// --- a formula ------------------------------------------------------------------------------------------------

export interface Formula {
  variant: 'quadratic' | 'quotient' | 'alternating'
  /** The right side of a_n = ..., and the same as it is typed. */
  tex: string
  text: string
  at: (n: number) => Q
  /** The right side with a number in it: "3(2)^2 - 2". */
  shown: (n: number) => string
}

/** an² + bn + c. */
export function quadratic(a: number, b: number, c: number): Formula {
  const text = poly([a, b, c], 'n')
  return { variant: 'quadratic', tex: tex(text), text, at: (n) => q(a * n * n + b * n + c), shown: (n) => `${term(a, Math.abs(a) === 1 ? `${n}^2` : `(${n})^2`)}${signed(b, Math.abs(b) === 1 ? `${n}` : `(${n})`)}${signed(c)}` }
}

/** pn + r with a number put in for n: "2(3) - 1". */
const lineAt = (p: number, r: number, n: number): string => (p === 0 ? `${r}` : `${put(q(p), n)}${plus(q(r))}`)

/** (an + b)/(cn + d). */
export function quotient(a: number, b: number, c: number, d: number): Formula {
  const [top, bottom] = [poly([a, b], 'n'), poly([c, d], 'n')]
  return {
    variant: 'quotient',
    tex: `\\dfrac{${tex(top)}}{${tex(bottom)}}`,
    text: `(${top})/(${bottom})`,
    at: (n) => q(a * n + b, c * n + d),
    shown: (n) => `\\dfrac{${lineAt(a, b, n)}}{${lineAt(c, d, n)}}`,
  }
}

/** (−1)^(n + shift) times an + b, or times (an + b)/(n + c). */
export function alternating(shift: 0 | 1, a: number, b: number, c: number | null = null): Formula {
  const exponent = shift === 0 ? 'n' : 'n+1'
  const top = poly([a, b], 'n')
  const inner = c === null ? tex(top) : `\\dfrac{${tex(top)}}{${tex(poly([1, c], 'n'))}}`
  const size = (n: number): Q => q(a * n + b, c === null ? 1 : n + c)
  return {
    variant: 'alternating',
    tex: c === null && b !== 0 ? `(-1)^{${exponent}}(${inner})` : `(-1)^{${exponent}} \\cdot ${inner}`,
    text: `(-1)^${shift === 0 ? 'n' : '(n + 1)'} * ${c === null ? `(${top})` : `(${top})/(${poly([1, c], 'n')})`}`,
    at: (n) => ((n + shift) % 2 === 0 ? size(n) : qNeg(size(n))),
    shown: (n) => `(-1)^{${n + shift}}${c !== null ? ` \\cdot \\dfrac{${lineAt(a, b, n)}}{${lineAt(1, c, n)}}` : b === 0 ? ` \\cdot ${lineAt(a, b, n)}` : `(${lineAt(a, b, n)})`}`,
  }
}

const LATER = 10

export function formulaDraft(f: Formula): PartsDraft {
  const terms = [1, 2, 3, 4].map(f.at)
  const later = f.at(LATER)
  const flips = f.variant === 'alternating'
  const fromZero = 'You began with n = 0. This sequence starts at n = 1.'
  const lost = 'You left out the power of −1. It changes the sign from each term to the next.'
  const parity = 'The sizes are right, but every sign is the opposite one. Look again at whether the exponent on −1 is even or odd.'
  const worked = (n: number): string => `${f.shown(n)} = ${vt(f.at(n))}`
  return {
    title: 'Terms from a formula',
    prompt: `A sequence starts at $n = 1$ and has the formula $a_n = ${f.tex}$.`,
    parts: [
      fourTerms(
        terms,
        {
          nudge: 'The letter n is the number of the term. What do you put in for the first one?',
          ruleCard: 'sq-formula',
          reveal: workedTerms(1, [1, 2, 3, 4].map(worked)),
          wrongNote: flips ? 'Put in the term’s number everywhere n stands. An even power of −1 is positive, and an odd one is negative.' : 'Put in the term’s number everywhere n stands, and do powers first, then products, then sums.',
        },
        [
          { id: 'sq_start_zero', answer: listText([0, 1, 2, 3].map(f.at)), witness: fromZero },
          flips && { id: 'sq_alternating_sign', answer: listText(terms.map(qAbs)), witness: lost },
          flips && { id: 'sq_sign_parity', answer: listText(terms.map(qNeg)), witness: parity },
        ],
      ),
      makePart(
        {
          id: 'b',
          label: 'A later term',
          ask: `Find $a_{${LATER}}$.`,
          kind: 'exact',
          answer: qText(later),
          hint: NUMBER_HINT,
          nudge: 'The formula takes you straight to any term. You do not need the ones in between.',
          ruleCard: 'sq-formula',
          reveal: [`$a_{${LATER}} = ${worked(LATER)}$`],
          wrongNote: 'Put the small number beside the a into the formula, everywhere n stands.',
        },
        [
          { id: 'sq_start_zero', answer: qText(f.at(LATER - 1)), witness: 'That is the term before it. You may have counted from n = 0; this sequence starts at n = 1.' },
          flips && later.n < 0 && { id: 'sq_alternating_sign', answer: qText(qAbs(later)), witness: lost },
          flips && { id: 'sq_sign_parity', answer: qText(qNeg(later)), witness: 'The size is right, but the sign is the opposite one. Look again at whether the exponent on −1 is even or odd.' },
        ],
      ),
    ],
    calc: listCalc(f.text, 'n', 1, LATER, terms.some((t) => !qIsInt(t))),
    params: { formula: f.text, variant: f.variant },
  }
}

// --- a rule ---------------------------------------------------------------------------------------------------

const RULE_LATER = 6

/** a₁, and each later term p times the one before plus r. */
export function ruleDraft(first: number, p: number, r: number): PartsDraft {
  const run = (step: (x: number) => number): number[] => {
    const out = [first]
    while (out.length <= RULE_LATER) out.push(step(out[out.length - 1]!))
    return out
  }
  const a = run((x) => p * x + r)
  const early = run((x) => p * (x + r))
  const worked = (i: number): string => `${p === -1 ? '-' : p}(${a[i - 1]})${signed(r)} = ${a[i]}`
  const list = (x: readonly number[]): string => x.join(', ')
  const order = `You ${r < 0 ? 'subtracted' : 'added'} before you multiplied. The rule multiplies the term first.`
  return {
    title: 'Terms from a rule',
    prompt: `A sequence starts with $a_1 = ${first}$. Each later term is made from the one before it: $a_{k+1} = ${term(p, 'a_k')}${signed(r)}$.`,
    parts: [
      fourTerms(
        a.slice(0, 4).map((x) => q(x)),
        {
          nudge: 'One term is given. Put it into the rule to get the next one, and then use that one.',
          ruleCard: 'sq-recursive',
          reveal: [`$a_1 = ${first}$ is given.`, `$a_2 = ${worked(1)}$, $a_3 = ${worked(2)}$, $a_4 = ${worked(3)}$`],
          wrongNote: 'Start the list with the given term. Then use the rule on the term you just found, one step at a time.',
        },
        [
          { id: 'sq_recursive_order', answer: list(early.slice(0, 4)), witness: order },
          { id: 'sq_first_term_skipped', answer: list(a.slice(1, 5)), witness: 'You left out the first term, the one that is given. It belongs at the front of the list.' },
        ],
      ),
      laterByRule(a.map(String), [`$a_5 = ${worked(4)}$, $a_6 = ${worked(5)}$`], { id: 'sq_recursive_order', answer: `${early[RULE_LATER - 1]}`, witness: order }),
    ],
    calc: repeatCalc(`${first}`, p, signed(r).trim()),
    params: { first, p, r, variant: 'rule' },
  }
}

function laterByRule(a: readonly string[], reveal: string[], order: PartTrap | false): Part {
  return makePart(
    {
      id: 'b',
      label: 'A later term',
      ask: `Find $a_{${RULE_LATER}}$.`,
      kind: 'exact',
      answer: a[RULE_LATER - 1]!,
      hint: NUMBER_HINT,
      nudge: 'Keep going from your fourth term. There is no shortcut here: each term needs the one before it.',
      ruleCard: 'sq-recursive',
      reveal,
      wrongNote: 'Count the terms as you go. The list starts with the first term, not after it.',
    },
    [order, { id: 'sq_first_term_skipped', answer: a[RULE_LATER]!, witness: 'That is one term too far. The given first term counts as term number one.' }],
  )
}

/** a₁ and a₂, and each later term p times the one before plus r times the one before that. */
export function twoBackDraft(first: number, second: number, p: number, r: number): PartsDraft {
  const a = [first, second]
  while (a.length <= RULE_LATER + 1) a.push(p * a[a.length - 1]! + r * a[a.length - 2]!)
  const [one, two] = ['a_{k-1}', 'a_{k-2}']
  const rule = p < 0 ? `${term(r, two)}${signed(p, one)}` : `${term(p, one)}${signed(r, two)}`
  const bracket = (c: number, x: number): string => (Math.abs(c) !== 1 || x < 0 ? `(${x})` : `${x}`)
  const worked = (i: number): string => {
    const [x, y] = [bracket(p, a[i - 1]!), bracket(r, a[i - 2]!)]
    return `${p < 0 ? `${term(r, y)}${signed(p, x)}` : `${term(p, x)}${signed(r, y)}`} = ${a[i]}`
  }
  return {
    title: 'Terms from a rule',
    prompt: `A sequence starts with $a_1 = ${first}$ and $a_2 = ${second}$. From the third term on, each term is made from the two before it: $a_k = ${rule}$.`,
    parts: [
      fourTerms(
        a.slice(0, 4).map((x) => q(x)),
        {
          nudge: 'Two terms are given. Which two do you need for the third term?',
          ruleCard: 'sq-recursive',
          reveal: [`$a_1 = ${first}$ and $a_2 = ${second}$ are given.`, `$a_3 = ${worked(2)}$, $a_4 = ${worked(3)}$`],
          wrongNote: 'Start the list with the two given terms. Then use the rule on the last two terms you have.',
        },
        [
          { id: 'sq_first_term_skipped', answer: a.slice(1, 5).join(', '), witness: 'You left out the very first term. Both given terms belong at the front of the list.' },
          { id: 'sq_first_term_skipped', answer: a.slice(2, 6).join(', '), witness: 'You left out the two terms that are given. They belong at the front of the list.' },
        ],
      ),
      laterByRule(a.map(String), [`$a_5 = ${worked(4)}$, $a_6 = ${worked(5)}$`], false),
    ],
    params: { first, second, p, r, variant: 'rule with two terms' },
  }
}

// --- factorials -----------------------------------------------------------------------------------------------

const CANCELED = 'You canceled the factorial signs. They stand for whole products, so they cannot be crossed out like that.'

/** m!/(k! · j!). */
export function factorialDraft(m: number, k: number, j: number): PartsDraft {
  const factors = Array.from({ length: m - k }, (_, i) => m - i)
  const small = Array.from({ length: j }, (_, i) => j - i)
  const value = qDiv(q(factors.reduce((x, y) => x * y, 1)), q(small.reduce((x, y) => x * y, 1)))
  const bottom = j > 1 ? [k, j] : [k]
  const long = factors.join(' \\cdot ')
  return {
    title: 'A quotient of factorials',
    prompt: 'Work this out without multiplying out the long factorials.',
    display: [`$\\dfrac{${m}!}{${bottom.map((b) => `${b}!`).join(' \\cdot ')}}$`],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Value',
          ask: 'What number is it?',
          kind: 'exact',
          answer: qText(value),
          hint: 'Type one number.',
          nudge: 'Write out the longer factorial, factor by factor. Where can you stop, because the rest is on the bottom too?',
          ruleCard: 'sq-factorial',
          reveal: [
            `$\\dfrac{${m}!}{${k}!} = \\dfrac{${long} \\cdot ${k}!}{${k}!}${factors.length > 1 || j > 1 ? ` = ${long}` : ''}$`,
            j > 1 ? `$\\dfrac{${long}}{${small.join(' \\cdot ')}} = ${vt(value)}$` : `$${long} = ${vt(value)}$`,
          ],
          wrongNote: 'Cancel only the factors that the top and the bottom really share.',
        },
        [{ id: 'sq_factorial_cancelled', answer: qText(q(m, k * j)), witness: CANCELED }],
      ),
    ],
    calc: factorialCalc(m, bottom),
    params: { m, k, j, variant: 'factorials' },
  }
}

/** (cn + top)!/(cn + bottom)!, with the letter left in. */
export function factorialLetterDraft(c: number, top: number, bottom: number): PartsDraft {
  const at = (b: number): string => sum([[c, 'n'], [b, '']])
  const factors = Array.from({ length: top - bottom }, (_, i) => top - i).map((b) => (b === 0 && c === 1 ? 'n' : `(${at(b)})`))
  const bang = (b: number): string => (b === 0 && c === 1 ? 'n!' : `(${at(b)})!`)
  // Smallest factor first, as a book writes it: 2n(2n + 1).
  const tidy = [...factors].reverse().join('').replace('(2n)', '2n')
  return {
    title: 'A quotient of factorials',
    prompt: 'Simplify this quotient, so that no factorial sign is left.',
    display: [`$\\dfrac{${bang(top)}}{${bang(bottom)}}$`],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Simplified',
          ask: 'What is left after canceling?',
          kind: 'expression',
          answer: tidy,
          vars: ['n'],
          integers: true,
          form: 'simplified',
          hint: 'Type a formula in n. You may leave it as a product.',
          nudge: 'Write out the longer factorial, factor by factor, going down by one each time. Where can you stop?',
          ruleCard: 'sq-factorial',
          reveal: [`$\\dfrac{${factors.join('')}\\,${bang(bottom)}}{${bang(bottom)}} = ${tex(tidy)}$`],
          wrongNote: 'Each factor is one less than the one before it. Write factors only until the shorter factorial appears.',
        },
        [{ id: 'sq_factorial_cancelled', answer: `(${at(top)})/(${at(bottom)})`, witness: CANCELED }],
      ),
    ],
    params: { c, top, bottom, variant: 'factorials with n' },
  }
}

// --- the draw -------------------------------------------------------------------------------------------------

const TWO_BACK = [[1, 1], [1, 1], [1, 2], [2, 1], [-1, 1]] as const
const RATES = [2, 2, 3, 3, 4, -2, -3] as const

const small = (values: readonly Q[], most: number, bottom = 60): boolean => values.every((v) => Math.abs(v.n) <= most * v.d && v.d <= bottom)

function drawFormula(rng: Rng, plan: 'quadratic' | 'quotient' | 'alternating'): PartsDraft | null {
  const f =
    plan === 'quadratic'
      ? quadratic(rng.int(1, 4) * (rng.chance(0.85) ? 1 : -1), rng.chance(0.5) ? 0 : rng.intExcept(-5, 5, [0]), rng.intExcept(-9, 9, [0]))
      : plan === 'quotient'
        ? quotient(rng.int(1, 5), rng.int(-4, 5), rng.int(1, 3), rng.int(1, 5))
        : rng.chance(0.65)
          ? alternating(rng.chance(0.5) ? 0 : 1, rng.int(1, 6), rng.int(0, 7))
          : rng.chance(0.5)
            ? alternating(rng.chance(0.5) ? 0 : 1, 0, rng.int(1, 6), rng.int(1, 6))
            : alternating(rng.chance(0.5) ? 0 : 1, rng.int(1, 3), 0, rng.int(1, 6))
  const terms = [0, 1, 2, 3, 4, 9, 10].map(f.at)
  // A quotient that is the same for every n is no sequence to practice on.
  if (terms.slice(2).every((t) => qEq(qAbs(t), qAbs(terms[1]!)))) return null
  return small(terms, 500) ? formulaDraft(f) : null
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { quadratic: 15, quotient: 13, alternating: 17, rule: 28, twoBack: 12, factorial: 9, letters: 6 })
  if (plan === 'quadratic' || plan === 'quotient' || plan === 'alternating') return drawFormula(rng, plan)
  if (plan === 'rule') {
    const [first, p, r] = [rng.intExcept(-6, 9, [0]), rng.pick(RATES), rng.intExcept(-9, 9, [0])]
    // The rule keeps this one where it is, so every term would be the same.
    if (p * first + r === first) return null
    let x = first
    for (let i = 1; i <= RULE_LATER; i++) x = p * x + r
    return Math.abs(x) <= 9999 ? ruleDraft(first, p, r) : null
  }
  if (plan === 'twoBack') {
    const [p, r] = rng.pick(TWO_BACK)
    const [first, second] = [rng.intExcept(-3, 9, [0]), rng.intExcept(-3, 9, [0])]
    return first === second && rng.chance(0.7) ? null : twoBackDraft(first, second, p, r)
  }
  if (plan === 'factorial') {
    const m = rng.int(6, 14)
    const k = m - rng.int(2, 4)
    const j = rng.chance(0.25) ? 1 : rng.int(2, Math.min(4, m - k))
    if (k < 3 || k <= j) return null
    const made = factorialDraft(m, k, j)
    const [part] = made.parts
    return part?.kind === 'exact' && Number(part.answer) <= 20000 ? made : null
  }
  const [c, bottom, steps] = [rng.int(1, 2), rng.int(-1, 5), rng.chance(0.65) ? 2 : 3]
  return factorialLetterDraft(c, bottom + steps, bottom)
}

export const TERMS: PartsTemplate = {
  id: 'sq.terms',
  title: 'Write out the terms',
  description: 'Write the terms of a sequence from a formula or from a rule that builds each term from the one before, and simplify factorials.',
  draw,
}
