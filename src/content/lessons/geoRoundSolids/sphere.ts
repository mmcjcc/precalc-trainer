/** grs.sphere: area and volume of a sphere, back to its radius, and the hemisphere. */
import { planOf } from '@/content/parts/build'
import type { Part, PartsDraft, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { halved, NO_PI, pick, wrongRadius } from './cylinder'
import { hemisphereFigure, sphereFigure } from './figures'
import { area, cubic, len, LENGTH_HINT, mark, pi, PI_HINT, root, settle, shown, solidPart, square, tellOne, thingFor, typed, UNITS, volume, type Telling, type Thing, type Unit } from './write'

export type SphereAsk = 'area' | 'volume'

export interface SphereProblem extends Telling {
  r: number
  unit: Unit
  across?: boolean
}

/** `other` is false where the volume (or the area) stands in the prompt: nobody would give it back. */
function areaPart(id: string, { r, unit, across }: SphereProblem, other = true): Part {
  const sq = r * r
  return solidPart(
    {
      id,
      label: 'Area',
      ask: 'Find the area of the sphere in terms of π.',
      kind: 'exact',
      answer: typed(pi(4 * sq)),
      unit: square(unit),
      hint: PI_HINT,
      nudge: 'Picture the circle you get when you cut the sphere through its center. How many of those circles make up the surface?',
      ruleCard: 'grs-sphere',
      reveal: [...(id === 'a' ? halved(r, across) : []), `$4\\pi r^2 = 4 \\cdot \\pi \\cdot ${r}^2 = 4 \\cdot ${shown(pi(sq))} = ${shown(pi(4 * sq))}$`],
      wrongNote: 'An area takes the radius squared. Check that power, and then the number in front of the π.',
    },
    [
      pick('grs_sphere_four_left_off', pi(sq), 'You found the area of one circle with this radius.'),
      other && pick('grs_area_volume_swapped', pi(4 * sq * r, 3), 'You used the formula with the radius cubed. That one tells how much fits inside.'),
      wrongRadius(pi(16 * sq)),
      pick('geo_circle_radius_not_squared', pi(4 * r), 'You multiplied by the radius once. An area takes the radius squared.'),
      { ...NO_PI, answer: String(4 * sq) },
    ],
  )
}

function volumePart(id: string, { r, unit, across }: SphereProblem, other = true): Part {
  const [sq, cube] = [r * r, r ** 3]
  return solidPart(
    {
      id,
      label: 'Volume',
      ask: 'Find the volume of the sphere in terms of π.',
      kind: 'exact',
      answer: typed(pi(4 * cube, 3)),
      unit: cubic(unit),
      hint: PI_HINT,
      nudge: 'A volume multiplies three lengths. Which power of the radius does that give, and which number goes in front of the π?',
      ruleCard: 'grs-sphere',
      reveal: [...(id === 'a' ? halved(r, across) : []), `$${r}^3 = ${cube}$`, `$\\frac{4}{3} \\cdot \\pi \\cdot ${cube} = ${shown(pi(4 * cube, 3))}$`],
      wrongNote: 'A volume takes the radius cubed. Check that power, and then the number in front of the π.',
    },
    [
      pick('grs_sphere_third_left_off', pi(4 * cube), 'You have 4π times the radius cubed. The number in front was taken from the formula for the area.'),
      pick('grs_sphere_not_cubed', pi(4 * sq, 3), 'You squared the radius. A volume takes one more factor of it.'),
      other && pick('grs_area_volume_swapped', pi(4 * sq), 'That is the area of the sphere. The question asks what fits inside.'),
      wrongRadius(pi(32 * cube, 3)),
      { ...NO_PI, answer: typed({ n: 4 * cube, d: 3 }) },
    ],
  )
}

export function sphereDraft(p: SphereProblem, asks: readonly SphereAsk[]): PartsDraft {
  const { r, unit, across } = p
  const wide = across ? 2 * r : r
  return {
    title: 'Measuring a sphere',
    prompt: tellOne('sphere', [across ? 'diameter' : 'radius', len(wide, unit)], p),
    figures: [sphereFigure({ wide: mark(wide, unit), diameter: across })],
    parts: settle(asks.map((ask, i) => (ask === 'area' ? areaPart : volumePart)('ab'[i]!, p))),
    params: { variant: 'forward', r, unit, across: across === true },
  }
}

const backward = 'Undo the formula one step at a time: the number in front, the π, and last the power.'

const radiusBase = (r: number, unit: Unit) => ({ id: 'a', label: 'Radius', ask: 'Find the radius.', kind: 'exact' as const, answer: String(r), unit, hint: LENGTH_HINT, ruleCard: 'grs-sphere', wrongNote: backward })

export function fromAreaDraft(p: SphereProblem): PartsDraft {
  const { r, unit } = p
  const sq = r * r
  return {
    title: 'Sphere: back to the radius',
    prompt: tellOne('sphere', ['area', area(pi(4 * sq), unit)], p),
    parts: settle([
      solidPart(
        {
          ...radiusBase(r, unit),
          nudge: 'Start from the formula for the area. After you divide, are you left with the radius or with its square?',
          reveal: [`Divide by $4\\pi$: $r^2 = \\frac{${shown(pi(4 * sq))}}{4\\pi} = ${sq}$`, `$r = \\sqrt{${sq}} = ${r}$`],
        },
        [
          pick('grs_radius_not_rooted', { n: sq }, 'You stopped at the radius squared. One step is missing.'),
          pick('grs_sphere_four_left_off', { n: 2 * r }, 'That comes out when you divide the area by π and take the root. The four in the formula was still in there.'),
          pick('grs_radius_not_rooted', { n: sq, d: 2 }, 'You have half of the radius squared. Half of a square is not its root.'),
        ],
      ),
      volumePart('b', p, false),
    ]),
    params: { variant: 'fromArea', r, unit },
  }
}

export function fromVolumeDraft(p: SphereProblem): PartsDraft {
  const { r, unit } = p
  const cube = r ** 3
  const v = pi(4 * cube, 3)
  return {
    title: 'Sphere: back to the radius',
    prompt: `${tellOne('sphere', ['volume', volume(v, unit)], p)} The radius is a whole number.`,
    parts: settle([
      solidPart(
        {
          ...radiusBase(r, unit),
          nudge: 'Undo the fraction and the π. What is left is the radius multiplied by itself, and then by itself again.',
          reveal: [`Divide by π and multiply by $\\frac{3}{4}$: $r^3 = \\frac{3}{4} \\cdot ${shown({ n: 4 * cube, d: 3 })} = ${shown({ n: cube })}$`, `$${r} \\cdot ${r} \\cdot ${r} = ${shown({ n: cube })}$, so $r = ${r}$`],
        },
        [
          pick('grs_cube_root_as_square', root(cube), 'You took a square root. The radius was cubed, not squared.'),
          pick('grs_cube_root_as_square', { n: cube, d: 3 }, 'You divided the radius cubed by three. A cube is a product of three equal numbers, not three times a number.'),
          pick('grs_cube_root_as_square', { n: cube }, 'You stopped at the radius cubed. One step is missing.'),
        ],
      ),
      areaPart('b', p, false),
    ]),
    params: { variant: 'fromVolume', r, unit },
  }
}

/** A solid hemisphere, its flat face included. */
export function hemisphereDraft(p: SphereProblem, asks: readonly SphereAsk[]): PartsDraft {
  const { r, unit, across } = p
  const [sq, cube, wide] = [r * r, r ** 3, across ? 2 * r : r]
  const part = (id: string, ask: SphereAsk): Part =>
    ask === 'area'
      ? solidPart(
          {
            id,
            label: 'Total area',
            ask: 'Find the total area, including the flat face, in terms of π.',
            kind: 'exact',
            answer: typed(pi(3 * sq)),
            unit: square(unit),
            hint: PI_HINT,
            nudge: 'There are two pieces to cover: the round part and the flat part. What shape is each one?',
            ruleCard: 'grs-hemisphere',
            reveal: [...(id === 'a' ? halved(r, across) : []), `Curved part, half of a sphere: $\\frac{1}{2} \\cdot 4\\pi \\cdot ${r}^2 = ${shown(pi(2 * sq))}$`, `Flat face, a circle: $\\pi \\cdot ${r}^2 = ${shown(pi(sq))}$`, `Together: $${shown(pi(2 * sq))} + ${shown(pi(sq))} = ${shown(pi(3 * sq))}$`],
            wrongNote: 'Work out the curved part and the flat face one at a time, and then add them.',
          },
          [
            pick('grs_hemisphere_face_left_off', pi(2 * sq), 'You have the curved part alone.'),
            pick('grs_hemisphere_not_halved', pi(5 * sq), 'You added the flat face to the area of a whole sphere.'),
            pick('grs_hemisphere_not_halved', pi(4 * sq), 'You gave the area of a whole sphere with this radius.'),
            wrongRadius(pi(12 * sq)),
            pick('grs_area_volume_swapped', pi(2 * cube, 3), 'You used the radius cubed. That tells how much fits inside.'),
            { ...NO_PI, answer: String(3 * sq) },
          ],
        )
      : solidPart(
          {
            id,
            label: 'Volume',
            ask: 'Find the volume in terms of π.',
            kind: 'exact',
            answer: typed(pi(2 * cube, 3)),
            unit: cubic(unit),
            hint: PI_HINT,
            nudge: 'What is the volume of the whole sphere, and how much of it is left?',
            ruleCard: 'grs-hemisphere',
            reveal: [...(id === 'a' ? halved(r, across) : []), `Whole sphere: $\\frac{4}{3} \\cdot \\pi \\cdot ${r}^3 = ${shown(pi(4 * cube, 3))}$`, `Half of it: $${shown(pi(2 * cube, 3))}$`],
            wrongNote: 'Start with the volume of a whole sphere, and check the power of the radius.',
          },
          [
            pick('grs_hemisphere_not_halved', pi(4 * cube, 3), 'You gave the volume of the whole sphere.'),
            pick('grs_sphere_third_left_off', pi(2 * cube), 'You have 2π times the radius cubed. The third in the formula for the volume got lost.'),
            pick('grs_sphere_not_cubed', pi(2 * sq, 3), 'You squared the radius. A volume takes one more factor of it.'),
            wrongRadius(pi(16 * cube, 3)),
            { ...NO_PI, answer: typed({ n: 2 * cube, d: 3 }) },
          ],
        )
  return {
    title: 'Half of a sphere',
    prompt: tellOne('solid hemisphere', [across ? 'diameter' : 'radius', len(wide, unit)], p),
    figures: [hemisphereFigure({ wide: mark(wide, unit), diameter: across })],
    parts: settle(asks.map((ask, i) => part('ab'[i]!, ask))),
    params: { variant: 'hemisphere', r, unit, across: across === true },
  }
}

/** Not 3: a sphere with radius 3 has the same number for its area and its volume. */
const RADII: readonly number[] = [2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]
const BOTH: readonly SphereAsk[] = ['area', 'volume']

const WHOLES: readonly Thing[] = [
  { name: 'ball', r: [2, 35] },
  { name: 'glass globe', r: [4, 20] },
  { name: 'balloon', r: [9, 25] },
  { name: 'hot-air balloon', r: [600, 1300] },
  { name: 'gas tank', r: [120, 1300] },
  { name: 'water tank', r: [120, 1000] },
]
const HALVES: readonly Thing[] = [
  { name: 'paperweight', r: [2, 5.5] },
  { name: 'wooden knob', r: [2, 5.5] },
  { name: 'block of ice', r: [4, 40] },
  { name: 'wooden footrest', r: [12, 25] },
  { name: 'block of stone', r: [60, 250] },
  { name: 'concrete base', r: [60, 500] },
  { name: 'stone monument', r: [200, 1000] },
]

function draw(rng: Rng, seed: number): PartsDraft {
  const plan = planOf(seed, { forward: 35, fromArea: 20, fromVolume: 15, hemisphere: 30 })
  const [r, unit] = [rng.pick(RADII), rng.pick(UNITS)]
  const p: SphereProblem = { r, unit, say: rng.int(0, 2), thing: thingFor(rng, plan === 'hemisphere' ? HALVES : WHOLES, r, r, unit) }
  if (plan === 'fromArea') return fromAreaDraft(p)
  if (plan === 'fromVolume') return fromVolumeDraft(p)
  // One question now and then: only there can the area given for the volume be named, and the reverse.
  const asks = rng.pick([BOTH, BOTH, ['area'], ['volume']] as const)
  if (plan === 'hemisphere') return hemisphereDraft({ ...p, across: rng.chance(0.3) }, asks)
  return sphereDraft({ ...p, across: rng.chance(0.5) }, asks)
}

export const SPHERE: PartsTemplate = {
  id: 'grs.sphere',
  title: 'Spheres and hemispheres',
  description: 'Area and volume of a sphere in terms of π, back to its radius, and half of a sphere.',
  draw,
}
