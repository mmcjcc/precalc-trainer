/**
 * Lists typed with only spaces between the numbers, "-4 -1 1/2". A whole number right before a proper fraction may be one
 * mixed number or two answers, and only the right answer can tell which.
 */
import { ratFromString } from '@/notation/rational'

/** "-2 1/2": -2 and 1/2, or the one number -5/2. "0 4/3" and "1 3/2" are two numbers: a mixed number is neither. */
const MIXED = /(?<![\d.,/])([-+−]?0*[1-9]\d*)\s+(\d+)\/(\d+)(?![\d./])/g

const isProper = (top: string, bottom: string) => Number(top) > 0 && Number(top) < Number(bottom)
const hasMixed = (text: string) => [...text.matchAll(MIXED)].some((m) => isProper(m[2]!, m[3]!))

function spacedNumbers(text: string): boolean {
  const words = text.trim().split(/\s+/)
  return words.length > 1 && words.every((w) => ratFromString(w))
}

/** Is this a list with only spaces between its numbers, and no doubt about where they end? */
export const isSpacedList = (text: string): boolean => spacedNumbers(text) && !hasMixed(text)

export const ONE_OR_TWO = 'Is that one number or two? Put a comma between two answers, and write a mixed number as one fraction.'

/**
 * Grades a list whose spaces can be read two ways, "-2 1/2" as -2 and 1/2 or as -5/2: right when one of the two readings
 * is right, else sent back with a question, because neither is surely what she meant.
 */
export function eitherReading<G extends { verdict: string }>(text: string, grade: (text: string) => G, ask: (message: string) => G): G {
  const list = text.trim().replace(/(?<!\.)\.$/, '')
  if (!spacedNumbers(list) || !hasMixed(list)) return grade(text)
  const apart = list.split(/\s+/).join(', ')
  // "-1 1/2 5/2" is "-1 1/2, 5/2" too.
  const joined = list
    .replace(MIXED, (pair, whole: string, top: string, bottom: string) => (isProper(top, bottom) ? `${whole}_${top}/${bottom}` : pair))
    .split(/\s+/)
    .join(', ')
    .replace(/_/g, ' ')
  for (const reading of [apart, joined]) {
    const g = grade(reading)
    if (g.verdict === 'correct') return g
  }
  return ask(ONE_OR_TWO)
}
