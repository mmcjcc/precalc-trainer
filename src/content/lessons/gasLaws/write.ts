/**
 * What the chapter 14 problem types share (this folder and idealGas): pressures, volumes and temperatures as they are
 * printed, the kelvin part, and choices that belong to the seed. It registers nothing, so the other lesson may import it.
 */
import { CONSTANTS } from '@/content/chemistry/constants'
import { givenNumber, kelvin, type Step } from '@/content/chemistry/measure'
import { makePart, planOf, rounded, roundedSlip } from '@/content/parts/build'
import type { Part } from '@/content/parts/types'
import { mixSeed, type Rng } from '@/content/rng'

/**
 * A second (third ...) choice of a seed beside its variant, by weight. Like `planOf`, it stays the same on every try, so
 * the answer whose numbers are turned down more often does not come up too seldom.
 */
export function choose<K extends string>(seed: number, question: number, weights: Readonly<Record<K, number>>): K {
  return planOf(mixSeed(seed, 0x6a50 + question), weights)
}

// ---------------------------------------------------------------------------
// Numbers with their units
// ---------------------------------------------------------------------------

export type PressureUnit = 'atm' | 'kPa' | 'mmHg'
export interface Pressure {
  text: string
  unit: PressureUnit
}
export type Way = Step<'*' | '/'>[]

/** From this unit to atmospheres, as steps of a chain. */
export function toAtm(unit: PressureUnit): Way {
  return unit === 'atm' ? [] : [['/', unit === 'mmHg' ? CONSTANTS.mmHgPerAtm : CONSTANTS.kPaPerAtm]]
}
/** The same steps undone: × for ÷ and ÷ for ×. */
export const undo = (way: Way): Way => way.map(([op, num]) => [op === '*' ? '/' : '*', num])

const PER_ATM = { atm: 1, kPa: 101.3, mmHg: 760 } as const
export const inAtm = (p: Pressure): number => Number(p.text) / PER_ATM[p.unit]
export const fromAtm = (atm: number, unit: PressureUnit): number => atm * PER_ATM[unit]

/** A pressure of three figures between two sizes in atmospheres, printed in its own unit. */
export function pressureNear(rng: Rng, unit: PressureUnit, lo: number, hi: number): Pressure {
  const top = { atm: 9.49, kPa: 959, mmHg: 999 }[unit]
  return { text: givenNumber(rng, 3, lo * PER_ATM[unit], Math.min(top, hi * PER_ATM[unit])), unit }
}

/** A whole Celsius temperature as it is typed ("-50"). Its kelvin number never ends in a 0 that could be taken for a placeholder. */
export function celsiusGiven(rng: Rng, lo: number, hi: number): string {
  for (;;) {
    const t = rng.int(lo, hi)
    if (t !== 0 && (t + 273) % 10 !== 0) return String(t)
  }
}

export const minus = (text: string | number): string => String(text).replace('-', '−')
export const celsius = (t: string): string => `${minus(t)} °C`
/** Two temperatures of one problem are at least this far apart, so every slip shows. */
export const farApart = (t1: string, t2: string): boolean => Math.abs(Number(t1) - Number(t2)) >= 40

/** 299, or 300 without the point that only the sig-fig engine needs. */
export const kelvinShown = (t: string): string => kelvin(t).replace(/\.$/, '')

// ---------------------------------------------------------------------------
// The kelvin part
// ---------------------------------------------------------------------------

export function kelvinLine(t: string): string {
  return `${minus(t)} + 273 = ${kelvinShown(t)} K`
}

/** A Celsius temperature in kelvin. 273.15 is as good: it is rounded to a whole kelvin. */
export function kelvinPart(id: string, t: string, words: { label: string; ask: string; ruleCard: string }): Part {
  return makePart(
    {
      id,
      ...words,
      ...rounded(Number(t) + 273, { places: 0 }),
      alt: [Number(t) + 273.15],
      unit: 'K',
      hint: 'Type a whole number of kelvins.',
      nudge: 'Kelvin counts from absolute zero, the coldest there is, so a kelvin temperature is never below zero.',
      reveal: [`T = ${kelvinLine(t)}.`],
      wrongNote: 'Kelvin and Celsius degrees are the same size. Only the starting point moves, so one number has to be added.',
    },
    [{ id: 'gas_kelvin_subtracted', ...roundedSlip(Number(t) - 273, { places: 0 }), witness: `You subtracted 273 from ${minus(t)}.${Number(t) < 273 ? ' No kelvin temperature can be below zero.' : ' Going to kelvin, the number gets bigger.'}` }],
  )
}
