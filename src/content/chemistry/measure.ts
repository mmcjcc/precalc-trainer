/**
 * Measured numbers for chemistry lessons: drawing them, folding a sum into one number, and writing a calculation as the
 * task the sig-fig engine grades. Numbers are text from birth, so the zeros she sees are the zeros that are graded, and the
 * arithmetic is exact.
 *
 *   chainTask('12.5', ['/', molarMassOf('H2O')], ['*', CONSTANTS.avogadro])          12.5 ÷ 18.02 × 6.022 × 10²³
 *   sumTask('48.0', ['-', chainTask('5.41', ['*', counted(3)])])                     48.0 − 5.41 × 3
 */
import { analyseSigFigTask, familyOfOps, sigFigTaskTerms } from '@/engine/sigfigs/evaluate'
import {
  decToMinimalPlain,
  pow10,
  rat,
  ratAdd,
  ratDiv,
  ratEq,
  ratFirstPlace,
  ratFromDec,
  ratToDec,
  roundRatToPlace,
  type Rat,
} from '@/engine/sigfigs/decimal'
import { mustParseSigFig, sigFigDec } from '@/engine/sigfigs/parse'
import { canonicalForms } from '@/engine/sigfigs/round'
import { decimal, scientific } from '@/content/modules/sigFigs/numbers'
import type { Rng } from '@/content/rng'
import type { SigFigOp, SigFigOperand, SigFigTask, SigFigTerm } from '@/shared/types'
import { CONSTANTS, termOf, type ChemConstant } from './constants'
import { fullMolarMassOf, molarMassOf } from './masses'

// ---------------------------------------------------------------------------
// Given numbers
// ---------------------------------------------------------------------------

/**
 * A measurement from lo to hi with exactly `figs` significant figures and a nonzero last digit, so nobody has to wonder
 * whether a final zero counts: givenNumber(rng, 3, 0.1, 9.99) → '0.417', '6.03'.
 */
export function givenNumber(rng: Rng, figs: number, lo: number, hi: number): string {
  if (!(lo > 0 && hi >= lo) || !Number.isInteger(figs) || figs < 1) throw new Error(`chemistry: cannot draw ${figs} figures from ${lo} to ${hi}`)
  for (let tries = 0; tries < 500; tries++) {
    const x = lo + rng.next() * (hi - lo)
    // '6.03e+0': the digits and the power of ten come from the number's own text, not from a logarithm.
    const [digits, power] = x.toExponential(Math.max(figs - 1, 1)).split('e') as [string, string]
    const last = rng.int(1, 9)
    const after = figs - 1 - Number(power)
    if (after < 0) continue // 4170 to three figures: a final zero again. Those are written with a power of ten.
    const text = decimal(digits.replace('.', '').slice(0, figs - 1) + String(last), after)
    if (Number(text) >= lo && Number(text) <= hi) return text
  }
  throw new Error(`chemistry: no number with ${figs} figures and a nonzero last digit from ${lo} to ${hi}`)
}

/** The same in scientific notation, with the power of ten from lo to hi: givenScientific(rng, 3, 22, 24) → '4.17 x 10^23'. */
export function givenScientific(rng: Rng, figs: number, lo: number, hi: number): string {
  let digits = String(rng.int(1, 9))
  for (let i = 1; i < figs; i++) digits += String(rng.int(i === figs - 1 ? 1 : 0, 9))
  return scientific(digits, rng.int(lo, hi))
}

// ---------------------------------------------------------------------------
// Folding a sum into one number
// ---------------------------------------------------------------------------

function valueOf(text: string): Rat {
  return ratFromDec(sigFigDec(mustParseSigFig(text)))
}

/**
 * A sum as ONE number for a longer calculation (the sig-fig engine takes one level of brackets): a temperature change,
 * a total mass. foldSum(['85.6', '-22.0']) → '63.6'. Its last digit is the coarsest place of its terms, and a whole number
 * ending in 0 gets its point ('310.'), so its figures are counted as her class counts them.
 *
 * It throws when folding would round (19.53 + 2.5 is 22.03, good to the tenths): rounding halfway is the very slip the
 * lessons teach against. Draw the numbers to the same place, or grade the exact value with `roundedTask`.
 */
