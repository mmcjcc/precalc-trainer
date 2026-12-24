/**
 * The equations of this lesson that need more than the kit's equation part says: the terms collected, or an equation that is
 * true of the story and is not yet the one asked for. The kit reads and grades them; this only looks at what comes after.
 */
import { makePart, type PartBase } from '@/content/parts/build'
import { registerChecker } from '@/content/parts/checkers'
import { compareEquations, constant, ownShapeIssue, readEquation, termsOf, varsOf, type Equation, type Ex } from '@/content/parts/expr'
import { gradePart } from '@/content/parts/grade'
import type { Part, PartGrade, PartTrap } from '@/content/parts/types'

type EquationPart = Extract<Part, { kind: 'equation' }>
type Graded = Pick<EquationPart, 'id' | 'kind' | 'answer' | 'vars' | 'sample' | 'traps' | 'wrongNote'>

export interface More {
  /** The part asks her to collect the terms: until then a right equation is only on its way. */
  collected?: true
  /** True equations that still miss something, and what to say about each. They are no attempt. */
  notYet?: { answer: string; note: string }[]
  /** The part asks for an equation in two letters, so one that is already solved or substituted is not what it asks for. */
  bothLetters?: true
}

export interface AskedData extends More {
  part: Graded
}

const CHECKER = 'sy.equation'

/** "1,789" as 1789: a story prints its large numbers with commas, and she copies them. */
const withoutCommas = (text: string): string => text.replace(/(?<![\d.,])\d{1,3}(?:,\d{3})+(?!\d|,\d)/g, (n) => n.replace(/,/g, ''))

const RIGHT_SO_FAR = {
  multiply: 'Right so far. Now multiply out the parentheses and collect the terms.',
  collect: 'Right so far. Now collect the terms, so that there is only one of each kind in the whole equation.',
  finish: 'Right so far. Now finish the arithmetic in each term.',
}

/**
 * What is left to do in an equation that is right, or null. Terms of one kind on both sides still have to be brought
 * together. A single product beside a number, (x − 3)(x + 4) = 0 or x(x + 1) = 12, is a step further and stays right.
 */
function leftToDo({ l, r }: Equation): string | null {
  const [side, other]: [Ex, Ex] = varsOf(l).size === 0 ? [r, l] : [l, r]
  const number = constant(other)
  if (number !== null && termsOf(other).length === 1 && termsOf(side).length === 1) return ownShapeIssue(side, 'simplified') === null ? null : RIGHT_SO_FAR.finish
  const issue = ownShapeIssue(number === 0 ? side : { t: 'add', op: '-', l, r }, 'expanded')
  if (issue === null) return null
  return issue === 'product left' ? RIGHT_SO_FAR.multiply : issue === 'like terms' ? RIGHT_SO_FAR.collect : RIGHT_SO_FAR.finish
}

function gradeAsked({ part, collected, notYet = [], bothLetters }: AskedData, typed: string): PartGrade {
  const text = withoutCommas(typed)
  const grade = gradePart(part as EquationPart, { [part.id]: text })
  const read = readEquation(text, { vars: part.vars })
  if (!read.ok) return grade
  if (grade.verdict === 'correct') {
    const message = collected ? leftToDo(read.eq) : null
    return message === null ? grade : { verdict: 'invalid', message }
  }
  if (grade.verdict !== 'wrong') return grade
  const near = notYet.find(({ answer }) => {
    const own = readEquation(answer, { vars: part.vars })
    return own.ok && compareEquations(read.eq, own.eq, { vars: part.vars, ...(part.sample ? { sample: part.sample } : {}) }) === 'same'
  })
  if (near) return { verdict: 'invalid', message: near.note }
  const letters = new Set([...varsOf(read.eq.l), ...varsOf(read.eq.r)])
  return bothLetters && letters.size === 1 ? { verdict: 'invalid', message: `Here the equation needs both letters, ${part.vars.join(' and ')}.` } : grade
}

registerChecker(CHECKER, { grade: (data, text) => gradeAsked(data as AskedData, text) })

/** An equation part with its slips, as `makePart` builds it, graded with `more`. */
export function askedPart(base: Extract<PartBase, { kind: 'equation' }>, slips: readonly (PartTrap | false)[], more: More = {}): Part {
  const { kind, vars, sample, ...rest } = makePart(base, slips) as EquationPart
  const { id, answer, traps, wrongNote } = rest
  const data: AskedData = { part: { id, kind, answer, vars, ...(sample ? { sample } : {}), traps, wrongNote }, ...more }
  return { ...rest, kind: 'custom', checker: CHECKER, data, input: 'math' }
}
