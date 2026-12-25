/**
 * Formulas and equations in a lesson's own letters.
 *
 * Why not one of the engine's readers: the step-checking parser (engine/parse) lowercases letters and knows x, y, n
 * and h, no θ, no secant and no factorial; the trig reader (engine/trig/expr) takes two letters and no logarithms or e. A lesson
 * needs all of that at once (4cos θ, 500e^(-0.03t), a_n = 3·2^(n-1), PV = nRT). Its conventions are the ones those two
 * already teach, so nothing she has learned to type changes:
 *
 *   1/2x             is (1/2)x: multiplication without a sign goes left to right, as on her TI-84
 *   sin 2x + 1       a function without brackets takes the product right after it: sin(2x) + 1
 *   sin²x, sin^2(x)  is (sin x)²; sin⁻¹(x) is arcsin(x)
 *   log x, ln x      base 10 and base e; log_2(8), log2(8)
 *   -x^2             is -(x²); x^(1/3) of a negative number is the real cube root
 *
 * When a line could honestly be read another way (1/2x meant as 1/(2x), e^2x meant as e^(2x)), `otherReadings` gives the
 * other readings, so the grader can ask for brackets instead of calling her answer wrong.
 */
import { mulberry32 } from '../rng'

export type ExFn =
  | 'sqrt' | 'cbrt' | 'root' | 'abs' | 'ln' | 'log' | 'exp'
  | 'sin' | 'cos' | 'tan' | 'sec' | 'csc' | 'cot' | 'asin' | 'acos' | 'atan'
  | 'fact' | 'deg'

export type Ex =
  | { t: 'num'; v: number; text: string }
  | { t: 'const'; name: 'π' | 'e' }
  | { t: 'var'; name: string }
  | { t: 'neg'; a: Ex }
  | { t: 'add'; op: '+' | '-'; l: Ex; r: Ex }
  | { t: 'mul'; op: '*' | '/'; l: Ex; r: Ex }
  | { t: 'pow'; a: Ex; b: Ex }
  /** `args[1]` is the index of a root or the base of a log. */
  | { t: 'fn'; name: ExFn; args: Ex[] }

/** How to read a line that brackets would have settled. */
export interface Reading {
  /** 1/2x as 1/(2x). */
  tight?: boolean
  /** e^2x as e^(2x). */
  wideExponent?: boolean
  /** 2^n-1 as 2^(n-1). */
  longExponent?: boolean
  /** ln 2x as (ln 2)x. */
  shortArgument?: boolean
  /** cos πx/6 as cos(πx/6). */
  longArgument?: boolean
  /** -1^n as (-1)^n: a number with a letter in its power. (-x^2 is −(x²) for everyone.) */
  signedBase?: boolean
}

/** The other honest readings of the whole line. Where a fraction starts and ends is tried slash by slash (`bracketings`). */
const READINGS: readonly Reading[] = [
  { tight: true },
  { wideExponent: true },
  { longExponent: true },
  { shortArgument: true },
  { longArgument: true },
  { signedBase: true },
  { tight: true, wideExponent: true },
]

export interface ReadExprOptions {
  /** The letters she may use, as the lesson writes them ('x', 'θ', 'V_1'); null lets any letter through. */
  vars: readonly string[] | null
}

export type ExprRead = { ok: true; node: Ex } | { ok: false; message: string }

class ExprError extends Error {}

function fail(message: string): never {
  throw new ExprError(message)
}

const MAX_LENGTH = 300

// ---------------------------------------------------------------------------
// Characters to tokens
// ---------------------------------------------------------------------------

const RAISED: Record<string, string> = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
  '⁺': '+', '⁻': '-', 'ⁿ': 'n', 'ˣ': 'x', 'ᵗ': 't', 'ᵏ': 'k', '⁽': '(', '⁾': ')',
}
const LOWERED = '₀₁₂₃₄₅₆₇₈₉'

/** The fractions that are one character on a phone (hold the 1 key) or in a word processor. */
export const ONE_GLYPH_FRACTIONS: Readonly<Record<string, readonly [number, number]>> = {
  '½': [1, 2], '⅓': [1, 3], '⅔': [2, 3], '¼': [1, 4], '¾': [3, 4], '⅕': [1, 5], '⅖': [2, 5], '⅗': [3, 5], '⅘': [4, 5], '⅙': [1, 6], '⅚': [5, 6],
  '⅐': [1, 7], '⅛': [1, 8], '⅜': [3, 8], '⅝': [5, 8], '⅞': [7, 8], '⅑': [1, 9], '⅒': [1, 10],
}

/** 4½ is one number, 9/2. Read as 4 times ½ it would be 2, and a right answer would come out wrong. */
function plainFractions(text: string): string {
  return text.replace(/(?:(?<![\d._])(\d+)\s*)?([¼-¾⅐-⅞])/g, (_all, whole: string | undefined, glyph: string) => {
    const [n, d] = ONE_GLYPH_FRACTIONS[glyph]!
    return `(${Number(whole ?? 0) * d + n}/${d})`
  })
}

/** Every way a keyboard, a phone or the symbol strip writes a sign, as the one the reader knows. */
export function plainSigns(text: string): string {
  return plainFractions(text)
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿˣᵗᵏ⁽⁾]+/g, (run) => `^(${[...run].map((c) => RAISED[c]!).join('')})`)
    .replace(/[₀₁₂₃₄₅₆₇₈₉ₙ]+/g, (run) => `_${[...run].map((c) => (c === 'ₙ' ? 'n' : String(LOWERED.indexOf(c)))).join('')}`)
    .replace(/[−–—‒‐‑―]/g, '-')
    .replace(/[·×⋅∙•∗✕]/g, '*')
    .replace(/[÷⁄∕]/g, '/')
    .replace(/\*\*/g, '^')
    .replace(/[\u00a0\u2009\u202f\u200a]/g, ' ')
    .replace(/[\u200b\u2060\u2061\ufeff]/g, '')
    .replace(/[ϑΘ]/g, 'θ')
    .replace(/ϕ/g, 'φ')
}

type Tok =
  | { k: 'num'; v: number; text: string; spaced: boolean }
  | { k: 'fn'; name: ExFn; word: string; spaced: boolean }
  | { k: 'const'; name: 'π' | 'e'; spaced: boolean }
  | { k: 'var'; name: string; spaced: boolean }
  | { k: 'op'; op: string; spaced: boolean }

/** Longest first, so that arcsin is not a·r·c·sin. */
const FUNCTIONS: readonly (readonly [string, ExFn])[] = [
  ['arcsin', 'asin'], ['arccos', 'acos'], ['arctan', 'atan'], ['nthroot', 'root'],
  ['sqrt', 'sqrt'], ['cbrt', 'cbrt'], ['asin', 'asin'], ['acos', 'acos'], ['atan', 'atan'], ['root', 'root'],
  ['abs', 'abs'], ['log', 'log'], ['exp', 'exp'], ['sin', 'sin'], ['cos', 'cos'], ['tan', 'tan'], ['sec', 'sec'], ['csc', 'csc'], ['cot', 'cot'],
  ['ln', 'ln'],
]
const GREEK: Record<string, string> = { theta: 'θ', alpha: 'α', beta: 'β', gamma: 'γ', phi: 'φ', omega: 'ω', lambda: 'λ', delta: 'Δ' }
const LETTER = /[A-Za-zα-ωΑ-Ω∆]/

const LETTERS_LIST = (vars: readonly string[]) =>
  vars.length === 0 ? 'only numbers' : vars.length === 1 ? `the letter ${vars[0]}` : `the letters ${vars.slice(0, -1).join(', ')} and ${vars[vars.length - 1]}`

function tokenize(src: string, vars: readonly string[] | null): Tok[] {
  // A phone ends an entry with a period.
  const s = plainSigns(src).replace(/(?<!\.)\.\s*$/, '')
  const toks: Tok[] = []
  let spaced = false
  let i = 0
  const push = (tok: Tok) => {
    toks.push(tok)
    spaced = false
  }
  while (i < s.length) {
    const c = s[i]!
    if (/\s/.test(c)) {
      spaced = true
      i++
      continue
    }
    if (/[0-9.]/.test(c)) {
      let j = i
      while (j < s.length && /[0-9.]/.test(s[j]!)) j++
      const text = s.slice(i, j)
      if (!/^(?:\d+\.?\d*|\.\d+)$/.test(text)) fail(`I can’t read “${text}” as a number.`)
      push({ k: 'num', v: Number(text), text, spaced })
      i = j
      continue
    }
    if (c === '√' || c === '∛') {
      push({ k: 'fn', name: c === '√' ? 'sqrt' : 'cbrt', word: c, spaced })
      i++
      continue
    }
    if (c === 'π') {
      push({ k: 'const', name: 'π', spaced })
      i++
      continue
    }
    if (LETTER.test(c)) {
      let j = i
      while (j < s.length && LETTER.test(s[j]!)) j++
      i = readLetters(s, i, j, vars, push, () => spaced)
      continue
    }
    if (c === '[' || c === '{') push({ k: 'op', op: '(', spaced })
    else if (c === ']' || c === '}') push({ k: 'op', op: ')', spaced })
    else if ('()+-*/^!|°,'.includes(c)) push({ k: 'op', op: c, spaced })
    else if (c === '_' && toks[toks.length - 1]?.k === 'fn') push({ k: 'op', op: '_', spaced })
    else if (c === '±') fail('Write one formula here, without ±.')
    else if (c === '∞') fail('∞ does not belong inside a formula.')
    else if ('<>≤≥≠'.includes(c)) fail('This part has no inequality sign in it.')
    else if (c === '=') fail('Type it with one equals sign at most.')
    else fail(`I can’t read “${c}” here.`)
    i++
  }
  return toks
}

