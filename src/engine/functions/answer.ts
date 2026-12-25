/**
 * Reading her answers.
 *
 * Set answers (domain, range, composite domain): interval notation (`parseInterval`), set-builder
 * (`parseSetBuilder`), a bare condition ("x >= 2"), plus the forms domains need that the notation
 * parsers deliberately reject: ≠ ("{x | x != 3}", "{x | x >= -2, x != 3}", "x != 3, -2") and
 * "all real numbers except 3". The notation layer's rejection of ≠ is right for inequality answers;
 * for a domain it is the textbook form.
 *
 * Value answers ((f o g)(a)): a constant expression, or a word meaning "undefined".
 */
import type { ParseError, Rational, SolutionSet } from '@/shared/types'
import { ratFromString } from '@/notation/rational'
import { plainSetForms, saysEverything, saysNothing } from '@/notation/sets/forms'
import { parseInterval } from '@/notation/sets/interval'
import { parseRelation, parseSetBuilder } from '@/notation/sets/setBuilder'
import { allReals, emptySet, setDifference, setFromPieces, setIsAllReals } from '@/notation/sets/solutionSet'
import type { MathNode } from '../math'
import { parseExpression } from '../parse'

export type SetAnswerParse = { ok: true; set: SolutionSet } | { ok: false; error: ParseError }

