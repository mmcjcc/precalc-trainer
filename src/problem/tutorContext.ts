/**
 * Builds the tutor's TutorContext at the moment she presses Send.
 * Field sources: docs/progress/tutor-core.md §6. Never her name, email, or account.
 */
import { divisionWork } from '@/content/modules/polyDivision/grade'
import { zerosWork } from '@/content/modules/polyZeros/grade'
import { faWork } from '@/content/modules/factoring/grade'
import { rfWork } from '@/content/modules/rationalFns/build'
import { scWork } from '@/content/modules/signCharts/build'
import { cxWork } from '@/content/modules/complexNums/build'
import { geoWork } from '@/content/modules/geometry/build'
import { ptWork } from '@/content/modules/periodic/grade'
import { qnWork } from '@/content/modules/quantumNumbers/grade'
import { nmWork } from '@/content/modules/nomenclature/grade'
import { moWork } from '@/content/modules/moles/grade'
import { rxWork } from '@/content/modules/reactions/grade'
import { partsCanonical, partsStatement, partsWork as kitPartsWork } from '@/problem/parts'
import { mathWords } from '@/shared/mathText'
import type { ProblemInstance } from '@/content/types'
import { logFormsWork } from '@/content/modules/logForms'
import { partsWork } from '@/content/modules/explog/parts'
import { trigWork } from '@/content/modules/trig/parts'
import { plain as trigPlain } from '@/content/modules/trig/text'
import { optWork, stagesFor as optStagesFor } from '@/content/modules/optimization/parts'
import { plain as optPlain } from '@/content/modules/optimization/text'
import { finalRoute } from '@/engine/optim'
import { getModule, hasModule } from '@/content/registry'
import { decodeSlotStep } from '@/problem/evenOdd'
import type { Attempt } from '@/store'
import { TUTOR_LIMITS, type TutorContext, type TutorVerdict } from '@/shared/tutor'
import { assertGeometryQuestion } from './geometryQuestions'
import { clip, withMessage } from './tutorVerdict'

export { assertGeometryQuestion }
export * from './tutorVerdict'

const STEP_KINDS = new Set(['inequality', 'inverse', 'evenOdd', 'diffQuotient'])

const GF_WORK = ['increasing', 'decreasing', 'globalMax', 'globalMin', 'localMax', 'localMin'] as const
const FN_WORK = ['answer', 'f', 'g'] as const
/** Polynomial answer boxes in reading order; a module's other boxes follow in the order they were stored. */
const POLY_WORK = ['vertex', 'axis', 'opens', 'extremumKind', 'extremumValue'] as const

function pushLine(lines: string[], label: string, text: string | undefined) {
  const t = text?.trim()
  if (!t) return
  lines.push(clip(`${label}: ${t}`, TUTOR_LIMITS.line))
}

function pushRecord(lines: string[], record: Record<string, string> | undefined, order: readonly string[]) {
  if (!record) return
  const seen = new Set<string>()
  for (const key of order) {
    seen.add(key)
    pushLine(lines, key, record[key])
  }
  for (const [key, value] of Object.entries(record)) {
    if (!seen.has(key)) pushLine(lines, key, value)
  }
}

