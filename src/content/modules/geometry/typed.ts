/**
 * What may stand around a geometry answer, taken off before `readGeoAnswer` reads the value: a name ("tan U =",
 * "arc AB =", "B(-2, 5)"), ≈, a unit, thousands commas, a period at the end, and the look-alikes a phone or a Mac
 * types for a sign. The part decides what fits: a unit that is not the problem's own is a note, never an attempt.
 */
import type { GeometryAnswer } from '@/content/types'
import { plainSigns } from '@/content/parts/expr'
import { spellFractions } from '@/shared/fractionSigns'
import { dropCommas } from '@/content/parts/number'

type Stage = GeometryAnswer['stages'][number]
export type LengthUnit = NonNullable<Stage['lengthUnit']> | 'cm' | 'mm'

export type Typed = { ok: true; text: string } | { ok: false; message: string }

const note = (message: string): Typed => ({ ok: false, message })

// --- names -------------------------------------------------------------------------------------------------

const ANGLE = '(?:∠|<|angle\\b)'
const NAMES: readonly RegExp[] = [
  // x, r, |v|
  /^[a-z]$/i,
  /^\|{1,2}\s*[a-z]{1,2}\s*\|{1,2}$/i,
  // AB, tc, A′, m∠ABC, m<ABC, angle ABC, ∠1, arc AU, m arc AU
  new RegExp(`^(?:m\\s*)?(?:(?:${ANGLE}|⌢|arc\\b|segment\\b|side\\b)\\s*)?(?!(?:sqrt|pi)$)[a-z]{1,4}['′″]*$`, 'i'),
  new RegExp(`^(?:m\\s*)?${ANGLE}\\s*\\d$`, 'i'),
  // Words: "Area", "the scale factor", "Slope of AB", "measure of ∠ABC". Never a number, so "2x" is no name.
  /^(?=.*[a-z]{4})(?!.*sqrt)[a-z△∠′″'\s]+$/i,
]
const RATIO_NAME = new RegExp(`^(sin|cos|tan)(?:e|ine|gent)?(?:\\s+of)?\\s*\\(?\\s*(?:${ANGLE})?\\s*[a-z]{1,3}\\s*\\)?$`, 'i')
const RATIO_WORD: Record<string, string> = { sin: 'sine', cos: 'cosine', tan: 'tangent' }

const squeeze = (s: string) => s.toLowerCase().replace(/\s+/g, '')

function isName(text: string, label: string): boolean {
  const t = text.trim()
  if (t === '') return false
  return squeeze(t) === squeeze(label) || RATIO_NAME.test(t) || NAMES.some((name) => name.test(t))
}

/** "x = 7", "Area = 169", "≈ 11.7", "= 16" and "16 = x" are the value alone. An equation ("2x = 12") stays as it is. */
function dropName(text: string, stage: Stage, prompt: string): Typed {
  // "x: 16" and "x is 16", but not the ratio 3:4.
  const said = /^([^=≈≅~]+?)(?:\s*:|\s+(?:is|equals)(?=\s))\s*(\S.*)$/i.exec(text)
  if (said && isName(said[1]!, stage.label) && /\d|π|√|pi|sqrt|^undef/i.test(said[2]!)) text = `${said[1]} = ${said[2]}`
  const s = text.replace(/[≈≅]|~/g, '=')
  const at = s.indexOf('=')
  if (at < 0) return { ok: true, text }
  if (s.indexOf('=', at + 1) >= 0) return note('Type only the final value, with one equals sign or none.')
  const left = s.slice(0, at).trim()
  const right = s.slice(at + 1).trim()
  if (right === '') return { ok: true, text: s }
  const ratio = RATIO_NAME.exec(left)
  const asked = /\b(sine|cosine|tangent) ratio of/.exec(prompt)?.[1]
  if (ratio && asked && RATIO_WORD[ratio[1]!.toLowerCase()] !== asked) return note(`This part asks for the ${asked} ratio. Check the name you typed.`)
  if (left === '' || isName(left, stage.label)) return { ok: true, text: right }
  return { ok: true, text: isName(right, stage.label) ? left : s }
}

// --- units -------------------------------------------------------------------------------------------------

const UNIT_NAMES: Record<LengthUnit, { many: string; words: string }> = {
  ft: { many: 'feet', words: "ft|feet|foot|'|′" },
  in: { many: 'inches', words: "in|inch|inches|\"|″|''|′′" },
  yd: { many: 'yards', words: 'yds?|yards?' },
  mi: { many: 'miles', words: 'mi|miles?' },
  km: { many: 'kilometers', words: 'kms?|kilomet(?:er|re)s?' },
  cm: { many: 'centimeters', words: 'cms?|centimet(?:er|re)s?' },
  mm: { many: 'millimeters', words: 'mm|millimet(?:er|re)s?' },
  m: { many: 'meters', words: 'm|met(?:er|re)s?' },
}
const UNITS = Object.keys(UNIT_NAMES) as LengthUnit[]
/** A number, then one unit, perhaps squared or cubed. The unit starts right after a digit, a π or a parenthesis, so the m of "cm" is no meter. */
const WITH_UNIT = new RegExp(
  `^(.*(?:[\\d.)π]|pi))\\s*(?:(sq\\.?|square|cu\\.?|cubic)\\s*)?(${UNITS.map((u) => UNIT_NAMES[u].words).join('|')}|units?)\\.?` +
    '(?:\\s*\\^\\s*\\(?([23])\\)?|([23²³])|\\s+(squared|cubed))?$',
  'i',
)

function unitNamed(word: string): LengthUnit | null {
  return UNITS.find((u) => new RegExp(`^(?:${UNIT_NAMES[u].words})$`, 'i').test(word)) ?? null
}

/** The one unit the problem measures in, read from its own words; null when it has none. */
function unitOfPrompt(prompt: string): LengthUnit | null {
  const found = UNITS.filter((u) => {
    if (u === 'in') return /\binch(?:es)?\b|\d in[ ,.²³]|\bin[²³]/.test(prompt)
    if (u === 'm') return /\bmeters?\b|[\dπ] m\b|\bin m\b|\bm[²³]/.test(prompt)
    return new RegExp(`\\b(?:${UNIT_NAMES[u].words.replace(/\|'.*$/, '')})(?![A-Za-z])`).test(prompt)
  })
  return found.length === 1 ? found[0]! : null
}

const POWER_WORD = ['', '', 'square ', 'cubic '] as const

/** The number without its unit. The unit has to be the problem's own, squared for an area and cubed for a volume. */
function dropUnit(text: string, stage: Stage, prompt: string): Typed {
  // "15 sides" answers "The number of sides".
  const counted = /^number of ([a-z]+)$/i.exec(stage.label.replace(/^the /i, ''))
  if (counted) text = text.replace(new RegExp(`^(\\d+)\\s*${counted[1]!}$`, 'i'), '$1')
  const m = WITH_UNIT.exec(text)
  if (!m) return { ok: true, text }
  const bare = m[1]!.trim()
  const typed = unitNamed(m[3]!)
  const power = /^sq|2|²/i.test(`${m[2] ?? ''}${m[4] ?? ''}${m[5] ?? ''}${m[6] ?? ''}`) ? 2 : m[2] || m[4] || m[5] || m[6] ? 3 : 1
  if (stage.unit === 'deg') return note('An angle is measured in degrees. Type only the number.')
  if (stage.ratio || stage.lowest || /ratio|slope|probability|factor|number of|component|shift/i.test(stage.label)) return note('This part has no unit. Type only the number.')
  const unit = stage.lengthUnit ?? unitOfPrompt(prompt)
  const wanted = /\bvolume\b/i.test(stage.label) ? 3 : /\barea\b/i.test(stage.label) ? 2 : 1
  if (unit === null) {
    if (typed !== null) return note('This problem names no unit. Type only the number.')
    return power === wanted ? { ok: true, text: bare } : note(`${wanted === 1 ? 'This is a length' : wanted === 2 ? 'This is an area' : 'This is a volume'}. Type only the number.`)
  }
  const name = UNIT_NAMES[unit].many
  if (typed !== null && typed !== unit) {
    if (wanted === 1) return note(`This problem measures in ${name}, not ${UNIT_NAMES[typed].many}. Give the length in ${name}.`)
    return note(`This problem measures in ${name}. Give the ${wanted === 2 ? 'area in square' : 'volume in cubic'} ${name}.`)
  }
  if (power !== wanted) {
    const thing = wanted === 1 ? 'A length' : wanted === 2 ? 'An area' : 'A volume'
    return note(`${thing} here is measured in ${POWER_WORD[wanted]}${name}. Check the unit.`)
  }
  return { ok: true, text: bare }
}

// --- the whole entry --------------------------------------------------------------------------------------

/** A calculator shows ten or more digits. The reader keeps eight decimals, which is plenty to compare with. */
function shortDecimals(text: string): string {
  return text.replace(/(\d*)\.(\d{6,})/g, (all, whole: string, frac: string) => {
    const keep = Math.min(8, 11 - Math.max(1, whole.length))
    if (frac.length <= keep || keep < 1) return all
    return Number(`${whole || '0'}.${frac}`).toFixed(keep)
  })
}

/** Signs a phone or a Mac types in another way, and x between two numbers as a times sign. */
function tidySigns(text: string): string {
  return plainSigns(text).replace(/([\d)π]|pi)\s*[xX]\s*(?=[\d(√π]|sqrt|pi)/g, '$1*')
}

const NO_NUMBER = /^(?:undef|undefined|und|dne|d\.n\.e|n\/a|does\s*n['’o]t exist|does not exist|not defined|∅)$/i

/** "x = 3, y = 4" is the point (3, 4), and so is "y = 4 and x = 3". */
function namedCoordinates(text: string): string {
  const m = /^([xy])\s*=\s*([^=,;]+?)\s*(?:[,;]\s*(?:and\s+)?|\s+and\s+)([xy])\s*=\s*([^=,;]+)$/i.exec(text)
  if (!m || m[1]!.toLowerCase() === m[3]!.toLowerCase()) return text
  const [x, y] = m[1]!.toLowerCase() === 'x' ? [m[2], m[4]] : [m[4], m[2]]
  return `(${x}, ${y})`
}

/** Her entry as the reader should see it, or a note about what to write. An empty entry passes through. */
export function cleanTyped(raw: string, stage: Stage, prompt: string): Typed {
  // ½ is spelled out first: a unit and a name are looked for beside digits.
  let text = spellFractions(raw)
    .trim()
    .replace(/[º˚]/g, '°')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[\u00a0\u2009\u202f]/g, ' ')
    .replace(/(.)\.$/, '$1')
    .trim()
  if (stage.kind === 'point') text = namedCoordinates(text)
  const named = dropName(text, stage, prompt)
  if (!named.ok) return named
  text = named.text
  if (stage.kind === 'point') {
    // "B(-2, 5)" is how a book writes a point.
    const at = text.indexOf('(')
    if (at > 0 && text.endsWith(')') && /[,;]/.test(text) && isName(text.slice(0, at), stage.label)) text = text.slice(at)
    return { ok: true, text: shortDecimals(tidySigns(text.includes(',') ? text : text.replace(';', ','))) }
  }
  if (stage.allowUndefined) {
    if (/^(?:none|no|no slope|no value)$/i.test(text)) return note('That can mean two things. Write the word undefined, or the number 0.')
    if (NO_NUMBER.test(text)) return { ok: true, text: 'undefined' }
  }
  const unitless = dropUnit(text, stage, prompt)
  if (!unitless.ok) return unitless
  text = dropCommas(unitless.text)
  if (/\d/.test(text) && (/;|\bor\b|\band\b/i.test(text) || (text.includes(',') && !/^\(.*\)$/.test(text)))) return note('This part asks for one number. Type only that one.')
  return { ok: true, text: shortDecimals(tidySigns(text)) }
}
