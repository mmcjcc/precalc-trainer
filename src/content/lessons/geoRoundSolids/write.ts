/** Lengths, areas and volumes in terms of π: the writing that every type of round solid shares. geoSimilarSolids uses it too. */
import { makePart, type PartBase } from '@/content/parts/build'
import { article, thousandsTex } from '@/content/parts/format'
import { valueOf } from '@/content/parts/leaks'
import type { Part, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { formatQty, geoQty } from '@/content/modules/geometry/answer'

// --- units ------------------------------------------------------------------------------------------------------------

export type Unit = 'cm' | 'm' | 'in' | 'ft'
export const UNITS: readonly Unit[] = ['cm', 'm', 'in', 'ft']

/** After the answer box. */
export const square = (u: Unit): string => `${u}²`
export const cubic = (u: Unit): string => `${u}³`

// --- exact values -----------------------------------------------------------------------------------------------------

/** (n/d)·√rad, times π when `pi` is set. */
export interface Exact {
  n: number
  d?: number
  rad?: number
  pi?: boolean
}

const settled = (v: Exact) => geoQty(v.n, v.d ?? 1, v.rad ?? 1, v.pi)

/** As she types it: "80π", "(500π)/3", "15√15". */
export const typed = (v: Exact): string => formatQty(settled(v))

/** The same in KaTeX, with commas in long numbers. */
export function shown(v: Exact): string {
  const q = settled(v)
  const root = q.rad === 1 ? '' : `\\sqrt{${q.rad}}`
  const symbols = `${q.pi ? '\\pi' : ''}${root}`
  const top = symbols === '' ? thousandsTex(q.n) : `${q.n === 1 ? '' : thousandsTex(q.n)}${symbols}`
  return q.d === 1 ? top : `\\frac{${top}}{${q.d}}`
}

export const pi = (n: number, d = 1): Exact => ({ n, d, pi: true })
export const root = (rad: number, n = 1, d = 1): Exact => ({ n, d, rad })

/** A length of a right triangle: whole, or a simplest radical. */
export interface Length {
  n: number
  rad: number
}

export function rootOf(squared: number): Length {
  const { n, rad } = geoQty(1, 1, squared)
  return { n, rad }
}

/** A length times a number, over d, times π. */
export const piLength = (k: number, l: Length, d = 1): Exact => ({ n: k * l.n, d, rad: l.rad, pi: true })

// --- in sentences -----------------------------------------------------------------------------------------------------

const wrap = (v: Exact | number): string => `$${shown(typeof v === 'number' ? { n: v } : v)}$`

/** "8 cm", "8 inches". */
export const len = (n: number, u: Unit): string => `${wrap(n)} ${u === 'in' ? 'inches' : u}`
export const area = (v: Exact | number, u: Unit): string => `${wrap(v)} ${u === 'in' ? 'square inches' : square(u)}`
export const volume = (v: Exact | number, u: Unit): string => `${wrap(v)} ${u === 'in' ? 'cubic inches' : cubic(u)}`
/** On a figure. */
export const mark = (n: number, u: Unit): string => `${n} ${u === 'in' ? 'in.' : u}`

/** Something with a value: ["radius", "5 cm"]. */
export type Fact = readonly [name: string, value: string]

/** How a problem says its two facts, drawn once for each problem. */
export interface Telling {
  /** 0 to 4: which sentence. */
  say: number
  /** The object that has this shape, "candle", or nothing for the bare solid. */
  thing?: string
}

const A = (word: string): string => (article(word) === 'an' || /^[aeiou]/.test(word) ? 'An' : 'A')

/** Two facts about a solid in one or two sentences. */
export function tell(solid: string, one: Fact, two: Fact, { say, thing }: Telling): string {
  if (thing) return `${A(thing)} ${thing} has the shape of a ${solid}. Its ${one[0]} is ${one[1]}, and its ${two[0]} is ${two[1]}.`
  return [
    `A ${solid} has a ${one[0]} of ${one[1]} and a ${two[0]} of ${two[1]}.`,
    `The ${one[0]} of a ${solid} is ${one[1]}, and its ${two[0]} is ${two[1]}.`,
    `A ${solid} with a ${two[0]} of ${two[1]} has a ${one[0]} of ${one[1]}.`,
    `The ${two[0]} of a ${solid} is ${two[1]}. Its ${one[0]} is ${one[1]}.`,
    `Picture a ${solid}. Its ${one[0]} is ${one[1]}, and its ${two[0]} is ${two[1]}.`,
  ][say % 5]!
}

/** One fact. */
export function tellOne(solid: string, one: Fact, { say, thing }: Telling): string {
  if (thing) return `${A(thing)} ${thing} has the shape of a ${solid}. Its ${one[0]} is ${one[1]}.`
  return [`A ${solid} has ${/^[aeiou]/.test(one[0]) ? 'an' : 'a'} ${one[0]} of ${one[1]}.`, `The ${one[0]} of a ${solid} is ${one[1]}.`, `Picture a ${solid}. Its ${one[0]} is ${one[1]}.`][say % 3]!
}

// --- things ---------------------------------------------------------------------------------------------------------------

const IN_CM: Record<Unit, number> = { cm: 1, m: 100, in: 2.54, ft: 30.48 }

/** Something of a certain shape, and the sizes it can have: radius and height in centimeters, and height over radius. */
export interface Thing {
  name: string
  r: readonly [least: number, most: number]
  /** Up to this height; without a word, any. */
  tall?: number
  /** Height over radius. */
  slim?: readonly [least: number, most: number]
  units?: readonly Unit[]
}

/** The things that can have this size. */
export const thingsFor = (things: readonly Thing[], r: number, h: number, unit: Unit): string[] =>
  things
    .filter(({ r: [least, most], tall = Infinity, slim = [0, Infinity], units = UNITS }) => {
      const cm = r * IN_CM[unit]
      return units.includes(unit) && cm >= least && cm <= most && h * IN_CM[unit] <= tall && h / r >= slim[0] && h / r <= slim[1]
    })
    .map((t) => t.name)

/** Four problems in ten are about a thing, where one of these can have that size. */
export function thingFor(rng: Rng, things: readonly Thing[], r: number, h: number, unit: Unit): string | undefined {
  const told = rng.chance(0.4)
  const fit = thingsFor(things, r, h, unit)
  return told && fit.length > 0 ? rng.pick(fit) : undefined
}

// --- hints and parts --------------------------------------------------------------------------------------------------

export const PI_HINT = 'Type a number times π, like 43π. The number can be a fraction.'
export const LENGTH_HINT = 'Type a whole number, a fraction like 43/2, or a simplest radical like 3√11.'

const TWO = 'Two mistakes lead to this number.'

/** The second story of one number: "You took a third." becomes "Or you took a third." */
const alsoSaid = (witness: string): string =>
  witness
    .replace(`${TWO} `, '')
    .replace(/^(You|In|For) /, (_, word: string) => `Or ${word.toLowerCase()} `)
    .replace(/^That is /, 'It is also ')
    .replace(/^That comes /, 'It also comes ')

/**
 * `makePart`, for numbers where two slips meet in one value (with radius 4, half of the radius squared is the diameter). The
 * kit keeps the first slip; here its note tells both stories, because nobody can know which one was hers.
 */
export function solidPart(base: PartBase, slips: readonly (PartTrap | false | null | undefined)[] = []): Part {
  const kept: PartTrap[] = []
  for (const slip of slips) {
    if (!slip) continue
    const at = kept.findIndex((k) => k.answer === slip.answer)
    const first = kept[at]
    if (!first) kept.push(slip)
    else if (first.witness !== slip.witness) kept[at] = { ...first, witness: `${first.witness.startsWith(TWO) ? '' : `${TWO} `}${first.witness} ${alsoSaid(slip.witness)}` }
  }
  return makePart(base, kept)
}

/**
 * A slip that gives the answer of a part still to come (the volume given for the area, when the volume is asked next) is
 * left out: its message would tell her that later answer.
 */
export function settle(parts: Part[]): Part[] {
  const number = (text: string): number | null => (/^\d+:\d+$/.test(text) ? Number(text.split(':')[0]) / Number(text.split(':')[1]) : valueOf(text))
  return parts.map((part, i) => {
    const later = parts.slice(i + 1).flatMap((p) => (p.kind === 'exact' ? [number(p.answer)] : []))
    const tells = (text: string): boolean => {
      const v = number(text)
      return v !== null && later.some((w) => w !== null && Math.abs(v - w) < 1e-9 * Math.max(1, Math.abs(v)))
    }
    return part.kind === 'exact' ? { ...part, traps: part.traps.filter((t) => !tells(t.answer)) } : part
  })
}