function workOf(instance: ProblemInstance, attempt: Attempt | null): string[] {
  if (!attempt) return []
  if (STEP_KINDS.has(instance.kind)) {
    return attempt.steps
      .slice(0, TUTOR_LIMITS.lines)
      .map((step) => {
        if (instance.kind !== 'evenOdd') return clip(step.text, TUTOR_LIMITS.line)
        const decoded = decodeSlotStep(step.text)
        if (!decoded) return clip(step.text, TUTOR_LIMITS.line)
        const prefix = decoded.slot === 'A' ? 'f(-x): ' : '-f(x): '
        return clip(prefix + decoded.expr, TUTOR_LIMITS.line)
      })
  }
  // Polynomials (Unit 2): her accepted lines when the problem is worked line by line, then her answer boxes.
  if (instance.answer.type === 'quadratics') {
    const lines = attempt.steps.map((step) => clip(step.text, TUTOR_LIMITS.line))
    pushRecord(lines, attempt.final?.polyEntries, POLY_WORK)
    return lines.slice(0, TUTOR_LIMITS.lines)
  }
  // Synthetic division: the rows of her table as rows, then her answers, in reading order.
  if (instance.answer.type === 'polyDivision') {
    const { question, degree, c } = instance.answer
    return divisionWork(question, degree, c, attempt.final?.polyEntries)
      .slice(0, TUTOR_LIMITS.lines)
      .map((line) => clip(line, TUTOR_LIMITS.line))
  }
  // Zeros, end behavior, a polynomial from its zeros, rational root candidates: her boxes in reading order.
  if (instance.answer.type === 'polyZeros') {
    return zerosWork(instance.answer, attempt.final?.polyEntries)
      .slice(0, TUTOR_LIMITS.lines)
      .map((line) => clip(line, TUTOR_LIMITS.line))
  }
  // Factoring: her boxes in reading order (what is cubed or the pairs, then the factored form).
  if (instance.answer.type === 'factoring') {
    return faWork(instance.answer, attempt.final?.polyEntries)
      .slice(0, TUTOR_LIMITS.lines)
      .map((line) => clip(line, TUTOR_LIMITS.line))
  }
  if (instance.answer.type === 'rationalFns') {
    return rfWork(instance.answer, attempt.final?.polyEntries)
      .slice(0, TUTOR_LIMITS.lines)
      .map((line) => clip(line, TUTOR_LIMITS.line))
  }
  if (instance.answer.type === 'signCharts') {
    return scWork(instance.answer, attempt.final?.polyEntries)
      .slice(0, TUTOR_LIMITS.lines)
      .map((line) => clip(line, TUTOR_LIMITS.line))
  }
  if (instance.answer.type === 'complexNums') {
    return cxWork(instance.answer, attempt.final?.polyEntries)
      .slice(0, TUTOR_LIMITS.lines)
      .map((line) => clip(line, TUTOR_LIMITS.line))
  }
  if (instance.answer.type === 'logForms') {
    return logFormsWork(instance.answer, attempt.final?.polyEntries)
      .slice(0, TUTOR_LIMITS.lines)
      .map((line) => clip(line, TUTOR_LIMITS.line))
  }
  if (instance.answer.type === 'logProperties' || instance.answer.type === 'expLogEquations') {
    const lines = attempt.steps.map((step) => clip(step.text, TUTOR_LIMITS.line))
    const box = attempt.final?.polyEntries?.answer?.trim()
    if (box) lines.push(clip(box, TUTOR_LIMITS.line))
    return lines.slice(0, TUTOR_LIMITS.lines)
  }
  // Graphs and inverses, and growth and decay word problems: her boxes, part by part.
  if (instance.answer.type === 'expLogGraphs' || instance.answer.type === 'expModels') {
    return partsWork(instance.answer.stages, attempt.final?.polyEntries)
      .slice(0, TUTOR_LIMITS.lines)
      .map((line) => clip(line, TUTOR_LIMITS.line))
  }
  // Optimization: her boxes, part by part; the letter of her final equation decides which parts 4 and 5 were.
  if (instance.answer.type === 'optimization') {
    const a = instance.answer
    const entries = attempt.final?.polyEntries
    const route = entries?.final ? finalRoute(entries.final, a.quantity, a.domain) : null
    return optWork(optStagesFor(a, route), entries)
      .slice(0, TUTOR_LIMITS.lines)
      .map((line) => clip(line, TUTOR_LIMITS.line))
  }
  // Angles, right triangles and the unit circle: her boxes, part by part (a quadrant by its name).
  if (instance.answer.type === 'angleMeasure' || instance.answer.type === 'rightTriangle' || instance.answer.type === 'unitCircle' || instance.answer.type === 'sinusoids' || instance.answer.type === 'otherTrigGraphs' || instance.answer.type === 'inverseTrig' || instance.answer.type === 'trigFormulas' || instance.answer.type === 'trigEquations' || instance.answer.type === 'obliqueTriangles') {
    return trigWork(instance.answer.stages, attempt.final?.polyEntries)
      .slice(0, TUTOR_LIMITS.lines)
      .map((line) => clip(line, TUTOR_LIMITS.line))
  }
  if (instance.answer.type === 'trigIdentities') {
    if (instance.answer.question === 'express') {
      return trigWork(instance.answer.stages, attempt.final?.polyEntries)
        .slice(0, TUTOR_LIMITS.lines)
        .map((line) => clip(line, TUTOR_LIMITS.line))
    }
    return attempt.steps
      .slice(0, TUTOR_LIMITS.lines)
      .map((step) => clip(step.text, TUTOR_LIMITS.line))
  }
  if (instance.answer.type === 'geometry') {
    return geoWork(instance.answer, attempt.final?.polyEntries)
      .slice(0, TUTOR_LIMITS.lines)
      .map((line) => clip(line, TUTOR_LIMITS.line))
  }
  if (instance.answer.type === 'periodic') {
    return ptWork(instance.answer, attempt.final?.polyEntries)
      .slice(0, TUTOR_LIMITS.lines)
      .map((line) => clip(line, TUTOR_LIMITS.line))
  }
  if (instance.answer.type === 'quantum') {
    return qnWork(instance.answer, attempt.final?.polyEntries)
      .slice(0, TUTOR_LIMITS.lines)
      .map((line) => clip(line, TUTOR_LIMITS.line))
  }
  if (instance.answer.type === 'nomenclature') {
    return nmWork(instance.answer, attempt.final?.polyEntries)
      .slice(0, TUTOR_LIMITS.lines)
      .map((line) => clip(line, TUTOR_LIMITS.line))
  }
  // The mole and formulas (chemistry chapter 10): her parts, with their units, in reading order.
  if (instance.answer.type === 'mole') {
    return moWork(instance.answer, attempt.final?.polyEntries)
      .slice(0, TUTOR_LIMITS.lines)
      .map((line) => clip(line, TUTOR_LIMITS.line))
  }
  if (instance.answer.type === 'reactions') {
    return rxWork(instance.answer, attempt.final?.polyEntries)
      .slice(0, TUTOR_LIMITS.lines)
      .map((line) => clip(line, TUTOR_LIMITS.line))
  }
  if (instance.answer.type === 'parts') {
    return kitPartsWork(instance.answer, attempt.final?.polyEntries)
      .slice(0, TUTOR_LIMITS.lines)
      .map((line) => clip(line, TUTOR_LIMITS.line))
  }
  const final = attempt.final
  if (!final) return []
  const lines: string[] = []
  pushLine(lines, 'interval', final.interval)
  pushLine(lines, 'set', final.set)
  pushLine(lines, 'coefficient', final.sfText)
  pushLine(lines, 'power', final.sfPower)
  pushLine(lines, 'intermediate', final.sfIntermediate)
  pushRecord(lines, final.atEntries, [])
  if (instance.answer.type === 'electrons' && instance.answer.question.kind === 'order' && final.ltOrder && final.ltOrder.length > 0) {
    const labels = new Map(instance.answer.question.items.map((item) => [item.id, item.label]))
    pushLine(lines, 'order', final.ltOrder.map((id) => labels.get(id) ?? id).join(' → '))
  }
  if (instance.answer.type === 'electrons' && instance.answer.question.kind === 'econfig') {
    pushLine(lines, 'answer', final.ecText)
    pushLine(lines, 'diagram', final.ecDiagram)
  }
  pushRecord(lines, final.gfEntries, GF_WORK)
  pushRecord(lines, final.fnEntries, FN_WORK)
  return lines.slice(0, TUTOR_LIMITS.lines)
}

