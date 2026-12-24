/**
 * The small markup of SAT items (types.ts `Rich`): $tex$, {u}..{/u}, {i}..{/i}, {blank} and {$} for a dollar sign.
 * One reader for the screens (components/sat/RichText), the checks (checkItem.ts) and the plain form that compares
 * choices, orders numbers and is read aloud.
 */
import type { Rich } from './types'

export type RichPart =
  | { kind: 'text'; text: string; u?: true; i?: true }
  | { kind: 'math'; tex: string; u?: true; i?: true }
  | { kind: 'blank' }

/** The parts in order, and what is wrong with the markup (an unknown tag stays in the text as it was typed). */
export function parseRich(rich: Rich): { parts: RichPart[]; problems: string[] } {
  const parts: RichPart[] = []
  const problems: string[] = []
  let u = false
  let i = false
  let text = ''
  const marks = () => ({ ...(u ? { u: true as const } : {}), ...(i ? { i: true as const } : {}) })
  const flush = () => {
    if (text) parts.push({ kind: 'text', text, ...marks() })
    text = ''
  }
  let at = 0
  while (at < rich.length) {
    const ch = rich[at]!
    if (ch === '$') {
      let end = at + 1
      while (end < rich.length && rich[end] !== '$') end += rich[end] === '\\' ? 2 : 1
      if (end >= rich.length) {
        problems.push(`a $ has no partner in "${snippet(rich, at)}": close the math, or write {$} for a dollar sign`)
        text += rich.slice(at)
        break
      }
      flush()
      const tex = rich.slice(at + 1, end)
      if (!tex.trim()) problems.push('empty math ($$): write one $ on each side of the formula')
      parts.push({ kind: 'math', tex, ...marks() })
      at = end + 1
      continue
    }
    if (ch === '{') {
      const tag = /^\{(\$|blank|\/?u|\/?i)\}/.exec(rich.slice(at, at + 8))?.[1]
      if (!tag) {
        problems.push(`unknown markup at "${snippet(rich, at)}": only {u} {/u} {i} {/i} {blank} {$} exist outside math`)
        text += ch
        at += 1
        continue
      }
      if (tag === '$') text += '$'
      else {
        flush()
        if (tag === 'blank') parts.push({ kind: 'blank' })
        else {
          const open = !tag.startsWith('/')
          const now: boolean = tag.endsWith('u') ? u : i
          if (now === open) problems.push(`{${tag}} at "${snippet(rich, at)}" ${open ? 'is already open' : 'closes nothing'}`)
          if (tag.endsWith('u')) u = open
          else i = open
        }
      }
      at += tag.length + 2
      continue
    }
    if (ch === '}') problems.push(`a stray } at "${snippet(rich, at)}"`)
    text += ch
    at += 1
  }
  flush()
  if (u) problems.push('{u} is never closed')
  if (i) problems.push('{i} is never closed')
  return { parts, problems }
}

/**
 * A formula that has its line to itself: its fractions as tall as the text. A power, a root and a fraction inside a
 * fraction keep the small ones.
 */
export function tallFractions(tex: string): string {
  let out = ''
  let depth = 0
  let at = 0
  while (at < tex.length) {
    const token = /^\\(?:[a-zA-Z]+|.)/.exec(tex.slice(at))?.[0] ?? tex[at]!
    if (token === '{') depth += 1
    else if (token === '}') depth -= 1
    out += token === '\\frac' && depth === 0 && !/[\^_]\s*$/.test(out) ? '\\dfrac' : token
    at += token.length
  }
  return out
}

function snippet(text: string, at: number): string {
  return text.slice(at, at + 24)
}

/** Any plain text as Rich: its dollar signs are money. Braces have no plain form, so they are left out. */
export function plainToRich(text: string): Rich {
  return text.replace(/[{}]/g, '').replace(/\$/g, '{$}')
}

const SUPER: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '−': '⁻', n: 'ⁿ', t: 'ᵗ', x: 'ˣ' }
const SUB: Record<string, string> = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄' }
const COMMAND: Record<string, string> = {
  cdot: '·', times: '×', div: '÷', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', lt: '<', gt: '>', pi: 'π', theta: 'θ', pm: '±',
  approx: '≈', infty: '∞', circ: '°', angle: '∠', triangle: '△', degree: '°', parallel: '∥', perp: '⊥', cong: '≅', sim: '∼', to: '→', ldots: '…',
  dots: '…', left: '', right: '', quad: ' ', qquad: ' ', sin: 'sin', cos: 'cos', tan: 'tan', displaystyle: '',
}

/** Reads one {group} or one character at `at`; returns its inside and the place after it. */
function group(tex: string, at: number): [string, number] {
  while (tex[at] === ' ') at += 1
  if (tex[at] !== '{') {
    if (tex[at] === '\\') {
      const cmd = /^\\([a-zA-Z]+|.)/.exec(tex.slice(at))
      return cmd ? [cmd[0], at + cmd[0].length] : ['', at + 1]
    }
    return [tex[at] ?? '', at + 1]
  }
  let depth = 0
  for (let i = at; i < tex.length; i++) {
    if (tex[i] === '\\') i += 1
    else if (tex[i] === '{') depth += 1
    else if (tex[i] === '}' && --depth === 0) return [tex.slice(at + 1, i), i + 1]
  }
  return [tex.slice(at + 1), tex.length]
}

