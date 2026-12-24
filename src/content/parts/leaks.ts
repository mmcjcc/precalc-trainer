/**
 * Can an answer be read off a text? The gate (check.ts) asks this of everything a student sees before she answers.
 *
 * Numbers are compared by VALUE, not by spelling, so an answer of 1/2 is found as "0.5" and 3√11 as "$3\sqrt{11}$".
 * A number that belongs to something else is not that number on its own: the 6 of 6√2, the 3 of 3x, the 2 of x², H₂O
 * or 2/3. Words, formulas and expressions are compared as whole tokens.
 */
import { mathPieces } from '@/shared/mathText'
import { takesAsRight } from './grade'
import type { Part, PartChoice, PartsFigure } from './types'

// --- math text as one plain line ----------------------------------------------------------------------------

const SUPER: Record<string, string> = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁺': '+', '⁻': '-', 'ⁿ': 'n', 'ˣ': 'x', '⁽': '(', '⁾': ')' }
const SUB = '₀₁₂₃₄₅₆₇₈₉'
const VULGAR: Record<string, readonly [number, number]> = {
  '½': [1, 2], '⅓': [1, 3], '⅔': [2, 3], '¼': [1, 4], '¾': [3, 4], '⅕': [1, 5], '⅖': [2, 5], '⅗': [3, 5], '⅘': [4, 5], '⅙': [1, 6], '⅚': [5, 6],
  '⅐': [1, 7], '⅛': [1, 8], '⅜': [3, 8], '⅝': [5, 8], '⅞': [7, 8], '⅑': [1, 9], '⅒': [1, 10],
}

/** Units that may stand right behind a number, "12cm". One letter alone is a unit only where it cannot be a variable. */
const LONG_UNIT = 'cm|mm|km|nm|pm|ft|in|yd|mi|kg|mg|lb|lbs|oz|mL|mol|kJ|Pa|kPa|atm|torr|Hz|min|hr|sec|rad|deg|mph'
const LETTER_UNIT = 'm|g|h|s|L|N|J|K|V|W|C|A|M'
const UNIT_IN_TEX = new RegExp(`(?<=\\d)\\\\(?:text|textrm|mathrm)\\{(?=(?:${LONG_UNIT}|${LETTER_UNIT})(?![A-Za-z_]))`, 'g')
const UNIT_BEHIND = new RegExp(`(?<=\\d)(?=(?:${LONG_UNIT})(?![A-Za-z_]))`, 'g')
// "12m tall", but not "12m + 5" or "the 3s orbital".
const LETTER_BEHIND = /(?<=\d)(?=[mghLNJKVW](?:\/[A-Za-z]+)?(?:[.,;:)]*(?:\s+[A-Za-z(]|$)|[.,;:)]+\s))/g

const SYMBOL: Record<string, string> = {
  pi: 'π', theta: 'θ', alpha: 'α', beta: 'β', gamma: 'γ', Delta: 'Δ', delta: 'δ', lambda: 'λ', mu: 'μ', phi: 'φ', omega: 'ω', Sigma: 'Σ', sum: 'Σ',
  circ: '°', infty: '∞', cup: '∪', cap: '∩', cdot: '·', times: '×', div: '÷', pm: '±', approx: '≈', le: '≤', leq: '≤', ge: '≥', geq: '≥',
  ne: '≠', neq: '≠', lt: '<', gt: '>', to: '→', rightarrow: '→', longrightarrow: '→', Rightarrow: '→', rightleftharpoons: '⇌', langle: '⟨', rangle: '⟩',
  ldots: '...', dots: '...', cdots: '...', vert: '|', mid: '|', lvert: '|', rvert: '|', Vert: '|', lVert: '|', rVert: '|',
}

const WRAPPERS = 'text|textbf|textit|mathrm|mathbf|mathit|mathbb|boldsymbol|operatorname|vec|overrightarrow|overline|bar|hat|underline|boxed|ce'

/** One TeX group as it reads inside a fraction: bare when it is a single number or letter, else in parentheses. */
function grouped(inner: string, bottom = false): string {
  const s = inner.trim()
  // 5/(6π): without the brackets it would read as five sixths of π.
  if (bottom && !/^(?:-?[\d.,]+|√\d+|π|[A-Za-zθ])$/.test(s)) return `(${s})`
  return /^-?[\d.,]*(?:√\d+)?π?[A-Za-zθ]?$/.test(s) ? s : `(${s})`
}

