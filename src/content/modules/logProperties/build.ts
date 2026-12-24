/**
 * Expand or condense a logarithm, one expression at a time, built from the seed.
 * `expandLog` / `condenseLog` supply the finished form; a draw is kept only when that form
 * really is finished and still equal to the start, and some wrong next line is a named slip.
 */
import { problemId } from '@/content/registry'
import type { Rng } from '@/content/rng'
import type { AnswerSpec, CanonicalStep, DifficultyKnobs, ProblemInstance, TemplateDef } from '@/content/types'
import { checkLogRewrite, condenseLog, expandLog, isExpandedLog, isSingleLog } from '@/engine'
import type { CalcPanels, PropertyTag, VarName } from '@/shared/types'
import {
  CONDENSE_HINT,
  CONDENSE_NUDGE,
  EXPAND_HINT,
  EXPAND_NUDGE,
  LogSkip,
  anyShows,
  catalogExample,
  gcd,
  ipow,
  searchSeed,
  staticTexts,
} from '../explog/text'
import { logSame } from '../explog/anchor'
import { LP_RULES, LP_RULE_IDS, lpRuleFor } from './rules'

export const LP_MODULE_ID = 'logProperties' as const

export type LogPropertiesAnswer = Extract<AnswerSpec, { type: 'logProperties' }>

const NO_GRAPH = { kind: 'none' as const }
const NO_CALC: CalcPanels = { ti84: [], nspire: [] }
const TAG: PropertyTag = 'simplify'

interface Drawn {
  expr: string
  vars: VarName[]
  path: string[]
  answer: string
  trap: string
  trapAnswer: string
}

function varsOf(expr: string): VarName[] {
  const vars: VarName[] = []
  if (/(?<![A-Za-z])x(?![A-Za-z])/.test(expr)) vars.push('x')
  if (/(?<![A-Za-z])y(?![A-Za-z])/.test(expr)) vars.push('y')
  if (/(?<![A-Za-z])n(?![A-Za-z])/.test(expr)) vars.push('n')
  return vars.length ? vars : ['x']
}

function accepted(prev: string, next: string, vars: readonly VarName[]): boolean {
  return checkLogRewrite(prev, next, { assumePositive: true, vars: [...vars] }).ok
}

function namedSlip(prev: string, next: string, vars: readonly VarName[]): string | null {
  const r = checkLogRewrite(prev, next, { assumePositive: true, vars: [...vars] })
  if (r.ok || !r.pattern) return null
  const id = r.pattern.id
  return id.startsWith('log_') && id !== 'log_check_answers' ? id : null
}

function pickSlip(expr: string, vars: readonly VarName[], answer: string, candidates: readonly string[]): { id: string; text: string } {
  const forms = [answer]
  const hint = staticTexts(LP_RULES, EXPAND_HINT, EXPAND_NUDGE).concat(staticTexts(LP_RULES, CONDENSE_HINT, CONDENSE_NUDGE))
  for (const text of candidates) {
    if (!text || text.replace(/\s+/g, '') === answer.replace(/\s+/g, '')) continue
    const id = namedSlip(expr, text, vars)
    if (!id) continue
    if (anyShows([catalogExample(id), text], forms)) continue
    if (anyShows(hint, forms)) throw new LogSkip('a card shows the finished line')
    return { id, text }
  }
  throw new LogSkip('no named slip from the start')
}

function expandDrawn(expr: string, traps: readonly string[]): Drawn {
  const vars = varsOf(expr)
  const answer = expandLog(expr, vars)
  if (!answer || !isExpandedLog(answer, vars) || !accepted(expr, answer, vars)) throw new LogSkip('expand did not finish')
  const trap = pickSlip(expr, vars, answer, traps)
  return { expr, vars, path: [answer], answer, trap: trap.id, trapAnswer: trap.text }
}