function statementOf(instance: ProblemInstance, attempt: Attempt | null, finished: boolean): string {
  const answer = instance.answer
  let text = instance.statementText
  if (answer.type === 'sigFigs' || answer.type === 'atoms' || answer.type === 'electrons') {
    const context = answer.context.trim()
    text = context ? `${answer.prompt} ${context}` : answer.prompt
  } else if (answer.type === 'graphFeatures') {
    const turns = answer.turns.map((t) => `(${t.x}, ${t.y}) ${t.kind}`).join(', ')
    text = `${answer.shape} shape, turning points ${turns}, left end ${answer.leftEnd}, right end ${answer.rightEnd}`
  } else if (answer.type === 'domainRange') {
    const which = answer.question === 'domain' ? 'Find the domain of' : 'Find the range of'
    text = `${which} ${instance.statementText}`
  } else if (answer.type === 'composition') {
    text = `${answer.question}: ${instance.statementText}`
  } else if (answer.type === 'functionOps') {
    text = instance.statementText
  } else if (answer.type === 'quadratics' || answer.type === 'polyDivision') {
    text = `f(x) = ${answer.f}. ${answer.prompt}`
  } else if (answer.type === 'polyZeros') {
    // pz.build gives zeros and a point, not f: there f is the answer, and the statement text is the question.
    text = answer.form === 'hidden' ? `${instance.statementText} ${answer.prompt}` : `f(x) = ${answer.f}. ${answer.prompt}`
  } else if (answer.type === 'factoring') {
    text = `${answer.f}. ${answer.prompt}`
  } else if (answer.type === 'rationalFns') {
    text = answer.question === 'equation' ? `${answer.equation}. ${answer.prompt}` : `f(x) = ${answer.f}. ${answer.prompt}`
  } else if (answer.type === 'signCharts') {
    text = `${answer.inequality}. ${answer.prompt}`
  } else if (answer.type === 'complexNums') {
    text =
      answer.question === 'zeros'
        ? `f(x) = ${answer.f}. One zero is ${answer.givenZero}. ${answer.prompt}`
        : `${answer.expression}. ${answer.prompt}`
  } else if (answer.type === 'logForms') {
    text = `${answer.problem}. ${answer.prompt}`
  } else if (answer.type === 'logProperties') {
    text = `${answer.expr}. ${answer.prompt}`
  } else if (answer.type === 'expLogEquations') {
    text = `${answer.equation}. ${answer.prompt}`
  } else if (answer.type === 'expLogGraphs') {
    // A matching problem shows four graphs or four equations: the tutor gets each candidate's formula. In
    // equation mode she sees one graph and the four equations, not the function on its own.
    const candidates = answer.candidates?.length ? ` ${answer.matchMode === 'graph' ? 'Graphs' : 'Equations'}: ${answer.candidates.map((c) => `${c.letter}: ${answer.fnName}(x) = ${c.f}`).join('; ')}.` : ''
    text = answer.matchMode === 'equation' ? `${answer.prompt}${candidates}` : `${answer.fnName}(x) = ${answer.f}. ${answer.prompt}${candidates}`
  } else if (answer.type === 'expModels') {
    text = answer.prompt
  } else if (answer.type === 'angleMeasure' || answer.type === 'rightTriangle' || answer.type === 'unitCircle' || answer.type === 'sinusoids' || answer.type === 'otherTrigGraphs' || answer.type === 'inverseTrig' || answer.type === 'trigIdentities' || answer.type === 'trigFormulas' || answer.type === 'trigEquations' || answer.type === 'obliqueTriangles') {
    // The prompt as words (its KaTeX read back), the given equation (Unit 5), and the figure, which the tutor cannot
    // see; four graphs to match are said by their formulas, as expLogGraphs' candidates are.
    const display = answer.display ? ` ${trigPlain(answer.display)}` : ''
    const figure = answer.figure.ariaLabel.trim() ? ` Figure: ${answer.figure.ariaLabel}` : ''
    const graphs = answer.figure.graphs?.length ? ` Graphs: ${answer.figure.graphs.map((g) => `${g.letter}: ${g.formula ?? 'a graph'}`).join('; ')}.` : ''
    const stepStmt = answer.type === 'trigIdentities' && answer.question !== 'express' ? `${instance.statementText}. ` : ''
    text = `${stepStmt}${trigPlain(answer.prompt)}${display}${figure}${graphs}`
  } else if (answer.type === 'optimization') {
    // The prompt as words, and the pens' figure when the problem has one.
    text = `${optPlain(answer.prompt)}${answer.figure ? ` Figure: ${answer.figure.ariaLabel}` : ''}`
  } else if (answer.type === 'geometry') {
    assertGeometryQuestion(answer.question)
    const lines = answer.lines?.length ? ` Lines: ${answer.lines.join(' | ')}` : ''
    // A problem stated in words alone (a list of facts) has no figure to describe.
    const figure = answer.figure.ariaLabel.trim() ? ` Figure: ${answer.figure.ariaLabel}` : ''
    text = `${answer.prompt}${lines}${figure}`
  } else if (answer.type === 'quantum') {
    text = answer.figure ? `${answer.prompt} Figure: ${answer.figure.ariaLabel}` : answer.prompt
  } else if (answer.type === 'periodic' || answer.type === 'nomenclature' || answer.type === 'mole') {
    text = answer.prompt
  } else if (answer.type === 'reactions') {
    text = answer.prompt
  } else if (answer.type === 'parts') {
    text = partsStatement(answer, finished ? answer.parts.length : (attempt?.final?.polyStage ?? 0))
  }
  const clipped = clip(text, TUTOR_LIMITS.field)
  return clipped.trim() ? clipped : clip(instance.title, TUTOR_LIMITS.field)
}

