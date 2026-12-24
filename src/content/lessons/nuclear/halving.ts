/** Halving: amounts that stay exact in three figures, and the ways a count of half-lives goes wrong. */
import { fixed, pretty, thousands, toFigs } from '@/content/parts/format'

/** Digits behind the point of a printed number: 1 for "5.3". */
export const placesOf = (text: string): number => text.split('.')[1]?.length ?? 0

/** n half-lives as a printed number, without rounding and without a final zero: 3 × "8.0" is "24", 4 × "5.3" is "21.2". */
export function times(half: string, n: number): string {
  const places = placesOf(half)
  const text = fixed((Math.round(Number(half) * 10 ** places) * n) / 10 ** places, places)
  return text.includes('.') ? text.replace(/\.?0+$/, '') : text
}

/** The amount to three figures, "80.0". A whole number like 340 is printed without the point that a chemist would put behind it. */
export const amount = (value: number): string => toFigs(value, 3).replace(/\.$/, '')

const exactToThree = (value: number): boolean => Number(toFigs(value, 3)) === value

/**
 * Starting amounts of three figures whose n-th halving is exact in three figures too. Round hundreds are left out, because
 * nobody can see how many figures 400 has.
 */
export function startsFor(n: number): number[] {
  const whole = Array.from({ length: 980 }, (_, i) => i + 16)
  return whole.filter((s) => s % 100 !== 0 && s / 2 ** n >= 1 && s % 4 === 0 && exactToThree(s / 2 ** n))
}

/** "80.0 → 40.0 → 20.0 → 10.0" */
export function chain(start: number, n: number): string {
  return Array.from({ length: n + 1 }, (_, k) => plain(start / 2 ** k)).join(' → ')
}
/** A halved amount with every digit it has. */
export const plain = (value: number): string => (exactToThree(value) ? amount(value) : pretty(String(value)))

export const shown = (text: string): string => thousands(text)
