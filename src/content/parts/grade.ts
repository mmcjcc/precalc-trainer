/**
 * Grading one part of a problem. Every kind goes through the same steps, in this order:
 *
 *   1. empty or unreadable                      not an attempt, and the message says what to change
 *   2. the right answer                         right (or, right in the wrong form: a note, not an attempt)
 *   3. the part's named slips, as listed        found by the same comparison as the right answer
 *   4. honest near misses                       a note: rounded too far, the other angle unit, brackets missing
 *   5. anything else                            wrong, with the part's own `wrongNote` about where to look
 *
 * A message never holds the right answer.
 */
import { gradeSigFigAnswer, parseSetAnswer, parseSigFigNumeral, readChemicalFormula, readIonFormula } from '@/engine'
import { atomCounts, sequenceKey } from '@/engine/nomenclature/formula'
import type { FormulaPart } from '@/engine/nomenclature'
import { rat, ratEq, ratFirstPlace, ratFromDec, roundRatToPlace, roundRatToSigFigs, type Rat } from '@/engine/sigfigs/decimal'
import { analyseSigFigTask } from '@/engine/sigfigs/evaluate'
import { sigFigDec } from '@/engine/sigfigs/parse'
import { canonicalForms } from '@/engine/sigfigs/round'
import { eitherReading, isSpacedList } from '@/engine/spacedList'
import { setsEqual } from '@/notation'
import { mathWords } from '@/shared/mathText'
import type { ErrorPatternId, SigFigTask } from '@/shared/types'
import { cxEq, sameCxList, type Cx } from '../modules/complexNums/arith'
import { geoQty, geoSum } from '../modules/geometry/answer'
import { parseCxAnswer } from '../modules/complexNums/parse'
import { getChecker } from './checkers'
import {
  compareEquations,
  compareEx,
  differsInNumbers,
  evalEx,
  hasDecimal,
  hasValue,
  numbersOf,
  otherEquations,
  otherReadings,
  readEquation,
  readExpr,
  sameArrangement,
  shapeIssue,
  widerBottom,
  widerEquation,
  type Equation,
  type Ex,
  type SampleOptions,
  type ShapeIssue,
} from './expr'
import { frac, joinList, ratOfNumber, topLevel } from './format'
import {
  angleNote,
  ASKED_DEG,
  ASKED_RAD,
  askedPlace,
  bareNumber,
  convertAngle,
  dropRadians,
  dropUnit,
  exactAnswer,
  GIVE_EXACT,
  halfTurns,
  hasCompass,
  IN_RANGE,
  judgeDecimal,
  matchesSlip,
  matchExact,
  NO_DEGREE_SIGN,
  readDecimal,
  readExact,
  readWord,
  sameWord,
  settleWord,
  tidySign,
  type DecimalRead,
  type DecimalTarget,
  type DecimalVerdict,
  type ExactMatch,
  type ExactRead,
  type NumberValue,
} from './number'
import { dropFullStop, entryText, fractionRows, noneWord, readItems, readTuple, splitBoxes } from './read'
import type { AnswerWord, Part, PartEntries, PartGrade, PartTrap } from './types'

export { answerEntries, answerText, entriesOf, entryText, showAnswer, showEntry, trapEntries } from './read'

type PartOf<K extends Part['kind']> = Extract<Part, { kind: K }>

const RIGHT = "That's right."
const EMPTY = 'Type your answer first.'
const ZERO: Rat = { n: 0n, d: 1n }

const correct = (note?: string): PartGrade => (note ? { verdict: 'correct', message: RIGHT, note } : { verdict: 'correct', message: RIGHT })
const invalid = (message: string, box?: string): PartGrade => (box === undefined ? { verdict: 'invalid', message } : { verdict: 'invalid', message, box })
const wrong = (message: string): PartGrade => ({ verdict: 'wrong', message })
const slip = (trap: PartTrap): PartGrade => ({ verdict: 'mistake', mistake: trap.id, witness: trap.witness, message: trap.witness })

/** Grade what she entered for one part. */
export function gradePart(part: Part, entries: PartEntries): PartGrade {
  const entered = entryText(part, entries)
  const text = part.kind === 'choice' || part.kind === 'multi' || part.kind === 'order' ? entered : dropFullStop(entered)
  switch (part.kind) {
    case 'exact':
      return gradeExact(part, text)
    case 'decimal':
      return gradeDecimal(part, text)
    case 'reading':
      return gradeReading(part, text)
    case 'measured':
      return gradeMeasured(part, text)
    case 'point':
      return withCommas(part, text, part.places !== undefined ? gradeRoundedPoint : gradePoint)
    case 'expression':
      return gradeExpression(part, text)
    case 'equation':
      return gradeEquation(part, text)
    case 'interval':
      return gradeInterval(part, text)
    case 'values':
      return withCommas(part, text, gradeValues)
    case 'complex':
      return gradeComplex(part, text)
    case 'choice':
      return gradeChoice(part, text)
    case 'multi':
      return gradeMulti(part, text)
    case 'boxes':
      return gradeBoxes(part, text)
    case 'formula':
      return gradeFormula(part, text)
    case 'fraction':
      return gradeFraction(part, text)
    case 'order':
      return gradeOrder(part, text)
    case 'custom':
      return text === '' ? invalid(EMPTY) : getChecker(part.checker).grade(part.data, text)
    default: {
      const never: never = part
      return never
    }
  }
}

// ---------------------------------------------------------------------------
// Commas that group digits, in an entry whose commas also stand between numbers
// ---------------------------------------------------------------------------

const GROUPED = /(?<![\d.,])\d{1,3}(?:,\d{3})+(?!\d|,\d)/g
const COMMAS = 'Leave the commas out of the numbers themselves, so that a comma always stands between two numbers.'

/** "1,200, 300" as "1200, 300"; then with only some of its digit groups joined, for "1,200,300". */
function commaReadings(text: string): string[] {
  const at = [...text.matchAll(GROUPED)].flatMap((m) => [...m[0].matchAll(/,/g)].map((c) => m.index + c.index))
  if (at.length === 0) return []
  const without = (drop: readonly number[]) => [...text].filter((_, i) => !drop.includes(i)).join('')
  const some = at.length > 5 ? [] : Array.from({ length: 2 ** at.length - 2 }, (_, k) => without(at.filter((_c, i) => ((k + 1) >> i) & 1)))
  return [without(at), ...some]
}

/** A list or a point as typed; and when that is not right, with 1,200 read as one number, as a single box reads it. */
function withCommas<P extends PartOf<'point'> | PartOf<'values'>>(part: P, text: string, read: (part: P, text: string) => PartGrade): PartGrade {
  const first = read(part, text)
  const [joined, ...some] = first.verdict === 'correct' ? [] : commaReadings(text)
  if (joined === undefined) return first
  const second = read(part, joined)
  if (second.verdict === 'correct' || (second.verdict === 'mistake' && first.verdict !== 'mistake')) return second
  if (some.some((t) => read(part, t).verdict === 'correct')) return invalid(COMMAS)
  // (1,300, 5) is a wrong point, not three numbers; and "Right so far" is worth more than the general note.
  const says = (g: PartGrade) => g.verdict === 'wrong' && g.message !== part.wrongNote
  return (part.kind === 'point' && first.verdict === 'invalid' && second.verdict === 'wrong') || (first.verdict === 'wrong' && !says(first) && says(second)) ? second : first
}

// ---------------------------------------------------------------------------
// The unit of an angle
// ---------------------------------------------------------------------------

/** "5π/6 rad" is 5π/6 where radians are asked, and a note where degrees are. */
function inAskedUnit(text: string, angle: 'deg' | 'rad' | undefined): { ok: true; text: string } | { ok: false; note: PartGrade } {
  const bare = angle ? dropRadians(text) : null
  if (bare === null) return { ok: true, text }
  return angle === 'rad' ? { ok: true, text: bare } : { ok: false, note: invalid(ASKED_DEG) }
}

const ONE_ANGLE = 'Type one angle without compass letters, measured the way the question says.'
const COMPONENTS = 'Leave off the letters: type the east component, then the north one. West and south are negative.'

/** What to say about an entry that cannot be read: the reader's own words, unless compass letters are what stopped it. */
const unreadable = (part: Part, text: string, message: string): PartGrade => {
  const angle = 'angle' in part && part.angle !== undefined && part.kind !== 'point'
  return invalid((angle || (part.kind === 'point' && part.as === 'vector')) && hasCompass(text) ? (angle ? ONE_ANGLE : COMPONENTS) : message)
}

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