/** A run of letters is functions, constants and the lesson's letters written side by side: "xsin", "2πr", "PV". */
function readLetters(s: string, from: number, to: number, vars: readonly string[] | null, push: (t: Tok) => void, spaced: () => boolean): number {
  let i = from
  while (i < to) {
    const rest = s.slice(i, to)
    const lower = rest.toLowerCase()
    // π is a Greek letter too, so "nπ" and "sinπx" arrive here as one run of letters.
    if (rest[0] === 'π') {
      push({ k: 'const', name: 'π', spaced: spaced() })
      i++
      continue
    }
    // A letter of the lesson with its subscript: V_1, a_n.
    const withIndex = /^([A-Za-zα-ωΑ-Ω∆])_(?:\{([A-Za-z0-9]+)\}|\(([A-Za-z0-9]+)\)|([0-9]+|[A-Za-z]))/.exec(s.slice(i))
    if (withIndex) {
      const name = `${withIndex[1]}_${withIndex[2] ?? withIndex[3] ?? withIndex[4]}`
      const known = vars === null ? name : findVar(name, vars)
      if (!known) fail(`This answer uses ${LETTERS_LIST(vars ?? [])}, not ${name}.`)
      push({ k: 'var', name: known, spaced: spaced() })
      i += withIndex[0].length
      if (i >= to) return i
      continue
    }
    const greek = Object.keys(GREEK).find((w) => lower.startsWith(w))
    if (greek && (vars === null || vars.includes(GREEK[greek]!))) {
      push({ k: 'var', name: GREEK[greek]!, spaced: spaced() })
      i += greek.length
      continue
    }
    const fn = FUNCTIONS.find(([w]) => {
      if (!lower.startsWith(w)) return false
      // With an `a` in the lesson, "asin(bx)" is a·sin(bx).
      if ((w === 'asin' || w === 'acos' || w === 'atan') && vars?.includes('a')) return false
      // "exp(" is the function; without a bracket it is letters.
      return w !== 'exp' || /^exp\s*\(/i.test(s.slice(i))
    })
    if (fn) {
      push({ k: 'fn', name: fn[1], word: fn[0], spaced: spaced() })
      i += fn[0].length
      continue
    }
    if (lower.startsWith('pi') && !(vars?.includes('p') && vars.includes('i'))) {
      push({ k: 'const', name: 'π', spaced: spaced() })
      i += 2
      continue
    }
    const letter = s[i]!
    const known = vars === null ? (letter === 'e' ? null : letter) : findVar(letter, vars)
    if (known) push({ k: 'var', name: known, spaced: spaced() })
    else if (letter === 'e') push({ k: 'const', name: 'e', spaced: spaced() })
    else fail(`This answer uses ${LETTERS_LIST(vars ?? [])}, not ${letter}.`)
    i++
  }
  return i
}

/** The lesson's own letter; the other case is taken when only one case is in use (a phone likes to capitalize). */
function findVar(name: string, vars: readonly string[]): string | null {
  if (vars.includes(name)) return name
  const other = vars.filter((v) => v.toLowerCase() === name.toLowerCase())
  return other.length === 1 ? other[0]! : null
}

// ---------------------------------------------------------------------------
// Tokens to a tree
// ---------------------------------------------------------------------------

const TRIG: ReadonlySet<ExFn> = new Set(['sin', 'cos', 'tan', 'sec', 'csc', 'cot'])
const INVERSE: Partial<Record<ExFn, ExFn>> = { sin: 'asin', cos: 'acos', tan: 'atan' }

class Parser {
  private i = 0
  private bars = 0
  constructor(
    private readonly toks: readonly Tok[],
    private readonly how: Reading,
  ) {}

  read(): Ex {
    const node = this.sum()
    const extra = this.toks[this.i]
    if (extra) {
      if (this.isOp(')')) fail('There is an extra closing parenthesis.')
      if (this.isOp(',')) fail('Type one formula here, without a comma.')
      fail('I can’t read that formula. Check it for a missing or an extra sign.')
    }
    return node
  }

  private peek(): Tok | undefined {
    return this.toks[this.i]
  }

  private isOp(op: string, at = this.i): boolean {
    const t = this.toks[at]
    return t?.k === 'op' && t.op === op
  }

  private take(op: string): boolean {
    if (!this.isOp(op)) return false
    this.i++
    return true
  }

  private close(): void {
    if (!this.take(')')) fail('A closing parenthesis is missing.')
  }

  private sum(): Ex {
    let left = this.product()
    for (;;) {
      const op = this.isOp('+') ? '+' : this.isOp('-') ? '-' : null
      if (!op) return left
      this.i++
      left = { t: 'add', op, l: left, r: this.product() }
    }
  }

  private product(): Ex {
    let left = this.how.tight ? this.chain() : this.signedPower()
    for (;;) {
      const op = this.isOp('*') ? '*' : this.isOp('/') ? '/' : null
      if (op) {
        this.i++
        left = { t: 'mul', op, l: left, r: this.how.tight ? this.chain() : this.signedPower() }
      } else if (this.startsFactor()) {
        left = { t: 'mul', op: '*', l: left, r: this.power() }
      } else return left
    }
  }

  /** Factors written side by side, held together before any / or ·. */
  private chain(): Ex {
    let left = this.signedPower()
    while (this.startsFactor()) left = { t: 'mul', op: '*', l: left, r: this.power() }
    return left
  }

  /** Whether another factor starts here, multiplied without a sign. */
  private startsFactor(): boolean {
    const t = this.peek()
    if (!t) return false
    const before = this.toks[this.i - 1]
    if (t.k === 'num') {
      if (before?.k === 'num') {
        const bottom = this.isOp('/', this.i + 1) ? this.toks[this.i + 2] : undefined
        if (bottom?.k === 'num' && t.v < bottom.v) fail(`Write the mixed number ${before.text} ${t.text}/${bottom.text} as one fraction, in parentheses.`)
        fail(`Put a sign between ${before.text} and ${t.text}.`)
      }
      if (before?.k === 'var' || before?.k === 'const') fail(`Put the number in front of the letter, or use ^ for a power: ${before.name}^${t.text}.`)
      return true
    }
    if (t.k !== 'op') return true
    return t.op === '(' || (t.op === '|' && this.bars === 0)
  }

  private signedPower(): Ex {
    if (this.take('-')) {
      const a = this.signedPower()
      if (this.how.signedBase && a.t === 'pow' && a.a.t === 'num' && varsOf(a.b).size > 0) return { t: 'pow', a: { t: 'neg', a: a.a }, b: a.b }
      return { t: 'neg', a }
    }
    if (this.take('+')) return this.signedPower()
    return this.power()
  }

  private power(): Ex {
    const base = this.postfix()
    if (!this.take('^')) return base
    return { t: 'pow', a: base, b: this.exponent() }
  }

  private exponent(): Ex {
    if (this.take('-')) return { t: 'neg', a: this.exponent() }
    if (this.take('+')) return this.exponent()
    // Raised characters come as ^( ): the brackets are hers only when she typed them, and then they settle it anyway.
    if (this.how.longExponent) return this.sum()
    let node = this.power()
    if (this.how.wideExponent) while (this.startsFactor()) node = { t: 'mul', op: '*', l: node, r: this.power() }
    return node
  }

  private postfix(): Ex {
    let node = this.primary()
    for (;;) {
      if (this.take('!')) node = { t: 'fn', name: 'fact', args: [node] }
      else if (this.take('°')) node = { t: 'fn', name: 'deg', args: [node] }
      else return node
    }
  }

  private primary(): Ex {
    const t = this.peek()
    if (!t) fail('That formula stops too early. Something is missing at the end.')
    this.i++
    if (t.k === 'num') return { t: 'num', v: t.v, text: t.text }
    if (t.k === 'const') return { t: 'const', name: t.name }
    if (t.k === 'var') return { t: 'var', name: t.name }
    if (t.k === 'fn') return this.call(t.name, t.word)
    if (t.op === '(') {
      if (this.isOp(')')) fail('There is nothing inside the parentheses.')
      const outer = this.bars
      this.bars = 0
      const inner = this.sum()
      this.close()
      this.bars = outer
      return inner
    }
    if (t.op === '|') {
      this.bars++
      const inner = this.sum()
      if (!this.take('|')) fail('An absolute value bar is missing its partner.')
      this.bars--
      return { t: 'fn', name: 'abs', args: [inner] }
    }
    if (t.op === ')') fail('Something is missing before the closing parenthesis.')
    fail(`Something is missing next to the ${t.op === '*' ? '·' : t.op === '-' ? '−' : t.op}.`)
  }

  /** Everything a function name can be followed by: a power, a base, brackets, or a bare product. */
  private call(name: ExFn, word: string): Ex {
    let base: Ex | null = null
    let raise: Ex | null = null
    if (name === 'log') base = this.logBase()
    if (this.isOp('^') && name !== 'sqrt' && name !== 'cbrt' && name !== 'root') {
      this.i++
      raise = this.isOp('(') ? this.primary() : this.isOp('-') ? this.exponent() : this.primary()
      if (TRIG.has(name) && constant(raise) === -1) {
        const inverse = INVERSE[name]
        if (!inverse) fail(`Write arc${name} another way: this answer does not need it.`)
        name = inverse
        raise = null
      }
    }
    const args = this.isOp('(') ? this.brackets(word) : [this.bareArgument(name, word)]
    const wanted = name === 'root' ? 2 : 1
    if (name === 'log' && args.length === 2 && !base) base = args.pop()!
    if (args.length !== wanted) fail(name === 'root' ? 'Write a root as root(number, index).' : `${word} takes one input.`)
    const node: Ex = { t: 'fn', name, args: base ? [args[0]!, base] : args }
    return raise ? { t: 'pow', a: node, b: raise } : node
  }

  /** log_2(8), log_(1/2)(8), log₂8, and log2(8) or log2 8 when the digits touch the word. */
  private logBase(): Ex | null {
    if (this.take('_')) return this.primary()
    const t = this.peek()
    const after = this.toks[this.i + 1]
    if (t?.k === 'num' && !t.spaced && after && (this.isOp('(', this.i + 1) || (after.k !== 'op' && after.spaced))) {
      this.i++
      return { t: 'num', v: t.v, text: t.text }
    }
    return null
  }

  private brackets(word: string): Ex[] {
    this.i++
    if (this.isOp(')')) fail(`There is nothing inside the parentheses after ${word}.`)
    const outer = this.bars
    this.bars = 0
    const args = [this.sum()]
    while (this.take(',')) args.push(this.sum())
    this.close()
    this.bars = outer
    return args
  }

  private bareArgument(name: ExFn, word: string): Ex {
    const t = this.peek()
    if (!t || (t.k === 'op' && t.op !== '|' && t.op !== '-')) fail(`Put what ${word} covers in parentheses, like ${word}( ).`)
    // A root sign without brackets covers the one number or letter after it.
    if (name === 'sqrt' || name === 'cbrt') return this.primary()
    if (this.take('-')) return { t: 'neg', a: this.bareArgument(name, word) }
    let node = this.power()
    if (this.how.shortArgument) return node
    for (;;) {
      const next = this.peek()
      if (this.how.longArgument && (this.isOp('/') || this.isOp('*'))) {
        const op = this.isOp('/') ? '/' : '*'
        this.i++
        node = { t: 'mul', op, l: node, r: this.signedPower() }
        continue
      }
      if (!next || !this.startsFactor()) return node
      if (next.k === 'fn' && next.name !== 'sqrt') return node
      node = { t: 'mul', op: '*', l: node, r: this.power() }
    }
  }
}

/** Runs a read, turning what the reader refuses into its message. */
function guarded(read: () => Ex): ExprRead {
  try {
    return { ok: true, node: read() }
  } catch (e) {
    if (e instanceof ExprError) return { ok: false, message: e.message }
    throw e
  }
}

/** Read one formula. Every message names what to change and never holds a value she did not type. */
export function readExpr(text: string, opts: ReadExprOptions): ExprRead {
  if (text.trim() === '') return { ok: false, message: 'Type your answer first.' }
  if (text.length > MAX_LENGTH) return { ok: false, message: 'That is longer than this answer needs to be.' }
  return guarded(() => new Parser(tokenize(text, opts.vars), {}).read())
}

/** Everything else a line can honestly mean, when brackets would have settled it. Empty for a line nobody can read. */
export function otherReadings(text: string, opts: ReadExprOptions): Ex[] {
  const ordinary = readExpr(text, opts)
  if (!ordinary.ok) return []
  const toks = tokenize(text, opts.vars)
  const seen = new Set([JSON.stringify(ordinary.node)])
  const out: Ex[] = []
  const add = (tokens: readonly Tok[], how: Reading) => {
    const r = guarded(() => new Parser(tokens, how).read())
    if (!r.ok) return
    const key = JSON.stringify(r.node)
    if (!seen.has(key)) out.push(r.node)
    seen.add(key)
  }
  for (const how of READINGS) add(toks, how)
  for (const tokens of bracketings(toks)) add(tokens, {})
  return out
}

/**
 * nR/PT with everything after the slash on the bottom, or null when no two letters stand side by side there. Read from left
 * to right it is (nR/P)·T, but a student who writes PT after a slash nearly always means both of them below the line.
 * 1/2x is left alone: a number in front of a letter is how a fraction of it is typed.
 */
export function widerBottom(text: string, opts: ReadExprOptions): Ex | null {
  const r = guarded(() => {
    const toks = tokenize(text, opts.vars)
    const letter = (t: Tok | undefined) => t?.k === 'var' || t?.k === 'const'
    if (!toks.some((t, i) => t.k === 'op' && t.op === '/' && letter(toks[i + 1]) && letter(toks[i + 2]))) fail('')
    return new Parser(toks, { tight: true }).read()
  })
  return r.ok ? r.node : null
}

/** One way to put the missing brackets around the top and the bottom of one fraction, as places between tokens. */
interface Bracketing {
  top: [number, number] | null
  bottom: [number, number] | null
}

const MOST_BRACKETINGS = 64

/**
 * The line with the brackets she may have left out: for each slash the bottom takes the next terms too (1/x-2+3 as
 * 1/(x-2)+3), the top all the terms before it (x+3/x-2 as (x+3)/(x-2)), or both. Where she did type brackets, they stand.
 */
function bracketings(toks: readonly Tok[]): Tok[][] {
  const op = (i: number, list: string): boolean => {
    const t = toks[i]
    return t?.k === 'op' && list.includes(t.op)
  }
  /** From `i` over a bracketed group, or one token, in the direction given. */
  const step = (i: number, by: 1 | -1): number => {
    const [open, close] = by === 1 ? ['(', ')'] : [')', '(']
    if (!op(i, open!)) return i + by
    let depth = 0
    for (let j = i; j >= 0 && j < toks.length; j += by) {
      if (op(j, open!)) depth++
      else if (op(j, close!) && --depth === 0) return j + by
    }
    return by === 1 ? toks.length : -1
  }
  /** A plus or minus between two terms, not a sign in front of one. */
  const joins = (i: number, start: number): boolean => op(i, '+-') && i > start && !op(i - 1, '+-*/^(')

  const slashes = toks.flatMap((_, i) => (op(i, '/') ? [i] : []))
  if (slashes.length === 0 || slashes.length > 3) return []
  const choices = slashes.map((at): Bracketing[] => {
    let start = at
    let slashBefore = false
    while (start > 0 && !op(start - 1, '(|,')) {
      start = step(start - 1, -1) + 1
      if (op(start, '/')) slashBefore = true
    }
    let several = false
    for (let i = start; i < at; i = step(i, 1)) if (joins(i, start)) several = true
    const tops: Bracketing['top'][] = [null, ...(several && !slashBefore ? [[start, at] as [number, number]] : [])]

    const bottoms: Bracketing['bottom'][] = [null]
    // 6/(1+2x)+3: she has already said what the bottom is.
    if (!(op(at + 1, '(') && joins(step(at + 1, 1), at + 1))) {
      let terms = 0
      for (let i = step(at + 1, 1); i <= toks.length && terms <= 3; i = step(i, 1)) {
        const end = i >= toks.length || op(i, ')|,')
        if (end || joins(i, at + 1)) {
          if (terms > 0) bottoms.push([at + 1, i])
          terms++
        }
        // The next fraction keeps its own top.
        if (end || op(i, '/')) break
      }
    }
    return tops.flatMap((top) => bottoms.map((bottom) => ({ top, bottom })))
  })
  let all: Bracketing[][] = [[]]
  for (const list of choices) all = all.flatMap((before) => list.map((b) => [...before, b])).slice(0, MOST_BRACKETINGS)
  return all
    .map((each) => each.flatMap((b) => [b.top, b.bottom]).filter((b) => b !== null))
    .filter((pairs) => pairs.length > 0)
    .map((pairs) => {
      const out: Tok[] = []
      for (let i = 0; i <= toks.length; i++) {
        for (const [, close] of pairs) if (close === i) out.push({ k: 'op', op: ')', spaced: false })
        for (const [open] of pairs) if (open === i) out.push({ k: 'op', op: '(', spaced: false })
        if (i < toks.length) out.push(toks[i]!)
      }
      return out
    })
}

// ---------------------------------------------------------------------------
// Values
// ---------------------------------------------------------------------------

/**
 * A value and the size of its rounding error in units of machine precision: (x + 1)³ − x³ far from zero, or anything
 * next to a pole, has an `s` much larger than its `v`, and the comparison allows for exactly that and no more.
 */
export interface Val {
  v: number
  s: number
}

const UNDEFINED: Val = { v: Number.NaN, s: 0 }

export function evalEx(node: Ex, env: Readonly<Record<string, number>>): Val {
  const out = evalNode(node, env)
  return Number.isFinite(out.v) && Number.isFinite(out.s) ? out : UNDEFINED
}

function evalNode(node: Ex, env: Readonly<Record<string, number>>): Val {
  switch (node.t) {
    case 'num':
      return { v: node.v, s: node.v }
    case 'const': {
      const v = node.name === 'π' ? Math.PI : Math.E
      return { v, s: v }
    }
    case 'var': {
      const v = env[node.name]
      return v === undefined ? UNDEFINED : { v, s: Math.abs(v) }
    }
    case 'neg': {
      const a = evalNode(node.a, env)
      return { v: -a.v, s: a.s }
    }
    case 'add': {
      const l = evalNode(node.l, env)
      const r = evalNode(node.r, env)
      return { v: node.op === '+' ? l.v + r.v : l.v - r.v, s: Math.max(l.s, r.s) }
    }
    case 'mul': {
      const l = evalNode(node.l, env)
      const r = evalNode(node.r, env)
      if (node.op === '*') return { v: l.v * r.v, s: Math.abs(l.v) * r.s + Math.abs(r.v) * l.s }
      if (r.v === 0) return UNDEFINED
      return { v: l.v / r.v, s: l.s / Math.abs(r.v) + (Math.abs(l.v) * r.s) / (r.v * r.v) }
    }
    case 'pow':
      return evalPow(node, env)
    case 'fn':
      return evalFn(node, env)
  }
}

function evalPow(node: Extract<Ex, { t: 'pow' }>, env: Readonly<Record<string, number>>): Val {
  const a = evalNode(node.a, env)
  const b = evalNode(node.b, env)
  let v = Math.pow(a.v, b.v)
  if (a.v === 0 && b.v <= 0) return UNDEFINED
  if (a.v < 0 && !Number.isInteger(b.v)) {
    // The real root of a negative number: x^(1/3), x^(2/5). Any other power of a negative number has no real value.
    const top = oddRootPower(b.v)
    if (top === null) return UNDEFINED
    v = Math.pow(-a.v, b.v) * (top % 2 === 0 ? 1 : -1)
  }
  const relative = a.v === 0 ? 0 : (Math.abs(b.v) * a.s) / Math.abs(a.v)
  const fromExponent = a.v === 0 ? 0 : Math.abs(Math.log(Math.abs(a.v))) * b.s
  return { v, s: Math.abs(v) * Math.max(1, relative + fromExponent) }
}

/** For an exponent that is p/q with q odd, p; otherwise null. */
function oddRootPower(x: number): number | null {
  for (let q = 3; q <= 15; q += 2) {
    const p = Math.round(x * q)
    if (Math.abs(x - p / q) < 1e-13 * Math.max(1, Math.abs(x))) return p
  }
  return null
}

function evalFn(node: Extract<Ex, { t: 'fn' }>, env: Readonly<Record<string, number>>): Val {
  const a = evalNode(node.args[0]!, env)
  const x = a.v
  const by = (v: number, slope: number): Val => ({ v, s: Math.max(Math.abs(v), Math.abs(slope) * a.s) })
  switch (node.name) {
    case 'sqrt':
      return x < 0 ? UNDEFINED : by(Math.sqrt(x), x === 0 ? 0 : 0.5 / Math.sqrt(x))
    case 'cbrt':
      return by(Math.cbrt(x), x === 0 ? 0 : 1 / (3 * Math.cbrt(x) ** 2))
    case 'root': {
      const n = evalNode(node.args[1]!, env).v
      if (!Number.isInteger(n) || n < 2 || (x < 0 && n % 2 === 0)) return UNDEFINED
      const v = Math.sign(x) * Math.pow(Math.abs(x), 1 / n)
      return by(v, x === 0 ? 0 : v / (n * x))
    }
    case 'abs':
      return { v: Math.abs(x), s: a.s }
    case 'ln':
      return x <= 0 ? UNDEFINED : by(Math.log(x), 1 / x)
    case 'log': {
      const base = node.args[1] ? evalNode(node.args[1], env).v : 10
      if (x <= 0 || !(base > 0) || base === 1) return UNDEFINED
      return by(Math.log(x) / Math.log(base), 1 / (x * Math.log(base)))
    }
    case 'exp':
      return by(Math.exp(x), Math.exp(x))
    case 'sin':
      return by(Math.sin(x), 1)
    case 'cos':
      return by(Math.cos(x), 1)
    case 'tan':
      return by(Math.tan(x), 1 / Math.cos(x) ** 2)
    case 'sec':
      return by(1 / Math.cos(x), 1 / Math.cos(x) ** 2)
    case 'csc':
      return by(1 / Math.sin(x), 1 / Math.sin(x) ** 2)
    case 'cot':
      return by(Math.cos(x) / Math.sin(x), 1 / Math.sin(x) ** 2)
    case 'asin':
      return Math.abs(x) > 1 ? UNDEFINED : by(Math.asin(x), 1 / Math.sqrt(Math.max(1 - x * x, 1e-16)))
    case 'acos':
      return Math.abs(x) > 1 ? UNDEFINED : by(Math.acos(x), 1 / Math.sqrt(Math.max(1 - x * x, 1e-16)))
    case 'atan':
      return by(Math.atan(x), 1)
    case 'fact': {
      const n = Math.round(x)
      if (Math.abs(x - n) > 1e-9 || n < 0 || n > 170) return UNDEFINED
      let v = 1
      for (let k = 2; k <= n; k++) v *= k
      return { v, s: v }
    }
    case 'deg':
      return { v: (x * Math.PI) / 180, s: (a.s * Math.PI) / 180 }
  }
}

/** The value of a tree with no letters in it, or null. */
export function constant(node: Ex): number | null {
  const v = evalEx(node, {}).v
  return Number.isNaN(v) ? null : v
}

/** Whether two values are the same number, allowing for the rounding error each one carries. */
export function sameVal(a: Val, b: Val): boolean {
  return Math.abs(a.v - b.v) <= 1e-9 * Math.max(Math.abs(a.v), Math.abs(b.v)) + 1e-12 * Math.max(a.s, b.s)
}

/** Too close to a pole, or too much cancelled, for the value to say anything. */
function shaky(a: Val): boolean {
  return a.s > 1e7 * (1 + Math.abs(a.v))
}

// ---------------------------------------------------------------------------
// Where to compare
// ---------------------------------------------------------------------------

export interface SampleOptions {
  vars: readonly string[]
  sample?: Record<string, [number, number]>
  integers?: boolean
}

type Point = Record<string, number>
type Range = readonly [number, number]

const RANGES: readonly Range[] = [[-4, 4], [0.1, 9], [-30, 30], [0.01, 1], [10, 400]]
const TRIES = 48

const within = ([lo, hi]: Range, rng: () => number): number => lo + (hi - lo) * rng()

/** Points to compare at, the likeliest ranges first: a formula with a root or a log still finds enough of them. */
function* samplePoints(opts: SampleOptions): Generator<Point> {
  const rng = mulberry32(20261223)
  const free = opts.vars.some((v) => !opts.sample?.[v])
  if (opts.integers) {
    const spans = opts.vars.map((v) => opts.sample?.[v] ?? [1, 10])
    if (opts.vars.length === 1) {
      const [lo, hi] = spans[0]!
      for (let n = Math.ceil(lo); n <= hi && n < lo + 40; n++) yield { [opts.vars[0]!]: n }
      return
    }
    for (let k = 0; k < 2 * TRIES; k++) {
      yield Object.fromEntries(opts.vars.map((v, i) => [v, Math.ceil(spans[i]![0]) + Math.floor(rng() * (Math.floor(spans[i]![1]) - Math.ceil(spans[i]![0]) + 1))]))
    }
    return
  }
  for (const range of free ? RANGES : RANGES.slice(0, 2)) {
    for (let k = 0; k < TRIES; k++) yield Object.fromEntries(opts.vars.map((v) => [v, within(opts.sample?.[v] ?? range, rng)]))
  }
}

/** Far from zero on both sides. */
const FAR: readonly Range[] = [[-30, 30], [10, 400], [-400, -10]]
const FAR_EACH = 8

/**
 * Two formulas that agree on [-4, 4] are the same formula, unless one of them changes its mind further out: |x − 12| is
 * 12 − x all the way up to 12. So a match is only a match when it still holds far out, and on both sides of every corner.
 */
function* fartherPoints(nodes: readonly Ex[], opts: SampleOptions, defined: (p: Point) => boolean): Generator<Point> {
  if (opts.integers) {
    // Every whole number up to 60 for one letter: a corner cannot hide between them.
    if (opts.vars.length === 1 && !opts.sample?.[opts.vars[0]!]) for (const n of [...Array.from({ length: 50 }, (_, i) => 11 + i), 99, 100, 199, 200]) yield { [opts.vars[0]!]: n }
    return
  }
  if (opts.vars.some((v) => !opts.sample?.[v])) {
    const rng = mulberry32(400)
    for (const range of FAR) {
      for (let k = 0, good = 0; k < 3 * FAR_EACH && good < FAR_EACH; k++) {
        const point = Object.fromEntries(opts.vars.map((v) => [v, within(opts.sample?.[v] ?? range, rng)]))
        if (!defined(point)) continue
        good++
        yield point
      }
    }
  }
  yield* cornerPoints(nodes, opts)
}

/** What stands under an absolute value or a root: where it is zero, the formula can switch to another branch. */
function cornerArguments(nodes: readonly Ex[]): Ex[] {
  const found = new Map<string, Ex>()
  for (const node of nodes) {
    walk(node, (n) => {
      let inside: Ex | null = null
      if (n.t === 'fn' && (n.name === 'abs' || n.name === 'sqrt' || n.name === 'cbrt' || n.name === 'root')) inside = n.args[0]!
      else if (n.t === 'pow') {
        const power = constant(n.b)
        if (power !== null && !Number.isInteger(power)) inside = n.a
      }
      if (inside && varsOf(inside).size > 0) found.set(keyOf(inside), inside)
    })
  }
  return [...found.values()]
}

/** Points on both sides of every corner, and between each corner and the next. */
function* cornerPoints(nodes: readonly Ex[], opts: SampleOptions): Generator<Point> {
  const insides = cornerArguments(nodes)
  if (insides.length === 0) return
  const rng = mulberry32(5150)
  for (const width of [4, 9, 25]) {
    const others = Object.fromEntries(opts.vars.map((v) => [v, within(opts.sample?.[v] ?? [-width, width], rng)]))
    for (const letter of opts.vars) {
      const here = insides.filter((n) => varsOf(n).has(letter))
      const grid = gridFor(here, letter, opts)
      const corners = [...new Set(here.flatMap((n) => zeros((x) => evalEx(n, { ...others, [letter]: x }), grid)))].sort((a, b) => a - b).filter((c, i, all) => i === 0 || c - all[i - 1]! > 1e-3).slice(0, 12)
      if (corners.length === 0) continue
      const [first, last] = [corners[0]!, corners[corners.length - 1]!]
      const spots = [first - 37, first - 4.3, first - 0.7, ...corners.slice(1).flatMap((c, i) => [corners[i]! + (c - corners[i]!) * 0.31, corners[i]! + (c - corners[i]!) * 0.74]), last + 0.7, last + 4.3, last + 37]
      const span = opts.sample?.[letter]
      for (const x of spots) if (!span || (x >= span[0] && x <= span[1])) yield { ...others, [letter]: x }
    }
    if (opts.vars.length === 1) return
  }
}

// ---------------------------------------------------------------------------
// Zeros of a formula in one letter
// ---------------------------------------------------------------------------

/** Fine near zero, coarser further out, up to a million. Off the round numbers, where a zero would fall on the grid itself. */
const GRID: { all: readonly number[]; near: readonly number[] } = (() => {
  const side: number[] = []
  for (let x = 0.09; x < 6; x += 0.25) side.push(x)
  for (let x = 6.37; x < 20; x += 1) side.push(x)
  const near = [...side.map((x) => -x * 1.013), ...side].sort((a, b) => a - b)
  for (let x = 21.7; x < 100; x += 4) side.push(x)
  for (let x = 103.3; x < 1000; x += 40) side.push(x)
  for (let x = 1003.3; x < 1.2e6; x *= 1.4) side.push(x)
  return { near, all: [...side.map((x) => -x * 1.013), ...side].sort((a, b) => a - b) }
})()

/** Where to look for the zeros of these formulas in one letter. An angle is only looked for near zero: a sine never ends. */
function gridFor(nodes: readonly Ex[], letter: string, opts: SampleOptions): readonly number[] {
  const span = opts.sample?.[letter]
  if (span) return Array.from({ length: 97 }, (_, i) => span[0] + ((span[1] - span[0]) * (i === 0 || i === 96 ? i : i + 0.013 * (i % 7))) / 96)
  return nodes.some((n) => underTrig(n, letter)) ? GRID.near : GRID.all
}

function underTrig(node: Ex, letter: string): boolean {
  let found = false
  walk(node, (n) => {
    if (n.t === 'fn' && TRIG.has(n.name) && varsOf(n).has(letter)) found = true
  })
  return found
}

/** Where a formula is zero: it changes sign, or it only touches zero, as (x − 5)² does. */
function zeros(at: (x: number) => Val, grid: readonly number[]): number[] {
  const out: number[] = []
  let a: { x: number; y: number } | null = null
  let b: { x: number; y: number } | null = null
  for (const x of grid) {
    const y = at(x).v
    if (Number.isNaN(y)) {
      a = b = null
      continue
    }
    const c = { x, y }
    if (y === 0) out.push(x)
    else if (b && b.y * y < 0) {
      const root = bisect(at, b.x, x)
      if (root !== null) out.push(root)
    } else if (a && b && a.y * b.y > 0 && Math.abs(b.y) <= Math.abs(a.y) && Math.abs(b.y) <= Math.abs(y) && dips(a, b, c)) out.push(...touch(at, a.x, x, Math.sign(y)))
    a = b
    b = c
  }
  return out
}

interface Seen {
  x: number
  y: number
}

/** The parabola through three points comes down to (nearly) zero: worth a closer look. A V does too, at its corner. */
function dips(a: Seen, b: Seen, c: Seen): boolean {
  const [s, t] = [(b.y - a.y) / (b.x - a.x), (c.y - b.y) / (c.x - b.x)]
  const bend = (t - s) / (c.x - a.x)
  if (bend === 0) return false
  const x = (a.x + b.x) / 2 - s / (2 * bend)
  const low = b.y + (x - b.x) * (s + bend * (x - a.x))
  if (low * b.y <= 0 || Math.abs(low) < 0.3 * Math.abs(b.y)) return true
  // The two outer lines of a V meet at or below zero.
  return Math.abs(b.y) < 0.75 * Math.max(Math.abs(a.y), Math.abs(c.y)) && Math.abs(a.y) + Math.abs(c.y) > 0 && Math.sign(s) !== Math.sign(t)
}

/** The lowest point between two places on one side of zero: the zeros on either side of it when it dips under, itself when it only touches. */
function touch(at: (x: number) => Val, lo: number, hi: number, sign: number): number[] {
  const golden = (Math.sqrt(5) - 1) / 2
  let [a, b] = [lo, hi]
  for (let k = 0; k < 90 && b - a > 1e-15 * Math.max(1, Math.abs(a)); k++) {
    const [p, q] = [b - golden * (b - a), a + golden * (b - a)]
    const [fp, fq] = [at(p).v * sign, at(q).v * sign]
    if (Number.isNaN(fp) || Number.isNaN(fq)) return []
    const under = fp < 0 ? p : fq < 0 ? q : null
    if (under !== null) return [bisect(at, lo, under), bisect(at, under, hi)].filter((x) => x !== null)
    if (fp < fq) b = q
    else a = p
  }
  const x = (a + b) / 2
  const low = at(x)
  return Math.abs(low.v) <= 1e-13 * Math.max(low.s, at(lo).s) ? [x] : []
}

function bisect(at: (x: number) => Val, lo: number, hi: number): number | null {
  let a = lo
  let b = hi
  const sign = Math.sign(at(a).v)
  for (let k = 0; k < 80; k++) {
    const m = (a + b) / 2
    const v = at(m).v
    if (Number.isNaN(v)) return null
    if (v === 0) return m
    if (Math.sign(v) === sign) a = m
    else b = m
  }
  const x = (a + b) / 2
  const end = at(x)
  // A sign change across a pole is not a solution: there the value is large, not small.
  const size = Math.max(at(lo).s, at(hi).s)
  return !Number.isNaN(end.v) && Math.abs(end.v) <= 1e-9 * size && end.s <= 1e6 * size ? x : null
}

// ---------------------------------------------------------------------------
// Two formulas
// ---------------------------------------------------------------------------

/** How many points must agree. One letter counting 1, 2, 3 ... may only have a few. */
const ENOUGH = 14
const FEWEST = 8

/**
 * The last results of a slow function that depends on nothing but its input. Checking one problem asks for the same
 * comparison about three times: when its slips are built, when they are checked against each other, and when they are graded.
 */
class Lately<R> {
  private readonly known = new Map<string, R>()
  constructor(private readonly most: number) {}

  of(input: readonly unknown[], work: () => R): R {
    const key = JSON.stringify(input)
    let result = this.known.get(key)
    if (result === undefined) {
      result = work()
      if (this.known.size >= this.most) this.known.delete(this.known.keys().next().value!)
      this.known.set(key, result)
    }
    return result
  }
}

const comparedEx = new Lately<Compared>(400)
const comparedEquations = new Lately<ComparedEquations>(400)
const pointsFound = new Lately<{ found: Point[]; more: Generator<Point> }>(60)

export type Compared =
  /** Equal wherever both are defined. */
  | 'same'
  /** Not equal, but within about one percent everywhere: a rounded coefficient. */
  | 'near'
  | 'different'

const PERCENT = 0.01

/**
 * What a difference is measured against: the value, or its largest term when terms cancel. Within a percent the size of the
 * rounding error does as well; a tenth of a percent is asked of exponentials, where that error grows with the exponent.
 */
function sizeAt(node: Ex, value: Val, point: Point, close: number): number {
  if (close >= PERCENT) return Math.max(Math.abs(value.v), value.s)
  return Math.max(...termsOf(node).map((t) => Math.abs(evalEx(t, point).v)))
}

const usable = (a: Val): boolean => !Number.isNaN(a.v) && !shaky(a)

/**
 * Agreement far from zero. It need not be as sharp as near zero, where the two have already agreed to nine digits: the
 * other branch of an absolute value is not off by a millionth, and a ten-digit base raised to 400 may be.
 */
function agreeFar(a: Val, b: Val): boolean {
  const size = Math.max(Math.abs(a.v), Math.abs(b.v))
  // Below this a double has lost most of its digits.
  return size < 1e-200 || Math.abs(a.v - b.v) <= 1e-6 * size + 1e-9 * Math.max(a.s, b.s)
}

/** Two formulas, compared at many points where both are defined. `close` is how far apart "near" may be. */
export function compareEx(hers: Ex, answer: Ex, opts: SampleOptions, close = PERCENT): Compared {
  return comparedEx.of([hers, answer, opts, close], () => compareExNow(hers, answer, opts, close))
}

function compareExNow(hers: Ex, answer: Ex, opts: SampleOptions, close: number): Compared {
  const farFrom = (a: Val, b: Val, point: Point): boolean => Math.abs(a.v - b.v) > close * sizeAt(answer, b, point, close)
  let good = 0
  let differs = false
  let near = true
  let answerPoints = 0
  const letters = new Set([...varsOf(hers), ...varsOf(answer)])
  const fewest = letters.size === 0 ? 1 : opts.integers ? 4 : FEWEST
  const enough = letters.size === 0 ? 1 : ENOUGH
  const look = (points: Iterable<Point>): void => {
    for (const point of points) {
      const b = evalEx(answer, point)
      if (!usable(b)) continue
      answerPoints++
      const a = evalEx(hers, point)
      if (usable(a)) {
        good++
        if (!sameVal(a, b)) {
          differs = true
          if (farFrom(a, b, point)) near = false
        }
      }
      if (differs && !near) return
      // Points where only hers is undefined count against waiting for more of them, not against her.
      if (good >= enough || answerPoints >= 4 * TRIES) return
    }
  }
  look(samplePoints(opts))
  // √(x − 700) has no value at any of those, but it has one just past its corner.
  if (good < fewest && !(differs && !near) && !opts.integers) look(cornerPoints([hers, answer], opts))
  if (answerPoints === 0) throw new Error('parts: the answer has no value at any sample point; give the part a `sample`')
  if (good < fewest || (differs && !near)) return 'different'
  if (letters.size === 0) return differs ? 'near' : 'same'

  const both = (point: Point): boolean => usable(evalEx(hers, point)) && usable(evalEx(answer, point))
  for (const point of differs ? cornerPoints([hers, answer], opts) : fartherPoints([hers, answer], opts, both)) {
    const [a, b] = [evalEx(hers, point), evalEx(answer, point)]
    if (!usable(a) || !usable(b)) continue
    if (differs ? farFrom(a, b, point) : !agreeFar(a, b)) return 'different'
  }
  return differs ? 'near' : 'same'
}

/** Whether a formula has a value anywhere an ordinary student would look for one: 1/0 and √(−4) do not. */
export function hasValue(node: Ex, opts: SampleOptions): boolean {
  if (varsOf(node).size === 0) return constant(node) !== null
  const has = (points: Iterable<Point>): boolean => {
    for (const p of points) if (!Number.isNaN(evalEx(node, p).v)) return true
    return false
  }
  return has(samplePoints(opts)) || (!opts.integers && (has(cornerPoints([node], opts)) || has(fartherPoints([node], opts, () => false))))
}

// ---------------------------------------------------------------------------
// Equations
// ---------------------------------------------------------------------------

export interface Equation {
  l: Ex
  r: Ex
}

export type EquationRead = { ok: true; eq: Equation } | { ok: false; message: string }

function sidesOf(text: string, opts: ReadExprOptions): { ok: true; left: string; right: string } | { ok: false; message: string } {
  const s = plainSigns(text)
  if (s.trim() === '') return { ok: false, message: 'Type your answer first.' }
  if (/[<>≤≥≠]|!=/.test(s)) return { ok: false, message: 'Type an equation, with an equals sign.' }
  const sides = s.split('=')
  if (sides.length === 1) return { ok: false, message: 'Type the whole equation, with an equals sign and both sides.' }
  if (sides.length > 2) return { ok: false, message: 'Type one equation, with one equals sign.' }
  if (sides.some((side) => side.trim() === '')) return { ok: false, message: 'One side of the equation is empty.' }
  let left = sides[0]!
  // f(x) = 2x + 1 for an equation in x and y.
  if (opts.vars?.includes('y') && !opts.vars.includes('f') && /^\s*[fgh]\s*\(\s*[a-zθ]\s*\)\s*$/i.test(left)) left = 'y'
  return { ok: true, left, right: sides[1]! }
}

export function readEquation(text: string, opts: ReadExprOptions): EquationRead {
  const sides = sidesOf(text, opts)
  if (!sides.ok) return sides
  const l = readExpr(sides.left, opts)
  if (!l.ok) return l
  const r = readExpr(sides.right, opts)
  if (!r.ok) return r
  return { ok: true, eq: { l: l.node, r: r.node } }
}

const MOST_EQUATIONS = 60

/** Everything else her equation can honestly mean: `otherReadings` of one side, of the other, or of both. */
export function otherEquations(text: string, opts: ReadExprOptions): Equation[] {
  const sides = sidesOf(text, opts)
  const own = readEquation(text, opts)
  if (!sides.ok || !own.ok) return []
  const [left, right] = [otherReadings(sides.left, opts), otherReadings(sides.right, opts)]
  return [...right.map((r) => ({ l: own.eq.l, r })), ...left.map((l) => ({ l, r: own.eq.r })), ...left.flatMap((l) => right.map((r) => ({ l, r })))].slice(0, MOST_EQUATIONS)
}

/** `widerBottom` for an equation: every side that has letters side by side after a slash, read that way. */
export function widerEquation(text: string, opts: ReadExprOptions): Equation | null {
  const sides = sidesOf(text, opts)
  const own = readEquation(text, opts)
  if (!sides.ok || !own.ok) return null
  const [l, r] = [widerBottom(sides.left, opts), widerBottom(sides.right, opts)]
  return l || r ? { l: l ?? own.eq.l, r: r ?? own.eq.r } : null
}

const difference = (eq: Equation): Ex => ({ t: 'add', op: '-', l: eq.l, r: eq.r })

export type ComparedEquations =
  | Compared
  /** Every point found on one lies on the other, but too few were found to say that the two are the same. */
  | 'unsure'

/**
 * Two equations with the same solutions. L − R of one being a constant multiple of the other's, everywhere, settles nearly
 * every case; when it is not (y = 4/x against xy = 4), points that solve each one are found and tried in the other.
 */
export function compareEquations(hers: Equation, answer: Equation, opts: SampleOptions, close = PERCENT): ComparedEquations {
  return comparedEquations.of([hers, answer, opts, close], () => compareEquationsNow(hers, answer, opts, close))
}

function compareEquationsNow(hers: Equation, answer: Equation, opts: SampleOptions, close: number): ComparedEquations {
  const f = difference(hers)
  const g = difference(answer)
  const ratios: number[] = []
  for (const point of samplePoints(opts)) {
    const a = evalEx(f, point)
    const b = evalEx(g, point)
    // Off both curves only: on a curve the ratio is 0/0.
    if (!usable(a) || !usable(b) || Math.abs(b.v) <= 1e-5 * b.s) continue
    ratios.push(a.v / b.v)
    if (ratios.length >= ENOUGH) break
  }
  if (ratios.length >= FEWEST) {
    const first = ratios[0]!
    if (Math.abs(first) > 1e-9 && ratios.every((r) => Math.abs(r - first) <= 1e-7 * Math.abs(first)) && holdsFar(f, g, first, opts)) return 'same'
  }
  const solved = sameSolutions(hers, answer, opts)
  if (solved !== 'different') return solved
  const middle = [...ratios].sort((x, y) => x - y)[Math.floor(ratios.length / 2)]
  if (middle && ratios.length >= FEWEST && nearlySame(f, g, middle, opts, close)) return 'near'
  return 'different'
}

/** y − |x + 5| is y − (x + 5) near zero, and nothing like it at x = −9. */
function holdsFar(f: Ex, g: Ex, ratio: number, opts: SampleOptions): boolean {
  const both = (point: Point): boolean => usable(evalEx(f, point)) && usable(evalEx(g, point))
  for (const point of fartherPoints([f, g], opts, both)) {
    const [a, b] = [evalEx(f, point), evalEx(g, point)]
    if (usable(a) && usable(b) && !agreeFar(a, { v: b.v * ratio, s: b.s * Math.abs(ratio) })) return false
  }
  return true
}

/** Every term within a percent once the scale is matched: rounded coefficients. */
function nearlySame(f: Ex, g: Ex, ratio: number, opts: SampleOptions, close: number): boolean {
  let seen = 0
  const off = (point: Point): boolean | null => {
    const a = evalEx(f, point)
    const b = evalEx(g, point)
    return usable(a) && usable(b) ? Math.abs(a.v / ratio - b.v) > close * sizeAt(g, b, point, close) : null
  }
  for (const point of samplePoints(opts)) {
    const o = off(point)
    if (o === null) continue
    if (o) return false
    if (++seen >= ENOUGH) break
  }
  for (const point of cornerPoints([f, g], opts)) if (off(point)) return false
  return seen >= FEWEST
}

function sameSolutions(hers: Equation, answer: Equation, opts: SampleOptions): 'same' | 'different' | 'unsure' {
  // 0 = 0 holds at every point of any curve, and is the equation of none.
  if (varsOf(difference(hers)).size === 0) return 'different'
  // One at a time: finding a point is slow, and between two different curves the first one already settles it.
  const solves = (of: Equation, other: Ex): number | null => {
    let seen = 0
    for (const point of solutions(of, opts)) {
      const v = evalEx(other, point)
      if (Number.isNaN(v.v) || Math.abs(v.v) > 1e-7 * v.s + 1e-9) return null
      seen++
    }
    return seen
  }
  const ofHers = solves(hers, difference(answer))
  if (ofHers === null) return 'different'
  const ofAnswer = solves(answer, difference(hers))
  if (ofAnswer === null || (ofHers === 0 && ofAnswer === 0)) return 'different'
  return ofHers >= FEWEST && ofAnswer >= FEWEST ? 'same' : 'unsure'
}

/** "y = F(x)": the letter that stands alone on one side, and the formula it equals. */
function aloneLetter(eq: Equation): { letter: string; is: Ex } | null {
  if (eq.l.t === 'var' && !varsOf(eq.r).has(eq.l.name)) return { letter: eq.l.name, is: eq.r }
  if (eq.r.t === 'var' && !varsOf(eq.l).has(eq.r.name)) return { letter: eq.r.name, is: eq.l }
  return null
}

/** Numbers a curve may be centered on: the ones printed in its equation, and their halves (x² − 600x is about 300). */
function landmarks(node: Ex): number[] {
  const out = new Set<number>()
  walk(node, (n) => {
    if (n.t === 'num' && n.v !== 0) for (const v of [n.v, -n.v, n.v / 2, -n.v / 2]) out.add(v)
  })
  return [...out].slice(0, 40)
}

/** The points `pointsOn` finds, each found once: the right equation is tried against every wrong one. */
function* solutions(eq: Equation, opts: SampleOptions): Generator<Point> {
  const known = pointsFound.of([eq, opts], () => ({ found: [], more: pointsOn(eq, opts) }))
  for (let k = 0; ; k++) {
    if (k === known.found.length) {
      const next = known.more.next()
      if (next.done) return
      known.found.push(next.value)
    }
    yield known.found[k]!
  }
}

/**
 * Points that solve an equation, near zero and far from it, so that both branches of a curve are found wherever it lies.
 * With a letter alone on one side the other side gives it. Otherwise every letter but one is drawn, and that one is solved for.
 */
function* pointsOn(eq: Equation, opts: SampleOptions): Generator<Point> {
  const rng = mulberry32(8128)
  const f = difference(eq)
  const own = varsOf(f)
  const inTrig = new Set(opts.vars.filter((v) => underTrig(f, v)))
  const span = (v: string, width: number): Range => opts.sample?.[v] ?? (inTrig.has(v) ? [-Math.min(width, 20), Math.min(width, 20)] : [-width, width])
  const draw = (width: number): Point => Object.fromEntries(opts.vars.map((v) => [v, within(span(v, width), rng)]))
  const marks = landmarks(f)
  const nearMark = (width: number): Point =>
    Object.fromEntries(opts.vars.map((v) => [v, opts.sample?.[v] || inTrig.has(v) || marks.length === 0 ? within(span(v, 20), rng) : marks[Math.floor(rng() * marks.length)]! + within([-width, width], rng)]))
  const fits = (v: string, x: number): boolean => !opts.sample?.[v] || (x >= opts.sample[v]![0] && x <= opts.sample[v]![1])
  let found = 0

  const alone = aloneLetter(eq)
  if (alone) {
    const { letter, is } = alone
    const fixed = varsOf(is).size === 0
    const solve = (point: Point): Point | null => {
      const v = evalEx(is, point)
      // A power that has run out of digits (2^-200) or grown past them says nothing.
      const lost = !fixed && ((v.v === 0 && v.s === 0) || (v.v !== 0 && Math.abs(v.v) < 1e-9) || Math.abs(v.v) > 1e9)
      return usable(v) && !lost && fits(letter, v.v) ? { ...point, [letter]: v.v } : null
    }
    for (const points of [draw, nearMark]) {
      for (const width of points === draw ? [6, 20, 100] : [6, 40]) {
        for (let k = 0, good = 0; k < 40 && good < 10; k++) {
          const p = solve(points(width))
          if (!p) continue
          good++
          found++
          yield p
        }
      }
      if (found >= 2 * FEWEST) break
    }
    for (const point of cornerPoints([is], opts)) {
      const p = solve(point)
      if (p) yield p
    }
    return
  }

  const letters = opts.vars.filter((v) => own.has(v))
  if (letters.length === 0) return
  const grids = new Map(letters.map((v) => [v, gridFor([f], v, opts)]))
  const box = new Map(letters.map((v) => [v, [Infinity, -Infinity] as [number, number]]))
  function* solveAt(point: Point, k: number): Generator<Point> {
    const letter = letters[k % letters.length]!
    for (const x of zeros((t) => evalEx(f, { ...point, [letter]: t }), grids.get(letter)!)) {
      const p = { ...point, [letter]: x }
      found++
      for (const v of letters) {
        const b = box.get(v)!
        b[0] = Math.min(b[0], p[v]!)
        b[1] = Math.max(b[1], p[v]!)
      }
      yield p
    }
  }
  for (const width of [6, 20, 100]) for (let k = 0; k < 12; k++) yield* solveAt(draw(width), k)
  if (found < 2 * FEWEST) for (let k = 0; k < 60; k++) yield* solveAt(nearMark(k % 2 ? 6 : 40), k)
  // A small curve far from zero was met once or twice: look again where it is.
  if (found > 0 && found < 40) {
    for (let k = 0; k < 16; k++) {
      const point = draw(20)
      for (const v of letters) {
        const [lo, hi] = box.get(v)!
        const more = 0.3 * (hi - lo) + 0.5
        if (!opts.sample?.[v] && hi - lo < 2000) point[v] = within([lo - more, hi + more], rng)
      }
      yield* solveAt(point, k)
    }
  }
  if (found < FEWEST) for (const width of [1000, 1e5]) for (let k = 0; k < 24; k++) yield* solveAt(draw(width), k)
}

/** Whether both equations have the same terms on the same sides, in any order (or with the two sides swapped). */
export function sameArrangement(hers: Equation, answer: Equation, opts: SampleOptions): boolean {
  const sameSide = (a: Ex, b: Ex): boolean => {
    const left = termsOf(a)
    const right = termsOf(b)
    if (left.length !== right.length) return false
    for (const t of left) {
      const at = right.findIndex((u) => compareEx(t, u, opts) === 'same')
      if (at < 0) return false
      right.splice(at, 1)
    }
    return true
  }
  return (sameSide(hers.l, answer.l) && sameSide(hers.r, answer.r)) || (sameSide(hers.l, answer.r) && sameSide(hers.r, answer.l))
}

// ---------------------------------------------------------------------------
// The shape of a formula
// ---------------------------------------------------------------------------

export function varsOf(node: Ex): Set<string> {
  const out = new Set<string>()
  walk(node, (n) => {
    if (n.t === 'var') out.add(n.name)
  })
  return out
}

function children(node: Ex): Ex[] {
  switch (node.t) {
    case 'neg':
      return [node.a]
    case 'add':
    case 'mul':
      return [node.l, node.r]
    case 'pow':
      return [node.a, node.b]
    case 'fn':
      return node.args
    default:
      return []
  }
}

function walk(node: Ex, see: (n: Ex) => void): void {
  see(node)
  for (const c of children(node)) walk(c, see)
}

/** Whether she typed a decimal point anywhere in it. */
export function hasDecimal(node: Ex): boolean {
  let found = false
  walk(node, (n) => {
    if (n.t === 'num' && n.text.includes('.')) found = true
  })
  return found
}

/** One formula with other numbers in it: 500e^(-0.0301t) for 500e^(-0.03t). */
export function differsInNumbers(a: Ex, b: Ex): boolean {
  if (a.t !== b.t) return false
  if (a.t === 'num') return true
  const own = (n: Ex) => (n.t === 'const' || n.t === 'var' || n.t === 'fn' ? n.name : n.t === 'add' || n.t === 'mul' ? n.op : '')
  const [x, y] = [children(a), children(b)]
  return own(a) === own(b) && x.length === y.length && x.every((c, i) => differsInNumbers(c, y[i]!))
}

/** Every number she typed, as she typed it. */
export function numbersOf(node: Ex): string[] {
  const out: string[] = []
  walk(node, (n) => {
    if (n.t === 'num') out.push(n.text)
  })
  return out
}

/** The terms of a sum, each with its own sign. */
export function termsOf(node: Ex): Ex[] {
  if (node.t === 'add') {
    const right = termsOf(node.r)
    return [...termsOf(node.l), ...(node.op === '-' ? right.map((a): Ex => ({ t: 'neg', a })) : right)]
  }
  if (node.t === 'neg' && node.a.t === 'add') return termsOf(node.a).map((a): Ex => ({ t: 'neg', a }))
  return [node]
}

interface Factor {
  node: Ex
  /** Its whole-number power, negative on the bottom. */
  power: number
}

/** The factors of one term, with signs dropped. */
function factorsOf(node: Ex, power = 1): Factor[] {
  if (node.t === 'neg') return factorsOf(node.a, power)
  if (node.t === 'mul') return [...factorsOf(node.l, power), ...factorsOf(node.r, node.op === '/' ? -power : power)]
  if (node.t === 'pow') {
    const n = constant(node.b)
    if (n !== null && Number.isInteger(n) && node.a.t !== 'num') return factorsOf(node.a, power * n)
  }
  return [{ node, power }]
}

function keyOf(node: Ex): string {
  switch (node.t) {
    case 'num':
      return String(node.v)
    case 'const':
    case 'var':
      return node.name
    case 'neg':
      return `-${keyOf(node.a)}`
    case 'add':
      return `(${termsOf(node).map(keyOf).sort().join('+')})`
    case 'mul':
      return `[${factorsOf(node).map((f) => `${keyOf(f.node)}^${f.power}`).sort().join('*')}]`
    case 'pow':
      return `${keyOf(node.a)}^${keyOf(node.b)}`
    case 'fn':
      return `${node.name}<${node.args.map(keyOf).join(',')}>`
  }
}

const isSum = (node: Ex): boolean => node.t === 'add' || (node.t === 'neg' && isSum(node.a))

/** What a term is a multiple of: x², xy, √3. Two terms of one sum with the same key could be combined. */
function termKey(node: Ex): string {
  const powers = new Map<string, number>()
  for (const f of factorsOf(node)) {
    if (f.node.t === 'num') continue
    const key = keyOf(f.node)
    powers.set(key, (powers.get(key) ?? 0) + f.power)
  }
  return [...powers].filter(([, p]) => p !== 0).map(([k, p]) => `${k}^${p}`).sort().join('*')
}

export type ShapeIssue = 'like terms' | 'arithmetic' | 'product left' | 'repeated factor' | 'not a product' | 'factor further' | 'cancel'

/** Like terms side by side, arithmetic not done, x·x. */
function untidy(node: Ex): ShapeIssue | null {
  let issue: ShapeIssue | null = null
  const check = (n: Ex): void => {
    if (issue) return
    const terms = termsOf(n)
    if (terms.length > 1) {
      const keys = terms.map(termKey)
      if (new Set(keys).size < keys.length) issue = 'like terms'
      for (const t of terms) check(t)
      return
    }
    const factors = factorsOf(n)
    const numbers = factors.filter((f) => f.node.t === 'num')
    const top = numbers.filter((f) => f.power > 0).map((f) => (f.node as { v: number }).v)
    const bottom = numbers.filter((f) => f.power < 0).map((f) => (f.node as { v: number }).v)
    if (top.length > 1 || bottom.length > 1) issue = 'arithmetic'
    else if (top.length === 1 && bottom.length === 1 && Number.isInteger(top[0]!) && Number.isInteger(bottom[0]!) && gcdOf(top[0]!, bottom[0]!) > 1) issue = 'arithmetic'
    else if (factors.some((f) => f.node.t === 'pow' && f.node.a.t === 'num' && f.node.b.t === 'num')) issue = 'arithmetic'
    const letters = factors.filter((f) => f.node.t === 'var').map((f) => (f.node as { name: string }).name)
    if (!issue && new Set(letters).size < letters.length) issue = 'repeated factor'
    for (const f of factors) {
      if (f.node.t === 'add') check(f.node)
      else if (f.node.t === 'fn') f.node.args.forEach(check)
      else if (f.node.t === 'pow') children(f.node).forEach(check)
    }
  }
  check(node)
  return issue
}

function gcdOf(a: number, b: number): number {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y) [x, y] = [y, x % y]
  return x
}

