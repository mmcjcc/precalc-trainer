/**
 * What two typed answers have in common when they say the same thing. A card prints NH₄⁺, √2/2, 3π/2 and logₐ(xy); on a
 * keyboard they are NH4+, sqrt(2)/2, 3pi/2 and log_a(xy). An answer gets one or more keys, and two answers are the same
 * when they share one. Nothing is worked out: 1/√2 is not √2/2 here, because a card may ask for the form.
 */

const GREEK: Record<string, string> = {
  α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'epsilon', ζ: 'zeta', η: 'eta', θ: 'theta', ϑ: 'theta', κ: 'kappa', λ: 'lambda',
  μ: 'mu', ν: 'nu', ξ: 'xi', π: 'pi', ρ: 'rho', σ: 'sigma', τ: 'tau', φ: 'phi', ϕ: 'phi', χ: 'chi', ψ: 'psi', ω: 'omega',
}
const GREEK_NAMES = 'alpha|beta|gamma|delta|epsilon|theta|lambda|sigma|omega|phi|psi|rho|tau|pi|mu|nu'
const FUNCTIONS = 'arcsin|arccos|arctan|sin|cos|tan|sec|csc|cot|sqrt|log|ln'
const RAISED = /[⁰¹²³⁴-⁹⁺⁻⁼⁽⁾ⁿⁱʰʲʳʷʸˡˢˣ\u1d43-\u1d61\u1d9c\u1da0\u1dbb\u1dbf]+/g
const LOWERED = /[₀-₎ₐ-ₜ\u1d62-\u1d6a\u2c7c]+/g

const lettersOnly = (raised: string) => raised.normalize('NFKC').replace(/\u2212/g, '-')

