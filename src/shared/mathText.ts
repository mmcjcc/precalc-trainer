/**
 * Math strings of the parts kit: words with KaTeX between dollar signs ("Find $|\vec{v}|$ for $\vec{v} = 3i - 4j$.").
 * `mathPieces` splits one for drawing; `mathWords` reads the same string as words, for everything that cannot draw: the
 * tutor, an accessible name, the worked example's plain fields, a test. A real dollar sign is written \$, inside the
 * math or out of it.
 */

export interface MathPiece {
  tex: boolean
  text: string
}

/** The text and TeX pieces, in order. A piece of text has its \$ already turned into $; TeX keeps it for KaTeX. */
export function mathPieces(s: string): MathPiece[] {
  const out: MathPiece[] = []
  let tex = false
  let cur = ''
  const push = () => {
    if (cur) out.push({ tex, text: cur })
    cur = ''
  }
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!
    if (c === '\\' && s[i + 1] === '$') {
      cur += tex ? '\\$' : '$'
      i++
    } else if (c === '$') {
      push()
      tex = !tex
    } else cur += c
  }
  push()
  return out
}

/** A math string as words: "$\frac{3}{4}$ of it" is "3/4 of it". */
export function mathWords(s: string): string {
  return mathPieces(s)
    .map((p) => (p.tex ? texWords(p.text) : p.text))
    .join('')
}

/** The whole string is one formula: its TeX, for drawing on a line of its own. Null when there are words around it. */
export function soleTex(s: string): string | null {
  const parts = mathPieces(s.trim())
  return parts.length === 1 && parts[0]!.tex ? parts[0]!.text : null
}

const SYMBOLS: Record<string, string> = {
  pi: 'π', theta: 'θ', alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', lambda: 'λ', mu: 'μ', sigma: 'σ', Sigma: 'Σ', phi: 'φ', omega: 'ω', Omega: 'Ω', rho: 'ρ', nu: 'ν', epsilon: 'ε', chi: 'χ', tau: 'τ',
  infty: '∞', cdot: '·', times: '×', div: '÷', pm: '±', mp: '∓', circ: '°', degree: '°', approx: '≈', sim: '~', cong: '≅', equiv: '≡', propto: '∝',
  le: '≤', leq: '≤', leqslant: '≤', ge: '≥', geq: '≥', geqslant: '≥', lt: '<', gt: '>', ne: '≠', neq: '≠',
  cup: '∪', cap: '∩', in: '∈', notin: '∉', subset: '⊂', subseteq: '⊆', emptyset: '∅', varnothing: '∅', mid: '|', vert: '|', lvert: '|', rvert: '|', Vert: '‖', lVert: '‖', rVert: '‖',
  to: '→', rightarrow: '→', longrightarrow: '→', Rightarrow: '⇒', leftrightarrow: '↔', rightleftharpoons: '⇌', uparrow: '↑', downarrow: '↓',
  langle: '⟨', rangle: '⟩', lbrace: '{', rbrace: '}', lbrack: '[', rbrack: ']', angle: '∠', triangle: '△', perp: '⊥', parallel: '∥',
  ldots: '…', cdots: '…', dots: '…', vdots: '…', prime: '′', sum: '∑', int: '∫', therefore: '∴', bullet: '•',
}

/** Relations, arrows and operators stand apart from what is around them, however the TeX was spaced. */
const APART = new Set([...'·×÷≈~≅≡∝≤≥<>≠∪∩∈∉⊂⊆→⇒↔⇌⊥∥'])
/** A closing bracket: no space before it, and the one after it is kept. */
const CLOSING = new Set(['rangle', 'rvert', 'rVert', 'rbrace', 'rbrack'])

