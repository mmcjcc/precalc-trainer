/**
 * Small helpers shared by the data skills (psda.*): rounding for choices, a list of data from its counts, lists in words, a
 * stricter draw. `finish` is for the geometry skills too.
 */
import { ratEquals } from '@/notation/rational'
import { dec, mathTemplate, rat, toRat, type MathBuild, type MathTemplate, type MathTemplateSpec, type Num, type ParamsOf, type Rational, type Space } from '../../math/kit'
import { richToPlain } from '../../rich'
import { ENTRY_CHARS, entryForms, exactDecimal, readEntry } from '../../typed'
import type { Rich, SatDraft, SatTemplate } from '../../types'

/** Rounded half up to `places` decimals, exactly. */
export function roundTo(v: Num, places: number): Rational {
  const { n, d } = toRat(v)
  const by = 10 ** places
  return rat(Math.floor((2 * n * by + d) / (2 * d)), by)
}

const fits = (v: Rational, places: number) => (v.n * 10 ** places) % v.d === 0

/** A choice as a decimal: as it is when it has at most `exact` decimals, else rounded half up to `places`. */
export const showDecimal =
  (exact: number, places: number) =>
  (v: Rational): Rich =>
    `$${dec(fits(v, exact) ? v : roundTo(v, places))}$`

/** At most this many decimals? */
export const hasPlaces = (v: Num, places: number): boolean => fits(toRat(v), places)

/** The data behind a table or a dot plot: each value as often as it occurs, in order. */
export const spread = (values: readonly number[], counts: readonly number[]): number[] =>
  values.flatMap((v, i) => Array.from({ length: counts[i]! }, () => v))

/** The median of data in order. */
export function median(sorted: readonly number[]): Rational {
  const n = sorted.length
  return n % 2 === 1 ? rat(sorted[(n - 1) / 2]!) : rat(sorted[n / 2 - 1]! + sorted[n / 2]!, 2)
}

/**
 * A template that draws only what `change` lets through, while `build` still takes every set of numbers the question set has.
 * For numbers that make a true question but a poor one, and for wrong values nobody would pick.
 */
export function drawnAs<const S extends Space>(spec: MathTemplateSpec<S>, change: (built: MathBuild, p: ParamsOf<S>) => MathBuild | null): MathTemplate<S> {
  const build = (p: ParamsOf<S>): MathBuild | null => {
    const built = spec.build(p)
    return built && change(built, p)
  }
  return { ...mathTemplate({ ...spec, build }), build: spec.build }
}

// ---------------------------------------------------------------------------------------------------------------
// How numbers are written
// ---------------------------------------------------------------------------------------------------------------

/** 27000 is 27,000 in the text and in the formulas; the digits after a decimal point stay together. */
export const withCommas = (rich: Rich): Rich =>
  rich
    .split(/(\{\$\}|\$(?:\\.|[^$\\])*\$)/)
    .map((piece) => piece.replace(/(?<![\d.])\d{4,}/g, (digits) => digits.replace(/\B(?=(\d{3})+$)/g, piece.startsWith('$') ? '{,}' : ',')))
    .join('')

/** The shortest exact way to type a value as a decimal: 47.6, 0.505. Null for 1/3 and for 12.345, which the box cannot take. */
export function typedDecimal(v: Rational): string | null {
  return entryForms(v).find((f) => f.includes('.') && ratEquals(readEntry(f)!, v)) ?? null
}

/** Can the box take this value exactly, as a fraction or as a decimal? */
export const typesExactly = (v: Rational): boolean => entryForms(v).some((f) => ratEquals(readEntry(f)!, v))

/** A typed answer as the solution ends: 47.6 and not 238/5, 2/5 and not 0.4. A fraction too long for the box is a decimal too. */
function asSolved(answer: string, end: Rich): string {
  const v = readEntry(answer)!
  const decimal = v.d === 1 ? null : typedDecimal(v)
  if (decimal === null) return answer
  const numbers: string[] = richToPlain(end).replace(/−/g, '-').match(/-?\d+(?:\.\d+)?/g) ?? []
  return numbers.includes(exactDecimal(v)!) || answer.replace('-', '').length > ENTRY_CHARS ? decimal : answer
}

function written(draft: SatDraft): SatDraft {
  const solution = draft.solution.map(withCommas)
  const words = { question: withCommas(draft.question), solution }
  const why = <T extends { why: Rich }>(x: T): T => ({ ...x, why: withCommas(x.why) })
  if (draft.format === 'typed') return { ...draft, ...words, accept: draft.accept.map((a) => asSolved(a, solution[solution.length - 1]!)), traps: draft.traps.map(why) }
  const choice = <T extends { text: Rich; why: Rich }>(x: T): T => ({ ...why(x), text: withCommas(x.text) })
  const [a, b, c] = draft.wrong
  return { ...draft, ...words, right: choice(draft.right), wrong: [choice(a), choice(b), choice(c)] }
}

/** The last thing done to every question of a file: thousands commas everywhere, and typed answers in the solution's form. */
export const finish = <T extends SatTemplate>(t: T): T => ({ ...t, make: (...args) => written(t.make(...args)) })

export const sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0)

/** 3, 5 and 8 */
export const and = (list: readonly (string | number)[]): string => `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`

export const upper = (s: string): string => s[0]!.toUpperCase() + s.slice(1)
export const lower = (s: string): string => s[0]!.toLowerCase() + s.slice(1)