function flatTex(tex: string): string {
  let s = tex
    .replace(/\{,\}/g, '\u0001') // 1{,}024: the only comma in TeX that belongs to a number
    .replace(/,/g, ', ')
    .replace(/\u0001/g, ',')
    .replace(/\\\\(?:\[[^\]]*\])?/g, '; ')
    .replace(/\\begin\{([a-z]*matrix|array)\}(?:\{[^{}]*\})?/g, '[')
    .replace(/\\end\{([a-z]*matrix|array)\}/g, ']')
    .replace(/\\(?:begin|end)\{[^{}]*\}/g, ' ')
    .replace(/&/g, ', ')
    .replace(/\\(?:left|right|bigl|bigr|Bigl|Bigr|big|Big)(?![A-Za-z])\.?/g, '')
    .replace(/\\[{]/g, '\u0002')
    .replace(/\\[}]/g, '\u0003')
    .replace(/\\([%$#])/g, '$1')
    .replace(/\\[,;:! ]/g, ' ')
    .replace(/\\(arcsin|arccos|arctan|sinh|cosh|sin|cos|tan|csc|sec|cot|log|ln|lim|max|min|det)(?![A-Za-z])/g, ' $1 ')
    .replace(/\\([dt]?frac)\s*(\d)\s*(\d)/g, '\\$1{$2}{$3}')
    // \sqrt5 and \sqrt x take one character.
    .replace(/\\sqrt(?:\s*(\d)|\s+([A-Za-z]))/g, (_m, digit?: string, letter?: string) => `\\sqrt{${digit ?? letter}}`)
    .replace(UNIT_IN_TEX, (m) => ` ${m}`)
  s = s.replace(/\\([A-Za-z]+)/g, (whole, name: string) => SYMBOL[name] ?? whole)
  for (let i = 0; i < 12; i++) {
    const before = s
    s = s
      .replace(new RegExp(`\\\\(?:${WRAPPERS})\\{([^{}]*)\\}`, 'g'), '$1')
      .replace(/\\sqrt\{([^{}]*)\}/g, (_m, inner: string) => (/^\s*\d+\s*$/.test(inner) ? `√${inner.trim()}` : `√(${inner})`))
      .replace(/\\sqrt\[([^\]]*)\]\{([^{}]*)\}/g, 'root$1($2)')
      .replace(/\^\{([^{}]*)\}/g, (_m, e: string) => (e.trim() === '°' ? '°' : /^\s*[\dA-Za-z]\s*$/.test(e) ? `^${e.trim()}` : `^(${e.trim()})`))
      .replace(/_\{([^{}]*)\}/g, '_$1')
      .replace(/\\[dtc]?frac\{([^{}]*)\}\{([^{}]*)\}/g, (_m, a: string, b: string) => `${grouped(a)}/${grouped(b, true)}`)
    if (s === before) break
  }
  return s
    .replace(/\^°/g, '°')
    .replace(/\\[A-Za-z]+/g, ' ')
    .replace(/[{}]/g, '')
    .replace(/\u0002/g, '{')
    .replace(/\u0003/g, '}')
}

/** True when every `$` of the text has its partner. */
export function dollarsPair(text: string): boolean {
  return text.replace(/\\\$/g, '').split('$').length % 2 === 1
}

/**
 * The gate reads the same few texts (every rule card, every prompt) once for each part and each draw. What it made of the
 * last thousand or so is kept, or most of the time of a lesson's tests goes into reading the cards again.
 */
function remembered<T>(work: (text: string) => T): (text: string) => T {
  const known = new Map<string, T>()
  return (text) => {
    const had = known.get(text)
    if (had !== undefined) return had
    const made = work(text)
    if (known.size >= 1000) known.clear()
    known.set(text, made)
    return made
  }
}

/** A math text as one plain line: ASCII minus, `^` for powers, `√11`, `3/2`, `⟨3, -4⟩`. */
export const flat = remembered((text: string): string =>
  mathPieces(text)
    .map((p) => (p.tex ? flatTex(p.text) : p.text.replace(UNIT_BEHIND, ' ').replace(LETTER_BEHIND, ' ')))
    .join('')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿˣ⁽⁾]+/g, (run) => {
      const e = [...run].map((c) => SUPER[c]).join('')
      return e.length === 1 ? `^${e}` : `^(${e})`
    })
    .replace(/[₀-₉]/g, (c) => String(SUB.indexOf(c)))
    // 2½ is five halves.
    .replace(/(\d*)([¼-¾⅐-⅞])/g, (_m, whole: string, c: string) => `${Number(whole) * VULGAR[c]![1] + VULGAR[c]![0]}/${VULGAR[c]![1]}`)
    .replace(/[−–‒]/g, '-')
    .replace(/[\u00a0\u2009\u202f]/g, ' ')
    .replace(/[ \t\n]+/g, ' ')
    .replace(/(?<=[(⟨[]) | (?=[)⟩\]])/g, '')
    .trim(),
)

// --- the numbers of a plain line ----------------------------------------------------------------------------

export interface NumberToken {
  /** Its value, negative when the minus is its own ("x = -5"), not when it subtracts ("x - 5"). */
  value: number
  /** The value with whatever minus stands before it. */
  signed: number
  start: number
  end: number
  /** Part of a name or formula on its left (x1, H2O), or an exponent on a letter (x²). */
  inName: boolean
  /** A coefficient: 3x, 3(x + 1), 3√(x). */
  coefficient: boolean
  /** A fraction that can still be simplified (12/4): it does not show its value. */
  unreduced: boolean
}

const NUM = /(?:\d{1,3}(?:,\d{3})+(?!\d)|\d+)(?:\.\d+)?|\.\d+/y

