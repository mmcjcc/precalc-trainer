/**
 * What the checker said about her last answer, in the shape the tutor takes. Every problem screen makes these while she
 * works, so this file stays light: the rest of the tutor's context (tutorContext.ts) brings the graders of every class
 * and loads when the tutor opens. Import from here on a problem screen, never from tutorContext.ts.
 */
import type { PwGrade } from '@/content/modules/piecewiseRate/grade'
import { FN_PATTERN } from '@/content/modules/domainRange/patterns'
import type { FaGrade } from '@/content/modules/factoring/grade'
import type { RfGrade } from '@/content/modules/rationalFns/grade'
import type { ScGrade } from '@/content/modules/signCharts/grade'
import type { CxGrade } from '@/content/modules/complexNums/grade'
import type { GeoGrade } from '@/content/modules/geometry/grade'
import type { PtGrade } from '@/content/modules/periodic/grade'
import type { QnGrade } from '@/content/modules/quantumNumbers/grade'
import type { RxGrade } from '@/content/modules/reactions/grade'
import type { Part, PartGrade as KitPartGrade } from '@/content/parts/types'
import { entryWords } from '@/problem/parts'
import { EC_PATTERN } from '@/content/modules/electrons/patterns'
import { POLY_PATTERN } from '@/content/modules/polynomials/patterns'
import { TR_PATTERN } from '@/content/modules/transformations/patterns'
import type { PartGrade } from '@/content/modules/explog/parts'
import type { TrigPartGrade } from '@/content/modules/trig/parts'
import type { OptPartGrade } from '@/content/modules/optimization/parts'
import { plain as optPlain } from '@/content/modules/optimization/text'
import { ERROR_PATTERNS } from '@/engine/matchers/catalog'
import type { OpsGrade } from '@/content/modules/functionOps/ops'
import type { DescriptionGrade, EconfigGrade, FunctionGrade, LogGrade, NmGrade, PolyGrade, SquareLineGrade, TransformGrade } from '@/engine'
import type { TrigStepResult } from '@/engine/trig'
import type { FinalAnswerGrade } from '@/problem/inequality'
import type { GfGrade } from '@/content/modules/graphFeatures/grade'
import type { AtomGrade, PatternHit, SigFigGrade, SigFigTapGrade, StepResult } from '@/shared/types'
import { TUTOR_LIMITS, type TutorMistake, type TutorVerdict } from '@/shared/tutor'

/** `text`, cut to what the tutor takes. */
export function clip(text: string, max: number): string {
  return text.length <= max ? text : text.slice(0, max)
}

function mistakeOf(pattern: PatternHit): TutorMistake {
  return {
    ...(pattern.id ? { id: clip(pattern.id, 80) } : {}),
    title: clip(pattern.title, 200),
    lesson: clip(pattern.lesson, TUTOR_LIMITS.field),
    ...(pattern.witness ? { witness: clip(pattern.witness, TUTOR_LIMITS.field) } : {}),
  }
}

export function withMessage(status: TutorVerdict['status'], message: string | undefined, line?: string, mistake?: TutorMistake): TutorVerdict {
  return {
    status,
    ...(line ? { line: clip(line, TUTOR_LIMITS.line) } : {}),
    ...(message ? { message: clip(message, TUTOR_LIMITS.field) } : {}),
    ...(mistake ? { mistake } : {}),
  }
}

/** A worked-line StepResult, rejected or accepted. */
export function verdictFromStep(result: StepResult, herText: string): TutorVerdict {
  if (result.ok) {
    return withMessage('accepted', result.detected?.detail, result.normalized?.text ?? herText)
  }
  const status = result.verdict === 'parse_error' ? 'parse_error' : 'rejected'
  const message = result.counterexample?.message ?? result.parseError?.message
  return withMessage(status, message, herText, result.pattern ? mistakeOf(result.pattern) : undefined)
}

/** Interval + set-builder final answer (inequalities and the number line). */
export function verdictFromSetAnswer(grade: FinalAnswerGrade, texts: { interval: string; set: string }): TutorVerdict | null {
  const line = [
    texts.interval.trim() ? `interval: ${texts.interval.trim()}` : '',
    texts.set.trim() ? `set: ${texts.set.trim()}` : '',
  ]
    .filter(Boolean)
    .join('; ')
  if (grade.mismatch) {
    return withMessage('wrong', grade.mismatch.witness ?? grade.mismatch.lesson, line, mistakeOf(grade.mismatch))
  }
  const bad = [grade.interval, grade.setBuilder].find((f) => f.status === 'parse' || f.status === 'wrong')
  if (bad?.status === 'parse') return withMessage('parse_error', bad.message, line, bad.pattern ? mistakeOf(bad.pattern) : undefined)
  if (bad?.status === 'wrong') return withMessage('wrong', bad.message, line, bad.pattern ? mistakeOf(bad.pattern) : undefined)
  if (grade.done) return withMessage('correct', undefined, line)
  return null
}

