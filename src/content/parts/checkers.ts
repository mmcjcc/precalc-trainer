/** Checkers a lesson registers by name for `custom` parts. */
import type { PartGrade } from './types'

export interface PartChecker {
  /** Grade what she typed against the part's `data`. It must be able to grade its own answer right. */
  grade: (data: unknown, text: string) => PartGrade
  /** How an answer is written for her. Left out, the text is shown with true minus signs. */
  show?: (data: unknown, text: string) => string
}

const CHECKERS = new Map<string, PartChecker>()

export function registerChecker(name: string, checker: PartChecker): void {
  const had = CHECKERS.get(name)
  if (had && had !== checker) throw new Error(`parts: two checkers are named "${name}"`)
  CHECKERS.set(name, checker)
}

export function getChecker(name: string): PartChecker {
  const checker = CHECKERS.get(name)
  if (!checker) throw new Error(`parts: no checker is named "${name}"`)
  return checker
}
