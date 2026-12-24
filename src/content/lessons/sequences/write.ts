/** How this lesson writes its numbers and formulas. Every value is an exact fraction (`Q`). */
import { sum, tex } from '@/content/parts/format'
import { q, qAbs, qDiv, qMul, Q1, qText, type Q } from '@/engine/trig/rational'

export { q, qAbs, qAdd, qDiv, qEq, qIsInt, qMul, qNeg, qNum, qSub, qText, type Q } from '@/engine/trig/rational'

/** What every exact answer here may look like. */
export const NUMBER_HINT = 'Type a whole number or a fraction like 43/2, with its minus sign if it has one.'
export const FORMULA_HINT = 'Type a formula in n. It does not have to be multiplied out. Use ^ for a power and parentheses around its exponent.'

export function qPow(r: Q, k: number): Q {
  let out: Q = Q1
  for (let i = 0; i < Math.abs(k); i++) out = qMul(out, r)
  return k < 0 ? qDiv(Q1, out) : out
}

/** A value in KaTeX: "-\frac{7}{3}". */
export const vt = (v: Q): string => tex(qText(v)).trim()

/** The same in the middle of a calculation, where a negative number needs its brackets. */
export const inside = (v: Q): string => (v.n < 0 ? `\\left(${vt(v)}\\right)` : vt(v))

/** What a power is taken of: a fraction or a negative number needs brackets, 2 does not. */
export const baseTex = (r: Q): string => (r.n < 0 || r.d !== 1 ? `\\left(${vt(r)}\\right)` : `${r.n}`)
export const baseText = (r: Q): string => (r.n < 0 || r.d !== 1 ? `(${qText(r)})` : `${r.n}`)

/** a·r^exponent in KaTeX: "5\cdot 2^{k-1}", "162\left(\frac{1}{3}\right)^{k}". */
export const powerTex = (a: Q, r: Q, exponent: string): string => `${vt(a)}${r.n < 0 || r.d !== 1 ? '' : '\\cdot '}${baseTex(r)}^{${exponent}}`

/** The same as she would type it: "3 * 2^(n - 1)", "(3/2) * 4^n". */
export function powerText(a: Q, r: Q, exponent: string): string {
  const front = a.d === 1 ? `${a.n}` : a.n < 0 ? `-(${qText(qAbs(a))})` : `(${qText(a)})`
  return `${front} * ${baseText(r)}^${/^\w$/.test(exponent) ? exponent : `(${exponent})`}`
}

/** "dn + c" typed: "4n + 1", "(3/2)n - 1". */
export const lineText = (d: Q, c: Q, letter = 'n'): string => sum([[[d.n, d.d], letter], [[c.n, c.d], '']])

/** A letter's coefficient with a number put in for the letter: "3(5)", "5", "-5", "\frac{3}{2}(5)". */
export function put(c: Q, value: number): string {
  if (c.d === 1 && Math.abs(c.n) === 1) return `${c.n < 0 ? '-' : ''}${value}`
  return `${vt(c)}(${value})`
}

/** A number added at the end of a calculation: " + 3", " - 2", "" for zero. */
export const plus = (c: Q): string => (c.n === 0 ? '' : ` ${c.n < 0 ? '-' : '+'} ${vt(qAbs(c))}`)

/** One number divided by another, on one line. */
export const over = (a: Q, b: Q): string => `${vt(a)} \\div ${inside(b)}`

/** "a, b, c" for a list typed as an answer. */
export const listText = (values: readonly Q[]): string => values.map(qText).join(', ')
export const listTex = (values: readonly Q[]): string => values.map(vt).join(',\\ ')

/** Terms added up in KaTeX: "12 - 4 + \frac{4}{3}". */
export const addedTex = (values: readonly Q[]): string => values.map((v, i) => (i === 0 ? vt(v) : `${v.n < 0 ? '-' : '+'} ${vt(qAbs(v))}`)).join(' ')

/** a₁(1 − rⁿ)/(1 − r). */
export const geometricSum = (first: Q, r: Q, n: number): Q => {
  let total = q(0)
  let term = first
  for (let i = 0; i < n; i++) {
    total = q(total.n * term.d + term.n * total.d, total.d * term.d)
    term = qMul(term, r)
  }
  return total
}