/** Her word answer graded, or null when she did not type a word. `extra` are words the kind always understands. */
function gradeWord(part: Part & { words?: AnswerWord[] }, text: string, answer: AnswerWord | null, extra: readonly AnswerWord[] = []): PartGrade | null {
  const typed = readWord(text)
  if (typed === null) return null
  const ofTraps = part.traps.map((t) => readWord(t.answer))
  const known = [...(part.words ?? []), ...extra, ...(answer ? [answer] : []), ...ofTraps.filter((w) => w !== null)]
  const word = settleWord(typed, known)
  if (word === null) return invalid(known.length > 0 ? 'That word is not one of the answers here. Use a number, or one of the buttons.' : 'This part asks for a number.')
  if (word === answer) return correct()
  const at = ofTraps.indexOf(word)
  if (at >= 0) return slip(part.traps[at]!)
  if (answer && sameWord(word, answer)) return correct()
  if ((answer === '∞' || answer === '-∞') && sameWord(word, 'does not exist')) return invalid('True as a number; now say which infinity.')
  return wrong(part.wrongNote)
}

// ---------------------------------------------------------------------------
// One exact number
// ---------------------------------------------------------------------------

function gradeExact(part: PartOf<'exact'>, typed: string): PartGrade {
  if (typed === '') return invalid(EMPTY)
  const asked = inAskedUnit(typed, part.angle)
  if (!asked.ok) return asked.note
  const text = asked.text
  const answerWord = readWord(part.answer)
  const byWord = gradeWord(part, text, answerWord)
  if (byWord) return byWord
  const read = readExact(text, { sum: part.sum, ratio: part.ratio, unit: part.unit })
  if (!read.ok) return unreadable(part, text, read.message)
  const hers = read.read
  const answer = answerWord ? null : exactAnswer(part.answer, { ratio: part.ratio, unit: part.unit }).value
  const match: ExactMatch = answer ? matchExact(hers, answer) : 'different'
  if (match === 'same') return part.angle === 'rad' && hers.degrees ? invalid(NO_DEGREE_SIGN) : correct()
  if (match === 'form') return invalid(hers.note!)

  for (const trap of part.traps) {
    if (readWord(trap.answer) !== null) continue
    const m = matchExact(hers, exactAnswer(trap.answer, { ratio: part.ratio, unit: part.unit }).value)
    // A decimal that rounds the slip names it too, unless the same decimal rounds the right answer.
    if (m === 'same' || m === 'form' || (m === 'rounded' && match !== 'rounded')) return slip(trap)
  }

  if (answer && part.angle) {
    const note = angleNote(hers, answer, part.angle, part.oneTurn === true)
    if (note) return invalid(note)
  }
  if (match === 'rounded') return invalid(GIVE_EXACT)
  if (answer && isPercent(text, part.unit)) {
    const whole = quantities(answer).map((q) => geoQty(q.n * 100, q.d, q.rad, q.pi === 1))
    if (matchExact(hers, geoSum(whole) as NumberValue) !== 'different') return invalid(NO_PERCENT)
  }
  return wrong(part.wrongNote)
}

/** She typed a percent sign where the part does not ask for a percent: 25% is 0.25, not 25. */
const isPercent = (text: string, unit: string | undefined): boolean => /%\s*$/.test(text) && unit !== '%'
const NO_PERCENT = 'That is the right size as a percent. Write it as a plain number, without the percent sign.'

// ---------------------------------------------------------------------------
// One rounded number
// ---------------------------------------------------------------------------

/** Her number is the right angle in the unit that was not asked for. */
function otherUnit(hers: DecimalRead, target: DecimalTarget, unit: 'deg' | 'rad'): string | null {
  // With a degree sign there is nothing to guess. Without one, a single digit is too little to call it an angle in
  // degrees; 30 is enough, though its zero is no significant figure.
  if (unit === 'deg' && hers.degrees) return null
  if (!hers.degrees && (hers.value.n === 0n || ratFirstPlace(hers.value) - hers.place < 1)) return null
  const factor = unit === 'deg' ? Math.PI / 180 : 180 / Math.PI
  const at = roundRatToPlace(ratOfNumber(target.value * factor), hers.place)
  if (!ratEq(hers.value, ratFromDec({ int: at.m, exp: at.place }))) return null
  return unit === 'deg' ? ASKED_DEG : ASKED_RAD
}

/** The same direction, one or more whole turns away, rounded to the place asked (or as she rounded it, when finer). */
function wholeTurns(hers: DecimalRead, target: DecimalTarget, unit: 'deg' | 'rad'): boolean {
  const turn = unit === 'deg' ? 360 : 2 * Math.PI
  const size = sizeOfRat(hers.value)
  const turns = Math.round((size - target.value) / turn)
  if (turns === 0 || Math.abs(turns) > 20) return false
  return Math.abs(size - target.value - turns * turn) <= 0.5 * 10 ** askedPlace(target) * (1 + (target.slack ?? 0) * 2) + 1e-9
}

function gradeDecimal(part: PartOf<'decimal'>, typed: string): PartGrade {
  if (typed === '') return invalid(EMPTY)
  const asked = inAskedUnit(typed, part.angle)
  if (!asked.ok) return asked.note
  const text = asked.text
  const answerWord = readWord(part.answer)
  const byWord = gradeWord(part, text, answerWord)
  if (byWord) return byWord
  const read = readDecimal(text, part.unit)
  if (!read.ok) return unreadable(part, text, read.message)
  const hers = read.read
  const numbers = part.traps.filter((t) => readWord(t.answer) === null).map((trap) => ({ trap, value: trap.value, text: bareNumber(trap.answer, part.unit) }))
  if (answerWord) {
    const hit = numbers.find((t) => matchesSlip(hers, t, hers.place, ZERO))
    return hit ? slip(hit.trap) : wrong(part.wrongNote)
  }
  const verdict = judgeDecimal(hers, part, numbers)
  if (verdict.is === 'right') return part.angle === 'rad' && hers.degrees ? invalid(NO_DEGREE_SIGN) : correct(verdict.note)
  if (verdict.is === 'trap') return slip(numbers[verdict.index]!.trap)
  const unitNote = part.angle ? otherUnit(hers, part, part.angle) : null
  if (unitNote) return invalid(unitNote)
  if (part.angle && part.oneTurn && wholeTurns(hers, part, part.angle)) return invalid(IN_RANGE)
  if (isPercent(text, part.unit)) {
    const plain: DecimalRead = { ...hers, value: rat(hers.value.n, hers.value.d * 100n), place: hers.place - 2, countedPlace: hers.countedPlace - 2 }
    if (judgeDecimal(plain, part, []).is === 'right') return invalid(NO_PERCENT)
  }
  return verdict.is === 'note' ? invalid(verdict.message) : wrong(verdict.message ?? part.wrongNote)
}