const NE = /(?:!=|≠|=\/=|<>)/
/** Between two conditions: a comma, a semicolon, "and". Digits may touch the word: "-5andx". */
const AND = /\s*(?:[,;]\s*(?:and\b)?|(?<![a-z])and(?=[\s\d.(xyn+−-]))\s*/i

function fail(message: string, position = 0, length?: number): SetAnswerParse {
  return { ok: false, error: length ? { message, position, length } : { message, position } }
}

/** "3 and -2", "{3, -2}", "x = 3 or x = -2": the numbers left out. */
function exceptList(list: string): Rational[] | null {
  const parts = list
    .trim()
    .replace(/^\{(.*)\}$/, '$1')
    .split(/\s*(?:[,;]|\band\b|\bor\b)\s*/i)
    .map((p) => p.trim().replace(/^[a-z]\s*=\s*/i, ''))
    .filter(Boolean)
  const out: Rational[] = []
  for (const p of parts) {
    const r = ratFromString(p)
    if (!r) return null
    out.push(r)
  }
  return out.length ? out : null
}

/** "{x | x != 3}", "{x | x >= -2, x != 3}", "x != 3 and x != -2", "x != 3, -2", "y != 2". */
function parseNotEqual(text: string): SetAnswerParse {
  let v: string | null = null
  let pred = text.trim()
  const head = pred.match(/^\{?\s*([a-z])\s*[|:∣]\s*/i)
  if (head) {
    v = head[1]!.toLowerCase()
    pred = pred.slice(head[0].length)
  }
  if (text.trim().startsWith('{')) {
    if (!pred.endsWith('}')) return fail('Close the set with }.', text.length)
    pred = pred.replace(/^\{/, '').slice(0, -1)
  }
  if (/(?<![a-z])or(?![a-z])/i.test(pred)) {
    return fail('With ≠, list the conditions with "and" (or commas): {x | x >= -2 and x != 3}.', text.indexOf('or'))
  }
  // "x ≠ {3, 4}" is "x ≠ 3, 4".
  const clauses = pred
    .replace(/((?:!=|≠|=\/=|<>)\s*)\{([^{}]*)\}/, '$1$2')
    .split(AND)
    .map((c) => c.trim())
    .filter(Boolean)
  const holes: Rational[] = []
  const rest: string[] = []
  let afterHole = false
  for (const c of clauses) {
    if (!NE.test(c)) {
      // The -3 of "x != -5, -3".
      const more = afterHole ? ratFromString(c) : null
      if (more) holes.push(more)
      else rest.push(c)
      continue
    }
    const [l, r] = c.split(NE).map((s) => s!.trim())
    const left = l ?? ''
    const right = r ?? ''
    const letterLeft = /^[a-z]$/i.test(left)
    const letter = letterLeft ? left.toLowerCase() : /^[a-z]$/i.test(right) ? right.toLowerCase() : null
    const value = ratFromString(letterLeft ? right : left)
    if (!letter || !value) {
      return fail(`Write each ≠ condition as a letter and a number, like x != 3 ("${c}" is not).`, Math.max(0, text.indexOf(c)), c.length)
    }
    if (v && letter !== v) return fail(`Use the same letter throughout: ${v}, not ${letter}.`, Math.max(0, text.indexOf(c)), c.length)
    v = letter
    holes.push(value)
    afterHole = true
  }
  let base: SolutionSet = allReals()
  if (rest.length) {
    const r = parseRelation(rest.join(' and '))
    if (!r?.ok) return fail(r ? r.error.message : `Could not read "${rest.join(' and ')}" — write conditions like ${v ?? 'x'} >= -2.`, Math.max(0, text.indexOf(rest[0]!)))
    base = r.set
  }
  return { ok: true, set: setDifference(base, setFromPieces([], holes)) }
}

/** The comparison in words: "x is greater than or equal to 5", "x can't be 3 or 4". */
function wordsToSigns(text: string): string {
  return text
    .replace(/[‘’]/g, "'")
    .replace(/\b(?:is\s+|are\s+)?(greater|more|bigger|larger|less|smaller|fewer)\s+than(\s+or\s+equal(?:\s+to)?)?/gi, (_m, w: string, eq?: string) => ` ${/^[lsf]/i.test(w) && !/^larger$/i.test(w) ? '<' : '>'}${eq ? '=' : ''} `)
    .replace(/\b(?:can\s*not|can't|does\s+not|doesn't|is\s+not|isn't|must\s+not)\s*(?:be|equal)?\s*(?:equal\s+to)?(?=\s*[-−–(.\d])(.*)$/i, (_m, list: string) => ` ≠ ${list.replace(/\bor\b/gi, 'and')}`)
}

const ALL_BUT = /^(.+?)\s*(?:,?\s*\b(?:except(?:\s+for)?|excluding|without|but(?:\s+not)?|other\s+than|not\s+including)\b|\\|∖|[-−–]\s*(?=\{))\s*(.+)$/i

function isEverything(text: string): boolean {
  if (saysEverything(text)) return true
  const iv = /^\s*\(/.test(text) ? parseInterval(text) : null
  return iv !== null && iv.ok && setIsAllReals(iv.set)
}

/**
 * Her set answer in any of the accepted forms → an exact SolutionSet. Errors carry a position into
 * `text` when the underlying parser gives one. `variable: 'x'` is for a domain: f(x) names outputs there.
 */
export function parseSetAnswer(text: string, options: { variable?: 'x' } = {}): SetAnswerParse {
  const t = wordsToSigns(plainSetForms(text)).trim()
  if (!t) return fail('Type your answer first.')
  if (options.variable === 'x' && /\bf\s*\(\s*x\s*\)\s*[<>≤≥=!≠]|[<>≤≥=]\s*f\s*\(\s*x\s*\)/i.test(text)) {
    return fail('A domain is about the inputs: write it with x, not with f(x), like x >= 2.')
  }
  if (saysEverything(t)) return { ok: true, set: allReals() }
  if (saysNothing(t)) return { ok: true, set: emptySet() }
  if (/^\{[^{}]*\}$/.test(t) && saysEverything(t.slice(1, -1))) return { ok: true, set: allReals() }
  const but = ALL_BUT.exec(t)
  if (but && isEverything(but[1]!)) {
    const pts = exceptList(but[2]!)
    if (!pts) return fail('List the excluded numbers after "except", like: all real numbers except 3 and -2.', t.length - but[2]!.length)
    return { ok: true, set: setDifference(allReals(), setFromPieces([], pts)) }
  }
  // "all real numbers, x ≠ 3", "all real numbers >= 5": the condition is the answer.
  const named = /^([a-zℝ][a-z\s]*?)\s*(?:[,;|:]|\bwhere\b|\bwith\b)?\s*((?:\b[a-z]\s*)?(?:[<>≤≥≠]|!=|=\/=).*)$/i.exec(t)
  if (named && !/^[xyn]$/i.test(named[1]!) && saysEverything(named[1]!)) {
    return parseSetAnswer(/^[a-z]/i.test(named[2]!) ? named[2]! : `x ${named[2]!}`, options)
  }
  if (NE.test(t)) return parseNotEqual(t)
  if (/[|:∣]/.test(t)) {
    const sb = parseSetBuilder(t)
    return sb.ok ? { ok: true, set: sb.set } : { ok: false, error: sb.error }
  }
  const iv = parseInterval(t)
  if (iv.ok) return { ok: true, set: iv.set }
  if (/[a-z]/i.test(t) && /[<>=≤≥]/.test(t)) {
    // {x > 2} without its bar.
    const r = parseRelation(t.replace(/^\{(.*)\}$/, '$1'))
    if (r?.ok) return { ok: true, set: r.set }
    if (r && !/^[([]/.test(t)) return { ok: false, error: r.error }
  }
  return { ok: false, error: iv.error }
}

// ---------------------------------------------------------------------------
// Value answers
// ---------------------------------------------------------------------------

const UNDEFINED_WORDS =
  /^(?:undefined|undef|d\.?\s?n\.?\s?e|does(?:\s+not|n't)\s+exist|(?:there\s+is\s+)?(?:none|nothing|no\s+(?:such\s+)?(?:value|solution|output|answer|number))|not\s+defined|n\/a|∅|\{\s*\})$/i

/** "undefined", "D.N.E.", "it doesn't exist", "f(3) is undefined", "= undefined". */
function saysUndefined(text: string): boolean {
  const t = text.trim().replace(/[‘’]/g, "'").replace(/[.!]\s*$/, '')
  return UNDEFINED_WORDS.test(t) || UNDEFINED_WORDS.test(t.replace(/^[^=]*=\s*/, '').replace(/^(?:it|this|that|the\s+(?:value|answer|function)|[a-z]\s*\([^()]*\))?\s*(?:'s|is)?\s+/i, ''))
}

/** "= 7", "y = 7", "m = 7", "f(3) = 7", "(f o g)(2) = 7": what stands in front of a value. */
const VALUE_LABEL = /^\s*(?:y|k|m|slope|value|answer|[a-z]\s*\([^=]*\)|\([^=()]*\)\s*\([^=]*\))?\s*=(?!=)\s*(?=[^=<>]+$)/i

export type ValueAnswerParse =
  | { ok: true; undefined: true }
  | { ok: true; undefined: false; node: MathNode; text: string }
  | { ok: false; error: ParseError }

/** A number ("11", "-1/2", "2sqrt(3)", "0.5") or a word for "undefined" ("undefined", "DNE", "none"). */
export function parseValueAnswer(text: string): ValueAnswerParse {
  const label = VALUE_LABEL.exec(text)
  const t = (label ? text.slice(label[0].length) : text).trim()
  if (!t) return { ok: false, error: { message: 'Type your answer first.', position: 0 } }
  if (saysUndefined(text)) return { ok: true, undefined: true }
  const p = parseExpression(t, ['x'])
  if (!p.ok) return { ok: false, error: p.error }
  if (/(?<![A-Za-z])x(?![A-Za-z])/.test(p.text)) {
    const at = t.search(/(?<![A-Za-z])x(?![A-Za-z])/)
    return { ok: false, error: { message: 'This answer is a number — plug the value in so no x is left.', position: Math.max(0, at), length: 1 } }
  }
  return { ok: true, undefined: false, node: p.node, text: p.text }
}