function canonicalOf(instance: ProblemInstance): string[] {
  const answer = instance.answer
  let lines: string[] = []
  if (STEP_KINDS.has(instance.kind)) lines = instance.canonical.map((c) => c.text)
  else if (
    answer.type === 'sigFigs' ||
    answer.type === 'atoms' ||
    answer.type === 'electrons' ||
    answer.type === 'graphFeatures' ||
    answer.type === 'domainRange' ||
    answer.type === 'composition' ||
    answer.type === 'functionOps' ||
    answer.type === 'transformations' ||
    answer.type === 'piecewiseRate' ||
    answer.type === 'quadratics' ||
    answer.type === 'polyDivision' ||
    answer.type === 'polyZeros' ||
    answer.type === 'factoring' ||
    answer.type === 'rationalFns' ||
    answer.type === 'signCharts' ||
    answer.type === 'complexNums' ||
    answer.type === 'logForms' ||
    answer.type === 'logProperties' ||
    answer.type === 'expLogEquations' ||
    answer.type === 'expLogGraphs' ||
    answer.type === 'expModels' ||
    answer.type === 'geometry' ||
    answer.type === 'periodic' ||
    answer.type === 'nomenclature' ||
    answer.type === 'quantum' ||
    answer.type === 'mole' ||
    answer.type === 'reactions'
  ) {
    lines = answer.reveal
  } else if (answer.type === 'angleMeasure' || answer.type === 'rightTriangle' || answer.type === 'unitCircle' || answer.type === 'sinusoids' || answer.type === 'otherTrigGraphs' || answer.type === 'inverseTrig' || answer.type === 'trigIdentities' || answer.type === 'trigFormulas' || answer.type === 'trigEquations' || answer.type === 'obliqueTriangles') {
    lines = answer.reveal.map(trigPlain)
  } else if (answer.type === 'optimization') {
    lines = answer.reveal.map(optPlain)
  } else if (answer.type === 'parts') {
    lines = partsCanonical(answer)
  }
  return lines.slice(0, TUTOR_LIMITS.lines).map((line) => clip(line, TUTOR_LIMITS.line))
}

