/** gap.cooling: something hot or cold drifts toward the temperature around it: k, a later temperature, and a time. */
import { edgeDistance, makePart, planOf, rounded, roundedSlip } from '@/content/parts/build'
import { fixed, roundTo } from '@/content/parts/format'
import type { PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { sampleFunction } from '@/engine/plot'
import { coolingCalc, type CoolingNumbers } from './calc'

type Unit = '°F' | '°C'
type Range = readonly [number, number]

export interface CoolingScene {
  id: string
  /** What cools or warms, for the questions: "the coffee". */
  thing: string
  unit: Unit
  /** One or two sentences: the start, and where it goes. `T0` and `S` come with their units. */
  tells: (T0: string, S: string) => string
  start: Range
  around: Range
  /** Minutes until the second reading. */
  minutes: Range
}

export const SCENES: readonly CoolingScene[] = [
  { id: 'coffee', thing: 'the coffee', unit: '°F', tells: (a, b) => `You pour coffee at ${a} into a mug and leave it in a room at ${b}.`, start: [160, 200], around: [64, 76], minutes: [4, 12] },
  { id: 'tea', thing: 'the tea', unit: '°C', tells: (a, b) => `You make a pot of tea at ${a} and let it stand in a kitchen at ${b}.`, start: [75, 95], around: [17, 25], minutes: [5, 20] },
  { id: 'soup', thing: 'the soup', unit: '°F', tells: (a, b) => `A pot of soup at ${a} comes off the stove and stands in a kitchen at ${b}.`, start: [170, 205], around: [66, 80], minutes: [10, 30] },
  { id: 'bread', thing: 'the bread', unit: '°F', tells: (a, b) => `You take a loaf of bread out of the oven at ${a} and let it cool in a kitchen at ${b}.`, start: [185, 208], around: [66, 80], minutes: [8, 25] },
  { id: 'pan', thing: 'the pan', unit: '°F', tells: (a, b) => `You lift a cast-iron pan off the stove at ${a} and set it down in a kitchen at ${b}.`, start: [200, 235], around: [66, 80], minutes: [5, 15] },
  { id: 'pudding', thing: 'the pudding', unit: '°C', tells: (a, b) => `You put a bowl of pudding at ${a} into a refrigerator at ${b}.`, start: [40, 80], around: [2, 6], minutes: [10, 35] },
  { id: 'water', thing: 'the water', unit: '°F', tells: (a, b) => `You put a bottle of water at ${a} into a refrigerator at ${b}.`, start: [68, 92], around: [35, 41], minutes: [15, 45] },
]

export const WARMING: readonly CoolingScene[] = [
  { id: 'juice', thing: 'the juice', unit: '°F', tells: (a, b) => `You take a bottle of juice at ${a} out of the refrigerator and leave it in a room at ${b}.`, start: [34, 42], around: [66, 84], minutes: [8, 30] },
  { id: 'soda', thing: 'the soda', unit: '°F', tells: (a, b) => `You take a can of soda at ${a} out of a cooler and leave it in the shade on a day when the air is at ${b}.`, start: [34, 44], around: [78, 100], minutes: [5, 20] },
  { id: 'milk', thing: 'the milk', unit: '°C', tells: (a, b) => `You take a carton of milk at ${a} out of the refrigerator and forget it in a kitchen at ${b}.`, start: [2, 6], around: [24, 32], minutes: [10, 40] },
]

const FOUR = { places: 4 } as const
const TENTH = { places: 1 } as const
const degrees = (n: number, unit: Unit): string => `$${n}^\\circ$${unit[1]!}`
/** The first digits of k, cut off and not rounded, as a calculator shows them before the rest. */
const digitsOf = (k: number): string => `${(Math.floor(k * 1e7) / 1e7).toFixed(7)}\\ldots`
const minutesText = (n: number): string => `$${n}$ minutes`

function solved({ S, T0, t1, T1, t2, T }: CoolingNumbers) {
  const k = Math.log((T0 - S) / (T1 - S)) / t1
  const tempAt = (rate: number): number => S + (T0 - S) * Math.exp(-rate * t2)
  const timeTo = (rate: number): number => Math.log((T0 - S) / (T - S)) / rate
  return { k, tempAt, timeTo, temp: tempAt(k), time: timeTo(k) }
}

export function coolingDraft(scene: CoolingScene, n: CoolingNumbers): PartsDraft {
  const { S, T0, t1, T1, t2, T } = n
  const { unit, thing } = scene
  const { k, tempAt, timeTo, temp, time } = solved(n)
  const cools = T0 > S
  // The differences are both negative when it warms, and their quotient is the same without the signs.
  const [D0, D1, D] = [T0 - S, T1 - S, T - S]
  const ratio = (top: number): string => `\\dfrac{${Math.abs(top)}}{${Math.abs(D0)}}`
  const rough = [4, 3].map((places) => roundTo(k, places)).filter((r) => r > 0)
  return {
    title: cools ? 'Cooling down' : 'Warming up',
    prompt: `${scene.tells(degrees(T0, unit), degrees(S, unit))} After ${minutesText(t1)}, ${thing} is at ${degrees(T1, unit)}. Its temperature $T$ after $t$ minutes follows the formula below.`,
    display: ['$T = S + (T_0 - S)e^{-kt}$'],
    givens: ['$S$ is the temperature of the surroundings, and $T_0$ is the temperature at the start.'],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'The constant k',
          ask: 'Find $k$. Round to four decimal places.',
          ...rounded(k, FOUR),
          hint: 'Type a decimal number like 0.43, but with four decimal places.',
          nudge: 'Put the reading you know into the formula. Get the power of e alone, then take ln of both sides.',
          ruleCard: 'em-cooling',
          reveal: [`$${T1} = ${S} + (${T0} - ${S})e^{-${t1}k}$, so $e^{-${t1}k} = \\dfrac{${T1} - ${S}}{${T0} - ${S}} = ${ratio(D1)}$.`, `$k = -\\dfrac{1}{${t1}}\\ln\\left(${ratio(D1)}\\right) \\approx ${fixed(k, 4)}$`],
          wrongNote: 'Subtract the temperature of the surroundings from both readings, divide, take ln, and divide by the minutes. The minus sign is already in the formula, so k itself is positive.',
        },
        [cools && { id: 'gap_surroundings_ignored', ...roundedSlip(Math.log(T0 / T1) / t1, FOUR), witness: 'You compared the two temperatures themselves. The formula works with how far each one is from the surroundings.' }],
      ),
      makePart(
        {
          id: 'b',
          label: 'Temperature',
          ask: `What is the temperature of ${thing} ${minutesText(t2)} after the start? Use your unrounded $k$, then round to the nearest tenth of a degree.`,
          ...rounded(temp, TENTH),
          early: rough.map(tempAt),
          unit,
          nudge: 'Put the time into the formula with your k. The part with e is a difference, so something has to be added to it.',
          ruleCard: 'em-cooling',
          // Three places: `draw` keeps the temperature 0.002 or more away from a rounding edge, so this sum rounds to the answer.
          reveal: [`$T = ${S} + (${T0} - ${S})e^{-(${digitsOf(k)})(${t2})} \\approx ${S} ${D0 < 0 ? '-' : '+'} ${fixed(Math.abs(temp - S), 3)}$, about $${fixed(temp, 1)}$ degrees.`],
          wrongNote: 'Check three things: the minutes since the start, the difference from the surroundings in front of e, and the surroundings added at the end.',
        },
        [
          { id: 'gap_surroundings_not_added', ...roundedSlip(temp - S, TENTH), witness: 'You stopped at the part with e. That is only how far the temperature still is from the surroundings.' },
          !cools && { id: 'gap_warming_sign', ...roundedSlip(2 * S - temp, TENTH), witness: `You made the difference positive. Then ${thing} would start out warmer than the surroundings.` },
          { id: 'gap_surroundings_ignored', ...roundedSlip(T0 * Math.exp(-k * t2), TENTH), witness: 'You let the whole temperature shrink. Only the difference from the surroundings shrinks.' },
        ],
      ),
      makePart(
        {
          id: 'c',
          label: 'Time',
          ask: `How many minutes after the start does ${thing} reach ${degrees(T, unit)}? Use your unrounded $k$, then round to the nearest tenth of a minute.`,
          ...rounded(time, TENTH),
          early: rough.map(timeTo),
          unit: 'min',
          nudge: 'Now T is known and t is not. Get the power of e alone first, then take ln.',
          ruleCard: 'em-cooling',
          reveal: [`$${T} = ${S} + (${T0} - ${S})e^{-kt}$, so $e^{-kt} = ${ratio(D)}$.`, `$t = -\\dfrac{1}{${digitsOf(k)}}\\ln\\left(${ratio(D)}\\right) \\approx ${fixed(time, 1)}$`],
          wrongNote: 'Subtract the temperature of the surroundings from both sides before anything else, and divide by the difference at the start. Then take ln and divide by k.',
          figureAfter: curveOf(n, k, temp, time, unit),
        },
        [cools && { id: 'gap_surroundings_ignored', ...roundedSlip(Math.log(T0 / T) / k, TENTH), witness: 'You compared the two temperatures themselves. The formula works with how far each one is from the surroundings.' }],
      ),
    ],
    calc: coolingCalc(n, k, temp, time),
    params: { ...n, scene: scene.id, variant: cools ? 'cooling' : 'warming' },
  }
}

