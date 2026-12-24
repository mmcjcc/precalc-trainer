/** gss.composite: a cone on a cylinder, a hemisphere on a cone, a cylinder with round ends, a drilled block, balls in a can. */
import { planOf, type PartBase } from '@/content/parts/build'
import type { Part, PartsDraft, PartsFigure, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { TRIPLES } from '../geoRoundSolids/cone'
import { halved, lateralPart, NO_PI, pick, volumePart, wrongRadius } from '../geoRoundSolids/cylinder'
import { cubic, len, mark, pi, PI_HINT, settle, shown, solidPart, square, thingsFor, typed, UNITS, type Exact, type Thing, type Unit } from '../geoRoundSolids/write'
import { ballFigure, capsuleFigure, drilledFigure, scoopFigure, siloFigure } from './figures'

type Slip = PartTrap | false

/** What every problem of this type says about itself. */
export interface Setting {
  unit: Unit
  /** The object: "grain silo". */
  thing: string
  /** The problem gives the diameter. */
  across?: boolean
  /** Which of the two ways to tell it, 0 or 1. */
  say?: number
  /** One question, the last one, without the steps that lead to it. */
  direct?: boolean
}

/** Typed text of unlike terms, "1440 - 90π", and the same as a formula. */
const both = (n: number, p: number, op = '-'): string => `${n} ${op} ${typed(pi(p))}`
const bothShown = (n: number, p: number, op = '-'): string => `${shown({ n })} ${op} ${shown(pi(p))}`

/** Thirds of π, added or taken away: a line that ends in one fraction. */
function sumLine(x: number, y: number, op: '+' | '-' = '+'): string {
  // Both are numbers of thirds of π.
  const total = op === '+' ? x + y : x - y
  const whole = x % 3 === 0 && y % 3 === 0
  const thirds = whole || (x % 3 !== 0 && y % 3 !== 0) ? '' : ` = \\frac{${shown(pi(x))}}{3} ${op} \\frac{${shown(pi(y))}}{3}`
  return `$${shown(pi(x, 3))} ${op} ${shown(pi(y, 3))}${thirds} = ${shown(pi(total, 3))}$`
}

const third = (n: number): Exact => pi(n, 3)
const cap = (text: string): string => text[0]!.toUpperCase() + text.slice(1)
const an = (thing: string): string => (/^[aeiou]/.test(thing) ? `An ${thing}` : `A ${thing}`)
/** "a radius of 3 cm" or "a diameter of 6 cm". */
const round = (r: number, unit: Unit, across?: boolean): string => (across ? `a diameter of ${len(2 * r, unit)}` : `a radius of ${len(r, unit)}`)

/** The steps, or only the last question with every step in its worked answer. */
function asked(steps: Part[], last: (id: string, before: string[]) => Part, direct: boolean | undefined): Part[] {
  if (!direct) return settle([...steps, last('abc'[steps.length]!, [])])
  return [last('a', steps.flatMap((p) => p.reveal.map((line, i) => (i === 0 ? `${p.label}. ${line}` : line))))]
}

const volumeBase = (id: string, unit: Unit, answer: Exact) => ({ id, kind: 'exact' as const, answer: typed(answer), unit: cubic(unit), hint: PI_HINT })

function cylinderStep(id: string, r: number, h: number, unit: Unit, across: boolean | undefined, label = 'Cylinder', extra: { ask?: string; reveal?: string[]; slips?: PartTrap[] } = {}): Part {
  const part = volumePart(id, { r, h, unit, say: 0, across })
  const slips = [...(extra.slips ?? []), ...part.traps]
  const base = { ...part, label, ask: extra.ask ?? 'Find the volume of the cylinder in terms of π.', ruleCard: 'gss-cylinder-volume', reveal: [...part.reveal.slice(0, across ? 1 : 0), ...(extra.reveal ?? []), ...part.reveal.slice(across ? 1 : 0)] }
  return solidPart(base as PartBase, slips)
}

function coneStep(id: string, r: number, h: number, unit: Unit): Part {
  return solidPart(
    {
      ...volumeBase(id, unit, third(r * r * h)),
      label: 'Cone',
      ask: 'Find the volume of the cone in terms of π.',
      nudge: 'Imagine a cylinder around the cone, with the same base and height. How much of it does the cone fill?',
      ruleCard: 'gss-cone-volume',
      reveal: [`$\\frac{1}{3} \\cdot \\pi \\cdot ${r}^2 \\cdot ${h} = ${shown(third(r * r * h))}$`],
      wrongNote: 'Work out the area of the base times the height first. Then ask what a cone keeps of that.',
    },
    [
      pick('grs_cone_not_third', pi(r * r * h), 'You multiplied the area of the base by the height. That fills a whole cylinder.'),
      pick('geo_circle_radius_not_squared', third(r * h), 'You used the radius once. The area of the base takes the radius squared.'),
      wrongRadius(third(4 * r * r * h)),
      { ...NO_PI, answer: typed({ n: r * r * h, d: 3 }) },
    ],
  )
}

const TOTAL = 'You can split the whole solid into pieces. Which pieces are they, and what do you do with their volumes?'

// --- a cone on a cylinder ---------------------------------------------------------------------------------------------

export interface Silo extends Setting {
  r: number
  /** The height of the cylinder, and of the cone. */
  h: number
  up: number
}

function siloWords({ r, h, up, unit, thing, across, say }: Silo): string {
  const [name, value] = across ? ['diameter', len(2 * r, unit)] : ['radius', len(r, unit)]
  return say !== 1
    ? `${an(thing)} is a cylinder with a cone on top. Both have a ${name} of ${value}. The cylinder is ${len(h, unit)} tall, and the cone is ${len(up, unit)} tall.`
    : `${an(thing)} has the shape of a cylinder with a cone standing on it. The two share a circle with a ${name} of ${value}. The height of the cylinder is ${len(h, unit)}, and the height of the cone is ${len(up, unit)}.`
}

const siloPicture = ({ r, h, up, unit, across }: Silo): PartsFigure => siloFigure(r, h, up, { wide: mark(across ? 2 * r : r, unit), diameter: across, tall: mark(h, unit), peak: mark(up, unit) })

export function siloVolumeDraft(p: Silo): PartsDraft {
  const { r, h, up, unit, thing, across, direct } = p
  const [body, top] = [3 * r * r * h, r * r * up]
  return {
    title: 'A cone on a cylinder',
    prompt: siloWords(p),
    figures: [siloPicture(p)],
    parts: asked(
      [cylinderStep('a', r, h, unit, across), coneStep('b', r, up, unit)],
      (id, before) =>
        solidPart(
          {
            ...volumeBase(id, unit, third(body + top)),
            label: 'Whole solid',
            ask: `Find the volume of the whole ${thing} in terms of π.`,
            nudge: TOTAL,
            ruleCard: 'gss-joined',
            reveal: [...before, `${before.length ? 'Together: ' : 'Add the cylinder and the cone: '}${sumLine(body, top)}`],
            wrongNote: 'The solid has two pieces. Check the volume of each one, and then what you did with them.',
          },
          [
            pick('grs_cone_not_third', third(body + 3 * top), 'You counted the cone as if it were a second cylinder.'),
            wrongRadius(third(4 * (body + top))),
            { ...NO_PI, answer: typed({ n: body + top, d: 3 }) },
          ],
        ),
      direct,
    ),
    params: { variant: 'silo', ask: 'volume', r, h, up, unit, across: across === true, direct: direct === true },
  }
}

/** The outside without the bottom. The slant height of the cone has to be whole. */
export function siloAreaDraft(p: Silo): PartsDraft {
  const { r, h, up, unit, thing, across, direct } = p
  const s = Math.sqrt(r * r + up * up)
  const [body, top] = [2 * r * h, r * s]
  // With the diameter given, twice the radius has two stories: say only what the value is.
  const doubled = across ? 'You multiplied by twice the radius. The formula for the side of a cone takes the radius once.' : 'You used 2π times the radius. That is right for the side of a cylinder, not for a cone.'
  const side = lateralPart('a', { r, h, unit, say: 0, across })
  return {
    title: 'A cone on a cylinder',
    prompt: `${siloWords(p)} The circle at the bottom is not counted as part of the outside.`,
    figures: [siloPicture(p)],
    parts: asked(
      [
        { ...side, label: 'Side of the cylinder', ask: 'Find the lateral area of the cylinder in terms of π.', ruleCard: 'gss-cylinder-lateral' } as Part,
        solidPart(
          {
            id: 'b',
            kind: 'exact',
            answer: typed(pi(top)),
            unit: square(unit),
            hint: PI_HINT,
            label: 'Side of the cone',
            ask: 'Find the lateral area of the cone in terms of π.',
            nudge: 'The formula needs the length that runs along the side of the cone. Which right triangle gives it to you?',
            ruleCard: 'gss-cone-areas',
            reveal: [`Slant height: $\\sqrt{${r}^2 + ${up}^2} = \\sqrt{${r * r + up * up}} = ${s}$`, `$\\pi \\cdot ${r} \\cdot ${s} = ${shown(pi(top))}$`],
            wrongNote: 'Find the slant height from the radius and the height of the cone. Then multiply π, the radius and the slant height.',
          },
          [
            pick('grs_height_for_slant', pi(r * up), 'You multiplied by the height of the cone, which runs through the inside.'),
            pick('grs_cone_lateral_doubled', pi(2 * top), doubled),
            pick('grs_lengths_added', pi(r * (r + up)), 'You added the radius and the height to get the slant height. In a right triangle it is the squares that add up.'),
            { ...NO_PI, answer: String(top) },
          ],
        ),
      ],
      (id, before) =>
        solidPart(
          {
            id,
            kind: 'exact',
            answer: typed(pi(body + top)),
            unit: square(unit),
            hint: PI_HINT,
            label: 'Outside area',
            ask: `Find the outside area of the ${thing} in terms of π, without the circle at the bottom.`,
            nudge: 'Imagine that you paint the outside. Which surfaces does the brush reach?',
            ruleCard: 'gss-joined',
            reveal: [...before, `${before.length ? 'Together' : 'The two curved sides'}: $${shown(pi(body))} + ${shown(pi(top))} = ${shown(pi(body + top))}$`],
            wrongNote: 'List the surfaces you could touch from the outside, without the bottom, and add up only those.',
          },
          [
            pick('gss_joined_face_counted', pi(body + top + r * r), 'You counted a circle as well. There is one at the bottom and one where the cone and the cylinder touch.'),
            pick('gss_joined_face_counted', pi(body + top + 2 * r * r), 'You counted two circles as well: the one at the bottom, and the one where the cone and the cylinder touch.'),
            pick('gss_joined_face_counted', pi(body + top + 3 * r * r), 'You added the total areas of the two solids, with every circle in them.'),
            pick('grs_height_for_slant', pi(body + r * up), 'For the cone you multiplied by its height, which runs through the inside.'),
            pick('grs_cone_lateral_doubled', pi(body + 2 * top), `Look at the cone. ${doubled}`),
            { ...NO_PI, answer: String(body + top) },
          ],
        ),
      direct,
    ),
    params: { variant: 'silo', ask: 'area', r, h, up, unit, across: across === true, direct: direct === true },
  }
}

// --- a hemisphere on a cone -------------------------------------------------------------------------------------------

export interface Scoop extends Setting {
  r: number
  h: number
}

export function scoopDraft({ r, h, unit, thing, across, direct, say }: Scoop): PartsDraft {
  const [cone, half] = [r * r * h, 2 * r ** 3]
  const icy = thing === 'ice cream cone'
  const shape =
    say === 1
      ? `${an(thing)} is made of a cone and a hemisphere. The cone stands on its point and is ${len(h, unit)} tall, and the hemisphere sits on top of it. Both have ${round(r, unit, across)}.`
      : `${an(thing)} is a cone standing on its point, with a hemisphere on top. Both have ${round(r, unit, across)}, and the cone is ${len(h, unit)} tall.`
  const first = coneStep('a', r, h, unit)
  return {
    title: 'A hemisphere on a cone',
    prompt: icy ? `An ice cream cone is filled to the rim, and half a ball of ice cream sits on top. The cone has ${round(r, unit, across)} and a height of ${len(h, unit)}. The half ball is a hemisphere with the same ${across ? 'diameter' : 'radius'}.` : shape,
    figures: [scoopFigure(r, h, { wide: mark(across ? 2 * r : r, unit), diameter: across, tall: mark(h, unit) })],
    parts: asked(
      [
        { ...first, reveal: [...halved(r, across), ...first.reveal] },
        solidPart(
          {
            ...volumeBase('b', unit, third(half)),
            label: 'Hemisphere',
            ask: 'Find the volume of the hemisphere in terms of π.',
            nudge: 'What would the whole ball hold? How much of the ball is there?',
            ruleCard: 'gss-hemisphere',
            reveal: [`Whole sphere: $\\frac{4}{3} \\cdot \\pi \\cdot ${r}^3 = ${shown(third(2 * half))}$`, `Half of it: $${shown(third(half))}$`],
            wrongNote: 'Start with the volume of a whole sphere, and check the power of the radius.',
          },
          hemisphereSlips(r),
        ),
      ],
      (id, before) =>
        solidPart(
          {
            ...volumeBase(id, unit, third(cone + half)),
            label: icy ? 'All the ice cream' : 'Whole solid',
            ask: icy ? 'Find the volume of all the ice cream, in the cone and on top, in terms of π.' : `Find the volume of the whole ${thing} in terms of π.`,
            nudge: TOTAL,
            ruleCard: 'gss-joined',
            reveal: [...before, `${before.length ? 'Together: ' : 'Add the cone and the hemisphere: '}${sumLine(cone, half)}`],
            wrongNote: 'The solid has two pieces. Check the volume of each one, and then what you did with them.',
          },
          [
            pick('grs_hemisphere_not_halved', third(cone + 2 * half), 'You added a whole sphere to the cone.'),
            pick('grs_cone_not_third', third(3 * cone + half), 'You counted the cone as if it were a cylinder.'),
            wrongRadius(third(4 * cone + 8 * half)),
            { ...NO_PI, answer: typed({ n: cone + half, d: 3 }) },
          ],
        ),
      direct,
    ),
    params: { variant: 'scoop', r, h, unit, across: across === true, direct: direct === true },
  }
}

const hemisphereSlips = (r: number): Slip[] => [
  pick('grs_hemisphere_not_halved', third(4 * r ** 3), 'You gave the volume of the whole sphere.'),
  pick('grs_sphere_third_left_off', pi(2 * r ** 3), 'You have 2π times the radius cubed. The third in the formula for the volume got lost.'),
  pick('grs_sphere_not_cubed', third(2 * r * r), 'You squared the radius. A volume takes one more factor of it.'),
  wrongRadius(third(16 * r ** 3)),
  { ...NO_PI, answer: typed({ n: 2 * r ** 3, d: 3 }) },
]

// --- a cylinder with round ends ---------------------------------------------------------------------------------------

export interface Capsule extends Setting {
  r: number
  l: number
}

export function capsuleDraft({ r, l, unit, thing, across, direct, say }: Capsule): PartsDraft {
  const [body, ball] = [3 * r * r * l, 4 * r ** 3]
  const middle = cylinderStep('a', r, l, unit, across, 'Cylinder in the middle', { ask: 'Find the volume of the cylinder in the middle in terms of π.' })
  return {
    title: 'A cylinder with round ends',
    prompt:
      say === 1
        ? `The middle of a ${thing} is a cylinder with ${round(r, unit, across)} and a length of ${len(l, unit)}. A hemisphere with the same ${across ? 'diameter' : 'radius'} closes each end.`
        : `${an(thing)} is a cylinder with a hemisphere at each end. The cylinder has ${round(r, unit, across)} and is ${len(l, unit)} long, without the round ends.`,
    figures: [capsuleFigure(r, l, { wide: mark(across ? 2 * r : r, unit), diameter: across, long: mark(l, unit) })],
    parts: asked(
      [
        { ...middle, wrongNote: 'Find the area of one of the circles first, and then multiply it by the length of the cylinder.', nudge: 'Turn the cylinder upright in your mind. Its base is a circle. Which length is its height?' },
        solidPart(
          {
            ...volumeBase('b', unit, third(ball)),
            label: 'The two ends',
            ask: 'Find the volume of the two ends together in terms of π.',
            nudge: 'Push the two round ends together. Which solid do they make?',
            ruleCard: 'gss-sphere',
            reveal: [`The two hemispheres make one sphere: $\\frac{4}{3} \\cdot \\pi \\cdot ${r}^3 = ${shown(third(ball))}$`],
            wrongNote: 'Picture the two hemispheres put together, and check the power of the radius.',
          },
          [
            pick('gss_ends_counted_twice', third(2 * ball), 'You counted each end as a whole sphere.'),
            pick('gss_piece_missed', pi(ball / 2, 3), 'You found one of the ends. The question asks for the two of them.'),
            pick('grs_sphere_third_left_off', pi(ball), 'You have 4π times the radius cubed. The number in front was taken from the formula for the area.'),
            pick('grs_sphere_not_cubed', third(4 * r * r), 'You squared the radius. A volume takes one more factor of it.'),
            wrongRadius(third(8 * ball)),
            { ...NO_PI, answer: typed({ n: ball, d: 3 }) },
          ],
        ),
      ],
      (id, before) =>
        solidPart(
          {
            ...volumeBase(id, unit, third(body + ball)),
            label: 'Whole solid',
            ask: `Find the volume of the whole ${thing} in terms of π.`,
            nudge: TOTAL,
            ruleCard: 'gss-joined',
            reveal: [...before, `${before.length ? 'Together: ' : 'Add the cylinder and the two ends: '}${sumLine(body, ball)}`],
            wrongNote: 'The solid has a middle and two ends. Check each volume, and then what you did with them.',
          },
          [
            pick('gss_ends_counted_twice', third(body + 2 * ball), 'You added two whole spheres to the cylinder.'),
            pick('gss_piece_missed', pi(2 * body + ball, 6), 'You added one end to the cylinder.'),
            wrongRadius(third(4 * body + 8 * ball)),
            { ...NO_PI, answer: typed({ n: body + ball, d: 3 }) },
          ],
        ),
      direct,
    ),
    params: { variant: 'capsule', r, l, unit, across: across === true, direct: direct === true },
  }
}

// --- a drilled block --------------------------------------------------------------------------------------------------

export interface Drilled extends Setting {
  r: number
  /** The face with the hole, and the thickness of the block. */
  l: number
  w: number
  t: number
}

export function drilledDraft({ r, l, w, t, unit, thing, across, direct, say }: Drilled): PartsDraft {
  const [box, hole] = [l * w * t, r * r * t]
  const bore = cylinderStep('b', r, t, unit, undefined, 'Hole', { ask: 'Find the volume of the hole in terms of π.' })
  return {
    title: 'A hole through a block',
    prompt:
      say === 1
        ? `Someone drills a round hole straight through a ${thing}, from the front to the back. The hole has ${round(r, unit, across)}. The front of the block measures ${len(l, unit)} by ${len(w, unit)}, and the block is ${len(t, unit)} thick.`
        : `The front of a ${thing} measures ${len(l, unit)} by ${len(w, unit)}, and the block is ${len(t, unit)} thick. A round hole with ${round(r, unit, across)} is drilled straight through it, from the front to the back.`,
    figures: [drilledFigure(l, w, t, r, { l: mark(l, unit), w: mark(w, unit), t: mark(t, unit), wide: mark(across ? 2 * r : r, unit), diameter: across })],
    parts: asked(
      [
        solidPart({
          id: 'a',
          kind: 'exact',
          answer: String(box),
          unit: cubic(unit),
          hint: 'Type a whole number, like 43.',
          label: 'Block',
          ask: 'Find the volume of the block before the hole is drilled.',
          nudge: 'A block without a hole is a rectangular prism. Which three lengths does its volume need?',
          ruleCard: 'gss-hole',
          reveal: [`$${l} \\cdot ${w} \\cdot ${t} = ${shown({ n: box })}$`],
          wrongNote: 'Leave the hole aside. Multiply the length, the width and the thickness of the block.',
        },
        [
          pick('grs_area_volume_swapped', { n: l * w }, 'You multiplied two of the lengths. That is the area of the front of the block.'),
          pick('grs_area_volume_swapped', { n: 2 * (l * w + l * t + w * t) }, 'You added up the areas of all the faces. The question asks how much space the block fills.'),
        ]),
        { ...bore, nudge: 'What solid would fill the hole exactly, and which length is its height?', reveal: [...halved(r, across), ...bore.reveal], wrongNote: 'The hole is a cylinder. Its height is the thickness of the block.' },
      ],
      (id, before) =>
        solidPart(
          {
            id,
            kind: 'exact',
            answer: both(box, hole),
            sum: true,
            unit: cubic(unit),
            hint: 'Type the exact value. A π may stay in it, as in 43π or 47 + 43π.',
            label: 'What is left',
            ask: `Find the exact volume of the ${MATTER[thing] ?? 'material'} that is left.`,
            nudge: 'What happens to the volume of the block when the hole is drilled? Look at the two terms you get: can they be combined?',
            ruleCard: 'gss-hole',
            reveal: [...before, `Block minus hole: $${bothShown(box, hole)}$. One term has a π and the other does not, so this is the final form.`],
            wrongNote: 'Start from the full block and think about what the drill takes away. Keep the π in your answer.',
          },
          [
            { id: 'gss_hole_added', answer: both(box, hole, '+'), witness: 'You added the volume of the hole. Drilling takes material away.' },
            { id: 'gss_hole_ignored', answer: String(box), given: true, witness: 'You gave the volume of the block as if there were no hole.' },
            pick('gss_unlike_terms', pi(Math.abs(box - hole)), 'You subtracted the numbers and kept the π. Only one of the two terms has a π in it.'),
            pick('gss_unlike_terms', { n: Math.abs(box - hole) }, 'You subtracted the two numbers as if neither had a π. The volume of the hole is a number times π.'),
            { id: 'gss_hole_too_wide', answer: both(box, 4 * hole), witness: 'That is what comes out when the diameter of the hole goes in where the formula takes the radius.' },
          ],
        ),
      direct,
    ),
    params: { variant: 'drilled', r, l, w, t, unit, across: across === true, direct: direct === true },
  }
}

/** What each block is made of, for "the wood that is left". */
const MATTER: Record<string, string> = { 'wooden block': 'wood', 'steel block': 'steel', 'block of clay': 'clay', 'concrete block': 'concrete', 'block of stone': 'stone', 'block of ice': 'ice' }

// --- balls that just fit ----------------------------------------------------------------------------------------------

export interface Balls extends Setting {
  r: number
  balls: 1 | 2 | 3
}

export function ballDraft({ r, balls: n, unit, thing, across, direct, say }: Balls): PartsDraft {
  const h = 2 * r * n
  // Thirds of π.
  const [can, inside] = [3 * r * r * h, 4 * r ** 3 * n]
  const many = n > 1
  const word = ['', 'One', 'Two', 'Three'][n]!
  const unitWord = unit === 'in' ? 'inches' : unit
  const fits = many
    ? `${word} balls, each with ${round(r, unit, across)}, are stacked in a ${thing}. They fit exactly: they touch the bottom, the lid and the side all around.`
    : `A ball with ${round(r, unit, across)} fits exactly inside a ${thing}. It touches the bottom, the lid and the side all around.`
  return {
    title: many ? 'Balls in a cylinder' : 'A ball in a cylinder',
    prompt:
      say === 1
        ? `${an(thing)} in the shape of a cylinder holds ${many ? `a stack of ${word.toLowerCase()} balls, each` : 'one ball'} with ${round(r, unit, across)}. ${many ? 'The balls touch' : 'The ball touches'} the bottom, the lid and the side all around.`
        : `${fits} The ${thing} is a cylinder.`,
    figures: [ballFigure(n, { wide: mark(across ? 2 * r : r, unit), diameter: across })],
    parts: asked(
      [
        {
          ...cylinderStep('a', r, h, unit, across, cap(thing), {
            ask: `Find the volume of the ${thing} in terms of π.`,
            reveal: [`Height: ${many ? `each ball is $2 \\cdot ${r} = ${2 * r}$ ${unitWord} tall, and ${n} of them make $${n} \\cdot ${2 * r} = ${h}$` : `the ball is $2 \\cdot ${r} = ${h}$ ${unitWord} tall, and so is the ${thing}`}.`],
            slips: [
              pick('gss_ball_height', pi((r * r * h) / 2), n === 2 ? 'You used two radii as the height of the cylinder. Two balls are taller than that.' : `You took one radius as the height ${many ? 'of each ball' : 'of the ball'}. A ball is taller than that.`),
              ...(n === 3 ? [pick('gss_piece_missed', pi(2 * r ** 3), 'You used the height of one ball. Look at the figure again.')] : []),
            ],
          }),
          nudge: 'The base is a circle with the same radius as the ball. How tall does the cylinder have to be?',
          wrongNote: 'Find the height first: how tall is a ball? Then multiply the area of the base by the height.',
        },
        solidPart(
          {
            ...volumeBase('b', unit, third(inside)),
            label: many ? 'All the balls' : 'Ball',
            ask: many ? 'Find the volume of all the balls together in terms of π.' : 'Find the volume of the ball in terms of π.',
            nudge: many ? 'Find the volume of one ball first. Which formula belongs to a volume, and which power does it take?' : 'Which formula belongs to the volume of a ball, and which power of the radius does it take?',
            ruleCard: 'gss-sphere',
            // The space around two balls is as large as one ball, so there the line does not stop at one ball.
            reveal: n === 2 ? [`Two balls: $2 \\cdot \\frac{4}{3} \\cdot \\pi \\cdot ${r}^3 = \\frac{8}{3} \\cdot \\pi \\cdot ${shown({ n: r ** 3 })} = ${shown(third(inside))}$`] : many ? [`One ball: $\\frac{4}{3} \\cdot \\pi \\cdot ${r}^3 = ${shown(third(4 * r ** 3))}$`, `Times ${n}: $${shown(third(inside))}$`] : [`$\\frac{4}{3} \\cdot \\pi \\cdot ${r}^3 = ${shown(third(inside))}$`],
            wrongNote: many ? 'Work out one ball, check the power of the radius, and then count the balls.' : 'A volume takes the radius cubed. Check that power, and then the number in front of the π.',
          },
          [
            many && pick('gss_piece_missed', third(4 * r ** 3), 'You found one ball. The question asks for all of them.'),
            pick('grs_sphere_third_left_off', pi(inside), 'You have 4π times the radius cubed. The number in front was taken from the formula for the area.'),
            pick('grs_sphere_not_cubed', third(4 * r * r * n), 'You squared the radius. A volume takes one more factor of it.'),
            pick('grs_area_volume_swapped', pi(4 * r * r * n), 'You used the formula for the area of a sphere. The question asks what is inside.'),
            wrongRadius(third(8 * inside)),
            { ...NO_PI, answer: typed({ n: inside, d: 3 }) },
          ],
        ),
      ],
      (id, before) =>
        solidPart(
          {
            ...volumeBase(id, unit, third(can - inside)),
            label: 'Empty space',
            ask: `Find the volume of the empty space in the ${thing} in terms of π.`,
            nudge: many ? 'The cylinder holds the balls and the air around them. How do you get the air alone?' : 'The cylinder holds the ball and the air around it. How do you get the air alone?',
            ruleCard: 'gss-hole',
            reveal: [...before, `${before.length ? 'Empty space' : `The ${thing} minus the ${many ? 'balls' : 'ball'}`}: ${sumLine(can, inside, '-')}`],
            wrongNote: 'Compare the space in the whole cylinder with the space that is taken.',
          },
          [
            pick('gss_hole_added', third(can + inside), `You added the ${many ? 'balls' : 'ball'} to the cylinder. ${many ? 'They take' : 'It takes'} up room inside it.`),
            { ...pick('gss_hole_ignored', third(can), `You gave the volume of the whole cylinder, as if there were nothing in it.`), given: true },
            pick('gss_inside_for_empty', third(inside), `You gave the volume of the ${many ? 'balls' : 'ball'}, not of the space around ${many ? 'them' : 'it'}.`),
            many && pick('gss_piece_missed', third(can - 4 * r ** 3), 'You took only one ball away.'),
            wrongRadius(third(8 * (can - inside))),
            { ...NO_PI, answer: typed({ n: can - inside, d: 3 }) },
          ],
        ),
      direct,
    ),
    params: { variant: 'ball', r, balls: n, unit, across: across === true, direct: direct === true },
  }
}

// --- the draw -----------------------------------------------------------------------------------------------------------

type Plan = 'silo' | 'scoop' | 'capsule' | 'drilled' | 'ball'

/** The radius is the one of the solid (of the hole in a block); the height is the one of its cylinder, or of the cone. */
const THINGS: Record<Plan, readonly Thing[]> = {
  silo: [
    { name: 'toy rocket', r: [2, 6], tall: 50, slim: [2, 5] },
    { name: 'wax candle', r: [2, 8], tall: 35 },
    { name: 'wooden sculpture', r: [2, 25] },
    { name: 'stone monument', r: [60, 400] },
    { name: 'grain silo', r: [150, 900], slim: [0.8, 5] },
    { name: 'round tower', r: [180, 600], slim: [1.5, 5] },
    { name: 'water tower', r: [150, 900], slim: [0.8, 5] },
  ],
  scoop: [
    { name: 'ice cream cone', r: [2, 4], tall: 15, slim: [2, 5], units: ['cm'] },
    { name: 'wooden decoration', r: [2, 25] },
    { name: 'clay sculpture', r: [2, 25] },
    { name: 'plastic buoy', r: [10, 60] },
    { name: 'stone sculpture', r: [60, 300] },
    { name: 'floating buoy', r: [60, 300] },
    { name: 'concrete monument', r: [60, 600] },
  ],
  capsule: [
    { name: 'wooden toy', r: [2, 8], tall: 40 },
    { name: 'plastic container', r: [2, 25] },
    { name: 'foam float', r: [5, 25] },
    { name: 'gas tank', r: [60, 400] },
    { name: 'water tank', r: [60, 400] },
    { name: 'storage tank', r: [60, 400] },
  ],
  drilled: [
    { name: 'wooden block', r: [2, 8] },
    { name: 'steel block', r: [2, 6], units: ['cm'] },
    { name: 'block of clay', r: [2, 10] },
    { name: 'concrete block', r: [2, 16] },
    { name: 'block of stone', r: [2, 16] },
    { name: 'block of ice', r: [2, 16] },
  ],
  ball: [
    { name: 'can', r: [2, 9], tall: 40 },
    { name: 'gift box', r: [3, 26], tall: 80 },
    { name: 'jar', r: [2, 9], tall: 40 },
  ],
}

/**
 * A cylinder with radius 2 has the same number for its volume and its lateral area, a ball or half a ball with radius 3 for
 * its volume and its curved area: whoever takes the wrong formula there would be told that it is right.
 */
const SAME_NUMBER: Record<keyof typeof THINGS, readonly number[]> = { silo: [2], scoop: [3], capsule: [2, 3], drilled: [2], ball: [2, 3] }
const radii = (plan: keyof typeof THINGS, from: readonly number[]): number[] => from.filter((r) => !SAME_NUMBER[plan].includes(r))

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { silo: 20, scoop: 20, capsule: 20, drilled: 20, ball: 20 })
  // Balls in a can are things you can hold, and a block with a hole drilled by hand is not the size of a house.
  const unit = plan === 'ball' || plan === 'drilled' ? rng.pick(['cm', 'in'] as const) : rng.pick(UNITS)
  const base = { unit, say: rng.int(0, 1), across: rng.chance(0.25), direct: rng.chance(0.25) }
  /** A thing of this size; without one, the numbers are drawn again. */
  const told = (radius: number, height: number, make: (thing: string) => PartsDraft): PartsDraft | null => {
    const fit = thingsFor(THINGS[plan], radius, height, unit)
    return fit.length === 0 ? null : make(fit.includes('ice cream cone') ? 'ice cream cone' : rng.pick(fit))
  }
  // A cone and a hemisphere take a third: with a radius that three divides, no fraction is left.
  const r = rng.chance(0.7) ? rng.pick(radii(plan, [3, 6, 9, 12])) : rng.pick(radii(plan, [2, 4, 5, 7, 8]))
  if (plan === 'silo') {
    if (rng.chance(0.4)) {
      const [r0, up] = rng.pick(TRIPLES.filter(([a, b]) => a <= 9 && b <= 15 && b <= 3 * a))
      const side = rng.int(Math.max(4, r0), 20)
      return told(r0, side, (thing) => siloAreaDraft({ ...base, thing, r: r0, up, h: side }))
    }
    const up = rng.int(3, 12)
    const h = rng.int(4, 20)
    return up === h || up > 3 * r || h > 5 * r ? null : told(r, h, (thing) => siloVolumeDraft({ ...base, thing, r, h, up }))
  }
  if (plan === 'scoop') {
    const h = rng.int(Math.max(4, r), 20)
    return h > 5 * r || h === r ? null : told(r, h, (thing) => scoopDraft({ ...base, thing, r, h }))
  }
  if (plan === 'capsule') {
    const l = rng.int(Math.max(4, r), 20)
    return l > 6 * r || l === r ? null : told(r, l, (thing) => capsuleDraft({ ...base, thing, r, l }))
  }
  if (plan === 'drilled') {
    // The hole is at most two thirds of the shorter side across.
    const hole = rng.int(3, 6)
    const w = rng.int(3 * hole, 20)
    const l = rng.int(w, Math.min(24, 2 * w))
    const t = rng.int(4, 15)
    return told(hole, t, (thing) => drilledDraft({ ...base, thing, r: hole, l, w, t }))
  }
  const balls = rng.pick([1, 1, 2, 3] as const)
  const size = rng.chance(0.6) ? rng.pick(radii(plan, [3, 6, 9, 12])) : rng.pick(radii(plan, [2, 4, 5, 7, 8, 10]))
  return told(size, 2 * size * balls, (thing) => ballDraft({ ...base, thing, r: size, balls }))
}

export const COMPOSITE: PartsTemplate = {
  id: 'gss.composite',
  title: 'Joined and hollowed solids',
  description: 'Volumes and outside areas of solids made of pieces, and what is left when a piece is taken out.',
  draw,
}
