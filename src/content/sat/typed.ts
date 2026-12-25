/**
 * Typed answers, read the way the digital test reads them: five characters (six with a minus sign), an exact value in any
 * form, and a decimal that does not end filled to the last place, cut off or rounded. All in exact fractions.
 */
import { rat, ratEquals, ratFromString, ratToString, type Rational } from '@/notation/rational'
import type { SatTrap, SatTypedItem } from './types'

export const ENTRY_CHARS = 5

const ALLOWED = /[0-9./-]/
const NUMBER = /^-?(?:\d+\.?\d*|\.\d+)$/
const FRACTION = /^-?\d+\/\d+$/

export const ENTRY_LINES = {
  chars: 'Only digits, a decimal point, a slash and a minus sign go in this box.',
  length: 'Five characters at most (six with a minus sign).',
  mixed: 'Write 3 1/2 as 7/2 or 3.5.',
  gap: 'One number only, with no space in it: 3 1/2 is 7/2 or 3.5.',
  comma: 'No comma here: 1,200 is 1200, and a decimal takes a point, like 3.5.',
} as const

export interface EntryCheck {
  /**
   * What stays in the box: what she typed without the refused characters. Where one stood between two digits a space is
   * left, so that 1 3/4 or 2√3 never runs together into another number (13/4, 23); Check then sends it back.
   */
  text: string
  /** One line for under the box when something was refused. */
  problem?: string
  /** What the app reads: "7/2", "0.5". Absent while it is not a number yet. */
  reads?: string
}

const minus = (raw: string) => raw.replace(/[−–—]/g, '-')

/** Without the full stop a phone puts after a fraction or a decimal; that of "12." is a decimal point. */
const noStop = (raw: string) => minus(raw).trim().replace(/^(-?(?:\d+\/\d+|\d*\.\d+))\.$/, '$1')

/** Other signs for the ones the box takes: "7÷4" is 7/4, "1½" is 1 1/2. */
const plainSigns = (raw: string) =>
  minus(raw)
    .replace(/[÷∕⁄]/g, '/')
    .replace(/(\d?)([¼-¾⅐-⅞])/g, (_, before: string, f: string) => `${before && `${before} `}${f.normalize('NFKC').replace('⁄', '/')}`)

/** Runs on each keystroke. */
export function checkEntry(raw: string): EntryCheck {
  // A whole thousands comma goes: 1,200 is 1200. One she is still typing (1,2) stays until the next digits come.
  // 0,125 is a decimal: no thousands start with 0.
  const typed = plainSigns(raw).replace(/(?<![\d.,])[1-9]\d{0,2}(?:,\d{3}(?!\d))+/g, (m) => m.replace(/,/g, ''))
  const comma = /^\s*-?(?:\d{1,3},\d{0,2}|0+,\d*)$/.test(typed)
  let kept = ''
  let gap = false
  for (const c of typed) {
    if (ALLOWED.test(c) || (comma && c === ',')) {
      if (gap && /[\d.]$/.test(kept) && /[\d.]/.test(c)) kept += ' '
      kept += c
      gap = false
    } else gap = true
  }
  const refused = [...typed].some((c) => !ALLOWED.test(c) && !/\s/.test(c))
  if (gap && /[\d.]$/.test(kept)) kept += ' '
  const mixed = /^(-?)(\d+) (\d+)\/(\d+) ?$/.exec(kept)
  let problem: string | undefined
  if (comma) problem = ENTRY_LINES.comma
  else if (mixed) problem = mixedLine(mixed)
  else if (/\d [\d.]/.test(kept)) problem = ENTRY_LINES.gap
  else if (refused) problem = ENTRY_LINES.chars
  else if (kept.endsWith(' ')) problem = ENTRY_LINES.mixed
  const cap = ENTRY_CHARS + (kept.startsWith('-') ? 1 : 0)
  if (kept.replace(/[ ,]/g, '').length > cap) {
    while (kept.replace(/[ ,]/g, '').length > cap) kept = kept.slice(0, -1)
    problem ??= ENTRY_LINES.length
  }
  const value = readEntry(kept)
  return { text: kept, ...(problem ? { problem } : {}), ...(value ? { reads: readsAs(noStop(kept)) } : {}) }
}

/** What to say when Check cannot read the entry. */
export function entryHelp(raw: string): string {
  return (/[ ,]/.test(raw.trim()) ? checkEntry(raw).problem : undefined) ?? 'That is not a number yet. Try something like 12, 3.5 or 7/2.'
}

function mixedLine(m: RegExpExecArray): string {
  const [whole, top, bottom] = [Number(m[2]), Number(m[3]), Number(m[4])]
  if (!bottom) return ENTRY_LINES.mixed
  const value = rat(whole * bottom + top, bottom)
  const decimal = exactDecimal(value)
  const fraction = `${m[1]}${whole * bottom + top}/${bottom}`
  return `Write ${m[1]}${whole} ${top}/${bottom} as ${fraction}${decimal ? ` or ${m[1]}${decimal}` : ''}.`
}

/** The entry as a tidy number: ".5" is 0.5, "3." is 3, "-7/2" stays. */
function readsAs(text: string): string {
  if (text.includes('/')) return text.replace('-', '−')
  const tidy = text.replace(/^(-?)\./, '$10.').replace(/\.$/, '')
  return tidy.replace('-', '−')
}

/** The exact value of an entry, or null when it is not a digit string, a decimal or a fraction. */
export function readEntry(raw: string): Rational | null {
  const text = noStop(raw)
  if (!NUMBER.test(text) && !FRACTION.test(text)) return null
  return ratFromString(text)
}

