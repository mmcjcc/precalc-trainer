import type { VarName } from '@/shared/types'
import { spellFractions } from '@/shared/fractionSigns'
import { collectVars, compileExpression, FUNC_NAMES, type MathNode } from './math'
import { InputSyntaxError, rewriteLogSyntax } from './logs/syntax'
import type { ParseError, ParseResult, Relation, Statement } from './types'
import type { RelOp } from '@/shared/types'

const KEEP_IDENTS = new Set([...FUNC_NAMES, 'pi', 'e', 'inf', 'infinity', 'oo'])
const DEFAULT_VARS: readonly string[] = ['x', 'y', 'n']

/**
 * Names found inside a run of letters, longest first: "xlog(2)" is x·log(2), "2xsqrt(x)" is 2·x·sqrt(x),
 * "pix" is pi·x. A run made only of the single letters the app uses (x, y, n, h, e) contains none of
 * these names, so it still splits letter by letter exactly as before ("xy" is x·y, "ex" is e·x).
 */
const SEGMENT_NAMES: readonly string[] = [...new Set([...FUNC_NAMES].map((n) => n.toLowerCase()).filter((n) => /^[a-z]{2,}$/.test(n)).concat('pi'))].sort(
  (a, b) => b.length - a.length,
)

/** A run of letters → the names and single letters it is made of. */
function segmentLetters(word: string): string[] {
  if (FUNC_NAMES.has(word)) return [word]
  const lower = word.toLowerCase()
  if (KEEP_IDENTS.has(lower)) return [lower]
  const out: string[] = []
  let i = 0
  while (i < lower.length) {
    const name = SEGMENT_NAMES.find((n) => lower.startsWith(n, i))
    if (name) {
      out.push(name)
      i += name.length
    } else {
      out.push(lower[i]!)
      i++
    }
  }
  return out
}

type Tok =
  | { kind: 'num' | 'id' | 'op' | 'comma'; text: string }
  | { kind: 'lparen' | 'rparen'; text: string }

const RAISED = '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁽⁾ⁿˣʸ'
const RAISED_TEXT = '0123456789+-()nxy'
const LOWERED = '₀₁₂₃₄₅₆₇₈₉'

const digitsOf = (glyphs: string, from: string, to: string) => [...glyphs].map((c) => to[from.indexOf(c)]).join('')

/** x² is x^2, x⁻¹ is x^(-1), log₂ is log_2, ½ is (1/2) and 1½ is the mixed number 1 1/2. */
function rewriteSmallDigits(input: string): string {
  if (!/[⁰¹²³⁴-⁹⁺⁻ⁿˣʸ₀-₉½⅓⅔¼¾⅕-⅞]/.test(input)) return input
  const spelled = input
    .replace(/([⁰¹²³⁴-⁹]+)[⁄∕/]([₀-₉]+)/g, (_m, n: string, d: string) => ` ${digitsOf(n, RAISED, RAISED_TEXT)}/${digitsOf(d, LOWERED, '0123456789')}`)
    .replace(/[⁰¹²³⁴-⁹⁺⁻⁽⁾ⁿˣʸ]+/g, (run, at: number, all: string) => {
      const text = digitsOf(run, RAISED, RAISED_TEXT)
      return /^(?:\d+|[nxy])$/.test(text) && !/[\d.A-Za-z]/.test(all[at + run.length] ?? '') ? `^${text}` : `^(${text})`
    })
    .replace(/(log)([₀-₉]+)(?=(.?))/gi, (_m, name: string, run: string, next: string) => {
      const base = digitsOf(run, LOWERED, '0123456789')
      return /[\d.]/.test(next) ? `${name}_(${base})` : `${name}_${base}`
    })
  return spellFractions(spelled)
}

/** Symbol-strip glyphs → ASCII calculator syntax. */
export function normalizeGlyphs(input: string): string {
  // ³√(x) is a cube root. After a value the ³ is a power: x³√(2) is x^3 times √2.
  return rewriteSmallDigits(input.replace(/(?<![\dA-Za-z)\]}.])(\s*)³\s*√/g, '$1∛'))
    .replace(/[−–—‐‑‒―]/g, '-')
    .replace(/[≤⩽≦]/g, '<=')
    .replace(/[≥⩾≧]/g, '>=')
    .replace(/([<>])\s+=/g, '$1=')
    // => and =< are ≥ and ≤ with the signs the other way round; "v =<2, 3>" is a vector.
    .replace(/=>/g, '>=')
    .replace(/=<(?![^<>=]*,[^<>=]*>)/g, '<=')
    .replace(/≠/g, '!=')
    .replace(/[·×•⋅∙∗✕]/g, '*')
    .replace(/\*\*/g, '^')
    .replace(/[÷⁄∕]/g, '/')
    .replace(/[º˚]/g, '°')
    .replace(/∞/g, 'inf')
    .replace(/π/g, 'pi')
    .replace(/∛/g, 'cbrt')
    .replace(/√/g, 'sqrt')
    .replace(/±/g, '+-')
    .replace(/\+\/-/g, '+-')
    .replace(/\+\-/g, '+-')
}