function condenseDrawn(expr: string, traps: readonly string[], path?: readonly string[]): Drawn {
  const vars = varsOf(expr)
  const steps = path ? [...path] : []
  const answer = steps.length ? steps[steps.length - 1]! : condenseLog(expr, vars)
  if (!answer) throw new LogSkip('condense returned nothing')
  if (!isSingleLog(answer, vars) || !accepted(expr, answer, vars)) throw new LogSkip('condense did not finish')
  let prev = expr
  const walked: string[] = []
  for (const step of steps.length ? steps : [answer]) {
    if (!accepted(prev, step, vars)) throw new LogSkip('a condense step was rejected')
    // A constant written as a log of the base can be the same line. Skip it so the anchor does not
    // start already sitting on that step.
    if (logSame(step, prev, vars)) continue
    walked.push(step)
    prev = step
  }
  if (!walked.length) throw new LogSkip('condense had no new line')
  const trap = pickSlip(expr, vars, answer, traps)
  return { expr, vars, path: walked, answer, trap: trap.id, trapAnswer: trap.text }
}

function drawExpand(rng: Rng): Drawn {
  const family = rng.int(0, 5)
  const a = rng.int(2, 5)
  const b = rng.int(2, 4)
  if (family === 0) {
    return expandDrawn(`log(x^${a} * y^${b})`, [
      `log(x^${a}) * log(y^${b})`,
      `${a}log(x) * ${b}log(y)`,
      `log(x^${a} + y^${b})`,
      `(log(x))^${a} + (log(y))^${b}`,
    ])
  }
  if (family === 1) {
    const base = rng.pick([2, 3, 4, 5] as const)
    const k = rng.pick([1, 2] as const)
    const coef = ipow(base, k)
    return expandDrawn(`log_${base}(${coef} * x^${a})`, [
      `log_${base}(${coef}) * log_${base}(x^${a})`,
      `log_${base}(${coef}x^${a})`,
      `${k} * ${a}log_${base}(x)`,
      `log_${base}(${coef} + x^${a})`,
    ])
  }
  if (family === 2) {
    return expandDrawn(`ln(sqrt(x) / y^${b})`, [
      `ln(sqrt(x)) / ln(y^${b})`,
      `(1/2)ln(x) / ${b}ln(y)`,
      `ln(sqrt(x) - y^${b})`,
      `ln(sqrt(x)) * ln(y^${b})`,
    ])
  }
  if (family === 3) {
    const base = rng.pick([2, 3, 4, 5] as const)
    const coef = rng.pick([2, 3, 5, 6, 7] as const)
    return expandDrawn(`log_${base}(${coef} * x^${a} * y)`, [
      `log_${base}(${coef}) * log_${base}(x^${a}) * log_${base}(y)`,
      `log_${base}(${coef} + x^${a} + y)`,
      `${a}log_${base}(x) * log_${base}(y)`,
    ])
  }
  if (family === 4) {
    const k = rng.pick([1, 2, 3] as const)
    const coef = ipow(10, k)
    return expandDrawn(`log(${coef} * x / y^${b})`, [
      `log(${coef} * x) / log(y^${b})`,
      `log(${coef}) * log(x) - log(y^${b})`,
      `log(${coef} * x - y^${b})`,
    ])
  }
  const k = rng.int(2, 5)
  return expandDrawn(`ln(e^${k} * x)`, [`ln(e^${k}) * ln(x)`, `ln(e^${k} + x)`, `${k}ln(e) * ln(x)`])
}

/** One term of a sum of logs: coef · log(letter), added or subtracted. */
interface LogTerm {
  coef: string
  letter: VarName
  minus: boolean
}

const LETTERS: readonly VarName[] = ['x', 'y', 'n']
const WHOLE = ['2', '3', '4', '5'] as const
const ROOT = ['1/2', '1/3'] as const