export function foldSum(texts: readonly string[]): string {
  if (texts.length === 0) throw new Error('chemistry: nothing to add')
  const place = Math.max(...texts.map((text) => mustParseSigFig(text).lastSigPlace))
  return exactAt(texts.map(valueOf).reduce(ratAdd), place, texts.join(' + '))
}

function exactAt(value: Rat, place: number, what: string): string {
  const rounded = roundRatToPlace(value, place)
  if (rounded.direction !== 'exact') throw new Error(`chemistry: ${what} cannot be folded without rounding it early (a whole number good to the ones is written 20., not 20)`)
  return canonicalForms(rounded.m, place).text
}

/** A whole Celsius temperature in kelvins, to the ones place: '25' → '298', '37' → '310.', '20' → '293'. */
export function kelvin(celsius: string): string {
  const value = valueOf(celsius)
  // A thermometer read to the degree: 20 °C is good to the ones although its zero carries no point.
  if (value.d !== 1n) throw new Error(`chemistry: ${celsius} °C is not a whole number of degrees`)
  const k = ratAdd(value, valueOf(CONSTANTS.kelvin.text))
  if (k.n <= 0n) throw new Error(`chemistry: ${celsius} °C is at or below absolute zero`)
  return exactAt(k, 0, `${celsius} °C`)
}