/**
 * `f^-1(x)`, `f^(-1)(x)`, `f⁻¹(x)`, `finv(x)` and `f(x)` on the LEFT of the relation sign are
 * aliases for `y` (the inverse module's final line and the function-notation start line).
 */
const FN_ALIAS =
  /^(\s*)f\s*(?:\^\s*[({]?\s*-\s*1\s*[)}]?|inv|⁻¹|-1)?\s*\(\s*x\s*\)(\s*)(?=(?:<=|>=|=|<|>|≤|≥))/i

export function normalizeInput(text: string): string {
  const aliased = text.replace(FN_ALIAS, '$1y$2')
  return normalizeGlyphs(dropApproxSign(aliased))
}

/** "≈ 1.416" and "~1.416" are the number; "x ≈ 1.416" is x = 1.416. */
export function dropApproxSign(text: string): string {
  return text.replace(/^\s*[≈≃~]\s*/, '').replace(/([A-Za-z)])\s*[≈≃~]\s*(?=[-−+.\d√(])/g, '$1 = ')
}

/** The full stop a phone puts after an answer is not part of it. */
export function dropFullStop(text: string): string {
  return text.replace(/(?<!\.)\.\s*$/, '')
}

/** Is the whole text one pair of parentheses, "(1.4160)"? Not "(1)(2)". */
export function inParentheses(text: string): boolean {
  if (!text.startsWith('(') || !text.endsWith(')')) return false
  let depth = 0
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') depth++
    else if (text[i] === ')' && --depth === 0) return i === text.length - 1
  }
  return false
}

/**
 * A number without what changes nothing around it: "≈ 1.416", "(1.416)", "[1.416]", "1.416.", "11797." and "1,200" are the plain
 * decimals 1.416, 11797 and 1200. What is left of any other text is still for the parser.
 */