/** A sum still multiplied by something, or raised to a power. */
function unexpanded(node: Ex): boolean {
  return termsOf(node).some((t) => {
    const top = factorsOf(t).filter((f) => f.power > 0)
    return top.some((f) => isSum(f.node)) && (top.length > 1 || top.some((f) => f.power > 1) || t.t === 'neg')
  })
}

/** How many factors with a letter in them, counting (x − 1)² twice. */
function factorCount(node: Ex): number {
  return factorsOf(node).reduce((n, f) => n + (varsOf(f.node).size > 0 ? Math.abs(f.power) : 0), 0)
}

/** A factor every one of whose terms still shares a whole number: 2x + 4. */
function sharesNumber(node: Ex): boolean {
  return factorsOf(node).some((f) => {
    if (!isSum(f.node)) return false
    const sizes = termsOf(f.node).map((t) => {
      const nums = factorsOf(t).filter((x) => x.node.t === 'num')
      if (nums.length === 0) return 1
      return nums.length === 1 && nums[0]!.power === 1 ? (nums[0]!.node as { v: number }).v : 1
    })
    return sizes.every(Number.isInteger) && sizes.reduce(gcdOf) > 1
  })
}

/** A letter on the bottom of a fraction. */
function dividesByLetters(node: Ex): boolean {
  let found = false
  walk(node, (n) => {
    if (n.t === 'mul' && n.op === '/' && varsOf(n.r).size > 0) found = true
  })
  return found
}

