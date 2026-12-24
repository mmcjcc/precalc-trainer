/** phc.heating: a heating or cooling curve with five segments: two temperatures, one segment, and what the heat does. */
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartChoice, PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { XY } from '@/shared/plot'

export type Segment = 'A' | 'B' | 'C' | 'D' | 'E'
const SEGMENTS: readonly Segment[] = ['A', 'B', 'C', 'D', 'E']
/** What is there, in the order of a heating curve. */
export type State = 'solid' | 'melting' | 'liquid' | 'boiling' | 'gas'
const STATES: readonly State[] = ['solid', 'melting', 'liquid', 'boiling', 'gas']
const PRESENT: Record<State, string> = { solid: 'all solid', melting: 'solid and liquid together', liquid: 'all liquid', boiling: 'liquid and gas together', gas: 'all gas' }

export interface Curve {
  cooling: boolean
  melts: number
  boils: number
  /** The coldest and the hottest temperature on the curve. */
  cold: number
  hot: number
  /** How long each segment is along the bottom, from A to E. */
  widths: readonly [number, number, number, number, number]
  /** What the bottom axis measures. */
  axis: 'heat' | 'time'
}

const degrees = (t: number): string => `${t < 0 ? '−' : ''}${Math.abs(t)} °C`
const TOL = 3

/** The temperatures at the six ends, from the left. */
const levels = (c: Curve): number[] => {
  const up = [c.cold, c.melts, c.melts, c.boils, c.boils, c.hot]
  return c.cooling ? up.reverse() : up
}
const segmentOf = (c: Curve, state: State): Segment => SEGMENTS[c.cooling ? 4 - STATES.indexOf(state) : STATES.indexOf(state)]!
const stateOf = (c: Curve, segment: Segment): State => STATES[c.cooling ? 4 - SEGMENTS.indexOf(segment) : SEGMENTS.indexOf(segment)]!
const isFlat = (s: Segment): boolean => s === 'B' || s === 'D'

function figureOf(c: Curve): PartsFigure {
  const at = levels(c)
  const total = c.widths.reduce((a, b) => a + b, 0)
  const ends = c.widths.reduce<number[]>((xs, w) => [...xs, xs[xs.length - 1]! + w], [0]).map((x) => (100 * x) / total)
  const bottom = c.axis === 'time' ? 'Time' : c.cooling ? 'Heat removed' : 'Heat added'
  const said = SEGMENTS.map((s, i) => (isFlat(s) ? `${s} is level at ${degrees(at[i]!)}` : `${s} goes ${c.cooling ? 'down' : 'up'} from ${degrees(at[i]!)} to ${degrees(at[i + 1]!)}`))
  return {
    kind: 'chart',
    spec: {
      kind: 'line',
      ariaLabel: `Temperature in °C against ${bottom.toLowerCase()}: five straight segments, from left to right. ${said.join('; ')}.`,
      x: { label: bottom, min: 0, max: 100, step: 0 },
      y: { label: 'Temperature (°C)', min: 20 * Math.floor(c.cold / 20), max: 20 * Math.ceil(c.hot / 20), step: 20 },
      series: SEGMENTS.map((s, i) => ({ label: s, points: [[ends[i]!, at[i]!], [ends[i + 1]!, at[i + 1]!]] as XY[], color: 'navy' as const })),
    },
  }
}

// --- what the heat does ----------------------------------------------------------------------------------------

type Effect = 'speed' | 'attractions' | 'both' | 'bonds'
/** The same four on every seed, so that the list itself says nothing about the segment. */
const EFFECTS: Record<'heating' | 'cooling', Record<Effect, string>> = {
  heating: {
    speed: 'It makes the particles move faster, and the temperature rises.',
    attractions: 'It overcomes attractions between the particles, and the temperature stays the same.',
    both: 'It makes the particles move faster, and the temperature stays the same.',
    bonds: 'It breaks the bonds inside the molecules, and new substances form.',
  },
  cooling: {
    speed: 'The particles slow down, and the temperature falls.',
    attractions: 'Attractions between the particles take hold, and the temperature stays the same.',
    both: 'The particles slow down, and the temperature stays the same.',
    bonds: 'New bonds form inside the molecules, and new substances form.',
  },
}