/** Commands that only change how their argument looks: the argument is read on its own. */
const WRAPPERS = new Set(['text', 'textbf', 'textit', 'mathrm', 'mathbf', 'mathit', 'mathsf', 'boldsymbol', 'operatorname', 'vec', 'hat', 'overline', 'overrightarrow', 'bar', 'boxed', 'underline', 'mathbb', 'mathcal', 'ce'])
/** Commands with nothing to read: size and spacing. */
const SILENT = new Set(['left', 'right', 'big', 'Big', 'bigg', 'Bigg', 'bigl', 'bigr', 'Bigl', 'Bigr', 'displaystyle', 'textstyle', 'scriptstyle', 'limits', 'nolimits', 'hline'])
const SPACES = new Set(['quad', 'qquad', 'enspace', 'space'])

const SUPERSCRIPT: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '−': '⁻', '+': '⁺', n: 'ⁿ' }
const SUBSCRIPT: Record<string, string> = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' }

function raised(s: string): string {
  if (s === '°' || s === '′') return s
  const marks = [...s].map((c) => SUPERSCRIPT[c])
  return marks.every(Boolean) ? marks.join('') : /^[\w.π−]+$/.test(s) && !s.startsWith('−') ? `^${s}` : `^(${s})`
}

function lowered(s: string): string {
  const marks = [...s].map((c) => SUBSCRIPT[c])
  return marks.every(Boolean) ? marks.join('') : /^\w$/.test(s) ? `_${s}` : `_(${s})`
}