export function bareNumber(text: string): string {
  let t = dropFullStop(dropApproxSign(text.trim())).trim().replace(/[−–—]/g, '-')
  while ((inParentheses(t) || /^\[[^[\]]*\]$/.test(t)) && !t.includes(',')) t = dropFullStop(t.slice(1, -1).trim()).trim()
  const signed = /^-\s*\(\s*(\d*\.?\d+)\s*\)$/.exec(t)
  if (signed) t = `-${signed[1]}`
  return /^[-+]?[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?$/.test(t) ? t.replace(/,/g, '') : t
}

/** 1,200 is 1200. Not inside log(8,100), and not the point (1,200). */
function joinThousands(src: string): string {
  if (!/\d,\d{3}/.test(src)) return src
  const t = src.trim()
  if (/^\([^()]*\)$/.test(t) || /^[A-Z]\s*\([^()]*\)$/.test(t)) return src
  return src.replace(/(?<![\d.,])(?<!(?:log|base|root|min|max)\s*\()[1-9]\d{0,2}(?:,\d{3})+(?![\d,])/gi, (m) => m.replace(/,/g, ''))
}

/** [ ] group like ( ) where one number or one formula is wanted; intervals have readers of their own. x^{2} is x^(2). */
export function bracketsToParens(src: string): string {
  return src.replace(/\^\s*\{([^{}]*)\}/g, '^($1)').replace(/\[/g, '(').replace(/\]/g, ')')
}

/**
 * |x − 3| → abs(x − 3), bars inside bars too: ||x| − 1|. Where the bars can be paired in two ways, the pairs next to
 * each other are taken, unless that puts a plain number between bars: |2|x| − 3| is not |2|·x·|−3|.
 */
export function rewriteAbsBars(src: string): string {
  const bars: number[] = []
  for (let i = src.indexOf('|'); i >= 0 && bars.length < 16; i = src.indexOf('|', i + 1)) bars.push(i)
  const count = bars.length - (bars.length % 2)
  if (count === 0) return src
  type Pairs = [number, number][]
  const inside = (a: number, b: number) => src.slice(bars[a]! + 1, bars[b]!).trim()
  const whole = (t: string) => t !== '' && !/^[*/^),]|[-+*/^(,]$/.test(t)
  const plainNumber = (t: string) => !/[A-Za-z]/.test(t)
  /** Every way to pair the bars from `from` to `to`, near pairs first. */
  const pairings = (from: number, to: number): Pairs[] => {
    if (from >= to) return [[]]
    const out: Pairs[] = []
    for (let close = from + 1; close < to; close += 2) {
      if (!whole(inside(from, close))) continue
      for (const a of pairings(from + 1, close)) for (const b of pairings(close + 1, to)) if (out.length < 24) out.push([[from, close], ...a, ...b])
    }
    return out
  }
  const near: Pairs = Array.from({ length: count / 2 }, (_, k) => [2 * k, 2 * k + 1])
  const all = count > 2 && count <= 8 ? pairings(0, count) : []
  const best = all.find((ps) => !ps.some(([a, b]) => b === a + 1 && plainNumber(inside(a, b)))) ?? all[0] ?? near
  const opens = new Set(best.map(([a]) => bars[a]!))
  const closes = new Set(best.map(([, b]) => bars[b]!))
  return [...src.split('').entries()].map(([i, c]) => (opens.has(i) ? 'abs(' : closes.has(i) ? ')' : c)).join('')
}

const TWO_NUMBERS = 'Two numbers here have only a space between them. Write the sign that goes between them, or put a comma between two answers. A mixed number can be a fraction, like 3/2.'

/** Two spellings of one function: the name on paper, and the name the evaluator knows. */
const OTHER_NAME: Record<string, string> = { arcsin: 'asin', arccos: 'acos', arctan: 'atan', int: 'floor' }

function tokenize(s: string): Tok[] {
  const toks: Tok[] = []
  let i = 0
  while (i < s.length) {
    const c = s[i]!
    if (/\s/.test(c)) {
      i++
      continue
    }
    if (c === '(') {
      toks.push({ kind: 'lparen', text: c })
      i++
      continue
    }
    if (c === ')') {
      toks.push({ kind: 'rparen', text: c })
      i++
      continue
    }
    if (c === ',') {
      toks.push({ kind: 'comma', text: c })
      i++
      continue
    }
    if (/[0-9.]/.test(c)) {
      // 1 1/2 is one and a half, never 11/2; any other two numbers with only a space between them are no number. Right
      // after a power, a slash or a root sign it is not clear what the space means: x^2 1/2, 1/2 1/2, √2 1/2.
      const mixed = /^(\d+)\s+(\d+)\s*\/\s*(\d+)(?!\s*[\d.])/.exec(s.slice(i))
      const before = toks[toks.length - 1]?.text ?? ''
      if (mixed && Number(mixed[2]) < Number(mixed[3]) && !['^', '/', 'sqrt', 'cbrt'].includes(before)) {
        const [whole, n, d] = [mixed[1]!, mixed[2]!, mixed[3]!]
        toks.push({ kind: 'lparen', text: '(' }, { kind: 'num', text: whole }, { kind: 'op', text: '+' }, { kind: 'num', text: n }, { kind: 'op', text: '/' }, { kind: 'num', text: d }, { kind: 'rparen', text: ')' })
        i += mixed[0].length
        continue
      }
      // 1.2E5 and 1e3 are the calculator's powers of ten. "5e-3" may still be 5·e − 3.
      const sci = /^(\d+\.?\d*|\.\d+)(?:E\s?([-+]?\d+)|e(\d+))(?![\d.A-Za-z(^])/.exec(s.slice(i))
      if (sci) {
        for (const text of ['(', sci[1]!, '*', '10', '^', '(', ...(sci[2] ?? sci[3]!).replace('+', '').split(/(?<=-)/), ')', ')'])
          toks.push(text === '(' ? { kind: 'lparen', text } : text === ')' ? { kind: 'rparen', text } : { kind: /\d/.test(text) ? 'num' : 'op', text })
        i += sci[0].length
        continue
      }
      let j = i + 1
      while (j < s.length && /[0-9.]/.test(s[j]!)) j++
      const next = /^\s+[0-9.]/.exec(s.slice(j))
      if (next) throw new InputSyntaxError(TWO_NUMBERS, i, j + next[0].length - i)
      toks.push({ kind: 'num', text: s.slice(i, j) })
      i = j
      continue
    }
    if (/[A-Za-z]/.test(c)) {
      let j = i + 1
      while (j < s.length && /[A-Za-z]/.test(s[j]!)) j++
      // "a sin(x)" keeps its space: the letters are not run together into one name.
      for (const seg of segmentLetters(s.slice(i, j))) toks.push({ kind: 'id', text: seg })
      i = j
      continue
    }
    if (
      s.startsWith('<=', i) ||
      s.startsWith('>=', i) ||
      s.startsWith('!=', i)
    ) {
      toks.push({ kind: 'op', text: s.slice(i, i + 2) })
      i += 2
      continue
    }
    toks.push({ kind: 'op', text: c })
    i++
  }
  return toks
}

function needsMul(a: Tok, b: Tok): boolean {
  const leftValue = a.kind === 'num' || a.kind === 'id' || a.kind === 'rparen'
  const rightValue = b.kind === 'num' || b.kind === 'id' || b.kind === 'lparen'
  if (!leftValue || !rightValue) return false
  if (a.kind === 'id' && b.kind === 'lparen' && FUNC_NAMES.has(a.text)) return false
  return true
}

function splitBareIdent(text: string): string {
  if (KEEP_IDENTS.has(text) || text.length === 1) return text
  if (![...text].every((ch) => /[a-z]/.test(ch))) return text
  return [...text].join('*')
}

/** Where a function name first appears in the text she typed (for the caret of a parse error). */
function namePosition(input: string, name: string): number {
  const at = input.toLowerCase().indexOf(name.toLowerCase())
  return at < 0 ? 0 : at
}

const TRIG = new Set(['sin', 'cos', 'tan', 'sec', 'csc', 'cot'])

/** Index just after the parenthesis that closes the one at `open`, or -1. */
function afterGroup(toks: readonly Tok[], open: number): number {
  let depth = 0
  for (let k = open; k < toks.length; k++) {
    if (toks[k]!.kind === 'lparen') depth++
    else if (toks[k]!.kind === 'rparen' && --depth === 0) return k + 1
  }
  return -1
}

/** sin^2(x) is (sin(x))^2, and sin^-1(x), sin^(-1)(x) are asin(x), as they are printed. */
function movePowers(toks: Tok[]): Tok[] {
  const at = toks.findIndex((t, i) => t.kind === 'id' && TRIG.has(t.text) && toks[i + 1]?.text === '^')
  if (at < 0) return toks
  const grouped = toks[at + 2]?.kind === 'lparen'
  const end = grouped ? afterGroup(toks, at + 2) : toks[at + 2]?.text === '-' ? at + 4 : at + 3
  const close = end > 0 && toks[end]?.kind === 'lparen' ? afterGroup(toks, end) : -1
  if (close < 0) return toks
  const power = toks.slice(at + 2, end)
  const name = toks[at]!
  const inverse = power.map((t) => t.text).join('').replace(/[()]/g, '') === '-1'
  if (inverse && !['sin', 'cos', 'tan'].includes(name.text)) return toks
  const call = toks.slice(end, close)
  const moved: Tok[] = inverse
    ? [{ kind: 'id', text: `a${name.text}` }, ...call]
    : [{ kind: 'lparen', text: '(' }, name, ...movePowers(call), { kind: 'rparen', text: ')' }, { kind: 'op', text: '^' }, ...power]
  return [...toks.slice(0, at), ...moved, ...movePowers(toks.slice(close))]
}

/** √3, √x and sqrt 3 take the one number or letter after them; √3x, √xy and √x^2 are left to ask for their parentheses. */
function closeRoots(toks: Tok[]): Tok[] {
  return toks.flatMap((t, i) => {
    const prev = toks[i - 1]
    const next = toks[i + 1]
    const single = t.kind === 'num' || (t.kind === 'id' && (t.text.length === 1 || t.text === 'pi'))
    if (!single || prev?.kind !== 'id' || (prev.text !== 'sqrt' && prev.text !== 'cbrt')) return [t]
    if (next && (next.kind === 'num' || next.kind === 'id' || next.kind === 'lparen' || next.text === '^')) return [t]
    return [{ kind: 'lparen' as const, text: '(' }, t, { kind: 'rparen' as const, text: ')' }]
  })
}

/** root(u, 3) and root(3)(u) are the cube root, with 2 the square root; any other index is nthRoot(u, n). */
function namedRoots(toks: Tok[]): Tok[] {
  const at = toks.findIndex((t, i) => t.kind === 'id' && /^(?:nth)?root$/i.test(t.text) && toks[i + 1]?.kind === 'lparen')
  const close = at < 0 ? -1 : afterGroup(toks, at + 1)
  if (close < 0) return toks
  const inner = toks.slice(at + 2, close - 1)
  const known = (index: Tok | undefined) => (index?.text === '3' ? 'cbrt' : index?.text === '2' ? 'sqrt' : null)
  const group = (u: Tok[]): Tok[] => [{ kind: 'lparen', text: '(' }, ...u, { kind: 'rparen', text: ')' }]
  const call = (name: string, u: Tok[], rest: number): Tok[] => [...toks.slice(0, at), { kind: 'id', text: name }, ...group(namedRoots(u)), ...namedRoots(toks.slice(rest))]
  const first = inner.length === 1 ? known(inner[0]) : null
  if (first && toks[close]?.kind === 'lparen') {
    const end = afterGroup(toks, close)
    if (end > 0) return call(first, toks.slice(close + 1, end - 1), end)
  }
  const last = inner[inner.length - 2]?.kind === 'comma' ? known(inner[inner.length - 1]) : null
  return last ? call(last, inner.slice(0, -2), close) : call('nthRoot', inner, close)
}

/** "+1" is 1, and "x = +3" is x = 3: a plus with nothing in front of it changes nothing. "+-3" is ±3 where a line is drawn. */
function withoutLeadingPlus(toks: Tok[]): Tok[] {
  return toks.filter((t, i) => {
    const prev = toks[i - 1]
    return t.text !== '+' || i === toks.length - 1 || toks[i + 1]!.text === '-' || (prev !== undefined && prev.kind !== 'lparen' && prev.kind !== 'comma' && prev.kind !== 'op')
  })
}

/**
 * `xy` → `x*y`, `2x(y+2)` → `2*x*(y+2)`, `cbrt(7x+3)` stays a call, `x log(2)` → `x*log(2)`.
 * Logs are first rewritten to `log(u)` / `ln(u)` / `log(u, b)` (`logs/syntax.ts`). Throws
 * InputSyntaxError (position into `input`) for a log or a function name without parentheses.
 */
export function insertImplicitMul(input: string): string {
  const toks = closeRoots(movePowers(namedRoots(withoutLeadingPlus(tokenize(rewriteLogSyntax(input))))))
  const out: string[] = []
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i]!
    if (t.kind === 'id' && FUNC_NAMES.has(t.text) && toks[i + 1]?.kind !== 'lparen') {
      throw new InputSyntaxError(`${t.text} needs parentheses around its input, like ${t.text}(x).`, namePosition(input, t.text), t.text.length)
    }
    if (i > 0 && needsMul(toks[i - 1]!, t)) out.push('*')
    if (t.kind === 'id') out.push(OTHER_NAME[t.text] ?? splitBareIdent(t.text))
    else out.push(t.text)
  }
  return out.join('')
}

const REL_OPS = ['<=', '>=', '!=', '=', '<', '>'] as const
type AnyRelOp = (typeof REL_OPS)[number]

class LineError extends Error {
  position: number
  length?: number
  constructor(message: string, position: number, length?: number) {
    super(message)
    this.position = position
    this.length = length
  }
}

function findTopLevel(
  src: string,
  pred: (slice: string, i: number) => number,
): { index: number; len: number }[] {
  const hits: { index: number; len: number }[] = []
  let depth = 0
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (c === '(' || c === '{') depth++
    else if (c === ')' || c === '}') depth = Math.max(0, depth - 1)
    if (depth !== 0) continue
    const len = pred(src, i)
    if (len > 0) {
      hits.push({ index: i, len })
      i += len - 1
    }
  }
  return hits
}