/** The curve, the dashed line of the surroundings, and the three readings. Shown at the very end. */
function curveOf({ S, T0, t1, T1, t2, T }: CoolingNumbers, k: number, temp: number, time: number, unit: Unit): PartsFigure {
  const last = Math.max(t2, time)
  const by = (span: number): number => (span > 100 ? 20 : span > 40 ? 10 : 5)
  const stepX = by(last)
  const span = Math.abs(T0 - S)
  const stepY = by(span)
  const x: [number, number] = [0, stepX * Math.ceil((last * 1.1) / stepX)]
  const y: [number, number] = [stepY * Math.floor((Math.min(S, T0) - 0.08 * span) / stepY), stepY * Math.ceil((Math.max(S, T0) + 0.08 * span) / stepY)]
  return {
    kind: 'plot',
    spec: {
      x,
      y,
      square: false,
      axes: { x: 'Minutes', y: `Temperature (${unit})` },
      items: [
        { kind: 'line', through: [0, S], slope: 0, color: 'gray', dashed: true },
        { kind: 'curve', pieces: sampleFunction((t) => S + (T0 - S) * Math.exp(-k * t), { x, y }) },
        ...([[0, T0], [t1, T1], [t2, temp], [time, T]] as const).map((at) => ({ kind: 'point', at, color: 'coral' }) as const),
      ],
      ariaLabel: 'Temperature against minutes. The curve starts at the first temperature and bends toward a dashed line at the temperature of the surroundings, without reaching it. Dots mark the start and the three readings.',
    },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

/** Minutes a person would wait before looking again. */
const FIRST_READING = [4, 5, 6, 8, 10, 12, 15, 18, 20, 25, 30, 35, 40, 45]

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { cooling: 80, warming: 20 })
  const scene = rng.pick(plan === 'cooling' ? SCENES : WARMING)
  const [T0, S] = [rng.int(...scene.start), rng.int(...scene.around)]
  const t1 = rng.pick(FIRST_READING.filter((t) => t >= scene.minutes[0] && t <= scene.minutes[1]))
  const D = T0 - S
  if (Math.abs(D) < 20 || Math.abs(D) > 160) return null
  const T1 = S + Math.round(D * (0.4 + 0.45 * rng.next()))
  const left = (T1 - S) / D
  if (left < 0.4 || left > 0.85) return null
  const k = -Math.log(left) / t1
  const t2 = 5 * (Math.ceil(t1 / 5) + rng.int(1, 9))
  const T = S + Math.sign(D) * rng.int(2, Math.max(2, Math.round(Math.abs(D) * 0.8)))
  const n: CoolingNumbers = { S, T0, t1, T1, t2, T }
  const { temp, time } = solved(n)
  // The second question has to look ahead of the reading, and both answers have to be believable.
  if (time < t1 + 2 || time > 150 || Math.abs(time - t2) < 2 || Math.abs(temp - S) < 2) return null
  if (edgeDistance(k, 4) < 0.02 || edgeDistance(temp, 1) < 0.02 || edgeDistance(time, 1) < 0.02) return null
  return coolingDraft(scene, n)
}

export const COOLING: PartsTemplate = {
  id: 'gap.cooling',
  title: 'Cooling and warming',
  description: 'Follow something hot or cold as it drifts toward the temperature around it: find k, a later temperature, and a time.',
  draw,
}
