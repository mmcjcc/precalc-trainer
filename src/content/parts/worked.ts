/**
 * Works out the equalities a lesson prints, and names the ones that are not true: "$8 \div 2 = 5$", or
 * "59.8 g ÷ 208.23 g/mol = 0.278 mol of BaCl₂". Imported by tests only.
 *
 * A side is judged when it is made of numbers: + − · × ÷ / powers, roots, brackets, |x|, π, i, vectors ⟨a, b⟩, the trig
 * functions, ln and log, with units and formulas behind the numbers set aside. A side with a letter in it is left alone.
 * A rounded answer has to be the right rounding: after ≈ always, after = only when something was measured (a decimal or
 * a unit stands on the left), as chemistry writes it.
 */
import { mathWords } from '@/shared/mathText'

// --- numbers, complex ones too: a vector ⟨a, b⟩ is read as a + bi ----------------------------------------------

interface Value {
  re: number
  im: number
}

const of = (re: number, im = 0): Value => ({ re, im })
const plus = (a: Value, b: Value): Value => of(a.re + b.re, a.im + b.im)
const minus = (a: Value, b: Value): Value => of(a.re - b.re, a.im - b.im)
const times = (a: Value, b: Value): Value => of(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re)
const size = (a: Value): number => Math.hypot(a.re, a.im)

/** A side that cannot be worked out: it is not judged. */
class NotPlain extends Error {}
const stop = (): never => {
  throw new NotPlain()
}

function over(a: Value, b: Value): Value {
  const d = b.re ** 2 + b.im ** 2
  return d === 0 ? stop() : of((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d)
}

function raise(base: Value, by: Value): Value {
  if (by.im !== 0) return stop()
  if (base.im === 0 && (base.re >= 0 || Number.isInteger(by.re))) return of(base.re ** by.re)
  if (!Number.isInteger(by.re) || Math.abs(by.re) > 60) return stop()
  let v = of(1)
  for (let k = 0; k < Math.abs(by.re); k++) v = times(v, base)
  return by.re < 0 ? over(of(1), v) : v
}

const FUNCTIONS: Record<string, (x: number) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, sec: (x) => 1 / Math.cos(x), csc: (x) => 1 / Math.sin(x), cot: (x) => 1 / Math.tan(x), ln: Math.log, log: Math.log10,
}
const INVERSE: Record<string, (x: number) => number> = { sin: Math.asin, cos: Math.acos, tan: Math.atan }

// --- a line as tokens ------------------------------------------------------------------------------------------

type Token = { t: 'number'; value: number; s: string; unit?: string } | { t: 'word'; s: string; spaced: boolean } | { t: 'mark'; s: string; unit?: string } | { t: 'function'; s: string }

const RAISED: Record<string, string> = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '+' }
const UNITS = 'g|kg|mg|[µμ]g|ng|Mg|mol|mmol|[µμ]mol|L|mL|cL|dL|kL|[µμ]L|kPa|Pa|atm|torr|mmHg|psi|K|C|F|J|kJ|MJ|cal|kcal|Cal|cm|mm|[µμ]m|nm|pm|km|dm|Mm|m|s|ms|[µμ]s|ns|ks|min|h|hr|M|mM|N|V|A|ft|in|mi|yd|lb|oz|gal|qt|rxn|hours?|minutes?|seconds?|days?|years?|feet|foot|inch(?:es)?|miles?|dollars?|cents?|moles?|grams?|liters?|milliliters?|quarts?|cups?|units?|degrees?|kelvins?|atoms?|molecules?|ions?|particles?|electrons?'
const UNIT = new RegExp(`^(?:${UNITS})$`)
const FORMULA = '(?:[A-Z][a-z]?[₀-₉]*|\\((?:[A-Z][a-z]?[₀-₉]*)+\\)[₀-₉]*)+(?:[⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻])?(?:\\((?:s|l|g|aq)\\))?'
/** "2 mol of Fe(OH)₃", "18.0 g water": what it is an amount of. */
const AMOUNT_OF = new RegExp(`(?<=[\\d.)⁰¹²³⁴-⁹]\\s*)(g|kg|mg|mol|mmol|L|mL|kJ|moles?|grams?|liters?)\\s+(?:of\\s+)?(?:${FORMULA}|solution|water|gas|ice|steam|solute|solvent|ions?|atoms?|molecules?|electrons?)(?![\\p{L}₀-₉])`, 'gu')

