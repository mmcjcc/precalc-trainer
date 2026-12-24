/**
 * Calculator steps for Unit 3 (logarithms, exponential and log equations, growth and decay), on the types where the
 * calculator does real work: a rounded logarithm, a rounded answer, and checking an exact solution. The keys are made
 * from the app-syntax expression the grader itself uses, so they always compute this problem's numbers
 * (calc.test.ts reads them back and evaluates them).
 *
 * The TI-84 keys work in MathPrint and in Classic mode alike: exponents and quotients are in parentheses, e is its own
 * key (2nd ÷) raised with ^, and ► steps out of an exponent when more follows (in Classic it does nothing).
 */
import type { CalcPanels, CalcStep } from '@/shared/types'

type Tok = { kind: 'num' | 'x' | 'e' | 'op' | 'open' | 'close' | 'fn'; text: string; base?: string }

/** Numbers, x, k, e, + − × ÷ ^, parentheses, ln(, log(, log_b(. */
function tokens(expr: string): Tok[] {
  const src = expr.replace(/−/g, '-').replace(/\s+/g, '')
  const out: Tok[] = []
  let i = 0
  while (i < src.length) {
    const rest = src.slice(i)
    const fn = /^(ln|log_\(([^()]+)\)|log_([\d.]+)|log)\(/.exec(rest)
    const num = /^\d+(?:\.\d+)?/.exec(rest)
    if (fn) {
      const base = fn[2] ?? fn[3]
      out.push({ kind: 'fn', text: fn[1] === 'ln' ? 'LN' : 'LOG', ...(base ? { base } : {}) })
      i += fn[0].length
      continue
    }
    if (num) {
      out.push({ kind: 'num', text: num[0] })
      i += num[0].length
      continue
    }
    const c = src[i]!
    if (c === 'x' || c === 'k') out.push({ kind: 'x', text: c })
    else if (c === 'e') out.push({ kind: 'e', text: 'e' })
    else if (c === '(') out.push({ kind: 'open', text: '(' })
    else if (c === ')') out.push({ kind: 'close', text: ')' })
    else if ('+-*/^'.includes(c)) out.push({ kind: 'op', text: c })
    else throw new Error(`no calculator key for “${c}” in ${expr}`)
    i++
  }
  return out
}

/** Where the group that opens at `from` (a function or a parenthesis) closes. */
function closing(toks: readonly Tok[], from: number): number {
  let depth = 0
  for (let i = from; i < toks.length; i++) {
    const kind = toks[i]!.kind
    if (kind === 'open' || kind === 'fn') depth++
    else if (kind === 'close' && --depth === 0) return i
  }
  throw new Error('a parenthesis is not closed')
}

const TI_OP: Record<string, string> = { '+': '+', '-': '−', '*': '×', '/': '÷' }
const isNegation = (toks: readonly Tok[], i: number) => {
  const prev = toks[i - 1]
  return !prev || prev.kind === 'open' || prev.kind === 'fn' || (prev.kind === 'op' && prev.text !== '^')
}

function keysOf(toks: readonly Tok[], more: boolean): string {
  const out: string[] = []
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i]!
    if (t.kind === 'fn') {
      const end = closing(toks, i)
      const inside = keysOf(toks.slice(i + 1, end), true)
      out.push(t.base ? `( LOG( ${inside} ) ÷ LOG( ${t.base.replace('/', ' ÷ ')} ) )` : `${t.text}( ${inside} )`)
      i = end
    } else if (t.kind === 'open') {
      const end = closing(toks, i)
      out.push(`( ${keysOf(toks.slice(i + 1, end), true)} )`)
      i = end
    } else if (t.text === '^') {
      const next = toks[i + 1]!
      const end = next.kind === 'open' ? closing(toks, i + 1) : i + 1
      const inner = next.kind === 'open' ? toks.slice(i + 2, end) : toks.slice(i + 1, i + 2)
      const typed = keysOf(inner, true)
      out.push('^', inner.length > 1 ? `( ${typed} )` : typed)
      if (end < toks.length - 1 || more) out.push('►')
      i = end
    } else if (t.kind === 'op') {
      out.push(t.text === '-' && isNegation(toks, i) ? '(−)' : TI_OP[t.text]!)
    } else if (t.kind === 'x') {
      out.push(t.text === 'x' ? 'X,T,θ,n' : 'ALPHA ( (K)')
    } else if (t.kind === 'e') {
      out.push('2nd ÷ (e)')
    } else {
      // "5e^x" and "2ln(3)" are typed with the × said out loud: "5 2nd ÷ (e)" is hard to read.
      const next = toks[i + 1]
      out.push(next?.kind === 'e' || next?.kind === 'fn' ? `${t.text} ×` : t.text)
    }
  }
  return out.join(' ')
}