/** Splits `src` on a top-level separator, returning the parts and their start offsets. */
function splitTopLevel(src: string, sep: string): { text: string; offset: number }[] {
  const parts: { text: string; offset: number }[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i <= src.length - sep.length; i++) {
    const c = src[i]
    if (c === '(') depth++
    else if (c === ')') depth = Math.max(0, depth - 1)
    if (depth === 0 && src.slice(i, i + sep.length) === sep) {
      parts.push({ text: src.slice(start, i), offset: start })
      i += sep.length - 1
      start = i + 1
    }
  }
  parts.push({ text: src.slice(start), offset: start })
  return parts
}

function relOpAt(src: string, i: number): number {
  for (const op of REL_OPS) {
    if (src.startsWith(op, i)) return op.length
  }
  return 0
}

function mathjsPosition(e: unknown): number | null {
  const msg = String((e as { message?: string })?.message ?? e)
  const m = msg.match(/\(char (\d+)\)/i) ?? msg.match(/char(?:acter)?\s+(\d+)/i)
  return m ? Math.max(0, Number(m[1]) - 1) : null
}

const STRAY = "There is a symbol here I do not understand"

/** A sign no formula has (math.js would read ~, ' or ; in a way of its own), or a comma where one value goes. */
function checkSigns(prepared: string): void {
  const stray = /[~'"`;:?&$#@\\_=|\[\]{}]/.exec(prepared)
  if (stray) throw new LineError(`${STRAY}: ${stray[0]}`, stray.index, 1)
  const calls: boolean[] = []
  for (let i = 0; i < prepared.length; i++) {
    const c = prepared[i]
    if (c === '(') calls.push(/[A-Za-z0-9]$/.test(prepared.slice(0, i)))
    else if (c === ')') {
      if (calls.length === 0) throw new LineError('There is a ) here without a ( in front of it.', i, 1)
      calls.pop()
    }
    else if (c === ',' && !calls[calls.length - 1]) throw new LineError('There is a comma here, but this place takes one number or one expression.', i, 1)
  }
}

/**
 * "x2", "3x2" and "(x - 2)2": a power typed without its ^. Read as a product it would be a mistake she did not make, and
 * nobody writes 2x that way round, so she is asked. "(x + 1)2x" and "(1/2)3^x" stay products: that number belongs to
 * what comes behind it. The 1 of "x1 = 3, x2 = -2" is only a name.
 */
function checkLostCaret(src: string, offset: number): void {
  for (const m of src.matchAll(/([A-Za-z]+|\))(\d+)(?![\d.]|\s*\^)/g)) {
    const at = m.index + m[1]!.length
    if (m[1] === ')') {
      if (/^\s*[A-Za-z]/.test(src.slice(at + m[2]!.length))) continue
      throw new LineError(`The ${m[2]} after the ) could mean two things. For a power, type )^${m[2]}. To multiply, write the ${m[2]} in front.`, offset + at, m[2]!.length)
    }
    const letter = segmentLetters(m[1]!).pop()!
    if (letter.length > 1) continue
    const behind = /^[a-z]/i.exec(src.slice(at + m[2]!.length))
    // 1.2e3 is the calculator's power of ten.
    if (m[1]!.toLowerCase() === 'e' && !behind && /\d\.?$/.test(src.slice(0, m.index))) continue
    if (letter === 'e' && behind) throw new LineError(`For a power of e, type e^(${m[2]}${behind[0]}), with the power in parentheses.`, offset + at - 1, 2 + m[2]!.length)
    if (m[2] === '1') throw new LineError(`Leave out the 1 after the ${letter}: write just ${letter}.`, offset + at, 1)
    throw new LineError(`${letter}${m[2]} could mean two things. For a power, type ${letter}^${m[2]}. To multiply, type ${m[2]}${letter}.`, offset + at - 1, 1 + m[2]!.length)
  }
}

