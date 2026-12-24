/** vec.resultant: two forces, a boat in a current, a plane in the wind. */
import { edgeDistance, makePart, planOf, rounded, roundedPoint, roundedPointSlip, roundedSlip } from '@/content/parts/build'
import { fixed, ROUNDED_DEGREES_HINT, ROUNDED_VECTOR_HINT } from '@/content/parts/format'
import type { Part, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { PlotItem } from '@/shared/plot'
import { boatCalc, sumCalc } from './calc'
import { arrow, degrees, plane, radians, turn, type Pair } from './write'

const TENTH = { places: 1 } as const
const tenth = (v: number): string => fixed(v, 1)
const angleOf = ([x, y]: Pair): number => turn(degrees(Math.atan2(y, x)))
const polar = (size: number, deg: number): Pair => [size * Math.cos(radians(deg)), size * Math.sin(radians(deg))]
const plus = (a: Pair, b: Pair): Pair => [a[0] + b[0], a[1] + b[1]]
const minusOf = (a: Pair, b: Pair): Pair => [a[0] - b[0], a[1] - b[1]]

/** Rounded to a tenth, as she carries it on when she types the last part's answer back in. */
const carried = (v: Pair): Pair => [Number(tenth(v[0])), Number(tenth(v[1]))]

/**
 * Whether the numbers are fair: nothing on a rounding edge, and the size and the angle come out the same to a tenth from
 * the full components and from the rounded ones she has just been asked for.
 */
function fair(total: Pair, angle: (v: Pair) => number): boolean {
  const [size, theta] = [Math.hypot(...total), angle(total)]
  const again = carried(total)
  return (
    [...total, size, theta].every((v) => edgeDistance(v, 1) > 0.02) &&
    tenth(Math.hypot(...again)) === tenth(size) &&
    tenth(angle(again)) === tenth(theta) &&
    // Within 5° of an axis one component is nearly nothing, and the swapped slips are hard to tell apart.
    theta % 90 > 5 &&
    theta % 90 < 85
  )
}

const sizeReveal = (name: string, total: Pair): string => {
  const [x, y] = carried(total)
  const square = (v: number) => (v < 0 ? `(${tenth(v)})^2` : `${tenth(v)}^2`)
  return `$|${name}| \\approx \\sqrt{${square(x)} + ${square(y)}} \\approx ${tenth(Math.hypot(...total))}$`
}

// --- two forces ---------------------------------------------------------------------------------------------

export interface ForceStory {
  unit: 'lb' | 'N'
  who: string
  one: string
  other: string
}

export const FORCES: readonly ForceStory[] = [
  { unit: 'lb', who: 'Two ropes pull on a crate.', one: 'The first pulls', other: 'the second' },
  { unit: 'N', who: 'Two children pull on a sled.', one: 'The first pulls', other: 'the second' },
  { unit: 'lb', who: 'Two workers pull on a stump.', one: 'The first pulls', other: 'the second' },
  { unit: 'N', who: 'Two cables pull on a ring in a wall.', one: 'The first pulls', other: 'the second' },
]

export function forcesDraft(story: ForceStory, f1: number, a1: number, f2: number, a2: number): PartsDraft {
  const { unit } = story
  const [p, q] = [polar(f1, a1), polar(f2, a2)]
  const total = plus(p, q)
  const theta = angleOf(total)
  const raw = degrees(Math.atan(total[1] / total[0]))
  const flipped = angleOf([Math.sign(total[0]) * Math.abs(total[1]), Math.sign(total[1]) * Math.abs(total[0])])
  const wrongMode: Pair = [f1 * Math.cos(a1) + f2 * Math.cos(a2), f1 * Math.sin(a1) + f2 * Math.sin(a2)]
  const given = [arrow(p, `${f1} ${unit}`), arrow(q, `${f2} ${unit}`, 'teal')]
  const look = { grid: 'none' } as const
  return {
    title: 'Resultant of two forces',
    prompt: `${story.who} ${story.one} with a force of $${f1}$ ${unit} at an angle of $${a1}^\\circ$, and ${story.other} with $${f2}$ ${unit} at $${a2}^\\circ$. Both angles are measured counterclockwise from the positive x-axis.`,
    figures: [plane(given, 'Two arrows from the origin, one for each force, each labelled with its size.', [p, q, total], look)],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Total force',
          ask: 'Write the total force in component form. Round each component to the nearest tenth.',
          ...roundedPoint(total, 1),
          as: 'vector',
          hint: ROUNDED_VECTOR_HINT,
          nudge: 'Forces at an angle cannot be added as plain numbers. Break each one into a part along x and a part along y first.',
          ruleCard: 'vec-resultant',
          reveal: [
            `First components: $${f1}\\cos ${a1}^\\circ + ${f2}\\cos ${a2}^\\circ \\approx ${tenth(total[0])}$`,
            `Second components: $${f1}\\sin ${a1}^\\circ + ${f2}\\sin ${a2}^\\circ \\approx ${tenth(total[1])}$`,
          ],
          wrongNote: 'Check each force’s two components, the signs on the left side of the plane, and the mode of the calculator.',
          figureAfter: plane([...given, arrow(total, 'total', 'coral')], 'Two arrows from the origin, one for each force, and a third arrow for the total force.', [p, q, total], look),
        },
        [
          { id: 'trig_sin_cos_swapped', ...roundedPointSlip([total[1], total[0]], 1), witness: 'You used the sines for the first component and the cosines for the second. They go the other way around.' },
          { id: 'trig_radian_mode', ...roundedPointSlip(wrongMode, 1), witness: 'Those numbers come from a calculator in RADIAN mode. The angles are in degrees.' },
        ],
      ),
      sizePart('How strong is the total force? Round to the nearest tenth.', total, unit, [
        { id: 'vec_magnitudes_added', ...roundedSlip(f1 + f2, TENTH), witness: 'You added the two sizes. That works only when both pull in the same direction.' },
      ]),
      makePart(
        {
          id: 'c',
          label: 'Direction',
          ask: 'At what angle does the total force pull, measured the same way? Round to the nearest tenth of a degree.',
          ...rounded(theta, TENTH),
          angle: 'deg',
          oneTurn: true,
          unit: '°',
          hint: ROUNDED_DEGREES_HINT,
          nudge: 'You have both components of the total. Which function of the angle do they give you?',
          ruleCard: 'vec-direction',
          reveal: [
            `$\\tan^{-1}\\left(\\dfrac{${tenth(total[1])}}{${tenth(total[0])}}\\right) \\approx ${tenth(raw)}^\\circ$`,
            ...(total[0] < 0 ? [`The total points up and to the left, so add a half turn: about $${tenth(theta)}^\\circ$.`] : []),
          ],
          wrongNote: 'Check which component goes on top, then check your angle against the side the total points to.',
        },
        [
          total[0] < 0 && { id: 'vec_angle_calculator', ...roundedSlip(raw, TENTH), witness: 'That is what tan⁻¹ gives as it comes. It is a direction to the right, and the total points to the left.' },
          total[0] < 0 && { id: 'vec_angle_calculator', ...roundedSlip(raw + 360, TENTH), witness: 'That is the direction tan⁻¹ gives, a full turn on. It points to the right, and the total points to the left.' },
          { id: 'trig_tan_inverted', ...roundedSlip(flipped, TENTH), witness: 'You put the first component over the second. The tangent of the angle is the second over the first.' },
        ],
      ),
    ],
    calc: sumCalc([{ size: f1, angle: a1 }, { size: f2, angle: a2 }], [0, 0], total, false),
    params: { f1, a1, f2, a2, variant: 'forces' },
  }
}

