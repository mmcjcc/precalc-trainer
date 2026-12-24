/**
 * What every math item file is written with: numbers and formulas as text, and `mathTemplate`, which turns a pure function
 * of the parameters into a SatTemplate. It draws the parameters, redraws when the function says no, picks three wrong
 * choices so that the right answer does not always stand in the same place, and makes the typed version.
 */
import { rat, ratEquals, ratToNumber, ratToString, type Rational } from '@/notation/rational'
import type { Rng } from '../../rng'
import { sameTextKey } from '../rich'
import { sameChoice } from '../sameChoice'
import { entryForms, exactDecimal, gradeTyped } from '../typed'
import type { Rich, SatDraft, SatFormat, SatLevel, SatStimulus, SatTemplate, SatTrap, SatWrong } from '../types'

export { rat, ratAbs, ratAdd, ratDiv, ratMul, ratNeg, ratSub, ratToNumber, type Rational } from '@/notation/rational'

/** An exact number: a whole number, or a fraction from `rat(7, 2)`. Never a computed decimal: write 0.1 as rat(1, 10). */
export type Num = number | Rational

export const toRat = (v: Num): Rational => (typeof v === 'number' ? rat(v) : v)
export const isWhole = (v: Num): boolean => toRat(v).d === 1
export const isNegative = (v: Num): boolean => toRat(v).n < 0

/** lo, lo + step, ... up to hi, both ends included. */
export function range(lo: number, hi: number, step = 1): number[] {
  const out: number[] = []
  for (let v = lo; v <= hi; v += step) out.push(v)
  return out
}

export function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b)
}

// ---------------------------------------------------------------------------------------------------------------
// TeX: put the result between dollar signs
// ---------------------------------------------------------------------------------------------------------------

/** -5, \frac{7}{2}, -\frac{7}{2} */
export function num(v: Num): string {
  const { n, d } = toRat(v)
  return d === 1 ? String(n) : `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`
}

/** 33.75; a value whose decimal does not end stays a fraction. */
export function dec(v: Num): string {
  const r = toRat(v)
  return exactDecimal(r) ?? num(r)
}

/** A number after an operation sign: (-3), and 3 as it is. */
export const paren = (v: Num): string => (isNegative(v) ? `(${num(v)})` : num(v))

/** A coefficient with its letters: x, -x, 3x, \frac{3}{2}x. */
export function coef(a: Num, letters: string): string {
  const r = toRat(a)
  if (letters === '') return num(r)
  if (r.d === 1 && Math.abs(r.n) === 1) return `${r.n < 0 ? '-' : ''}${letters}`
  return `${num(r)}${letters}`
}

/** [[3, 'x^2'], [-5, 'x'], [2, '']] is 3x^2 - 5x + 2. A zero term is left out. */
export function terms(...list: readonly (readonly [Num, string])[]): string {
  let out = ''
  for (const [a, letters] of list) {
    const r = toRat(a)
    if (r.n === 0) continue
    const size = coef(rat(Math.abs(r.n), r.d), letters)
    out += out === '' ? `${r.n < 0 ? '-' : ''}${size}` : ` ${r.n < 0 ? '-' : '+'} ${size}`
  }
  return out || '0'
}

/** ax + b */
export const lin = (a: Num, b: Num, x = 'x'): string => terms([a, x], [b, ''])
/** ax^2 + bx + c */
export const quad = (a: Num, b: Num, c: Num, x = 'x'): string => terms([a, `${x}^2`], [b, x], [c, ''])
/** (3, -2) */
export const point = (x: Num, y: Num): string => `(${num(x)}, ${num(y)})`

// ---------------------------------------------------------------------------------------------------------------
// Rich text: ready to use in a sentence
// ---------------------------------------------------------------------------------------------------------------

/** A formula inside a sentence. */
export const M = (tex: string): Rich => `$${tex}$`