/** One thing to divide by or take a root of needs no brackets; anything longer does. */
const single = (s: string) => /^[−-]?(?:[\d.,]+[a-zπθ°²³]?|[a-zA-Zπθ][²³]?|\d*√\d+)$/.test(s)
const grouped = (s: string) => (single(s) ? s : `(${s})`)
/** On the bottom a product needs them too: 1/3√26 would be a third of √26. */
const oneFactor = (s: string) => /^[−-]?(?:[\d.,]+[°²³]?|[a-zA-Zπθ][²³]?|√\d+)$/.test(s)
/** What a fraction multiplies when it stands right behind it: a letter, a root, a bracket. Never a word or a unit. */
const BEHIND = /^(?:\s|\\[,;:! ])*(?:[a-zA-Z([|]|\\(?:left|[lL]?vert|langle|vec|hat|mathbf|boldsymbol|overrightarrow|sqrt|[dt]?frac|pi|theta|alpha|beta|gamma|phi|omega|lambda|mu|Delta|sin|cos|tan|sec|csc|cot|ln|log)(?![a-zA-Z]))/
/** One word of a word formula, \text{east}: it stands on its own like a single letter. */
const WORD = /^\{\s*\\(?:text|mathrm)\{[^{}\s]+\}\s*\}$/

/** TeX as words. Written for the TeX the lessons use; a command it does not know is read by its name. */
export function texWords(tex: string): string {
  let i = 0

  /** The next argument: a braced group, a command, or one character. */
  function argument(): string {
    while (tex[i] === ' ') i++
    if (tex[i] === '{') {
      i++
      const inner = run('}')
      i++
      return inner.trim()
    }
    if (tex[i] === '\\') return command().trim()
    return tex[i] === '-' ? (i++, '−') : (tex[i++] ?? '')
  }

  function rawGroup(): string {
    while (tex[i] === ' ') i++
    if (tex[i] !== '{') return tex[i++] ?? ''
    let depth = 0
    const start = i + 1
    for (; i < tex.length; i++) {
      if (tex[i] === '{') depth++
      else if (tex[i] === '}' && --depth === 0) break
    }
    return tex.slice(start, i++)
  }

  function command(): string {
    i++ // the backslash
    const name = /^[a-zA-Z]+/.exec(tex.slice(i))?.[0]
    if (!name) {
      const c = tex[i++] ?? ''
      if (c === '\\') {
        // \\[0.4em]: the gap between two rows is no text.
        i += /^\s*\[[\d.]+(?:em|ex|pt)\]/.exec(tex.slice(i))?.[0].length ?? 0
        return '; '
      }
      return c === ',' || c === ';' || c === ':' || c === ' ' ? ' ' : c === '!' ? '' : c
    }
    i += name.length
    if (/^[dtc]?frac$/.test(name)) {
      const from = i
      const top = argument()
      const middle = i
      const bottom = argument()
      const left = WORD.test(tex.slice(from, middle).trim()) ? top : grouped(top)
      const right = WORD.test(tex.slice(middle, i).trim()) || oneFactor(bottom) ? bottom : `(${bottom})`
      return BEHIND.test(tex.slice(i)) ? `(${left}/${right})` : `${left}/${right}`
    }
    if (name === 'sqrt') {
      let index = ''
      if (tex[i] === '[') {
        i++
        index = run(']').trim()
        i++
      }
      const inner = argument()
      const root = index === '' || index === '2' ? '√' : index === '3' ? '∛' : `${raised(index)}√`
      return /^[\d.]+$|^[a-zπθ]$/.test(inner) ? `${root}${inner}` : `${root}(${inner})`
    }
    if (name === 'sum') {
      // \sum_{k=1}^{20}: the limits are read as words, in either order.
      const limits: Record<string, string> = {}
      while (/^\s*[_^]/.test(tex.slice(i))) {
        while (tex[i] === ' ') i++
        const mark = tex[i++]!
        limits[mark] = argument().replace(/\s*=\s*/g, ' = ')
      }
      if (limits['_'] === undefined || limits['^'] === undefined) return Object.keys(limits).length === 0 ? SYMBOLS.sum! : `the sum over ${limits['_'] ?? limits['^']} of `
      return ` the sum from ${limits['_']} to ${limits['^']} of `
    }
    if (name === 'begin' || name === 'end') {
      const env = rawGroup()
      if (env === 'array' && name === 'begin') rawGroup()
      if (/matrix/.test(env)) return env[0] === 'v' ? '|' : name === 'begin' ? '[' : ']'
      return ' '
    }
    if (name === 'text' || name === 'textbf' || name === 'textit') return rawGroup()
    if (name === 'color' || name === 'phantom' || name === 'hspace') {
      rawGroup()
      return ''
    }
    if (WRAPPERS.has(name)) return argument()
    if (name === 'left' || name === 'right') {
      // An invisible bracket: \right.
      if (tex[i] === '.') i++
      return ''
    }
    if (SILENT.has(name)) return ''
    if (SPACES.has(name)) return ' '
    const symbol = SYMBOLS[name]
    if (symbol !== undefined) {
      if (APART.has(symbol)) return ` ${symbol} `
      if (CLOSING.has(name)) return `\u0001${symbol}`
      // "\pi r" is πr, but θ = 40° and 90° + x keep their spaces.
      if (tex[i] === ' ' && !/^ +[-+=<>]/.test(tex.slice(i))) i++
      return symbol
    }
    // A named function: sin, cos, ln, log, lim ... A name before a letter or a number needs its space, and one behind a
    // letter too (\u0002): sin A cos B, 4r sin θ; a number in front stays close, 2cos x.
    const rest = tex.slice(i).replace(/^\s+/, '')
    return /^[a-zA-Z0-9\\]/.test(rest) && !/^\\(?:left|right|,|;|!)/.test(rest) ? `\u0002${name} ` : `\u0002${name}`
  }

  /** Reads up to (not past) an unmatched `stop`. */
  function run(stop: string | null): string {
    let out = ''
    while (i < tex.length) {
      const c = tex[i]!
      if (c === stop) break
      if (c === '\\') out += command()
      else if (c === '{') out += argument()
      else if (c === '^') {
        i++
        out += raised(argument())
      } else if (c === '_') {
        i++
        out += lowered(argument())
      } else {
        i++
        out += c === '-' ? '−' : c === '<' || c === '>' ? ` ${c} ` : c === '~' ? ' ' : c === '&' ? ', ' : c === '}' ? '' : c
      }
    }
    return out
  }

  return run(null)
    .replace(/([a-zA-Zπθ°²³])\u0002/g, '$1 ')
    .replace(/\u0002/g, '')
    .replace(/\s+/g, ' ')
    .replace(/ ?\u0001/g, '')
    .replace(/ ([,;.])/g, '$1')
    .replace(/([[(⟨]) (?=\S)/g, '$1')
    .replace(/(?:; )?;? ?([\])])/g, '$1')
    .trim()
}