function cut(line: string): Token[] {
  const s = line
    .replace(AMOUNT_OF, '$1')
    .replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
    .replace(/[−–]/g, '-')
    .replace(/⟨([^⟨⟩,]+),([^⟨⟩,]+)⟩/g, '(($1)+($2)i)')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, (m) => `^(${[...m].map((c) => RAISED[c]).join('')})`)
  const out: Token[] = []
  let spaced = true
  for (let i = 0; i < s.length; ) {
    const rest = s.slice(i)
    const space = /^\s+/.exec(rest)
    if (space) {
      i += space[0].length
      spaced = true
      continue
    }
    const number = /^\d*\.?\d+/.exec(rest)?.[0]
    const name = /^(?:sin|cos|tan|sec|csc|cot|ln|log)(?![\p{L}₀-₉])/u.exec(rest)?.[0]
    const word = /^\p{L}[\p{L}’'₀-₉]*/u.exec(rest)?.[0]
    const scale = /^°[CF](?!\p{L})/u.exec(rest)?.[0]
    const text = number ?? name ?? scale ?? word ?? rest[0]!
    if (number !== undefined) out.push({ t: 'number', value: Number(number), s: number })
    else if (name !== undefined) out.push({ t: 'function', s: name })
    else if (scale !== undefined) out.push({ t: 'word', s: scale[1]!, spaced: true })
    else if (word === 'π') out.push({ t: 'number', value: Math.PI, s: 'π' })
    else if (word === 'i') out.push({ t: 'mark', s: 'i' })
    else if (word !== undefined) out.push({ t: 'word', s: word, spaced })
    else out.push({ t: 'mark', s: text })
    i += text.length
    spaced = false
  }
  return out
}

const isMark = (t: Token | undefined, s: string): boolean => t?.t === 'mark' && t.s === s
const unitName = (t: Token | undefined): boolean => t?.t === 'word' && UNIT.test(t.s)
/** A unit behind a number. "10A" is ten times A: one letter needs its space, except behind another unit ("mol/L"). */
const isUnit = (t: Token): t is Token & { t: 'word' } => t.t === 'word' && unitName(t) && (t.spaced || t.s.length > 1)

/** Takes the units off ("8.31 J/(mol·K)", "21.7 cm³") and notes them on the number or bracket they stood behind. */
function withoutUnits(all: Token[]): Token[] {
  const out: Token[] = []
  /** From an opening bracket to the one that closes it: (mol·K), (cm^(3)). */
  const pastBracket = (open: number): number => {
    let depth = 0
    for (let k = open; k < all.length; k++) {
      if (isMark(all[k], '(')) depth++
      else if (isMark(all[k], ')') && --depth === 0) return k
    }
    return all.length
  }
  for (let k = 0; k < all.length; k++) {
    const t = all[k]!
    const before = out[out.length - 1]
    if (!isUnit(t) || !before || !(before.t === 'number' || isMark(before, ')'))) {
      out.push({ ...t })
      continue
    }
    let unit = t.s
    for (;;) {
      if (isMark(all[k + 1], '^') && isMark(all[k + 2], '(')) k = pastBracket(k + 2)
      else if ((isMark(all[k + 1], '/') || isMark(all[k + 1], '·')) && unitName(all[k + 2])) {
        unit += `/${(all[k + 2] as Token).s}`
        k += 2
      } else if (isMark(all[k + 1], '/') && isMark(all[k + 2], '(') && unitName(all[k + 3])) {
        unit += `/${(all[k + 3] as Token).s}`
        k = pastBracket(k + 2)
      } else break
    }
    if (before.t === 'number' || before.t === 'mark') before.unit = unit
  }
  return out
}

// --- a side as a value -----------------------------------------------------------------------------------------

