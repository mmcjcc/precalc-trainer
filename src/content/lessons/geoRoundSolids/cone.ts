/** grs.cone: slant height, areas and volume of a cone, and back from its volume or its lateral area. */
import { planOf } from '@/content/parts/build'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { halved, NO_PI, pick, wrongRadius, type Ask } from './cylinder'
import { coneFigure } from './figures'
import { area, cubic, len, LENGTH_HINT, mark, pi, PI_HINT, piLength, root, rootOf, settle, shown, solidPart, square, tell, thingFor, typed, UNITS, volume, type Length, type Telling, type Thing, type Unit } from './write'

export interface ConeProblem extends Telling {
  r: number
  h: number
  unit: Unit
  across?: boolean
}

/** Radius, height, slant height: the right triangles with whole sides that fit, either leg as the radius. */
export const TRIPLES: readonly (readonly [number, number, number])[] = Array.from({ length: 12 }, (_, i) => i + 1).flatMap((r) =>
  Array.from({ length: 30 }, (_, i) => i + 1).flatMap((h) => {
    const s = Math.sqrt(r * r + h * h)
    return Number.isInteger(s) && s <= 30 ? [[r, h, s] as const] : []
  }),
)

const slantOf = (r: number, h: number): Length => rootOf(r * r + h * h)
const asExact = (l: Length) => root(l.rad, l.n)

const WHOLE_WIDTH = 'That is what comes out when the whole diameter is a side of the triangle. The triangle reaches only from the center to the rim.'

/** The slant height from the radius and the height. */
export function slantPart(id: string, { r, h, unit, across }: ConeProblem): Part {
  const sum = r * r + h * h
  const s = slantOf(r, h)
  return solidPart(
    {
      id,
      label: 'Slant height',
      ask: 'Find the slant height.',
      kind: 'exact',
      answer: typed(asExact(s)),
      unit,
      hint: LENGTH_HINT,
      nudge: 'Look for the right triangle inside the cone. Which of its three sides is the slant height?',
      ruleCard: 'grs-cone-slant',
      reveal: [
        ...halved(r, across),
        `Square the two legs and add: $${r}^2 + ${h}^2 = ${r * r} + ${h * h} = ${sum}$`,
        s.rad === 1 ? `Take the root: $\\sqrt{${sum}} = ${s.n}$` : s.n === 1 ? `The slant height is $\\sqrt{${sum}}$, which cannot be simplified.` : `Take the root and simplify: $\\sqrt{${sum}} = ${shown(asExact(s))}$`,
      ],
      wrongNote: 'The radius, the height and the slant height make a right triangle. Decide which one is the hypotenuse.',
    },
    [
      pick('trig_pythag_subtracted', root(Math.abs(h * h - r * r)), 'You subtracted the squares. The radius and the height meet at the right angle, so both of them are legs.'),
      pick('trig_side_not_rooted', { n: sum }, 'You stopped at the square of the slant height. One step is missing.'),
      pick('grs_lengths_added', { n: r + h }, 'You added the radius and the height. In a right triangle it is the squares that add up.'),
      pick('grs_diameter_for_leg', root(4 * r * r + h * h), WHOLE_WIDTH),
    ],
  )
}

/** The height from the radius and the slant height. */
function heightPart(id: string, { r, h, unit, across }: ConeProblem): Part {
  const s = Math.sqrt(r * r + h * h)
  const fromDiameter = s * s - 4 * r * r
  return solidPart(
    {
      id,
      label: 'Height',
      ask: 'Find the height.',
      kind: 'exact',
      answer: String(h),
      unit,
      hint: LENGTH_HINT,
      nudge: 'Look for the right triangle inside the cone. Which of its sides do you know, and which one is the longest?',
      ruleCard: 'grs-cone-slant',
      reveal: [...halved(r, across), `Hypotenuse squared minus leg squared: $${s}^2 - ${r}^2 = ${s * s} - ${r * r} = ${h * h}$`, `Take the root: $\\sqrt{${h * h}} = ${h}$`],
      wrongNote: 'The slant height is the longest side of the right triangle inside the cone, and the height is one of the other two.',
    },
    [
      pick('trig_pythag_added', root(s * s + r * r), 'You added the squares. The slant height is the hypotenuse, so the height has to come out shorter than it.'),
      pick('trig_side_not_rooted', { n: h * h }, 'You stopped at the square of the height. One step is missing.'),
      pick('grs_lengths_added', { n: s - r }, 'You subtracted the lengths themselves. In a right triangle you work with their squares.'),
      fromDiameter > 0 && pick('grs_diameter_for_leg', root(fromDiameter), WHOLE_WIDTH),
    ],
  )
}