function answerOf(instance: ProblemInstance): string | undefined {
  const answer = instance.answer
  let text = ''
  switch (answer.type) {
    case 'set':
      text = [answer.interval, answer.setBuilder].filter(Boolean).join(' ; ')
      break
    case 'parity':
      text = answer.verdict
      break
    case 'inverse':
      text = answer.inverse ?? 'not one-to-one'
      break
    case 'diffQuotient':
      text = answer.simplified
      break
    case 'sigFigs':
    case 'atoms':
    case 'electrons':
    case 'quadratics':
    case 'polyDivision':
    case 'polyZeros':
    case 'factoring':
    case 'rationalFns':
    case 'signCharts':
    case 'complexNums':
    case 'logForms':
    case 'logProperties':
    case 'expLogEquations':
    case 'expLogGraphs':
    case 'expModels':
    case 'angleMeasure':
    case 'rightTriangle':
    case 'unitCircle':
    case 'sinusoids':
    case 'otherTrigGraphs':
    case 'inverseTrig':
    case 'trigIdentities':
    case 'trigFormulas':
    case 'trigEquations':
    case 'obliqueTriangles':
    case 'optimization':
    case 'geometry':
    case 'periodic':
    case 'nomenclature':
    case 'quantum':
    case 'mole':
    case 'reactions':
      text = answer.expectedDisplay
      break
    case 'parts':
      text = mathWords(answer.expectedDisplay)
      break
    case 'graphFeatures':
      text = [answer.increasing, answer.decreasing, answer.globalMax, answer.globalMin, answer.localMax, answer.localMin].join(' | ')
      break
    case 'domainRange':
      text = answer.interval
      break
    case 'composition':
      if (answer.question === 'expr') text = answer.simplified ?? ''
      else if (answer.question === 'value') text = answer.valueText ?? ''
      else if (answer.question === 'domain') text = answer.interval ?? ''
      else text = `f(x) = ${answer.f}; g(x) = ${answer.g}`
      break
    case 'functionOps':
      text = answer.answerText
      break
    case 'transformations':
      if (answer.question === 'describe') text = answer.sentences.join('; ')
      else if (answer.question === 'point') text = answer.imagePoint ?? ''
      else text = answer.formula
      break
    case 'piecewiseRate':
      if (answer.question === 'evaluate') text = answer.valueText ?? ''
      else if (answer.question === 'rate') text = answer.rateText ?? ''
      else if (answer.question === 'graph') text = (answer.asks ?? []).map((a) => `f(${a.x}) = ${a.valueText}`).join(' | ')
      else if (answer.question === 'domain') text = [answer.domainText, answer.rangeText].filter(Boolean).join(' | ')
      else if (answer.question === 'continuous') text = answer.kText ?? ''
      else text = (answer.rows ?? []).map((r) => `${r.formula} for ${r.condition}`).join(' | ')
      break
    default:
      text = ''
  }
  const clipped = clip(text, TUTOR_LIMITS.field).trim()
  return clipped ? clipped : undefined
}

