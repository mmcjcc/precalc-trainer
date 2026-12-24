/**
 * Do two choices say the same thing in two ways? 0.5 and 1/2, 2√3 and √12, 2x + 6 and 2(x + 3), x > 3 and 3 < x. A question
 * with two such choices has two right answers, or one wrong answer twice. The template kit (math/kit.ts) drops them and the
 * checker (checkItem.ts) refuses them. What cannot be read as a formula is compared as text.
 */
import { parseRich, richToPlain, sameTextKey } from './rich'
import type { Rich } from './types'

type Env = Readonly<Record<string, number>>
type Calc = (env: Env) => number

const SUPERS = '⁰¹²³⁴⁵⁶⁷⁸⁹'
const SUPER_LETTERS: Readonly<Record<string, string>> = { ⁿ: 'n', ᵗ: 't', ˣ: 'x' }
const FUNCTIONS: Readonly<Record<string, (v: number) => number>> = { sin: Math.sin, cos: Math.cos, tan: Math.tan, ln: Math.log, log: Math.log10 }

const root = (v: number, n: number) => (v < 0 && n % 2 === 1 ? -((-v) ** (1 / n)) : v ** (1 / n))

/** A formula in the plain form of rich.ts, as a function of its letters. Throws on anything it does not know. */
class Reader {
  private at = 0
  readonly letters = new Set<string>()

  constructor(private readonly text: string) {}

  all(): Calc {
    const calc = this.sum()
    if (this.at < this.text.length) throw new Error('more follows')
    return calc
  }

  private skip(): void {
    while (this.text[this.at] === ' ') this.at += 1
  }

  private take(...options: string[]): string | null {
    this.skip()
    const hit = options.find((o) => this.text.startsWith(o, this.at))
    if (hit) this.at += hit.length
    return hit ?? null
  }

  private sum(): Calc {
    let left = this.product()
    for (let op = this.take('+', '−'); op; op = this.take('+', '−')) {
      const [a, b, minus] = [left, this.product(), op === '−']
      left = (e) => (minus ? a(e) - b(e) : a(e) + b(e))
    }
    return left
  }

  private product(): Calc {
    let left = this.signed()
    for (let op = this.take('·', '×', '÷', '/', ':'); op; op = this.take('·', '×', '÷', '/', ':')) {
      const [a, b, times] = [left, this.signed(), op === '·' || op === '×']
      left = (e) => (times ? a(e) * b(e) : a(e) / b(e))
    }
    return left
  }

  private signed(): Calc {
    if (this.take('−')) {
      const inside = this.signed()
      return (e) => -inside(e)
    }
    return this.run()
  }

  /** Factors side by side: 2x, 3(x + 1), 5√3. */
  private run(): Calc {
    let left = this.power()
    for (this.skip(); this.at < this.text.length && !/[+−·×÷/:)|=]/.test(this.text[this.at]!); this.skip()) {
      const [a, b] = [left, this.power()]
      left = (e) => a(e) * b(e)
    }
    return left
  }

  private power(): Calc {
    const base = this.atom()
    const exponent = this.exponent()
    return exponent ? (e) => base(e) ** exponent(e) : base
  }

  private exponent(): Calc | null {
    if (this.take('^')) return this.take('−') ? this.negative(this.atom()) : this.atom()
    const minus = this.text[this.at] === '⁻'
    if (minus) this.at += 1
    const letter = SUPER_LETTERS[this.text[this.at] ?? '']
    if (letter) {
      this.at += 1
      const v = this.letter(letter)
      return minus ? this.negative(v) : v
    }
    let digits = ''
    while (this.at < this.text.length && SUPERS.includes(this.text[this.at]!)) digits += SUPERS.indexOf(this.text[this.at++]!)
    if (!digits) {
      if (minus) throw new Error('an exponent')
      return null
    }
    const n = minus ? -Number(digits) : Number(digits)
    return () => n
  }

  private negative(calc: Calc): Calc {
    return (e) => -calc(e)
  }

  private letter(name: string): Calc {
    this.letters.add(name)
    return (e) => e[name]!
  }

  private atom(): Calc {
    this.skip()
    const rest = this.text.slice(this.at)
    const mixed = /^(\d+) (\d+)\/(\d+)/.exec(rest)
    if (mixed) {
      this.at += mixed[0].length
      const v = Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3])
      return () => v
    }
    const number = /^(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|^\.\d+/.exec(rest)?.[0]
    if (number) {
      this.at += number.length
      let v = Number(number.replace(/,/g, ''))
      if (this.text[this.at] === '%') {
        this.at += 1
        v /= 100
      } else if (this.text[this.at] === '°') this.at += 1
      return () => v
    }
    const name = /^(?:sin|cos|tan|log|ln)(?![₀-₉⁻⁰-⁹²³¹])/.exec(rest)?.[0]
    if (name) {
      this.at += name.length
      const [f, inside] = [FUNCTIONS[name]!, this.power()]
      return (e) => f(inside(e))
    }
    const index = /^([³-⁹]?)√|^∛/u.exec(rest)
    if (index) {
      this.at += index[0].length
      const n = index[0] === '∛' ? 3 : index[1] ? SUPERS.indexOf(index[1]) : 2
      const inside = this.atom()
      return (e) => root(inside(e), n)
    }
    if (this.take('(')) return this.closed(')')
    if (this.take('|')) {
      const inside = this.closed('|')
      return (e) => Math.abs(inside(e))
    }
    if (this.take('π')) return () => Math.PI
    // A letter with an index (x₁) is a name of its own, and no choice needs it compared.
    if (/^[a-zA-Zθ](?![₀-₉])/.test(rest)) {
      this.at += 1
      return this.letter(rest[0]!)
    }
    throw new Error(`"${rest}"`)
  }

  private closed(end: string): Calc {
    const inside = this.sum()
    if (!this.take(end)) throw new Error(`no ${end}`)
    return inside
  }
}

