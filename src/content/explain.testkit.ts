/**
 * Test helper for the worked lines of a part (`stage.reveal`): what is asked of every line. The numbers of a type are
 * read back in the explain.test.ts beside its module.
 */
import { readMath } from '@/components/powers'
import { falseEqualities } from './arithmetic'

interface ExplainedPart {
  label: string
  answerText: string
  reveal: readonly string[]
  choices?: readonly { id: string; text: string }[]
}

export interface Explained {
  stages: readonly ExplainedPart[]
  reveal: readonly string[]
}

const MOST_LINES = 4
const LONGEST = 220

/** What a question shows, "3p⁴" or "N³⁻", the way it is typed: "3p4", "N3-". */
export const typed = (text: string): string => [...text].map((ch) => '0123456789+-'['⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻'.indexOf(ch)] ?? ch).join('')

/** A subshell or an ion shown the way it is typed: "3p4", "Zn2+", "N3-". */
export const FLAT_CHEMISTRY = /\d[spdf]\d|(?<![A-Za-z])[A-Z][a-z]?\d?[+-](?![\w\d])/

/** A part's answer as she sees it: the words of the right choice, or what she would type. */
export const shownAnswer = (part: ExplainedPart): string => part.choices?.find((c) => c.id === part.answerText)?.text ?? part.answerText

/**
 * Parts whose lines already show the answer of a later part. Numbers and single letters turn up by chance, so those are
 * left to the test of the module. `show` turns an answer as typed into the text on screen.
 */
export function earlyAnswers(answer: Explained, show: (text: string) => string = (text) => text): string[] {
  const text = (part: ExplainedPart) => show(shownAnswer(part)).toLowerCase()
  return answer.stages.flatMap((part, i) => {
    const lines = part.reveal.join(' ').toLowerCase()
    return answer.stages
      .slice(i + 1)
      .filter((later) => !/^(?:[−-]?[\d.,]+|.)$/.test(text(later)) && text(later) !== text(part))
      .filter((later) => new RegExp(`(?<![\\p{L}\\p{N}])${text(later).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}⁺⁻])`, 'u').test(lines))
      .map((later) => `${part.label} already shows ${text(later)} (${later.label}): ${part.reveal.join(' | ')}`)
  })
}

/**
 * Faults any line can have: too many or too long, not a sentence, signs, formulas and charges as typed ("NaNO3", "Zn2+",
 * "3p4"), a false equality, the same line twice.
 */
export function lineFaults(answer: Explained): string[] {
  const out: string[] = []
  for (const part of answer.stages) {
    if (part.reveal.length < 1 || part.reveal.length > MOST_LINES) out.push(`${part.label}: ${part.reveal.length} lines`)
    for (const line of part.reveal) {
      if (line.length > LONGEST) out.push(`${line.length} characters: ${line}`)
      if (!/[.…]$/.test(line)) out.push(`no end: ${line}`)
      if (/undefined|\bNaN\b|\[object|\^|_|\$|  |[A-Za-z)]\d/.test(line) || /(?:^|[^A-Za-z\d])-\d/.test(line)) out.push(`not as printed: ${line}`)
      if (readMath(line) !== line) out.push(`printed differently: ${line}`)
      if (/\b1 (?:electrons|orbitals|pairs|bonds|atoms|protons|shells|dots|sublevels)\b/.test(line)) out.push(`one of many: ${line}`)
      for (const wrong of falseEqualities(line)) out.push(`${wrong}: ${line}`)
    }
  }
  const all = answer.stages.flatMap((part) => part.reveal)
  if (new Set(all).size !== all.length) out.push(`said twice: ${all.join(' | ')}`)
  if (JSON.stringify(all) !== JSON.stringify(answer.reveal)) out.push('the finished problem shows other lines than its parts')
  return out
}