/** The same temperature with 273.15, which some books use: '25' → '298.15'. */
export function kelvinFull(celsius: string): string {
  return decToMinimalPlain(ratToDec(ratAdd(valueOf(celsius), valueOf('273.15'))))
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

/** One number of a calculation: her text, a constant, an exact count, or a smaller calculation in brackets. */
export type Num = string | SigFigTerm | ChemConstant | SigFigTask
export type Step<Op extends SigFigOp = SigFigOp> = readonly [Op, Num]

/** A count (a coefficient, a subscript): exact, so it never limits an answer. */
export function counted(n: number): SigFigTerm {
  return { text: String(n), exact: true, note: 'counted' }
}

function operandOf(num: Num): SigFigOperand {
  if (typeof num === 'string') return { text: num }
  if ('kind' in num) {
    if (num.kind !== 'muldiv' && num.kind !== 'addsub') throw new Error(`chemistry: a ${num.kind} task cannot sit inside a calculation`)
    return { terms: num.terms, ops: num.ops }
  }
  return 'line' in num ? termOf(num) : num
}

function build(kind: 'muldiv' | 'addsub', first: Num, steps: readonly Step[]): SigFigTask {
  const operands = [first, ...steps.map(([, num]) => num)].map(operandOf)
  const ops = steps.map(([op]) => op)
  const terms: SigFigTerm[] = []
  for (const operand of operands) {
    if (!('terms' in operand)) terms.push(operand)
    // A product inside a product would be read left to right without its brackets, which is a different number after ÷.
    else if (familyOfOps(operand.ops) === kind) throw new Error('chemistry: write a product of products as one chain, and a sum of sums as one sum')
  }
  return terms.length === operands.length ? { kind, terms, ops } : { kind: 'mixed', operands, ops }
}

/** A chain of × and ÷ from left to right; the answer keeps the fewest figures. */
export function chainTask(first: Num, ...steps: Step<'*' | '/'>[]): SigFigTask {
  return build('muldiv', first, steps)
}

/** A sum or difference from left to right; the answer keeps the coarsest place. */
export function sumTask(first: Num, ...steps: Step<'+' | '-'>[]): SigFigTask {
  return build('addsub', first, steps)
}

/** An exact quotient of two printed numbers, for `rootTask` and `roundedTask`. */
export function ratioOf(top: string, bottom: string): Rat {
  return ratDiv(valueOf(top), valueOf(bottom))
}

/** More digits than any answer keeps, so cutting here can never change how she must round. */
const WRITTEN = 14

function writtenOut(value: Rat): string {
  const place = ratFirstPlace(value) - WRITTEN + 1
  const cut = roundRatToPlace(value, place)
  return decToMinimalPlain({ int: cut.truncM, exp: place })
}

/** Any exact value as an answer to `figs` significant figures, for the few calculations the task kinds cannot hold. */
export function roundedTask(value: Rat, figs: number): SigFigTask {
  return { kind: 'round', text: writtenOut(value), sigFigs: figs }
}

function integerRoot(n: bigint): bigint {
  if (n < 2n) return n
  let x = pow10(Math.ceil(n.toString().length / 2))
  for (;;) {
    const next = (x + n / x) / 2n
    if (next >= x) return x
    x = next
  }
}

/** A square root (Graham's law) as an answer to `figs` significant figures: rootTask(ratioOf('44.01', '28.02'), 3) → 1.25. */
export function rootTask(radicand: Rat, figs: number): SigFigTask {
  if (radicand.n <= 0n) throw new Error('chemistry: the root needs a positive number')
  // √(n/d) = √(n·d) / d, scaled so that the whole-number root carries well over fourteen figures.
  const scale = 20 + radicand.d.toString().length
  const root = integerRoot(radicand.n * radicand.d * pow10(2 * scale))
  return roundedTask(rat(root, radicand.d * pow10(scale)), figs)
}

// ---------------------------------------------------------------------------
// Answers carried forward, and the other honest routes
// ---------------------------------------------------------------------------

/**
 * A task's answer as she would write it. With `guard` 1 it keeps one digit more, the way a student writes a number she will
 * use again: chainTask(answerText(partA), ...) and chainTask(answerText(partA, 1), ...) are two honest routes to part b.
 */
export function answerText(task: SigFigTask, guard = 0): string {
  const { exactValue, rounded, evaluation } = analyseSigFigTask(task)
  if (guard === 0) return evaluation.expected.text
  const place = rounded.place - guard
  return canonicalForms(roundRatToPlace(exactValue, place).m, place).text
}

/** Whether two printed numbers are the same value ('300' and '300.'). */
function sameNumber(a: string, b: string): boolean {
  return ratEq(valueOf(a), valueOf(b))
}

function swapTerms(task: SigFigTask, swaps: readonly (readonly [from: string, to: string])[]): SigFigTask {
  if (task.kind !== 'muldiv' && task.kind !== 'addsub' && task.kind !== 'mixed') return task
  const all = sigFigTaskTerms(task)
  const swapOf = (term: SigFigTerm) => (term.exact ? undefined : swaps.find(([from]) => sameNumber(from, term.text))?.[1])
  // The other value keeps all its digits and does not change how many the answer keeps: the printed number decides that.
  // (If nothing else is measured, something must still limit the answer, so the swapped number stays measured.)
  const free = all.some((term) => !term.exact && swapOf(term) === undefined)
  const swapped = (term: SigFigTerm): SigFigTerm => {
    const text = swapOf(term)
    return text === undefined ? term : free ? { text, exact: true } : { text }
  }
  if (task.kind !== 'mixed') return { ...task, terms: task.terms.map(swapped) }
  return { ...task, operands: task.operands.map((o) => ('terms' in o ? { ...o, terms: o.terms.map(swapped) } : swapped(o))) }
}

export interface RouteSources {
  /** Constants the task uses that have another honest value. */
  constants?: readonly ChemConstant[]
  /** Formulas whose molar mass the task uses: the unrounded atomic weights are the other route. */
  masses?: readonly string[]
  /** Celsius temperatures the task uses through `kelvin`: 273.15 is the other route. */
  celsius?: readonly string[]
}

/**
 * The same calculation with each other honest value put in, one at a time and then all together. Hand the list to the kit's
 * `agreeing(task, routes)` with any carried-forward routes added, and draw again when they do not agree. A source the task
 * does not use is a slip in the lesson, so it throws instead of quietly checking nothing.
 */
export function honestRoutes(task: SigFigTask, sources: RouteSources): SigFigTask[] {
  const swaps: [string, string][] = [
    ...(sources.constants ?? []).flatMap((c) => c.others.map((other): [string, string] => [c.text, other])),
    ...(sources.masses ?? []).map((formula): [string, string] => [molarMassOf(formula), fullMolarMassOf(formula)]),
    ...(sources.celsius ?? []).map((t): [string, string] => [kelvin(t), kelvinFull(t)]),
  ]
  for (const [from] of swaps) {
    if (!sigFigTaskTerms(task).some((term) => !term.exact && sameNumber(from, term.text))) throw new Error(`chemistry: ${from} is not a measured number of this calculation`)
  }
  // Some molar masses are the same either way (NaCl, 58.44): that is no other route.
  const other = swaps.filter(([from, to]) => !sameNumber(from, to))
  const single = other.map((swap) => swapTerms(task, [swap]))
  return single.length > 1 ? [...single, swapTerms(task, other)] : single
}
