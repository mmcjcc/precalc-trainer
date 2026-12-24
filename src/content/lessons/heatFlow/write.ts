/** What the problem types of chapter 17 share: temperatures, signs and the words around them. It registers nothing. */
import { answerText, foldSum } from '@/content/chemistry/measure'
import { measuredProblem } from '@/content/chemistry/constants'
import { pretty } from '@/content/parts/format'
import type { Rng } from '@/content/rng'
import type { SigFigTask } from '@/shared/types'

export const SIGNED_HINT = 'Type the number with its sign and the right significant figures. A positive number needs no sign, and a power of ten goes in its own box.'

/** A printed number with a true minus sign: "−72.6". */
export const say = (text: string): string => pretty(text)
/** The same inside a calculation, with its unit: "(−72.6 °C)", "15.6 °C". */
export const inside = (text: string, unit = ''): string => {
  const shown = `${pretty(text)}${unit && ` ${unit}`}`
  return text.startsWith('-') ? `(${shown})` : shown
}
/** An answer as she reads it: "−11.8". */
export const told = (task: SigFigTask, guard = 0): string => pretty(answerText(task, guard))

export const negative = (text: string): string => (text.startsWith('-') ? text.slice(1) : `-${text}`)
export const size = (text: string): string => text.replace(/^-/, '')

/** Final minus starting temperature, as one number: change('98.4', '25.8') is '-72.6'. */
export const change = (from: string, to: string): string => foldSum([to, negative(from)])

/** The answer can be written in one way only. (3160 for three figures is clear: its last figure is the 6.) */
export const clear = (task: SigFigTask): boolean => measuredProblem(task) === ''
/** The answer carried on: rounded as she would write it, and with one digit more. */
export const carried = (task: SigFigTask): string[] => [answerText(task), answerText(task, 1)]

/** A temperature to the tenth from lo to hi. */
export const degrees = (rng: Rng, lo: number, hi: number): string => (rng.int(Math.round(lo * 10), Math.round(hi * 10)) / 10).toFixed(1)
/** Kilojoules as joules, for a worked line: '5.27' is '5270', '0.0329' is '32.9'. */
export const inJoules = (kJ: string): string => String(Number((Number(kJ) * 1000).toPrecision(8)))
/**
 * A quick look in ordinary decimals before the exact engine is asked: do these values round to the same three figures, and is
 * the first digit dropped from the first one no 5? Most draws that fail do so here, and the engine is a hundred times slower.
 */
export const steady = (...values: readonly number[]): boolean => {
  const [first, ...rest] = values.map((v) => v.toPrecision(3))
  return rest.every((v) => v === first) && Math.abs(values[0]!).toExponential(9)[4] !== '5'
}
