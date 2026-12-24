/** grs.cylinder: lateral area, total area and volume of a cylinder, and back from one of them to a length. */
import { planOf } from '@/content/parts/build'
import type { Part, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { cylinderFigure } from './figures'
import { area, cubic, len, LENGTH_HINT, mark, pi, PI_HINT, root, settle, shown, solidPart, square, tell, thingFor, typed, UNITS, volume, type Exact, type Telling, type Thing, type Unit } from './write'

export type Ask = 'lateral' | 'total' | 'volume'

export interface CylinderProblem extends Telling {
  r: number
  h: number
  unit: Unit
  /** The problem gives the diameter. */
  across?: boolean
}

export const NO_PI: Omit<PartTrap, 'answer'> = { id: 'geo_pi_left_off', witness: 'You left out the π. “In terms of π” means that the π stays in the answer.' }
export const pick = (id: string, answer: Exact, witness: string): PartTrap => ({ id: id as PartTrap['id'], answer: typed(answer), witness })
export const wrongRadius = (answer: Exact): PartTrap => pick('geo_circle_diameter_as_radius', answer, 'That is what comes out when the diameter goes in where the formula takes the radius.')

/** "For the radius, take half of the diameter": the first worked line when the diameter is given. */
export const halved = (r: number, across: boolean | undefined): string[] => (across ? [`The radius is half of the diameter: $${2 * r} \\div 2 = ${r}$.`] : [])

export function lateralPart(id: string, { r, h, unit, across }: CylinderProblem): Part {
  return solidPart(
    {
      id,
      label: 'Lateral area',
      ask: 'Find the lateral area in terms of π.',
      kind: 'exact',
      answer: typed(pi(2 * r * h)),
      unit: square(unit),
      hint: PI_HINT,
      nudge: 'Unroll the curved side into a rectangle. One side of it is the height. Which length on the base is the other?',
      ruleCard: 'grs-cylinder-lateral',
      reveal: [...halved(r, across), `Distance around the base: $2\\pi \\cdot ${r} = ${shown(pi(2 * r))}$`, `Times the height: $${shown(pi(2 * r))} \\cdot ${h} = ${shown(pi(2 * r * h))}$`],
      wrongNote: 'The side unrolls into a rectangle. Work out the distance around the base first, and then multiply by the height.',
    },
    [
      pick('geo_circle_radius_as_diameter', pi(r * h), 'You have π times the radius times the height. The distance around the base is π times the diameter.'),
      wrongRadius(pi(4 * r * h)),
      pick('grs_area_volume_swapped', pi(r * r * h), 'You multiplied the area of the base by the height. That fills the cylinder; the question is about its side.'),
      { ...NO_PI, answer: String(2 * r * h) },
    ],
  )
}

/** `fill` is false where the volume stands in the prompt: nobody would give it back as the area. */
export function totalPart(id: string, { r, h, unit, across }: CylinderProblem, fill = true): Part {
  const [side, base] = [2 * r * h, r * r]
  return solidPart(
    {
      id,
      label: 'Total area',
      ask: 'Find the total area in terms of π.',
      kind: 'exact',
      answer: typed(pi(side + 2 * base)),
      unit: square(unit),
      hint: PI_HINT,
      nudge: 'Think of everything you would paint: the curved side, and which flat pieces?',
      ruleCard: 'grs-cylinder-total',
      reveal: [
        ...(id === 'a' ? halved(r, across) : []),
        `Side: $2\\pi \\cdot ${r} \\cdot ${h} = ${shown(pi(side))}$`,
        `Both circles: $2 \\cdot \\pi \\cdot ${r}^2 = ${shown(pi(2 * base))}$`,
        `Together: $${shown(pi(side))} + ${shown(pi(2 * base))} = ${shown(pi(side + 2 * base))}$`,
      ],
      wrongNote: 'Add up the pieces one at a time: the curved side, the bottom, the top.',
    },
    [
      pick('grs_bases_left_off', pi(side), 'You have the curved side and nothing else. The flat circles belong to the total area too.'),
      pick('grs_cylinder_one_base', pi(side + base), 'You added the side and one circle. Count the flat ends of the cylinder again.'),
      pick('geo_circle_radius_not_squared', pi(side + 2 * r), 'In the area of the circles you did not square the radius.'),
      wrongRadius(pi(4 * r * h + 8 * base)),
      pick('geo_circle_radius_as_diameter', pi(r * h + 2 * base), 'For the side you used π times the radius. The distance around the base is π times the diameter.'),
      fill && pick('grs_area_volume_swapped', pi(base * h), 'You multiplied the area of the base by the height. That fills the cylinder; the question is about its surface.'),
      { ...NO_PI, answer: String(side + 2 * base) },
    ],
  )
}

/** `side` is false where the lateral area stands in the prompt: nobody would give it back as the volume. */
export function volumePart(id: string, { r, h, unit, across }: CylinderProblem, side = true): Part {
  const base = r * r
  return solidPart(
    {
      id,
      label: 'Volume',
      ask: 'Find the volume in terms of π.',
      kind: 'exact',
      answer: typed(pi(base * h)),
      unit: cubic(unit),
      hint: PI_HINT,
      nudge: 'Start with the area of the circle at the bottom. How many layers of it are stacked up?',
      ruleCard: 'grs-cylinder-volume',
      reveal: [...(id === 'a' ? halved(r, across) : []), `Area of the base: $\\pi \\cdot ${r}^2 = ${shown(pi(base))}$`, `Times the height: $${shown(pi(base))} \\cdot ${h} = ${shown(pi(base * h))}$`],
      wrongNote: 'Find the area of the circle at the bottom first, and then multiply it by the height.',
    },
    [
      pick('geo_circle_radius_not_squared', pi(r * h), 'You multiplied π by the radius and the height. The area of the base takes the radius squared.'),
      side && pick('grs_area_volume_swapped', pi(2 * r * h), 'You have 2π times the radius times the height, which is the area of the side. A volume takes the radius squared, and squaring is not doubling.'),
      pick('grs_cylinder_third', pi(base * h, 3), 'You took a third of the base area times the height.'),
      wrongRadius(pi(4 * base * h)),
      { ...NO_PI, answer: String(base * h) },
    ],
  )
}

/** Forwards: the radius or the diameter, and the height. */
export function cylinderDraft(p: CylinderProblem, asks: readonly Ask[]): PartsDraft {
  const { r, h, unit, across } = p
  const make = { lateral: lateralPart, total: totalPart, volume: volumePart }
  return {
    title: 'Measuring a cylinder',
    prompt: tell('cylinder', [across ? 'diameter' : 'radius', len(across ? 2 * r : r, unit)], ['height', len(h, unit)], p),
    figures: [cylinderFigure(r, h, { wide: mark(across ? 2 * r : r, unit), diameter: across, tall: mark(h, unit) })],
    parts: settle(asks.map((ask, i) => make[ask]('abc'[i]!, p))),
    params: { variant: 'forward', r, h, unit, across: across === true },
  }
}

const backward = 'Going backward from an area or a volume, write the formula first and put in everything you know.'

/** The lateral area and the radius: the height, then the volume. */
export function heightFromLateralDraft(p: CylinderProblem): PartsDraft {
  const { r, h, unit } = p
  const lateral = 2 * r * h
  return {
    title: 'Cylinder: back to the height',
    prompt: tell('cylinder', ['lateral area', area(pi(lateral), unit)], ['radius', len(r, unit)], p),
    figures: [cylinderFigure(r, h, { wide: mark(r, unit) })],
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
          nudge: 'The unrolled side is a rectangle. You know its area, and you can work out one of its sides from the radius.',
          ruleCard: 'grs-cylinder-lateral',
          reveal: [`Distance around the base: $2\\pi \\cdot ${r} = ${shown(pi(2 * r))}$`, `Height: $\\frac{${shown(pi(lateral))}}{${shown(pi(2 * r))}} = ${h}$`],
          wrongNote: backward,
        },
        [
          pick('geo_circle_radius_as_diameter', { n: 2 * h }, 'You divided by π times the radius. The distance around the base is π times the diameter.'),
          pick('grs_area_volume_swapped', { n: 2 * h, d: r }, 'You divided by the area of the base. That is the way back from a volume, and you started from the area of the side.'),
        ],
      ),
      volumePart('b', p, false),
    ]),
    params: { variant: 'heightFromLateral', r, h, unit },
  }
}