/** Only numbers, letters, + − · and whole powers: something a student could factor and cancel. */
function isPolynomial(node: Ex): boolean {
  switch (node.t) {
    case 'num':
    case 'const':
    case 'var':
      return true
    case 'neg':
      return isPolynomial(node.a)
    case 'add':
      return isPolynomial(node.l) && isPolynomial(node.r)
    case 'mul':
      return isPolynomial(node.l) && isPolynomial(node.r) && (node.op === '*' || varsOf(node.r).size === 0)
    case 'pow': {
      const n = constant(node.b)
      return isPolynomial(node.a) && n !== null && Number.isInteger(n) && n >= 0
    }
    case 'fn':
      return false
  }
}

/** Polynomials and roots, with fractions of them: no sine, no logarithm, no letter in an exponent. */
function isAlgebraic(node: Ex): boolean {
  let ok = true
  walk(node, (n) => {
    if (n.t === 'fn' && n.name !== 'sqrt' && n.name !== 'cbrt' && n.name !== 'root' && n.name !== 'abs') ok = false
    if (n.t === 'pow' && varsOf(n.b).size > 0) ok = false
  })
  return ok
}

/** Everything with a letter in it that she divides by, as far as it is a polynomial. */
function bottomsOf(node: Ex): Ex[] {
  const out: Ex[] = []
  walk(node, (n) => {
    if (n.t === 'mul' && n.op === '/') out.push(n.r)
    else if (n.t === 'pow' && (constant(n.b) ?? 0) < 0) out.push(n.a)
  })
  return out.filter((d) => varsOf(d).size > 0 && isPolynomial(d))
}