/** Domain, range, or composition grade from the function engine. */
export function verdictFromFunction(grade: FunctionGrade): TutorVerdict | null {
  if (grade.verdict === 'unsupported') return null
  if (grade.verdict === 'correct') return withMessage('correct', grade.message)
  if (grade.verdict === 'wrong') return withMessage('wrong', grade.message)
  if (grade.verdict === 'invalid') return withMessage('parse_error', grade.message)
  const id = FN_PATTERN[grade.mistake]
  const info = ERROR_PATTERNS[id]
  return withMessage('wrong', grade.witness, undefined, {
    id,
    title: clip(info.title, 200),
    lesson: clip(info.lesson, TUTOR_LIMITS.field),
    witness: clip(grade.witness, TUTOR_LIMITS.field),
  })
}

/**
 * Electron-configuration grades (one, or the diagram and the unpaired count together).
 * Unreadable input and the wrong written form are a parse error, not a wrong answer.
 * A named mistake carries the catalog lesson plus the engine's sentence about her answer.
 */
export function verdictFromEconfig(grades: readonly EconfigGrade[]): TutorVerdict | null {
  if (grades.length === 0) return null
  const invalid = grades.find((g) => g.verdict === 'invalid' || g.verdict === 'unsupported')
  if (invalid && (invalid.verdict === 'invalid' || invalid.verdict === 'unsupported')) return withMessage('parse_error', invalid.message)
  const mistake = grades.find((g) => g.verdict === 'mistake')
  if (mistake && mistake.verdict === 'mistake') {
    const id = EC_PATTERN[mistake.mistake]
    const info = ERROR_PATTERNS[id]
    return withMessage('wrong', mistake.witness, undefined, {
      id,
      title: clip(info.title, 200),
      lesson: clip(info.lesson, TUTOR_LIMITS.field),
      witness: clip(mistake.witness, TUTOR_LIMITS.field),
    })
  }
  const wrong = grades.find((g) => g.verdict === 'wrong')
  if (wrong && wrong.verdict === 'wrong') return withMessage('wrong', wrong.message)
  if (grades.every((g) => g.verdict === 'correct')) {
    const message = grades.map((g) => (g.verdict === 'correct' ? g.message : '')).filter(Boolean).join(' ')
    return withMessage('correct', message)
  }
  return null
}

/**
 * Polynomial grades (precalculus Unit 2): one, or the parts of one check together. Unreadable input and an
 * answer that is equal but not in the form asked for are a parse error, not a wrong answer. A named mistake
 * carries the catalog lesson plus the engine's sentence about her numbers. `line` is the line she typed,
 * for a line-by-line problem.
 */
export function verdictFromPoly(grades: readonly (PolyGrade | SquareLineGrade)[], line?: string): TutorVerdict | null {
  if (grades.length === 0) return null
  const invalid = grades.find((g) => g.verdict === 'invalid' || g.verdict === 'unsupported')
  if (invalid && (invalid.verdict === 'invalid' || invalid.verdict === 'unsupported')) return withMessage('parse_error', invalid.message, line)
  const mistake = grades.find((g) => g.verdict === 'mistake')
  if (mistake && mistake.verdict === 'mistake') {
    const id = POLY_PATTERN[mistake.mistake]
    const info = ERROR_PATTERNS[id]
    return withMessage('wrong', mistake.witness, line, {
      id,
      title: clip(info.title, 200),
      lesson: clip(info.lesson, TUTOR_LIMITS.field),
      witness: clip(mistake.witness, TUTOR_LIMITS.field),
    })
  }
  const wrong = grades.find((g) => g.verdict === 'wrong')
  if (wrong && wrong.verdict === 'wrong') return withMessage('wrong', wrong.message, line)
  const message = grades.map((g) => (g.verdict === 'correct' ? g.message : '')).filter(Boolean).join(' ')
  return withMessage('correct', message, line)
}

/**
 * Factoring grades (precalculus Unit 2): the boxes of one check together. A box that is not an attempt makes the
 * whole check a parse error; a named fa_ slip carries the catalog lesson plus the sentence about her product.
 */