/** An app-syntax expression as TI-84 keys: "2*e^(0.05*3)" → "2 × 2nd ÷ (e) ^ ( 0.05 × 3 )". */
export function tiKeys(expr: string): string {
  return keysOf(tokens(expr), false)
}

/** The same as typed on the TI-Nspire: "log_2(17)" → "log(17,2)". */
export function nspireText(expr: string): string {
  const toks = tokens(expr)
  const walk = (part: readonly Tok[]): string => {
    let out = ''
    for (let i = 0; i < part.length; i++) {
      const t = part[i]!
      if (t.kind === 'fn' || t.kind === 'open') {
        const end = closing(part, i)
        const inside = walk(part.slice(i + 1, end))
        out += t.kind === 'open' ? `(${inside})` : t.text === 'LN' ? `ln(${inside})` : `log(${inside},${t.base ?? '10'})`
        i = end
      } else {
        out += t.text === '*' ? '·' : t.text === '-' ? '−' : t.text
      }
    }
    return out
  }
  return walk(toks)
}

const usesE = (expr: string) => /(?<![a-z])e(?![a-z])/.test(expr)
const usesLn = (expr: string) => /ln\(/.test(expr)
const usesPower = (expr: string) => /\^/.test(expr)

/** What a line of keys needs said about it, and nothing it does not use. */
function tiNotes(expr: string): string {
  return [
    usesLn(expr) || /log/.test(expr) ? 'LN and LOG open their own parenthesis, so close it.' : '',
    usesE(expr) ? 'e is 2nd ÷. The e^x key (2nd LN) works too.' : '',
  ]
    .filter(Boolean)
    .join(' ')
}

const ROUND_LAST = 'Round only the number on the screen, at the end.'

/** lf.decimal: ln, log, or another base by the change-of-base formula. */
export function logDecimalCalc(problem: string): CalcPanels {
  const m = /^log_(\d+)\((\d+)\)$/.exec(problem)
  if (!m) {
    const key = problem.startsWith('ln') ? 'LN' : 'LOG'
    const word = key === 'LN' ? 'LN is the natural log, base e.' : 'LOG is the common log, base 10.'
    return {
      ti84: [{ title: 'Type the logarithm', keys: `${tiKeys(problem)} → ENTER`, why: `${word} ${ROUND_LAST}`, caution: `${key === 'LN' ? 'LOG' : 'LN'} is a different key and gives a different number.` }],
      nspire: [{ title: 'Type the logarithm', keys: `${nspireText(problem)} → ctrl enter`, why: `${word} ctrl enter gives a decimal. ${ROUND_LAST}` }],
    }
  }
  const [, b, arg] = m
  return {
    ti84: [
      { title: 'Divide two logs', keys: `LOG( ${arg} ) ÷ LOG( ${b} ) → ENTER`, why: `The number you take the log of goes on top, the base underneath. ${ROUND_LAST}`, caution: 'Close the first parenthesis before ÷, or the calculator takes the log of the whole quotient.' },
      { title: 'Check with the other key', keys: `LN( ${arg} ) ÷ LN( ${b} ) → ENTER`, why: 'Any base works in the formula, as long as it is the same on top and underneath, so this is the same number.' },
    ],
    nspire: [{ title: 'Type the logarithm with its base', keys: `log(${arg},${b}) → ctrl enter`, why: `The base goes after the comma. ctrl enter gives a decimal. ${ROUND_LAST}` }],
  }
}

/** One rounded part of a growth or decay problem: its name and the exact expression it is rounded from. */
export interface ModelPart {
  label: string
  expr: string
}

/**
 * em.*: the whole formula in one line, for each rounded part. In a growth problem the first part is k: it is stored,
 * and the parts after it use the stored K instead of a rounded one (`k` in their expressions).
 */
export function modelCalc(parts: readonly ModelPart[], storeFirst = false): CalcPanels {
  const exponentCaution = 'Keep the whole exponent in parentheses, or only its first number is the exponent.'
  const step = (p: ModelPart, i: number, keys: string, store: string, why: string): CalcStep => ({
    title: `${p.label}: type it in one line`,
    keys: `${keys}${storeFirst && i === 0 ? store : ''}`,
    why: `${why}${storeFirst && i === 0 ? ' The arrow stores the full value as K for the next part.' : ''} ${ROUND_LAST}`.trim(),
    ...(usesPower(p.expr) ? { caution: exponentCaution } : /\)\/\(/.test(p.expr) ? { caution: 'Keep the whole bottom of the fraction in parentheses.' } : {}),
  })
  return {
    ti84: parts.map((p, i) => step(p, i, tiKeys(p.expr), ' → STO► ALPHA ( (K)', tiNotes(p.expr))).map((s) => ({ ...s, keys: `${s.keys} → ENTER` })),
    nspire: parts.map((p, i) => step(p, i, nspireText(p.expr), ' → ctrl var (sto→) k', 'ctrl enter gives a decimal.')).map((s) => ({ ...s, keys: `${s.keys} → ctrl enter` })),
  }
}

const windowKeys = (x: readonly [number, number], y: readonly [number, number]) =>
  `Xmin = ${x[0]}, Xmax = ${x[1]}, Ymin = ${y[0]}, Ymax = ${y[1]}`.replace(/-/g, '−')

/** eg.features: see the graph, read the asymptote off its end, and compare the exact intercept with a decimal. */
export function curveFeaturesCalc(o: { family: 'exponential' | 'logarithmic'; f: string; half: number; interceptX: number }): CalcPanels {
  const exponential = o.family === 'exponential'
  // The x-intercept of a log can lie past the picture's own window.
  const xs = [-o.half, exponential ? o.half : Math.max(o.half, Math.ceil(o.interceptX) + 2)] as const
  const win = windowKeys(xs, [-o.half, o.half])
  const asymptote = exponential
    ? 'One end of the graph goes flat. TRACE toward it: the height it settles to is the asymptote.'
    : 'One end of the graph drops or climbs steeply beside its asymptote. The screen stops the curve short there, but it really goes on along that line.'
  const compare = exponential ? 'This is the y-intercept as a decimal. Type your exact value to compare.' : 'This is the x-intercept as a decimal. Type your exact value to compare.'
  return {
    ti84: [
      { title: 'Enter the function', keys: `Y= → Y1 = ${tiKeys(o.f)} → ENTER`, why: tiNotes(o.f) || 'X,T,θ,n types x.' },
      { title: 'See the graph', keys: `WINDOW → ${win} → GRAPH`, why: asymptote },
      { title: 'Check the intercept', keys: exponential ? '2nd TRACE (CALC) → 1:value → X = 0 → ENTER' : '2nd TRACE (CALC) → 2:zero → left bound, right bound, guess → ENTER', why: compare },
    ],
    nspire: [
      { title: 'Enter the function', keys: `menu → Graph → f1(x) = ${nspireText(o.f)} → enter`, why: 'f1 is the function.' },
      { title: 'See the graph', keys: `menu → Window/Zoom → Window Settings → ${win}`, why: asymptote },
      { title: 'Check the intercept', keys: exponential ? 'on a Calculator page: f1(0) → ctrl enter' : 'menu → Analyze Graph → Zero → a lower bound left of it, an upper bound right of it', why: compare },
    ],
  }
}

/** eg.inverse: a function and its inverse are mirror images across y = x. */
export function inverseCurveCalc(f: string, inverse: string): CalcPanels {
  const mirror = 'Y1 and Y2 are mirror images across the line Y3 when your inverse is right.'
  return {
    ti84: [
      { title: 'Enter f, your inverse, and y = x', keys: `Y= → Y1 = ${tiKeys(f)} → ENTER → Y2 = ${tiKeys(inverse)} → ENTER → Y3 = X,T,θ,n`, why: tiNotes(`${f} ${inverse}`) || 'X,T,θ,n types x.' },
      { title: 'Look for the mirror', keys: 'ZOOM → 6:ZStandard, then ZOOM → 5:ZSquare', why: mirror, caution: 'Without ZSquare the screen is stretched sideways and the mirror does not look like one.' },
    ],
    nspire: [
      { title: 'Enter f, your inverse, and y = x', keys: `menu → Graph → f1(x) = ${nspireText(f)}, f2(x) = ${nspireText(inverse)}, f3(x) = x`, why: 'Each one gets its own graph.' },
      { title: 'Look for the mirror', keys: 'menu → Window/Zoom → Zoom – Square', why: 'f1 and f2 are mirror images across the line f3 when your inverse is right.' },
    ],
  }
}

/** ee.*: put the solution back into the equation. This is the check a log equation needs in any case. */
export function equationCheckCalc(equation: string, solutions: readonly string[], opts: { rounded: boolean; logs: boolean }): CalcPanels {
  const [left, right] = equation.split('=').map((s) => s.trim())
  if (!left || !right || !solutions.length) throw new Error(`no two sides in ${equation}`)
  const plainNumber = /^\d+(?:\.\d+)?$/.test(right)
  const each = solutions.length > 1 ? ' Do the same for the other solution.' : ''
  const near = opts.rounded ? ' With a rounded solution in X it is only close.' : ''
  const domain = opts.logs ? { caution: 'ERR:DOMAIN means the log of zero or of a negative number: that value is not a solution.' } : {}
  const sidesTi = plainNumber ? `${tiKeys(left)} → ENTER` : `${tiKeys(left)} → ENTER, then ${tiKeys(right)} → ENTER`
  const sidesNs = plainNumber ? `${nspireText(left)} → ctrl enter` : `${nspireText(left)} → ctrl enter, then ${nspireText(right)} → ctrl enter`
  const why = `${plainNumber ? `The screen shows the right side, ${right}, when the solution is right.` : 'The two sides give the same number when the solution is right.'}${near}${each}`
  return {
    ti84: [
      { title: 'Store your solution in X', keys: `${tiKeys(solutions[0]!)} → STO► X,T,θ,n → ENTER`, why: `Type the exact solution, not a rounded one, when you have it. ${tiNotes(solutions[0]!)}`.trim() },
      { title: plainNumber ? 'Type the left side' : 'Type each side of the equation', keys: sidesTi, why: `${why} ${tiNotes(`${left} ${right}`)}`.trim(), ...domain },
    ],
    nspire: [
      { title: 'Store your solution in x', keys: `${nspireText(solutions[0]!)} → ctrl var (sto→) x → enter`, why: 'Type the exact solution, not a rounded one, when you have it.' },
      { title: plainNumber ? 'Type the left side' : 'Type each side of the equation', keys: sidesNs, why },
    ],
  }
}