/** The whole number that every term of a polynomial shares: 2 for 2x + 6. */
function contentOf(node: Ex): number {
  switch (node.t) {
    case 'num':
      return Number.isInteger(node.v) ? Math.abs(node.v) : 1
    case 'neg':
      return contentOf(node.a)
    case 'add':
      return gcdOf(contentOf(node.l), contentOf(node.r))
    case 'mul':
      return node.op === '*' ? contentOf(node.l) * contentOf(node.r) : 1
    case 'pow': {
      const n = constant(node.b)
      const c = contentOf(node.a)
      return n !== null && Number.isInteger(n) && n > 0 && n < 12 && c < 1000 ? c ** n : 1
    }
    default:
      return 1
  }
}

/** One fraction as the polynomials on top and on the bottom of it, or null when it is a sum or holds anything else. */
function oneQuotient(node: Ex): { top: Ex[]; bottom: Ex[] } | null {
  if (termsOf(node).length > 1) return null
  const side = (up: boolean): Ex[] => factorsOf(node).filter((f) => (up ? f.power > 0 : f.power < 0)).map((f): Ex => ({ t: 'pow', a: f.node, b: { t: 'num', v: Math.abs(f.power), text: '' } }))
  const [top, bottom] = [side(true), side(false)]
  return bottom.length > 0 && [...top, ...bottom].every(isPolynomial) ? { top, bottom } : null
}