/** Different letters in an order from the seed. */
function lettersFrom(rng: Rng, count: number): VarName[] {
  const left = [...LETTERS]
  return Array.from({ length: count }, () => left.splice(rng.int(0, left.length - 1), 1)[0]!)
}

const power = (t: LogTerm): string => (t.coef === '1' ? t.letter : `${t.letter}^${t.coef.includes('/') ? `(${t.coef})` : t.coef}`)

/**
 * Two or three logs of one base, each with its own coefficient and letter. The wrong next lines are the four usual ones: the
 * coefficient multiplied into the log, put on the whole log, and two logs run together by their sum or by their product.
 */
function termsDrawn(log: string, terms: readonly LogTerm[], from: number): Drawn {
  const show = (t: LogTerm) => `${t.coef === '1' ? '' : t.coef.includes('/') ? `(${t.coef})` : t.coef}${log}(${t.letter})`
  const line = (at: number, text: string, count = 1) =>
    terms
      .flatMap((t, i) => (i > at && i < at + count ? [] : [{ sign: t.minus, text: i === at ? text : show(t) }]))
      .map((t, i) => (i === 0 ? t.text : `${t.sign ? ' - ' : ' + '}${t.text}`))
      .join('')
  const inFront = terms.findIndex((t) => t.coef !== '1')
  const t = terms[inFront]!
  const [one, two] = [terms[0]!, terms[1]!]
  const slips = [
    line(inFront, `${log}(${t.coef.includes('/') ? `(${t.coef})` : t.coef} * ${t.letter})`),
    line(0, `${log}(${power(one)} ${two.minus ? '-' : '+'} ${power(two)})`, 2),
    line(inFront, `${log}(${t.letter})^${t.coef.includes('/') ? `(${t.coef})` : t.coef}`),
    line(0, `${log}(${power(one)}) ${two.minus ? '/' : '*'} ${log}(${power(two)})`, 2),
  ]
  return condenseDrawn(line(-1, ''), [...slips.slice(from), ...slips.slice(0, from)])
}

function drawCondense(rng: Rng): Drawn {
  const family = rng.int(0, 5)
  if (family <= 3) {
    const count = family <= 1 ? 3 : 2
    // One root at the most, and at least one number in front.
    const rootAt = rng.chance(0.45) ? rng.int(0, count - 1) : -1
    const coefs: string[] = Array.from({ length: count }, (_, i): string => (i === rootAt ? rng.pick(ROOT) : rng.chance(0.4) ? '1' : rng.pick(WHOLE)))
    if (!coefs.some((c) => c !== '1')) coefs[rng.int(0, count - 1)] = rng.pick(WHOLE)
    const minus = count === 2 ? [false, rng.chance(0.6)] : rng.pick([[false, false, true], [false, true, true], [false, true, false]])
    const terms = lettersFrom(rng, count).map((letter, i) => ({ coef: coefs[i]!, letter, minus: minus[i]! }))
    return termsDrawn(rng.pick(['log', 'ln', `log_${rng.int(2, 6)}`]), terms, rng.int(0, 3))
  }
  const x = rng.pick(LETTERS)
  if (family === 4) {
    const base = rng.pick([2, 3, 4, 5] as const)
    const a = rng.int(2, 4)
    // Nothing that would cancel with the base: log_2(4x^2/6) is not finished.
    const k = rng.pick(([3, 5, 6, 7] as const).filter((n) => gcd(n, base) === 1))
    const m = rng.pick([1, 2] as const)
    const expr = `${a}log_${base}(${x}) - log_${base}(${k}) + ${m}`
    const asLog = `${a}log_${base}(${x}) - log_${base}(${k}) + log_${base}(${ipow(base, m)})`
    const single = condenseLog(asLog, [x])
    if (!single) throw new LogSkip('constant did not condense')
    return condenseDrawn(expr, [
      `log_${base}(${a} * ${x}) - log_${base}(${k}) + ${m}`,
      `log_${base}(${x}^${a} - ${k}) + ${m}`,
      `${a}log_${base}(${x}) - log_${base}(${k} + ${m})`,
      `log_${base}(${x})^${a} - log_${base}(${k}) + ${m}`,
    ], [asLog, single])
  }
  const c = rng.int(1, 9)
  const log = rng.pick(['log', 'ln'])
  return condenseDrawn(`${log}(${x}) + ${log}(${x} + ${c})`, [
    `${log}(${x} + ${x} + ${c})`,
    `${log}(2${x} + ${c})`,
    `${log}(${x}) * ${log}(${x} + ${c})`,
    `${log}(${x} + ${c})`,
  ])
}

