/** phc.vapor: a normal boiling point, the boiling point at a lower pressure, and the liquid with the strongest attractions, read off vapor pressure curves. */
import { makePart, planOf } from '@/content/parts/build'
import type { PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { XY } from '@/shared/plot'

export type Letter = 'P' | 'Q' | 'R'
export interface Liquid {
  letter: Letter
  /** Normal boiling point, °C. */
  boils: number
  /** Heat of vaporization, kJ/mol: it only shapes the curve. */
  heat: number
}

const NORMAL = 101.3
const R = 8.314
/** 0 °C in kelvins. */
const ZERO = 273.15
const MAX = 120
const TOL = { normal: 2, lower: 3 }

/** Vapor pressure in kPa at a Celsius temperature: the Clausius-Clapeyron shape through (boils, 101.3). */
export function pressureAt({ boils, heat }: Liquid, t: number): number {
  return NORMAL * Math.exp(((heat * 1000) / R) * (1 / (boils + ZERO) - 1 / (t + ZERO)))
}
/** The other way round: where the curve reaches a pressure. */
export function boilsAt({ boils, heat }: Liquid, kPa: number): number {
  return 1 / (1 / (boils + ZERO) + (R * Math.log(NORMAL / kPa)) / (heat * 1000)) - ZERO
}

const COLOR = { P: 'navy', Q: 'coral', R: 'teal' } as const

function curveOf(liquid: Liquid): XY[] {
  const end = Math.min(MAX, boilsAt(liquid, MAX))
  return Array.from({ length: 49 }, (_, i): XY => {
    const t = (end * i) / 48
    return [t, Math.min(MAX, pressureAt(liquid, t))]
  })
}

function figureOf(liquids: readonly Liquid[]): PartsFigure {
  const said = liquids.map((l) => {
    const last = Math.min(MAX, boilsAt(l, MAX))
    const steps = Array.from({ length: Math.floor(last / 10) + 1 }, (_, i) => `${Math.round(pressureAt(l, 10 * i))} at ${10 * i}`)
    return `Curve ${l.letter}, in kPa at °C: ${steps.join(', ')}, and it reaches the top of the graph${last < MAX ? ` at ${Math.round(last)}` : ''}.`
  })
  // A curve that leaves on the right never reaches the top.
  const words = said.map((s, i) => (boilsAt(liquids[i]!, MAX) > MAX ? s.replace(/, and it reaches the top of the graph\.$/, '.') : s))
  return {
    kind: 'chart',
    spec: {
      kind: 'line',
      ariaLabel: `Vapor pressure in kPa, from 0 to 120, against temperature in °C, from 0 to 120, for ${liquids.length === 2 ? 'two' : 'three'} liquids. Every curve rises, steeper and steeper. A dashed level line marks 101.3 kPa. ${words.join(' ')}`,
      x: { label: 'Temperature (°C)', min: 0, max: MAX, step: 10 },
      y: { label: 'Vapor pressure (kPa)', min: 0, max: MAX, step: 10 },
      series: [...liquids.map((l) => ({ label: l.letter, points: curveOf(l), color: COLOR[l.letter] })), { points: [[0, NORMAL], [MAX, NORMAL]], color: 'gray' as const, dashed: true }],
    },
  }
}

const listed = (letters: readonly string[]): string => (letters.length === 2 ? letters.join(' and ') : `${letters.slice(0, -1).join(', ')} and ${letters[letters.length - 1]}`)

/** `liquids` in the order of their letters; `asked` is the letter of parts a and b, `kPa` the lower air pressure. */
export function vaporDraft(liquids: readonly Liquid[], asked: Letter, kPa: number): PartsDraft {
  const liquid = liquids.find((l) => l.letter === asked)!
  const lower = boilsAt(liquid, kPa)
  const byBoiling = [...liquids].sort((a, b) => a.boils - b.boils)
  const [weakest, strongest] = [byBoiling[0]!, byBoiling[byBoiling.length - 1]!]
  // Close to another reading, "100" would not say which of the two she meant.
  const far = (t: number, tol: number) => Math.abs(t - 100) > 2 * tol
  const hundred = 'You took the boiling point of water at sea level. These are other liquids, and each one has a curve of its own.'
  return {
    title: 'Vapor pressure and boiling',
    prompt: `The graph shows the vapor pressure of ${liquids.length === 2 ? 'two' : 'three'} liquids, ${listed(liquids.map((l) => l.letter))}, at different temperatures. The dashed line marks $101.3$ kPa, the normal air pressure at sea level.`,
    figures: [figureOf(liquids)],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Normal boiling point',
          ask: `Read the normal boiling point of liquid ${asked} off the graph.`,
          kind: 'reading',
          answer: String(liquid.boils),
          value: liquid.boils,
          tol: TOL.normal,
          unit: '°C',
          nudge: 'A liquid boils when its vapor pressure is as large as the pressure of the air above it. Which line on the graph stands for the normal air pressure?',
          ruleCard: 'phc-boiling',
          reveal: [`Curve ${asked} meets the dashed line at $${liquid.boils}$ °C.`],
          wrongNote: `Find the point where curve ${asked} crosses the dashed line, and go straight down from there to the temperature axis.`,
        },
        [far(liquid.boils, TOL.normal) && { id: 'phc_boils_at_100', answer: '100', value: 100, witness: hundred }],
      ),
      makePart(
        {
          id: 'b',
          label: 'Boiling at a lower pressure',
          ask: `At what temperature does liquid ${asked} boil in a place where the air pressure is $${kPa}$ kPa?`,
          kind: 'reading',
          answer: String(Math.round(lower)),
          value: lower,
          tol: TOL.lower,
          unit: '°C',
          nudge: 'The liquid still boils when its vapor pressure matches the air pressure. Only the height you look at has changed.',
          ruleCard: 'phc-boiling',
          reveal: [`Curve ${asked} reaches $${kPa}$ kPa at about $${Math.round(lower)}$ °C.`],
          wrongNote: `Start at $${kPa}$ kPa on the pressure axis, go across to curve ${asked}, and then down to the temperature axis.`,
        },
        [
          { id: 'phc_boils_same', answer: String(liquid.boils), value: liquid.boils, witness: 'You kept the normal boiling point. With less air pressing on the liquid, its vapor needs less pressure to form bubbles.' },
          far(lower, TOL.lower) && far(liquid.boils, TOL.lower) && { id: 'phc_boils_at_100', answer: '100', value: 100, witness: hundred },
        ],
      ),
      makePart(
        {
          id: 'c',
          label: 'Strongest attractions',
          ask: 'In which liquid do the particles attract each other most strongly?',
          kind: 'choice',
          answer: strongest.letter,
          choices: liquids.map((l) => ({ id: l.letter, text: l.letter })),
          layout: 'row',
          nudge: 'Compare the curves at one temperature. A particle that is held tightly hardly ever escapes into the vapor.',
          ruleCard: 'phc-attractions',
          reveal: [`At every temperature, ${strongest.letter} has the lowest vapor pressure, so its particles escape least easily.`, `It also needs the highest temperature to boil, $${strongest.boils}$ °C at normal pressure.`],
          wrongNote: 'Pick one temperature and compare the vapor pressures there. Think about what makes it hard for a particle to leave the liquid.',
        },
        [{ id: 'phc_high_curve_strong', answer: weakest.letter, witness: 'You picked the highest curve. A high vapor pressure means that many particles escape, so they are held loosely.' }],
      ),
    ],
    params: { liquids: liquids.map((l) => `${l.letter} ${l.boils} ${l.heat}`).join(', '), asked, kPa, variant: `${liquids.length} liquids` },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