function numAt(s: string, i: number): { value: number; end: number; whole: boolean } | null {
  NUM.lastIndex = i
  const m = NUM.exec(s)
  if (!m) return null
  return { value: Number(m[0].replace(/,/g, '')), end: i + m[0].length, whole: !m[0].includes('.') }
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b)
}

interface Term {
  value: number
  end: number
  /** The whole number in front, for "is this fraction in lowest terms". */
  coef: number | null
  root: boolean
}

/** A root or π behind a number, with or without a space or a dot between them: 3√11, 3 · √11, 5 π. */
const NEXT_FACTOR = /\s*[·*×]?\s*(?=[√π])/y

/** A product of a number, a root and π, starting at `i`. */
function termAt(s: string, i: number): Term | null {
  const n = numAt(s, i)
  return factorsAt(s, n ? n.end : i, { value: n ? n.value : 1, coef: n && !n.whole ? null : (n?.value ?? 1), any: n !== null })
}

function factorsAt(s: string, from: number, first: { value: number; coef: number | null; any: boolean }): Term | null {
  let { value, any } = first
  let pos = from
  let root = false
  for (let k = 0; k < 2; k++) {
    let at = pos
    if (any) {
      NEXT_FACTOR.lastIndex = pos
      const gap = NEXT_FACTOR.exec(s)
      if (!gap) break
      at += gap[0].length
    }
    if (s[at] === '√') {
      const paren = s[at + 1] === '('
      const r = numAt(s, at + (paren ? 2 : 1))
      if (!r || (paren && s[r.end] !== ')')) break
      value *= Math.sqrt(r.value)
      pos = r.end + (paren ? 1 : 0)
      root = true
    } else if (s[at] === 'π') {
      value *= Math.PI
      pos = at + 1
    } else break
    any = true
  }
  return any ? { value, end: pos, coef: first.coef, root } : null
}

/** What a number is divided by, starting behind the slash: 6, √3, π, or a product in brackets, (6π). */
function bottomAt(s: string, i: number): Term | null {
  if (s[i] === '(') {
    const inside = termAt(s, i + 1)
    return inside && s[inside.end] === ')' ? { ...inside, end: inside.end + 1 } : null
  }
  const n = numAt(s, i)
  if (n) return { value: n.value, end: n.end, coef: n.whole ? n.value : null, root: false }
  if (s[i] === 'π') return { value: Math.PI, end: i + 1, coef: 1, root: false }
  const r = s[i] === '√' ? numAt(s, i + 1) : null
  return r && { value: Math.sqrt(r.value), end: r.end, coef: 1, root: true }
}

const SCI = /\s*[×x·*]\s*10\^\(?(-?\d+)\)?/y
const POWER_OF_TEN = /\^\(?(-?\d+)\)?/y

/** Every number of a plain line, in order. */
export const numbersIn = (s: string): NumberToken[] => [...tokensOf(s)]

