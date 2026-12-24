/**
 * Reads the plain-number equalities in a sentence and works them out: "The discriminant is (−6)² − 4·1·13 = −16."
 * Used by arithmetic.test.ts to check every worked line the generators write, so a dropped pair of parentheses
 * ("−6² − 4·1·13 = −16", which is −88) cannot reach a student. Not used by the app itself.
 *
 * Only a side made of numbers, + − · × ÷ / ^ ² ³ √ and parentheses is judged; a side with a letter, a unit glued to a
 * number, or a rounding sign is left alone.
 */

const ALLOWED = /[\d.()+\-−·×÷/^²³√ ]/

/** The value of a side, by the usual order of operations (−6² is −36), or null when it is not plain arithmetic. */
export function plainValue(side: string): number | null {
  const s = side
    // A mixed number: 33 1/3 is 33 + 1/3.
    .replace(/(\d+) (\d+\/\d+)/g, '($1+$2)')
    .replace(/−/g, '-')
    .replace(/[·×]/g, '*')
    .replace(/÷/g, '/')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/\s+/g, '')
    .replace(/\.$/, '')
  if (!/\d/.test(s)) return null
  let i = 0
  const fail = (): never => {
    throw new Error('not plain arithmetic')
  }
  const sum = (): number => {
    let v = product()
    while (s[i] === '+' || s[i] === '-') v = s[i++] === '+' ? v + product() : v - product()
    return v
  }
  const product = (): number => {
    let v = signed()
    for (;;) {
      if (s[i] === '*') v = (i++, v * signed())
      else if (s[i] === '/') v = (i++, v / signed())
      else if (s[i] === '(' || s[i] === '√') v *= power()
      else return v
    }
  }
  const signed = (): number => (s[i] === '-' ? (i++, -signed()) : power())
  const power = (): number => {
    const base = atom()
    return s[i] === '^' ? (i++, base ** signed()) : base
  }
  const atom = (): number => {
    if (s[i] === '√') return i++, Math.sqrt(atom())
    if (s[i] === '(') {
      i++
      const v = sum()
      return s[i++] === ')' ? v : fail()
    }
    const m = /^\d+(?:\.\d+)?/.exec(s.slice(i))
    if (!m) return fail()
    i += m[0].length
    return Number(m[0])
  }
  try {
    const v = sum()
    return i === s.length && Number.isFinite(v) ? v : null
  } catch {
    return null
  }
}

/** May a number sentence start or stop at this character? Not beside a variable, a function name or a unit. */
function boundary(text: string, at: number, step: -1 | 1): boolean {
  const c = text[at]
  if (c === undefined || /[:;,=“”"]/.test(c)) return true
  if (!/[a-z]/i.test(c) || text[at - step] !== ' ') return false
  let word = ''
  for (let j = at; /[a-z]/i.test(text[j] ?? ''); j += step) word = step < 0 ? text[j] + word : word + text[j]
  return word.length > 1 && !/^(?:ln|log|sin|cos|tan|csc|sec|cot|sqrt|cbrt|abs)$/i.test(word)
}

/** An equality inside brackets, "(2² = 4)": the part after a ( that closes after the equals sign. */
function afterOpen(side: string): string {
  let depth = 0
  for (let i = side.length - 1; i >= 0; i--) {
    if (side[i] === ')') depth++
    else if (side[i] === '(' && depth-- === 0) return side.slice(i + 1)
  }
  return side
}

/** The part before a ) that was opened before the equals sign. */
function beforeClose(side: string): string {
  let depth = 0
  for (let i = 0; i < side.length; i++) {
    if (side[i] === '(') depth++
    else if (side[i] === ')' && depth-- === 0) return side.slice(0, i)
  }
  return side
}

/** Every equality of plain numbers in the text that is not true, with both values. */
export function falseEqualities(raw: string): string[] {
  const text = raw.replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
  const out: string[] = []
  for (let eq = text.indexOf('='); eq >= 0; eq = text.indexOf('=', eq + 1)) {
    let from = eq
    while (from > 0 && ALLOWED.test(text[from - 1]!)) from--
    let to = eq + 1
    while (to < text.length && ALLOWED.test(text[to]!)) to++
    if (!boundary(text, from - 1, -1) || !boundary(text, to, 1)) continue
    // "37 = 17 protons + 20 neutrons": the sum goes on past the word.
    if (/^[a-z]+ [+\-−·×÷/=]/i.test(text.slice(to))) continue
    // The end of an earlier sentence is not part of this one: "… is 9. 3 + 4 = 7".
    const left = afterOpen(text.slice(from, eq).split(/\.\s/).pop()!)
    const right = beforeClose(text.slice(eq + 1, to).split(/\.\s/)[0]!)
    const [a, b] = [plainValue(left), plainValue(right)]
    if (a === null || b === null) continue
    // A lone decimal on the right may be rounded, as chemistry writes it: 52.92 ÷ 26.98 = 1.96.
    const places = /^\s*[−-]?\d+\.(\d+)\.?\s*$/.exec(right)?.[1]!.length
    const slack = places === undefined ? 1e-6 * Math.max(1, Math.abs(a)) : 0.5 * 10 ** -places + 1e-9
    if (Math.abs(a - b) > slack) out.push(`${left.trim()} = ${right.trim()} (${a} and ${b})`)
  }
  return out
}
