/**
 * From any line to the finished form, one rule at a time. Expanding: products and quotients are split first, then the
 * exponents come down. Condensing: the numbers in front go up first, then the logs are joined. The path a problem
 * starts with is these steps walked from its expression, and a hint is the step from the line she is on, so it fits a
 * route of her own too.
 *
 * Two lines of one problem are the same function of x, so a line is placed by how it is written, never by its values:
 * ln(e^3 · x) and 3 + ln(x) agree everywhere, and the first is not finished.
 */
import type { CanonicalStep, ProblemInstance, ProgressInfo } from '@/content/types'
import { checkLogRewrite, isExpandedLog, isSingleLog, raiseLog, readLogTerms, splitLog, type LogTerm } from '@/engine'
import type { VarName } from '@/shared/types'
import { say } from '../explog/parts'
import { CONDENSE_NUDGE, EXPAND_NUDGE } from '../explog/text'
import { LP_RULE_IDS } from './rules'

export type LpQuestion = 'expand' | 'condense'

interface Move {
  nudge: string
  ruleCard: string
  /** The move on these numbers. */
  why?: string
}

export interface LpStep extends Move {
  text: string
}

const squash = (text: string) => text.replace(/\s+/g, '')
const listed = (items: readonly string[]) => (items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`)
const joined = (parts: readonly (string | false)[]) => parts.filter(Boolean).join(' ')

/** What is inside a log, as she reads it: √x, y^3, (x + 3). */
function shown(arg: string): string {
  const text = say(arg).replace(/([√∛])\((\w)\)/g, '$1$2')
  return / [+−] /.test(text) && !/^\S*\(.*\)\S*$/.test(text) ? `(${text})` : text
}

const inside = (terms: readonly LogTerm[]) => terms.map((t) => shown(t.arg))
const isNumber = (t: LogTerm) => t.log !== null && !/[xyn]/.test(t.arg.replace(/sqrt|cbrt/g, ''))

/** "log₅(25) is 2, because 5^2 = 25", for the log of a power of its base; null for log₅(6). */
function numberSaid(t: LogTerm): { k: number; said: string } | null {
  const name = say(`${t.log}(${t.arg})`)
  if (t.log === 'ln') {
    const e = /^e(?:\^\(?(\d+)\)?)?$/.exec(t.arg)
    return e ? { k: Number(e[1] ?? 1), said: `${name} is ${e[1] ?? 1}` } : null
  }
  const base = t.log === 'log' ? 10 : Number(t.log?.slice(4))
  const k = Math.round(Math.log(Number(t.arg)) / Math.log(base))
  if (!(k >= 1) || base ** k !== Number(t.arg)) return null
  return { k, said: k === 1 ? `${name} is 1` : `${name} is ${k}, because ${base}^${k} = ${t.arg}` }
}

export function lpFinished(question: LpQuestion, line: string, vars: readonly VarName[]): boolean {
  return question === 'expand' ? isExpandedLog(line, vars) : isSingleLog(line, vars)
}

// --- Expanding -------------------------------------------------------------------------------------------------------

/** log₄(4x⁴) → log₄(4) + log₄(x⁴): `after` is the line it gives. */
function split(line: string, after: string, vars: readonly VarName[]): Move {
  const terms = readLogTerms(after, vars) ?? []
  const top = inside(terms.filter((t) => !t.minus))
  const bottom = inside(terms.filter((t) => t.minus))
  const wait = terms.some((t) => !isNumber(t) && /\^|sqrt|cbrt/.test(t.arg)) && ' Leave the exponents where they are for now.'
  if (!bottom.length) {
    return {
      nudge: `Split the log first. A product inside one log is a sum of logs, one for each factor.${wait || ''}`,
      ruleCard: LP_RULE_IDS.product,
      ...(isSingleLog(line, vars) ? { why: `${listed(top)} are multiplied, so each gets its own log, and the logs are added.` } : {}),
    }
  }
  const down = `${listed(bottom)} ${bottom.length > 1 ? 'are' : 'is'} on the bottom, so ${bottom.length > 1 ? 'their logs are' : 'its log is'} subtracted.`
  return {
    nudge: `Split the log first. Each factor on top gets its own log, added. Each factor on the bottom gets its own log, subtracted.${wait || ''}`,
    ruleCard: LP_RULE_IDS.quotient,
    ...(isSingleLog(line, vars) ? { why: `${listed(top)} ${top.length > 1 ? 'are' : 'is'} on top, so ${top.length > 1 ? 'their logs are added' : 'its log comes first'}. ${down}` } : {}),
  }
}

/** log₄(4) + log₄(x⁴) → 1 + 4log₄(x). */
function bringDown(line: string, vars: readonly VarName[]): Move {
  const terms = readLogTerms(line, vars)
  if (!terms) return { nudge: EXPAND_NUDGE, ruleCard: LP_RULE_IDS.power }
  const powers: string[] = []
  const roots: { shown: string; as: string }[] = []
  const numbers: string[] = []
  for (const t of terms) {
    if (t.log === null) continue
    const power = /^(.+)\^(\d+)$/.exec(t.arg)
    if (isNumber(t)) numbers.push(numberSaid(t)?.said ?? '')
    else if (/^(sqrt|cbrt)\(/.test(t.arg)) roots.push({ shown: shown(t.arg), as: `${t.arg.slice(5, -1)}^(1/${t.arg.startsWith('sqrt') ? 2 : 3})` })
    else if (power) powers.push(`the ${power[2]} in ${shown(t.arg)}`)
  }
  const known = numbers.filter(Boolean)
  const down = powers.length ? `T${listed(powers).slice(1)} ${powers.length > 1 ? 'come' : 'comes'} down in front.` : ''
  const why = joined([...roots.map((r) => `${r.shown} is ${r.as}, so ${r.as.slice(r.as.indexOf('(') + 1, -1)} comes down in front.`), down, ...known.map((n) => `${n}.`)])
  return {
    nudge:
      joined([
        powers.length > 0 && 'Each exponent comes down in front of its own log.',
        roots.some((r) => r.shown.startsWith('√')) && 'A square root is the power one half, and that comes down too.',
        roots.some((r) => r.shown.startsWith('∛')) && 'A cube root is the power one third, and that comes down too.',
        known.length > 0 && 'The log of a power of the base is just the exponent.',
      ]) || EXPAND_NUDGE,
    ruleCard: LP_RULE_IDS.power,
    ...(why ? { why } : {}),
  }
}

// --- Condensing ------------------------------------------------------------------------------------------------------

/** 2log₅(x) − log₅(6) + 2 → log₅(x²) − log₅(6) + log₅(25). */
function raise(line: string, after: string, vars: readonly VarName[]): Move {
  const before = readLogTerms(line, vars) ?? []
  const raised = readLogTerms(after, vars) ?? []
  const wholes: string[] = []
  const roots: string[] = []
  const plain: string[] = []
  before.forEach((t, i) => {
    const now = raised[i]
    if (!now) return
    if (t.log === null) {
      const said = numberSaid(now)
      plain.push(`The plain ${t.arg} is ${say(`${now.log}(${now.arg})`)}${said?.said.includes('because') ? `, ${said.said.slice(said.said.indexOf('because'))}` : ''}.`)
    } else if (t.coef === '1/2' || t.coef === '1/3') roots.push(`${t.coef} in front makes a ${t.coef === '1/2' ? 'square' : 'cube'} root: ${shown(now.arg)}.`)
    else if (t.coef) wholes.push(shown(now.arg))
  })
  const up = wholes.length === 1 ? `The ${before.find((t) => t.coef && !t.coef.includes('/'))!.coef} in front goes up as an exponent: ${wholes[0]}.` : wholes.length ? `Each number in front goes up as an exponent: ${listed(wholes)}.` : ''
  const why = joined([up, ...roots, ...plain])
  return {
    nudge: joined([
      wholes.length + roots.length > 0 && 'Each number in front of a log goes back inside as the exponent.',
      before.some((t) => t.coef === '1/2') && 'One half makes a square root.',
      before.some((t) => t.coef === '1/3') && 'One third makes a cube root.',
      plain.length > 0 && 'A plain number is a log as well: the log of the base to that power.',
    ]),
    ruleCard: LP_RULE_IDS.power,
    ...(why ? { why } : {}),
  }
}

/** log₅(x²) − log₅(6) + log₅(25) → log₅(25x²/6). */
function join(line: string, vars: readonly VarName[]): Move {
  const terms = readLogTerms(line, vars)
  if (!terms || terms.some((t) => t.log === null || t.coef)) return { nudge: CONDENSE_NUDGE, ruleCard: LP_RULE_IDS.product }
  const plus = inside(terms.filter((t) => !t.minus))
  const minus = inside(terms.filter((t) => t.minus))
  const place = (items: readonly string[], done: string, where: string) => (items.length ? `${listed(items)} ${items.length > 1 ? 'are' : 'is'} ${done}, so ${items.length > 1 ? 'they go' : 'it goes'} on ${where}.` : '')
  if (!minus.length) {
    return {
      nudge: 'Logs with the same base that are added make one log, the log of the product.',
      ruleCard: LP_RULE_IDS.product,
      why: `The logs have the same base and are added, so ${listed(plus)} are multiplied inside one log.`,
    }
  }
  return {
    nudge: 'Now make it one log. What is added goes on top, and what is subtracted goes on the bottom.',
    ruleCard: LP_RULE_IDS.quotient,
    why: joined([place(plus, 'added', 'top'), place(minus, 'subtracted', 'the bottom')]),
  }
}

// --- The steps -------------------------------------------------------------------------------------------------------

/** The next step from `line`, or null when it is finished. The last step is the problem's own answer, as it writes it. */
export function lpStep(question: LpQuestion, line: string, vars: readonly VarName[], answer: string): LpStep | null {
  if (lpFinished(question, line, vars)) return null
  const kept = (text: string) => checkLogRewrite(line, text, { assumePositive: true, vars: [...vars] }).ok
  const first = question === 'expand' ? splitLog(line, vars) : raiseLog(line, vars)
  if (!first || squash(first) === squash(line) || !kept(first)) return { text: answer, ...(question === 'expand' ? bringDown(line, vars) : join(line, vars)) }
  const move = question === 'expand' ? split(line, first, vars) : raise(line, first, vars)
  if (!lpFinished(question, first, vars)) return { text: first, ...move }
  // Nothing is left but the log of a number, ln(e^3) + ln(x): both in one step.
  const rest = question === 'expand' && squash(first) !== squash(answer) ? bringDown(first, vars) : null
  if (!rest) return { text: answer, ...move }
  return { text: answer, nudge: `${move.nudge} ${rest.nudge}`, ruleCard: move.ruleCard, ...(move.why && rest.why ? { why: `${move.why} ${rest.why}` } : {}) }
}

/** All the steps from `line` to the finished form. */
export function lpSteps(question: LpQuestion, line: string, vars: readonly VarName[], answer: string): LpStep[] {
  const out: LpStep[] = []
  for (let at = line; out.length < 4; at = out[out.length - 1]!.text) {
    const next = lpStep(question, at, vars, answer)
    if (!next) break
    out.push(next)
  }
  return out
}

export function lpCanonical(steps: readonly LpStep[], first = 1): CanonicalStep[] {
  return steps.map((s, i) => ({ text: s.text, tag: 'simplify', nudge: s.nudge, ruleCard: s.ruleCard, stage: `line-${first + i}`, ...(s.why ? { why: s.why } : {}) }))
}

/** The answer worked out: each move and the line it gives. */
export function lpReveal(steps: readonly LpStep[]): string[] {
  return steps.map((s) => (s.why ? `${s.why} This gives ${say(s.text)}.` : say(s.text)))
}

function stepsLeft(instance: ProblemInstance, line: string | null): LpStep[] {
  const a = instance.answer
  return a.type === 'logProperties' ? lpSteps(a.question, line ?? a.expr, a.vars, a.answerText) : []
}

export function lpNextStep(instance: ProblemInstance, line: string | null): CanonicalStep | null {
  const left = stepsLeft(instance, line)
  return left.length ? lpCanonical(left.slice(0, 1), Math.max(1, instance.canonical.length - left.length + 1))[0]! : null
}

export function lpProgress(instance: ProblemInstance, line: string | null): ProgressInfo {
  const total = Math.max(1, instance.canonical.length)
  const done = Math.max(0, total - stepsLeft(instance, line).length)
  return {
    stage: done,
    total,
    label: done === total ? 'finished form' : done === 0 ? 'write your first line' : `${done} ${done === 1 ? 'line' : 'lines'} matched`,
    anchorIndex: done - 1,
    path: done === 0 ? 'none' : 'canonical',
  }
}