/** "0.0625" for 1/16, null for 1/3. */
export function exactDecimal(value: Rational): string | null {
  let d = value.d
  let places = 0
  let scale = 1
  while (d !== 1) {
    if (d % 10 === 0) d /= 10
    else if (d % 5 === 0) d /= 5
    else if (d % 2 === 0) d /= 2
    else return null
    places += 1
    scale *= 10
    if (places > 12) return null
  }
  if (places === 0) return ratToString(value)
  const digits = String(Math.abs(value.n) * (scale / value.d)).padStart(places + 1, '0')
  return `${value.n < 0 ? '-' : ''}${digits.slice(0, -places)}.${digits.slice(-places)}`
}

const bare = (text: string) => text.replace(/^-/, '')
const fits = (text: string) => bare(text).length <= ENTRY_CHARS
const noZero = (text: string) => text.replace(/^(-?)0\./, '$1.')

/** The exact decimal of a value when it fits the box (".0625"), else null. */
function fittingDecimal(value: Rational): string | null {
  const full = exactDecimal(value)
  if (full === null) return null
  return fits(full) ? full : fits(noZero(full)) ? noZero(full) : null
}

/** The value's size at `places` decimals, as a whole number of the last place: cut off, and rounded half up. */
function atPlaces(value: Rational, places: number): { cut: number; round: number } | null {
  const scale = 10 ** places
  const n = Math.abs(value.n) * scale
  if (!Number.isSafeInteger(n * 2)) return null
  return { cut: Math.floor(n / value.d), round: Math.floor((2 * n + value.d) / (2 * value.d)) }
}

/** A typed decimal's places and digits, when its value is `value` cut off or rounded at that many places. */
function matchesAtPlaces(text: string, value: Rational): boolean {
  const m = /^(-?)(\d*)\.(\d+)$/.exec(text)
  if (!m || (m[1] === '-') !== value.n < 0) return false
  // "00.66" is not a fuller answer than ".66".
  if (/^0\d/.test(m[2]!)) return false
  const at = atPlaces(value, m[3]!.length)
  const digits = Number(m[2]! + m[3]!)
  return at !== null && digits > 0 && (digits === at.cut || digits === at.round)
}

/** Does this entry stand for `value`? Equal, or a full box when the value has no exact decimal that fits. */
function entryIs(text: string, entry: Rational, value: Rational): boolean {
  if (ratEquals(entry, value)) return true
  return fittingDecimal(value) === null && bare(text).length === ENTRY_CHARS && matchesAtPlaces(text, value)
}

/**
 * Ways to type a value that fill the box or fit it, simplest first: "2/3", "0.667", ".6667", "0.666", ".6666". Empty when it
 * cannot be entered at all (123456, a decimal of 1000 or more).
 */
export function entryForms(value: Rational): string[] {
  const out: string[] = []
  const add = (t: string) => {
    if (fits(t) && !out.includes(t)) out.push(t)
  }
  add(ratToString(value))
  if (value.d === 1) return out
  const full = exactDecimal(value)
  if (full !== null) {
    add(full)
    add(noZero(full))
    if (fittingDecimal(value) !== null) return out
  }
  const sign = value.n < 0 ? '-' : ''
  const whole = Math.floor(Math.abs(value.n) / value.d)
  const wholes = whole === 0 ? ['0', ''] : [String(whole)]
  for (const kind of ['round', 'cut'] as const) {
    for (const w of wholes) {
      const places = ENTRY_CHARS - 1 - w.length
      if (places < 1) continue
      const digits = atPlaces(value, places)?.[kind]
      if (!digits) continue
      const all = String(digits).padStart(places + 1, '0')
      const left = all.slice(0, -places)
      add(`${sign}${left === '0' ? w : left}.${all.slice(-places)}`)
    }
  }
  return out
}

export type TypedGrade =
  | { verdict: 'empty' | 'invalid' }
  | { verdict: 'right' }
  /** `slip` when a trap explains it, `note` when a right value was cut too short. */
  | { verdict: 'wrong'; slip?: string; why?: string; trap?: SatTrap; note?: string }

export function gradeTyped(raw: string, item: Pick<SatTypedItem, 'accept' | 'traps'>): TypedGrade {
  const text = noStop(raw)
  if (!text) return { verdict: 'empty' }
  const entry = readEntry(text)
  if (!entry) return { verdict: 'invalid' }
  const accepted = item.accept.map(readEntry).filter((v): v is Rational => v !== null)
  if (accepted.some((v) => entryIs(text, entry, v))) return { verdict: 'right' }
  const values = item.traps.map((t) => ({ t, v: readEntry(t.value) }))
  // The value itself names its slip before one that it only rounds.
  const trap = (values.find(({ v }) => v !== null && ratEquals(entry, v)) ?? values.find(({ v }) => v !== null && entryIs(text, entry, v)))?.t
  if (trap) return { verdict: 'wrong', slip: trap.slip, why: trap.why, trap }
  const short = accepted.find((v) => matchesAtPlaces(text, v))
  const note = short && tooShort(text, short)
  return note ? { verdict: 'wrong', note } : { verdict: 'wrong' }
}

function tooShort(text: string, value: Rational): string | undefined {
  const exact = fittingDecimal(value)
  if (exact !== null) return `${text} stops too early. The box has room for all of it: ${exact}.`
  const [a, b] = entryForms(value).filter((f) => f.includes('.'))
  if (!a) return undefined
  return `${text} stops too early. Fill the box: ${b ? `${a} or ${b}` : a}.`
}