/** Points to compare two formulas at: nothing round, both signs. */
const POINTS = [0.7312, 1.9173, 2.6458, 0.2887, 3.3166, -1.4422, -0.6093, -2.8391, 1.2247]
const envAt = (k: number): Env =>
  Object.fromEntries([...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZθ'].map((c, i) => [c, POINTS[(k + i * 5) % POINTS.length]! * (1 + ((i * 7) % 11) / 97)]))
/** The last few have every letter positive, for roots and letters in an exponent. */
const ENVS: readonly Env[] = [
  ...POINTS.map((_, k) => envAt(k)),
  ...[0, 2, 4, 6].map((k) => Object.fromEntries(Object.entries(envAt(k)).map(([c, v]) => [c, Math.abs(v)]))),
]

const near = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1e-6, Math.abs(a), Math.abs(b))

interface Statement {
  /** '' for an expression. `>` and `≥` are turned round, so only = ≠ < ≤ are left. */
  op: string
  /** The expression, or the left side minus the right side. */
  calc: Calc
}

const statements = new Map<string, Statement | null>()

function statement(plain: string): Statement | null {
  const known = statements.get(plain)
  if (known !== undefined) return known
  let out: Statement | null = null
  try {
    const sides = plain.split(/([=≠<>≤≥])/)
    if (sides.length === 1) out = { op: '', calc: new Reader(plain).all() }
    else if (sides.length === 3) {
      const [left, right] = [new Reader(sides[0]!.trim()).all(), new Reader(sides[2]!.trim()).all()]
      const turned = sides[1] === '>' || sides[1] === '≥'
      const op = turned ? (sides[1] === '>' ? '<' : '≤') : sides[1]!
      out = { op, calc: turned ? (e) => right(e) - left(e) : (e) => left(e) - right(e) }
    }
  } catch {
    out = null
  }
  if (statements.size > 5000) statements.clear()
  statements.set(plain, out)
  return out
}

function sameStatement(a: string, b: string): boolean {
  const [p, q] = [statement(a), statement(b)]
  if (!p || !q || p.op !== q.op) return false
  const pairs = ENVS.map((e) => [p.calc(e), q.calc(e)] as const)
  // Compared where both have a value: x^(1/3) has none here for a negative x, and (x² − 1)/(x − 1) none at 1.
  const both = pairs.filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y))
  if (both.length < 4) return false
  if (p.op === '') return both.every(([x, y]) => near(x, y))
  // The same equation is a multiple of the other one; an inequality keeps its direction only for a positive multiple.
  const k = both[0]![1] / both[0]![0]
  if (!Number.isFinite(k) || k === 0 || (k < 0 && p.op !== '=' && p.op !== '≠')) return false
  return both.every(([x, y]) => near(x * k, y))
}

/** Every number in a text in one form: 1/2, 0.5, .50 and 50% are alike, and so are 1,200 and 1200.00. */
function numbersAlike(plain: string): string {
  return plain
    .replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
    .replace(/\((\d+\/\d+)\)/g, '$1')
    .replace(/(\d+) (\d+)\/(\d+)/g, (_all, whole: string, top: string, bottom: string) => `${Number(whole) * Number(bottom) + Number(top)}/${bottom}`)
    .replace(/(\d+(?:\.\d+)?|\.\d+)(?:\/(\d+(?:\.\d+)?))?(%?)/g, (_all, top: string, bottom: string | undefined, percent: string) => {
      const v = Number(top) / Number(bottom ?? 1) / (percent ? 100 : 1)
      return Number.isFinite(v) ? `#${Number(v.toPrecision(12))}#` : _all
    })
}

/** Words outside the formulas, other than "and" and "or". */
const hasWords = (rich: Rich) => parseRich(rich).parts.some((p) => p.kind === 'text' && /\p{L}/u.test(p.text.replace(/\b(?:and|or)\b/g, '')))

export function sameChoice(a: Rich, b: Rich): boolean {
  const [ka, kb] = [sameTextKey(a), sameTextKey(b)]
  if (ka === kb) return true
  if (!/\d/.test(ka + kb) && (hasWords(a) || hasWords(b))) return false
  if (/\d/.test(ka) && numbersAlike(ka) === numbersAlike(kb)) return true
  if (hasWords(a) || hasWords(b)) return false
  const plain = (r: Rich) => richToPlain(r).replace(/[-–]/g, '−').replace(/^−?\$/, (m) => m.replace('$', '')).trim()
  const split = (r: Rich) => plain(r).split(/\s*\b(and|or)\b\s*/)
  const [pa, pb] = [split(a), split(b)]
  if (pa.length !== pb.length || pa.some((p, i) => i % 2 === 1 && p !== pb[i])) return false
  const left = pb.filter((_, i) => i % 2 === 0)
  // "x = 2 or x = 5" in either order.
  return pa
    .filter((_, i) => i % 2 === 0)
    .every((p) => {
      const hit = left.findIndex((q) => sameStatement(p, q))
      if (hit >= 0) left.splice(hit, 1)
      return hit >= 0
    })
}
