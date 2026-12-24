/**
 * An age in billions of years. The kit's decimal part reads and grades it; this only looks at an entry that is written out in
 * years, "3,750,000,000" beside a box that counts in billions. That is no attempt: she is told what the box counts.
 */
import { makePart, type PartBase } from '@/content/parts/build'
import { registerChecker } from '@/content/parts/checkers'
import { gradePart } from '@/content/parts/grade'
import { readDecimal } from '@/content/parts/number'
import type { Part, PartGrade, PartTrap } from '@/content/parts/types'

type DecimalPart = Extract<Part, { kind: 'decimal' }>

const CHECKER = 'nu.billions'
/** No sample here is a million billion years old, so a number this large counts single years. */
const IN_YEARS = 1e6

function gradeBillions(part: DecimalPart, typed: string): PartGrade {
  const inYears = readDecimal(typed.replace(/(?<=\d)\s*(?:years?|yrs?|y)\.?\s*$/i, ''))
  if (inYears.ok && Number(inYears.read.value.n) / Number(inYears.read.value.d) >= IN_YEARS) return { verdict: 'invalid', message: 'You have written out the years in full. The box counts in billions of years already, so type how many billions there are.' }
  return gradePart(part, { [part.id]: typed.replace(/(?<=\d)\s*billions?\s*$/i, '') })
}

registerChecker(CHECKER, { grade: (data, text) => gradeBillions(data as DecimalPart, text) })

export function billionsPart(base: Extract<PartBase, { kind: 'decimal' }>, slips: readonly PartTrap[]): Part {
  const part = makePart(base, slips) as DecimalPart
  const { id, label, ask, hint, nudge, ruleCard, reveal, wrongNote, traps, unit, answer } = part
  return { id, label, ...(ask !== undefined ? { ask } : {}), hint, nudge, ruleCard, reveal, wrongNote, traps, ...(unit !== undefined ? { unit } : {}), answer, kind: 'custom', checker: CHECKER, data: part, input: 'math' }
}
