/**
 * Her phase shift, read as a signed exact value (to the right is positive, to the left negative, none is zero), every
 * way a textbook writes it: "π/4 right", "π/4 to the right", "shifts right π/4", "−π/3", "π/3, left", "π/3 units to the
 * left", "none", "there is no phase shift", "0". A bare number is signed: "π/4" is to the right and "−π/3" to the left
 * (Larson's phase shift C/B). Messages never contain a value she has not typed.
 */
import { EXACT_ZERO, exactEq, exactNeg, exactNum, exactTex, type TrigExact } from './exact'
import { IN_DEGREES, radiansOfDegrees, type TrigGrade } from './grade'
import { formNote, readTrigAnswer } from './reader'
import { dropFinalStop } from './typed'
import type { TrigMistakeId } from './types'

export type ShiftRead = { ok: true; value: TrigExact; tex: string; decimal: boolean; places: number | null } | { ok: false; message: string }

/** Words around a shift that say nothing about its size or its direction: "the graph is shifted by …", "… units to the …". */
const FILLER = /(?<![a-z])(?:the|graph|curve|it|is|was|gets|a|an|of|by|to|phase|horizontal|horizontally|shift(?:s|ed|ing)?|move[sd]?|moving|translate[sd]?|translation|slide[sd]?|units?|radians?|rad)(?![a-z])/gi

/** "none", "no phase shift", "there is no shift", "it does not move", "0 units" (0 is read as a number). */
const NONE =
  /^(?:(?:there\s+is|there['’]?s|it\s+has|it\s+is|it['’]?s|the\s+graph\s+has|has|is)\s+)?(?:none|nothing|zero|no(?:\s+(?:phase|horizontal))?(?:\s+(?:shift|change|movement|translation))?)$|^(?:(?:it|the\s+graph|the\s+curve)\s+)?(?:does\s*not|doesn['’]?t|did\s*not|didn['’]?t|is\s*not|isn['’]?t|not)\s+(?:shift(?:ed)?|move[d]?|have\s+(?:a|any)\s+(?:phase\s+)?shift)(?:\s+(?:at\s+all|horizontally|left\s+or\s+right))?$/i

const SIZE_AND_WAY = 'Write the size of the shift and then its direction, like a/b left.'

function clean(raw: string): string {
  return dropFinalStop((raw ?? '').replace(/[−–—]/g, '-').replace(/(left|right)/gi, ' $1 ').replace(/\s+/g, ' ')).replace(/^(?:the\s+)?(?:phase\s+|horizontal\s+)?shift\s*(?:is|=|:)\s*/i, '')
}

/** Read one phase shift. */
export function readShift(raw: string): ShiftRead {
  const t = clean(raw)
  if (!t) return { ok: false, message: 'Type your answer first: a size and a direction, or say there is no shift.' }
  if (NONE.test(t)) return { ok: true, value: EXACT_ZERO, tex: '\\text{none}', decimal: false, places: null }
  if (/\b(?:up|down|upward|downward)\b/i.test(t)) return { ok: false, message: 'Up and down is the vertical shift. The phase shift goes left or right.' }
  // The direction can stand in front of the size or behind it; the rest is the size. The bare letters only stand behind it.
  const ways = [...t.matchAll(/\b(left|right)\b/gi)]
  const letter = ways.length ? null : /[\dπ)i]\s*(l|r)$/i.exec(t)
  if (ways.length > 1) return { ok: false, message: SIZE_AND_WAY }
  const way = (ways[0]?.[1] ?? letter?.[1])?.toLowerCase()
  const dir = way === undefined ? null : way.startsWith('l') ? 'left' : 'right'
  const body = (ways[0] ? `${t.slice(0, ways[0].index)} ${t.slice(ways[0].index + ways[0][0].length)}` : letter ? t.slice(0, -1) : t).replace(FILLER, ' ').replace(/^[\s,:=]+|[\s,]+$/g, '')
  if (!body) return { ok: false, message: SIZE_AND_WAY }
  const read = readTrigAnswer(body)
  if (!read.ok) return { ok: false, message: read.message }
  if (read.kind === 'undefined') return { ok: false, message: 'A shift is a number: how far the graph moves, and which way.' }
  if (read.degrees) return { ok: false, message: 'The shift is measured in the units of x, radians: no degree sign.' }
  if (read.issue) return { ok: false, message: formNote(read.issue) }
  if (!read.exact) return { ok: false, message: 'Write the shift as one number: combine the terms.' }
  let value = read.exact
  if (dir) {
    if (exactNum(value) < 0) return { ok: false, message: 'With left or right, give the size of the shift: a positive number.' }
    if (dir === 'left') value = exactNeg(value)
  }
  const size = exactNum(value) < 0 ? exactNeg(value) : value
  const tex = exactNum(value) === 0 ? '\\text{none}' : `${exactTex(size)}\\text{ to the ${exactNum(value) < 0 ? 'left' : 'right'}}`
  return { ok: true, value, tex, decimal: read.decimal, places: read.plain?.places ?? null }
}

export interface ShiftCandidate {
  id: TrigMistakeId
  value: TrigExact
  witness: string
}

/** Grade her phase shift against the exact answer and this problem's slips. */
export function gradeShift(answer: TrigExact, typed: string, candidates: readonly ShiftCandidate[]): TrigGrade {
  const r = readShift(typed)
  if (!r.ok) return { verdict: 'invalid', reason: 'unreadable', message: r.message }
  if (exactEq(r.value, answer)) {
    const n = exactNum(answer)
    return { verdict: 'correct', message: n === 0 ? 'Correct: there is no phase shift.' : `Correct: the graph shifts ${n < 0 ? 'left' : 'right'}.` }
  }
  for (const c of candidates) if (exactEq(r.value, c.value)) return { verdict: 'mistake', mistake: c.id, witness: c.witness }
  if ([answer, ...candidates.map((c) => c.value)].some((v) => exactEq(radiansOfDegrees(r.value), v))) return { verdict: 'invalid', reason: 'wrong_unit', message: IN_DEGREES }
  const target = exactNum(answer)
  if (r.decimal && r.places !== null && target !== 0 && Math.abs(Math.abs(exactNum(r.value)) - Math.abs(target)) <= 10 ** -r.places + 1e-12) {
    return { verdict: 'invalid', reason: 'not_exact', message: 'That is a calculator decimal. Give the exact shift, with π where the shift has it.' }
  }
  return { verdict: 'wrong', message: 'That is not the phase shift.' }
}