/** Lower case, straight quotes, one kind of dash, single spaces. */
const plain = (text: string) =>
  text
    .replace(/[‘’ʼ′]/g, "'")
    .replace(/[“”"]/g, '')
    .replace(/[−–—‐‑‒]/g, '-')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()

/** An apostrophe inside or after a word goes (Hund's, Hunds); the one of f'(x) stays. */
const withoutApostrophes = (s: string) => s.replace(/(?<=[a-zà-ɏ]{2})'(?=[a-z])|(?<=[a-zà-ɏ]{3})'(?!\()/g, '')

/** Spacing, closing punctuation and a leading article forgiven; every sign kept. */
function looseKey(text: string): string {
  return withoutApostrophes(plain(text))
    .replace(/[.,;:?]+(?=\s|$)/g, '')
    .replace(/(?<=[a-z]{2})!+(?=\s|$)/g, '')
    .replace(new RegExp(`^(?:a|an|the)\\s+(?=[a-z]{2})(?!(?:${FUNCTIONS})\\b)`), '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** The answer when it is plain words, a hyphen inside one read as a space; null when it holds a digit, a sign or a formula. */
export function wordKey(text: string): string | null {
  const key = looseKey(text)
    .replace(/([a-zà-ɏ]{3,})-(?=[a-zà-ɏ])/g, '$1 ')
    .replace(/(?<![a-zà-ɏ])([a-zà-ɏ]{1,2})-(?=[a-zà-ɏ]{3})/g, '$1 ')
  if (!/^[a-zà-ɏ ]+$/.test(key) || new RegExp(`(?<![a-z])(?:${FUNCTIONS})[a-z]?(?![a-z])`).test(key)) return null
  return key
}

/** A formula or a sign answer in plain-keyboard characters, without the spaces and parentheses that change nothing. */
function symbolKey(text: string): string {
  let s = text
    .replace(/(\d)(?=[¼-¾⅐-⅞])/g, '$1 ')
    .replace(/[¼-¾⅐-⅞]/g, (f) => f.normalize('NFKC'))
    .replace(RAISED, (r) => `^(${lettersOnly(r)})`)
    .replace(LOWERED, (r) => `_${lettersOnly(r)}`)
  s = withoutApostrophes(plain(s))
    .replace(/[°º˚]/g, ' deg ')
    .replace(/(\d) ?(?:degrees?|deg)\b/g, '$1deg')
    .replace(/[α-ϕ]/g, (c) => (GREEK[c] ? ` ${GREEK[c]} ` : c))
    .replace(/[∆Δ]/g, ' delta ')
    .replace(/[÷⁄∕]/g, '/')
    .replace(/\*\*/g, '^')
    .replace(/[×·⋅∙•]/g, '*')
    .replace(/(\d) ?x ?(?=10(?:\^|\b))/g, '$1*')
    .replace(/√/g, 'sqrt')
    .replace(/≤|=</g, '<=')
    .replace(/≥|=>/g, '>=')
    .replace(/≠|=\/=/g, '!=')
    .replace(/→/g, '->')
    .replace(/±|\+\/-/g, '+-')
    .replace(/\b(?:negative|minus) (?=infinity\b)/g, '-')
    .replace(/∞|\binfinity\b/g, 'inf')
    .replace(/\{/g, '(')
    .replace(/\}/g, ')')
    .replace(/[.,;:?]+$/, '')
    // log2(8) and log2 8 have the base 2; log 28 has not.
    .replace(/log(\d+)(?=[ (])/g, 'log_$1')
    .replace(/_(?!\d)|(?<!log)_/g, '')
    .replace(/(log(?:_\d+)?|ln) (\d+)(?![\d.])/g, '$1($2)')
    .replace(/(?<![\d.])0(?=\.\d)/g, '')
    .replace(/(\d) (?=[\d.])/g, '$1\u0001')
    .replace(/ /g, '')
    .replace(/\u0001/g, ' ')
  if (/^-?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(s)) s = s.replace(/,/g, '')
  s = s.replace(/(?<!\d)\*|\*(?!\d)/g, '')
  const atom = `(?:[a-z]|${GREEK_NAMES})`
  for (let i = 0; i < 2; i++) {
    s = s
      .replace(new RegExp(`\\^\\(([-+]?(?:\\d+|${atom}))\\)(?!\\d)`, 'g'), '^$1')
      .replace(new RegExp(`(?<!\\d)\\(((?:sqrt)?\\d+(?:\\.\\d+)?|sqrt${atom})\\)(?![\\d^])`, 'g'), '$1')
      .replace(new RegExp(`(?<=sqrt)\\((\\d+(?:\\.\\d+)?)\\)(?![\\d^])`, 'g'), '$1')
      .replace(new RegExp(`\\((${atom})\\)(?!\\d)`, 'g'), '$1')
      .replace(new RegExp(`(?<=${FUNCTIONS})\\((\\d*${atom})\\)(?![\\d^])`, 'g'), '$1')
  }
  // (3/4)π and 3/4 π are 3π/4.
  return s.replace(/(?:\((\d+)\/(\d+)\)|(?<![\d./])(\d+)\/(\d+))pi(?![a-z\d])/g, (_, a, b, c, d) => `${a ?? c}pi/${b ?? d}`).replace(/(?<![\d.])1pi/g, 'pi')
}

/** A chemical formula or ion as printed: Ca²⁺, SO₄²⁻, (NH₄)₂S; not A or x². */
const FORMULA = /^\(?[A-Z][a-z]?(?:[A-Z][a-z]?|[()₀-₉\d])*(?:\^?\(?[⁰¹²³⁴-⁹\d]*[⁺⁻+-]\)?)?$/
/** An electron configuration: 1s² 2s² 2p⁴, [Ne] 3s¹. */
const CONFIGURATION = /^(?:\[[A-Z][a-z]\] ?)?(?:\d[spdf]\^?[⁰¹²³⁴-⁹\d]{1,2} ?)+$/

/**
 * Formulas typed flat: SO42-, SO4 2-, SO4^2- and SO4-2 are SO₄²⁻; 1s2 2s2 is 1s² 2s². The charge written sign first
 * keeps its place apart, so NO-2 is not NO₂⁻.
 */
function formulaKeys(text: string, printed: boolean): string[] {
  const t = text.trim().replace(/\s+/g, ' ').replace(/[.,;?]+$/, '')
  if (printed && !FORMULA.test(t) && !CONFIGURATION.test(t)) return []
  const s = t
    .replace(RAISED, (r) => `^${lettersOnly(r)}`)
    .replace(LOWERED, (r) => lettersOnly(r))
    .replace(/[−–—]/g, '-')
    .replace(/[_{}]/g, '')
    .toLowerCase()
  const flat = s.replace(/\(([\d+-]+)\)$/, '$1').replace(/[ ^]/g, '')
  const keys = [`flat ${flat.replace(/--$/, '2-').replace(/\+\+$/, '2+')}`]
  const charge = /^(.*?)(?:[ ^]\(?(\d*)([+-])(\d*)\)?|()([+-])(\d+))$/.exec(s)
  if (charge) {
    const n = charge[2] || charge[4] || charge[7] || ''
    keys.push(`ion ${charge[1]!.replace(/[ ^]/g, '')} ${n === '1' ? '' : n}${charge[3] ?? charge[6]}`)
  }
  // The sublevels in another order are the same configuration: [Ar] 3d6 4s2.
  const levels = s.replace(/^\[[a-z]+\] ?/, '').split(' ')
  if (levels.length > 1 && levels.every((l) => /^\d[spdf]\^?\d{1,2}$/.test(l))) keys.push(`levels ${/^\[[a-z]+\]/.exec(s)?.[0] ?? ''} ${levels.map((l) => l.replace('^', '')).sort().join(' ')}`)
  return keys
}

/** The name of a Greek letter or of ∞ among plain words: "pi", "delta H". A card may print the sign. */
const SIGN_NAME = new RegExp(`(?<![a-z])(?:${[...new Set(Object.values(GREEK))].join('|')}|infinity|inf)(?![a-z])`, 'i')

/** The keys of an answer; none when there is nothing in it. `printed`: the card's answer, not hers. */
export function answerKeys(text: string, printed = false): string[] {
  const loose = looseKey(text)
  if (!/[^\s.,;:!?()[\]{}'-]/.test(loose)) return []
  const words = wordKey(text)
  if (words !== null) return [`loose ${loose}`, `words ${words}`, ...(SIGN_NAME.test(text) ? [`signs ${symbolKey(text)}`] : [])]
  return [`loose ${loose}`, `signs ${symbolKey(text)}`, ...formulaKeys(text, printed)]
}

// ---------------------------------------------------------------------------------------------------------------
// The note on a card
// ---------------------------------------------------------------------------------------------------------------

const NOT_WORDS = new RegExp(`^(?:${FUNCTIONS}|${GREEK_NAMES})[a-z]?$`)
/** The words of a text that are words, not functions, letters or formulas. */
const realWords = (text: string) => (text.toLowerCase().match(/[a-zà-ɏ]{3,}/g) ?? []).filter((w) => !NOT_WORDS.test(w))

/** Words beside a formula: "add the exponents", not "sin θ" and not a question that belongs to it ("how many"). */
const isNote = (text: string) => realWords(text).length > 0 && text.trim().split(/\s+/).length > 1 && !/^\s*(?:how|which|what|when|where|why)\b/i.test(text)

/** "logₐ(xy) - product rule" → "logₐ(xy)"; "0, because a⁰ = 1" → "0". A minus sign or a list is left alone. */
function withoutNote(text: string): string | null {
  let depth = 0
  for (let i = 1; i < text.length; i++) {
    const c = text[i]!
    if ('([{'.includes(c)) depth++
    else if (')]}'.includes(c)) depth--
    if (depth !== 0) continue
    const sep = /^(?: [-−–—] |[,:;] )/.exec(text.slice(i))?.[0]
    if (!sep) continue
    const before = text.slice(0, i).trim()
    const rest = text.slice(i + sep.length)
    const dash = sep.startsWith(' ')
    // "work = force - friction" is a formula in words; "Pythagorean identity, tan form" is all one name.
    const words = realWords(before).length > 0
    if (before && !(words && (!dash || before.includes('='))) && isNote(dash ? rest : rest.split(/[,:;] /)[0]!)) return before
  }
  return null
}

/** Charges of a name, states of a formula: these parentheses are part of the answer. */
function belongs(before: string, inside: string, after: string): boolean {
  if (/^[ivx]+$/i.test(inside) && (inside.length > 1 || /^\s+[a-z]/i.test(after) || /(?:copper|gold|mercury)$/i.test(before))) return true
  return /^(?:aq|s|l|g)$/.test(inside) && /(?:^|\s)[A-Z][A-Za-z]*[A-Z0-9₀-₉)]\w*$/.test(before)
}

/** "Wavelength (λ)" → "Wavelength"; "sin(A + B)" and "2 (x + 3)" stay whole. The note may give the answer another way. */
function withoutAsides(text: string): string[] {
  const others: string[] = []
  const bare = text.replace(/\s+\(([^()]*)\)(?=[\s.,;:]|$)/g, (whole, inside: string, at: number) => {
    const before = text.slice(0, at)
    const after = text.slice(at + whole.length)
    const lastWord = /[A-Za-zÀ-ɏ]+$/.exec(before)?.[0] ?? ''
    const beside = realWords(inside).length > 0 || /^or\s/.test(inside) || realWords(lastWord).length > 0 || before.endsWith('°')
    if (!before.trim() || /[-+*/·×=<>^]$/.test(before) || !beside || belongs(before, inside, after)) return whole
    const same = /^(?:also called|also|or)\s+(.*)$/.exec(inside)
    if (same) others.push(...same[1]!.split(', '))
    else if (/^\d+°$/.test(before) && /π/.test(inside)) others.push(inside)
    return ' '
  })
  if (bare === text) return []
  const main = bare.replace(/\s+/g, ' ').trim()
  // "(also called ethanoate)" beside a formula is not another way to write the formula.
  return [main, ...others.filter((o) => (wordKey(o) === null) === (wordKey(main) === null))]
}

/**
 * Her answer without an aside she added, "hydrogen bond (H bond)"; null when there is none. "oxygen (or nitrogen)" and an
 * aside that is the answer of another card say two things, so they stay whole.
 */
export function withoutHerAside(text: string, rivals: readonly string[]): string | null {
  const main = withoutAsides(text.trim())[0]
  if (!main) return null
  const others = new Set(rivals.flatMap((r) => answerKeys(r)))
  const doubled = [...text.matchAll(/\(([^()]*)\)/g)].some(([, inside]) => /^\s*(?:or|and|also|maybe)\b|\?/i.test(inside!) || answerKeys(inside!).some((k) => others.has(k)))
  return doubled ? null : main
}

/** Every text that is the answer of a card: all of it, and without its note. */
export function cardAnswers(expected: string): string[] {
  const text = expected.trim()
  const note = withoutNote(text)
  return [...new Set([text, ...(note ? [note] : []), ...withoutAsides(text), ...(note ? withoutAsides(note) : [])])].filter((t) => t !== '')
}
