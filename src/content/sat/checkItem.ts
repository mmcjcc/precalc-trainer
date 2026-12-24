/**
 * Is a question fit to show? Each problem is one line that says what is wrong and what to do, so a writer can act on it
 * without opening this file. Tests only: it loads KaTeX. Load the mistakes first (slips.ts and satrw/mistakes).
 */
import katex from 'katex'
import { ERROR_PATTERNS } from '@/engine/matchers/catalog'
import type { PartsFigure } from '../parts/types'
import { choiceValue, parseRich, richToPlain, sameTextKey, type RichPart } from './rich'
import { sameChoice } from './sameChoice'
import { short } from './bankJson'
import { entryForms, gradeTyped, readEntry } from './typed'
import type { Rich, SatItem } from './types'

export const WHY_MAX = 220
/** A passage's length, in units of six characters, with its lead and with the right choice in the blank (sat-rw.md 1). */
export const PASSAGE_UNITS = { min: 25, max: 150 } as const

const texSeen = new Map<string, string | null>()

/** KaTeX's own complaint, or null. Two formulas that differ only in their numbers are read once. */
function texProblem(tex: string): string | null {
  const key = tex.replace(/\d/g, '1')
  if (!texSeen.has(key)) {
    let problem: string | null = null
    try {
      katex.renderToString(tex, { throwOnError: true, strict: 'ignore' })
    } catch (e) {
      problem = (e instanceof Error ? e.message : String(e)).replace(/^KaTeX parse error: /, '')
    }
    texSeen.set(key, problem)
  }
  return texSeen.get(key)!
}

/** "choice B", "the answer is C", "B is wrong", "(A) says", and "the first choice", which moves as well. */
const LETTER = new RegExp(
  [
    String.raw`\b(?:[Cc]hoices?|[Oo]ptions?|[Aa]nswers?|[Ll]etters?)\s+(?:(?:is|are|was)\s+)?\(?[A-D]\b(?!\s*[=’'])`,
    String.raw`\([A-D]\)(?=\s+(?:is|says|gives|and|or)\b)`,
    String.raw`(?<!(?:[Aa]ngles?|[Vv]ertex|[Tt]riangle)\s|[∠△]\s?)\b[A-D]\s+(?:is|was|are)\s+(?:right|wrong|correct|incorrect|the\s+(?:right|correct|best|only)\s+(?:answer|choice|one))\b`,
    String.raw`\b(?:[Ff]irst|[Ss]econd|[Tt]hird|[Ff]ourth|[Ll]ast)\s+(?:answer\s+)?(?:choice|option)\b`,
  ].join('|'),
)

/**
 * A dollar sign for money opened a formula: "costs $5 and then $7" reads "5 and then " as math, and KaTeX draws it without
 * its spaces. A formula has no loose words, does not end in a space or a comma, and is not followed by a digit.
 */
function moneyProblem(tex: string, next: RichPart | undefined): boolean {
  const bare = tex
    .replace(/\\(?:begin|end|text|textbf|textit|mathrm|mathit|operatorname)\s*\{[^{}]*\}/g, ' + ')
    .replace(/\\[a-zA-Z]+/g, ' + ')
  const words = bare.match(/(?<![a-zA-Z])[a-z]{3,}(?![a-zA-Z])/g) ?? []
  return (
    words.some((w) => /[aeiou]/.test(w) && w !== 'abc') ||
    /\d\s+[a-z]{2,}(?![a-zA-Z])/.test(bare) ||
    /^\d.*[\s,;-]$/.test(tex) ||
    (next?.kind === 'text' && /^\d/.test(next.text))
  )
}

