/**
 * Reading and comparing numbers: the exact ones (a fraction, a simplest radical, a multiple of π) and the rounded ones.
 * Every kind of part that holds a number goes through here, so "3√2", "(3√2, 5)" and a box of a matrix are judged alike.
 */
import { parseSigFigNumeral } from '@/engine'
import { ratAbs, ratCmp, ratEq, ratFirstPlace, ratFromDec, ratMul, ratSub, rat, roundRatToPlace, type Rat } from '@/engine/sigfigs/decimal'
import { sigFigDec } from '@/engine/sigfigs/parse'
import { MIXED_SPACE, SIDE_BY_SIDE, approxValue, geoQty, geoSum, readGeoAnswer, sameGeoValue, type GeoQty, type GeoValue } from '../modules/geometry/answer'
import { plainSigns } from './expr'
import { figuresPhrase, gcd, placesPhrase, ratOfNumber } from './format'
import type { AnswerWord } from './types'

// ---------------------------------------------------------------------------
// What stands around a number: a name, a unit, a dollar sign, thousands commas
// ---------------------------------------------------------------------------

/** "x =", "m∠A =", "|v| =", "f(3) =", "f(−2) =", "a_1 =", "sin(A) =", "Δx ≈". Never "2x =": that is an equation, not a name. */
const NAME = /^\s*(?:(?:m\s*)?∠\s*[A-Za-z0-9]{1,3}|\|{1,2}\s*[A-Za-zα-ωΔ]{1,3}\s*\|{1,2}|[A-Za-zα-ωΑ-ΩΔ][A-Za-z0-9_'′″₀-₉]{0,8}(?:\s*\(\s*[-−–]?[A-Za-zα-ω0-9°\s]{1,6}\))?)\s*[=≈~]\s*/

/** The value after a name; a name with nothing after it is left as "". */
export function dropName(text: string): string {
  return text.replace(NAME, '')
}

/** Units written out, and the shorter names of two of them, as the symbols the parts print. */
const SPELLED: Readonly<Record<string, string>> = {
  foot: 'ft', feet: 'ft', inch: 'in', inches: 'in', yard: 'yd', mile: 'mi', mph: 'mi/h', kph: 'km/h', kmh: 'km/h',
  meter: 'm', metre: 'm', kilometer: 'km', kilometre: 'km', centimeter: 'cm', centimetre: 'cm', millimeter: 'mm', millimetre: 'mm',
  pound: 'lb', ounce: 'oz', gram: 'g', kilogram: 'kg', milligram: 'mg', newton: 'n', joule: 'j', kilojoule: 'kj', watt: 'w', volt: 'v',
  second: 's', sec: 's', minute: 'min', hour: 'h', hr: 'h', liter: 'l', litre: 'l', milliliter: 'ml', millilitre: 'ml', mole: 'mol', atmosphere: 'atm', kelvin: 'k', celsius: 'c', fahrenheit: 'f',
}

const symbolOf = (word: string): string => SPELLED[word] ?? (word.length > 2 && word.endsWith('s') ? (SPELLED[word.slice(0, -1)] ?? word) : word)

/** A unit without what may be written in more than one way: "ft·lb", "ft lb", "ft-lb" and "foot-pounds" are one. */
const unitKey = (u: string): string =>
  u
    .toLowerCase()
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (run) => `^${[...run].map((c) => (c === '⁻' ? '-' : String('⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)))).join('')}`)
    .replace(/[·⋅×]/g, '*')
    .replace(/[−–‐‑]/g, '-')
    .replace(/\s+per\s+/g, '/')
    .replace(/\b(?:sq(?:uare|\.)?)\s+(\p{L}+)/gu, '$1^2')
    .replace(/\bcu(?:bic|\.)?\s+(\p{L}+)/gu, '$1^3')
    .replace(/(\p{L})\s*-\s*(?=\p{L})/gu, '$1 ')
    .replace(/\p{L}+/gu, symbolOf)
    .replace(/[\s().*^°]/g, '')

const SHORT_FORMS: Readonly<Record<string, RegExp>> = {
  'mol/l': /^(.*[^\p{L}\s])\s*(?:M|molar)$/u,
  times: /^(.*[^\p{L}\s])\s*(?:x|×|times)(?:\s+(?:as\s+(?:large|big|much|many|high|great)|larger|bigger|more|higher|greater))?$/iu,
}

/** The part's own unit typed after the number. It is printed beside the box, so she need not type it, but may. */
export function dropUnit(text: string, unit: string | undefined): string {
  // Phones have two look-alikes of the degree sign, and one of them counts as a letter.
  const t = text.trim().replace(/[º˚]/g, '°')
  if (!unit) return t
  const wanted = unitKey(unit)
  if (!wanted) return t
  // The two short ways a unit is written that share no letter with it: 0.43 M is 0.43 mol/L, and 43x is 43 times.
  const short = SHORT_FORMS[wanted]?.exec(t)
  if (short) return short[1]!.trim()
  // The key of °C is that of C, so the search below stops at the letter: the degree sign in front of it goes here.
  const bare = (s: string): string => (unit.startsWith('°') ? s.trim().replace(/\s*(?:°|deg(?:rees?)?\.?)$/i, '') : s.trim())
  // Try every place where the number could end, longest number first, so "5 m" and "5m" both lose the m.
  for (let i = t.length - 1; i > 0; i--) {
    const tail = t.slice(i)
    if (/^[\d.]/.test(tail)) continue
    // Not in the middle of a word: the m of "km" is not a meter.
    if (/^\p{L}/u.test(tail) && /[^π\P{L}]/u.test(t[i - 1]!)) continue
    const key = unitKey(tail)
    if (key !== '' && (key === wanted || (wanted.length > 1 && (`${key}s` === wanted || key === `${wanted}s`)))) return bare(t.slice(0, i))
  }
  return bare(t)
}

/** Her entry without the unit she typed, whatever the unit is: for showing it with the part's own unit behind it. */
export function dropTypedUnit(text: string, unit: string | undefined): string {
  return unit === '°' ? text.replace(/\s*(?:[°º˚]|deg(?:rees?)?)\s*$/i, '').trim() : dropUnit(text, unit)
}

const RADIANS = /(?<=[\dπ)\s.])\s*rad(?:ian)?s?\b\.?(?=\s*(?:$|[,;)\]}⟩]|and\b|or\b))/gi