/** The total area and the radius: the height. */
export function heightFromTotalDraft(p: CylinderProblem): PartsDraft {
  const { r, h, unit } = p
  const base = r * r
  const side = 2 * r * h
  return {
    title: 'Cylinder: back to the height',
    prompt: tell('cylinder', ['total area', area(pi(side + 2 * base), unit)], ['radius', len(r, unit)], p),
    figures: [cylinderFigure(r, h, { wide: mark(r, unit) })],
    parts: [
      solidPart(
        {
          id: 'a',
          label: 'Height',
          ask: 'Find the height.',
          kind: 'exact',
          answer: String(h),
          unit,
          hint: LENGTH_HINT,
          nudge: 'The total area is made of the curved side and the flat circles. Which of these can you work out from the radius alone?',
          ruleCard: 'grs-cylinder-total',
          reveal: [
            `Both circles: $2 \\cdot \\pi \\cdot ${r}^2 = ${shown(pi(2 * base))}$`,
            `What is left is the side: $${shown(pi(side + 2 * base))} - ${shown(pi(2 * base))} = ${shown(pi(side))}$`,
            `Divide by the distance around the base: $\\frac{${shown(pi(side))}}{${shown(pi(2 * r))}} = ${h}$`,
          ],
          wrongNote: backward,
        },
        [
          pick('grs_bases_left_off', { n: h + r }, 'You divided the whole total area by the distance around the base. The flat circles are still in that number.'),
          pick('grs_cylinder_one_base', { n: 2 * h + r, d: 2 }, 'You took away one circle before you divided. Count the flat ends of the cylinder again.'),
          pick('geo_circle_radius_as_diameter', { n: 2 * h }, 'You divided the side by π times the radius. The distance around the base is π times the diameter.'),
        ],
      ),
    ],
    params: { variant: 'heightFromTotal', r, h, unit },
  }
}