export function verdictFromFactoring(grades: readonly FaGrade[]): TutorVerdict | null {
  if (grades.length === 0) return null
  const invalid = grades.find((g) => g.verdict === 'invalid')
  if (invalid && invalid.verdict === 'invalid') return withMessage('parse_error', invalid.message)
  const mistake = grades.find((g) => g.verdict === 'mistake')
  if (mistake && mistake.verdict === 'mistake') {
    const info = ERROR_PATTERNS[mistake.mistake]
    return withMessage('wrong', mistake.witness, undefined, {
      id: mistake.mistake,
      title: clip(info.title, 200),
      lesson: clip(info.lesson, TUTOR_LIMITS.field),
      witness: clip(mistake.witness, TUTOR_LIMITS.field),
    })
  }
  const wrong = grades.find((g) => g.verdict === 'wrong')
  if (wrong && wrong.verdict === 'wrong') return withMessage('wrong', wrong.message)
  const message = grades.map((g) => (g.verdict === 'correct' ? g.message : '')).filter(Boolean).join(' ')
  return withMessage('correct', message)
}

/** Spectrum order, or any light grade already shaped like a sig-fig grade. Incomplete taps are not a verdict. */
export function verdictFromOrder(grade: { status: 'correct' | 'wrong' | 'incomplete'; message: string; pattern?: PatternHit }): TutorVerdict | null {
  if (grade.status === 'incomplete') return null
  return withMessage(grade.status, grade.message, undefined, grade.pattern ? mistakeOf(grade.pattern) : undefined)
}

export function verdictFromSigFig(grade: SigFigGrade): TutorVerdict {
  return withMessage(grade.status, grade.message, undefined, grade.pattern ? mistakeOf(grade.pattern) : undefined)
}

export function verdictFromTaps(grade: SigFigTapGrade): TutorVerdict {
  const pattern = grade.patterns[0]
  return withMessage(grade.correct ? 'correct' : 'wrong', grade.message, undefined, pattern ? mistakeOf(pattern) : undefined)
}

/** First named mistake across the boxes, matching the card she is looking at. */
export function verdictFromAtom(grade: AtomGrade): TutorVerdict {
  const pattern = grade.patterns[0]
  return withMessage(grade.status, grade.message, undefined, pattern ? mistakeOf(pattern) : undefined)
}

export function verdictFromGraph(grade: GfGrade): TutorVerdict | null {
  if (grade.incomplete) return null
  if (grade.correct) return withMessage('correct', "That's the graph.")
  const pattern = grade.patterns[0]
  const field = grade.fields.find((f) => f.status === 'wrong')
  return withMessage('wrong', pattern?.witness ?? field?.message, undefined, pattern ? mistakeOf(pattern) : undefined)
}

/** One-to-one and even/odd verdict cards: right or wrong, in the card's own words. */
export function verdictFromYesNo(correct: boolean, message: string, line: string): TutorVerdict {
  return withMessage(correct ? 'correct' : 'wrong', message, line)
}

/** Check-it / twin number boxes. */
export function verdictFromChecked(fields: { status: string; message: string }[], done: boolean): TutorVerdict | null {
  const filled = fields.filter((f) => f.status !== 'empty')
  if (filled.length === 0) return null
  const parse = filled.find((f) => f.status === 'parse')
  if (parse) return withMessage('parse_error', parse.message)
  const wrong = filled.find((f) => f.status === 'wrong')
  if (wrong) return withMessage('wrong', wrong.message)
  if (done) return withMessage('correct', filled.map((f) => f.message).filter(Boolean).join(' '))
  return null
}

/** Transformation, piecewise, or average-rate grade. The catalog lesson rides along with her witness. */
export function verdictFromTransform(grade: TransformGrade | DescriptionGrade): TutorVerdict | null {
  if (grade.verdict === 'unsupported') return null
  if (grade.verdict === 'correct') return withMessage('correct', grade.message)
  if (grade.verdict === 'wrong') return withMessage('wrong', grade.message)
  if (grade.verdict === 'invalid') return withMessage('parse_error', grade.message)
  const id = TR_PATTERN[grade.mistake]
  const info = ERROR_PATTERNS[id]
  return withMessage('wrong', grade.witness, undefined, {
    id,
    title: clip(info.title, 200),
    lesson: clip(info.lesson, TUTOR_LIMITS.field),
    witness: clip(grade.witness, TUTOR_LIMITS.field),
  })
}