/** The degree of a product of polynomials in all its letters together, from how fast it grows. */
function degreeOf(factors: readonly Ex[], vars: readonly string[]): number {
  const size = (t: number) => factors.reduce((p, f) => p * Math.abs(evalEx(f, Object.fromEntries(vars.map((v, i) => [v, t * (1 + 0.37 * i)]))).v), 1)
  return Math.round(Math.log2(size(2e5) / size(1e5)))
}

/**
 * Something on the bottom still cancels. Where her bottom is zero and the value still stays finite, that factor stands on
 * top too: (x² + 4x + 3)/(x² − x − 2) at x = −1. The right answer, when there is one to compare with, also shows
 * a common factor that is never zero (x² + 1), by its lower degree.
 */
function stillCancels(node: Ex, answer: Ex | null): boolean {
  const vars = [...varsOf(node)]
  const algebraic = isAlgebraic(node)
  const opts: SampleOptions = { vars }
  const others = Object.fromEntries(vars.map((v, i) => [v, 1.618 + 0.713 * i]))
  for (const bottom of bottomsOf(node)) {
    for (const letter of varsOf(bottom)) {
      for (const z of zeros((x) => evalEx(bottom, { ...others, [letter]: x }), gridFor([bottom], letter, opts))) {
        const staysFinite = (of: Ex): boolean => {
          const size = (gap: number) => Math.max(...[-gap, gap].map((d) => Math.abs(evalEx(of, { ...others, [letter]: z + d }).v)))
          // Next to a pole the value grows a hundredfold from one gap to the other.
          const [close, far] = [size(1e-4), size(1e-2)]
          return Number.isFinite(close) && Number.isFinite(far) && close <= 10 * far + 1e-6
        }
        const point = { ...others, [letter]: z }
        // sin(x)/x stays finite at 0 and is finished all the same: the right answer has that x on its own bottom.
        const answerHasIt = answer !== null && bottomsOf(answer).some((d) => {
          const beside = Math.max(...[-1, 1].map((step) => Math.abs(evalEx(d, { ...point, [letter]: z + step }).v)))
          return Math.abs(evalEx(d, point).v) <= 1e-9 * beside
        })
        if ((algebraic && staysFinite(node)) || (answer && !answerHasIt && staysFinite(answer))) return true
      }
    }
  }
  const hers = oneQuotient(node)
  if (!hers) return false
  const shared = (side: readonly Ex[]) => side.reduce((c, f) => c * contentOf(f), 1)
  if (gcdOf(shared(hers.top), shared(hers.bottom)) > 1) return true
  const right = answer && oneQuotient(answer)
  return Boolean(right) && degreeOf(hers.bottom, vars) > degreeOf(right!.bottom, vars)
}

