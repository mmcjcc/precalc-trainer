/**
 * The moves exponential and logarithmic equations are solved by: for each one the hint (general words, no number of the
 * problem) and the rule card. A step on the path is a line, its move, and why it follows on the problem's own numbers.
 */
import type { CanonicalStep } from '@/content/types'
import { say } from '../explog/parts'
import { EQUATION_NUDGE, placesWord, roundPlaces } from '../explog/text'
import { EE_RULE_IDS } from './rules'

interface Move {
  nudge: string
  ruleCard: string
}

export interface EeStep extends Move {
  text: string
  /** The move on these numbers; '' when there is nothing to add to the hint. */
  why: string
}

const { both, convert, domain, quadratic } = EE_RULE_IDS

export const MOVES = {
  // Powers.
  sameBase: { nudge: 'Write both sides as powers of one base. Then the two exponents have to be equal.', ruleCard: both },
  collectX: { nudge: 'Multiply out, bring the x terms to one side, and divide by the number in front of x.', ruleCard: both },
  divideOff: { nudge: 'Get the power by itself: divide both sides by the number in front of it. That number is not part of the base.', ruleCard: both },
  takeAway: { nudge: 'Get the power by itself: first undo the number that is added to it, on both sides.', ruleCard: both },
  matchBase: { nudge: 'Write the number on the right as a power of the base on the left. Equal powers of one base have equal exponents.', ruleCard: convert },
  takeLog: { nudge: 'Take the log of both sides. The exponent comes down in front of its log.', ruleCard: both },
  takeLnOfBoth: { nudge: 'Take ln of both sides. Each exponent comes down in front of its log, and a sum needs parentheses there.', ruleCard: both },
  takeLn: { nudge: 'Take the natural log of both sides. It undoes the power of e and leaves the exponent.', ruleCard: convert },
  collectLogs: { nudge: 'Each log is just a number. Multiply out, bring the x terms to one side, and take x out in front.', ruleCard: both },
  divideByLog: { nudge: 'What multiplies x is just a number, even when it is a log. Divide both sides by it.', ruleCard: both },
  divideX: { nudge: 'Divide both sides by the number in front of x.', ruleCard: both },
  // Logs.
  bringLogs: { nudge: 'Bring both logs to one side first. Add or subtract a whole log, as you would any term.', ruleCard: both },
  joinLogs: { nudge: 'Make one log first: a sum of logs with the same base is the log of the product.', ruleCard: both },
  toPower: { nudge: 'Write the log as a power. The base, raised to the number on the other side, is what is inside the log.', ruleCard: convert },
  oneToOne: { nudge: 'Two logs with the same base are equal only when what is inside them is equal.', ruleCard: convert },
  factor: { nudge: 'Bring everything to one side, with zero on the other, and factor.', ruleCard: domain },
  check: { nudge: 'Put each value back into the original equation. What is inside every log has to be positive.', ruleCard: domain },
  solveAndCheck: { nudge: 'Solve for x, then check that what is inside the log is positive. It is not x that has to be positive.', ruleCard: domain },
  // A quadratic in a power.
  letU: { nudge: 'Let u stand for the power. The equation is a quadratic in u: factor it, then put the power back in place of u.', ruleCard: quadratic },
  undoEach: { nudge: 'Each value of the power gives its own x. Match the exponents, or undo the power with a log.', ruleCard: quadratic },
  finish: { nudge: EQUATION_NUDGE, ruleCard: both },
} as const satisfies Record<string, Move>

export function eeCanonical(steps: readonly EeStep[]): CanonicalStep[] {
  return steps.map((s, i) => ({ text: s.text, tag: 'simplify', nudge: s.nudge, ruleCard: s.ruleCard, stage: `line-${i + 1}`, ...(s.why ? { why: say(s.why) } : {}) }))
}

/** The answer worked out: each move and the line it gives, then the decimal where the solution is not a plain number. */
export function eeReveal(steps: readonly EeStep[], end: { answer: string; places?: number; decimal?: number }): string[] {
  const lines = steps.map((s) => say(s.why ? `${s.why} This gives ${s.text}.` : `${s.text}.`))
  if (end.places) lines.push(say(`On a calculator, rounded to ${placesWord(end.places)} decimal places, x is ${end.answer}.`))
  else if (end.decimal !== undefined) lines.push(say(`As a decimal, x is about ${roundPlaces(end.decimal, 3)}.`))
  return lines
}