function sizePart(ask: string, total: Pair, unit: string, slips: readonly PartTrap[], label = 'Size'): Part {
  return makePart(
    {
      id: 'b',
      label,
      ask,
      ...rounded(Math.hypot(...total), TENTH),
      unit,
      nudge: 'The two components of the total are the legs of a right triangle.',
      ruleCard: 'vec-magnitude',
      reveal: [sizeReveal('\\vec{r}', total)],
      wrongNote: 'Square both components of the total, add, and take the square root.',
    },
    slips,
  )
}

// --- a boat in a current --------------------------------------------------------------------------------------

/** Speeds and widths whose drift is a whole number of hundredths, with two decimals. */
const RIVERS: readonly { s: number; c: number; w: number }[] = [4, 5, 6, 8, 10, 12, 15, 16, 20].flatMap((s) =>
  [2, 3, 4, 5, 6, 7].flatMap((c) =>
    [1, 2, 3, 4, 5, 6].map((halves) => ({ s, c, w: halves / 2 })).filter(({ w }) => {
      const hundredths = (100 * w * c) / s
      return c < s && Number.isInteger(hundredths) && hundredths % 10 !== 0
    }),
  ),
)

const milesText = (w: number): string => (w === 1 ? '1 mile' : w === 0.5 ? 'half a mile' : `${w} miles`)