/** Multiples of 5 from 35 to 110. Not 100: "every liquid boils at 100" would be right there. */
const BOILS = Array.from({ length: 16 }, (_, i) => 35 + 5 * i).filter((t) => t !== 100)

function draw(rng: Rng, seed: number): PartsDraft | null {
  // The boiling point asked for belongs to the plan: left to the numbers that fit together, 105 came up in more than a tenth of them.
  const [count, wanted] = planOf(seed, Object.fromEntries([2, 3].flatMap((n) => BOILS.map((t) => [`${n} ${t}`, n])))).split(' ').map(Number) as [number, number]
  const boils = [wanted, ...rng.shuffle(BOILS.filter((t) => t !== wanted)).slice(0, count - 1)].sort((a, b) => a - b)
  if (boils.some((t, i) => i > 0 && t - boils[i - 1]! < 15)) return null
  // About 30 kJ/mol for the lowest and 42 for the highest, never the other way round, so that no two curves cross.
  const heats = boils.map((t) => Math.min(42, Math.max(30, 30 + Math.round((12 * (t - 35)) / 75) + rng.int(-1, 1))))
  if (heats.some((h, i) => i > 0 && h <= heats[i - 1]!)) return null
  const letters = rng.shuffle((['P', 'Q', 'R'] as const).slice(0, count))
  const liquids = boils.map((t, i): Liquid => ({ letter: letters[i]!, boils: t, heat: heats[i]! })).sort((a, b) => (a.letter < b.letter ? -1 : 1))
  const asked = liquids.find((l) => l.boils === wanted)!
  const kPa = 10 * rng.int(3, 8)
  const lower = boilsAt(asked, kPa)
  if (asked.boils - lower < 10 || lower < 5) return null
  const at = liquids.map((l) => boilsAt(l, kPa)).sort((a, b) => a - b)
  return at.some((t, i) => i > 0 && t - at[i - 1]! < 12) ? null : vaporDraft(liquids, asked.letter, kPa)
}

export const VAPOR: PartsTemplate = {
  id: 'phc.vapor',
  title: 'Vapor pressure and boiling',
  description: 'Read boiling points off vapor pressure curves, at sea level and high up, and compare how strongly the particles attract each other.',
  draw,
}