function effectPart(c: Curve, segment: Segment, order: readonly Effect[]): Part {
  const flat = isFlat(segment)
  const texts = EFFECTS[c.cooling ? 'cooling' : 'heating']
  const choices: PartChoice[] = order.map((id) => ({ id, text: texts[id] }))
  const warms = `On this segment the line is level, so the temperature does not change, and neither does the average speed of the particles.`
  const bonds = flat
    ? 'The molecules stay whole when a substance changes state. Only the hold they have on each other changes.'
    : `You let a new substance form. ${c.cooling ? 'Cooling' : 'Heating'} a substance along this curve does not do that: its molecules stay whole.`
  return makePart(
    {
      id: 'd',
      label: c.cooling ? 'Heat leaving' : 'What the heat does',
      ask: c.cooling ? `What happens as heat leaves the substance during segment ${segment}?` : `What does the added heat do during segment ${segment}?`,
      kind: 'choice',
      answer: flat ? 'attractions' : 'speed',
      choices,
      nudge: 'Look at the segment first: is the line sloped or level? The temperature tells you about the average motion of the particles.',
      ruleCard: 'phc-heating-curve',
      reveal: [
        flat
          ? `Segment ${segment} is level: the temperature stays at ${`$${c.cooling === (segment === 'B') ? c.boils : c.melts}$ °C`}. The ${c.cooling ? 'heat that leaves comes from particles settling closer together, not from any loss of speed' : 'heat goes into pulling particles away from each other, not into their motion'}.`
          : `Segment ${segment} is sloped: only one state is there, and the temperature ${c.cooling ? 'falls because its particles slow down' : 'rises because its particles speed up'}.`,
      ],
      wrongNote: 'See whether the temperature changes during this segment. That tells you whether the average speed of the particles changes.',
    },
    [
      flat && { id: 'phc_heat_always_warms', answer: 'speed', witness: warms },
      flat && { id: 'phc_heat_always_warms', answer: 'both', witness: 'You let the average speed of the particles change at a steady temperature. The two always change together.' },
      !flat && { id: 'phc_segment_slope_plateau', answer: 'attractions', witness: 'That is what happens on a level stretch. On this segment the line is sloped.' },
      { id: 'phc_bonds_break', answer: 'bonds', witness: bonds },
    ],
  )
}

// --- the problem -----------------------------------------------------------------------------------------------

function levelPart(c: Curve, which: 'melts' | 'boils'): Part {
  const low = which === 'melts'
  const label = low ? (c.cooling ? 'Freezing point' : 'Melting point') : 'Boiling point'
  const value = c[which]
  return makePart(
    {
      id: low ? 'a' : 'b',
      label,
      ask: `Read the ${label.toLowerCase()} of the substance off the graph.`,
      kind: 'reading',
      answer: String(value),
      value,
      tol: TOL,
      unit: '°C',
      hint: 'Read the value off the graph. Put a minus sign in front of a temperature below zero.',
      nudge: 'While a substance changes state, its temperature stops changing for a while. What does that look like on the graph?',
      ruleCard: 'phc-heating-curve',
      reveal: [`The ${low ? 'lower' : 'upper'} level stretch is at $${value}$ °C.`],
      wrongNote: 'The graph has two level stretches. Choose the one that belongs to this change of state, and go straight across from it to the temperature axis.',
    },
    [!low && { id: 'phc_plateau_swapped', answer: String(c.melts), value: c.melts, witness: 'You read the other level stretch. A substance boils at a higher temperature than it melts.' }],
  )
}