/** A number in a sentence: −5, 1,200 with `commas`, and a fraction as math. */
export function say(v: Num, opts: { commas?: boolean } = {}): Rich {
  const r = toRat(v)
  if (r.d !== 1) return M(num(r))
  const size = opts.commas ? group(String(Math.abs(r.n))) : String(Math.abs(r.n))
  return `${r.n < 0 ? '−' : ''}${size}`
}

/** The same as a decimal: 33.75, −0.5. */
export const sayDec = (v: Num): Rich => (exactDecimal(toRat(v)) ?? M(num(v))).replace(/^-/, '−')

/** Money: {$}16, {$}12.50, {$}1,200. Shown as $16, $12.50, $1,200. */
export function money(v: Num): Rich {
  const r = toRat(v)
  if (r.d === 1) return `{$}${group(String(r.n))}`
  const [whole, cents = ''] = (exactDecimal(r) ?? ratToNumber(r).toFixed(2)).split('.')
  return `{$}${group(whole!)}.${cents.padEnd(2, '0')}`
}

const group = (digits: string) => digits.replace(/\B(?=(\d{3})+$)/g, ',')

// ---------------------------------------------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------------------------------------------

export interface MathWrong {
  /** An exact number when the answer is one; otherwise the choice's text. */
  value: Num | Rich
  slip: string
  why: Rich
}

/** What the function of one set of parameters gives back. */
export interface MathBuild {
  question: Rich
  stimulus?: SatStimulus[]
  /** An exact number (it can then be typed), or the text of the right choice. */
  answer: Num | Rich
  /** Why the answer is right, for the list of choices. Left out: the last step of the solution. */
  because?: Rich
  /** 3 to 5 wrong choices, each with its slip. One equal to the answer or to an earlier one is dropped, 2(x + 3) for 2x + 6 too. */
  pool: MathWrong[]
  /** 2 to 5 steps, the last with the answer. */
  solution: Rich[]
  family?: string
  /** The question asks for a form, so text choices of equal value are kept (types.ts). */
  forms?: true
}

export type Space = Record<string, readonly unknown[]>
export type ParamsOf<S extends Space> = { [K in keyof S]: S[K][number] }

export interface MathTemplateSpec<S extends Space> {
  /** 'st.pc-change' */
  id: string
  version: number
  title: string
  level: SatLevel
  /** Default ['mc', 'typed']. A template whose answer is text is ['mc']. */
  formats?: SatFormat[]
  /** The values each parameter can take. */
  space: S
  /** Parameters that work, for the one draw in millions that finds none. */
  first: ParamsOf<S>
  /** Multiple choice: use whole-number choices only, and redraw when fewer than three are left. */
  whole?: boolean
  /** How a number choice is printed: 'fraction' (default), 'decimal', or your own ({$}, units). */
  show?: 'fraction' | 'decimal' | ((v: Rational) => Rich)
  /** Same parameters, same question; null when these parameters break a rule. No random numbers in here. */
  build: (p: ParamsOf<S>) => MathBuild | null
}

export interface MathTemplate<S extends Space = Space> extends SatTemplate {
  space: S
  first: ParamsOf<S>
  build: (p: ParamsOf<S>) => MathBuild | null
}

const TRIES = 400

export function mathTemplate<const S extends Space>(spec: MathTemplateSpec<S>): MathTemplate<S> {
  const { id, version, title, level, space, first, build } = spec
  const formats = spec.formats ?? ['mc', 'typed']
  const show: (v: Rational) => Rich =
    typeof spec.show === 'function' ? spec.show : spec.show === 'decimal' ? (v) => M(dec(v)) : (v) => M(num(v))
  const make = (rng: Rng, _level: SatLevel, format: SatFormat): SatDraft => {
    for (let t = 0; t <= TRIES; t++) {
      const p = t === TRIES ? first : (Object.fromEntries(Object.entries(space).map(([k, values]) => [k, rng.pick(values)])) as ParamsOf<S>)
      const built = build(p)
      const draft = built && toDraft(built, rng, format, show, spec.whole ?? false)
      if (draft) return draft
    }
    throw new Error(`${id}: the parameters in \`first\` do not make a ${format} question`)
  }
  return { id, version, title, levels: [level], formats, make, space, first, build }
}

