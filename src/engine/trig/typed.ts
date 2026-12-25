/**
 * What she types around an answer, read the same way by every trig reader: the full stop a phone adds at the end, the
 * name in front ("x ≈ 39.02", "m∠C = 59°", "T(8) = 85.5", "area: 194.0"), and the unit behind it ("18.6 units",
 * "194 sq. ft."). None of it changes the value.
 */

/** Without the final full stop ("√29.", "240°, 300°."). Three dots stay: they mean "and so on". */
export function dropFinalStop(text: string): string {
  const t = text.trim()
  return /[^.\s]\s*\.$/.test(t) ? t.slice(0, -1).trim() : t
}

// ---------------------------------------------------------------------------
// The name in front
// ---------------------------------------------------------------------------

/** Words a name is made of. A word that is not here ("twice", "not") may change the value, so it is no name. */
const NAME_WORDS = new Set(
  (
    'the my a an of answer value exact final total angle angles side length arc area sector period amplitude height width measure ' +
    'hypotenuse leg opposite adjacent radius time distance depth temperature reference coterminal acute obtuse largest first second third every ' +
    'solution solutions theta phase shift midline range asymptote asymptotes vertical x-intercept x-intercepts key points'
  ).split(' '),
)

/** Is this the name of an answer: "x", "x₁", "A", "∠C", "m∠ABC", "angle C", "T(8)", "arc length"? Never "2x" or "x²". */
export function isAnswerName(text: string): boolean {
  const t = text.trim()
  if (/^[A-Za-zθ]{1,3}$/.test(t)) return true
  if (/^[A-Za-zθ]\s*(?:_?\d|[₀-₉])$/.test(t)) return true
  if (/^m?\s*(?:∠|<)\s*[A-Za-zθ]{1,3}$/.test(t)) return true
  // A function's value, "h(3)": x(3) and y(3) could be products.
  if (/^[a-wA-W]\s*\(\s*[^()=]+\s*\)$/.test(t)) return true
  const words = t.split(/\s+/)
  const last = words.at(-1)!
  const named = words.length > 1 && /^[A-Za-zθ]{1,3}$/.test(last) ? words.slice(0, -1) : words
  return named.every((w) => NAME_WORDS.has(w.toLowerCase()))
}

/** "=", or a sign for "about", which a rounded answer takes. */
const SEPARATOR = /(?:\s*[=≈≅≃~])+\s*/

/**
 * Her answer cut at its sign: ["x", "39.02"] for "x ≈ 39.02", "x is 39.02" and "x: 39.02". One piece: there is no name
 * in front. More than two: she wrote more than one sign.
 */
export function cutAtSign(text: string): string[] {
  const bits = text.split(SEPARATOR)
  if (bits.length > 1) return bits.map((b) => b.trim())
  const said = /^(.+?)(?:\s+(?:is|equals)\s+|\s*:\s*)(.+)$/i.exec(text)
  return said && isAnswerName(said[1]!) ? [said[1]!.trim(), said[2]!.trim()] : [text]
}

// ---------------------------------------------------------------------------
// The unit behind
// ---------------------------------------------------------------------------

const UNIT_WORDS: readonly [string, RegExp][] = [
  ['unit', /^units?$/],
  ['in', /^(?:in|inch|inches|["″”])$/],
  ['ft', /^(?:ft|foot|feet|['′’])$/],
  ['cm', /^(?:cms?|centimet(?:er|re)s?)$/],
  ['m', /^(?:m|met(?:er|re)s?)$/],
  ['s', /^(?:s|secs?|seconds?)$/],
  ['min', /^(?:mins?|minutes?)$/],
  ['h', /^(?:h|hrs?|hours?)$/],
  ['day', /^days?$/],
  ['month', /^months?$/],
  ['°F', /^(?:(?:°|degrees?|deg)\s*(?:f|fahrenheit)|fahrenheit)$/],
]

/** The unit a phrase names, squared or not: "sq. ft.", "feet²" and "square feet" are all "ft²". */
function unitOf(phrase: string): string | null {
  let t = phrase.replace(/\./g, '').trim().toLowerCase()
  let square = false
  const front = /^(?:square|sq)\s*(?=[a-z])/.exec(t)
  const back = /\s*(?:\^\s*\(?\s*2\s*\)?|²|2|\s+squared)$/.exec(t)
  if (front) t = t.slice(front[0].length)
  else if (back) t = t.slice(0, back.index)
  square = Boolean(front ?? back)
  const hit = UNIT_WORDS.find(([, words]) => words.test(t.trim()))
  return hit ? `${hit[0]}${square ? '²' : ''}` : null
}

/** A number (or its closing parenthesis, π, °), then a phrase that starts like a unit. */
const TRAILING = /^(.*(?:\d|\)|π|pi))\s*([°a-z"'″′”’][^()+*/]*(?:\(\s*2\s*\))?)$/is

/**
 * Her answer without its unit. `units` are the words this answer takes, in any of their spellings. A unit of another
 * kind (cm where the answer is an area) is reported, not dropped.
 */
export function cutUnit(text: string, units: readonly string[]): { text: string; wrongUnit: string | null } {
  const sorted = [...units].sort((a, b) => b.length - a.length)
  for (const u of sorted) {
    const esc = u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
    const m = new RegExp(`^(.*(?:\\d|\\)|π|pi|°))\\s*${esc}\\.?$`, 'i').exec(text)
    if (m) return { text: m[1]!.trim(), wrongUnit: null }
  }
  const m = TRAILING.exec(text)
  const hers = m && unitOf(m[2]!)
  if (!m || !hers) return { text, wrongUnit: null }
  if (units.some((u) => unitOf(u) === hers)) return { text: m[1]!.trim(), wrongUnit: null }
  return { text, wrongUnit: m[2]!.trim() }
}

// ---------------------------------------------------------------------------
// Mixed numbers
// ---------------------------------------------------------------------------

/** A whole number, a space and a proper fraction at `from`: "4 1/2". Null when it is not a mixed number. */
export function mixedNumberAt(text: string, from: number): { whole: number; top: number; bottom: number; length: number } | null {
  if (/[√^/.\d]\s*$/.test(text.slice(0, from))) return null
  const m = /^(\d{1,6})\s+(\d{1,6})\s*\/\s*(\d{1,6})(?![\d.])/.exec(text.slice(from))
  if (!m) return null
  const [whole, top, bottom] = [Number(m[1]), Number(m[2]), Number(m[3])]
  return top > 0 && top < bottom ? { whole, top, bottom, length: m[0].length } : null
}