/** Piecewise domain, range, continuity, or a function written from a graph. The id is already a pw_ catalog id. */
export function verdictFromPw(grade: PwGrade): TutorVerdict | null {
  if (grade.verdict === 'correct') return withMessage('correct', grade.message)
  if (grade.verdict === 'wrong') return withMessage('wrong', grade.message)
  if (grade.verdict === 'invalid') return withMessage('parse_error', grade.message)
  const info = ERROR_PATTERNS[grade.id]
  return withMessage('wrong', grade.witness, undefined, {
    id: grade.id,
    title: clip(info.title, 200),
    lesson: clip(info.lesson, TUTOR_LIMITS.field),
    witness: clip(grade.witness, TUTOR_LIMITS.field),
  })
}

/** Rational functions. The mistake id is already an rf_ catalog id. Unreadable input is a parse error. */
export function verdictFromRf(grade: RfGrade): TutorVerdict | null {
  if (grade.verdict === 'correct') return withMessage('correct', grade.message)
  if (grade.verdict === 'wrong') return withMessage('wrong', grade.message)
  if (grade.verdict === 'invalid') return withMessage('parse_error', grade.message)
  const info = ERROR_PATTERNS[grade.mistake]
  return withMessage('wrong', grade.witness, undefined, {
    id: grade.mistake,
    title: clip(info.title, 200),
    lesson: clip(info.lesson, TUTOR_LIMITS.field),
    witness: clip(grade.witness, TUTOR_LIMITS.field),
  })
}

/** Sign charts. The mistake id is already an sc_ catalog id. Unreadable input is a parse error. */
export function verdictFromSc(grade: ScGrade): TutorVerdict | null {
  if (grade.verdict === 'correct') return withMessage('correct', grade.message)
  if (grade.verdict === 'wrong') return withMessage('wrong', grade.message)
  if (grade.verdict === 'invalid') return withMessage('parse_error', grade.message)
  const info = ERROR_PATTERNS[grade.mistake]
  return withMessage('wrong', grade.witness, undefined, {
    id: grade.mistake,
    title: clip(info.title, 200),
    lesson: clip(info.lesson, TUTOR_LIMITS.field),
    witness: clip(grade.witness, TUTOR_LIMITS.field),
  })
}

/**
 * A logarithm grade (a value, a rewritten form, or an equation's solution). The mistake id is
 * already a log_ catalog id. Unreadable input is a parse error, not a wrong answer. The worked
 * explanation is not part of the verdict: it contains the answer.
 */
export function verdictFromLog(grade: LogGrade, line?: string): TutorVerdict | null {
  if (grade.verdict === 'unsupported') return null
  if (grade.verdict === 'correct') return withMessage('correct', grade.message, line)
  if (grade.verdict === 'wrong') return withMessage('wrong', grade.message, line)
  if (grade.verdict === 'invalid') return withMessage('parse_error', grade.message, line)
  const info = ERROR_PATTERNS[grade.mistake]
  return withMessage('wrong', grade.witness, line, {
    id: grade.mistake,
    title: clip(info.title, 200),
    lesson: clip(info.lesson, TUTOR_LIMITS.field),
    witness: clip(grade.witness, TUTOR_LIMITS.field),
  })
}

/** Complex numbers. The mistake id is already a cx_ catalog id. Unreadable input is a parse error. */
export function verdictFromCx(grade: CxGrade): TutorVerdict | null {
  if (grade.verdict === 'correct') return withMessage('correct', grade.message)
  if (grade.verdict === 'wrong') return withMessage('wrong', grade.message)
  if (grade.verdict === 'invalid') return withMessage('parse_error', grade.message)
  const info = ERROR_PATTERNS[grade.mistake]
  return withMessage('wrong', grade.witness, undefined, {
    id: grade.mistake,
    title: clip(info.title, 200),
    lesson: clip(info.lesson, TUTOR_LIMITS.field),
    witness: clip(grade.witness, TUTOR_LIMITS.field),
  })
}

/** Quantum numbers. The mistake id is already a qn_ catalog id. Unreadable input is a parse error. */
export function verdictFromQn(grade: QnGrade): TutorVerdict | null {
  if (grade.verdict === 'correct') return withMessage('correct', grade.message)
  if (grade.verdict === 'wrong') return withMessage('wrong', grade.message)
  if (grade.verdict === 'invalid') return withMessage('parse_error', grade.message)
  const info = ERROR_PATTERNS[grade.mistake]
  return withMessage('wrong', grade.witness, undefined, {
    id: grade.mistake,
    title: clip(info.title, 200),
    lesson: clip(info.lesson, TUTOR_LIMITS.field),
    witness: clip(grade.witness, TUTOR_LIMITS.field),
  })
}