function toDraft(b: MathBuild, rng: Rng, format: SatFormat, show: (v: Rational) => Rich, whole: boolean): SatDraft | null {
  const base = {
    stimulus: b.stimulus ?? [],
    question: b.question,
    solution: b.solution,
    ...(b.family !== undefined ? { family: b.family } : {}),
  }
  const because = b.because ?? b.solution[b.solution.length - 1]!
  if (typeof b.answer === 'string') {
    if (format === 'typed') throw new Error(`"${b.answer}" is not a number, so this template is multiple choice only`)
    const taken: Rich[] = [b.answer]
    const same = b.forms ? (x: Rich, y: Rich) => sameTextKey(x) === sameTextKey(y) : sameChoice
    const wrong: SatWrong[] = []
    for (const w of b.pool) {
      const text = typeof w.value === 'string' ? w.value : show(toRat(w.value))
      if (taken.some((t) => same(t, text))) continue
      taken.push(text)
      wrong.push({ text, slip: w.slip, why: w.why })
    }
    if (wrong.length < 3) return null
    return { ...base, format: 'mc', right: { text: b.answer, why: because }, wrong: rng.shuffle(wrong).slice(0, 3) as [SatWrong, SatWrong, SatWrong], ...(b.forms ? { forms: b.forms } : {}) }
  }

  const answer = toRat(b.answer)
  const pool: { v: Rational; slip: string; why: Rich }[] = []
  for (const w of b.pool) {
    if (typeof w.value === 'string') throw new Error(`the answer is a number and a wrong choice is the text "${w.value}"`)
    const v = toRat(w.value)
    if (!ratEquals(v, answer) && !pool.some((x) => ratEquals(x.v, v))) pool.push({ v, slip: w.slip, why: w.why })
  }

  if (format === 'typed') {
    if (entryForms(answer).length === 0) return null
    const accept = [ratToString(answer)]
    const traps: SatTrap[] = []
    // Four at most: the values she can type exactly come first.
    const ends = (v: Rational) => (exactDecimal(v) === null ? 1 : 0)
    for (const { v, slip, why } of pool.slice().sort((a, b) => ends(a.v) - ends(b.v))) {
      const forms = entryForms(v)
      // A slip she cannot type, or one that rounds to the right answer, is no trap.
      if (forms.length === 0 || forms.some((f) => gradeTyped(f, { accept, traps: [] }).verdict === 'right')) continue
      if (traps.length < 4) traps.push({ value: ratToString(v), slip, why })
    }
    return traps.length > 0 ? { ...base, format: 'typed', accept, traps } : null
  }

  const usable = whole ? pool.filter((w) => w.v.d === 1) : pool
  if (usable.length < 3 || (whole && answer.d !== 1)) return null
  const chosen = threeAround(answer, usable, rng)
  const wrong = chosen.map(({ v, slip, why }) => ({ text: show(v), slip, why })) as [SatWrong, SatWrong, SatWrong]
  const texts = new Set([show(answer), ...wrong.map((w) => w.text)].map(sameTextKey))
  if (texts.size < 4) return null
  return { ...base, format: 'mc', right: { text: show(answer), why: because }, wrong, order: 'ascending' }
}

/** Three of the pool: first the place the right answer takes by size, evenly among the possible ones, then three that put it there. */
function threeAround<T extends { v: Rational }>(answer: Rational, pool: readonly T[], rng: Rng): T[] {
  const at = ratToNumber(answer)
  const byPlace = new Map<number, T[][]>()
  for (let i = 0; i < pool.length; i++) {
    for (let j = i + 1; j < pool.length; j++) {
      for (let k = j + 1; k < pool.length; k++) {
        const three = [pool[i]!, pool[j]!, pool[k]!]
        const place = three.filter((w) => ratToNumber(w.v) < at).length
        byPlace.set(place, [...(byPlace.get(place) ?? []), three])
      }
    }
  }
  return rng.pick(byPlace.get(rng.pick([...byPlace.keys()].sort()))!)
}
