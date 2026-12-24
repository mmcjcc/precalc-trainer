/** gap.speed: how fast something turns, how fast its edge moves, and that speed in miles per hour. */
import { edgeDistance, makePart, planOf, rounded, roundedSlip } from '@/content/parts/build'
import { fixed, piTimes, reduced, tex } from '@/content/parts/format'
import type { Part, PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { speedCalc, type Chain } from './calc'

export type Length = 'inches' | 'feet' | 'centimeters' | 'meters'
const SHORT: Record<Length, string> = { inches: 'in', feet: 'ft', centimeters: 'cm', meters: 'm' }

export interface SpeedScene {
  id: string
  unit: Length
  /** Radii in that unit; with a diameter given, half of it. */
  radius: readonly [number, number]
  /** Revolutions per minute (tens), or degrees per second. */
  rate: readonly [number, number]
  /** The size and the rate come as finished phrases: "a radius of 14 inches", "300 revolutions per minute". */
  tells: (size: string, rate: string) => string
  /** The point whose speed is asked: "a point on the edge of the tire". */
  point: string
}

/** With the radius given. */
export const BY_RADIUS: readonly SpeedScene[] = [
  { id: 'scooter', unit: 'inches', radius: [3, 6], rate: [150, 600], tells: (s, r) => `The wheel of a scooter has ${s}. It turns at ${r}.`, point: 'a point on the edge of the wheel' },
  { id: 'bike', unit: 'inches', radius: [8, 15], rate: [60, 300], tells: (s, r) => `A bicycle wheel has ${s}. It turns at ${r}.`, point: 'a point on the edge of the wheel' },
  { id: 'car', unit: 'inches', radius: [12, 17], rate: [200, 600], tells: (s, r) => `A car tire has ${s}. It turns at ${r}.`, point: 'a point on the edge of the tire' },
  { id: 'turbine', unit: 'feet', radius: [10, 40], rate: [20, 60], tells: (s, r) => `The tips of a wind turbine’s blades move around a circle with ${s}. The blades turn at ${r}.`, point: 'the tip of a blade' },
  { id: 'ceiling fan', unit: 'inches', radius: [18, 36], rate: [60, 250], tells: (s, r) => `The tips of a ceiling fan’s blades move around a circle with ${s}. The fan turns at ${r}.`, point: 'the tip of a blade' },
  { id: 'pulley', unit: 'inches', radius: [2, 12], rate: [100, 600], tells: (s, r) => `A belt runs over a pulley with ${s}. The pulley turns at ${r}.`, point: 'the belt' },
  { id: 'playground', unit: 'feet', radius: [4, 8], rate: [20, 20], tells: (s, r) => `A playground merry-go-round has ${s}. You push until it turns at ${r}.`, point: 'a child at the edge' },
]

/** With the diameter given, always an even number. */
export const BY_DIAMETER: readonly SpeedScene[] = [
  { id: 'bike', unit: 'inches', radius: [8, 14], rate: [60, 300], tells: (s, r) => `A bicycle wheel has ${s}. It turns at ${r}.`, point: 'a point on the edge of the wheel' },
  { id: 'truck', unit: 'inches', radius: [16, 22], rate: [150, 500], tells: (s, r) => `A truck tire has ${s}. It turns at ${r}.`, point: 'a point on the edge of the tire' },
  { id: 'tractor', unit: 'inches', radius: [24, 36], rate: [40, 150], tells: (s, r) => `The back tire of a tractor has ${s}. It turns at ${r}.`, point: 'a point on the edge of the tire' },
  { id: 'fan', unit: 'inches', radius: [6, 15], rate: [200, 600], tells: (s, r) => `The tips of a fan’s blades move around a circle with ${s}. The fan turns at ${r}.`, point: 'the tip of a blade' },
  { id: 'pulley', unit: 'inches', radius: [2, 12], rate: [100, 600], tells: (s, r) => `A belt runs over a pulley with ${s}. The pulley turns at ${r}.`, point: 'the belt' },
  { id: 'windmill', unit: 'feet', radius: [4, 12], rate: [30, 120], tells: (s, r) => `The tips of a farm windmill’s blades move around a circle with ${s}. The blades turn at ${r}.`, point: 'the tip of a blade' },
]

/** In metric units, with no third part. */
export const METRIC: readonly SpeedScene[] = [
  { id: 'grinder', unit: 'centimeters', radius: [5, 20], rate: [100, 600], tells: (s, r) => `A grinding wheel has ${s}. It turns at ${r}.`, point: 'a point on the edge of the wheel' },
  { id: 'cart', unit: 'centimeters', radius: [6, 25], rate: [50, 400], tells: (s, r) => `The wheel of a cart has ${s}. It turns at ${r}.`, point: 'a point on the edge of the wheel' },
  { id: 'rotor', unit: 'meters', radius: [4, 9], rate: [80, 300], tells: (s, r) => `The tips of a helicopter’s blades move around a circle with ${s}. The blades turn at ${r}.`, point: 'the tip of a blade' },
]

/** Degrees per second, with the distance from the center given. */
export const BY_DEGREES: readonly SpeedScene[] = [
  { id: 'turntable', unit: 'centimeters', radius: [5, 15], rate: [20, 200], tells: (s, r) => `You put a sticker on a turntable, ${s}. The turntable turns at ${r}.`, point: 'the sticker' },
  { id: 'carousel', unit: 'feet', radius: [8, 25], rate: [9, 40], tells: (s, r) => `You sit on a carousel horse, ${s}. The carousel turns at ${r}.`, point: 'your horse' },
  { id: 'wheel ride', unit: 'feet', radius: [20, 40], rate: [3, 15], tells: (s, r) => `A seat on a Ferris wheel is ${s}. The wheel turns at ${r}.`, point: 'the seat' },
  { id: 'crane', unit: 'meters', radius: [6, 30], rate: [2, 6], tells: (s, r) => `A hook hangs from the arm of a crane, ${s} of the turn. The arm swings around at ${r}.`, point: 'the hook' },
  { id: 'sprinkler', unit: 'inches', radius: [4, 12], rate: [45, 200], tells: (s, r) => `The nozzle of a lawn sprinkler sits on an arm, ${s}. The arm turns at ${r}.`, point: 'the nozzle' },
]

/** Degrees per second whose radians are a short fraction of π. */
const DEGREES = [2, 3, 4, 5, 6, 9, 10, 12, 15, 18, 20, 24, 27, 30, 36, 40, 45, 48, 50, 54, 60, 72, 75, 80, 84, 90, 96, 100, 108, 120, 135, 144, 150, 160, 180, 200]

/** One mile in the unit of the radius. */
const MILE: Partial<Record<Length, number>> = { inches: 63360, feet: 5280 }

export type Given = 'radius' | 'diameter'

const milesPerHour = (perMinute: number, unit: Length): number | null => (MILE[unit] ? (perMinute * 60) / MILE[unit] : null)

export function rpmDraft(scene: SpeedScene, given: Given, size: number, rpm: number): PartsDraft {
  const { unit, point } = scene
  const r = given === 'diameter' ? size / 2 : size
  const [angular, linear] = [2 * rpm, 2 * rpm * r]
  const mph = milesPerHour(linear * Math.PI, unit)
  const mile = MILE[unit]
  const perMinute = `${unit} per minute`
  const parts: Part[] = [
    makePart(
      {
        id: 'a',
        kind: 'exact',
        label: 'Angular speed',
        ask: 'Find the angular speed in radians per minute. Leave $\\pi$ in your answer.',
        answer: piTimes(angular),
        unit: 'rad/min',
        hint: PI_HINT,
        nudge: 'How many radians does it turn through in one revolution?',
        ruleCard: 'am-speed',
        reveal: [`$${rpm} \\cdot 2\\pi = ${tex(piTimes(angular))}$ radians per minute`],
        wrongNote: 'Multiply the revolutions in one minute by the radians in one revolution.',
      },
      [
        { id: 'gap_rev_not_converted', answer: String(rpm), given: true, witness: 'That is the number of revolutions. The question asks for radians.' },
        { id: 'gap_rev_half_turn', answer: piTimes(rpm), witness: 'You counted π radians for each revolution. That is only half of a full turn.' },
      ],
    ),
    makePart(
      {
        id: 'b',
        kind: 'exact',
        label: 'Linear speed',
        ask: `How fast does ${point} move, in ${perMinute}? Leave $\\pi$ in your answer.`,
        answer: piTimes(linear),
        unit: `${SHORT[unit]}/min`,
        hint: PI_HINT,
        nudge: 'You know how many radians it turns through in a minute. How long is the path for each radian?',
        ruleCard: 'am-speed',
        reveal: [...(given === 'diameter' ? [`The radius is $${size} \\div 2 = ${r}$ ${unit}.`] : []), `$v = r\\omega = ${r} \\cdot ${tex(piTimes(angular))} = ${tex(piTimes(linear))}$ ${perMinute}`],
        wrongNote: 'Multiply the angular speed in radians by the distance from the center to the edge.',
      },
      [
        given === 'diameter' && { id: 'geo_circle_diameter_as_radius', answer: piTimes(2 * linear), witness: 'You multiplied by the diameter. The distance from the center to the edge is only half of it.' },
        { id: 'gap_rev_not_converted', answer: String(rpm * r), witness: 'You multiplied by the revolutions. The formula needs the angular speed in radians.' },
        { id: 'gap_rev_half_turn', answer: piTimes(rpm * r), witness: 'That is half as far as it goes. Each revolution is a full circle, not half of one.' },
      ],
    ),
  ]
  if (mph !== null) {
    const feet = unit === 'inches' ? ' \\cdot \\dfrac{1 \\text{ ft}}{12 \\text{ in}}' : ''
    parts.push(
      makePart(
        {
          id: 'c',
          label: 'Miles per hour',
          ask: 'How fast is that in miles per hour? Round to the nearest tenth.',
          ...rounded(mph, { places: 1 }),
          // 3.14 or 22/7 for π.
          early: [(mph / Math.PI) * 3.14, (mph / Math.PI) * (22 / 7)],
          unit: 'mi/h',
          nudge: `You have ${perMinute}. Change the ${unit} into miles and the minutes into hours, one fraction at a time.`,
          ruleCard: 'am-units',
          reveal: [`$\\dfrac{${tex(piTimes(linear))} \\text{ ${SHORT[unit]}}}{1 \\text{ min}} \\cdot \\dfrac{60 \\text{ min}}{1 \\text{ h}}${feet} \\cdot \\dfrac{1 \\text{ mi}}{5280 \\text{ ft}} \\approx ${fixed(mph, 1)}$ miles per hour`],
          wrongNote: 'Write every change of units as a fraction, and check that each unit you want to lose stands once on top and once on the bottom.',
        },
        [mph >= 3 && { id: 'gap_minutes_not_hours', ...roundedSlip(mph / 60, { places: 1 }), witness: 'That is the distance in miles for one minute. In an hour it goes much farther.' }],
      ),
    )
  }
  const chains: Chain[] = [
    { title: 'The angular speed', keys: `${rpm} × 2 × π`, value: angular * Math.PI },
    { title: 'The linear speed', keys: `${r} × ${rpm} × 2 × π`, value: linear * Math.PI },
    ...(mph === null ? [] : [{ title: 'Miles per hour', keys: `${r} × ${rpm} × 2 × π × 60${unit === 'inches' ? ' ÷ 12' : ''} ÷ 5280`, value: mph }]),
  ]
  return {
    title: 'Angular and linear speed',
    prompt: scene.tells(`a ${given} of $${size}$ ${unit}`, `$${rpm}$ revolutions per minute`),
    ...(mile ? { givens: [unit === 'inches' ? '$12$ inches $= 1$ foot, and $5280$ feet $= 1$ mile.' : '$5280$ feet $= 1$ mile.'] } : {}),
    figures: [circle(given, `${size} ${SHORT[unit]}`)],
    parts,
    calc: speedCalc(chains),
    params: { size, rpm, scene: scene.id, variant: `${given}, ${mph === null ? 'metric' : 'to miles per hour'}` },
  }
}

export function degreesDraft(scene: SpeedScene, r: number, deg: number): PartsDraft {
  const { unit, point } = scene
  const angular = piTimes(deg, 180)
  const linear = piTimes(r * deg, 180)
  const perSecond = `${unit} per second`
  return {
    title: 'Angular and linear speed',
    prompt: scene.tells(`$${r}$ ${unit} from the center`, `$${deg}^\\circ$ per second`),
    figures: [circle('radius', `${r} ${SHORT[unit]}`)],
    parts: [
      makePart(
        {
          id: 'a',
          kind: 'exact',
          label: 'Angular speed',
          ask: 'Find the angular speed in radians per second. Leave $\\pi$ in your answer.',
          answer: angular,
          unit: 'rad/s',
          hint: PI_HINT,
          nudge: 'A half turn is 180°. How many radians is that?',
          ruleCard: 'am-speed',
          reveal: [`$${deg} \\cdot \\dfrac{\\pi}{180} = ${tex(angular)}$ radians per second`],
          wrongNote: 'Multiply the degrees by π over 180, then simplify the fraction.',
        },
        [{ id: 'trig_arc_degrees', answer: String(deg), given: true, witness: 'That is the number of degrees. The question asks for radians.' }],
      ),
      makePart(
        {
          id: 'b',
          kind: 'exact',
          label: 'Linear speed',
          ask: `How fast does ${point} move, in ${perSecond}? Leave $\\pi$ in your answer.`,
          answer: linear,
          unit: `${SHORT[unit]}/s`,
          hint: PI_HINT,
          nudge: 'You know how many radians it turns through in a second. How long is the path for each radian?',
          ruleCard: 'am-speed',
          reveal: [`$v = r\\omega = ${r} \\cdot ${tex(angular)} = ${tex(linear)}$ ${perSecond}`],
          wrongNote: 'Multiply the angular speed in radians by the distance from the center.',
        },
        [{ id: 'trig_arc_degrees', answer: String(r * deg), witness: 'You multiplied by the degrees. The formula needs the angular speed in radians.' }],
      ),
    ],
    calc: speedCalc([
      { title: 'The angular speed', keys: `${deg} ÷ 180 × π`, value: (deg * Math.PI) / 180 },
      { title: 'The linear speed', keys: `${r} × ${deg} ÷ 180 × π`, value: (r * deg * Math.PI) / 180 },
    ]),
    params: { r, deg, scene: scene.id, variant: 'degrees per second' },
  }
}

const PI_HINT = 'Type a multiple of π, like 43π. The word pi is fine too, and so is a fraction in front of it.'

/** The circle the point goes around, with the length the problem gives. */
function circle(given: Given, label: string): PartsFigure {
  const across = given === 'diameter'
  return {
    kind: 'geo',
    spec: {
      points: [
        { id: 'O', x: 0, y: 0, label: '' },
        { id: 'P', x: 10, y: 0, label: '' },
        ...(across ? [{ id: 'Q', x: -10, y: 0, label: '' }] : []),
      ],
      circles: [{ center: 'O', r: 10 }],
      segments: [{ from: across ? 'Q' : 'O', to: 'P', label, labelSide: 'above' }],
      ariaLabel: across ? `A circle with a line straight across it through the center, labelled ${label}.` : `A circle with a line from its center to its edge, labelled ${label}.`,
    },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { radius: 36, diameter: 24, metric: 15, degrees: 25 })
  if (plan === 'degrees') {
    const scene = rng.pick(BY_DEGREES)
    const deg = rng.pick(DEGREES.filter((d) => d >= scene.rate[0] && d <= scene.rate[1]))
    const r = rng.int(...scene.radius)
    // Twelfths and smaller come out as fractions of π she can still read.
    return reduced(r * deg, 180)[1] <= 12 ? degreesDraft(scene, r, deg) : null
  }
  const given: Given = plan === 'radius' ? 'radius' : plan === 'diameter' ? 'diameter' : rng.pick(['radius', 'radius', 'diameter'] as const)
  const scene = rng.pick(plan === 'radius' ? BY_RADIUS : plan === 'diameter' ? BY_DIAMETER : METRIC)
  const r = rng.int(...scene.radius)
  const rpm = 10 * rng.int(scene.rate[0] / 10, scene.rate[1] / 10)
  const mph = milesPerHour(2 * Math.PI * r * rpm, scene.unit)
  if (mph !== null && (mph < 3 || mph > 150 || edgeDistance(mph, 1) < 0.02)) return null
  return rpmDraft(scene, given, given === 'diameter' ? 2 * r : r, rpm)
}

export const SPEED: PartsTemplate = {
  id: 'gap.speed',
  title: 'Angular and linear speed',
  description: 'Turn revolutions or degrees into radians, find how fast the edge of a wheel moves, and change that speed into miles per hour.',
  draw,
}