const ABOUT = /^(?:(?:it'?s\s+|it\s+is\s+)?(?:about|approximately|approx\.?|around|roughly|nearly|almost|close\s+to|just\s+(?:under|over|below|above))|[~≈])\s*/i

/** A number read off a graph: how close it is counts, how many digits it has does not. */
function gradeReading(part: PartOf<'reading'>, text: string): PartGrade {
  if (text === '') return invalid(EMPTY)
  const bare = text.replace(ABOUT, '')
  // "62-66" is two readings, not −4. (The minus of 2e-3 and 10^-3 has no digit in front of it.)
  if (/\d\s*(?:[-−–—]|to)\s*\.?\d/.test(bare)) return invalid('Type one number: your best reading, not a range.')
  const decimal = readDecimal(bare, part.unit)
  let hers: number
  if (decimal.ok) hers = sizeOfRat(decimal.read.value)
  else {
    const exact = readExact(bare, { unit: part.unit })
    if (!exact.ok) return invalid('Type the number you read off the graph, in digits.')
    hers = exact.read.approx
  }
  const near = (value: number) => Math.abs(hers - value) <= part.tol * (1 + 1e-9) + 1e-12
  if (near(part.value)) return correct()
  const hit = part.traps.find((t) => near(t.value ?? numeralValue(t.answer, part.unit)))
  return hit ? slip(hit) : wrong(part.wrongNote)
}

const sizeOfRat = (r: Rat): number => Number(r.n) / Number(r.d)

function numeralValue(text: string, unit?: string): number {
  const read = readDecimal(text, unit)
  if (!read.ok) throw new Error(`parts: the slip “${text}” is not a number`)
  return sizeOfRat(read.read.value)
}

// ---------------------------------------------------------------------------
// Measured numbers: the significant-figures engine first, then the slips at HER figures
// ---------------------------------------------------------------------------

const ratOfText = (text: string): Rat | null => {
  const p = parseSigFigNumeral(text)
  return p.ok ? ratFromDec(sigFigDec(p.numeral)) : null
}

const ratAt = (r: Rat, figs: number): Rat => {
  const at = roundRatToSigFigs(r, figs)
  return ratFromDec({ int: at.m, exp: at.place })
}

const NO_MINUS = 'The size is right. Here the answer is written without a minus sign.'
const TOO_MANY_DIGITS = 'Right so far, but with too many digits. Decide how many of them the answer can keep, and round to that.'

/** The engine's last-resort sentences. In their place she reads the part's own note about where to look. */
const NO_REASON = /^(?:The digits themselves are off|Those are not the right digits)/

function gradeMeasured(part: PartOf<'measured'>, raw: string): PartGrade {
  if (raw === '') return invalid(EMPTY)
  const typed = tidySign(dropUnit(raw, part.unit))
  const base = gradeSigFigAnswer(part.task, typed)
  if (base.status === 'correct') return base.note ? { verdict: 'correct', message: base.message, note: base.note } : { verdict: 'correct', message: base.message }
  if (base.status === 'parse_error') return invalid(base.message)
  const engine = (): PartGrade => {
    if (base.pattern) return { verdict: 'mistake', mistake: base.pattern.id, witness: base.message, message: base.message }
    return wrong(NO_REASON.test(base.message) ? part.wrongNote : base.message)
  }
  if (!base.parsed || base.parsed.isZero || base.parsed.sigFigs < 1) return engine()
  const figs = base.parsed.sigFigs
  const hers = ratFromDec(sigFigDec(base.parsed))
  const { exactValue: exact, evaluation } = analyseSigFigTask(part.task)
  // The right value with the wrong figures: the engine has already said what is off.
  if (exact.n !== 0n && ratEq(ratAt(exact, figs), hers)) return engine()
  for (const trap of [...part.traps, ...(part.moreTraps ?? [])]) {
    const value = trap.value === undefined ? ratOfText(trap.answer) : ratOfNumber(trap.value)
    if (!value) throw new Error(`parts: the slip “${trap.answer}” is not a number`)
    if (value.n !== 0n && ratEq(ratAt(value, figs), hers)) return slip(trap)
  }
  // A size typed with a minus sign, on a part whose answers never have one: judge the number itself.
  if (!part.signed && exact.n > 0n && hers.n < 0n) {
    if (ratEq(rat(-hers.n, hers.d), ratOfText(part.answer)!)) return invalid(NO_MINUS)
    return gradeMeasured(part, typed.replace(/^\s*[-−–]\s*/, ''))
  }
  // Worked out from rounded numbers and not rounded at the end: the engine knows only the digits of the unrounded road.
  const { place, sigFigs } = evaluation.expected
  if (NO_REASON.test(base.message) && figs > sigFigs && base.parsed.lastSigPlace < place) {
    const kept = ratFromDec({ int: roundRatToPlace(hers, place).m, exp: place })
    if (ratEq(kept, ratOfText(part.answer)!)) return wrong(TOO_MANY_DIGITS)
  }
  return engine()
}

/** What a lesson writes for a measured part; the engine writes the rest. */
export type MeasuredBase = Omit<PartOf<'measured'>, 'kind' | 'answer' | 'task' | 'traps' | 'moreTraps'>

export interface MeasuredSlip {
  id: ErrorPatternId
  /** The calculation the slip does, or else its value before rounding. */
  task?: SigFigTask
  value?: number
  witness: string
}

/** An exact value written the way the task's answer is held: to its figures, or to its place for a rounding task. */
function heldLike(task: SigFigTask, exact: Rat): { text: string; firstDropped: number; tie: boolean; value: Rat } {
  const e = analyseSigFigTask(task).evaluation.expected
  const r = task.kind === 'round' || exact.n === 0n || e.sigFigs < 1 ? roundRatToPlace(exact, e.place) : roundRatToSigFigs(exact, e.sigFigs)
  return { text: canonicalForms(r.m, r.place).text, firstDropped: r.firstDropped, tie: r.tie, value: ratFromDec({ int: r.m, exp: r.place }) }
}

/**
 * A whole measured part from the calculation it asks for and the calculations its slips do: the engine writes the answer
 * and what each slip gives. A slip is left out when these numbers cannot tell it from the answer or from an earlier slip,
 * or when it is an exact half (it could honestly be written two ways). Any other slip with a 5 next (0.86053 as 0.861)
 * goes to `moreTraps`: the lessons draw by their `traps`, and a saved problem has to come out as it was.
 */
export function measuredPart(base: MeasuredBase, task: SigFigTask, slips: readonly MeasuredSlip[]): PartOf<'measured'> {
  const answer = analyseSigFigTask(task).evaluation.expected.text
  const seen: Rat[] = [ratOfText(answer)!]
  const traps: PartTrap[] = []
  const later: PartTrap[] = []
  for (const s of slips) {
    const exact = s.task ? analyseSigFigTask(s.task).exactValue : s.value !== undefined ? ratOfNumber(s.value) : null
    if (!exact) throw new Error(`parts: the measured slip ${s.id} needs a task or a value`)
    if (exact.n === 0n) continue
    const held = heldLike(task, exact)
    if (held.tie) continue
    const trap = { id: s.id, answer: held.text, value: sizeOfRat(exact), witness: s.witness }
    if (held.firstDropped === 5) {
      later.push(trap)
      continue
    }
    if (seen.some((r) => ratEq(r, held.value))) continue
    seen.push(held.value)
    traps.push(trap)
  }
  const moreTraps: PartTrap[] = []
  for (const trap of later) {
    const value = ratOfText(trap.answer)!
    if (seen.some((r) => ratEq(r, value))) continue
    seen.push(value)
    moreTraps.push(trap)
  }
  return { ...base, kind: 'measured', answer, task, traps, ...(moreTraps.length > 0 ? { moreTraps } : {}) }
}

/**
 * Whether every other honest route to a measured answer (a rounded number carried forward, unrounded atomic masses, the
 * other common constant) rounds to the same thing. A lesson draws again when one does not.
 */
export function agreeing(task: SigFigTask, others: readonly SigFigTask[]): boolean {
  const own = heldLike(task, analyseSigFigTask(task).exactValue).value
  return others.every((o) => ratEq(heldLike(task, analyseSigFigTask(o).exactValue).value, own))
}

// ---------------------------------------------------------------------------
// Ordered pairs, triples and vectors
// ---------------------------------------------------------------------------

type Exacts = { ok: true; reads: ExactRead[] } | { ok: false; message: string }

function readAll(items: readonly string[], unit?: string): Exacts {
  const reads: ExactRead[] = []
  for (const item of items) {
    const r = readExact(item, { sum: true, unit })
    if (!r.ok) return r
    reads.push(r.read)
  }
  return { ok: true, reads }
}

/** The worst match of a list of numbers against another, position by position. */
function matchAll(hers: readonly ExactRead[], answers: readonly NumberValue[]): ExactMatch {
  if (hers.length !== answers.length) return 'different'
  const each = hers.map((h, i) => matchExact(h, answers[i]!))
  for (const m of ['different', 'rounded', 'form'] as const) if (each.includes(m)) return m
  return 'same'
}

const noteOf = (hers: readonly ExactRead[], match: ExactMatch): string =>
  match === 'rounded' ? GIVE_EXACT : (hers.find((h) => h.note)?.note ?? 'Right value. Now write it in simplest form.')

/** A slip on a point, as coordinates. */
function trapTuple(part: PartOf<'point'>, trap: PartTrap): string[] {
  const read = readTuple(trap.answer, part.as, part.answer.length)
  if (!read.ok) throw new Error(`parts: the slip “${trap.answer}” is not a point: ${read.message}`)
  return read.items
}

function gradePoint(part: PartOf<'point'>, typed: string): PartGrade {
  if (typed === '') return invalid(EMPTY)
  const asked = inAskedUnit(typed, part.as === 'polar' ? (part.angle ?? 'rad') : undefined)
  if (!asked.ok) return asked.note
  const text = asked.text
  const tuple = readTuple(dropUnit(text, part.unit), part.as, part.answer.length)
  if (!tuple.ok) return unreadable(part, text, tuple.message)
  const all = readAll(tuple.items, part.unit)
  if (!all.ok) return unreadable(part, text, all.message)
  const hers = all.reads
  if (part.as === 'polar') return gradePolar(part, hers)
  const own = (texts: readonly string[]) => texts.map((t) => exactAnswer(t, { unit: part.unit }).value)
  const match = matchAll(hers, own(part.answer))
  if (match === 'same') return correct()
  for (const trap of part.traps) {
    const m = matchAll(hers, own(trapTuple(part, trap)))
    if (m === 'same' || m === 'form' || (m === 'rounded' && match === 'different')) return slip(trap)
  }
  return match === 'different' ? wrong(part.wrongNote) : invalid(noteOf(hers, match))
}

interface Polar {
  r: NumberValue
  /** Always in radians: a multiple of π, or a plain number of radians. */
  angle: NumberValue
}

const quantities = (v: NumberValue) => (v.kind === 'qty' ? [v.q] : v.terms)

/** The angle's unit as she wrote it: a degree sign means degrees, a π means radians, and a bare number is what was asked. */
function polarOf(reads: readonly ExactRead[], asked: 'deg' | 'rad'): Polar | null {
  const [r, t] = reads as [ExactRead, ExactRead]
  const unit = t.degrees ? 'deg' : quantities(t.value).some((q) => q.pi === 1) ? 'rad' : asked
  const angle = unit === 'deg' ? convertAngle(t.value, 'rad') : t.value
  return angle ? { r: r.value, angle } : null
}

const negated = (v: NumberValue): NumberValue =>
  v.kind === 'qty' ? { kind: 'qty', q: { ...v.q, n: v.q.n === 0 ? 0 : -v.q.n } } : { kind: 'sum', terms: v.terms.map((t) => ({ ...t, n: -t.n })) }

const plainRead = (value: NumberValue): ExactRead => ({ value, degrees: false, approx: 0 })

/** Every name of one point: whole turns added, or the opposite r with a half turn. */
function samePolar(a: Polar, b: Polar): boolean {
  const origin = (p: Polar) => p.r.kind === 'qty' && p.r.q.n === 0
  if (origin(a) || origin(b)) return origin(a) && origin(b)
  const halves = halfTurns(a.angle, b.angle, 'rad')
  if (halves === null) return false
  return matchExact(plainRead(a.r), halves % 2 === 0 ? b.r : negated(b.r)) === 'same'
}

function gradePolar(part: PartOf<'point'>, hers: readonly ExactRead[]): PartGrade {
  const asked = part.angle ?? 'rad'
  const own = (texts: readonly string[]): Polar => {
    const p = polarOf(
      texts.map((t) => exactAnswer(t)),
      asked,
    )
    if (!p) throw new Error(`parts: (${texts.join(', ')}) is not a polar point the reader knows`)
    return p
  }
  const answer = own(part.answer)
  const mine = polarOf(hers, asked)
  if (!mine) return invalid(NO_DEGREE_SIGN)
  if (samePolar(mine, answer)) return hers.some((h) => h.note) ? invalid(noteOf(hers, 'form')) : correct()
  for (const trap of part.traps) if (samePolar(mine, own(trapTuple(part, trap)))) return slip(trap)
  // A bare 30 where radians were asked for.
  const other = polarOf(hers, asked === 'deg' ? 'rad' : 'deg')
  if (other && samePolar(other, answer)) return invalid(asked === 'deg' ? ASKED_DEG : 'That angle looks like degrees. Put a degree sign on it, or write it in radians.')
  if (hers.some((h) => h.decimal) && nearPolar(mine, answer)) return invalid(GIVE_EXACT)
  if (asked === 'deg' && hers[1]!.decimal && !hers[1]!.degrees && nearPolar({ r: hers[0]!.value, angle: hers[1]!.value }, answer)) return invalid(ASKED_DEG)
  return wrong(part.wrongNote)
}

const sizeOf = (v: NumberValue): number => quantities(v).reduce((s, q) => s + (q.n / q.d) * Math.sqrt(q.rad) * (q.pi ? Math.PI : 1), 0)

function nearPolar(a: Polar, b: Polar): boolean {
  const at = (p: Polar): [number, number] => [sizeOf(p.r) * Math.cos(sizeOf(p.angle)), sizeOf(p.r) * Math.sin(sizeOf(p.angle))]
  const [x, y] = at(a)
  const [u, v] = at(b)
  return Math.hypot(x - u, y - v) <= 0.01 * Math.hypot(u, v)
}

/** A point whose coordinates are rounded: each one is judged as a rounded number. */
function gradeRoundedPoint(part: PartOf<'point'>, typed: string): PartGrade {
  if (typed === '') return invalid(EMPTY)
  const inUnit = inAskedUnit(typed, part.as === 'polar' ? (part.angle ?? 'rad') : undefined)
  if (!inUnit.ok) return inUnit.note
  const text = inUnit.text
  const values = part.values
  const places = part.places!
  if (!values || values.length !== part.answer.length) throw new Error('parts: a rounded point needs `values`, one for each coordinate')
  const tuple = readTuple(dropUnit(text, part.unit), part.as, part.answer.length)
  if (!tuple.ok) return unreadable(part, text, tuple.message)
  const reads: DecimalRead[] = []
  for (const item of tuple.items) {
    const r = readDecimal(item, part.unit)
    if (!r.ok) return unreadable(part, text, r.message)
    reads.push(r.read)
  }
  const judge = (targets: readonly number[]): DecimalVerdict[] => reads.map((r, i) => judgeDecimal(r, { value: targets[i]!, places }, []))
  const asked = part.angle ?? 'rad'
  const verdicts = judge(part.as === 'polar' ? polarTargets(reads, values as [number, number], asked) : values)
  if (verdicts.every((v) => v.is === 'right')) return correct(verdicts.flatMap((v) => (v.is === 'right' && v.note ? [v.note] : []))[0])

  for (const trap of part.traps) {
    const texts = trapTuple(part, trap).map((t) => bareNumber(t, part.unit))
    const all = reads.every((r, i) => {
      const value = trap.values?.[i]
      return matchesSlip(r, { text: texts[i]!, ...(value === undefined ? {} : { value }) }, -places, ZERO)
    })
    if (all) return slip(trap)
  }
  if (part.as === 'polar' && !reads[1]!.degrees) {
    const factor = asked === 'deg' ? Math.PI / 180 : 180 / Math.PI
    if (judge([values[0]!, values[1]! * factor]).every((v) => v.is === 'right')) return invalid(asked === 'deg' ? ASKED_DEG : ASKED_RAD)
  }
  if (verdicts.some((v) => v.is === 'wrong')) return wrong(part.wrongNote)
  return invalid(verdicts.flatMap((v) => (v.is === 'note' ? [v.message] : []))[0]!)
}

/** The name of the right polar point that is nearest to hers: turned by half turns, r changing sign with each odd one. */
function polarTargets(hers: readonly DecimalRead[], [r, angle]: [number, number], asked: 'deg' | 'rad'): [number, number] {
  const inDegrees = asked === 'deg' || hers[1]!.degrees
  const half = inDegrees ? 180 : Math.PI
  const own = inDegrees && asked === 'rad' ? (angle * 180) / Math.PI : angle
  const flips = sizeOfRat(hers[0]!.value) * r < 0 ? 1 : 0
  const turns = 2 * Math.round(((sizeOfRat(hers[1]!.value) - own) / half - flips) / 2) + flips
  return [flips ? -r : r, turns === 0 ? own : own + turns * half]
}

// ---------------------------------------------------------------------------
// Formulas and equations
// ---------------------------------------------------------------------------

const AMBIGUOUS =
  'That can be read in two ways. Put parentheses around what belongs together: the whole bottom of a fraction, the whole exponent, or everything a function covers.'
const NO_CARET = 'A power needs the sign ^ or a small raised digit behind the parenthesis. A plain digit there means times.'
const ROUNDED_NUMBERS = 'That is a rounded version of a right answer. Write it with the numbers the problem gives.'
const EXACT_NUMBERS = 'That is very close to a right answer, but it has a rounded decimal in it. Use exact numbers, like a fraction or a root.'

const SHAPE_NOTES: Record<ShapeIssue, string> = {
  'like terms': 'Right value. Now combine the like terms.',
  arithmetic: 'Right value. Now finish the arithmetic with the plain numbers.',
  'product left': 'Right value; now multiply it out.',
  'repeated factor': 'Right value. Now write a letter times itself as a power, or cancel it.',
  'not a product': 'Right value; now factor it.',
  'factor further': 'Right value, but one of the factors can still be factored.',
  cancel: 'Right value, but something on the bottom still cancels.',
}

/** The name of a formula on the left: a_n, f(x), f'(x), S_n, y, dy/dx, f⁻¹(x), (f ∘ g)(x). */
const FORMULA_NAME =
  /^\s*(?:d\s*[a-z]\s*\/\s*d\s*[a-zθ]|\(\s*[A-Za-z]\s*[∘o+\-−·*/]\s*[A-Za-z]\s*\)|[A-Za-zθα-ω]+(?:\s*_\s*(?:\{[^{}]*\}|\([^()]*\)|[A-Za-z0-9]+)|[₀-₉ₙ]+)?(?:\s*['′″]+|\s*\^\s*(?:\(\s*[-−]\s*1\s*\)|\{\s*[-−]\s*1\s*\}|[-−]\s*1)|⁻¹)?)(?:\s*\(.*\))?\s*$/

/** "rsin θ" and "Tcos(x)": one letter times a function, which only looks like a long name. "distance" and "cost" are names. */
const LETTER_TIMES_TRIG = /^\s*[A-Za-z]\s*(?:sin|cos|tan|sec|csc|cot)\s*(?:\^\s*\d+\s*)?(?:\(|θ|theta|[a-z]\s*$)/

/** The one letter an answer gives its formula ("r" in "r = 3csc(θ)"), if it does. */
const letterNamed = (answer: string): string | undefined => /^\s*([A-Za-z])\s*=/.exec(answer)?.[1]

/**
 * The formula itself, without "a_n =" in front. An equation with something else on the left is not a formula. With the
 * letter the answer solves for, "r(cos θ + sin θ) = 3" is known to be unsolved: r stands there as a factor, not as a name.
 */
function formulaOf(text: string, vars: readonly string[], solvedFor?: string): { ok: true; text: string } | { ok: false; message: string } {
  const sides = text.split('=')
  if (sides.length === 1) return { ok: true, text }
  const factor = solvedFor && new RegExp(`(?<![A-Za-z])${solvedFor}(?![A-Za-z])|(?<![A-Za-z])${solvedFor}(?=sin|cos|tan|sec|csc|cot)`)
  const isLetter = solvedFor && new RegExp(`^\\s*${solvedFor}\\s*(?:\\(\\s*(?:theta|[A-Za-zθ])\\s*\\)\\s*)?$`)
  const unsolved = (side: string): boolean => !!factor && !!isLetter && factor.test(side) && !isLetter.test(side)
  const alone = sides.some(unsolved) ? `That equation is not solved for ${solvedFor} yet. Get ${solvedFor} alone on one side.` : 'Type only the formula, without an equation around it.'
  if (sides.length > 2 || /[<>≤≥!]\s*$/.test(sides[0]!)) return { ok: false, message: alone }
  const isName = (side: string): boolean => {
    const letter = /^\s*([A-Za-zθα-ω](?:_[A-Za-z0-9]+)?)\s*(?:\(|$)/.exec(side)?.[1]
    return FORMULA_NAME.test(side) && !(letter && vars.includes(letter)) && !LETTER_TIMES_TRIG.test(side) && !unsolved(side)
  }
  const [left, right] = sides as [string, string]
  if (isName(left)) return right.trim() === '' ? { ok: false, message: 'Type the formula after the equals sign.' } : { ok: true, text: right }
  if (isName(right) && left.trim() !== '') return { ok: true, text: left }
  return { ok: false, message: alone }
}

function sampling(part: PartOf<'expression'> | PartOf<'equation'>): SampleOptions {
  return { vars: part.vars, ...(part.sample ? { sample: part.sample } : {}), ...(part.kind === 'expression' && part.integers ? { integers: true } : {}) }
}

function ownFormula(part: PartOf<'expression'>, text: string): Ex {
  const own = formulaOf(text, part.vars)
  const read = own.ok ? readExpr(own.text, { vars: part.vars }) : own
  if (!read.ok) throw new Error(`parts: the lesson's formula “${text}” cannot be read: ${read.message}`)
  return read.node
}

/** Whether hers has a value at the named point, as the answer does; any other letter takes a few ordinary values. */
function hasValueAt(hers: Ex, answer: Ex, at: Record<string, number>, vars: readonly string[]): boolean {
  return [1.37, 2.61, -0.83].every((v) => {
    const point = { ...Object.fromEntries(vars.map((name, i) => [name, v + i])), ...at }
    return Number.isNaN(evalEx(answer, point).v) || !Number.isNaN(evalEx(hers, point).v)
  })
}

/** (x - 2)2 with ^ in front of every digit that stands right behind a parenthesis, or null when none does. */
function withCarets(text: string): string | null {
  const raised = text.replace(/\)(\d)(?![\d.])/g, ')^$1')
  return raised === text ? null : raised
}

/** What is right about her formula before its slips are looked at: right, right but for its form, or null. */
function rightFormula(part: PartOf<'expression'>, text: string, hers: Ex, answer: Ex): PartGrade | null {
  if (compareEx(hers, answer, sampling(part)) !== 'same') return null
  const wider = widerBottom(text, { vars: part.vars })
  if (wider && compareEx(wider, answer, sampling(part)) !== 'same') return invalid(AMBIGUOUS)
  if (part.at && !hasValueAt(hers, answer, part.at, part.vars)) return invalid('Equal, but still zero over zero there. Simplify it first.')
  const issue = part.form && part.form !== 'any' ? shapeIssue(hers, answer, part.form) : null
  return issue ? invalid(SHAPE_NOTES[issue]) : correct()
}

/**
 * The right formula with a number in it rounded. A percent off is close enough to say so when the answer is exact. An
 * answer that holds decimals itself (200e^(0.35t)) must be met to a tenth of a percent, by a number with three digits or
 * more that is not one of its own: 1.06 for 1.0617, or 0.51 for 0.5, is another formula.
 */
function roundedNote(hers: readonly Ex[], answer: readonly Ex[], near: (close: number) => boolean): string | null {
  if (!hers.some(hasDecimal)) return null
  if (!answer.some(hasDecimal)) return near(0.01) ? EXACT_NUMBERS : null
  // Nothing was rounded when only a given number is off.
  if (hers.every((side, i) => differsInNumbers(side, answer[i]!))) return null
  const given = new Set(answer.flatMap(numbersOf).map(Number))
  const own = hers.flatMap(numbersOf).filter((t) => t.includes('.') && !given.has(Number(t)))
  return own.some((t) => t.replace(/\D/g, '').replace(/^0+/, '').length >= 3) && near(0.001) ? ROUNDED_NUMBERS : null
}

function gradeExpression(part: PartOf<'expression'>, text: string): PartGrade {
  if (text === '') return invalid(EMPTY)
  const body = formulaOf(text, part.vars, letterNamed(part.answer))
  if (!body.ok) return invalid(body.message)
  const read = readExpr(body.text, { vars: part.vars })
  if (!read.ok) return invalid(read.message)
  const answer = ownFormula(part, part.answer)
  const at = sampling(part)
  const right = rightFormula(part, body.text, read.node, answer)
  if (right) return right
  for (const trap of part.traps) if (compareEx(read.node, ownFormula(part, trap.answer), at) === 'same') return slip(trap)
  if (/^\s*1\s*e\s*$/i.test(body.text)) return invalid('Something is missing after the e. Type the whole formula.')
  if (!hasValue(read.node, at)) return invalid('That has no value: it divides by zero, or takes a root of a negative number. Check what you typed.')
  if (otherReadings(body.text, { vars: part.vars }).some((node) => compareEx(node, answer, at) === 'same')) return invalid(AMBIGUOUS)
  const raised = withCarets(body.text)
  const meant = raised === null ? null : readExpr(raised, { vars: part.vars })
  if (meant?.ok && compareEx(meant.node, answer, at) === 'same') return invalid(NO_CARET)
  const note = roundedNote([read.node], [answer], (close) => compareEx(read.node, answer, at, close) === 'near')
  return note ? invalid(note) : wrong(part.wrongNote)
}

function rightEquation(part: PartOf<'equation'>, text: string, hers: Equation, answer: Equation): PartGrade | null {
  const at = sampling(part)
  if (compareEquations(hers, answer, at) !== 'same') return null
  const wider = widerEquation(text, { vars: part.vars })
  if (wider && compareEquations(wider, answer, at) !== 'same') return invalid(AMBIGUOUS)
  if (part.form === 'standard' && !sameArrangement(hers, answer, at)) return invalid('That is a right equation, but not in the form this part asks for. Rearrange it.')
  return correct()
}

function ownEquation(part: PartOf<'equation'>, text: string): Equation {
  const r = readEquation(text, { vars: part.vars })
  if (!r.ok) throw new Error(`parts: the lesson's equation “${text}” cannot be read: ${r.message}`)
  return r.eq
}

function gradeEquation(part: PartOf<'equation'>, text: string): PartGrade {
  if (text === '') return invalid(EMPTY)
  const read = readEquation(text, { vars: part.vars })
  if (!read.ok) return invalid(read.message)
  const hers = read.eq
  const answer = ownEquation(part, part.answer)
  const at = sampling(part)
  const right = rightEquation(part, text, hers, answer)
  if (right) return right
  for (const trap of part.traps) if (compareEquations(hers, ownEquation(part, trap.answer), at) === 'same') return slip(trap)
  if (otherEquations(text, { vars: part.vars }).some((eq) => compareEquations(eq, answer, at) === 'same')) return invalid(AMBIGUOUS)
  const raised = withCarets(text)
  const meant = raised === null ? null : readEquation(raised, { vars: part.vars })
  if (meant?.ok && compareEquations(meant.eq, answer, at) === 'same') return invalid(NO_CARET)
  // r² = 4r cos θ, the step before r = 4 cos θ.
  if (part.vars.includes('r') && part.vars.includes('θ')) {
    const byR = (side: Ex): Ex => ({ t: 'mul', op: '*', l: { t: 'var', name: 'r' }, r: side })
    if (compareEquations(hers, { l: byR(answer.l), r: byR(answer.r) }, at) === 'same') return invalid('Right curve, but both sides still have an r to divide out.')
  }
  const note = roundedNote([hers.l, hers.r], [answer.l, answer.r], (close) => compareEquations(hers, answer, at, close) === 'near')
  if (note) return invalid(note)
  if (compareEquations(hers, answer, at) === 'unsure') return invalid('I can’t tell from this form whether it is the same curve. Solve it for one of the letters, or write it more simply.')
  return wrong(part.wrongNote)
}

/**
 * Whether a line, typed as it stands, is the right answer to this part. For the gate, which asks it of every formula on
 * the page: it leaves out the slips and the near misses, which `gradePart` tries before it says "wrong".
 */
export function takesAsRight(part: Part, line: string): boolean {
  if (part.kind === 'expression') {
    const body = formulaOf(line, part.vars, letterNamed(part.answer))
    const read = body.ok ? readExpr(body.text, { vars: part.vars }) : body
    return body.ok && read.ok && 'node' in read && rightFormula(part, body.text, read.node, ownFormula(part, part.answer))?.verdict === 'correct'
  }
  if (part.kind === 'equation') {
    const read = readEquation(line, { vars: part.vars })
    return read.ok && rightEquation(part, line, read.eq, ownEquation(part, part.answer))?.verdict === 'correct'
  }
  return gradePart({ ...part, traps: [] }, { [part.id]: line }).verdict === 'correct'
}

// ---------------------------------------------------------------------------
// Intervals and lists
// ---------------------------------------------------------------------------

const SET_SHAPE = 'Write it like (−47, 43] or x ≤ 43.'

/** Words that the set reader knows itself, or that are no letter of hers. */
const SET_WORDS = /^(?:inf|infty|infinity|oo|u|union|or|and|empty|none|reals?|r)$/i

/** Her set with whatever letter she used written as x, the one letter the set reader knows for certain. */
function inX(typed: string): string {
  const text = typed.replace(/,\s*(?=(?:or|and)\b)/g, ' ')
  const letters = new Set((text.match(/[A-Za-zα-ω]+/g) ?? []).filter((w) => !SET_WORDS.test(w)))
  const [only] = letters
  return letters.size === 1 && only!.length === 1 ? text.replace(new RegExp(`(?<![A-Za-z])${only}(?![A-Za-z])`, 'g'), 'x') : text
}

/** π as a decimal, for the set reader, which knows none: "[0, 2π]" is the interval of an angle that she copies. */
const withoutPi = (text: string): string =>
  text.replace(/(\d+(?:\.\d+)?)?\s*\*?\s*(?:π|\bpi\b|(?<=\d)pi\b)(?:\s*\/\s*(\d+))?/gi, (_, times?: string, by?: string) => ` ${((Number(times ?? 1) * Math.PI) / Number(by ?? 1)).toFixed(6)}`)

/** "|x| ≤ 6" as the interval it means. */
const withoutBars = (text: string): string =>
  text.replace(/^\s*\|\s*([A-Za-zθ])\s*\|\s*(<=|≤|<)\s*(\d+(?:\.\d+)?|\d+\s*\/\s*\d+)\s*$/, (_, letter: string, sign: string, n: string) => `-${n} ${sign} ${letter} ${sign} ${n}`)

function gradeInterval(part: PartOf<'interval'>, text: string): PartGrade {
  if (text === '') return invalid(EMPTY)
  const bare = text.replace(/^\s*(?:domain|range)\s*(?:is|[:=])\s*/i, '').replace(/^\s*[a-zθ]\s*(?:∈|\bis\s+in\b|\bin\b)\s*/i, '')
  const word = readWord(bare)
  const everything = /^\s*(?:(?:any|every|all)\s+(?:real\s+)?(?:numbers?|values?|x)|(?:all|any)\s+reals?|everything)\s*\.?\s*$/i.test(bare)
  const hers = word === 'no solution' || word === 'no real solution' ? '∅' : everything ? '(-inf, inf)' : inX(withoutPi(withoutBars(bare)))
  const read = parseSetAnswer(hers)
  if (!read.ok) {
    // The reader is shared with a screen that has two boxes, and speaks of the other one. And a lone 4 or t is no set.
    const elsewhere = /set-builder|isn't a set|belongs|Unexpected|before the bar/.test(read.error.message) || !/[[(<>≤≥]/.test(bare)
    return invalid(elsewhere ? SET_SHAPE : read.error.message)
  }
  const own = (t: string) => {
    const r = parseSetAnswer(withoutPi(t))
    if (!r.ok) throw new Error(`parts: the lesson's interval “${t}” cannot be read: ${r.error.message}`)
    return r.set
  }
  if (setsEqual(read.set, own(part.answer))) return correct()
  const hit = part.traps.find((t) => setsEqual(read.set, own(t.answer)))
  return hit ? slip(hit) : wrong(part.wrongNote)
}

/** One item of a list: a number, or the coordinates of a point. */
type Item = ExactRead[]
type ListRead = { ok: true; items: Item[] } | { ok: false; message: string }

const COMMA_BETWEEN = 'Put a comma between the numbers.'
/** "45° 135°" and "45° -45°": the degree sign ends a number, so the next one is another item. "90° - 45°" stays a difference. */
const SECOND_ANGLE = /(?:[°º˚]|deg(?:rees?)?)(?:\s*|\s+[-−+])[\d.√π]/i

/** `size` is how many coordinates an item has: 1 for plain numbers. */
function readList(text: string, size: number, unit?: string): ListRead {
  const items: Item[] = []
  for (const item of readItems(text, size > 1)) {
    if (size === 1 && SECOND_ANGLE.test(item)) return { ok: false, message: COMMA_BETWEEN }
    let texts = [item]
    if (size > 1) {
      const tuple = readTuple(item, 'point', size)
      if (!tuple.ok) return { ok: false, message: /^This needs/.test(tuple.message) ? `Write each point as (${['a', 'b', 'c'].slice(0, size).join(', ')}).` : tuple.message }
      texts = tuple.items
    } else if (isPoint(item)) return { ok: false, message: 'Type plain numbers here, not points.' }
    const all = readAll(texts, unit)
    if (!all.ok) return { ok: false, message: /space inside/.test(all.message) ? COMMA_BETWEEN : all.message }
    items.push(all.reads)
  }
  return items.length === 0 ? { ok: false, message: EMPTY } : { ok: true, items }
}

/** "(3, 4)" and "(3, 4), (5, 6)" but not "(3√11)/2": the first bracket closes around a comma. */
function pointSize(text: string): number {
  const t = text.trim()
  if (!t.startsWith('(')) return 1
  let depth = 0
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '(') depth++
    else if (t[i] === ')' && --depth === 0) return topLevel(t.slice(1, i)).length
  }
  return 1
}
const isPoint = (text: string): boolean => pointSize(text) > 1

const matchItem = (hers: Item, answer: Item): ExactMatch =>
  matchAll(
    hers,
    answer.map((a) => a.value),
  )

/** Her items paired with the right ones: how many of hers found a partner, and the worst match among the pairs. */
function pairUp(hers: readonly Item[], answers: readonly Item[], ordered: boolean): { paired: number; worst: ExactMatch } {
  const left = [...answers]
  const found: ExactMatch[] = []
  hers.forEach((h, i) => {
    if (ordered) {
      found.push(answers[i] ? matchItem(h, answers[i]!) : 'different')
      return
    }
    // The closest partner first, so that a rounded decimal never takes the place of an exact answer.
    for (const want of ['same', 'form', 'rounded'] as const) {
      const at = left.findIndex((a) => matchItem(h, a) === want)
      if (at < 0) continue
      left.splice(at, 1)
      found.push(want)
      return
    }
  })
  const pairs = found.filter((m) => m !== 'different')
  return { paired: pairs.length, worst: pairs.includes('rounded') ? 'rounded' : pairs.includes('form') ? 'form' : 'same' }
}

const EACH_IN_RANGE = 'Same directions, but give every angle in the range asked.'

function gradeValues(part: PartOf<'values'>, typed: string): PartGrade {
  // "-2 1/2" is one number, or two of the numbers asked for.
  // "3 -1 -4" is three numbers, not a subtraction. Without a sign ("3 1") she is asked for a comma.
  if (part.answer.length > 1 && isSpacedList(typed) && /\s[-−–+]/.test(typed.trim())) return gradeList(part, typed.trim().split(/\s+/).join(', '))
  return part.answer.length > 1 ? eitherReading(typed, (t) => gradeList(part, t), invalid) : gradeList(part, typed)
}

function gradeList(part: PartOf<'values'>, typed: string): PartGrade {
  if (typed === '') return invalid(EMPTY)
  const inUnit = inAskedUnit(typed, part.angle)
  if (!inUnit.ok) return inUnit.note
  const text = inUnit.text
  const none = noneWord(part)
  const loneWord = part.answer.length === 1 ? readWord(part.answer[0]!) : null
  const byWord = gradeWord(part, text, part.answer.length === 0 ? none : loneWord, [none])
  if (byWord) return byWord

  const ordered = part.ordered === true
  const size = pointSize([...part.answer, ...part.traps.map((t) => t.answer)].find((t) => readWord(t) === null) ?? '')
  const read = readList(text, size, part.unit)
  if (!read.ok) return invalid(read.message)
  const hers = read.items
  const own = (t: string): Item[] => {
    const r = readList(t, size, part.unit)
    if (!r.ok) throw new Error(`parts: the lesson's list “${t}” cannot be read: ${r.message}`)
    return r.items
  }
  const equal = (a: Item, b: Item) => ['same', 'form'].includes(matchItem(a, b))
  if (!ordered && hers.some((h, i) => hers.slice(0, i).some((g) => equal(h, g)))) return invalid(`One of those is listed twice. List each of the ${part.what} once.`)

  const answers = loneWord ? [] : part.answer.flatMap(own)
  const { paired, worst } = pairUp(hers, answers, ordered)
  const nothingWrong = paired === hers.length
  const complete = nothingWrong && paired === answers.length
  if (complete && worst === 'same') return part.angle === 'rad' && hers.some((h) => h.some((x) => x.degrees)) ? invalid(NO_DEGREE_SIGN) : correct()

  for (const trap of part.traps) {
    if (readWord(trap.answer) !== null) continue
    const theirs = own(trap.answer)
    const p = pairUp(hers, theirs, ordered)
    if (p.paired === hers.length && p.paired === theirs.length && (p.worst !== 'rounded' || !nothingWrong)) return slip(trap)
  }

  if (complete) return invalid(noteOf(hers.flat(), worst))
  if (part.angle && size === 1 && answers.length > 0) {
    const asked = part.angle
    const other = asked === 'deg' ? ASKED_DEG : ASKED_RAD
    const oneTurn = part.oneTurn === true
    if (hers.every((h) => answers.some((a) => angleNote(h[0]!, a[0]!.value, asked, oneTurn) === other))) return invalid(other)
    // -90° for 270°, as a calculator shows it. Every angle needs an answer of its own: 30° and 390° are one direction.
    const left = [...answers]
    const turned = hers.every((h) => {
      const at = left.findIndex((a) => equal(h, a) || angleNote(h[0]!, a[0]!.value, asked, oneTurn) === IN_RANGE)
      return at >= 0 && left.splice(at, 1).length > 0
    })
    if (oneTurn && turned && !nothingWrong) return invalid(hers.length === 1 ? IN_RANGE : EACH_IN_RANGE)
  }
  if (nothingWrong) return wrong(`Right so far, but there are more ${part.what} to find.`)
  if (ordered && hers.length === answers.length && pairUp(hers, answers, false).paired === answers.length) return wrong(`Those are the right ${part.what}, but not in the right order.`)
  return wrong(part.wrongNote)
}

// ---------------------------------------------------------------------------
// Complex numbers
// ---------------------------------------------------------------------------

const CX_FORM =
  'Right value, but it is not finished yet. Write it as a + bi: no i², no root of a negative number, no i on the bottom, and every root in simplest form.'

function gradeComplex(part: PartOf<'complex'>, text: string): PartGrade {
  if (text === '') return invalid(EMPTY)
  const read = readCx(text)
  if (!read.ok) return invalid(read.message)
  const own = (t: string): Cx[] => {
    const r = readCx(t)
    if (!r.ok) throw new Error(`parts: the lesson's complex number “${t}” cannot be read: ${r.message}`)
    return r.values
  }
  const answers = own(part.answer.join(', '))
  const hers = read.values.filter((z, i) => read.values.findIndex((w) => cxEq(w, z)) === i)
  if (sameCxList(hers, answers)) {
    if (!read.simplified) return invalid(CX_FORM)
    return hers.length < read.values.length ? invalid('One of those is listed twice. List each of them once.') : correct()
  }
  const hit = part.traps.find((t) => sameCxList(hers, own(t.answer)))
  if (hit) return slip(hit)
  if (hers.length < answers.length && hers.every((z) => answers.some((w) => cxEq(w, z)))) return wrong('Right so far, but there are more to find.')
  if (/\.\d/.test(text) && hers.length === answers.length && hers.every((z) => answers.some((w) => nearCx(z, w)))) return invalid(GIVE_EXACT)
  return wrong(part.wrongNote)
}

function readCx(text: string): { ok: true; values: Cx[]; simplified: boolean } | { ok: false; message: string } {
  // The complex reader knows raised digits as ^2 and has no decimals, so 2.5 goes in as the fraction it is.
  const raised = text
    .replace(/[²³⁴⁵⁶⁷⁸⁹]/g, (c) => `^${'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)}`)
    .replace(/(√|sqrt)\s*[-−]\s*(\d+)/g, '$1(-$2)')
    .replace(/(\d*)\.(\d{1,8})(?![\d.])/g, (_m, whole: string, part: string) => `(${frac(Number(whole + part), 10 ** part.length)})`)
  const list = readItems(raised, false).map((t) => t.replace(/^\s*[a-hj-zA-Z](?:_?\d)?\s*=\s*/, ''))
  const values: Cx[] = []
  let simplified = true
  for (const item of list) {
    // The reader below drops spaces, and would take "2 3" for 23.
    if (/[\d)]\s+\(?\d/.test(item)) return { ok: false, message: 'There is a space between two numbers. Put a sign or a comma there, or take the space out.' }
    let r: ReturnType<typeof parseCxAnswer>
    try {
      r = parseCxAnswer(item)
    } catch {
      return { ok: false, message: 'That number could not be checked exactly. Look for a slip of the keyboard.' }
    }
    if (!r.ok) return r
    values.push(...r.values)
    if (!r.simplified) simplified = false
  }
  return values.length === 0 ? { ok: false, message: EMPTY } : { ok: true, values, simplified }
}

function nearCx(a: Cx, b: Cx): boolean {
  const at = (z: Cx): [number, number] => [(z.re.n / z.re.d) * Math.sqrt(z.reRad), (z.im.n / z.im.d) * Math.sqrt(z.imRad)]
  const [x, y] = at(a)
  const [u, v] = at(b)
  return Math.hypot(x - u, y - v) <= 0.01 * Math.hypot(u, v)
}

// ---------------------------------------------------------------------------
// Choices and cards
// ---------------------------------------------------------------------------

const idsOf = (text: string): string[] =>
  text
    .split(',')
    .map((t) => t.trim())
    .filter((t) => t !== '')

function gradeChoice(part: PartOf<'choice'>, text: string): PartGrade {
  const picked =
    part.choices.find((c) => c.id === text) ??
    part.choices.find((c) => c.text === text) ??
    part.choices.find((c) => c.id.toLowerCase() === text.toLowerCase() || mathWords(c.text).toLowerCase() === text.toLowerCase())
  if (text === '' || !picked) return invalid('Choose one.')
  if (picked.id === part.answer || part.accept?.includes(picked.id)) return correct()
  const hit = part.traps.find((t) => t.answer === picked.id)
  return hit ? slip(hit) : wrong(part.wrongNote)
}

const sameIds = (a: readonly string[], b: readonly string[]): boolean => new Set(a).size === new Set(b).size && a.every((id) => b.includes(id))

function gradeMulti(part: PartOf<'multi'>, text: string): PartGrade {
  const picked = idsOf(text)
  if (picked.length === 0) return invalid('Choose every one that applies, then check.')
  if (picked.some((id) => !part.choices.some((c) => c.id === id))) return invalid('Choose from the list.')
  if (sameIds(picked, part.answer)) return correct()
  const hit = part.traps.find((t) => sameIds(picked, idsOf(t.answer)))
  if (hit) return slip(hit)
  if (picked.every((id) => part.answer.includes(id))) return wrong('Right so far, but there is more to choose.')
  if (part.answer.every((id) => picked.includes(id))) return wrong(`You have every one that belongs, and at least one that does not. ${part.wrongNote}`)
  return wrong(part.wrongNote)
}

function gradeOrder(part: PartOf<'order'>, text: string): PartGrade {
  const cards = idsOf(text)
  if (part.items.some((c) => !cards.includes(c.id))) return invalid('Put every card in place first.')
  const same = (b: readonly string[]) => cards.length === b.length && cards.every((id, i) => id === b[i])
  if (same(part.answer)) return correct()
  const hit = part.traps.find((t) => same(idsOf(t.answer)))
  return hit ? slip(hit) : wrong(part.wrongNote)
}

// ---------------------------------------------------------------------------
// Several boxes
// ---------------------------------------------------------------------------

function gradeBoxes(part: PartOf<'boxes'>, text: string): PartGrade {
  const each = splitBoxes(text)
  const label = (i: number) => mathWords(part.boxes[i]!.label).trim()
  const blank = part.boxes.flatMap((_, i) => (each[i] ? [] : [i]))
  if (blank.length === part.boxes.length) return invalid('Fill in the boxes first.')
  if (blank.length === 1) return invalid(`The box for ${label(blank[0]!)} is empty.`, part.boxes[blank[0]!]!.id)
  if (blank.length > 1) return invalid(blank.length <= 3 ? `These boxes are empty: ${joinList(blank.map(label))}.` : 'Some of the boxes are still empty.', part.boxes[blank[0]!]!.id)

  const look = (i: number, message: string) => invalid(`Check the box for ${label(i)}. ${message}`, part.boxes[i]!.id)
  const lowest = part.multiples === 'lowest'
  const hers: ExactRead[] = []
  for (const i of part.boxes.keys()) {
    const r = readExact(each[i]!, { sum: true })
    if (!r.ok) return look(i, r.message)
    if (lowest && !/^\+?0*[1-9]\d*$/.test(each[i]!)) return look(i, 'A coefficient is a whole number, 1 or more.')
    hers.push(r.read)
  }
  const answers = boxValues(part, part.answer)
  const matches = hers.map((h, i) => matchExact(h, answers[i]!.value))
  if (matches.every((m) => m === 'same')) return correct()

  // Where only the ratio matters: the one number that turns the answer into hers.
  const factor = part.multiples === 'right' || lowest ? commonFactor(hers, answers) : null
  const unfinished = hers.findIndex((h) => h.note !== undefined)
  if (factor !== null && part.multiples === 'right') return unfinished < 0 ? correct() : look(unfinished, hers[unfinished]!.note!)

  for (const trap of part.traps) {
    const texts = splitBoxes(trap.answer)
    if (texts.length !== part.boxes.length) throw new Error(`parts: the slip “${trap.answer}” does not have one number for each box`)
    // Where only the ratio matters, 2 : 2 is the slip 1 : 1 too.
    const slipFactor = part.multiples === 'right' && !texts.includes('*') ? commonFactor(hers, boxValues(part, trap.answer)) : null
    const all = texts.every((t, i) => {
      if (t === '*') return true
      if (slipFactor !== null) return true
      const m = matchExact(hers[i]!, exactAnswer(t).value)
      return m === 'same' || m === 'form' || (m === 'rounded' && matches[i] === 'different')
    })
    if (all) return slip(trap)
  }
  if (factor !== null) {
    const witness = `Your numbers are in the right ratio, but each of them divides by ${factor}. An equation keeps the smallest whole numbers that balance.`
    return { verdict: 'mistake', mistake: 'rx_not_lowest', witness, message: witness }
  }

  const off = matches.flatMap((m, i) => (m === 'different' ? [i] : []))
  if (off.length === 0) {
    const at = matches.findIndex((m) => m !== 'same')
    return look(at, matches[at] === 'rounded' ? GIVE_EXACT : hers[at]!.note!)
  }
  // Where only the ratio matters no single box can be blamed.
  if (part.multiples === 'right' || lowest || part.boxes.length === 1) return wrong(part.wrongNote)
  if (off.length === part.boxes.length && off.length > 4) return wrong(`${part.wrongNote} Every box needs another look.`)
  return wrong(`${part.wrongNote} Look again at ${joinList(off.map(label))}.`)
}

function boxValues(part: PartOf<'boxes'>, text: string): ExactRead[] {
  const texts = splitBoxes(text)
  if (texts.length !== part.boxes.length) throw new Error(`parts: “${text}” does not have one number for each box`)
  return texts.map((t) => exactAnswer(t))
}

/** Hers = k × the answer with one k for every box, or null. */
function commonFactor(hers: readonly ExactRead[], answers: readonly ExactRead[]): number | null {
  const at = answers.findIndex((a) => a.approx !== 0)
  if (at < 0) return null
  const k = hers[at]!.approx / answers[at]!.approx
  if (k === 0 || !Number.isFinite(k)) return null
  const agrees = (h: number, want: number) => Math.abs(h - want) <= 1e-11 * Math.max(Math.abs(h), Math.abs(want))
  return hers.every((h, i) => agrees(h.approx, k * answers[i]!.approx)) ? Math.round(k * 1e9) / 1e9 : null
}

// ---------------------------------------------------------------------------
// Chemical formulas
// ---------------------------------------------------------------------------

interface Species {
  parts: readonly FormulaPart[]
  /** Null: none was written. */
  charge: number | null
  waters: number
  state: string | null
}

type SpeciesRead = { ok: true; readings: Species[] } | { ok: false; message: string }

function readSpecies(text: string, ion: boolean): SpeciesRead {
  if (ion) {
    const r = readIonFormula(text)
    return r.ok ? { ok: true, readings: r.value.map((v) => ({ parts: v.parts, charge: v.charge, waters: 0, state: null })) } : { ok: false, message: r.error.message }
  }
  const r = readChemicalFormula(text)
  return r.ok ? { ok: true, readings: [{ parts: r.value.parts, charge: null, waters: r.value.waters ?? 0, state: r.value.state }] } : { ok: false, message: r.error.message }
}

/** The same formula written the same way. A state such as (aq) only counts when both have one. */
const sameWritten = (a: Species, b: Species): boolean =>
  sequenceKey(a.parts) === sequenceKey(b.parts) && a.charge === b.charge && a.waters === b.waters && (a.state === null || b.state === null || a.state === b.state)

function sameAtoms(a: Species, b: Species): boolean {
  const x = atomCounts(a.parts)
  const y = atomCounts(b.parts)
  return a.charge === b.charge && a.waters === b.waters && x.size === y.size && [...x].every(([symbol, n]) => y.get(symbol) === n)
}

function gradeFormula(part: PartOf<'formula'>, text: string): PartGrade {
  if (text === '') return invalid('Type the formula first.')
  const ion = part.ion === true
  // A space where a hydrate has its dot: CuSO4 5H2O.
  const read = readSpecies(/[·*.]\d*H2O/.test(part.answer) ? text.replace(/\s+(?=\d*\s*H[2₂]O\s*$)/, '·') : text, ion)
  if (!read.ok) return invalid(read.message)
  const own = (t: string): Species => {
    const r = readSpecies(t, ion)
    if (!r.ok) throw new Error(`parts: the lesson's formula “${t}” cannot be read: ${r.message}`)
    return r.readings[0]!
  }
  const is = (s: Species) => read.readings.some((r) => sameWritten(r, s))
  const answers = [part.answer, ...(part.accept ?? [])].map(own)
  if (answers.some(is)) return correct()
  const hit = part.traps.find((t) => is(own(t.answer)))
  if (hit) return slip(hit)
  if (ion && read.readings.every((r) => r.charge === null)) return invalid('Write the charge too, the way 2+ or − stands at the end of an ion.')
  if (read.readings.some((r) => answers.some((a) => sameAtoms(r, a)))) return invalid('Those are the right atoms, but the formula is not written the usual way. Check the order and the parentheses.')
  return wrong(part.wrongNote)
}

// ---------------------------------------------------------------------------
// A product of powers over a product of powers
// ---------------------------------------------------------------------------

function gradeFraction(part: PartOf<'fraction'>, text: string): PartGrade {
  const rows = fractionRows(text)
  const name = (id: string) => mathWords(part.species.find((s) => s.id === id)?.text ?? id)
  const missing = part.species.filter((s) => !/^[tbo]/.test(rows.get(s.id) ?? ''))
  if (missing.length === part.species.length) return invalid('Choose a place for each one first.')
  if (missing.length > 0) return invalid(`Choose a place for ${joinList(missing.map((s) => name(s.id)))}.`, missing[0]!.id)

  const hers = powersOf(part, rows)
  if (typeof hers === 'string') return invalid(`Check the exponent on ${name(hers)}. It takes a number, and an empty one counts as 1.`, hers)
  const own = (t: string): Map<string, NumberValue> => {
    const r = fractionRows(t)
    const lost = part.species.find((s) => !/^[tbo]/.test(r.get(s.id) ?? ''))
    if (lost) throw new Error(`parts: “${t}” does not place ${lost.id}`)
    const p = powersOf(part, r)
    if (typeof p === 'string') throw new Error(`parts: “${t}” has an unreadable exponent on ${p}`)
    return p
  }
  const same = (a: ReadonlyMap<string, NumberValue>, b: ReadonlyMap<string, NumberValue>) => part.species.every((s) => matchExact(plainRead(a.get(s.id)!), b.get(s.id)!) === 'same')
  if (same(hers, own(part.answer))) return correct()
  const hit = part.traps.find((t) => same(hers, own(t.answer)))
  return hit ? slip(hit) : wrong(part.wrongNote)
}

/** Each species with its exponent, negative on the bottom and 0 when left out; or the id whose exponent cannot be read. */
function powersOf(part: PartOf<'fraction'>, rows: ReadonlyMap<string, string>): Map<string, NumberValue> | string {
  const out = new Map<string, NumberValue>()
  for (const s of part.species) {
    const row = rows.get(s.id)!
    if (row[0] === 'o') {
      out.set(s.id, exactAnswer('0').value)
      continue
    }
    const typed = row.slice(1).trim()
    const read = readExact(typed === '' ? '1' : typed)
    if (!read.ok || read.read.degrees) return s.id
    out.set(s.id, row[0] === 'b' ? negated(read.read.value) : read.read.value)
  }
  return out
}