/** The volume and the height: the radius, then the total area. */
export function radiusFromVolumeDraft(p: CylinderProblem): PartsDraft {
  const { r, h, unit } = p
  const v = pi(r * r * h)
  return {
    title: 'Cylinder: back to the radius',
    prompt: tell('cylinder', ['volume', volume(v, unit)], ['height', len(h, unit)], p),
    figures: [cylinderFigure(r, h, { tall: mark(h, unit) })],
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
          nudge: 'Divide the volume by everything in the formula except the radius. What is left, and is it the radius yet?',
          ruleCard: 'grs-cylinder-volume',
          reveal: [`$r^2 = \\frac{${shown(v)}}{\\pi \\cdot ${h}} = ${r * r}$`, `$r = \\sqrt{${r * r}} = ${r}$`],
          wrongNote: backward,
        },
        [
          pick('grs_radius_not_rooted', { n: r * r }, 'You stopped at the radius squared. One step is missing.'),
          pick('geo_circle_diameter_as_radius', { n: 2 * r }, 'You gave the distance all the way across. The question asks for the radius.'),
          pick('grs_radius_not_rooted', { n: r * r, d: 2 }, 'You have half of the radius squared. Half of a square is not its root.'),
          pick('grs_cylinder_third', root(3, r), 'You multiplied by three on the way back. Only a volume with a third in its formula needs that.'),
        ],
      ),
      totalPart('b', p, false),
    ]),
    params: { variant: 'radiusFromVolume', r, h, unit },
  }
}

const THINGS: readonly Thing[] = [
  { name: 'candle', r: [2, 8], tall: 35, slim: [1, 6] },
  { name: 'soup can', r: [3, 6], tall: 16, slim: [1.5, 4], units: ['cm'] },
  { name: 'drum', r: [10, 32], tall: 60, slim: [0.4, 3] },
  { name: 'round column', r: [25, 125], tall: 700, slim: [3, 20] },
  { name: 'water tank', r: [90, 1200], tall: 2000, slim: [0.5, 4] },
  { name: 'storage tank', r: [90, 1200], tall: 2000, slim: [0.5, 4] },
]

const ASKS: readonly (readonly Ask[])[] = [['lateral', 'total', 'volume'], ['lateral', 'total'], ['lateral', 'volume'], ['total', 'volume']]

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { forward: 50, heightFromLateral: 12, heightFromTotal: 13, radiusFromVolume: 25 })
  const [r, unit] = [rng.int(3, 12), rng.pick(UNITS)]
  const h = rng.intExcept(2, 20, [r])
  const p: CylinderProblem = { r, h, unit, say: rng.int(0, 4), thing: thingFor(rng, THINGS, r, h, unit) }
  if (plan === 'heightFromLateral') return heightFromLateralDraft(p)
  if (plan === 'heightFromTotal') return heightFromTotalDraft(p)
  if (plan === 'radiusFromVolume') return radiusFromVolumeDraft(p)
  const asks = rng.pick(ASKS)
  // Three pairs of numbers make the total area and the volume the same.
  if (asks.includes('total') && asks.includes('volume') && 2 * (r + h) === r * h) return null
  return cylinderDraft({ ...p, across: rng.chance(0.4) }, asks)
}

export const CYLINDER: PartsTemplate = {
  id: 'grs.cylinder',
  title: 'Cylinders',
  description: 'Lateral area, total area and volume of a cylinder in terms of π, and back to its radius or height.',
  draw,
}