function cleanVerdict(verdict: TutorVerdict): TutorVerdict {
  const mistake = verdict.mistake
    ? {
        ...(verdict.mistake.id ? { id: clip(verdict.mistake.id, 80) } : {}),
        title: clip(verdict.mistake.title, 200),
        lesson: clip(verdict.mistake.lesson, TUTOR_LIMITS.field),
        ...(verdict.mistake.witness ? { witness: clip(verdict.mistake.witness, TUTOR_LIMITS.field) } : {}),
      }
    : undefined
  return withMessage(verdict.status, verdict.message, verdict.line, mistake)
}

function subjectOf(moduleId: string): TutorContext['subject'] {
  if (!hasModule(moduleId)) return 'precalculus'
  const subject = getModule(moduleId).subject
  if (subject === 'Chemistry') return 'chemistry'
  if (subject === 'Geometry') return 'geometry'
  return 'precalculus'
}

/**
 * Problem, her work so far, the checker's latest verdict, and the reference solution.
 * `finished` is true once the flow is showing its completion card.
 */
export function buildTutorContext(
  instance: ProblemInstance,
  attempt: Attempt | null,
  verdict: TutorVerdict | null | undefined,
  finished: boolean,
): TutorContext {
  const answer = answerOf(instance)
  const subject = subjectOf(instance.moduleId)
  return {
    problemId: instance.id,
    ...(attempt?.id ? { attemptId: attempt.id } : {}),
    moduleId: instance.moduleId,
    subject,
    kind: instance.kind,
    title: clip(instance.title, 200),
    instructions: clip(instance.instructions, TUTOR_LIMITS.field),
    statement: statementOf(instance, attempt, finished),
    work: workOf(instance, attempt),
    ...(verdict ? { verdict: cleanVerdict(verdict) } : {}),
    canonical: canonicalOf(instance),
    ...(answer ? { answer } : {}),
    finished,
    revealed: Boolean(attempt?.steps.some((s) => s.revealed) || attempt?.final?.revealed === true),
  }
}