/** An entry without the word "rad" after its numbers, or null when it is not there. */
export function dropRadians(text: string): string | null {
  const bare = text.replace(RADIANS, '')
  return bare === text ? null : bare
}

/** North, south, east or west beside a number: "336.1 E", "N 77.6 E", "77.6° east of north". */
export function hasCompass(text: string): boolean {
  return /\d/.test(text) && (/(?<![\p{L}])(?:[NS][EW]?|[EW])(?![\p{L}])/u.test(text) || /\b(?:north|south|east|west)/i.test(text))
}

/** "12,000" and "1,234.5": commas that only group digits. A list is split before this is called. */
export function dropCommas(text: string): string {
  return /(?:^|[^\d.,])\d{1,3}(?:,\d{3})+(?![\d,])/.test(text) ? text.replace(/(\d),(?=\d{3}(?!\d))/g, '$1') : text
}

/** A typed number without the things around it that are not part of it. */
export function bareNumber(text: string, unit?: string): string {
  // Phones have two look-alikes of the degree sign.
  let t = dropName(text.replace(/[\u00a0\u2009\u202f]/g, ' ').replace(/[º˚]/g, '°')).trim()
  // "≈ 12.3" says that it is rounded, which the question asked for.
  t = t.replace(/^[≈~]\s*/, '')
  t = dropUnit(t, unit)
  t = t.replace(/^([-−–+]?)\s*\$\s*/, '$1').replace(/\s*%$/, '')
  return dropCommas(t).trim()
}

// ---------------------------------------------------------------------------
// Word answers
// ---------------------------------------------------------------------------