const wrap = (s: string) => (/^[\p{L}\p{N}.√π°]*$/u.test(s) ? s : `(${s})`)

/** TeX as one line of plain characters: \frac{7}{2} is 7/2, x^2 is x², - is −. */
export function texToPlain(tex: string): string {
  let out = ''
  let at = 0
  while (at < tex.length) {
    const ch = tex[at]!
    if (ch === '\\') {
      const name = /^\\([a-zA-Z]+)/.exec(tex.slice(at))?.[1]
      if (!name) {
        const next = tex[at + 1] ?? ''
        out += /[,;:! ]/.test(next) ? ' ' : next
        at += 2
        continue
      }
      at += name.length + 1
      if (name === 'frac' || name === 'dfrac' || name === 'tfrac') {
        const [top, a] = group(tex, at)
        const [bottom, b] = group(tex, a)
        const value = `${wrap(texToPlain(top))}/${wrap(texToPlain(bottom))}`
        // A mixed number: 3 1/2, not 31/2.
        if (/\d$/.test(out)) out += ' '
        // A fraction in front of a letter: (3/2)x and (7/2)π, not 3/2x.
        out += /^ ?(?:[a-zA-Z(]|\\(?:pi|sqrt|theta)\b)/.test(tex.slice(b)) ? `(${value})` : value
        at = b
      } else if (name === 'sqrt') {
        // An index: the cube root is ∛x, the fifth root ⁵√x.
        const index = /^\s*\[(\d+)\]/.exec(tex.slice(at))
        if (index) at += index[0].length
        const [inside, a] = group(tex, at)
        const sign = !index || index[1] === '2' ? '√' : index[1] === '3' ? '∛' : `${[...index[1]!].map((c) => SUPER[c]).join('')}√`
        const under = texToPlain(inside)
        // √(x²), not √x², which is the square of a root.
        out += sign + (/^(?:[\d.]+|\p{L})$/u.test(under) ? under : `(${under})`)
        at = a
      } else if (/^(text|mathrm|mathit|overline|textbf|operatorname|boxed)$/.test(name)) {
        const [inside, a] = group(tex, at)
        out += name.startsWith('text') ? inside : texToPlain(inside)
        at = a
      } else {
        out += COMMAND[name] ?? name
        // The space that ends a command's name is not a space on the page, except between two words (sin x).
        if (tex[at] === ' ' && !/^(sin|cos|tan)$/.test(name) && /[°]$/.test(out)) at += 1
      }
      continue
    }
    if (ch === '^' || ch === '_') {
      const [inside, a] = group(tex, at + 1)
      const plain = texToPlain(inside).trim()
      const map = ch === '^' ? SUPER : SUB
      if (plain === '°') out += '°'
      else if (plain && [...plain].every((c) => c in map)) out += [...plain].map((c) => map[c]).join('')
      else out += ch === '^' ? `^${wrap(plain)}` : plain
      at = a
      continue
    }
    if (ch === '{' || ch === '}') at += 1
    else {
      out += ch === '-' ? '−' : ch === '~' ? ' ' : ch
      at += 1
    }
  }
  return out.replace(/ {2,}/g, ' ').trim()
}

/** The text as one line of plain characters. `blank` stands for the gap (six underscores by default). */
export function richToPlain(rich: Rich, blank = '______'): string {
  return parseRich(rich)
    .parts.map((p) => (p.kind === 'blank' ? blank : p.kind === 'math' ? texToPlain(p.tex) : p.text))
    .join('')
}

/** One form of a choice for comparing two of them: one minus sign, straight quotes, and spaces only between words and in 3 1/2. */
export function sameTextKey(rich: Rich): string {
  return richToPlain(rich)
    .replace(/[-–−]/g, '−')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .trim()
    .replace(/(?<=\p{L})\s+(?=\p{L}{2})|(?<=\p{L}{2})\s+(?=\p{L})|(?<=\d)\s+(?=\d)/gu, '\u0000')
    .replace(/\s+/g, '')
    .replace(/\u0000/g, ' ')
}

/**
 * The number a choice shows, for ordering by size: "−5", "7/2", "$1,200", "12π", "(7/2)π", "4√3", "40%", "16 inches". Null when it
 * is not one number. The words after it are ignored, so the choices of one question must share their unit.
 */
export function choiceValue(rich: Rich): number | null {
  const plain = richToPlain(rich).replace(/[-–−]/g, '−').replace(/,(?=\d{3})/g, '').replace(/\s+/g, ' ').trim()
  const m = /^(−)?\$?(−)?(\(\d+\/\d+\)|\d+(?:\.\d+)?|\.\d+)?(√\d+)?(π)?(?:\/(\d+))?(?:°|%)?(?: [a-zA-Z][a-zA-Z .²³]*)?$/.exec(plain)
  if (!m || (!m[3] && !m[4] && !m[5])) return null
  const [top, bottom] = (m[3] ?? '1').replace(/[()]/g, '').split('/').map(Number)
  let v = top! / (bottom ?? 1)
  if (m[4]) v *= Math.sqrt(Number(m[4].slice(1)))
  if (m[5]) v *= Math.PI
  if (m[6]) v /= Number(m[6])
  return m[1] || m[2] ? -v : v
}