/** Parses one side; `offset` is where the side starts in the (normalized) line. */
function parseSide(raw: string, offset: number): { node: MathNode; src: string } {
  const lead = raw.length - raw.trimStart().length
  const trimmed = raw.trim()
  if (!trimmed) {
    throw new LineError('One side of the relation is empty — every line needs both sides.', offset)
  }
  checkLostCaret(trimmed, offset + lead)
  let prepared: string
  try {
    prepared = insertImplicitMul(trimmed)
  } catch (e) {
    if (e instanceof InputSyntaxError) throw new LineError(e.message, offset + lead + Math.min(e.position, trimmed.length), e.length)
    throw e
  }
  try {
    checkSigns(prepared)
    const node = compileExpression(prepared)
    return { node, src: prepared }
  } catch (e) {
    if (e instanceof LineError) throw new LineError(e.message, offset + lead + Math.min(e.position, trimmed.length), e.length)
    const p = mathjsPosition(e)
    const msg = String((e as { message?: string })?.message ?? '')
    let friendly = 'Could not read that side.'
    if (/Parenthesis \) expected|Parenthesis.*expected/i.test(msg)) friendly = 'A closing ) is missing.'
    else if (/Unexpected end of expression/i.test(msg)) friendly = 'That side ends too early — something is missing after the last operator.'
    else if (/Value expected/i.test(msg)) friendly = 'An operator has nothing next to it.'
    else if (/Unexpected/i.test(msg)) friendly = `${STRAY}.`
    throw new LineError(friendly, offset + lead + Math.min(p ?? 0, trimmed.length), 1)
  }
}