function assemble(question: LogPropertiesAnswer['question'], templateId: string, version: number, seed: number, knobs: DifficultyKnobs, drawn: Drawn): ProblemInstance {
  const card = lpRuleFor(drawn.trap)
  const nudge = question === 'expand' ? EXPAND_NUDGE : CONDENSE_NUDGE
  const hint = question === 'expand' ? EXPAND_HINT : CONDENSE_HINT
  const canonical: CanonicalStep[] = drawn.path.map((text, i) => ({
    text,
    tag: TAG,
    nudge,
    ruleCard: card,
    stage: `line-${i + 1}`,
  }))
  const answer: LogPropertiesAnswer = {
    type: 'logProperties',
    question,
    expr: drawn.expr,
    vars: drawn.vars,
    prompt: question === 'expand' ? 'Expand. Assume all variables are positive.' : 'Condense to a single logarithm. Assume all variables are positive.',
    path: drawn.path,
    answerText: drawn.answer,
    formatHint: hint,
    expectedDisplay: drawn.answer,
    nudge,
    ruleCard: card,
    ruleCards: [card, LP_RULE_IDS.product, LP_RULE_IDS.quotient, LP_RULE_IDS.power].filter((id, i, all) => all.indexOf(id) === i),
    reveal: drawn.path,
    trap: drawn.trap as LogPropertiesAnswer['trap'],
    trapAnswer: drawn.trapAnswer,
  }
  return {
    id: problemId(LP_MODULE_ID, templateId, version, seed),
    moduleId: LP_MODULE_ID,
    templateId,
    skill: templateId,
    genVersion: version,
    seed: seed >>> 0,
    knobs,
    kind: 'logProperties',
    title: question === 'expand' ? 'Expand a logarithm' : 'Condense to one logarithm',
    instructions: 'One line at a time. Every variable is positive.',
    statementText: drawn.expr,
    vars: drawn.vars,
    start: drawn.expr,
    canonical,
    answer,
    graph: NO_GRAPH,
    calc: NO_CALC,
    params: { question, expr: drawn.expr, answer: drawn.answer, trap: drawn.trap },
  }
}

function generate(question: LogPropertiesAnswer['question'], templateId: string, version: number, salt: number) {
  return (seed: number, knobs: DifficultyKnobs = {}): ProblemInstance => {
    const drawn = searchSeed(seed, salt, 40, (rng) => (question === 'expand' ? drawExpand(rng) : drawCondense(rng)))
    return assemble(question, templateId, version, seed, knobs, drawn)
  }
}

export const expandTemplate: TemplateDef = {
  id: 'lp.expand',
  title: 'Expand a logarithm',
  description: 'Expand one logarithm into a sum or difference, one checked line at a time.',
  version: 1,
  knobs: [],
  generate: generate('expand', 'lp.expand', 1, 21),
}

export const condenseTemplate: TemplateDef = {
  id: 'lp.condense',
  title: 'Condense to one logarithm',
  description: 'Condense a sum or difference of logarithms to a single log, one checked line at a time.',
  version: 2,
  knobs: [],
  generate: generate('condense', 'lp.condense', 2, 22),
}

export const LP_TEMPLATES = [expandTemplate, condenseTemplate] as const
