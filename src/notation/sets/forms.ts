/**
 * The other ways to type a set: a label in front ("Domain:", "x ∈"), the full stop a phone adds, ">" and "=" the
 * other way round, "{x ∈ ℝ | …}", "such that", f(x) for y. Everything is rewritten in place, blanks for what is left
 * out, so a position in the result is the same position in the text she typed.
 */

const blank = (s: string) => ' '.repeat(s.length)
const keep = (s: string, text: string) => text.padEnd(s.length)

const REALS = String.raw`(?:ℝ|(?:the\s+)?(?:reals|real\s+numbers?)(?![A-Za-z])|R(?![A-Za-z]))`
/** "Domain:", "D =", "Range is", "x ∈", "y in", "f(x) ∈", "x =" (before a set, not before a number). */
const LABEL = new RegExp(
  String.raw`^\s*(?:(?:the\s+)?(?:domain|range|solution(?:\s+set)?|answer|interval|increasing|decreasing)(?:\s+(?:of\s+[a-z]|on))?\s*(?::|=|\bis\b|\bon\b)\s*` +
    String.raw`|[DR]\s*[:=]\s*|[A-Z]\s*[:=]\s*(?=[∅ℝ])` +
    String.raw`|(?:[a-z]|f\s*\(\s*x\s*\))\s*(?:∈|\b(?:is\s+)?in\b|[:=])\s*(?=[[({]))`,
  'i',
)

/** Same length as `text`; the number of the first changed character does not move. */
export function plainSetForms(text: string): string {
  let t = text
    .replace(/[\u00a0\u2009\u202f]/g, ' ')
    .replace(/[≤⩽≦]/g, '≤')
    .replace(/[≥⩾≧]/g, '≥')
    // "=<", "< =" and "<_" are ≤.
    .replace(/<\s+=|=<(?!=)|<_/g, (m) => keep(m, '<='))
    .replace(/>\s+=|=>(?!=)|>_/g, (m) => keep(m, '>='))
    .replace(/(?<!\.)\.\s*$/, blank)
    .replace(/\bsuch\s+that\b/i, (m) => keep(m, '|'))
    .replace(/\bf\s*\(\s*x\s*\)(?=\s*(?:[<>=≤≥≠!∈]|$|\s(?:and|or)\b))/gi, (m) => keep(m, 'y'))
  t = t.replace(/(\{\s*)f\s*\(\s*x\s*\)(?=\s*[|:∣])/i, (m, head: string) => keep(m, `${head}y`))
  t = t.replace(new RegExp(String.raw`(\{\s*[a-z]\s*)((?:∈|\bin\b)\s*${REALS})(?=\s*[|:∣,])`, 'gi'), (_m, head: string, tail: string) => head + blank(tail))
  const label = LABEL.exec(t)
  if (label && t.slice(label[0].length).trim()) t = blank(label[0]) + t.slice(label[0].length)
  return t
}

/** "½" as its two numbers, ["1", "2"]. */
export function smallFraction(c: string): [n: string, d: string] | null {
  const m = /^[½⅓⅔¼¾⅕-⅞]$/.test(c) ? /^(\d+)\u2044(\d+)$/.exec(c.normalize('NFKC')) : null
  return m ? [m[1]!, m[2]!] : null
}

const NOTHING = /^\s*(?:\{\s*\}|∅|d\.?n\.?e\.?|none|no\s+(?:real\s+)?solutions?|(?:the\s+)?empty(?:\s+set)?|nothing)\s*$/i
/** "none", "no solution", "∅", "{}", "DNE": the empty set. */
export function saysNothing(text: string): boolean {
  return NOTHING.test(plainSetForms(text))
}

const NUMBERS = String.raw`(?:real\s+numbers?|numbers?|reals?|real\s+values?|values?|real)(?:\s+(?:of\s+)?[a-z])?`
const EVERYTHING = new RegExp(
  String.raw`^\s*(?:(?:[a-z]\s*(?:∈|is|in|is\s+in|can\s+be|=)\s*)?(?:(?:all|any|every|a)(?:\s+of)?(?:\s+the)?\s+${NUMBERS}|${REALS}|everything|anything|real\s+numbers?|all(?:\s+[xy])?))\s*$`,
  'i',
)
/** "all real numbers", "any real number", "ℝ", "x ∈ ℝ", "everything". */
export function saysEverything(text: string): boolean {
  return EVERYTHING.test(plainSetForms(text))
}