/** With a parenthesis left open, the sign after it is never found: say what is missing instead. */
function checkClosed(raw: string, offset: number): void {
  const open = [...raw].reduce((n, c) => n + (c === '(' ? 1 : c === ')' ? -1 : 0), 0)
  const at = raw.search(/[<>=]/)
  if (open > 0 && at >= 0) throw new LineError('A closing ) is missing.', offset + at)
}

function parseRelation(raw: string, offset: number): Relation {
  const ops = findTopLevel(raw, relOpAt)
  if (ops.length === 0) {
    checkClosed(raw, offset)
    throw new LineError('Each line needs both sides and =, <, ≤, >, ≥.', offset, raw.length)
  }
  if (ops.length > 1) {
    throw new LineError(
      'Too many comparison signs in one piece — use "and" or a chain like -3 < x <= 5.',
      offset + ops[1]!.index,
      ops[1]!.len,
    )
  }
  const hit = ops[0]!
  const opText = raw.slice(hit.index, hit.index + hit.len) as AnyRelOp
  if (opText === '!=') {
    throw new LineError('≠ is not used here — write the two cases with "or".', offset + hit.index, hit.len)
  }
  const lhs = parseSide(raw.slice(0, hit.index), offset)
  const rhs = parseSide(raw.slice(hit.index + hit.len), offset + hit.index + hit.len)
  return { lhs: lhs.node, rhs: rhs.node, op: opText, lhsSrc: lhs.src, rhsSrc: rhs.src }
}

function parseChain(raw: string, offset: number): Relation[] {
  const ops = findTopLevel(raw, relOpAt)
  if (ops.length <= 1) return [parseRelation(raw, offset)]
  const pieces: { text: string; offset: number }[] = []
  let start = 0
  const opTexts: AnyRelOp[] = []
  for (const hit of ops) {
    pieces.push({ text: raw.slice(start, hit.index), offset: offset + start })
    opTexts.push(raw.slice(hit.index, hit.index + hit.len) as AnyRelOp)
    start = hit.index + hit.len
  }
  pieces.push({ text: raw.slice(start), offset: offset + start })
  const dirs = opTexts.map((o) => (o === '<' || o === '<=' ? 'lt' : o === '>' || o === '>=' ? 'gt' : o))
  const chainOk =
    dirs.every((d) => d === 'lt') || dirs.every((d) => d === 'gt') || dirs.every((d) => d === '=')
  if (!chainOk) {
    throw new LineError(
      'A chained inequality must point the same way, like -3 < x <= 5.',
      offset + ops[1]!.index,
      ops[1]!.len,
    )
  }
  const rels: Relation[] = []
  for (let i = 0; i < opTexts.length; i++) {
    const op = opTexts[i]!
    if (op === '!=') throw new LineError('≠ is not used here — write the two cases with "or".', offset + ops[i]!.index, 2)
    const left = parseSide(pieces[i]!.text, pieces[i]!.offset)
    const right = parseSide(pieces[i + 1]!.text, pieces[i + 1]!.offset)
    rels.push({ lhs: left.node, rhs: right.node, op, lhsSrc: left.src, rhsSrc: right.src })
  }
  return rels
}

function parseClause(raw: string, offset: number): Relation[] {
  const andParts = splitTopLevel(` ${raw} `, ' and ')
  if (andParts.length > 1) {
    return andParts.flatMap((p) => parseChain(p.text, offset + p.offset - 1))
  }
  return parseChain(raw, offset)
}

/** Letters left in a side when the names of constants and functions are gone: none in "2sqrt(3)", "ln(5)/2". */
const hasLetters = (side: string) => /[A-Za-z]/.test(side.replace(/sqrt|cbrt|abs|log|ln|pi|inf|(?<![A-Za-z])e(?![A-Za-z])/gi, ''))

