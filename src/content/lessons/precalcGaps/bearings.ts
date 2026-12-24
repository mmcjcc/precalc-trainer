/** gap.bearings: a trip in two legs on compass bearings (law of cosines), and a point sighted from two places (law of sines). */
import { sasCalc, sinesCalc } from '@/content/modules/obliqueTriangles/calc'
import { edgeDistance, makePart, planOf, rounded, roundedSlip } from '@/content/parts/build'
import { DEGREES_HINT, fixed, roundTo } from '@/content/parts/format'
import type { PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { PlotItem, XY } from '@/shared/plot'

const RAD = Math.PI / 180
const sin = (deg: number): number => Math.sin(deg * RAD)
const cos = (deg: number): number => Math.cos(deg * RAD)
const TENTH = { places: 1 } as const
const tenth = (v: number): string => fixed(v, 1)

/** A sine or cosine written down with two or three decimals before the last step. */
const rough = (exact: number): number[] => [2, 3].map((places) => roundTo(exact, places))

// --- a trip in two legs ----------------------------------------------------------------------------------------

export interface Trip {
  id: string
  unit: 'miles' | 'kilometers'
  /** Who travels: "the ship". */
  who: string
  /** The two legs come as finished phrases: "20 miles on a bearing of 40° (…)". */
  tells: (first: string, second: string) => string
  legs: readonly [number, number]
}

export const TRIPS: readonly Trip[] = [
  { id: 'ship', unit: 'miles', who: 'the ship', tells: (a, b) => `A ship leaves port and sails ${a}. Then it turns and sails ${b}.`, legs: [15, 90] },
  { id: 'sailboat', unit: 'miles', who: 'the sailboat', tells: (a, b) => `A sailboat leaves the harbor and goes ${a}. Then it changes course and goes ${b}.`, legs: [8, 30] },
  { id: 'hike', unit: 'kilometers', who: 'your group', tells: (a, b) => `You go on a long hike with a group. On the first day you walk ${a}. On the second day you walk ${b}.`, legs: [8, 25] },
  { id: 'helicopter', unit: 'miles', who: 'the helicopter', tells: (a, b) => `A rescue helicopter takes off and flies ${a}. From there it flies ${b}.`, legs: [12, 80] },
  { id: 'plane', unit: 'miles', who: 'the plane', tells: (a, b) => `A small plane leaves an airfield and flies ${a}. Then it turns and flies ${b}.`, legs: [30, 90] },
  { id: 'jeep', unit: 'kilometers', who: 'the jeep', tells: (a, b) => `A jeep leaves its camp in the desert and drives ${a}. Then it turns and drives ${b}.`, legs: [10, 60] },
]

const COMPASS = ['north', 'east', 'south', 'west'] as const

/** A bearing in words: "a little south of east", "about halfway between north and east". */
export function directionWords(bearing: number): string {
  const nearest = Math.round(bearing / 90)
  const off = bearing - 90 * nearest
  const main = COMPASS[nearest % 4]!
  if (off === 0) return `due ${main}`
  const side = COMPASS[(nearest + (off > 0 ? 1 : 3)) % 4]!
  // North and south are always said first: "between north and east", "between south and west".
  const [first, second] = main === 'north' || main === 'south' ? [main, side] : [side, main]
  if (Math.abs(off) <= 20) return `a little ${side} of ${main}`
  if (Math.abs(off) >= 38) return `about halfway between ${first} and ${second}`
  return `between ${first} and ${second}, nearer to ${main}`
}

export function tripDraft(trip: Trip, a: number, b1: number, b: number, b2: number): PartsDraft {
  const { unit, who } = trip
  const change = Math.abs(b2 - b1)
  const C = 180 - change
  const [squares, term] = [a * a + b * b, 2 * a * b * cos(C)]
  const value = Math.sqrt(squares - term)
  const leg = (length: number, bearing: number): string => `$${length}$ ${unit} on a bearing of $${bearing}^\\circ$ (${directionWords(bearing)})`
  const [left, right] = [Math.max(b1, b2), Math.min(b1, b2)]
  return {
    title: 'A trip in two legs',
    prompt: `${trip.tells(leg(a, b1), leg(b, b2))} Bearings are measured clockwise from north.`,
    figures: [tripFigure(a, b1, b, b2, unit)],
    parts: [
      makePart(
        {
          id: 'a',
          kind: 'exact',
          label: 'Angle at the turn',
          ask: 'The start, the turning point and the end make a triangle. How many degrees is its angle at the turning point?',
          answer: String(C),
          unit: '°',
          hint: DEGREES_HINT,
          nudge: 'Stand at the turning point. Look back to the start, then look along the second leg. How far did you turn your head?',
          ruleCard: 'ot-bearing',
          reveal: [`The bearing changes by $${left}^\\circ - ${right}^\\circ = ${change}^\\circ$.`, `The way back is a half turn from straight ahead, so the angle is $180^\\circ - ${change}^\\circ = ${C}^\\circ$.`],
          wrongNote: 'Draw a north line at the turning point too, and mark both bearings. The angle you want lies between the way back and the second leg.',
        },
        [{ id: 'gap_bearing_as_angle', answer: String(change), witness: 'That is how much the bearing changes: the angle between straight ahead and the second leg. It lies outside the triangle.' }],
      ),
      makePart(
        {
          id: 'b',
          label: 'Distance',
          ask: `How many ${unit} from the start is ${who} at the end, in a straight line? Round to the nearest tenth.`,
          ...rounded(value, TENTH),
          early: rough(cos(C)).map((c) => Math.sqrt(squares - 2 * a * b * c)),
          unit: unit === 'miles' ? 'mi' : 'km',
          nudge: 'You know two sides of the triangle and the angle between them. Which law starts from that?',
          ruleCard: 'ot-law-of-cosines',
          reveal: [`$c^2 = ${a}^2 + ${b}^2 - 2(${a})(${b})\\cos ${C}^\\circ \\approx ${fixed(squares - term, 2)}$`, `$c \\approx \\sqrt{${fixed(squares - term, 2)}} \\approx ${tenth(value)}$ ${unit}`],
          wrongNote: 'Use the law of cosines with the two legs and the angle at the turn. Multiply before you subtract, and take the square root last.',
        },
        [
          C > 90
            ? { id: 'ot_cos_sign_obtuse', ...roundedSlip(Math.sqrt(squares + term), TENTH), witness: 'You subtracted the last term as if the cosine were positive. The angle at the turn is obtuse, so its cosine is negative.' }
            : { id: 'gap_bearing_as_angle', ...roundedSlip(Math.sqrt(squares + term), TENTH), witness: 'You used the change of bearing in the law of cosines. It needs the angle inside the triangle.' },
          { id: 'ot_cosines_term_dropped', ...roundedSlip(Math.sqrt(squares), TENTH), witness: 'You used the Pythagorean theorem. The angle at the turn is not a right angle, so the term with the cosine is missing.' },
          { id: 'ot_square_root_skipped', ...roundedSlip(squares - term, TENTH), witness: 'That is the square of the distance. One step is still missing.' },
          { id: 'trig_radian_mode', ...roundedSlip(Math.sqrt(squares - 2 * a * b * Math.cos(C)), TENTH), witness: 'That number comes from a calculator in RADIAN mode. The angle is in degrees.' },
        ],
      ),
    ],
    calc: sasCalc({ a: String(a), b: String(b), C, value }),
    params: { a, b1, b, b2, scene: trip.id, variant: 'trip' },
  }
}

/** The two legs drawn to scale, a north line at each end of the first one, and the way back dashed. */
function tripFigure(a: number, b1: number, b: number, b2: number, unit: Trip['unit']): PartsFigure {
  const short = unit === 'miles' ? 'mi' : 'km'
  const corner: XY = [a * sin(b1), a * cos(b1)]
  const end: XY = [corner[0] + b * sin(b2), corner[1] + b * cos(b2)]
  const north = 0.42 * Math.max(a, b)
  const top = (p: XY): XY => [p[0], p[1] + north]
  const start: XY = [0, 0]
  const points = [start, corner, end, top(start), top(corner)]
  const range = (i: 0 | 1): [number, number] => [Math.min(...points.map((p) => p[i])), Math.max(...points.map((p) => p[i]))]
  const [x, y] = [range(0), range(1)]
  const span = 1.24 * Math.max(x[1] - x[0], y[1] - y[0])
  const around = ([lo, hi]: [number, number]): [number, number] => [(lo + hi - span) / 2, (lo + hi + span) / 2]
  const northLine = (at: XY): PlotItem[] => [
    { kind: 'segment', from: at, to: top(at), color: 'gray', dashed: true },
    { kind: 'text', at: [at[0], at[1] + north + 0.05 * span], text: 'N' },
  ]
  const arc = (at: XY, bearing: number): PlotItem => ({ kind: 'angle', at, fromDeg: 90 - bearing, toDeg: 90, label: `${bearing}°` })
  return {
    kind: 'plot',
    spec: {
      x: around(x),
      y: around(y),
      grid: 'none',
      axes: { x: '', y: '' },
      items: [
        ...northLine(start),
        ...northLine(corner),
        arc(start, b1),
        arc(corner, b2),
        { kind: 'vector', from: start, to: corner, label: `${a} ${short}` },
        { kind: 'vector', from: corner, to: end, color: 'teal', label: `${b} ${short}` },
        { kind: 'segment', from: end, to: start, color: 'coral', dashed: true },
      ],
      ariaLabel: `A map with north at the top. A dashed north line stands at the start and at the turning point, each with an arc that shows the bearing. Two arrows show the legs, ${a} ${unit} and ${b} ${unit}, and a dashed line joins the end to the start.`,
    },
  }
}

// --- a point seen from two places --------------------------------------------------------------------------------

export interface Sighting {
  id: string
  unit: 'miles' | 'kilometers' | 'meters' | 'feet'
  /** The two places with the distance between them: "Two lookout towers, A and B, are 12 miles apart." */
  tells: (distance: string) => string
  /** What is seen, with its article: "the smoke". */
  what: string
  /** Between what the angles are measured from: "the line between the towers". */
  line: string
  apart: readonly [number, number]
}

export const SIGHTINGS: readonly Sighting[] = [
  { id: 'smoke', unit: 'miles', tells: (d) => `Two lookout towers, A and B, are ${d} apart. Both see smoke rising at point C.`, what: 'the smoke', line: 'the line between the towers', apart: [3, 25] },
  { id: 'boat', unit: 'miles', tells: (d) => `Two lighthouses, A and B, stand ${d} apart on a straight coast. Both see a boat at point C.`, what: 'the boat', line: 'the line between the lighthouses', apart: [3, 30] },
  { id: 'river', unit: 'meters', tells: (d) => `You stand at point A on the bank of a river, and a friend stands ${d} away at point B on the same bank. You both look at a tree on the other side, at point C.`, what: 'the tree', line: 'the line between the two of you', apart: [20, 90] },
  { id: 'buoy', unit: 'feet', tells: (d) => `Two swimmers, A and B, sit ${d} apart on the beach. Both see a buoy at point C.`, what: 'the buoy', line: 'the line between the swimmers', apart: [40, 90] },
  { id: 'signal', unit: 'kilometers', tells: (d) => `Two radio stations, A and B, are ${d} apart. Both pick up a signal from point C.`, what: 'the signal', line: 'the line between the stations', apart: [5, 60] },
]

const SHORT = { miles: 'mi', kilometers: 'km', meters: 'm', feet: 'ft' } as const

export function sightingDraft(scene: Sighting, d: number, A: number, B: number, from: 'A' | 'B' = 'A'): PartsDraft {
  const { unit, what } = scene
  const C = 180 - A - B
  // The side from A to C is across from B, and the other way around.
  const [near, across] = from === 'A' ? [A, B] : [B, A]
  const other = from === 'A' ? 'B' : 'A'
  const value = (d * sin(across)) / sin(C)
  const [side, small] = [`${from}C`, other]
  return {
    title: 'A point seen from two places',
    prompt: `${scene.tells(`$${d}$ ${unit}`)} Measured from ${scene.line}, the angle to ${what} is $${A}^\\circ$ at A and $${B}^\\circ$ at B.`,
    figures: [sightingFigure(d, A, B, unit)],
    parts: [
      makePart(
        {
          id: 'a',
          kind: 'exact',
          label: 'Angle at C',
          ask: 'How many degrees is the angle of the triangle at C?',
          answer: String(C),
          unit: '°',
          hint: DEGREES_HINT,
          nudge: 'What do the three angles of any triangle add up to?',
          ruleCard: 'ot-sighting',
          reveal: [`$180^\\circ - ${A}^\\circ - ${B}^\\circ = ${C}^\\circ$`],
          wrongNote: 'Take both angles away from 180°.',
        },
        [],
      ),
      makePart(
        {
          id: 'b',
          label: 'Distance',
          ask: `How far is C from ${from}, in ${unit}? Round to the nearest tenth.`,
          ...rounded(value, TENTH),
          early: [...rough(sin(across)).map((s) => (d * s) / sin(C)), ...rough(sin(C)).map((s) => (d * sin(across)) / s)],
          unit: SHORT[unit],
          nudge: 'You know one side and all three angles. Which angle is across from the side you know, and which one is across from the side you want?',
          ruleCard: 'ot-law-of-sines',
          reveal: [`$\\dfrac{${side}}{\\sin ${small}} = \\dfrac{AB}{\\sin C}$`, `$${side} = \\dfrac{${d}\\sin ${across}^\\circ}{\\sin ${C}^\\circ} \\approx ${tenth(value)}$ ${unit}`],
          wrongNote: 'Pair every side with the angle across from it: the side between the two places goes with the angle at C.',
        },
        [
          { id: 'ot_sines_wrong_pair', ...roundedSlip((d * sin(C)) / sin(across), TENTH), witness: 'You turned the ratio of the sines over. Check which angle is across from the side you know.' },
          { id: 'ot_third_angle_skipped', ...roundedSlip((d * sin(across)) / sin(near), TENTH), witness: `You divided by the sine of the angle at ${from}. That angle is not across from the side you know.` },
          { id: 'trig_radian_mode', ...roundedSlip((d * Math.sin(across)) / Math.sin(C), TENTH), witness: 'That number comes from a calculator in RADIAN mode. The angles are in degrees.' },
        ],
      ),
    ],
    calc: sinesCalc({ g1: A, g2: B, known: String(d), knownAngle: C, askedAngle: across, value }),
    params: { d, A, B, from, scene: scene.id, variant: 'sighting' },
  }
}

/** The triangle to scale, the line between the two places along the bottom. */
function sightingFigure(d: number, A: number, B: number, unit: Sighting['unit']): PartsFigure {
  const b = (d * sin(B)) / sin(A + B)
  return {
    kind: 'geo',
    spec: {
      points: [
        { id: 'A', x: 0, y: 0, labelSide: 'below-left' },
        { id: 'B', x: d, y: 0, labelSide: 'below-right' },
        { id: 'C', x: b * cos(A), y: b * sin(A), labelSide: 'above' },
      ],
      segments: [
        { from: 'A', to: 'B', label: `${d} ${SHORT[unit]}`, labelSide: 'below' },
        { from: 'A', to: 'C' },
        { from: 'B', to: 'C' },
      ],
      angles: [
        { vertex: 'A', from: 'B', to: 'C', label: `${A}°` },
        { vertex: 'B', from: 'A', to: 'C', label: `${B}°` },
      ],
      ariaLabel: `Triangle ABC drawn to scale. Side AB is labelled ${d} ${unit}, the angle at A is marked ${A}°, and the angle at B is marked ${B}°.`,
    },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

function draw(rng: Rng, seed: number): PartsDraft | null {
  if (planOf(seed, { trip: 55, sighting: 45 }) === 'trip') {
    const trip = rng.pick(TRIPS)
    const [a, b] = [rng.int(...trip.legs), rng.int(...trip.legs)]
    const b1 = rng.int(8, 352)
    const change = rng.int(30, 150) * rng.pick([1, -1])
    const b2 = b1 + change
    if (b2 < 8 || b2 > 352 || Math.abs(Math.abs(change) - 90) <= 5 || a === b) return null
    const value = Math.sqrt(a * a + b * b + 2 * a * b * cos(change))
    return edgeDistance(value, 1) < 0.02 ? null : tripDraft(trip, a, b1, b, b2)
  }
  const scene = rng.pick(SIGHTINGS)
  const [d, A, B] = [rng.int(...scene.apart), rng.int(28, 105), rng.int(28, 105)]
  const C = 180 - A - B
  // A point nearly straight ahead or far off to one side makes a needle of a triangle.
  if (C < 25 || Math.abs(A - B) < 4 || Math.abs(C - A) < 4 || Math.abs(C - B) < 4 || [A, B, C].includes(90)) return null
  const from = rng.pick(['A', 'B'] as const)
  const value = (d * sin(from === 'A' ? B : A)) / sin(C)
  return edgeDistance(value, 1) < 0.02 ? null : sightingDraft(scene, d, A, B, from)
}

export const BEARINGS: PartsTemplate = {
  id: 'gap.bearings',
  title: 'Bearings and sightings',
  description: 'Turn a trip on compass bearings, or a point seen from two places, into a triangle, and solve it with the law of cosines or the law of sines.',
  draw,
}