export function boatDraft(s: number, c: number, w: number): PartsDraft {
  const size = Math.hypot(s, c)
  const theta = degrees(Math.atan(c / s))
  const drift = (w * c) / s
  const across: Pair = [0, s]
  const landed: Pair = [c, s]
  const given: PlotItem[] = [arrow(across, `${s} mph`), arrow(landed, `${c} mph`, 'teal', across)]
  const look = { grid: 'none', axes: { x: 'downstream', y: 'across' } } as const
  return {
    title: 'A boat in a current',
    prompt: `A boat points straight across a river and moves at $${s}$ mph through the water. The current carries it downstream at $${c}$ mph. The river is ${milesText(w)} wide.`,
    figures: [plane(given, 'An arrow pointing straight across the river for the boat, and from its tip an arrow pointing downstream for the current.', [across, landed], look)],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Speed',
          ask: 'How fast does the boat really move, seen from the shore? Round to the nearest tenth.',
          ...rounded(size, TENTH),
          unit: 'mph',
          nudge: 'The two velocities are at right angles. What do they make together?',
          ruleCard: 'vec-resultant',
          reveal: [`$\\sqrt{${s}^2 + ${c}^2} = \\sqrt{${s * s + c * c}} \\approx ${tenth(size)}$`],
          wrongNote: 'The two speeds are the legs of a right triangle. Find its longest side.',
          figureAfter: plane([...given, arrow(landed, 'path', 'coral')], 'The arrows of the boat and the current, tip to tail, and the arrow of the path the boat really takes.', [across, landed], look),
        },
        [
          { id: 'vec_magnitudes_added', ...roundedSlip(s + c, TENTH), witness: 'You added the two speeds. That works only when both point in the same direction.' },
          { id: 'geo_magnitude_no_root', ...roundedSlip(s * s + c * c, TENTH), witness: 'You added the squares. That is the square of the speed.' },
        ],
      ),
      makePart(
        {
          id: 'b',
          label: 'Drift angle',
          ask: 'By what angle is the boat’s path turned away from straight across? Round to the nearest tenth of a degree.',
          ...rounded(theta, TENTH),
          angle: 'deg',
          unit: '°',
          hint: ROUNDED_DEGREES_HINT,
          nudge: 'In the triangle of the two speeds, which side is across from this angle, and which is next to it?',
          ruleCard: 'vec-direction',
          reveal: [`$\\tan\\theta = \\dfrac{${c}}{${s}}$, so $\\theta \\approx ${tenth(theta)}^\\circ$.`],
          wrongNote: 'The angle is at the boat, between straight across and the path. The current is across from it.',
        },
        [{ id: 'trig_tan_inverted', ...roundedSlip(90 - theta, TENTH), witness: 'You put the speed across over the current. That is the angle between the path and the shore.' }],
      ),
      makePart(
        {
          id: 'c',
          label: 'Drift',
          ask: 'How many miles downstream does the boat land? Round to the nearest hundredth.',
          ...rounded(drift, { places: 2 }),
          unit: 'mi',
          nudge: 'How long does the crossing take? The current carries the boat for that long.',
          ruleCard: 'vec-resultant',
          reveal: [`Time to cross: $\\dfrac{${w}}{${s}}$ hour. Drift: $\\dfrac{${w}}{${s}} \\cdot ${c} = ${fixed(drift, 2)}$ miles.`],
          wrongNote: 'Find the time from the width and the speed across, then use that time with the current.',
        },
        [{ id: 'vec_drift_inverted', ...roundedSlip((w * s) / c, { places: 2 }), witness: 'You divided by the current. The speed across decides how long the crossing takes.' }],
      ),
    ],
    calc: boatCalc(s, c, w),
    params: { s, c, w, variant: 'boat' },
  }
}