/**
 * Several answers on one line. "x = 2, x = -3", "x = 2, -3", "x = 2 and x = -3" and "x = 2 or 3" all mean
 * x = 2 or x = −3: an unknown is not two numbers at once. Everything else comes back unchanged, but a comma or a
 * semicolon between two statements that it cannot join is sent back with what to write.
 */
function joinAnswers(line: string): string {
  const src = line.replace(/^([^=<>{}]+=)\s*\{([^{}=<>|]*)\}\s*$/, '$1 $2')
  const parts: string[] = []
  const seps: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!
    if ('({'.includes(c)) depth++
    else if (')}'.includes(c)) depth = Math.max(0, depth - 1)
    if (depth !== 0) continue
    const sep = /^(?:[,;]\s*(?:(?:or|and)\b)?|\b(?:or|and)\b)/.exec(src.slice(i))
    if (!sep || (/^[oa]/.test(sep[0]) && /[A-Za-z]/.test(src[i - 1] ?? ''))) continue
    parts.push(src.slice(start, i).trim())
    seps.push(sep[0])
    start = i + sep[0].length
    i = start - 1
  }
  parts.push(src.slice(start).trim())
  if (parts.length < 2) return src
  const first = /^([^=<>!]+)=([^=<>!]+)$/.exec(parts[0]!)
  const lhs = first?.[1]!.replace(/\s+/g, '').toLowerCase()
  const rights = parts.map((p) => {
    const eq = /^([^=<>!]+)=([^=<>!]+)$/.exec(p)
    if (eq) return eq[1]!.replace(/\s+/g, '').toLowerCase() === lhs ? eq[2]! : null
    return p && first && !/[=<>!]/.test(p) ? p : null
  })
  if (lhs && rights.every((r) => r !== null && !hasLetters(r))) return rights.map((r) => `${first![1]!.trim()} = ${r!.trim()}`).join(' or ')
  if (seps.some((s) => /^[,;]/.test(s)) && parts.every((p) => /[=<>]/.test(p))) {
    const signs = parts.some((p) => /[<>]/.test(p))
    throw new LineError(signs ? 'Write “and” or “or” between the two inequalities.' : 'Write one equation on this line. Two answers go together with “or”, like x = 2 or x = 5.', parts[0]!.length, 1)
  }
  return src
}

/**
 * `h +- E` → [`h + E`, `h - E`]. A ± in a unary position (line start, after a relation sign, an
 * opening parenthesis, a comma or another operator) has no left operand: `x = +-3` → [`x = 3`, `x = -3`].
 */
function expandPlusMinus(src: string): string[] {
  if (!src.includes('+-')) return [src]
  const plus = src.replace(/\+-/g, (_m, offset: number) => {
    const before = src.slice(0, offset).trimEnd()
    const prev = before[before.length - 1]
    return prev == null || '=<>(,*/^+-'.includes(prev) ? '' : '+'
  })
  return [plus, src.replaceAll('+-', '-')]
}

function unionVars(disjuncts: Relation[][]): string[] {
  const set = new Set<string>()
  for (const clause of disjuncts) {
    for (const rel of clause) {
      for (const v of collectVars(rel.lhs)) set.add(v)
      for (const v of collectVars(rel.rhs)) set.add(v)
    }
  }
  return [...set].sort()
}

function letterPosition(original: string, letter: string): number {
  const re = new RegExp(`(?<![A-Za-z])${letter}(?![A-Za-z])`, 'i')
  const m = re.exec(original)
  if (m) return m.index
  const idx = original.toLowerCase().indexOf(letter)
  return idx < 0 ? 0 : idx
}

function unknownLetterError(original: string, found: string[], allowed: readonly string[]): ParseError | null {
  const bad = found.filter((v) => !allowed.includes(v))
  if (!bad.length) return null
  const letter = bad[0]!
  const list = allowed.length === 1 ? `only ${allowed[0]}` : allowed.join(' and ')
  return {
    message: `Unknown letter "${letter}" — this problem uses ${list}.`,
    position: letterPosition(original, letter),
    length: 1,
    hint: `Unknown letter "${letter}"`,
  }
}

/** The parser knows a root by its name; a message about √ or ∛ shows the sign she typed. */
export function withHerRoot(message: string, typed: string): string {
  const roots: [string, RegExp, RegExp][] = [['√', /√/, /sqrt/i], ['∛', /∛|³\s*√/, /cbrt/i]]
  return roots.reduce((m, [sign, has, name]) => (has.test(typed) && !name.test(typed) ? m.replace(new RegExp(name.source, 'g'), sign) : m), message)
}

function toParseError(e: unknown, typed = ''): ParseError {
  if (e instanceof LineError) {
    const message = withHerRoot(e.message, typed)
    return { message, position: e.position, length: e.length, hint: message }
  }
  const p = mathjsPosition(e)
  return { message: 'Could not read that line.', position: p ?? 0, hint: String((e as { message?: string })?.message ?? e) }
}