/** The periodic table. The mistake id is already a pt_ catalog id. Unreadable input is a parse error. */
export function verdictFromPt(grade: PtGrade): TutorVerdict | null {
  if (grade.verdict === 'correct') return withMessage('correct', grade.message)
  if (grade.verdict === 'wrong') return withMessage('wrong', grade.message)
  if (grade.verdict === 'invalid') return withMessage('parse_error', grade.message)
  const info = ERROR_PATTERNS[grade.mistake]
  return withMessage('wrong', grade.witness, undefined, {
    id: grade.mistake,
    title: clip(info.title, 200),
    lesson: clip(info.lesson, TUTOR_LIMITS.field),
    witness: clip(grade.witness, TUTOR_LIMITS.field),
  })
}

/**
 * Chemical nomenclature. The mistake id is already an nm_ catalog id. Unreadable input, a capital-letter problem
 * and an answer not in the form asked for are a parse error; a problem outside the model gives no verdict.
 */
export function verdictFromNm(grade: NmGrade): TutorVerdict | null {
  if (grade.verdict === 'unsupported') return null
  if (grade.verdict === 'correct') return withMessage('correct', grade.message)
  if (grade.verdict === 'wrong') return withMessage('wrong', grade.message)
  if (grade.verdict === 'invalid') return withMessage('parse_error', grade.message)
  const info = ERROR_PATTERNS[grade.mistake]
  return withMessage('wrong', grade.witness, undefined, {
    id: grade.mistake,
    title: clip(info.title, 200),
    lesson: clip(info.lesson, TUTOR_LIMITS.field),
    witness: clip(grade.witness, TUTOR_LIMITS.field),
  })
}

/** Chemical reactions (chapter 11). The id is an rx_ id, or the nomenclature engine's nm_ id on a formula part. Unreadable input is a parse error. */
export function verdictFromRx(grade: RxGrade): TutorVerdict | null {
  if (grade.verdict === 'correct') return withMessage('correct', grade.message)
  if (grade.verdict === 'wrong') return withMessage('wrong', grade.message)
  if (grade.verdict === 'invalid') return withMessage('parse_error', grade.message)
  const info = ERROR_PATTERNS[grade.mistake]
  return withMessage('wrong', grade.witness, undefined, {
    id: grade.mistake,
    title: clip(info.title, 200),
    lesson: clip(info.lesson, TUTOR_LIMITS.field),
    witness: clip(grade.witness, TUTOR_LIMITS.field),
  })
}

/** Geometry. The mistake id is already a geo_ catalog id. Unreadable input is a parse error. */
export function verdictFromGeo(grade: GeoGrade): TutorVerdict | null {
  if (grade.verdict === 'correct') return withMessage('correct', grade.message)
  if (grade.verdict === 'wrong') return withMessage('wrong', grade.message)
  if (grade.verdict === 'invalid') return withMessage('parse_error', grade.message)
  const info = ERROR_PATTERNS[grade.mistake]
  return withMessage('wrong', grade.witness, undefined, {
    id: grade.mistake,
    title: clip(info.title, 200),
    lesson: clip(info.lesson, TUTOR_LIMITS.field),
    witness: clip(grade.witness, TUTOR_LIMITS.field),
  })
}

/**
 * One part of an exponential/log graph or a growth and decay word problem (Unit 3, second half). The mistake
 * id is already a catalog id (exp_, or a log_ id the problem computed). Unreadable input is a parse error.
 */
export function verdictFromExpLogPart(grade: PartGrade, herText?: string): TutorVerdict | null {
  const line = herText?.trim() ? herText.trim() : undefined
  if (grade.verdict === 'correct') return withMessage('correct', grade.message, line)
  if (grade.verdict === 'wrong') return withMessage('wrong', grade.message, line)
  if (grade.verdict === 'invalid') return withMessage('parse_error', grade.message, line)
  const info = ERROR_PATTERNS[grade.mistake]
  return withMessage('wrong', grade.witness, line, {
    id: grade.mistake,
    title: clip(info.title, 200),
    lesson: clip(info.lesson, TUTOR_LIMITS.field),
    witness: clip(grade.witness, TUTOR_LIMITS.field),
  })
}