/**
 * What is left to do for the form a part asks for, or null. `answer` is held to the same test first: an issue the
 * right answer has too is not one.
 */
export function shapeIssue(hers: Ex, answer: Ex, form: 'expanded' | 'factored' | 'simplified'): ShapeIssue | null {
  // The lesson's own answer, typed as it stands, is always finished.
  if (keyOf(hers) === keyOf(answer)) return null
  if (form === 'factored') {
    if (isSum(hers) && !isSum(answer)) return 'not a product'
    if (factorCount(hers) < factorCount(answer)) return 'factor further'
    if (sharesNumber(hers) && !sharesNumber(answer)) return 'factor further'
    return null
  }
  if (form === 'expanded' && unexpanded(hers) && !unexpanded(answer)) return 'product left'
  if (form === 'simplified' && dividesByLetters(hers) && !dividesByLetters(answer)) return 'cancel'
  const issue = untidy(hers)
  if (issue && untidy(answer) !== issue) return issue
  return form === 'simplified' && stillCancels(hers, answer) && !stillCancels(answer, null) ? 'cancel' : null
}

/** The same for the right answer itself, with nothing to compare it to: the gate asks whether a lesson's answer is finished. */
export function ownShapeIssue(node: Ex, form: 'expanded' | 'factored' | 'simplified'): ShapeIssue | null {
  if (form === 'factored') return sharesNumber(node) ? 'factor further' : null
  if (form === 'expanded' && unexpanded(node)) return 'product left'
  return untidy(node) ?? (form === 'simplified' && stillCancels(node, null) ? 'cancel' : null)
}