/** NaN, undefined and their kin anywhere in a picture's data. */
function brokenValue(data: unknown): boolean {
  if (typeof data === 'number') return !Number.isFinite(data)
  if (typeof data === 'string') return /\bNaN\b|\bundefined\b|\bInfinity\b|\[object/.test(data)
  if (typeof data === 'object' && data !== null) return Object.values(data).some(brokenValue)
  return false
}

/** One piece of text, wherever it stands. */
function textProblems(where: string, rich: Rich): string[] {
  if (typeof rich !== 'string' || rich.trim() === '') return [`${where} is empty`]
  const { parts, problems } = parseRich(rich)
  const out = problems.map((p) => `${where}: ${p}`)
  for (const [i, p] of parts.entries()) {
    if (p.kind === 'math') {
      if (moneyProblem(p.tex, parts[i + 1])) {
        out.push(`${where}: "$${short(p.tex)}$" is read as a formula. Is it money? Write {$} for a dollar sign, and \\text{...} for a word inside a formula`)
        continue
      }
      const bad = texProblem(p.tex)
      if (bad) out.push(`${where}: KaTeX cannot read $${p.tex}$ (${bad})`)
      if (/\+\s*-|-\s*-|\+\s*\+/.test(p.tex)) out.push(`${where}: two signs in a row in $${p.tex}$: build it with terms(), lin() or paren()`)
      if (/(?:^|[^\\a-zA-Z])(?:NaN|undefined|null|Infinity)/.test(p.tex)) out.push(`${where}: $${p.tex}$ holds a value that was never worked out`)
    } else if (p.kind === 'text') {
      const minus = /(?:^|[\s(=·×÷+])(-\d\S*)/.exec(p.text)
      if (minus) out.push(`${where}: "${minus[1]}" has a hyphen for its minus sign: use say() or the sign −, or put it in $...$`)
      if (/\bNaN\b|\bundefined\b|\bInfinity\b|\[object/.test(p.text)) out.push(`${where}: "${short(p.text)}" holds a value that was never worked out`)
      if (/\\[a-zA-Z]+/.test(p.text)) out.push(`${where}: "${/\\[a-zA-Z]+/.exec(p.text)![0]}" is TeX outside dollar signs`)
      if (/[*_]{2,}|(?:^|\s)\*\S/.test(p.text)) out.push(`${where}: "${short(p.text)}" has * or __ left in it: italics are {i}...{/i} and the gap is {blank}`)
      if (/ {2,}/.test(p.text)) out.push(`${where}: two spaces in a row in "${short(p.text)}"`)
    }
  }
  return out
}

function slipProblem(where: string, slip: string | undefined): string[] {
  if (!slip) return [`${where}: no slip`]
  if (Object.hasOwn(ERROR_PATTERNS, slip)) return []
  return [`${where}: slip "${slip}" is not in the catalog: check its spelling, or add it to <skill id>.slips.ts beside the item file`]
}

function whyProblems(where: string, why: Rich): string[] {
  const out = textProblems(`${where}, why`, why)
  const plain = richToPlain(why ?? '')
  if (plain.length > WHY_MAX) out.push(`${where}: the why has ${plain.length} characters, ${WHY_MAX} at most`)
  if (LETTER.test(plain)) out.push(`${where}: the why names a letter or a place ("${LETTER.exec(plain)![0]}"), and those change: quote the choice instead`)
  return out
}

function figureProblems(where: string, figure: PartsFigure): string[] {
  if (brokenValue(figure.spec)) return [`${where}: the ${figure.kind === 'geo' ? 'figure' : figure.kind} holds a value that was never worked out (NaN, undefined or Infinity)`]
  if (figure.kind === 'table') {
    const { caption, head, rows } = figure.spec
    const out: string[] = []
    if (!caption?.trim()) out.push(`${where}: the table has no caption (it is what a screen reader says first)`)
    if (head.length === 0 || rows.length === 0) out.push(`${where}: the table is empty`)
    rows.forEach((r, i) => {
      if (r.length !== head.length) out.push(`${where}: table row ${i + 1} has ${r.length} cells under ${head.length} headings`)
    })
    return out
  }
  const label = figure.spec.ariaLabel ?? ''
  if (!label.trim()) return [`${where}: no ariaLabel: say in words what a sighted student sees`]
  return []
}

/** The length of the passage or passages, in units; null when there is none. */
export function passageUnits(item: SatItem): number | null {
  const answer = item.format === 'mc' ? richToPlain(item.choices.find((c) => c.right)?.text ?? '') : ''
  let chars = 0
  let any = false
  for (const s of item.stimulus) {
    const texts = s.kind === 'text' ? [s.lead ?? '', s.text] : s.kind === 'notes' ? [s.intro, ...s.bullets] : []
    if (texts.length > 0) any = true
    for (const t of texts) chars += richToPlain(t, answer).length
  }
  return any ? chars / 6 : null
}

function stimulusProblems(item: SatItem): string[] {
  const out: string[] = []
  if (item.stimulus.length > 2) out.push(`${item.stimulus.length} stimuli: two at most`)
  item.stimulus.forEach((s, i) => {
    const where = `stimulus ${i + 1}`
    if (s.kind === 'text') {
      if (s.lead !== undefined) out.push(...textProblems(`${where}, lead`, s.lead))
      out.push(...textProblems(where, s.text))
    } else if (s.kind === 'notes') {
      out.push(...textProblems(`${where}, intro`, s.intro))
      s.bullets.forEach((b, k) => out.push(...textProblems(`${where}, note ${k + 1}`, b)))
      if (s.bullets.length < 3) out.push(`${where}: ${s.bullets.length} notes: write three to five`)
    } else if (s.kind === 'equation') {
      if (s.tex.length === 0) out.push(`${where}: no equation`)
      for (const tex of s.tex) {
        if (tex.includes('$')) out.push(`${where}: an equation is TeX without dollar signs ("${short(tex)}")`)
        else out.push(...textProblems(where, `$${tex}$`))
      }
    } else out.push(...figureProblems(where, s.figure))
  })
  if (item.section === 'rw') {
    const units = passageUnits(item)
    if (units === null) out.push('a reading question needs a passage or notes')
    else if (units < PASSAGE_UNITS.min || units > PASSAGE_UNITS.max) {
      out.push(`the passage is ${units.toFixed(1)} units long (a unit is 6 characters, the lead and the right choice counted): keep it between ${PASSAGE_UNITS.min} and ${PASSAGE_UNITS.max}`)
    }
    const all = item.stimulus.flatMap((s) => (s.kind === 'text' ? [s.text] : [])).join(' ')
    if (all.split('{blank}').length > 2) out.push('more than one {blank} in the passage')
  }
  return out
}

/** Everything wrong with one question; an empty list means it is good. */
export function checkSatItem(item: SatItem): string[] {
  const out = [...stimulusProblems(item), ...textProblems('question', item.question)]
  if (item.solution.length < 2 || item.solution.length > 5) out.push(`${item.solution.length} solution steps: write 2 to 5`)
  item.solution.forEach((s, i) => {
    out.push(...textProblems(`solution step ${i + 1}`, s))
    const plain = richToPlain(s)
    if (LETTER.test(plain)) out.push(`solution step ${i + 1} names a letter or a place ("${LETTER.exec(plain)![0]}"), and those change: quote the choice`)
  })
  if (item.family !== undefined && !item.family.trim()) out.push('family is empty: leave it out or name the passage')

  if (item.format === 'mc') {
    const rights = item.choices.filter((c) => c.right).length
    if (item.choices.length !== 4 || rights !== 1) out.push(`${item.choices.length} choices, ${rights} right: there must be 4 and 1`)
    const seen: Rich[] = []
    for (const c of item.choices) {
      const plain = richToPlain(c.text ?? '')
      const where = `${c.right ? 'right' : 'wrong'} choice "${short(plain)}"`
      out.push(...textProblems(where, c.text), ...whyProblems(where, c.why))
      if (!c.right) out.push(...slipProblem(where, c.slip))
      const text = c.text ?? ''
      const alike = seen.some((t) => sameTextKey(t) === sameTextKey(text))
      const twin = alike || item.forms ? undefined : seen.find((t) => sameChoice(t, text))
      if (alike) out.push(`two choices read "${short(plain)}": the four must differ`)
      else if (twin !== undefined) {
        const right = item.choices.find((o) => o.right)?.text
        const both = right === twin || right === text ? ', so two choices are right' : ''
        out.push(`"${short(richToPlain(twin))}" and "${short(plain)}" say the same in two ways${both}: change one (or set forms: true when the question asks for a form)`)
      }
      seen.push(text)
    }
    return out
  }

  if (item.section === 'rw') out.push('reading questions are multiple choice only')
  if (item.accept.length === 0) out.push('accept is empty')
  for (const text of item.accept) {
    const v = readEntry(text)
    if (!v) out.push(`accepted value "${text}" cannot be read: write digits like "7/2", "-3" or "0.125"`)
    else if (entryForms(v).length === 0) out.push(`accepted value "${text}" does not fit the box (five characters, six with a minus sign; no decimal of 1000 or more)`)
  }
  if (item.traps.length < 1 || item.traps.length > 4) out.push(`${item.traps.length} traps: give 1 to 4`)
  const values = new Set<string>()
  for (const t of item.traps) {
    const where = `trap ${t.value}`
    out.push(...slipProblem(where, t.slip), ...whyProblems(where, t.why))
    const v = readEntry(t.value)
    if (!v) {
      out.push(`${where} cannot be read: write digits like "7/2", "-3" or "0.125"`)
      continue
    }
    const forms = entryForms(v)
    if (forms.length === 0) out.push(`${where} does not fit the box, so nobody can type it: leave it out`)
    if (forms.some((f) => gradeTyped(f, item).verdict === 'right')) out.push(`${where} is graded right (it equals or rounds to an accepted value)`)
    const key = `${v.n}/${v.d}`
    if (values.has(key)) out.push(`two traps give ${t.value}: keep the more likely slip`)
    values.add(key)
  }
  return out
}

/** Choices to be put in order of size must each be one number. */
export function orderProblems(texts: readonly Rich[]): string[] {
  const bad = texts.filter((t) => choiceValue(t) === null)
  if (bad.length > 0) return [`order: 'ascending', but "${short(richToPlain(bad[0]!))}" is not one number: leave order out`]
  const values = texts.map((t) => choiceValue(t)!)
  if (new Set(values.map((v) => v.toPrecision(12))).size < values.length) return ['two choices are the same number written in two ways']
  return []
}