function lateralPart(id: string, { r, h, unit, across }: ConeProblem): Part {
  const s = slantOf(r, h)
  return solidPart(
    {
      id,
      label: 'Lateral area',
      ask: 'Find the lateral area in terms of π.',
      kind: 'exact',
      answer: typed(piLength(r, s)),
      unit: square(unit),
      hint: s.rad === 1 ? PI_HINT : ROOT_HINT,
      nudge: 'Which length runs along the curved side, from the rim up to the point?',
      ruleCard: 'grs-cone-areas',
      reveal: [`π times the radius times the slant height: $\\pi \\cdot ${r} \\cdot ${shown(asExact(s))} = ${shown(piLength(r, s))}$`],
      wrongNote: 'The formula has three factors: π, the radius, and the length that runs along the side.',
    },
    [
      pick('grs_height_for_slant', pi(r * h), 'You multiplied by the height, which runs through the inside of the cone.'),
      // π times the diameter is 2π times the radius, so this value has two stories. Say what it is.
      across
        ? pick('geo_circle_diameter_as_radius', piLength(2 * r, s), 'You have π times the diameter times the slant height. The formula takes the radius.')
        : pick('grs_cone_lateral_doubled', piLength(2 * r, s), 'You have 2π times the radius times the slant height. The 2π is right for the side of a cylinder, not for a cone.'),
      pick('grs_area_volume_swapped', pi(r * r * h, 3), 'You have a third of the base area times the height. That fills the cone; the question is about its side.'),
      { ...NO_PI, answer: typed(root(s.rad, r * s.n)) },
    ],
  )
}

function totalPart(id: string, { r, h, unit, across }: ConeProblem, lateralGiven = false): Part {
  const s = Math.sqrt(r * r + h * h)
  return totalFrom(id, r, s, unit, h, across, lateralGiven)
}

/** The total area from the radius and a whole slant height; `h` only for the slip that uses it. */
function totalFrom(id: string, r: number, s: number, unit: Unit, h?: number, across?: boolean, lateralGiven = false): Part {
  const [side, base] = [r * s, r * r]
  return solidPart(
    {
      id,
      label: 'Total area',
      ask: 'Find the total area in terms of π.',
      kind: 'exact',
      answer: typed(pi(side + base)),
      unit: square(unit),
      hint: PI_HINT,
      nudge: 'Think of everything you would paint: the curved side, and which flat piece?',
      ruleCard: 'grs-cone-areas',
      reveal: [`Side: $\\pi \\cdot ${r} \\cdot ${s} = ${shown(pi(side))}$`, `Circle at the bottom: $\\pi \\cdot ${r}^2 = ${shown(pi(base))}$`, `Together: $${shown(pi(side))} + ${shown(pi(base))} = ${shown(pi(side + base))}$`],
      wrongNote: 'Add up the pieces one at a time: the curved side, and then what is flat.',
    },
    [
      { ...pick('grs_bases_left_off', pi(side), 'You have the curved side and nothing else. The flat circle belongs to the total area too.'), ...(lateralGiven ? { given: true as const } : {}) },
      pick('grs_cone_two_bases', pi(side + 2 * base), 'You added the area of two circles to the side. Count the flat ends of a cone.'),
      h !== undefined && pick('grs_height_for_slant', pi(r * h + base), 'For the side you multiplied by the height, which runs through the inside of the cone.'),
      pick('geo_circle_radius_not_squared', pi(side + r), 'In the area of the circle you did not square the radius.'),
      across === true && wrongRadius(pi(2 * side + 4 * base)),
      h !== undefined && pick('grs_area_volume_swapped', pi(base * h, 3), 'You have a third of the base area times the height. That fills the cone; the question is about its surface.'),
      { ...NO_PI, answer: String(side + base) },
    ],
  )
}