// ---------------------------------------------------------------------------
// KaTeX
// ---------------------------------------------------------------------------

/** How tightly a tree holds together: a sum 1, a product 2, a sign 2, a power 3, one symbol 4. */
function hold(node: Ex): number {
  switch (node.t) {
    case 'add':
      return 1
    case 'neg':
      return 1
    case 'mul':
      return node.op === '/' ? 4 : 2
    case 'pow':
      return 3
    default:
      return 4
  }
}

const bracket = (s: string): string => `\\left(${s}\\right)`
const wrap = (node: Ex, least: number): string => (hold(node) < least ? bracket(exprTex(node)) : exprTex(node))
const LETTER_TEX: Record<string, string> = { θ: '\\theta ', α: '\\alpha ', β: '\\beta ', γ: '\\gamma ', φ: '\\phi ', ω: '\\omega ', λ: '\\lambda ', Δ: '\\Delta ' }

function varTex(name: string): string {
  const [letter, index] = name.split('_') as [string, string?]
  const base = LETTER_TEX[letter] ?? letter
  return index === undefined ? base : `${base.trim()}_{${index}}`
}

/** Whether two factors side by side would read as a different number: 2·3, and 2·(1/3), which looks like a mixed number. */
function needsDot(l: Ex, right: string, r: Ex): boolean {
  if (/^[\d.]/.test(right)) return true
  const last = l.t === 'mul' && l.op === '*' ? l.r : l
  return last.t === 'num' && r.t === 'mul' && r.op === '/' && constant(r) !== null
}

export function exprTex(node: Ex): string {
  switch (node.t) {
    case 'num':
      return node.text
    case 'const':
      return node.name === 'π' ? '\\pi ' : 'e'
    case 'var':
      return varTex(node.name)
    case 'neg':
      return `-${wrap(node.a, 2)}`
    case 'add': {
      const right = node.op === '-' || node.r.t === 'neg' ? wrap(node.r, 2) : exprTex(node.r)
      return `${exprTex(node.l)}${node.op}${right}`
    }
    case 'mul': {
      if (node.op === '/') {
        // -7/3 reads as −(7/3), the sign in front of the fraction.
        if (node.l.t === 'neg') return `-\\frac{${exprTex(node.l.a)}}{${exprTex(node.r)}}`
        return `\\frac{${exprTex(node.l)}}{${exprTex(node.r)}}`
      }
      const right = node.r.t === 'neg' ? bracket(exprTex(node.r)) : wrap(node.r, 2)
      return `${node.l.t === 'neg' ? exprTex(node.l) : wrap(node.l, 2)}${needsDot(node.l, right, node.r) ? '\\cdot ' : ''}${right}`
    }
    case 'pow': {
      const up = exprTex(node.b)
      // sin²x, with the power on the name.
      if (node.a.t === 'fn' && TRIG.has(node.a.name)) return `\\${node.a.name}^{${up}}${argument(node.a.args[0]!)}`
      const alone = hold(node.a) === 4 && node.a.t !== 'mul' && (node.a.t !== 'fn' || node.a.name === 'abs')
      return `${alone ? exprTex(node.a) : bracket(exprTex(node.a))}^{${up}}`
    }
    case 'fn':
      return fnTex(node)
  }
}

function argument(node: Ex): string {
  return node.t === 'var' || node.t === 'const' ? ` ${exprTex(node)}` : bracket(exprTex(node))
}

function fnTex(node: Extract<Ex, { t: 'fn' }>): string {
  const a = node.args[0]!
  switch (node.name) {
    case 'sqrt':
      return `\\sqrt{${exprTex(a)}}`
    case 'cbrt':
      return `\\sqrt[3]{${exprTex(a)}}`
    case 'root':
      return `\\sqrt[${exprTex(node.args[1]!)}]{${exprTex(a)}}`
    case 'abs':
      return `\\left|${exprTex(a)}\\right|`
    case 'fact':
      return `${wrap(a, 4)}!`
    case 'deg':
      return `${wrap(a, 4)}^{\\circ}`
    case 'exp':
      return `e^{${exprTex(a)}}`
    case 'asin':
    case 'acos':
    case 'atan':
      return `\\${node.name.slice(1)}^{-1}${argument(a)}`
    case 'log':
      return node.args[1] ? `\\log_{${exprTex(node.args[1])}}${argument(a)}` : `\\log ${argument(a)}`
    default:
      return `\\${node.name}${argument(a)}`
  }
}