const tokensOf = remembered((s: string): readonly NumberToken[] => {
  const out: NumberToken[] = []
  let i = 0
  while (i < s.length) {
    const c = s[i]!
    if (c === '^') {
      // An exponent on a letter or a parenthesis is part of that expression; on a number (2^3 = 8) it is a number she can read.
      let j = i - 1
      while (j >= 0 && /[\d.]/.test(s[j]!)) j--
      const onNumber = j < i - 1 && !(j >= 0 && /[A-Za-z_]/.test(s[j]!))
      const m = /^\^(?:\((-?)([^()]*)\)|(-?)([\dA-Za-z.π]+))/.exec(s.slice(i))
      if (m) {
        const inner = m[2] ?? m[4] ?? ''
        if (onNumber && /^\d+(?:\.\d+)?$/.test(inner)) {
          const v = (m[1] || m[3] ? -1 : 1) * Number(inner)
          out.push({ value: v, signed: v, start: i, end: i + m[0].length, inName: false, coefficient: false, unreduced: false })
        }
        i += m[0].length
        continue
      }
      i++
      continue
    }
    if (!(/[\d√π]/.test(c) || (c === '.' && /\d/.test(s[i + 1] ?? '')))) {
      i++
      continue
    }
    const term = termAt(s, i)
    if (!term) {
      i++
      continue
    }
    let start = i
    let { value, end } = term
    let coefficientOfFraction = false
    let unreduced = false
    let insideMinus = false
    // (3√11)/2, (-3√11)/2 and 3√11/2 are one number.
    let slash = -1
    if (s[end] === ')' && s[end + 1] === '/' && (s[i - 1] === '(' || (s[i - 1] === '-' && s[i - 2] === '('))) slash = end + 1
    else if (s[end] === '/') slash = end
    if (slash >= 0) {
      const d = bottomAt(s, slash + 1)
      if (d && d.value !== 0) {
        if (slash === end + 1) {
          insideMinus = s[i - 1] === '-'
          start = insideMinus ? i - 2 : i - 1
        }
        // A root on the bottom is still to be worked away: 6/√2 is how the question asks for 3√2.
        unreduced = term.coef === null || d.coef === null || d.root || gcd(term.coef, d.coef) !== 1 || d.value === 1
        value /= d.value
        end = d.end
        // 5/6 π and 1/2 √3 are products, with the root or the π outside the fraction.
        const more = factorsAt(s, end, { value: 1, coef: 1, any: true })
        if (more && more.end > end) {
          value *= more.value
          end = more.end
        }
        if (insideMinus) value = -value
      } else if (slash === end) {
        // 6/x, 6/(x + 1): the 6 is part of the fraction.
        coefficientOfFraction = true
      }
    }
    SCI.lastIndex = end
    const sci = SCI.exec(s)
    if (sci) {
      value *= 10 ** Number(sci[1])
      end += sci[0].length
    } else if (term.value === 10 && s[end] === '^') {
      POWER_OF_TEN.lastIndex = end
      const p = POWER_OF_TEN.exec(s)
      if (p) {
        value = 10 ** Number(p[1])
        end += p[0].length
      }
    }
    if (s[end] === '°') end++
    // Its minus sign, if any, and whether that minus subtracts.
    let j = start - 1
    while (j >= 0 && s[j] === ' ') j--
    let signed = value
    if (j >= 0 && s[j] === '-') {
      let k = j - 1
      while (k >= 0 && s[k] === ' ') k--
      const tight = j === start - 1
      const unary = k < 0 || /[([{⟨<,;:=≤≥>≠≈→⇌|+\-*·×÷/±^~“"]/.test(s[k]!) || (tight && k < j - 1)
      signed = -value
      if (unary) value = -value
    }
    const before = s[start - 1] ?? ''
    const after = s[end] ?? ''
    out.push({
      value,
      signed,
      start,
      end,
      inName: /[A-Za-z_θ]/.test(before),
      coefficient: coefficientOfFraction || /[A-Za-zθ(√_⟨]/.test(after),
      unreduced,
    })
    i = Math.max(end, i + 1)
  }
  return out
})

/** The numbers that stand on their own. */
export function standing(s: string): NumberToken[] {
  return numbersIn(s).filter((t) => !t.inName && !t.coefficient && !t.unreduced)
}

/** The value of an exact text ("-7/3", "(3√11)/2", "4π - 8", "1.5 × 10^24"), or null when it is not a number. */
export function valueOf(text: string): number | null {
  // "20." is how a whole number says that its zero counts.
  const s = flat(text).replace(/°$/, '').replace(/(\d)\.(?=\s|$)/g, '$1')
  if (/^[+-]?\d+(?:\.\d+)?e[+-]?\d+$/i.test(s)) return Number(s)
  const tokens = numbersIn(s)
  if (tokens.length === 0 || tokens.some((t) => t.inName || t.coefficient)) return null
  let at = 0
  let sum = 0
  for (const t of tokens) {
    if (!/^\s*[+-]?\s*$/.test(s.slice(at, t.start))) return null
    if (at > 0 && !/[+-]/.test(s.slice(at, t.start))) return null
    sum += t.signed
    at = t.end
  }
  return /^\s*$/.test(s.slice(at)) ? sum : null
}

// --- what a part's answer looks like ------------------------------------------------------------------------

/** A number an answer is, and how near a printed number must be to give it away. */
export interface Target {
  value: number
  /** One unit of the last place asked for: a printed number that rounds to the answer shows it. */
  unit?: number
  tol?: number
}

const WORDS: ReadonlySet<string> = new Set(['∞', '-∞', '−∞', 'does not exist', 'undefined', 'no solution', 'no real solution', 'infinitely many'])
export const isAnswerWord = (text: string): boolean => WORDS.has(text.trim())

/** One unit of the last digit written: 0.01 for "4.50", 10^22 for "1.51 × 10^24". */
export function unitOf(text: string): number {
  const s = flat(text)
  const m = /(\d[\d,]*)(?:\.(\d*))?(?:\s*(?:[×x·*]\s*10\^\(?|e)([+-]?\d+)\)?)?/i.exec(s)
  if (!m) return 1
  return 10 ** (Number(m[3] ?? 0) - (m[2]?.length ?? 0))
}

/** One unit of the last place a decimal part asks for. */
export function askedUnit(part: Extract<Part, { kind: 'decimal' }>): number {
  if (part.figs !== undefined && part.value !== 0) return 10 ** (Math.floor(Math.log10(Math.abs(part.value)) + 1e-12) - part.figs + 1)
  return 10 ** -(part.places ?? 0)
}

/** The single number a part's answer is, or null (a word, a point, an expression ...). */
export function targetOf(part: Part): Target | null {
  if (part.kind === 'exact') {
    if (isAnswerWord(part.answer)) return null
    const value = part.ratio ? ratioValue(part.answer) : valueOf(part.answer)
    return value === null ? null : { value }
  }
  if (part.kind === 'decimal') {
    if (isAnswerWord(part.answer)) return null
    const value = valueOf(part.answer)
    return value === null ? null : { value, unit: askedUnit(part) }
  }
  if (part.kind === 'reading') return { value: part.value, tol: part.tol }
  if (part.kind === 'measured') {
    const value = valueOf(part.answer)
    return value === null ? null : { value, unit: unitOf(part.answer) }
  }
  const several = severalOf(part)
  return several && several.targets.length === 1 ? several.targets[0]! : null
}

function ratioValue(text: string): number | null {
  const m = /^\s*([\d.]+)\s*:\s*([\d.]+)\s*$/.exec(text)
  return m ? Number(m[1]) / Number(m[2]) : valueOf(text)
}

/** The numbers of an answer made of several, or null when one of them is not a number. */
export function severalOf(part: Part): { targets: Target[]; ordered: boolean } | null {
  let texts: string[]
  let ordered = true
  if (part.kind === 'point') texts = part.answer
  else if (part.kind === 'boxes') texts = part.answer.split(';')
  else if (part.kind === 'values') {
    texts = part.answer
    ordered = part.ordered ?? false
  } else return null
  const unit = part.kind === 'point' && part.places !== undefined ? 10 ** -part.places : undefined
  const targets: Target[] = []
  for (const t of texts) {
    const value = valueOf(t)
    if (value === null) return null
    targets.push(unit === undefined ? { value } : { value, unit })
  }
  return targets.length === 0 ? null : { targets, ordered }
}

export function sameNumber(a: number, b: number): boolean {
  return Math.abs(a - b) <= 1e-9 * Math.max(1e-12, Math.abs(a), Math.abs(b))
}

/** Half away from zero, forgiving the last bits of a double. */
function roundTo(v: number, unit: number): number {
  return Math.sign(v) * Math.floor(Math.abs(v) / unit + 0.5 + 1e-9) * unit
}

/** True when a printed number of this value gives the target away. */
export function hits(value: number, target: Target): boolean {
  if (sameNumber(value, target.value)) return true
  if (target.tol !== undefined) return Math.abs(value - target.value) <= target.tol
  if (target.unit !== undefined) return Math.abs(roundTo(value, target.unit) - target.value) < target.unit * 1e-6
  return false
}

// --- does this text show this answer? -----------------------------------------------------------------------

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')

/** No spaces around operators and brackets; spaces between words stay, so letters never run together. */
export const tight = (s: string): string => s.replace(/\s*([+\-*/=^(),;:<>≤≥⟨⟩[\]|·×÷±∪])\s*/g, '$1')

/** What may stand between two numbers of one list: a comma, "and", "y =", "and y is". */
const LIST_GAP = /^[\s,;)(]*(?:(?:and|or)\s+)?(?:[A-Za-zθ][A-Za-z0-9_]*\s*(?:=|\bis\b)\s*)?[(\s]*-?\s*$/

/** True when the numbers stand side by side as a list of their own (in order, or in any order). */
function showsList(s: string, targets: readonly Target[], ordered: boolean): boolean {
  const tokens = numbersIn(s).filter((t) => !t.inName && !t.unreduced)
  const n = targets.length
  const gap = (a: NumberToken, b: NumberToken) => s.slice(a.end, b.start)
  for (let i = 0; i + n <= tokens.length; i++) {
    const run = tokens.slice(i, i + n)
    if (run.some((t) => t.coefficient)) continue
    if (run.some((t, k) => k > 0 && !(LIST_GAP.test(gap(run[k - 1]!, t)) && /[,;\s]/.test(gap(run[k - 1]!, t))))) continue
    // A longer list that happens to hold them is another list.
    const prev = tokens[i - 1]
    const next = tokens[i + n]
    if (prev && /^\s*,\s*-?\s*$/.test(gap(prev, run[0]!))) continue
    if (next && /^\s*,\s*-?\s*$/.test(gap(run[n - 1]!, next))) continue
    if (ordered ? run.every((t, k) => hits(t.value, targets[k]!)) : isPermutation(run.map((t) => t.value), targets)) return true
  }
  if (!ordered && n === 2) {
    for (let i = 1; i < tokens.length; i++) {
      const a = tokens[i - 1]!
      const b = tokens[i]!
      if (/^\s*±\s*$/.test(gap(a, b)) && isPermutation([a.value + b.value, a.value - b.value], targets)) return true
    }
  }
  return false
}

function isPermutation(values: readonly number[], targets: readonly Target[]): boolean {
  const left = [...targets]
  for (const v of values) {
    const i = left.findIndex((t) => hits(v, t))
    if (i < 0) return false
    left.splice(i, 1)
  }
  return left.length === 0
}

/** The text holds `needle` as an expression of its own, not inside a longer one. */
function showsWhole(s: string, needle: string): boolean {
  const n = tight(flat(needle))
  if (n.length < 2) return false
  return new RegExp(`(?<![0-9A-Za-zθ√π.^_+\\-*/·×(])${escapeRe(n)}(?![0-9A-Za-zθ√π^_+\\-*/·×(]|\\.\\d)`).test(tight(s))
}

const bare = (s: string): string => s.replace(/[\^(){}_\s]/g, '')

/** A chemical formula as a word of its own; a coefficient in front does not hide it. */
function showsFormula(s: string, formula: string): boolean {
  const f = bare(flat(formula))
  if (!f) return false
  const re = new RegExp(`(?<![A-Za-z]\\d*)${escapeRe(f)}(?![A-Za-z0-9])`)
  return s.split(/\s+/).some((word) => re.test(bare(word)))
}

/** The species and powers of a mass-action fraction written with brackets, compared as sets for top and bottom. */
function showsFraction(s: string, part: Extract<Part, { kind: 'fraction' }>): boolean {
  const nameOf = (id: string) => {
    const text = part.species.find((x) => x.id === id)?.text
    return bare(text === undefined ? id : flat(text).replace(/^\[|\]$/g, ''))
  }
  const top: string[] = []
  const bottom: string[] = []
  for (const row of part.answer.split(';')) {
    const m = /^(.*)=([tb])(\d*)$/.exec(row.trim())
    if (m) (m[2] === 't' ? top : bottom).push(`${nameOf(m[1]!.trim())}^${m[3] || '1'}`)
  }
  const factors = (piece: string) =>
    [...piece.matchAll(/\[([^\]]+)\](?:\^\(?(\d+)\)?)?/g)].map((m) => `${bare(m[1]!)}^${m[2] ?? '1'}`).sort().join('|')
  const run = /(?:[\s(·*×]*\[[^\]]+\](?:\^\(?\d+\)?)?\)?)+/g
  const runs = [...s.matchAll(run)]
  for (let i = 0; i < runs.length; i++) {
    const a = runs[i]!
    if (factors(a[0]) !== [...top].sort().join('|')) continue
    if (bottom.length === 0) return true
    const b = runs[i + 1]
    if (b && s.slice(a.index + a[0].length, b.index).trim() === '/' && factors(b[0]) === [...bottom].sort().join('|')) return true
  }
  return false
}

/** The finished equation of an inline part: "2H₂ + O₂ → 2H₂O", where a coefficient of 1 may be left out. */
function showsFilled(s: string, part: Extract<Part, { kind: 'boxes' }>): boolean {
  const values = part.answer.split(';').map((t) => flat(t))
  const line = (keepOnes: boolean) => bare(part.boxes.map((b, i) => `${flat(b.before ?? '')}${values[i] === '1' && !keepOnes ? '' : values[i]}${flat(b.after ?? '')}`).join(''))
  const own = bare(s)
  // The equation with every box empty may well be printed, so a line of ones proves nothing.
  if (values.every((v) => v === '1')) return own.includes(line(true))
  return [line(true), line(false)].some((l) => l.length > 3 && own.includes(l))
}

/**
 * Is this choice named in the text? Very short words (yes, no) are ordinary English and never count. An explanation in
 * brackets at its end is not part of the name: "perpendicular" names "Perpendicular (orthogonal)".
 */
export function namesChoice(s: string, choice: PartChoice): boolean {
  const name = flat(choice.text).replace(/[.]$/, '').replace(/(?<=\p{L}{4}.*)\s\([\p{L} ,]+\)$/u, '')
  const value = valueOf(choice.text)
  if (value !== null) return standing(s).some((t) => sameNumber(t.value, value))
  if (!/\p{L}{4}/u.test(name)) return /[=^√π/\d]/.test(name) && showsWhole(s, choice.text)
  return new RegExp(`(?<![\\p{L}\\d])${anyCase(tight(name))}(?![\\p{L}\\d])`, 'u').test(tight(s))
}

/**
 * "Law of Sines" is also "law of sines". A capital keeps its meaning in a short word or inside one: graph A is not "graph
 * a", Co is not CO.
 */
function anyCase(name: string): string {
  return name
    .split(/(\p{L}+)/u)
    .map((word, i) => {
      if (i % 2 === 0) return escapeRe(word)
      const free = word.length >= 3 && /^\p{L}\p{Ll}+$/u.test(word)
      return [...word].map((c, k) => (free || (k === 0 && i === 1) ? `[${c.toLowerCase()}${c.toUpperCase()}]` : c)).join('')
    })
    .join('')
}

/** Words that belong to a formula. Any other word ends one. */
const FORMULA_WORD = /^(?:pi|sqrt|root\d*|abs|a?(?:sin|cos|tan)|arc(?:sin|cos|tan)|sec|csc|cot|ln|log|e|inf|infinity)$/

/** The letters a formula of this part may hold besides those words; null = any single one. */
function lettersOf(part: Part): ReadonlySet<string> | null {
  if (part.kind === 'expression' || part.kind === 'equation') return new Set(part.vars)
  if (part.kind === 'complex') return new Set('i')
  return part.kind === 'interval' ? null : new Set('ijk')
}

/** The formulas in a plain line, wherever they stand: "The line is y = 3x + 2, so ..." holds "y = 3x + 2". */
function formulasIn(s: string, part: Part): string[] {
  const letters = lettersOf(part)
  const isLetter = (w: string) => (letters ? [...w].every((c) => letters.has(c)) : w.length === 1 && !/[aAI]/.test(w))
  const joins = part.kind === 'interval' ? /^(?:or|and)$/ : /$^/
  const runs = s.replace(/[A-Za-zθ]+/g, (w) => (FORMULA_WORD.test(w) || isLetter(w) || joins.test(w) ? w : '\u0000')).split(/[\u0000"“”‘’?!…→≈]|\.(?!\d)/)
  const out = new Set<string>()
  const add = (piece: string) => {
    let t = piece.trim()
    for (let before = ''; before !== t; ) {
      before = t
      t = t.replace(/^(?:[=:,;_]|(?:or|and)\b)\s*|\s*(?:[=:,;]|\b(?:or|and))$/g, '').trim()
      if (/^[)\]⟩]/.test(t) || (/^[([⟨]/.test(t) && depthOf(t) > 0)) t = t.slice(1).trim()
      if (/[)\]⟩]$/.test(t) && depthOf(t) < 0) t = t.slice(0, -1).trim()
    }
    if (t.length >= 3) out.add(t)
    // (x < 3 or x > 5): brackets of the sentence.
    if (part.kind === 'interval' && /^\(.*[<>≤≥].*\)$/.test(t)) out.add(t.slice(1, -1))
  }
  for (const run of runs) {
    add(run)
    const pieces = topPieces(run)
    if (pieces.length > 1) pieces.forEach(add)
    if (part.kind === 'expression' || part.kind === 'complex') for (const piece of pieces) if (piece.includes('=')) piece.split('=').forEach(add)
  }
  return [...out]
}

const depthOf = (t: string): number => [...t].reduce((d, c) => d + ('([⟨'.includes(c) ? 1 : ')]⟩'.includes(c) ? -1 : 0), 0)

/** Cut at the commas and semicolons outside every bracket. */
function topPieces(t: string): string[] {
  const out = ['']
  let depth = 0
  for (const c of t) {
    if ('([⟨'.includes(c)) depth++
    else if (')]⟩'.includes(c)) depth--
    if ((c === ',' || c === ';') && depth <= 0) out.push('')
    else out[out.length - 1] += c
  }
  return out
}

/** What each part said about each line: the same rule cards are looked at for every problem and every part. */
const judged = new WeakMap<Part, Map<string, boolean>>()

function rightLine(part: Part, line: string): boolean {
  const known = judged.get(part) ?? new Map<string, boolean>()
  judged.set(part, known)
  const had = known.get(line)
  if (had !== undefined) return had
  let right = false
  try {
    right = takesAsRight(part, line)
  } catch {
    // The part's own answer cannot be read. The gate says so elsewhere.
  }
  known.set(line, right)
  return right
}

/** A formula in the text, in math or in plain words, that the grader itself takes as the answer: copying it would be right. */
function copyable(text: string, part: Part): boolean {
  const tex = mathPieces(text)
    .filter((p) => p.tex)
    .map((p) => flatTex(p.text).replace(/[−–]/g, '-').trim())
    .filter((line) => line.length >= 3 && !line.includes('\\'))
  const wanted =
    part.kind === 'equation' ? /=/ : part.kind === 'interval' ? /[[(<>≤≥]/ : part.kind === 'complex' ? /i/ : part.kind === 'expression' ? new RegExp(part.vars.some((v) => part.answer.includes(v)) ? `[${part.vars.join('')}]` : '.') : /[ij,]/
  return [...new Set([...tex, ...formulasIn(flat(text), part)])].some((line) => wanted.test(line) && rightLine(part, line))
}

/** The 0 of "ac + bd = 0" or "x^2 - 9 = 0" is the form of the equation; the 0 of "x = 0" or "(3 - 3)/5 = 0" is a value. */
function endsAnEquation(s: string, at: number): boolean {
  const left = /([^=,;.]*)=\s*$/.exec(s.slice(0, at))?.[1]
  return left !== undefined && /[-+*/^·×]/.test(left) && /(?<![A-Za-z])[A-Za-zθ]{1,2}(?![A-Za-z])/.test(left)
}

/** The number in the other way of writing it that a hint might use: 37.5% for 0.375, 150° for 5π/6. */
function inOtherWords(s: string, t: NumberToken, part: Part): number | null {
  const percent = /^\s*%/.test(s.slice(t.end))
  if (percent !== (part.unit === '%')) return percent ? t.value / 100 : t.value > 0 && t.value < 1 ? t.value * 100 : null
  if (!('angle' in part) || part.angle === undefined) return null
  const written = s.slice(t.start, t.end)
  if (part.angle === 'rad') return written.endsWith('°') ? (t.value * Math.PI) / 180 : null
  return written.includes('π') ? (t.value * 180) / Math.PI : null
}

/**
 * Does this text (math text, as it is shown to her) give away the part's answer? With `converted`, also when it says it in
 * percent or in the other unit for an angle: a hint may not, but a prompt that asks her to convert has to.
 */
export function shows(text: string, part: Part, converted = false): boolean {
  if (!text) return false
  const s = flat(text)
  const target = targetOf(part)
  if (target) {
    // 3 ÷ 8 and 3 : 8 are the answer 3/8 with another sign in the middle.
    if (part.kind === 'exact' && !Number.isInteger(target.value) && [...s.matchAll(/(?<![\d.:÷]\s*)(\d+)\s*[:÷]\s*(\d+)(?!\s*[\d:÷]|\.\d)/g)].some((m) => gcd(Number(m[1]), Number(m[2])) === 1 && sameNumber(Number(m[1]) / Number(m[2]), target.value))) return true
    if (converted && standing(s).some((t) => hits(inOtherWords(s, t, part) ?? NaN, target))) return true
    if (part.kind === 'exact' && part.ratio && [...s.matchAll(/(?<![\d.:])(\d+)\s*:\s*(\d+)(?![\d:])/g)].some((m) => sameNumber(Number(m[1]) / Number(m[2]), target.value))) return true
    return standing(s).some((t) => hits(t.value, target) && !(t.value === 0 && endsAnEquation(s, t.start)))
  }
  const several = severalOf(part)
  if (part.kind === 'boxes' && part.layout === 'inline' && showsFilled(s, part)) return true
  if (several) return showsList(s, several.targets, several.ordered) || (part.kind === 'point' && part.as === 'vector' && copyable(text, part))
  switch (part.kind) {
    case 'exact':
    case 'decimal':
      // A word answer is offered as a button on every seed, and hints may name it.
      return !isAnswerWord(part.answer) && showsWhole(s, part.answer)
    case 'values':
      // Points, or a mixture: all of them written out. An empty list is "no solution", which every seed may mention.
      return part.answer.length > 0 && !part.answer.some(isAnswerWord) && part.answer.every((a) => tight(s).includes(tight(flat(a))))
    case 'complex':
      return part.answer.length > 0 && (part.answer.every((a) => showsWhole(s, a)) || copyable(text, part))
    case 'point':
      return tight(s).includes(tight(part.answer.map(flat).join(',')))
    case 'boxes':
      return tight(s).includes(tight(part.answer.split(';').map(flat).join(',')))
    case 'expression':
    case 'equation':
      return showsWhole(s, part.answer) || copyable(text, part)
    case 'interval':
      return tight(s).includes(tight(flat(part.answer))) || copyable(text, part)
    case 'formula':
      return [part.answer, ...(part.accept ?? [])].some((f) => showsFormula(s, f))
    case 'fraction':
      return showsFraction(s, part)
    case 'choice': {
      // Naming every option is teaching ("use sines when ..., cosines when ..."); naming only the right one gives it away.
      const named = part.choices.filter((c) => namesChoice(s, c)).map((c) => c.id)
      return named.length > 0 && named.every((id) => id === part.answer || (part.accept?.includes(id) ?? false))
    }
    case 'multi': {
      if (part.answer.length === 0) return false
      const named = part.choices.filter((c) => namesChoice(s, c)).map((c) => c.id)
      return named.length === part.answer.length && named.every((id) => part.answer.includes(id))
    }
    case 'order': {
      const at = part.answer.map((id) => tight(s).indexOf(tight(flat(part.items.find((c) => c.id === id)?.text ?? '\u0000'))))
      return at.every((p, i) => p >= 0 && (i === 0 || p > at[i - 1]!))
    }
    case 'custom': {
      const value = valueOf(part.answer)
      return value !== null ? standing(s).some((t) => sameNumber(t.value, value)) : showsWhole(s, part.answer)
    }
    default:
      return false
  }
}

/** Every word and number drawn on a figure, and the words a screen reader says. Tick numbers and plotted data are not text. */
export function figureTexts(figure: PartsFigure): string[] {
  const out: (string | undefined)[] = []
  if (figure.kind === 'plot') {
    out.push(figure.spec.ariaLabel, figure.spec.axes?.x, figure.spec.axes?.y)
    for (const item of figure.spec.items) out.push('text' in item ? item.text : 'label' in item ? item.label : undefined)
  } else if (figure.kind === 'table') {
    out.push(figure.spec.caption, ...figure.spec.head, ...figure.spec.rows.flat())
  } else if (figure.kind === 'geo') {
    const g = figure.spec
    out.push(g.ariaLabel, ...g.points.map((p) => p.label), ...(g.segments ?? []).map((s) => s.label), ...(g.angles ?? []).map((a) => a.label), ...(g.lines ?? []).map((l) => l.label))
  } else if (figure.kind === 'drawing') {
    out.push(figure.spec.ariaLabel, ...figure.spec.drawing.labels.map((l) => l.text))
  } else {
    const c = figure.spec
    out.push(c.ariaLabel, c.title)
    if ('x' in c) out.push(c.x.label)
    if ('y' in c) out.push(c.y.label)
    if ('axis' in c) out.push(c.axis.label)
    if (c.kind === 'line') out.push(...c.series.map((s) => s.label), ...(c.marks ?? []).map((m) => m.label))
    if (c.kind === 'bar') out.push(...c.bars.map((b) => b.label), ...(c.series ?? []))
    if (c.kind === 'box') out.push(...c.plots.map((p) => p.label))
  }
  return out.filter((t): t is string => Boolean(t))
}
