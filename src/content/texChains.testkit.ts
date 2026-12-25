/**
 * Test helper: reads the TeX of a worked line as numbers, so that "a = b = c" can be checked side by side.
 * It knows what the worked lines use: fractions, roots, powers, degrees, π, the six trig functions and their inverses,
 * logs, products written next to each other. Anything else makes it give up on that side (null), never guess.
 */

export type TexEnv = Readonly<Record<string, number>>

type Token = { kind: 'num' | 'name' | 'cmd' | 'sym'; text: string }

function tokens(tex: string): Token[] | null {
  const out: Token[] = []
  let s = tex
    .replace(/\\left|\\right|\\!|\\,|\\;|\\:|\\ |\\quad/g, ' ')
    .replace(/\\dfrac|\\tfrac/g, '\\frac')
    .replace(/[−–]/g, '-')
    .replace(/\{,\}/g, '')
  s = s.replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
  while (s) {
    const m = /^\s+/.exec(s) ?? /^\d+(?:\.\d+)?|^\.\d+/.exec(s) ?? /^\\[A-Za-z]+/.exec(s) ?? /^[A-Za-zθπ]/.exec(s) ?? /^[-+*/^_(){}[\]|·×÷,]/.exec(s)
    if (!m) return null
    const t = m[0]
    s = s.slice(t.length)
    if (!t.trim()) continue
    if (/^[\d.]/.test(t)) out.push({ kind: 'num', text: t })
    else if (t.startsWith('\\')) out.push({ kind: 'cmd', text: t })
    else if (/^[A-Za-zθπ]$/.test(t)) out.push({ kind: 'name', text: t })
    else out.push({ kind: 'sym', text: t })
  }
  return out
}

const FNS: Record<string, (x: number) => number> = {
  '\\sin': Math.sin,
  '\\cos': Math.cos,
  '\\tan': Math.tan,
  '\\csc': (x) => 1 / Math.sin(x),
  '\\sec': (x) => 1 / Math.cos(x),
  '\\cot': (x) => 1 / Math.tan(x),
  '\\arcsin': Math.asin,
  '\\arccos': Math.acos,
  '\\arctan': Math.atan,
  '\\ln': Math.log,
}
const INVERSE: Record<string, (x: number) => number> = { '\\sin': Math.asin, '\\cos': Math.acos, '\\tan': Math.atan }

class Reader {
  private i = 0
  constructor(
    private readonly t: Token[],
    private readonly env: TexEnv,
  ) {}