function volumePart(id: string, { r, h, unit, across }: ConeProblem): Part {
  const [s, base] = [slantOf(r, h), r * r]
  return solidPart(
    {
      id,
      label: 'Volume',
      ask: 'Find the volume in terms of π.',
      kind: 'exact',
      answer: typed(pi(base * h, 3)),
      unit: cubic(unit),
      hint: PI_HINT,
      nudge: 'Picture the cylinder that the cone just fits into. How much of it does the cone fill?',
      ruleCard: 'grs-cone-volume',
      reveal: [`Area of the base: $\\pi \\cdot ${r}^2 = ${shown(pi(base))}$`, `A third of the base times the height: $\\frac{1}{3} \\cdot ${shown(pi(base))} \\cdot ${h} = ${shown(pi(base * h, 3))}$`],
      wrongNote: 'Three things go into the volume: the area of the base, the height, and the fraction that every cone has.',
    },
    [
      pick('grs_cone_not_third', pi(base * h), 'You multiplied the base area by the height and stopped. That fills the cylinder around the cone.'),
      pick('grs_slant_for_height', piLength(base, s, 3), 'You used the slant height. It leans, so it is not how tall the cone is.'),
      pick('geo_circle_radius_not_squared', pi(r * h, 3), 'You did not square the radius. The area of the base takes the radius squared.'),
      wrongRadius(pi(4 * base * h, 3)),
      across !== true && s.rad === 1 && pick('grs_area_volume_swapped', pi(r * s.n), 'You have π times the radius times the slant height, which is the area of the side. The question asks what fits inside.'),
      { ...NO_PI, answer: typed({ n: base * h, d: 3 }) },
    ],
  )
}

export const ROOT_HINT = 'Type a number times π. A root may stay in it, as in 43π√11.'

const MAKE = { lateral: lateralPart, total: totalPart, volume: volumePart }

/** The radius (or the diameter) with the height or the slant height: the missing length first, then what is asked. */
export function coneDraft(p: ConeProblem, given: 'height' | 'slant', asks: readonly Ask[]): PartsDraft {
  const { r, h, unit, across } = p
  const s = Math.sqrt(r * r + h * h)
  const wide = across ? 2 * r : r
  return {
    title: 'Measuring a cone',
    prompt: tell('cone', [across ? 'diameter' : 'radius', len(wide, unit)], given === 'height' ? ['height', len(h, unit)] : ['slant height', len(s, unit)], p),
    figures: [coneFigure(r, h, { wide: mark(wide, unit), diameter: across, ...(given === 'height' ? { tall: mark(h, unit) } : { slant: mark(s, unit) }) })],
    parts: settle([given === 'height' ? slantPart('a', p) : heightPart('a', p), ...asks.map((ask, i) => MAKE[ask]('bcd'[i]!, p))]),
    params: { variant: given, r, h, unit, across: across === true },
  }
}

const backward = 'Going backward from an area or a volume, write the formula first and put in everything you know.'

/** The volume and the radius: the height, then the slant height. */
export function heightFromVolumeDraft(p: ConeProblem): PartsDraft {
  const { r, h, unit } = p
  const base = r * r
  const v = pi(base * h, 3)
  return {
    title: 'Cone: back to the height',
    prompt: tell('cone', ['volume', volume(v, unit)], ['radius', len(r, unit)], p),
    figures: [coneFigure(r, h, { wide: mark(r, unit) })],
    parts: settle([
      solidPart(
        {
          id: 'a',
          label: 'Height',
          ask: 'Find the height.',
          kind: 'exact',
          answer: String(h),
          unit,
          hint: LENGTH_HINT,
          nudge: 'The formula for the volume has a third in it. How do you undo a third?',
          ruleCard: 'grs-cone-volume',
          reveal: [`Undo the third: $3 \\cdot ${shown(v)} = ${shown(pi(base * h))}$`, `Divide by the area of the base: $\\frac{${shown(pi(base * h))}}{${shown(pi(base))}} = ${h}$`],
          wrongNote: backward,
        },
        [
          pick('grs_cone_not_third', { n: h, d: 3 }, 'You divided the volume by the area of the base, as you would for a cylinder. The third of the cone is still in there.'),
          pick('grs_cone_not_third', { n: h, d: 9 }, 'You divided by three. The formula takes a third already, so going back you have to undo it.'),
          pick('geo_circle_radius_not_squared', { n: h * r }, 'You divided by π times the radius. The area of the base takes the radius squared.'),
        ],
      ),
      slantPart('b', p),
    ]),
    params: { variant: 'heightFromVolume', r, h, unit },
  }
}