// --- a plane in the wind ----------------------------------------------------------------------------------------

/** Where the wind comes from, where it pushes, and that push as east and north. */
const WINDS = {
  north: { to: 'south', push: [0, -1] },
  south: { to: 'north', push: [0, 1] },
  east: { to: 'west', push: [-1, 0] },
  west: { to: 'east', push: [1, 0] },
} as const satisfies Record<string, { to: string; push: Pair }>
export type WindFrom = keyof typeof WINDS

const bearingOf = ([east, north]: Pair): number => turn(degrees(Math.atan2(east, north)))

export function planeDraft(s: number, beta: number, wind: number, from: WindFrom): PartsDraft {
  const { to, push } = WINDS[from]
  const air: Pair = [s * Math.sin(radians(beta)), s * Math.cos(radians(beta))]
  const w: Pair = [wind * push[0], wind * push[1]]
  const total = plus(air, w)
  const theta = bearingOf(total)
  const raw = degrees(Math.atan(total[0] / total[1]))
  const plusWind = (i: 0 | 1): string => (w[i] === 0 ? '' : ` ${w[i] < 0 ? '-' : '+'} ${Math.abs(w[i])}`)
  // Drawn to scale the wind is a short arrow, so it starts at the tip of the plane's own.
  const given: PlotItem[] = [arrow(air, `${s} mph`), arrow(total, `${wind} mph`, 'teal', air)]
  const look = { grid: 'none', axes: { x: 'E', y: 'N' } } as const
  const fix = total[1] < 0 ? 'a half turn' : 'a full turn'
  return {
    title: 'A plane in the wind',
    prompt: `A plane heads on a bearing of $${beta}^\\circ$ at $${s}$ mph through the air. The wind blows from the ${from} at $${wind}$ mph, so it pushes the plane ${to}. Bearings are measured clockwise from north.`,
    figures: [plane(given, 'A compass plane, north up and east to the right. An arrow from the origin shows the plane’s heading, and a short arrow at its tip shows the wind.', [air, total], look)],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'True velocity',
          ask: 'Write the plane’s true velocity with its east component first and its north component second. Round each to the nearest tenth.',
          ...roundedPoint(total, 1),
          as: 'vector',
          hint: ROUNDED_VECTOR_HINT,
          nudge: 'The bearing starts at north, not at the x-axis. Which function gives how far east the plane goes?',
          ruleCard: 'vec-bearing',
          reveal: [
            `East: $${s}\\sin ${beta}^\\circ${plusWind(0)} \\approx ${tenth(total[0])}$`,
            `North: $${s}\\cos ${beta}^\\circ${plusWind(1)} \\approx ${tenth(total[1])}$`,
          ],
          wrongNote: 'Check which function gives east and which gives north, then which way the wind pushes.',
          figureAfter: plane([...given, arrow(total, 'true path', 'coral')], 'A compass plane with the arrows of the plane and the wind, tip to tail, and the arrow of the true velocity.', [air, total], look),
        },
        [
          { id: 'vec_bearing_as_standard', ...roundedPointSlip(plus([air[1], air[0]], w), 1), witness: 'You read the bearing as an angle from the x-axis. A bearing starts at north and turns clockwise.' },
          { id: 'vec_wind_from', ...roundedPointSlip(minusOf(air, w), 1), witness: `You sent the wind toward the ${from}. A wind is named for where it comes from.` },
          {
            id: 'trig_radian_mode',
            ...roundedPointSlip(plus([s * Math.sin(beta), s * Math.cos(beta)], w), 1),
            witness: 'Those numbers come from a calculator in RADIAN mode. The bearing is in degrees.',
          },
        ],
      ),
      sizePart(
        'How fast does the plane really move over the ground? Round to the nearest tenth.',
        total,
        'mph',
        [{ id: 'vec_magnitudes_added', ...roundedSlip(s + wind, TENTH), witness: 'You added the two speeds. That works only when both point in the same direction.' }],
        'Ground speed',
      ),
      makePart(
        {
          id: 'c',
          label: 'True bearing',
          ask: 'On what bearing does the plane really move? Round to the nearest tenth of a degree.',
          ...rounded(theta, TENTH),
          angle: 'deg',
          oneTurn: true,
          unit: '°',
          hint: ROUNDED_DEGREES_HINT,
          nudge: 'A bearing starts at north, so north is the side next to the angle and east is the side across from it.',
          ruleCard: 'vec-bearing',
          reveal: [
            `$\\tan^{-1}\\left(\\dfrac{\\text{east}}{\\text{north}}\\right) = \\tan^{-1}\\left(\\dfrac{${tenth(total[0])}}{${tenth(total[1])}}\\right) \\approx ${tenth(raw)}^\\circ$`,
            ...(tenth(raw) === tenth(theta) ? [] : [`Seen on the compass, the plane needs ${fix} more: about $${tenth(theta)}^\\circ$.`]),
          ],
          wrongNote: 'Put east over north, then check your bearing against the compass: which quarter is the plane flying into?',
        },
        [
          { id: 'vec_bearing_as_standard', ...roundedSlip(angleOf(total), TENTH), witness: 'That is the angle from the x-axis, counterclockwise. A bearing starts at north and turns clockwise.' },
          total[1] < 0 && { id: 'vec_angle_calculator', ...roundedSlip(raw, TENTH), witness: 'That is what tan⁻¹ gives as it comes. It is a bearing toward the north, and this plane flies toward the south.' },
          total[1] < 0 && raw < 0 && { id: 'vec_angle_calculator', ...roundedSlip(raw + 360, TENTH), witness: 'That is the direction tan⁻¹ gives, a full turn on. It points toward the north, and this plane flies toward the south.' },
        ],
      ),
    ],
    calc: sumCalc([{ size: s, angle: beta }], w, total, true),
    params: { s, beta, wind, from, variant: 'plane' },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { forces: 40, boat: 20, plane: 40 })
  if (plan === 'forces') {
    const [f1, f2] = [rng.int(20, 90), rng.int(20, 90)]
    const a1 = rng.int(10, 130)
    const a2 = a1 + rng.int(40, 120)
    if (a2 > 170 || !fair(plus(polar(f1, a1), polar(f2, a2)), angleOf)) return null
    const story = rng.pick(FORCES)
    return rng.chance(0.5) ? forcesDraft(story, f1, a1, f2, a2) : forcesDraft(story, f2, a2, f1, a1)
  }
  if (plan === 'boat') {
    const { s, c, w } = rng.pick(RIVERS)
    const [size, theta] = [Math.hypot(s, c), degrees(Math.atan(c / s))]
    if (edgeDistance(size, 1) <= 0.02 || edgeDistance(theta, 1) <= 0.02) return null
    // The drift from the rounded angle has to round to the same hundredth: that is an honest way to it.
    if (fixed(w * Math.tan(radians(Number(tenth(theta)))), 2) !== fixed((w * c) / s, 2)) return null
    return boatDraft(s, c, w)
  }
  const s = 10 * rng.int(15, 50)
  const wind = 5 * rng.int(4, 12)
  const beta = rng.int(10, 350)
  if (beta % 90 < 10 || beta % 90 > 80) return null
  const from = rng.pick(['north', 'south', 'east', 'west'] as const)
  const { push } = WINDS[from]
  const total: Pair = [s * Math.sin(radians(beta)) + wind * push[0], s * Math.cos(radians(beta)) + wind * push[1]]
  return fair(total, bearingOf) ? planeDraft(s, beta, wind, from) : null
}

export const RESULTANT: PartsTemplate = {
  id: 'vec.resultant',
  title: 'Forces, currents and wind',
  description: 'Break two forces or velocities into components, add them, and find the size and direction of the total.',
  draw,
}