const WORD_PATTERNS: readonly (readonly [RegExp, AnswerWord])[] = [
  [/^(?:\+|positive\s+)?\s*(?:∞|inf|infty|infinity|oo)$/, '∞'],
  [/^(?:-|negative\s+|minus\s+)\s*(?:∞|inf|infty|infinity|oo)$/, '-∞'],
  [/^(?:dne|d\.n\.e|does\s*n[o']t\s+exist|does\s+not\s+exist|doesnt\s+exist|no\s+limit|the\s+limit\s+does\s+not\s+exist)$/, 'does not exist'],
  [/^(?:undefined|undef|und|not\s+defined|no\s+value)$/, 'undefined'],
  [/^(?:no\s+real\s+(?:solutions?|roots?|answers?|zeros?)|not\s+(?:a\s+)?real(?:\s+number)?|nonreal)$/, 'no real solution'],
  [/^(?:no\s+(?:solutions?|answers?|roots?|zeros?)|none|n\/a|∅|\{\s*\}|empty(?:\s+set)?|the\s+empty\s+set|inconsistent)$/, 'no solution'],
  [/^(?:infinitely\s+many(?:\s+solutions?)?|infinite(?:\s+(?:number\s+of\s+)?solutions?)?|infinite\s+many(?:\s+solutions?)?|dependent)$/, 'infinitely many'],
]

/** The word she typed, in the spelling the buttons use; null when it is not one of the words. */
export function readWord(text: string): AnswerWord | null {
  const t = dropName(text)
    .trim()
    .toLowerCase()
    .replace(/[−–—]/g, '-')
    .replace(/[’`]/g, "'")
    .replace(/[.!]$/, '')
    .replace(/\s+/g, ' ')
  for (const [pattern, word] of WORD_PATTERNS) if (pattern.test(t)) return word
  return null
}

/** Words that say the same thing on a part that offers only one of them. */
const ALIKE: readonly (readonly AnswerWord[])[] = [
  ['does not exist', 'undefined', 'no solution', 'no real solution'],
]

/** On a limit these two say the same thing, even where a part offers both. */
export const sameWord = (a: AnswerWord, b: AnswerWord): boolean => a === b || (['does not exist', 'undefined'].includes(a) && ['does not exist', 'undefined'].includes(b))

/** Her word as one of the words this part knows, or null when the part has no such answer. */
export function settleWord(word: AnswerWord, known: readonly AnswerWord[]): AnswerWord | null {
  if (known.includes(word)) return word
  for (const group of ALIKE) {
    if (!group.includes(word)) continue
    const there = group.filter((w) => known.includes(w))
    if (there.length === 1) return there[0]!
  }
  return null
}

// ---------------------------------------------------------------------------
// Exact numbers
// ---------------------------------------------------------------------------

export type NumberValue = Extract<GeoValue, { kind: 'qty' | 'sum' }>

export interface ExactRead {
  value: NumberValue
  /** What to change about how it is written, when it is not in simplest form. */
  note?: string
  /** She typed a degree sign (or the word). */
  degrees: boolean
  /** A decimal, as she typed it: its value and how many digits follow the point. */
  decimal?: { value: number; places: number }
  approx: number
}

export type ExactParse = { ok: true; read: ExactRead } | { ok: false; message: string }

export interface ExactOptions {
  /** Read unlike terms added together (4π − 8) as one value. */
  sum?: boolean
  ratio?: boolean
  unit?: string
}

const POWER_LEFT = 'That is still a power. Multiply it out, and write the number with all its digits.'
export const ONE_NUMBER = 'Type one number: a whole number, a fraction, a decimal, or a simplest radical.'

/** The geometry reader speaks of lengths and of x; here the number may be anything. */
function friendly(message: string): string {
  if (/square root of a negative/.test(message)) return 'A square root of a negative number is not a real number. Check the sign under the root.'
  if (/inside a square root/.test(message)) return 'That has a root inside a root. Write it with one root at a time.'
  if (/Write a single number/.test(message)) return 'Write a single number: combine the terms into one fraction, decimal or radical.'
  if (/Type an integer/.test(message)) return message.replace(/Type an integer.*$/, ONE_NUMBER)
  if (/point has two|parentheses around it/.test(message)) return ONE_NUMBER
  return message
}

const qtyValue = (q: GeoQty): NumberValue => ({ kind: 'qty', q })

const spaceInside = (text: string): string => (/\d\s+\d+\s*\//.test(text) ? MIXED_SPACE : SIDE_BY_SIDE)

export function readExact(raw: string, opts: ExactOptions = {}): ExactParse {
  const text = bareNumber(raw, opts.unit === '°' ? undefined : opts.unit)
  if (text === '') return { ok: false, message: raw.trim() === '' ? 'Type your answer first.' : 'Type the number after the equals sign.' }
  if (/=/.test(text)) return { ok: false, message: 'Type only the number, without an equation around it.' }
  // A phone ends an entry with a period.
  const s = plainSigns(text).replace(/(?<!\.)\.\s*$/, '')

  // 1 1/2 is one and a half. Read as a product it would be one half, and a right answer would come out wrong.
  const mixed = /^([-+]?)\s*(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(s)
  if (mixed) {
    const [, sign, whole, top, bottom] = mixed
    const w = Number(whole)
    const n = Number(top)
    const d = Number(bottom)
    if (d === 0) return { ok: false, message: 'Division by zero is not a number.' }
    const value = qtyValue(geoQty((sign === '-' ? -1 : 1) * (w * d + n), d, 1))
    const tidy = n < d && gcd(n, d) === 1
    return done(value, s, false, tidy ? undefined : 'The fraction part of that mixed number can be written more simply.')
  }
  if (/\d\s+[\d.]/.test(s)) return { ok: false, message: spaceInside(s) }

  // More decimal places than the reader keeps: only a calculator display, so compare it as a decimal.
  const long = /^([-+]?)(\d*)\.(\d{9,})\s*°?$/.exec(s)
  if (long) {
    const value = Number(`${long[1] === '-' ? '-' : ''}${long[2] || '0'}.${long[3]}`)
    const r = ratOfNumber(value)
    const n = Number(r.n)
    const d = Number(r.d)
    const exact = Number.isSafeInteger(n) && Number.isSafeInteger(d)
    return { ok: true, read: { value: qtyValue(exact ? { n, d, rad: 1 } : { n: Number.NaN, d: 1, rad: 1 }), degrees: /°/.test(s), decimal: { value, places: long[3]!.length }, approx: value } }
  }

  // 1.2 x 10^6 and 1.2e6, which the geometry reader does not know.
  const power = parseSigFigNumeral(text)
  if (power.ok && power.numeral.scientific) {
    const r = ratFromDec(sigFigDec(power.numeral))
    const [n, d] = [Number(r.n), Number(r.d)]
    if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d)) return { ok: false, message: 'That number is longer than this problem needs.' }
    return { ok: true, read: { value: qtyValue({ n, d, rad: 1 }), degrees: false, approx: n / d } }
  }

  const g = readGeoAnswer(s, { sum: opts.sum === true, ratio: opts.ratio === true })
  if (!g.ok) {
    if (/^[-+]?\d+(?:\.\d+)?\s*\^\s*\(?\s*[-+]?\d+\s*\)?$/.test(s)) return { ok: false, message: POWER_LEFT }
    const withUnit = opts.unit !== undefined && /can’t read/.test(g.message) && /^[-+]?[\d.]/.test(s)
    return { ok: false, message: withUnit ? 'Type only the number. Its unit is already printed after the box.' : friendly(g.message) }
  }
  if (g.value.kind !== 'qty' && g.value.kind !== 'sum') return { ok: false, message: ONE_NUMBER }
  return done(g.value, s, g.degrees === true, g.simplest ? plainNote(s, g.value, opts.ratio === true) : g.note)
}

function done(value: NumberValue, s: string, degrees: boolean, note?: string): ExactParse {
  const plain = /^[-+]?\s*\(?\s*[-+]?\s*(\d*)\.(\d+)\s*\)?\s*(?:°|deg(?:rees?)?)?$/i.exec(s)
  const approx = approxValue(value)!
  return {
    ok: true,
    read: { value, degrees, approx, ...(note ? { note } : {}), ...(plain ? { decimal: { value: approx, places: plain[2]!.length } } : {}) },
  }
}

/** A rational number that is not finished: 6/4, 10/2, 2·3. The geometry reader only checks the ones with a root or π. */
function plainNote(s: string, value: NumberValue, ratio: boolean): string | undefined {
  if (value.kind !== 'qty' || value.q.rad !== 1 || value.q.pi || ratio) return undefined
  const t = s.replace(/°|deg(?:rees?)?/gi, '').replace(/\s+/g, '')
  if (/^[-+]?\(?[-+]?(?:\d+\.?\d*|\.\d+)\)?$/.test(t)) return undefined
  const fraction = /^[-+]?\(?[-+]?\(?(\d+)\)?\/\(?[-+]?(\d+)\)?\)?$/.exec(t)
  if (fraction) {
    const n = Number(fraction[1])
    const d = Number(fraction[2])
    if (d !== 1 && n !== 0 && gcd(n, d) === 1) return (t.match(/-/g) ?? []).length > 1 ? 'Two minus signs cancel. Write the fraction without them.' : undefined
    return `${fraction[1]}/${fraction[2]} can be written more simply. Reduce the fraction.`
  }
  return 'Finish the arithmetic, so that one number is left.'
}

/** The parsed answer of a lesson: unreadable text there is the lesson's mistake. */
export function exactAnswer(text: string, opts: ExactOptions = {}): ExactRead {
  const r = readExact(text, { ...opts, sum: true })
  if (!r.ok) throw new Error(`parts: the answer “${text}” is not an exact number the reader knows: ${r.message}`)
  return r.read
}

/** Whether a number written out ends: 5/2 does, 1/3, √2 and π do not. */
function terminates(v: NumberValue): boolean {
  if (v.kind !== 'qty' || v.q.rad !== 1 || v.q.pi) return false
  let d = v.q.d
  for (const p of [2, 5]) while (d % p === 0) d /= p
  return d === 1
}

/** Her decimal is this exact number, rounded or cut off. */
export function isRoundedFrom(decimal: { value: number; places: number }, exact: NumberValue): boolean {
  const target = approxValue(exact)!
  if (decimal.value === 0 || !Number.isFinite(target)) return false
  const unit = 10 ** -decimal.places
  const off = Math.abs(decimal.value - target)
  // An answer that never ends cannot be typed as a decimal, so anything in the last place is a rounding of it. One that
  // does end (5/2) can: 2.6 is then simply a different number.
  if (!terminates(exact)) return off <= unit * 0.500001 || (off <= unit * 1.000001 && off <= 0.05 * Math.abs(target))
  const cut = Math.trunc(target / unit + Math.sign(target) * 1e-9) * unit
  return off <= unit * 0.500001 || Math.abs(decimal.value - cut) <= unit * 1e-6
}

export type ExactMatch =
  /** Equal and in simplest form. */
  | 'same'
  /** Equal, and the note says what to change. */
  | 'form'
  /** A decimal that rounds the exact number. */
  | 'rounded'
  | 'different'

export function matchExact(hers: ExactRead, answer: NumberValue): ExactMatch {
  if (sameGeoValue(hers.value, answer)) return hers.note ? 'form' : 'same'
  return hers.decimal && isRoundedFrom(hers.decimal, answer) ? 'rounded' : 'different'
}

export const GIVE_EXACT = 'That is a rounded decimal. Give the exact value: a fraction, a radical, or a multiple of π.'

// ---------------------------------------------------------------------------
// Angles
// ---------------------------------------------------------------------------

const termsOf = (v: NumberValue): GeoQty[] => (v.kind === 'qty' ? (v.q.n === 0 ? [] : [v.q]) : v.terms)

/** An angle in the other unit: degrees × π/180, or radians × 180/π (only for multiples of π). */
export function convertAngle(v: NumberValue, to: 'deg' | 'rad'): NumberValue | null {
  const terms = termsOf(v)
  if (terms.some((t) => (to === 'rad' ? t.pi === 1 : t.pi !== 1))) return null
  return geoSum(terms.map((t) => (to === 'rad' ? { n: t.n, d: t.d * 180, rad: t.rad, pi: 1 as const } : { n: t.n * 180, d: t.d, rad: t.rad })).map(lowest)) as NumberValue
}

function lowest(q: GeoQty): GeoQty {
  const g = gcd(q.n, q.d) || 1
  return { ...q, n: q.n / g, d: q.d / g }
}

/** How many half turns apart two angles are, when that is a whole number; otherwise null. */
export function halfTurns(a: NumberValue, b: NumberValue, unit: 'deg' | 'rad'): number | null {
  let diff: GeoValue
  try {
    diff = geoSum([...termsOf(a), ...termsOf(b).map((t) => ({ ...t, n: -t.n }))])
  } catch (e) {
    // A decimal with so many places (2.617993877991494) that the difference has no exact fraction here.
    if (e instanceof RangeError) return null
    throw e
  }
  if (diff.kind !== 'qty') return null
  if (diff.q.n === 0) return 0
  if (diff.q.rad !== 1 || (unit === 'rad') !== (diff.q.pi === 1)) return null
  const n = unit === 'deg' ? diff.q.n / (diff.q.d * 180) : diff.q.n / diff.q.d
  return Number.isInteger(n) ? n : null
}

export const ASKED_DEG = 'That angle is in radians. This part asks for degrees.'
export const ASKED_RAD = 'That angle is in degrees. This part asks for radians.'
export const NO_DEGREE_SIGN = 'Leave off the degree sign: this angle is in radians.'
export const IN_RANGE = 'Same direction, but give the one in the range asked.'

/** Her angle is the right one in the other unit, or a whole number of turns away. Null when it is neither. */
export function angleNote(hers: ExactRead, answer: NumberValue, unit: 'deg' | 'rad', oneTurn: boolean): string | null {
  const agrees = (v: NumberValue | null): boolean => {
    if (!v) return false
    const h = halfTurns(v, answer, unit)
    return h === 0 || (oneTurn && h !== null && h % 2 === 0)
  }
  const hasPi = termsOf(hers.value).some((t) => t.pi === 1)
  const other = unit === 'deg' ? ASKED_DEG : ASKED_RAD
  if ((unit === 'deg' ? hasPi : !hasPi) && agrees(convertAngle(hers.value, unit))) return other
  if (!hasPi) {
    const inOther = approxValue(answer)! * (unit === 'deg' ? Math.PI / 180 : 180 / Math.PI)
    if (hers.decimal && hers.decimal.places >= 2 && Math.abs(hers.decimal.value - inOther) <= 10 ** -hers.decimal.places) return other
  }
  return oneTurn && agrees(hers.value) ? IN_RANGE : null
}

// ---------------------------------------------------------------------------
// Rounded numbers
// ---------------------------------------------------------------------------

export interface DecimalRead {
  value: Rat
  /** The place of the last digit she wrote: -2 for 12.50. */
  place: number
  /** The place of her last digit that counts: 2 for 1800. */
  countedPlace: number
  figs: number
  degrees: boolean
}

export type DecimalParse = { ok: true; read: DecimalRead } | { ok: false; message: string }

const DECIMAL_WANTED = 'Type a decimal number: work it out and round it the way the question asks.'

/** "- 32.8", "(-32.8)" and "-(32.8)" are the number −32.8: the reader below takes a sign only right in front of the digits. */
export function tidySign(text: string): string {
  const m = /^\s*([-−–+]?)\s*\(\s*([-−–+]?)\s*([\d.][^()]*)\)\s*$/.exec(text) ?? /^\s*([-−–+]?)\s*()([\d.].*)$/.exec(text)
  if (!m) return text
  const minus = [m[1]!, m[2]!].filter((c) => c !== '' && c !== '+').length % 2 === 1
  return `${minus ? '-' : ''}${m[3]!.trim()}`
}

const DECIMAL_COMMA = 'Use a point for the decimal part, like 43.7, and no commas inside the number.'

export function readDecimal(raw: string, unit?: string): DecimalParse {
  if (raw.trim() === '') return { ok: false, message: 'Type your answer first.' }
  let text = bareNumber(raw, unit === '°' ? undefined : unit)
  const degrees = /°|\bdeg(?:rees?)?\s*$/i.test(text)
  text = tidySign(text.replace(/\s*(?:°|deg(?:rees?)?)\s*$/i, '').trim())
  if (text === '') return { ok: false, message: 'Type the number itself.' }
  if (/^[^,]*\d,\d[^,]*$/.test(text)) return { ok: false, message: DECIMAL_COMMA }
  const parsed = parseSigFigNumeral(text)
  if (!parsed.ok) {
    const exact = readExact(text, { sum: true })
    return { ok: false, message: exact.ok ? DECIMAL_WANTED : parsed.error.message }
  }
  const n = parsed.numeral
  return {
    ok: true,
    read: { value: ratFromDec(sigFigDec(n)), place: n.exponent - n.fractionDigits, countedPlace: n.lastSigPlace, figs: n.sigFigs, degrees },
  }
}

export interface DecimalTarget {
  value: number
  places?: number
  figs?: number
  alt?: readonly number[]
  slack?: 0 | 1
  early?: readonly number[]
  /** The value ends at the place asked, so nothing is rounded. */
  exact?: boolean
}

export interface DecimalTrapValue {
  /** The slip before rounding, when the lesson gave it. */
  value?: number
  /** The slip as typed. */
  text: string
}

export type DecimalVerdict =
  | { is: 'right'; note?: string }
  | { is: 'trap'; index: number }
  | { is: 'note'; message: string }
  | { is: 'wrong'; message?: string }

const rounded = (r: Rat, place: number): Rat => {
  const at = roundRatToPlace(r, place)
  return ratFromDec({ int: at.m, exp: at.place })
}
const cut = (r: Rat, place: number): Rat => {
  const at = roundRatToPlace(r, place)
  return ratFromDec({ int: at.truncM, exp: at.truncPlace })
}
const unitAt = (place: number): Rat => (place >= 0 ? rat(10n ** BigInt(place)) : rat(1n, 10n ** BigInt(-place)))
const within = (a: Rat, b: Rat, by: Rat): boolean => ratCmp(ratAbs(ratSub(a, b)), by) <= 0
const times = (r: Rat, n: number): Rat => rat(r.n * BigInt(Math.round(n * 100)), r.d * 100n)

export const TOO_EARLY =
  'Close, but not quite: that is what comes out when a number is rounded partway through. Keep every digit on the calculator and round only at the end.'
export const VERY_CLOSE = 'Very close, but not quite. Keep full precision on the calculator until the end, then round once.'
/** Where nothing was ever rounded, a last digit that is off is a slip in the arithmetic. */
export const VERY_CLOSE_EXACT = 'Very close. Nothing here has to be rounded, so check your arithmetic once more.'
const POWER_OF_TEN = 'The digits are right, but the size is off by a power of ten. Check where the decimal point goes.'
const SIGN = 'The size is right, but the sign is not. Check whether it should be positive or negative.'
const EXTRA = 'More digits than the question asked for, and they are right.'
const FINAL_ZERO = 'Right value. Written the way the question asks, it ends in a zero that shows how far you rounded.'

/** The last place asked for: the hundredths are -2. */
export function askedPlace(target: DecimalTarget): number {
  if ((target.places === undefined) === (target.figs === undefined)) throw new Error('parts: a decimal part asks for places or for figures, exactly one of the two')
  if (target.places !== undefined) return -target.places
  const r = ratOfNumber(target.value)
  return r.n === 0n ? 0 : ratFirstPlace(r) - target.figs! + 1
}

function askedPhrase(target: DecimalTarget): string {
  return target.places !== undefined ? placesPhrase(target.places) : `to ${figuresPhrase(target.figs!)}`
}

/**
 * The rounding rule, in the order it is applied: right at the place asked (with a note for more digits, or for a missing
 * final zero), then the named slips, then the honest near misses that are not counted against her, then plain messages.
 */
export function judgeDecimal(hers: DecimalRead, target: DecimalTarget, traps: readonly DecimalTrapValue[]): DecimalVerdict {
  const place = askedPlace(target)
  const unit = unitAt(place)
  const slack = target.slack ?? 0
  const honest = [target.value, ...(target.alt ?? [])].map(ratOfNumber)
  const her = hers.value
  // Two figures of 9.5e-6 end one place below those of 1.0e-5: rounded at the answer's place, it would pass for that.
  const ownPlace = target.figs === undefined || her.n === 0n ? place : Math.min(place, ratFirstPlace(her) - target.figs + 1)
  const atPlace = rounded(her, ownPlace)

  const roundsTheAnswer = (at: number): boolean => honest.some((exact) => ratEq(her, rounded(exact, at)))
  const zero = her.n === 0n
  const firstSlip = (): DecimalVerdict | null => {
    // A short entry that rounds the answer as well as the slip names neither. (100 is read to the ones: one digit and two
    // placeholder zeros round almost anything.)
    const at = hers.figs >= 2 ? hers.countedPlace : hers.place
    if (!zero && at > place && roundsTheAnswer(at)) {
      // 280 for 278.4 could be rounded to the tens. When it is exactly what a slip gives (250 + 30), and only its final zero
      // makes it look rounded, "right so far" would praise the slip.
      const exact = roundsTheAnswer(hers.place) ? -1 : traps.findIndex((trap) => trap.value !== undefined && ratEq(her, ratOfNumber(trap.value)))
      return exact < 0 ? null : { is: 'trap', index: exact }
    }
    const index = traps.findIndex((trap) => matchesSlip(hers, trap, place, times(unit, slack)))
    return index < 0 ? null : { is: 'trap', index }
  }

  /** The answer ends at the place asked (a whole number, or a value the lesson calls exact), so no rounding can explain a miss. */
  const isWhole = (exact: Rat): boolean => (place === 0 || target.exact === true) && ratEq(exact, rounded(exact, place))
  let invented = false
  for (const exact of honest) {
    const want = rounded(exact, place)
    const finer = hers.place < place
    // With slack, 3.5 is still not 3.49 give or take one: it was rounded to the tenth.
    const short = hers.place > place && !ratEq(her, want)
    // An answer that IS a whole number has no digits after it: 200.3 is not 200 written out further.
    if (slack === 0 && finer && isWhole(exact) && !ratEq(her, want)) {
      invented = true
      continue
    }
    if (!short && within(atPlace, want, times(unit, slack))) {
      if (!ratEq(her, atPlace)) {
        // 12.31 for 12.287 rounds the right way, but its extra digit is not one to praise.
        const honestDigits = ratEq(her, rounded(exact, hers.place)) || ratEq(her, cut(exact, hers.place))
        return { is: 'right', note: `${honestDigits ? `${EXTRA} The` : 'Rounded the way it was asked, that is right. The'} question asks you to round ${askedPhrase(target)}.` }
      }
      // 12.5 for 12.50, 6e23 for 6.0e23; but 10 for 9.96 already shows its two figures.
      const showsFigs = target.figs !== undefined && her.n !== 0n && ratFirstPlace(her) - hers.place + 1 >= target.figs
      if (hers.place > place && !showsFigs && !zero) return { is: 'right', note: FINAL_ZERO }
      return { is: 'right' }
    }
    // 12.35 for 12.3497…: rounded correctly to more places than asked, though it would now round the other way.
    if (finer && hers.figs >= 2 && ratEq(her, rounded(exact, hers.place))) {
      return { is: 'right', note: `${EXTRA} The question asks you to round ${askedPhrase(target)}.` }
    }
  }

  const named = firstSlip()
  if (named) return named
  if (invented) return { is: 'wrong' }

  for (const early of target.early ?? []) {
    const e = ratOfNumber(early)
    if (ratEq(atPlace, rounded(e, place)) || (hers.place < place && ratEq(her, rounded(e, hers.place)))) return { is: 'note', message: TOO_EARLY }
  }

  // 3.50 for 3.49: the zero claims a place that was rounded away, so this is a wrong last digit, not a short answer.
  if (!zero && place < 0 && hers.place <= place && roundsTheAnswer(place + 1)) return target.exact ? { is: 'wrong', message: VERY_CLOSE_EXACT } : { is: 'wrong' }
  // Rounded too far (12.4 for 12.37), or cut off there (12.3).
  const cutOff = hers.place > place && hers.figs >= 2 && honest.some((exact) => ratEq(her, cut(exact, hers.place)))
  if (!zero && ((hers.countedPlace > place && roundsTheAnswer(hers.countedPlace)) || cutOff)) {
    return { is: 'note', message: `Right so far, but that is rounded too far. Round ${askedPhrase(target)}.` }
  }

  if (!zero) {
    const near = honest.filter((exact) => exact.n !== 0n && within(atPlace, rounded(exact, place), times(unit, 2)) && within(her, exact, times(ratAbs(exact), 0.05)))
    if (near.length && target.exact) return { is: 'wrong', message: VERY_CLOSE_EXACT }
    if (near.some((exact) => !isWhole(exact))) return { is: 'note', message: VERY_CLOSE }
  }

  if (!zero) {
    const minus: Rat = { n: -her.n, d: her.d }
    for (const exact of honest) {
      if (exact.n === 0n) continue
      const want = rounded(exact, place)
      if (ratEq(rounded(minus, place), want) || ratEq(minus, rounded(exact, hers.place))) return { is: 'wrong', message: SIGN }
      if (offByPowerOfTen(her, want)) return { is: 'wrong', message: POWER_OF_TEN }
    }
  }
  return { is: 'wrong' }
}

/**
 * Whether a slip gives what she typed, compared the way the right answer is. A slip far smaller than the answer has nothing
 * left at the answer's last place, and neither has most of what she may type: it is compared at its own first two figures,
 * and the slack becomes as small as it is.
 */
export function matchesSlip(hers: DecimalRead, trap: DecimalTrapValue, place: number, allow: Rat): boolean {
  const typed = parseSigFigNumeral(trap.text)
  const text = typed.ok ? ratFromDec(sigFigDec(typed.numeral)) : null
  if (text && ratEq(hers.value, text)) return true
  if (trap.value === undefined && !text) throw new Error(`parts: the slip “${trap.text}” is not a number`)
  const exact = trap.value === undefined ? text! : ratOfNumber(trap.value)
  if (exact.n === 0n) return hers.value.n === 0n
  if (hers.value.n === 0n) return false
  // At the places she typed, but never on one figure alone: a single digit agrees with too many numbers. (Rounded the way it
  // was asked, the slip is the text above.)
  const twoFigures = (r: Rat): number => ratFirstPlace(r) - 1
  const least = Math.min(place, twoFigures(exact))
  const give = least < place ? ratMul(allow, unitAt(least - place)) : allow
  if (within(rounded(exact, Math.min(hers.place, twoFigures(exact))), hers.value, give)) return true
  // More digits than were asked for are rounded first, hers and the slip's, each with two figures or more.
  return hers.place < least && within(rounded(exact, least), rounded(hers.value, Math.min(least, twoFigures(hers.value))), give)
}

function offByPowerOfTen(a: Rat, b: Rat): boolean {
  if (a.n < 0n !== b.n < 0n || b.n === 0n) return false
  const x = ratAbs(a)
  const y = ratAbs(b)
  for (let k = 1; k <= 60; k++) {
    const ten = 10n ** BigInt(k)
    if (ratEq(rat(x.n * ten, x.d), y) || ratEq(rat(y.n * ten, y.d), x)) return true
  }
  return false
}