/** The lateral area and the slant height `s`: the radius, then the total area. */
export function radiusFromLateralDraft(r: number, s: number, unit: Unit, telling: Telling): PartsDraft {
  return {
    title: 'Cone: back to the radius',
    prompt: tell('cone', ['lateral area', area(pi(r * s), unit)], ['slant height', len(s, unit)], telling),
    figures: [coneFigure(r, Math.sqrt(s * s - r * r), { slant: mark(s, unit) })],
    parts: settle([
      solidPart(
        {
          id: 'a',
          label: 'Radius',
          ask: 'Find the radius.',
          kind: 'exact',
          answer: String(r),
          unit,
          hint: LENGTH_HINT,
          nudge: 'The lateral area is a product of three things, and you know two of them.',
          ruleCard: 'grs-cone-areas',
          reveal: [`$\\frac{${shown(pi(r * s))}}{\\pi \\cdot ${s}} = ${r}$`],
          wrongNote: backward,
        },
        [
          pick('grs_cone_lateral_doubled', { n: r, d: 2 }, 'You divided by 2π times the slant height. The 2π belongs to the side of a cylinder.'),
          pick('geo_circle_diameter_as_radius', { n: 2 * r }, 'You gave the distance all the way across. The question asks for the radius.'),
        ],
      ),
      totalFrom('b', r, s, unit, undefined, false, true),
    ]),
    params: { variant: 'radiusFromLateral', r, s, unit },
  }
}

/** Radius and height of cones whose slant height is a radical and whose volume is a whole number of π. */
const ROOTED: readonly (readonly [number, number])[] = Array.from({ length: 10 }, (_, i) => i + 3).flatMap((r) =>
  Array.from({ length: 13 },(_, i) => i + 2).flatMap((h) => {
    const s = rootOf(r * r + h * h)
    return h !== r && s.rad > 1 && s.rad < 150 && (r * r * h) % 3 === 0 ? [[r, h] as const] : []
  }),
)

const ASKS: readonly (readonly Ask[])[] = [['lateral', 'total', 'volume'], ['lateral', 'total'], ['lateral', 'volume'], ['total', 'volume']]

const THINGS: readonly Thing[] = [
  { name: 'candle', r: [2, 8], tall: 35, slim: [1, 6] },
  { name: 'piece of chocolate', r: [1, 5], tall: 8 },
  { name: 'wooden game piece', r: [1, 5], tall: 13, slim: [1.3, 6] },
  { name: 'paper party hat', r: [5, 13], tall: 36, slim: [1.5, 4] },
  // Loose sand and gravel slide down when a pile gets steeper than this.
  { name: 'pile of sand', r: [90, 1300], slim: [0.2, 0.75] },
  { name: 'pile of gravel', r: [90, 1300], slim: [0.2, 0.75] },
  { name: 'stone monument', r: [90, 600], slim: [1.2, 5] },
]

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { height: 35, slant: 25, heightFromVolume: 20, radiusFromLateral: 20 })
  const unit = rng.pick(UNITS)
  const telling = (r: number, h: number): Telling => ({ say: rng.int(0, 4), thing: thingFor(rng, THINGS, r, h, unit) })
  if (plan === 'radiusFromLateral') {
    const r = rng.int(3, 12)
    const s = rng.int(r + 1, 20)
    return radiusFromLateralDraft(r, s, unit, telling(r, Math.sqrt(s * s - r * r)))
  }
  if (plan === 'heightFromVolume') {
    const [r, h] = rng.pick(ROOTED.concat(TRIPLES.map(([a, b]) => [a, b] as const)))
    return heightFromVolumeDraft({ r, h, unit, ...telling(r, h) })
  }
  const across = rng.chance(0.4)
  if (plan === 'height' && rng.chance(0.3)) {
    const [r, h] = rng.pick(ROOTED)
    return coneDraft({ r, h, unit, across, ...telling(r, h) }, plan, ['lateral', 'volume'])
  }
  const [r, h, s] = rng.pick(TRIPLES)
  const asks = rng.pick(ASKS)
  // The one cone whose total area and volume are the same number.
  if (asks.includes('total') && asks.includes('volume') && 3 * (s + r) === r * h) return null
  return coneDraft({ r, h, unit, across, ...telling(r, h) }, plan, asks)
}

export const CONE: PartsTemplate = {
  id: 'grs.cone',
  title: 'Cones',
  description: 'Slant height, lateral area, total area and volume of a cone, and back to its height or radius.',
  draw,
}
