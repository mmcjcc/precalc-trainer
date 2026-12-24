/**
 * Powers in a plain-text sentence, raised: "x^2 − 6x" reads "x² − 6x", "i^(−3)" reads "i⁻³". The worked explanations
 * are sentences, not KaTeX, so the exponent is written with the superscript characters; a screen reader says them as
 * powers, and the line stays one piece of text. An exponent with no superscript character (a fraction, a decimal)
 * stays as it was typed.
 */
const RAISED: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '-': '⁻', '−': '⁻', '+': '⁺', h: 'ʰ', k: 'ᵏ', n: 'ⁿ', r: 'ʳ', t: 'ᵗ', x: 'ˣ', y: 'ʸ',
}

export function raisePowers(text: string): string {
  if (!text.includes('^')) return text
  return text.replace(/\^(?:\(([^()]*)\)|([−-]?\d+(?![.]?\d)|[a-z](?![a-z(])))/g, (whole, inside: string | undefined, bare: string | undefined) => {
    const chars = [...(inside ?? bare ?? '').replace(/\s+/g, '')]
    return chars.length > 0 && chars.every((c) => c in RAISED) ? chars.map((c) => RAISED[c]).join('') : whole
  })
}