function segmentPart(c: Curve, state: State): Part {
  const right = segmentOf(c, state)
  const i = SEGMENTS.indexOf(right)
  const beside = [SEGMENTS[i - 1], SEGMENTS[i + 1]].filter((s) => s !== undefined)
  const flat = isFlat(right)
  return makePart(
    {
      id: 'c',
      label: 'Which segment',
      ask: `During which segment is the substance ${PRESENT[state]}?`,
      kind: 'choice',
      answer: right,
      choices: SEGMENTS.map((s) => ({ id: s, text: s })),
      layout: 'row',
      nudge: 'Follow the curve from the left and say at each bend what starts or stops. How many states are there while the temperature stays the same?',
      ruleCard: 'phc-heating-curve',
      reveal: [`From left to right: ${SEGMENTS.map((s) => `${s} ${PRESENT[stateOf(c, s)]}`).join(', ')}.`],
      wrongNote: `This is a ${c.cooling ? 'cooling' : 'heating'} curve, so the substance starts as a ${c.cooling ? 'gas' : 'solid'}. Go through the segments one at a time from there.`,
    },
    [
      ...beside.map((s) => ({
        id: 'phc_segment_slope_plateau' as const,
        answer: s,
        witness: flat ? 'You picked a sloped segment. While two states are there together, the temperature does not move.' : 'You picked a level segment. While the temperature stays the same, two states are there together, not one.',
      })),
      flat && { id: 'phc_plateau_swapped', answer: right === 'B' ? 'D' : 'B', witness: 'You picked the other level stretch. Look at which change of state it belongs to.' },
    ],
  )
}

/** Part c asks for the segment where `state` is there; part d asks about `during`. */
export function heatingDraft(c: Curve, state: State, during: Segment, order: readonly Effect[] = ['speed', 'attractions', 'both', 'bonds']): PartsDraft {
  return {
    title: c.cooling ? 'Reading a cooling curve' : 'Reading a heating curve',
    prompt: c.cooling ? 'A gas is cooled steadily until it has become a cold solid. The graph shows its temperature along the way, in five segments, A to E.' : 'A cold solid is heated steadily until it has become a hot gas. The graph shows its temperature along the way, in five segments, A to E.',
    figures: [figureOf(c)],
    parts: [levelPart(c, 'melts'), levelPart(c, 'boils'), segmentPart(c, state), effectPart(c, during, order)],
    params: { melts: c.melts, boils: c.boils, cold: c.cold, hot: c.hot, state, during, variant: `${c.cooling ? 'cooling' : 'heating'}, ${isFlat(during) ? 'level' : 'sloped'} segment` },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

function draw(rng: Rng, seed: number): PartsDraft {
  const [way, line] = planOf(seed, { 'heating level': 45, 'heating sloped': 30, 'cooling level': 15, 'cooling sloped': 10 }).split(' ')
  const melts = 10 * rng.intExcept(-10, 12, [0])
  const boils = melts + 10 * rng.intExcept(4, 16, [-melts / 10])
  const half = () => rng.int(2, 4) / 2
  const cooling = way === 'cooling'
  const flat = [half() + 0.5, half() + 2] as const
  const widths = [half(), flat[cooling ? 1 : 0], half() + 0.5, flat[cooling ? 0 : 1], half()] as const
  const curve: Curve = { cooling, melts, boils, cold: melts - 10 * rng.int(2, 6), hot: boils + 10 * rng.int(2, 6), widths, axis: rng.chance(0.3) ? 'time' : 'heat' }
  const state = rng.pick(STATES)
  const during = rng.pick(SEGMENTS.filter((s) => isFlat(s) === (line === 'level') && s !== segmentOf(curve, state)))
  return heatingDraft(curve, state, during, rng.shuffle<Effect>(['speed', 'attractions', 'both', 'bonds']))
}

export const HEATING: PartsTemplate = {
  id: 'phc.heating',
  title: 'Reading a heating curve',
  description: 'Find melting and boiling points on a heating or cooling curve, and say what is there and what the heat does on each segment.',
  draw,
}
