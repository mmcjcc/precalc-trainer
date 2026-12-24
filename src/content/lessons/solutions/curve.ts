/** sn.curve: how much dissolves, is it saturated, and how much crystallizes, read off solubility curves or a table. */
import { formulaDisplay, nameOfFormula } from '@/engine'
import { makePart, planOf } from '@/content/parts/build'
import { fixed, thousands } from '@/content/parts/format'
import type { Part, PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { XY } from '@/shared/plot'
import { choose } from './write'

// ---------------------------------------------------------------------------
// The data
// ---------------------------------------------------------------------------

export const TEMPERATURES = [0, 10, 20, 30, 40, 50, 60] as const

/** Grams that dissolve in 100 g of water at each of the temperatures. Pinned by a test: every problem comes from it. */
export const SOLUBILITY: Readonly<Record<string, readonly number[]>> = {
  KNO3: [13, 21, 32, 46, 63, 85, 109],
  KCl: [28, 31, 34, 37, 40, 43, 46],
  NH4Cl: [29, 33, 37, 41, 46, 50, 55],
  NaNO3: [73, 80, 88, 96, 105, 114, 124],
  KClO3: [3, 5, 7, 10, 14, 19, 24],
}
const SALTS = Object.keys(SOLUBILITY)
/** Grams of this salt that dissolve in 100 g of water at this temperature. */
export const per100 = (salt: string, t: number): number => SOLUBILITY[salt]![TEMPERATURES.indexOf(t as 0)]!

export type Shown = 'graph' | 'table'
/** How far off an answer in grams may be: two grams for 100 g of water on a graph, and only rounding in a table. */
export const toleranceOf = (shown: Shown, water: number): number => (shown === 'graph' ? (2 * water) / 100 : 0.5)

// ---------------------------------------------------------------------------
// The figure
// ---------------------------------------------------------------------------

/** A smooth curve through the data that never overshoots between two of them (monotone cubic). */
function smooth(values: readonly number[]): XY[] {
  const h = 10
  const rise = values.slice(1).map((v, i) => (v - values[i]!) / h)
  const slope = values.map((_, i) => {
    const [before, after] = [rise[i - 1], rise[i]]
    if (before === undefined) return after!
    if (after === undefined) return before
    return (2 * before * after) / (before + after)
  })
  const out: XY[] = []
  for (let i = 0; i < rise.length; i++) {
    for (let k = 0; k < 5; k++) {
      const u = k / 5
      const y = values[i]! * (1 + 2 * u) * (1 - u) ** 2 + h * slope[i]! * u * (1 - u) ** 2 + values[i + 1]! * u * u * (3 - 2 * u) + h * slope[i + 1]! * u * u * (u - 1)
      out.push([h * (i + u), y])
    }
  }
  return [...out, [60, values[6]!]]
}

const PER = 'Grams of salt per 100 g of water'

function figureOf(shown: Shown, salts: readonly string[]): PartsFigure {
  if (shown === 'table') {
    return {
      kind: 'table',
      spec: {
        caption: PER,
        head: ['Temperature', ...salts.map(formulaDisplay)],
        rows: TEMPERATURES.map((t) => [`${t} °C`, ...salts.map((s) => String(per100(s, t)))]),
        rowHeads: true,
      },
    }
  }
  const low = salts.every((s) => per100(s, 60) <= 60)
  return {
    kind: 'chart',
    spec: {
      kind: 'line',
      ariaLabel: `Solubility against temperature. ${salts.map((s) => `${formulaDisplay(s)}: ${TEMPERATURES.map((t) => `${per100(s, t)} g at ${t} °C`).join(', ')}.`).join(' ')}`,
      x: { label: 'Temperature (°C)', min: 0, max: 60, step: 10 },
      y: { label: PER, min: 0, max: low ? 60 : 130, step: low ? 5 : 10 },
      series: salts.map((s) => ({ label: formulaDisplay(s), points: smooth(SOLUBILITY[s]!) })),
    },
  }
}

// ---------------------------------------------------------------------------
// The problem
// ---------------------------------------------------------------------------

export type State = 'unsaturated' | 'saturated' | 'supersaturated'
export interface CurveCase {
  salt: string
  /** Grams of water, never 100. */
  water: number
  /** a: the most at this temperature. */
  t: number
  /** b: a clear solution at this temperature holds so many grams. */
  tb: number
  x: number
  /** c: cooled from the first to the second. */
  from: number
  to: number
}

/** Grams without a needless ".0": 157.5, 82. */
const g = (n: number): string => (Number.isInteger(n) ? thousands(n) : fixed(n, 1))
const STATES = [
  { id: 'unsaturated', text: 'Unsaturated' },
  { id: 'saturated', text: 'Saturated' },
  { id: 'supersaturated', text: 'Supersaturated' },
]
const stateOf = (x: number, limit: number): State => (x < limit ? 'unsaturated' : x > limit ? 'supersaturated' : 'saturated')
const OPPOSITE = { unsaturated: 'supersaturated', supersaturated: 'unsaturated' } as const
const HINT = { graph: 'Type a number of grams. A close reading of the graph counts.', table: 'Type a number of grams. The table gives you the numbers you need.' }

function mostPart(c: CurveCase, shown: Shown): Part {
  const F = formulaDisplay(c.salt)
  const S = per100(c.salt, c.t)
  const w = c.water / 100
  return makePart(
    {
      id: 'a',
      label: 'The most that dissolves',
      ask: `How many grams of ${F} dissolve at most in the ${c.water} g of water at ${c.t} °C?`,
      kind: 'reading',
      answer: g(S * w),
      value: S * w,
      tol: toleranceOf(shown, c.water),
      unit: 'g',
      hint: HINT[shown],
      nudge: `Find the temperature first and read ${shown === 'graph' ? 'the curve above it' : 'across'}. How much water does that number belong to, and how much do you have?`,
      ruleCard: 'sn-curve',
      reveal: [`At ${c.t} °C, 100 g of water holds ${S} g. So ${c.water} g of water holds ${S} g × (${c.water} ÷ 100) = ${g(S * w)} g.`],
      wrongNote: `Check that you are ${shown === 'graph' ? 'on the right curve' : 'in the right column'} and at the right temperature. Then go from 100 g of water to the water you have.`,
    },
    [{ id: 'sn_per_100_kept', answer: g(S), value: S, witness: `You gave the number for 100 g of water. Here there are ${c.water} g.` }],
  )
}

const MEANS: Record<State, string> = {
  unsaturated: 'less than the water can hold at that temperature',
  saturated: 'exactly what the water can hold at that temperature',
  supersaturated: 'more than the water can normally hold at that temperature',
}

function statePart(c: CurveCase, shown: Shown): Part {
  const F = formulaDisplay(c.salt)
  const S = per100(c.salt, c.tb)
  const limit = (S * c.water) / 100
  const right = stateOf(c.x, limit)
  // What she says when she compares x with the number for 100 g of water.
  const unscaled = stateOf(c.x, S)
  const back = right === 'saturated' ? null : OPPOSITE[right]
  const compared = `ou compared the ${g(c.x)} g with the most for 100 g of water`
  return makePart(
    {
      id: 'b',
      label: 'How full is it?',
      ask: `At ${c.tb} °C, a clear solution holds ${g(c.x)} g of ${F} in ${c.water} g of water. What kind of solution is it?`,
      kind: 'choice',
      layout: 'stack',
      choices: STATES,
      answer: right,
      // On a graph a full solution never comes out full to the gram, so she is told how close is close enough.
      hint: shown === 'graph' ? `Choose one. Read off the graph, the most for ${c.water} g of water can come out ${g(toleranceOf(shown, c.water))} g too high or too low, so only a bigger difference counts.` : 'Choose one. The numbers in the table count as exact.',
      nudge: 'Find the most that this much water can hold at this temperature. Is there less than that in it, just that, or more?',
      ruleCard: 'sn-curve',
      reveal: [`At ${c.tb} °C, ${c.water} g of water holds ${S} g × (${c.water} ÷ 100) = ${g(limit)} g at most. The solution has ${g(c.x)} g: ${MEANS[right]}. It is ${right}.`],
      wrongNote: `Work out the most for ${c.water} g of water at ${c.tb} °C, and compare the ${g(c.x)} g with that.`,
    },
    [
      back !== null && {
        id: 'sn_saturation_backwards',
        answer: back,
        witness: `You chose the word for a solution that holds ${MEANS[back]}.${unscaled === back ? ` Either you turned the words around, or y${compared}.` : ' That word belongs to the other side of the limit.'}`,
      },
      unscaled !== right && { id: 'sn_per_100_kept', answer: unscaled, witness: shown === 'graph' && right === 'saturated' ? `Either y${compared}, and here there are ${c.water} g, or your reading was a little off.` : `Y${compared}. Here there are ${c.water} g.` },
    ],
  )
}

function crystalsPart(c: CurveCase, shown: Shown): Part {
  const F = formulaDisplay(c.salt)
  const [hot, cold] = [per100(c.salt, c.from), per100(c.salt, c.to)]
  const w = c.water / 100
  return makePart(
    {
      id: 'c',
      label: 'Crystals',
      ask: `Now ${c.water} g of water takes up as much ${F} as it can at ${c.from} °C. Then it is cooled to ${c.to} °C. How many grams of ${F} fall out as crystals?`,
      kind: 'reading',
      answer: g((hot - cold) * w),
      value: (hot - cold) * w,
      tol: toleranceOf(shown, c.water),
      unit: 'g',
      hint: HINT[shown],
      nudge: 'How much is dissolved before the cooling? How much can stay dissolved after it?',
      ruleCard: 'sn-curve',
      reveal: [`100 g of water holds ${hot} g at ${c.from} °C and ${cold} g at ${c.to} °C, so ${hot} − ${cold} = ${hot - cold} g fall out.`, `For ${c.water} g of water: ${hot - cold} g × (${c.water} ÷ 100) = ${g((hot - cold) * w)} g`],
      wrongNote: 'Read the solubility at both temperatures, take the difference, and scale it to the water you have.',
    },
    [
      { id: 'sn_left_in_solution', answer: g(cold * w), value: cold * w, witness: `That is how much stays dissolved at ${c.to} °C. The crystals are the rest.` },
      { id: 'sn_per_100_kept', answer: g(hot - cold), value: hot - cold, witness: `You found the crystals from 100 g of water. Here there are ${c.water} g.` },
    ],
  )
}

export function curveDraft(c: CurveCase, shown: Shown, salts: readonly string[] = [c.salt], story = STORIES[0]!): PartsDraft {
  return {
    title: 'Reading solubility',
    prompt: `${shown === 'graph' ? 'The graph' : 'The table'} shows how many grams of ${salts.length > 1 ? 'each salt' : formulaDisplay(c.salt)} dissolve at most in 100 g of water. ${story(`${nameOfFormula(c.salt)}, ${formulaDisplay(c.salt)},`, c.water)}`,
    figures: [figureOf(shown, salts)],
    parts: [mostPart(c, shown), statePart(c, shown), crystalsPart(c, shown)],
    params: { variant: shown, salts: salts.join(','), ...c },
  }
}
const STORIES: readonly ((salt: string, water: number) => string)[] = [
  (salt, water) => `You dissolve ${salt} in ${water} g of water.`,
  (salt, water) => `A class grows crystals of ${salt} from ${water} g of water.`,
  (salt, water) => `A beaker holds ${water} g of water, and ${salt} is stirred into it.`,
]

// ---------------------------------------------------------------------------
// Drawing: the numbers that work are listed, and one of them is picked
// ---------------------------------------------------------------------------

const WATERS = [50, 150, 200, 250, 300, 400]
const PAIRS = TEMPERATURES.flatMap((from) => TEMPERATURES.filter((to) => to <= from - 20).map((to) => [from, to] as const))

const nextTo = (t: number): number[] => TEMPERATURES.filter((x) => Math.abs(x - t) === 10)

/** Temperatures where the number for 100 g of water, another salt of the figure and the same salt 10 °C away are all graded wrong. */
export function temperaturesFor(salt: string, water: number, tol: number, salts: readonly string[] = [salt]): number[] {
  const w = water / 100
  return TEMPERATURES.filter((t) => {
    const S = per100(salt, t)
    const misread = [...salts.filter((s) => s !== salt).map((s) => per100(s, t)), ...nextTo(t).map((x) => per100(salt, x))]
    return Math.abs(S * w - S) > 2 * tol && misread.every((m) => Math.abs(S - m) * w > tol)
  })
}

/**
 * Crystals worth weighing, and far from every slip. What stays dissolved, the crystals from 100 g of water and a number
 * copied off the figure lie more than twice the tolerance away; another salt, or a temperature 10 °C off, more than once.
 */
export function coolingsFor(salt: string, water: number, tol: number, salts: readonly string[] = [salt]): (readonly [from: number, to: number])[] {
  const w = water / 100
  return PAIRS.filter(([from, to]) => {
    const [before, stays] = [per100(salt, from), per100(salt, to)]
    const falls = before - stays
    const slips = [stays * w, falls]
    const copied = [before, stays, before * w]
    const misread = [
      ...salts.filter((s) => s !== salt).map((s) => per100(s, from) - per100(s, to)),
      ...nextTo(from).map((t) => per100(salt, t) - stays),
      ...nextTo(to).map((t) => before - per100(salt, t)),
    ]
    return (
      falls * w >= 5 &&
      Math.abs(slips[0]! - slips[1]!) > 2 * tol &&
      [...slips, ...copied].every((v) => Math.abs(v - falls * w) > 2 * tol) &&
      misread.every((m) => Math.abs(m - falls) * w > tol)
    )
  })
}

/** Grams for 100 g of water that are a clear difference: more than twice what a reading may be off. */
const CLEAR: Record<Shown, number> = { table: 3, graph: 5 }

/** What the clear solution holds, as grams per 100 g of water: right on the limit, or at least `least` off it. */
export function heldFor(state: State, limit: number, least: number): number[] {
  if (state === 'saturated') return [limit]
  const gap = Math.max(Math.ceil(0.08 * limit), least)
  const [lo, hi] = state === 'unsaturated' ? [Math.max(Math.ceil(0.5 * limit), 2), limit - gap] : [limit + gap, Math.max(limit + gap, Math.floor(1.4 * limit))]
  return Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i)
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const shown = planOf(seed, { graph: 60, table: 40 })
  const state = choose(seed, 1, { unsaturated: 1, saturated: 1, supersaturated: 1 })
  // Every salt equally often: the choice belongs to the seed, not to the try. On a graph potassium chlorate is only there
  // beside the others: its curve is so flat where it starts that 10 °C too warm or too cold would read the same.
  const salt = shown === 'graph' ? choose(seed, 2, { KNO3: 1, KCl: 1, NH4Cl: 1, NaNO3: 1 }) : choose(seed, 2, { KNO3: 1, KCl: 1, NH4Cl: 1, NaNO3: 1, KClO3: 1 })
  // The salts of the figure first: which temperatures will do depends on what else can be read there.
  const others = rng.shuffle(SALTS.filter((s) => s !== salt)).slice(0, rng.int(0, 2))
  const salts = SALTS.filter((s) => s === salt || others.includes(s))
  const fits = WATERS.map((water) => {
    const tol = toleranceOf(shown, water)
    return { water, coolings: coolingsFor(salt, water, tol, salts), temperatures: temperaturesFor(salt, water, tol, salts) }
  }).filter((f) => f.coolings.length > 0 && f.temperatures.length > 0)
  if (fits.length === 0) return null
  const { water, coolings, temperatures } = rng.pick(fits)
  const [from, to] = rng.pick(coolings)
  const t = rng.pick(temperatures)
  const held = TEMPERATURES.filter((x) => x !== t).flatMap((x) => heldFor(state, per100(salt, x), CLEAR[shown]).map((h) => ({ tb: x, x: (h * water) / 100 })))
  if (held.length === 0) return null
  return curveDraft({ salt, water, t, ...rng.pick(held), from, to }, shown, salts, rng.pick(STORIES))
}

export const CURVE: PartsTemplate = {
  id: 'sn.curve',
  title: 'Reading solubility',
  description: 'Read a solubility curve or table: the most that dissolves, whether a solution is saturated, and what crystallizes on cooling.',
  draw,
}
