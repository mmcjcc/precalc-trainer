/**
 * Typed math in a plain-text sentence, as it is written by hand: "x^2 − 6x" reads "x² − 6x", "i^(−3)" reads "i⁻³",
 * "(-inf, 3] U [5, inf)" reads "(−∞, 3] ∪ [5, ∞)", "x <= -2" reads "x ≤ −2". Rule cards, hints, mistakes and worked
 * explanations are sentences, not KaTeX, so the signs are characters: a screen reader says them, and the line stays one
 * piece of text. An exponent with no superscript character (a fraction, a decimal) stays as it was typed.
 */
const RAISED: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '-': '⁻', '−': '⁻', '+': '⁺', a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', h: 'ʰ', i: 'ⁱ', k: 'ᵏ', m: 'ᵐ', n: 'ⁿ', r: 'ʳ', t: 'ᵗ', x: 'ˣ', y: 'ʸ',
}

function raisePowers(text: string): string {
  if (!text.includes('^')) return text
  // An ion's charge, "Ca^2+" and "Cl^-", is raised whole.
  const ions = text.replace(/(?<=[A-Za-z\d)\]])\^(\d*[+−-])(?=$|[\s,.;:)\]→])(?! ?\d)/g, (_, charge: string) => [...charge].map((c) => RAISED[c]).join(''))
  return ions.replace(/(?<=[\w)\]|}°′πθ₀-₉])\^(?:\(([^()]*)\)|([−-]?\d+(?![.]?\d)|[a-z](?![a-z(])))/g, (whole, inside: string | undefined, bare: string | undefined) => {
    const chars = [...(inside ?? bare ?? '').replace(/\s+/g, '')]
    return chars.length > 0 && chars.every((c) => c in RAISED) ? chars.map((c) => RAISED[c]).join('') : whole
  })
}

/** What stands before a relation or a minus: one letter or a number (never the end of a word), or a closing bracket. */
const OPERAND = '(?<=(?:^|[^A-Za-z])(?:[A-Za-z0-9]|xy|yx)|[)|\\]²³⁴⁵⁶⁷⁸⁹ⁿˣ])'
const AT_MOST = new RegExp(`${OPERAND} ?<= ?(?=[-−\\d(|A-Za-z.])`, 'g')
const AT_LEAST = new RegExp(`${OPERAND} ?>= ?(?=[-−\\d(|A-Za-z.])`, 'g')
const TAKE_AWAY = new RegExp(`${OPERAND} - (?=[\\d(√|]|[A-Za-z](?![A-Za-z]))`, 'g')

/** "abs(2x + 3)" as |2x + 3|, with the bracket that closes it. */
function bars(text: string): string {
  const at = text.search(/\babs\(/)
  if (at < 0) return text
  let depth = 0
  for (let i = at + 3; i < text.length; i++) {
    if (text[i] === '(') depth++
    else if (text[i] === ')' && --depth === 0) return `${text.slice(0, at)}|${text.slice(at + 4, i)}|${bars(text.slice(i + 1))}`
  }
  return text
}

/** Sets, relations, roots and minus signs. A sentence with TeX in it is left alone. */
function writeSigns(text: string): string {
  if (/[$\\]/.test(text)) return text
  return bars(text)
    .replace(/([([])[-−]inf\b/g, '$1−∞')
    .replace(/\binf(?=[)\]])/g, '∞')
    .replace(/(?<=[)\]}]) U (?=[([{])/g, ' ∪ ')
    .replace(/\bsqrt\(/g, '√(')
    .replace(/\bcbrt\(/g, '∛(')
    .replace(AT_MOST, ' ≤ ')
    .replace(AT_LEAST, ' ≥ ')
    .replace(TAKE_AWAY, ' − ')
    .replace(/(^|[\s([{,=<>≤≥:;|+×·/±])-(?=\.?\d)/g, '$1−')
}

/** A sentence about typing shows what to type. */
export const showsTyping = (text: string): boolean => /\b[Tt]yped?\b|\b[Uu]se \^/.test(text)

export function readMath(text: string): string {
  if (showsTyping(text)) return text
  return writeSigns(raisePowers(text))
}