/**
 * One part of an angle or unit-circle problem (precalculus Unit 4). The mistake id is already a trig_ catalog id.
 * Unreadable input, and an answer in a form that is not asked for (not simplest radical form, a calculator decimal,
 * the wrong unit), is a parse error: nothing was graded.
 */
export function verdictFromTrigStep(result: TrigStepResult, herText: string): TutorVerdict {
  if (result.ok) {
    return withMessage('accepted', result.message, result.normalizedText ?? herText)
  }
  const status = result.verdict === 'parse_error' ? 'parse_error' : 'rejected'
  return withMessage(status, result.message, herText, result.pattern ? mistakeOf(result.pattern) : undefined)
}

export function verdictFromTrigPart(grade: TrigPartGrade, herText?: string): TutorVerdict | null {
  const line = herText?.trim() ? herText.trim() : undefined
  if (grade.verdict === 'correct') return withMessage('correct', grade.message, line)
  if (grade.verdict === 'wrong') return withMessage('wrong', grade.message, line)
  if (grade.verdict === 'invalid') return withMessage('parse_error', grade.message, line)
  const info = ERROR_PATTERNS[grade.mistake]
  return withMessage('wrong', grade.witness, line, {
    id: grade.mistake,
    title: clip(info.title, 200),
    lesson: clip(info.lesson, TUTOR_LIMITS.field),
    witness: clip(grade.witness, TUTOR_LIMITS.field),
  })
}

/**
 * One part of an optimization problem (precalculus Unit 2). The mistake id is already an opt_ catalog id; the
 * sentences hold KaTeX, read back as words. Unreadable input, an equation of the wrong kind for the box, a unit of the
 * wrong kind (or none on an area) and a rounding not asked for are a parse error: nothing was graded.
 */
export function verdictFromOptPart(grade: OptPartGrade, herText?: string): TutorVerdict | null {
  const line = herText?.trim() ? herText.trim() : undefined
  if (grade.verdict === 'correct') return withMessage('correct', optPlain(grade.message), line)
  if (grade.verdict === 'wrong') return withMessage('wrong', optPlain(grade.message), line)
  if (grade.verdict === 'invalid') return withMessage('parse_error', optPlain(grade.message), line)
  const info = ERROR_PATTERNS[grade.mistake]
  const witness = optPlain(grade.witness)
  return withMessage('wrong', witness, line, {
    id: grade.mistake,
    title: clip(info.title, 200),
    lesson: clip(info.lesson, TUTOR_LIMITS.field),
    witness: clip(witness, TUTOR_LIMITS.field),
  })
}

/** Operations with functions. The mistake id is already an op_ catalog id. */
export function verdictFromOps(grade: OpsGrade): TutorVerdict {
  if (grade.verdict === 'correct') return withMessage('correct', grade.message)
  if (grade.verdict === 'wrong') return withMessage('wrong', grade.message)
  if (grade.verdict === 'invalid') return withMessage('parse_error', grade.message)
  const info = ERROR_PATTERNS[grade.mistake]
  return withMessage('wrong', grade.witness, undefined, {
    id: grade.mistake,
    title: clip(info.title, 200),
    lesson: clip(info.lesson, TUTOR_LIMITS.field),
    witness: clip(grade.witness, TUTOR_LIMITS.field),
  })
}

/** Decomposition check (composition). A parse or an unsupported problem is a parse_error. */
export function verdictFromDecomposition(result: { ok: boolean; message: string; reason?: string }): TutorVerdict {
  const parse = !result.ok && (result.reason === 'parse_f' || result.reason === 'parse_g' || result.reason === 'unsupported')
  if (parse) return withMessage('parse_error', result.message)
  return withMessage(result.ok ? 'correct' : 'wrong', result.message)
}

/** A part of any parts-kit lesson; `text` is her answer as the grader read it. */
export function verdictFromParts(grade: KitPartGrade, part: Part, text: string): TutorVerdict {
  const line = entryWords(part, text) || undefined
  if (grade.verdict === 'correct') return withMessage('correct', grade.message, line)
  if (grade.verdict === 'wrong') return withMessage('wrong', grade.message, line)
  if (grade.verdict === 'invalid') return withMessage('parse_error', grade.message, line)
  const info = ERROR_PATTERNS[grade.mistake]
  return withMessage('wrong', grade.witness, line, {
    id: grade.mistake,
    title: clip(info.title, 200),
    lesson: clip(info.lesson, TUTOR_LIMITS.field),
    witness: clip(grade.witness, TUTOR_LIMITS.field),
  })
}
