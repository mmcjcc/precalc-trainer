/**
 * A parts-kit problem (content/parts) as words, for what cannot draw it: the tutor and the worked example. One place for
 * every lesson, so no lesson needs its own.
 */
import { entryText, showAnswer, showEntry } from '@/content/parts/grade'
import { dropTypedUnit } from '@/content/parts/number'
import type { Part, PartEntries, PartsAnswer, PartsFigure } from '@/content/parts/types'
import type { ProblemInstance } from '@/content/types'
import { mathWords, soleTex } from '@/shared/mathText'

/** What a figure shows, in its own words. A table is read out whole: it is data, and the tutor needs it. */
export function figureWords(figure: PartsFigure): string {
  if (figure.kind !== 'table') return figure.spec.ariaLabel.trim()
  const { caption, head, rows } = figure.spec
  const lines = [head, ...rows].map((row) => row.map(mathWords).join(' | '))
  return `${caption ? `${mathWords(caption)}: ` : ''}${lines.join('; ')}`
}

/** She has put something in this part. */
export function hasEntry(part: Part, entries: PartEntries): boolean {
  return Object.entries(entries).some(([key, value]) => (key === part.id || key.startsWith(`${part.id}.`)) && value.trim() !== '')
}

/** A part's cards or choices, with what their pictures show. */
function choicesOf(part: Part): string {
  const list = part.kind === 'choice' || part.kind === 'multi' ? part.choices : part.kind === 'order' ? part.items : []
  return list.map((c) => [mathWords(c.text), c.figure ? figureWords(c.figure) : ''].filter(Boolean).join(': ')).join('; ')
}

const sentence = (s: string) => (/[.?!:]$/.test(s) ? s : `${s}.`)

/** Whether she may see how many parts there are, with the first `finished` of them right (`countAfter`). */
export function countKnown(answer: PartsAnswer, finished: number): boolean {
  return answer.countAfter === undefined || answer.parts.findIndex((p) => p.id === answer.countAfter) < finished
}

/**
 * The problem as words: what is asked, what is given, what the figures show, and each part's question. While the number of
 * parts is not told, only the parts she has opened are in it.
 */
export function partsStatement(whole: PartsAnswer, finished = whole.parts.length): string {
  const counted = countKnown(whole, finished)
  const answer = counted ? whole : { ...whole, parts: whole.parts.slice(0, finished + 1) }
  const out = [mathWords(answer.prompt).trim()]
  if (answer.display?.length) out.push(sentence(answer.display.map(mathWords).join('; ')))
  if (answer.givens?.length) out.push(answer.givens.map((g) => sentence(mathWords(g))).join(' '))
  answer.parts.forEach((part, i) => {
    const ask = part.ask ? mathWords(part.ask) : ''
    const choices = choicesOf(part)
    // One part whose question the prompt already asks needs no line of its own.
    if (counted && answer.parts.length === 1 && !ask && !choices) return
    const head = answer.parts.length > 1 || !counted ? `Part ${i + 1}, ${part.label}` : part.label
    out.push(sentence([sentence(ask ? `${head}: ${ask}` : head), choices ? `Choices: ${choices}` : ''].filter(Boolean).join(' ')))
  })
  const figures = [...(answer.figures ?? []), ...answer.parts.flatMap((p) => (p.figure ? [p.figure] : []))].map(figureWords).filter(Boolean)
  for (const f of figures) out.push(`Figure: ${sentence(f)}`)
  if (!counted) out.push('(She has not been told how many parts there are, because that would be a hint.)')
  return out.filter(Boolean).join(' ')
}

/**
 * A problem's statement for a line of plain text (a share link, the pinned strip, the "leave this problem?" sheet). A
 * parts-kit statement is a math string; every other module's is plain already.
 */
export function statementWords(instance: ProblemInstance): string {
  const a = instance.answer
  if (a.type !== 'parts') return instance.statementText
  return [a.prompt, ...(a.display ?? [])].map((t) => mathWords(t).trim()).join(' ')
}

/** The one formula a parts-kit problem is about, when it is posed on a line of its own: what the pinned strip shows. */
export function statementTex(instance: ProblemInstance): string | null {
  const a = instance.answer
  return a.type === 'parts' && a.display?.length === 1 ? soleTex(a.display[0]!) : null
}

/** An answer with its dollar sign or its unit, as she reads it. She does not have to type either. */
function withUnit(text: string, part: Part): string {
  // A word ("does not exist") has no unit.
  if (!/[\dπ√]/.test(text)) return text
  const money = part.kind === 'decimal' && part.money && !text.includes('$') ? text.replace(/^(−?)/, '$1$$') : text
  const unit = part.unit?.trim()
  if (!unit || money.endsWith(unit)) return money
  return /^[°%]/.test(unit) ? `${money}${unit}` : `${money} ${unit}`
}

/** The right answer to a part, for reading. */
export function answerWords(part: Part): string {
  return withUnit(showAnswer(part), part)
}

/** Her answer to a part (`entryText`), for reading. "" when there is none. */
export function entryWords(part: Part, text: string): string {
  if (!text.trim()) return ''
  // She may type the unit herself, and then it must not stand there twice: "5 ft lb ft·lb".
  return withUnit(showEntry(part, dropTypedUnit(text, part.unit) || text), part)
}

/** Her answers so far, one line a part, in the order of the parts. */
export function partsWork(answer: PartsAnswer, entries: PartEntries | undefined): string[] {
  if (!entries) return []
  return answer.parts.filter((p) => hasEntry(p, entries)).map((p) => `${p.label}: ${entryWords(p, entryText(p, entries))}`)
}

/** The worked lines of every part. */
export function partsCanonical(answer: PartsAnswer): string[] {
  return answer.parts.flatMap((p) => p.reveal.map((line, i) => (i === 0 && answer.parts.length > 1 ? `${p.label}: ${mathWords(line)}` : mathWords(line))))
}