/**
 * Parses a relation line (`A = B`, `A <= B`, `A or B`, `a < E <= b`, `x = +-3`, `A and B`).
 * `vars` restricts the letters the line may use (default x, y, n).
 */
export function parseStatement(input: string, vars?: readonly VarName[] | readonly string[]): ParseResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { ok: false, error: { message: 'Type a line of work first.', position: 0 } }
  }
  const allowed = vars && vars.length ? vars : DEFAULT_VARS
  try {
    const words = trimmed.replace(/(?<![A-Za-z])(?:OR|Or|AND|And)(?![A-Za-z])/g, (w) => w.toLowerCase())
    const normalized = joinAnswers(rewriteAbsBars(bracketsToParens(joinThousands(normalizeInput(dropFullStop(words))))))
    const orParts = splitTopLevel(` ${normalized} `, ' or ')
      .map((p) => ({ text: p.text.trim(), offset: p.offset }))
      .filter((p) => p.text)
    if (!orParts.length) {
      return { ok: false, error: { message: 'Type a line of work first.', position: 0 } }
    }
    const disjuncts: Relation[][] = []
    for (const part of orParts) {
      for (const branch of expandPlusMinus(part.text)) {
        disjuncts.push(parseClause(branch, Math.max(0, part.offset - 1)))
      }
    }
    const found = unionVars(disjuncts)
    const unknown = unknownLetterError(trimmed, found, allowed)
    if (unknown) return { ok: false, error: unknown }
    const statement: Statement = { disjuncts, source: trimmed, vars: found }
    return { ok: true, statement }
  } catch (e) {
    return { ok: false, error: toParseError(e, trimmed) }
  }
}

/** Parses a bare expression (expression mode: even/odd slots, drill, parity helpers). */
export function parseExpression(
  input: string,
  vars?: readonly VarName[] | readonly string[],
): { ok: true; node: MathNode; text: string } | { ok: false; error: ParseError } {
  const trimmed = input.trim()
  if (!trimmed) return { ok: false, error: { message: 'Type an expression first.', position: 0 } }
  const allowed = vars && vars.length ? vars : DEFAULT_VARS
  try {
    // A ± in front of the value, behind any sign that may stand there: "≈ ±2" and "[+-2]" too.
    if (/±|\+\/[-−]|[\w)\s]\s\+[-−]\s|(?:^|[([{,;=*/^|≈≃≅~+\-−])\s*\+[-−]/.test(trimmed)) throw new LineError('± means two values, and this box wants a single expression: give the one that fits.', Math.max(0, trimmed.search(/±|\+/)), 1)
    // "46+-18i" adds a negative number.
    const single = normalizeGlyphs(dropApproxSign(dropFullStop(trimmed))).replace(/\+-/g, '+ -')
    const normalized = rewriteAbsBars(bracketsToParens(joinThousands(single)))
    const ops = findTopLevel(normalized, relOpAt)
    if (!ops.length) checkClosed(normalized, 0)
    if (ops.length) {
      throw new LineError('This box wants an expression, not an equation — leave out the = sign.', ops[0]!.index, ops[0]!.len)
    }
    if (/\bor\b|\band\b/i.test(normalized)) {
      throw new LineError('This box wants a single expression.', 0)
    }
    const { node, src } = parseSide(normalized, 0)
    const unknown = unknownLetterError(trimmed, collectVars(node), allowed)
    if (unknown) return { ok: false, error: unknown }
    return { ok: true, node, text: src }
  } catch (e) {
    return { ok: false, error: toParseError(e, trimmed) }
  }
}

/** Plain app-syntax form of a statement, e.g. `x*y + 2*x = 5`. */
export function statementToPlain(stmt: Statement): string {
  return stmt.disjuncts
    .map((clause) => clause.map((r) => `${r.lhsSrc} ${r.op} ${r.rhsSrc}`).join(' and '))
    .join(' or ')
}

export function cloneRelation(rel: Relation): Relation {
  return {
    lhs: rel.lhs.clone(),
    rhs: rel.rhs.clone(),
    op: rel.op,
    lhsSrc: rel.lhsSrc,
    rhsSrc: rel.rhsSrc,
  }
}

export function mapStatement(stmt: Statement, fn: (rel: Relation) => Relation): Statement {
  const disjuncts = stmt.disjuncts.map((clause) => clause.map(fn))
  return { disjuncts, source: stmt.source, vars: unionVars(disjuncts) }
}

export function makeStatement(disjuncts: Relation[][], source = ''): Statement {
  return { disjuncts, source, vars: unionVars(disjuncts) }
}

export function singleRelation(stmt: Statement): Relation | null {
  return stmt.disjuncts.length === 1 && stmt.disjuncts[0]!.length === 1 ? stmt.disjuncts[0]![0]! : null
}

export function relationsOf(stmt: Statement): Relation[] {
  return stmt.disjuncts.flat()
}

export function reverseRelOp(op: RelOp): RelOp {
  switch (op) {
    case '<':
      return '>'
    case '>':
      return '<'
    case '<=':
      return '>='
    case '>=':
      return '<='
    default:
      return op
  }
}