function valueOfSide(side: readonly Token[]): Value | null {
  let i = 0
  const next = (s: string): boolean => isMark(side[i], s)
  const take = (s: string): boolean => (next(s) ? (i++, true) : false)

  const sum = (): Value => {
    let v = product()
    for (;;) {
      if (take('+')) v = plus(v, product())
      else if (take('-')) v = minus(v, product())
      else return v
    }
  }
  /** Does a factor start here without a sign for times: 2(3), 3√26, 6cos 210°? Two numbers in a row are no product. */
  const factorAhead = (): boolean => {
    const t = side[i]
    if (!t) return false
    if (t.t === 'number') return side[i - 1]?.t !== 'number' || t.s === 'π'
    return t.t === 'function' || (t.t === 'mark' && /^[([√∛i]$/.test(t.s))
  }
  const product = (): Value => {
    let v = signed()
    for (;;) {
      if (take('·') || take('×')) v = times(v, signed())
      else if (take('÷')) v = over(v, divisor())
      else if (take('/')) v = over(v, signed())
      else if (factorAhead()) v = times(v, power())
      else return v
    }
  }
  /** What ÷ divides by. A fraction bar and factors without a sign hold tighter: 6 ÷ 3/4 is 8, as the stacked fraction shows. */
  const divisor = (): Value => {
    let v = signed()
    for (;;) {
      if (take('/')) v = over(v, signed())
      else if (factorAhead()) v = times(v, power())
      else return v
    }
  }
  const signed = (): Value => (take('-') ? times(of(-1), signed()) : take('+') ? signed() : power())
  const power = (): Value => {
    let v = atom()
    while (next('°') || next('%')) v = side[i++]!.s === '°' ? times(v, of(Math.PI / 180)) : v
    return take('^') ? raise(v, next('(') ? atom() : signed()) : v
  }
  const real = (v: Value): number => (v.im === 0 ? v.re : stop())
  const applied = (name: string): Value => {
    const by = take('^') ? real(next('(') ? atom() : signed()) : 1
    const f = by === -1 ? INVERSE[name] : FUNCTIONS[name]
    if (!f) return stop()
    // sin(30°), sin 5π/6 and 2sin 30° + 1: a bracket, or the factors up to the next sign.
    let x = next('(') ? power() : signed()
    while (next('/') || (side[i]?.t === 'number' && side[i]!.s === 'π')) x = take('/') ? over(x, power()) : times(x, power())
    const v = f(real(x))
    return Number.isFinite(v) && Math.abs(v) < 1e14 ? of(by === -1 ? v : v ** by) : stop()
  }
  const atom = (): Value => {
    const t = side[i]
    if (!t) return stop()
    i++
    if (t.t === 'number') return of(t.value)
    if (t.t === 'function') return applied(t.s)
    if (t.t !== 'mark') return stop()
    if (t.s === 'i') return of(0, 1)
    if (t.s === '√') {
      const x = real(atom())
      return x < 0 ? of(0, Math.sqrt(-x)) : of(Math.sqrt(x))
    }
    if (t.s === '∛') return of(Math.cbrt(real(atom())))
    const shut = { '(': ')', '[': ']', '|': '|' }[t.s]
    if (shut === undefined) return stop()
    const v = sum()
    return take(shut) ? (shut === '|' ? of(size(v)) : v) : stop()
  }
  try {
    const v = sum()
    return i === side.length && Number.isFinite(v.re) && Number.isFinite(v.im) ? v : null
  } catch (e) {
    if (e instanceof NotPlain) return null
    throw e
  }
}

// --- equalities ------------------------------------------------------------------------------------------------

const RELATION = /^[=≈<>≤≥≠]$/
const inMath = (t: Token | undefined): boolean => t !== undefined && (t.t === 'number' || t.t === 'function' || (t.t === 'mark' && /^[-+·×÷/^()[\]√∛|°%i]$/.test(t.s)))
/** Words that belong to the number behind or before them: "40% of 50 = 20", "2 squared = 4". */
const TIED = /^(?:of|twice|half|double|triple|minus|plus|times|over|squared|cubed|by|per|from|than|to|root)$/i
const outside = (t: Token | undefined): boolean =>
  t === undefined || (t.t === 'word' && t.s.length > 1 && !TIED.test(t.s)) || (t.t === 'mark' && (/^[:;,.!?“”"→⇒)(]$/.test(t.s) || RELATION.test(t.s)))

/** "Mn + 4(−2) = −1": the sum starts at the symbol, not at the plus. A minus is taken so only behind a symbol: "that gives −6 + 2 = −4". */
const goesOn = (word: Token | undefined, first: Token | undefined): boolean =>
  word?.t === 'word' && first?.t === 'mark' && (/^[+·×÷/^]$/.test(first.s) || (first.s === '-' && /^[A-Z][a-z]?[₀-₉]*$/.test(word.s)))

/** The part of a side behind a bracket that stays open ("(2² = 4)"), counting from the equals sign. */
function insideBracket(side: Token[], from: 'left' | 'right'): Token[] {
  const [open, shut] = from === 'right' ? [/^[([]$/, /^[)\]]$/] : [/^[)\]]$/, /^[([]$/]
  const order = from === 'right' ? side : [...side].reverse()
  let depth = 0
  for (const [k, t] of order.entries()) {
    if (t.t !== 'mark') continue
    if (open.test(t.s)) depth++
    else if (shut.test(t.s) && depth-- === 0) return from === 'right' ? side.slice(0, k) : side.slice(side.length - k)
  }
  return side
}

/** The size of the last figure a rounded number shows: 0.01 for 2.40, 10 for 1240. Null when the side is no lone number. */
function lastFigure(side: readonly Token[]): number | null {
  const numbers = side.filter((t) => t.t === 'number')
  const shape = side.map((t) => (t.t === 'number' ? 'n' : t.s)).join('')
  const m = /^\(?-?n(?:×n\^\(?-?n\)?)?[°%]?\)?$/.exec(shape)
  if (!m || numbers[0]!.s === 'π') return null
  const s = numbers[0]!.s
  const place = s.includes('.') ? 10 ** -(s.length - s.indexOf('.') - 1) : 10 ** (/0*$/.exec(s)![0].length === s.length ? 0 : /0*$/.exec(s)![0].length)
  const power = numbers.length > 1 ? size(valueOfSide(side)!) / numbers[0]!.value : 1
  return place * power * (side.some((t) => isMark(t, '°')) ? Math.PI / 180 : 1)
}

const say = (side: readonly Token[]): string => side.map((t) => t.s + ('unit' in t && t.unit ? ` ${t.unit}` : '')).join(' ')
const short = (v: Value): string => String(Number(v.re.toPrecision(8))) + (v.im ? ` + ${Number(v.im.toPrecision(8))}i` : '')

export interface Worked {
  /** Every equality that is not true, with both values. */
  wrong: string[]
  /** How many were worked out. */
  judged: number
}

/** Reads one math text. */
export function workOut(text: string): Worked {
  const all = withoutUnits(cut(text.includes('$') ? mathWords(text) : text))
  const wrong: string[] = []
  let judged = 0
  all.forEach((sign, at) => {
    if (!isMark(sign, '=') && !isMark(sign, '≈')) return
    let from = at
    while (inMath(all[from - 1])) from--
    let to = at + 1
    while (inMath(all[to])) to++
    const left = insideBracket(all.slice(from, at), 'left')
    const right = insideBracket(all.slice(at + 1, to), 'right')
    if (left.length === at - from && (!outside(all[from - 1]) || goesOn(all[from - 1], left[0]))) return
    if (right.length === to - at - 1) {
      if (!outside(all[to])) return
      // "37 = 17 protons + 20 neutrons": the sum goes on past the word.
      const beyond = all[to + 1]
      if (all[to]?.t === 'word' && beyond?.t === 'mark' && /^[-+·×÷/]$/.test(beyond.s)) return
    }
    const [a, b] = [valueOfSide(left), valueOfSide(right)]
    if (!a || !b) return
    // "i = 3" counts the particles of a salt: that i is a letter, not √−1.
    if ((left.length === 1 && isMark(left[0], 'i') && b.im === 0) || (right.length === 1 && isMark(right[0], 'i') && a.im === 0)) return
    // "1 mol = 18.02 g" says what goes with what.
    const [one, other] = [left[0]!, right[0]!]
    if (left.length === 1 && right.length === 1 && one.t === 'number' && other.t === 'number' && one.unit && other.unit && one.unit !== other.unit) return
    judged++
    const off = size(minus(a, b))
    if (off <= 1e-9 + 1e-7 * size(a)) return
    const last = lastFigure(right)
    const measured = left.some((t) => (t.t === 'number' && (t.s.includes('.') || t.unit !== undefined)) || (t.t === 'mark' && t.unit !== undefined))
    if (last !== null && (sign.s === '≈' || measured) && off <= 0.5 * last * (1 + 1e-9) + 1e-12) return
    // A rounded vector or root: every number on the right is off by half its last figure at most.
    const loose = right.reduce((sum, t) => sum + (t.t === 'number' && t.s.includes('.') ? 0.5 * 10 ** -(t.s.length - t.s.indexOf('.') - 1) : 0), 0)
    if (last === null && sign.s === '≈' && loose > 0 && off <= loose) return
    wrong.push(`${say(left)} ${sign.s} ${say(right)} (${short(a)} and ${short(b)})`)
  })
  return { wrong, judged }
}

/** The worked lines of a part as they are read: a line that starts with = or ≈ goes on from the one above it. */
export function joinedLines(lines: readonly string[]): string[] {
  const out: string[] = []
  for (const line of lines.map(mathWords)) {
    if (/^\s*[=≈]/.test(line) && out.length) out[out.length - 1] += ` ${line}`
    else out.push(line)
  }
  return out
}

/** "0 = −24. That is never true": a false line on purpose, and the lines say so. */
const ON_PURPOSE = /never true|not true|is false|no solution|cannot be|impossible/i

/** The untrue equalities in the worked lines of a part. */
export function falseLines(lines: readonly string[]): string[] {
  const read = joinedLines(lines)
  const meant = ON_PURPOSE.test(read.join(' '))
  return read.flatMap((line) => workOut(line).wrong).filter((w) => !(meant && /^0 = /.test(w)))
}