  all(): number | null {
    const v = this.sum()
    return this.i === this.t.length ? v : null
  }
  private peek(): Token | undefined {
    return this.t[this.i]
  }
  private take(text: string): boolean {
    if (this.peek()?.text !== text) return false
    this.i++
    return true
  }
  private must(text: string): void {
    if (!this.take(text)) throw new Error(`expected ${text}`)
  }
  private sum(): number {
    let v = 0
    let first = true
    for (;;) {
      let sign = 1
      if (this.take('+')) sign = 1
      else if (this.take('-')) sign = -1
      else if (!first) return v
      v += sign * this.product()
      first = false
    }
  }
  private product(): number {
    let v = this.power()
    for (;;) {
      const p = this.peek()
      if (!p) return v
      if (['·', '×', '*', '\\cdot', '\\times'].includes(p.text)) {
        this.i++
        const neg = this.take('-') ? -1 : 1
        v *= neg * this.power()
      } else if (['/', '÷', '\\div'].includes(p.text)) {
        this.i++
        const neg = this.take('-') ? -1 : 1
        v /= neg * this.power()
      } else if (p.kind === 'num' || p.kind === 'name' || p.kind === 'cmd' || p.text === '(' || p.text === '[' || p.text === '{') {
        v *= this.power()
      } else return v
    }
  }
  private group(open: string, close: string): number {
    this.must(open)
    const v = this.sum()
    this.must(close)
    return v
  }
  /** What stands under a function name without parentheses: 2θ, 45°, θ/2 as a fraction, x. */
  private argument(): number {
    const p = this.peek()
    if (!p) throw new Error('no argument')
    if (p.text === '(') return this.powered(this.group('(', ')'))
    let v = this.power()
    while (this.peek()?.kind === 'name' || this.peek()?.text === '\\theta' || this.peek()?.text === '\\pi') v *= this.power()
    return v
  }
  private power(): number {
    const p = this.peek()
    if (!p) throw new Error('nothing to read')
    if (p.kind === 'cmd' && p.text === '\\log') {
      this.i++
      let base = 10
      if (this.take('_')) base = this.peek()?.text === '{' ? this.group('{', '}') : this.power()
      return Math.log(this.argument()) / Math.log(base)
    }
    if (p.kind === 'cmd' && FNS[p.text]) {
      this.i++
      let fn = FNS[p.text]!
      let exponent = 1
      if (this.take('^')) {
        exponent = this.peek()?.text === '{' ? this.group('{', '}') : this.power()
        if (exponent === -1 && INVERSE[p.text]) {
          fn = INVERSE[p.text]!
          exponent = 1
        }
      }
      return fn(this.argument()) ** exponent
    }
    return this.powered(this.atom())
  }
  private powered(v: number): number {
    while (this.take('^')) {
      if (this.take('\\circ')) v *= Math.PI / 180
      else if (this.peek()?.text === '{' && this.t[this.i + 1]?.text === '\\circ') {
        this.i += 2
        this.must('}')
        v *= Math.PI / 180
      } else v **= this.peek()?.text === '{' ? this.group('{', '}') : this.atom()
    }
    return v
  }
  private atom(): number {
    const p = this.peek()!
    if (p.kind === 'num') {
      this.i++
      return Number(p.text)
    }
    if (p.text === '(') return this.group('(', ')')
    if (p.text === '[') return this.group('[', ']')
    if (p.text === '{') return this.group('{', '}')
    if (p.text === '\\pi' || p.text === 'π') {
      this.i++
      return Math.PI
    }
    if (p.text === '\\frac') {
      this.i++
      const top = this.group('{', '}')
      return top / this.group('{', '}')
    }
    if (p.text === '\\sqrt') {
      this.i++
      const index = this.peek()?.text === '[' ? this.group('[', ']') : 2
      const inside = this.group('{', '}')
      return index % 2 === 1 ? Math.sign(inside) * Math.abs(inside) ** (1 / index) : inside ** (1 / index)
    }
    const name = p.text === '\\theta' ? 'θ' : p.text
    if (name in this.env) {
      this.i++
      return this.env[name]!
    }
    throw new Error(`unknown ${p.text}`)
  }
}

/** One side as a number, or null when it holds something this helper does not read (a letter without a value, words). */
export function texNumber(tex: string, env: TexEnv = {}): number | null {
  const t = tokens(tex)
  if (!t || t.length === 0) return null
  try {
    const v = new Reader(t, env).all()
    return v === null || Number.isNaN(v) ? null : v
  } catch {
    return null
  }
}

/** The TeX pieces of a math string. */
export function texPieces(line: string): string[] {
  return line.split('$').filter((_, i) => i % 2 === 1)
}

const same = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))

/** The sides of "a = b = c" as numbers. A lone letter on a side is left out: it is only given a name there. */
export function chainValues(tex: string, env: TexEnv = {}): (number | null)[] {
  return tex
    .split('=')
    .map((side) => side.trim())
    .filter((side) => !/^(?:[A-Za-z]|\\theta)$/.test(side))
    .map((side) => texNumber(side, env))
}

/** True when every side can be read and all are the same number. */
export function chainHolds(tex: string, env: TexEnv = {}): boolean {
  const values = chainValues(tex, env)
  return values.length > 0 && values.every((v): v is number => v !== null) && values.every((v) => same(v as number, values[0] as number))
}
