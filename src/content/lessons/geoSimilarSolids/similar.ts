/** gss.similar: lengths, areas and volumes of similar solids, a solid cut parallel to its base, and whether two are similar. */
import { planOf } from '@/content/parts/build'
import { gcd, reduced, thousandsTex } from '@/content/parts/format'
import type { Part, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { area, cubic, len, mark, pi, rootOf, settle, solidPart, square, UNITS, volume, type Unit } from '../geoRoundSolids/write'
import type { Marks } from '../geoRoundSolids/figures'
import { cutFigure, pairFigure, type Kind } from './figures'

/** Which length the problem gives. */
export type Measure = 'radius' | 'height' | 'slant height' | 'base edge'

const MANY: Record<Measure, string> = { radius: 'radii', height: 'heights', 'slant height': 'slant heights', 'base edge': 'base edges' }
const ONE: Record<Kind, string> = { cylinder: 'cylinder', cone: 'cone', sphere: 'sphere', pyramid: 'square pyramid', prism: 'rectangular prism' }

/** Spheres are always similar, so the word is left out there. */
const two = (kind: Kind): string => (kind === 'sphere' ? 'Two spheres' : `Two similar ${ONE[kind]}s`)

const RATIO_HINT = 'Type a ratio like 43:47 or a fraction like 43/47.'

/** Smaller first, or larger first. */
export interface Order {
  /** The scale factor of the smaller solid to the larger one, a : b in lowest terms with a < b. */
  a: number
  b: number
  /** The questions ask for the larger one to the smaller one. */
  down?: boolean
}

/** The two numbers in the order the question asks for. */
const ordered = ({ a, b, down }: Order): [number, number] => (down ? [b, a] : [a, b])
const direction = (down?: boolean): string => (down ? 'larger to smaller' : 'smaller to larger')

const typedRatio = (x: number, y: number): string => {
  const [p, q] = reduced(x, y)
  return `${p}:${q}`
}
const over = (x: number | string, y: number | string): string => `\\frac{${typeof x === 'number' ? thousandsTex(x) : x}}{${typeof y === 'number' ? thousandsTex(y) : y}}`
const slip = (id: string, x: number, y: number, witness: string): PartTrap => ({ id: id as PartTrap['id'], answer: typedRatio(x, y), witness })

const UPSIDE_DOWN = 'You turned the ratio around. Read which solid the question names first.'

/** The ratio of two lengths that the problem prints. */
function lengthsPart(id: string, x: number, y: number, name: string, ask: string, ruleCard = 'gss-similar', cancel = false): Part {
  const g = gcd(x, y)
  const [small, large] = [Math.min(x, y), Math.max(x, y)]
  return solidPart(
    {
      id,
      label: `Ratio of the ${name}`,
      ask,
      kind: 'exact',
      answer: typedRatio(x, y),
      ratio: true,
      hint: RATIO_HINT,
      nudge: 'Write the two lengths as a fraction, the first one named on top. Then see whether it can be reduced.',
      ruleCard,
      // Where the next ratio may turn out the same, the worked line stops one step early.
      reveal: [g === 1 ? `$${over(x, y)}$ cannot be reduced.` : cancel ? `$${over(x, y)}$: divide the top and the bottom by ${g}.` : `$${over(x, y)} = ${over(x / g, y / g)}$`],
      wrongNote: 'Take the two lengths from the problem, keep the order the question asks for, and reduce.',
    },
    [
      slip('geo_area_ratio_reversed', y, x, UPSIDE_DOWN),
      // The difference may be one of the printed lengths: then nothing can be read from it.
      ![small, large].includes(large - small) && { id: 'gss_added_same_amount', answer: String(large - small), witness: 'You subtracted the lengths. A ratio compares by dividing.' },
    ],
  )
}

/** The scale factor from the two given lengths. */
function factorLine(lengths: readonly [number, number] | undefined): string[] {
  if (!lengths) return []
  const [x, y] = lengths
  const [p, q] = reduced(x, y)
  return [`Scale factor: $${over(x, y)}${p === x ? '' : ` = ${over(p, q)}`}$`]
}

function areasPart(id: string, o: Order, name = 'total areas', lengths?: readonly [number, number], fromVolumes = false): Part {
  const [x, y] = ordered(o)
  return solidPart(
    {
      id,
      label: 'Ratio of the areas',
      ask: `Find the ratio of the ${name}, ${direction(o.down)}.`,
      kind: 'exact',
      answer: typedRatio(x * x, y * y),
      ratio: true,
      hint: RATIO_HINT,
      nudge: 'An area multiplies two lengths. What happens to it when every length is multiplied by the same number?',
      ruleCard: 'gss-similar',
      reveal: [...factorLine(lengths), `Square both numbers of the scale factor: $${over(`${x}^2`, `${y}^2`)} = ${over(x * x, y * y)}$`],
      wrongNote: 'Start from the ratio of the lengths in lowest terms, and think about how many lengths an area multiplies.',
    },
    [
      slip('geo_area_ratio_not_squared', x, y, 'You gave the ratio of the lengths. An area grows faster than a length.'),
      slip('gss_area_ratio_cubed', x ** 3, y ** 3, fromVolumes ? 'You gave the ratio of the volumes. An area grows more slowly than a volume.' : 'You cubed the ratio of the lengths. That is right for volumes, not for areas.'),
      slip('geo_area_ratio_reversed', y * y, x * x, UPSIDE_DOWN),
    ],
  )
}

function volumesPart(id: string, o: Order, fromAreas = false, lengths?: readonly [number, number]): Part {
  const [x, y] = ordered(o)
  return solidPart(
    {
      id,
      label: 'Ratio of the volumes',
      ask: `Find the ratio of the volumes, ${direction(o.down)}.`,
      kind: 'exact',
      answer: typedRatio(x ** 3, y ** 3),
      ratio: true,
      hint: RATIO_HINT,
      nudge: 'A volume multiplies three lengths. What happens to it when every length is multiplied by the same number?',
      ruleCard: 'gss-similar',
      reveal: [...factorLine(lengths), `Cube both numbers of the scale factor: $${over(`${x}^3`, `${y}^3`)} = ${over(x ** 3, y ** 3)}$`],
      wrongNote: 'Start from the ratio of the lengths in lowest terms, and think about how many lengths a volume multiplies.',
    },
    [
      slip('gss_volume_ratio_squared', x * x, y * y, fromAreas ? 'You gave the ratio of the areas. A volume grows faster than an area.' : 'You squared the ratio of the lengths. A volume multiplies one more length.'),
      slip('gss_volume_ratio_not_cubed', x, y, 'You gave the ratio of the lengths. A volume grows faster than a length.'),
      fromAreas && slip('geo_scale_from_areas_not_rooted', x ** 6, y ** 6, 'You cubed the ratio of the areas. The cube belongs to the ratio of the lengths.'),
      slip('geo_area_ratio_reversed', y ** 3, x ** 3, UPSIDE_DOWN),
    ],
  )
}

// --- two lengths given --------------------------------------------------------------------------------------------------

const markOf = (measure: Measure, text: string): Marks => (measure === 'radius' || measure === 'base edge' ? { wide: text } : measure === 'slant height' ? { slant: text } : { tall: text })

/** Radius (or half the base edge) over height, so that a figure looks like a solid of its kind. */
const SLIM: Record<Kind, number> = { cylinder: 0.45, cone: 0.5, sphere: 1, pyramid: 0.42, prism: 0.42 }

function pictured(kind: Kind, measure: Measure, x: number, y: number, unit: Unit): Pick<PartsDraft, 'figures' | 'givens'> {
  return {
    figures: [pairFigure(kind, x / y, SLIM[kind], markOf(measure, mark(x, unit)), markOf(measure, mark(y, unit)))],
    ...(4 * x < y ? { givens: ['The figure is not drawn to scale.'] } : {}),
  }
}

export interface Lengths extends Order {
  kind: Kind
  measure: Measure
  /** The lengths are g·a and g·b. */
  g: number
  unit: Unit
  say: number
}

function lengthWords({ kind, measure, a, b, g, unit, say }: Lengths): string {
  const [x, y] = [len(g * a, unit), len(g * b, unit)]
  if (say === 0) return `${two(kind)} have ${MANY[measure]} of ${x} and ${y}.`
  if (say === 1) return `The ${MANY[measure]} of ${two(kind).toLowerCase()} are ${x} and ${y}.`
  return `${two(kind)} have different sizes. The ${measure} of the smaller one is ${x}, and the ${measure} of the larger one is ${y}.`
}

export type Ratio = 'lengths' | 'areas' | 'volumes'

export function pairDraft(p: Lengths, asks: readonly Ratio[]): PartsDraft {
  const { kind, measure, a, b, g, unit } = p
  const [x, y] = ordered(p)
  return {
    title: 'Ratios of similar solids',
    prompt: lengthWords(p),
    ...pictured(kind, measure, g * a, g * b, unit),
    parts: settle(
      asks.map((ask, i) => {
        const id = 'abc'[i]!
        // Without a question about the lengths, the first worked line finds the scale factor.
        const first = i === 0 ? ([g * x, g * y] as const) : undefined
        if (ask === 'lengths') return lengthsPart(id, g * x, g * y, MANY[measure], `Find the ratio of the ${MANY[measure]}, ${direction(p.down)}.`)
        return ask === 'areas' ? areasPart(id, p, kind === 'sphere' ? 'areas' : 'total areas', first) : volumesPart(id, p, false, first)
      }),
    ),
    params: { variant: 'pair', kind, measure, a, b, g, unit, down: p.down === true, asks: asks.join(' ') },
  }
}

// --- back from two areas or two volumes ----------------------------------------------------------------------------------

export interface Measured extends Order {
  kind: Kind
  /** The areas are k·a² and k·b², the volumes k·a³ and k·b³. */
  k: number
  unit: Unit
  say: number
}

const ROUND: readonly Kind[] = ['cylinder', 'cone', 'sphere']

function backPart(o: Order, k: number, power: 2 | 3, name: 'areas' | 'volumes'): Part {
  const [x, y] = ordered(o)
  const [p, q] = [x ** power, y ** power]
  const roots = rootOf(x * y)
  return solidPart(
    {
      id: 'a',
      label: 'Scale factor',
      ask: `Find the scale factor, ${direction(o.down)}.`,
      kind: 'exact',
      answer: typedRatio(x, y),
      ratio: true,
      hint: RATIO_HINT,
      nudge: `The scale factor is the ratio of two matching lengths. Reduce the ratio of the ${name} first. Then ask which power has to be undone.`,
      ruleCard: 'gss-similar',
      reveal: [
        k === 1 ? `Ratio of the ${name}: $${over(p, q)}$` : `Reduce the ratio of the ${name}: $${over(k * p, k * q)} = ${over(p, q)}$`,
        power === 2 ? `Take square roots: $${over(`\\sqrt{${p}}`, `\\sqrt{${q}}`)} = ${over(x, y)}$` : `Take cube roots: $${p} = ${x}^3$ and $${q} = ${y}^3$, so the scale factor is $${over(x, y)}$.`,
      ],
      wrongNote: `Write the ratio of the ${name}, reduce it, and go back to lengths from there.`,
    },
    power === 2
      ? [
          slip('geo_scale_from_areas_not_rooted', p, q, 'You gave the ratio of the areas. The scale factor compares lengths.'),
          slip('geo_area_ratio_reversed', y, x, UPSIDE_DOWN),
        ]
      : [
          slip('gss_volume_ratio_not_rooted', p, q, 'You gave the ratio of the volumes. The scale factor compares lengths.'),
          // √(x³/y³) = x√(xy)/y².
          { id: 'gss_volume_ratio_not_rooted', answer: rootText(x * roots.n, roots.rad, y * y), witness: 'You took square roots. Those undo a square, and a volume multiplies three lengths.' },
          slip('geo_area_ratio_reversed', y, x, UPSIDE_DOWN),
        ],
  )
}

/** n√rad/d, reduced, as she types it. */
function rootText(n: number, rad: number, d: number): string {
  const [p, q] = reduced(n, d)
  if (rad === 1) return q === 1 ? String(p) : `${p}/${q}`
  const top = `${p === 1 ? '' : p}√${rad}`
  return q === 1 ? top : `(${top})/${q}`
}

export function fromAreasDraft(p: Measured): PartsDraft {
  const { kind, a, b, k, unit, say } = p
  const round = ROUND.includes(kind)
  const of = (n: number): string => area(round ? pi(k * n * n) : k * n * n, unit)
  const name = kind === 'sphere' ? 'areas' : 'total areas'
  return {
    title: 'Similar solids: back from the areas',
    prompt: say === 0 ? `${two(kind)} have ${name} of ${of(a)} and ${of(b)}.` : `The ${name} of ${two(kind).toLowerCase()} are ${of(a)} and ${of(b)}.`,
    parts: settle([backPart(p, k, 2, 'areas'), volumesPart('b', p, true)]),
    params: { variant: 'fromAreas', kind, a, b, k, unit, down: p.down === true },
  }
}

export function fromVolumesDraft(p: Measured): PartsDraft {
  const { kind, a, b, k, unit, say } = p
  const round = ROUND.includes(kind)
  const of = (n: number): string => volume(round ? pi(k * n ** 3) : k * n ** 3, unit)
  return {
    title: 'Similar solids: back from the volumes',
    prompt: say === 0 ? `${two(kind)} have volumes of ${of(a)} and ${of(b)}.` : `The volumes of ${two(kind).toLowerCase()} are ${of(a)} and ${of(b)}.`,
    parts: settle([backPart(p, k, 3, 'volumes'), areasPart('b', p, undefined, undefined, true)]),
    params: { variant: 'fromVolumes', kind, a, b, k, unit, down: p.down === true },
  }
}

// --- the other one -------------------------------------------------------------------------------------------------------

export interface Other extends Lengths {
  what: 'area' | 'volume'
  /** The areas are m·a² and m·b², the volumes m·a³ and m·b³. `down` asks for the smaller one. */
  m: number
}

export function otherDraft(p: Other): PartsDraft {
  const { kind, measure, a, b, g, unit, what, m, down } = p
  const e = what === 'area' ? 2 : 3
  // From the solid that is known (x) to the one that is asked for (y).
  const [x, y] = down ? [b, a] : [a, b]
  const [given, answer] = [m * x ** e, m * y ** e]
  const show = what === 'area' ? area : volume
  const word = what === 'area' ? 'total area' : 'volume'
  const slipTo = (id: string, power: number, witness: string): PartTrap => {
    const [n, d] = power >= 0 ? reduced(given * y ** power, x ** power) : reduced(given * x ** -power, y ** -power)
    return { id: id as PartTrap['id'], answer: d === 1 ? String(n) : `${n}/${d}`, witness }
  }
  const added = given + g * (y - x)
  return {
    title: 'Similar solids: find the other one',
    prompt: `${lengthWords(p)} The ${word} of the ${down ? 'larger' : 'smaller'} one is ${show(given, unit)}.`,
    ...pictured(kind, measure, g * a, g * b, unit),
    parts: [
      solidPart(
        {
          id: 'a',
          label: what === 'area' ? 'Total area' : 'Volume',
          ask: `Find the ${word} of the ${down ? 'smaller' : 'larger'} ${ONE[kind]}.`,
          kind: 'exact',
          answer: String(answer),
          unit: what === 'area' ? square(unit) : cubic(unit),
          hint: 'Type a whole number or a fraction like 43/2.',
          nudge: `Find the factor that takes every length of the known solid to the other one. How many times does that factor go into ${what === 'area' ? 'an area' : 'a volume'}?`,
          ruleCard: 'gss-similar',
          reveal: [`Factor for lengths: $${over(g * y, g * x)}${g === 1 ? '' : x === 1 ? ` = ${y}` : ` = ${over(y, x)}`}$`, `Factor for ${what}s: $${x === 1 ? `${y}^${e} = ${y ** e}` : `(${over(y, x)})^${e} = ${over(y ** e, x ** e)}`}$`, `$${thousandsTex(given)} \\cdot ${x === 1 ? y ** e : over(y ** e, x ** e)} = ${thousandsTex(answer)}$`],
          wrongNote: `Find the factor for the lengths first. Then find the factor for the ${what}s, and multiply.`,
        },
        what === 'area'
          ? [
              slipTo('geo_area_ratio_not_squared', 1, 'You multiplied by the factor for the lengths. An area grows or shrinks by more than that.'),
              slipTo('gss_area_ratio_cubed', 3, 'You used the factor three times. That is right for a volume, not for an area.'),
              slipTo('geo_area_ratio_reversed', -2, 'You went the wrong way: from the solid you know, this leads away from the other one.'),
              added > 0 && { id: 'gss_added_same_amount', answer: String(added), witness: 'You carried the difference of the lengths over to the areas. Similar solids grow by a factor, not by an amount.' },
            ]
          : [
              slipTo('gss_volume_ratio_not_cubed', 1, 'You multiplied by the factor for the lengths. A volume grows or shrinks by more than that.'),
              slipTo('gss_volume_ratio_squared', 2, 'You used the factor twice. That is right for an area, not for a volume.'),
              slipTo('geo_area_ratio_reversed', -3, 'You went the wrong way: from the solid you know, this leads away from the other one.'),
              added > 0 && { id: 'gss_added_same_amount', answer: String(added), witness: 'You carried the difference of the lengths over to the volumes. Similar solids grow by a factor, not by an amount.' },
            ],
      ),
    ],
    params: { variant: 'other', kind, measure, a, b, g, unit, what, m, down: down === true },
  }
}

/**
 * How large an area or a volume can be next to the square or the cube of the given length, for solids of ordinary shape:
 * a cylinder with radius 3 cannot have a volume of 4.
 */
const ROOM: Record<string, { area: [number, number]; volume: [number, number] }> = {
  'cylinder radius': { area: [10, 31], volume: [2, 12] },
  'cylinder height': { area: [2, 12], volume: [0.25, 3] },
  'cone radius': { area: [7.5, 15], volume: [0.8, 4] },
  'cone height': { area: [1.5, 9], volume: [0.12, 1.4] },
  'pyramid height': { area: [1.4, 6], volume: [0.1, 0.7] },
  'pyramid base edge': { area: [2.4, 6], volume: [0.25, 0.9] },
  'prism height': { area: [3, 12], volume: [0.25, 3] },
}

// --- a solid cut parallel to its base ------------------------------------------------------------------------------------

export interface Cut {
  kind: 'cone' | 'pyramid'
  a: number
  b: number
  g: number
  unit: Unit
  say: number
}

export function cutDraft({ kind, a, b, g, unit, say }: Cut, asks: readonly ('whole' | 'below')[]): PartsDraft {
  const [small, all] = [a ** 3, b ** 3]
  const rest = all - small
  const part = (ask: 'whole' | 'below', id: string): Part =>
    ask === 'whole'
      ? solidPart(
          {
            id,
            label: 'Small to whole',
            ask: `Find the ratio of the volumes, small ${kind} to whole ${kind}.`,
            kind: 'exact',
            answer: typedRatio(small, all),
            ratio: true,
            hint: RATIO_HINT,
            nudge: `The small ${kind} on top and the whole ${kind} are similar. Which two matching lengths do you know?`,
            ruleCard: 'gss-cut',
            reveal: [`Heights, small to whole: $${over(g * a, g * b)}${g === 1 ? '' : ` = ${over(a, b)}`}$`, `Cube both numbers: $${over(`${a}^3`, `${b}^3`)} = ${over(small, all)}$`],
            wrongNote: 'Compare the two heights that start at the point on top. Then go from lengths to volumes.',
          },
          [
            slip('gss_volume_ratio_squared', a * a, b * b, 'You squared the ratio of the heights. A volume multiplies one more length.'),
            slip('gss_volume_ratio_not_cubed', a, b, 'You gave the ratio of the heights. A volume grows faster than a length.'),
            slip('geo_part_to_part_for_whole', small, rest, `You compared the small ${kind} with the piece below it. The question asks for the whole ${kind}.`),
            slip('geo_area_ratio_reversed', all, small, UPSIDE_DOWN),
          ],
        )
      : solidPart(
          {
            id,
            label: 'Small to the piece below',
            ask: `Find the ratio of the volumes, small ${kind} to the piece below it.`,
            kind: 'exact',
            answer: typedRatio(small, rest),
            ratio: true,
            hint: RATIO_HINT,
            nudge: `Think of the whole ${kind} as a number of equal parts. How many of them are in the small ${kind}, and how many are left for the piece below?`,
            ruleCard: 'gss-cut',
            reveal: [
              ...(id === 'a' ? [`Heights, small to whole: $${over(g * a, g * b)}${g === 1 ? '' : ` = ${over(a, b)}`}$, so the volumes are $${over(`${a}^3`, `${b}^3`)} = ${over(small, all)}$`] : []),
              `The piece below has $${all} - ${small} = ${rest}$ of the ${all} parts, so the ratio is $${over(small, rest)}$.`,
            ],
            wrongNote: `The piece below is what remains when the small ${kind} is taken away from the whole one.`,
          },
          [
            slip('gss_whole_for_piece', small, all, `You compared the small ${kind} with the whole ${kind}. The question asks for the piece below.`),
            slip('gss_whole_for_piece', a, b, 'You gave the ratio of the two heights. The question asks for volumes, and for the piece below.'),
            // Cut at half the height, both pieces are equally tall, cubed or not.
            b === 2 * a
              ? slip('gss_piece_not_similar', 1, 1, 'You treated the two pieces as equal. They are equally tall, but they do not have the same shape.')
              : slip('gss_piece_not_similar', small, (b - a) ** 3, 'You cubed the heights of the two pieces.'),
            b !== 2 * a && slip('gss_piece_not_similar', a, b - a, 'You compared the heights of the two pieces. The question asks for volumes.'),
            slip('gss_volume_ratio_squared', a * a, b * b - a * a, 'You squared the heights before you took the small part away. A volume multiplies one more length.'),
            slip('gss_whole_for_piece', a * a, b * b, `You squared the ratio of the two heights, and you compared the small ${kind} with the whole ${kind}. The question asks for volumes, and for the piece below.`),
            slip('geo_area_ratio_reversed', rest, small, UPSIDE_DOWN),
          ],
        )
  const [s, w] = [len(g * a, unit), len(g * b, unit)]
  const shape = kind === 'cone' ? 'cone' : 'square pyramid'
  return {
    title: kind === 'cone' ? 'A cone cut in two' : 'A pyramid cut in two',
    prompt:
      say === 0
        ? `A plane parallel to the base cuts a ${shape} into two pieces. The small ${kind} on top is ${s} tall, and the whole ${kind} is ${w} tall.`
        : `The top of a ${shape} is cut off by a plane parallel to its base. The whole ${kind} had a height of ${w}. The piece that came off is a small ${kind} with a height of ${s}.`,
    figures: [cutFigure(kind, a / b, kind === 'cone' ? 0.42 : 0.36, mark(g * a, unit), mark(g * b, unit))],
    parts: settle(asks.map((ask, i) => part(ask, 'ab'[i]!))),
    params: { variant: 'cut', kind, a, b, g, unit, asks: asks.join(' ') },
  }
}

// --- similar or not ------------------------------------------------------------------------------------------------------

export interface Check {
  kind: 'cylinder' | 'cone'
  first: readonly [r: number, h: number]
  second: readonly [r: number, h: number]
  unit: Unit
  /** "No" stands first. */
  noFirst?: boolean
}

export function checkDraft({ kind, first: [r, h], second: [R, H], unit, noFirst }: Check): PartsDraft {
  const alike = r * H === R * h
  const evenly = R - r === H - h
  const yes = { id: 'yes', text: 'Yes, they are similar' }
  const no = { id: 'no', text: 'No, they are not similar' }
  const [p, q] = [reduced(r, R), reduced(h, H)]
  return {
    title: 'Similar or not?',
    prompt: `The first ${kind} has a radius of ${len(r, unit)} and a height of ${len(h, unit)}. The second ${kind} has a radius of ${len(R, unit)} and a height of ${len(H, unit)}.`,
    parts: [
      lengthsPart('a', r, R, 'radii', 'Find the ratio of the radii, first to second.', 'gss-check', true),
      lengthsPart('b', h, H, 'heights', 'Find the ratio of the heights, first to second.', 'gss-check', true),
      solidPart(
        {
          id: 'c',
          label: 'Similar?',
          ask: `Are the two ${kind}s similar?`,
          kind: 'choice',
          choices: noFirst ? [no, yes] : [yes, no],
          answer: alike ? 'yes' : 'no',
          nudge: `One ${kind} is an enlargement of the other when a single factor takes care of every length. What do your two ratios say about that?`,
          ruleCard: 'gss-check',
          reveal: [`Radii: $${over(r, R)} = ${over(...p)}$. Heights: $${over(h, H)} = ${over(...q)}$.`, alike ? 'The two ratios are equal, so every length changes by the same factor.' : 'The two ratios are different, so no single factor fits both lengths.'],
          wrongNote: 'Compare your two ratios.',
        },
        [
          alike
            ? { id: 'gss_added_same_amount', answer: 'no', witness: 'From one solid to the other, the radius and the height do not change by the same amount. That is not the test: compare the two ratios.' }
            : evenly
              ? { id: 'gss_added_same_amount', answer: 'yes', witness: 'From one solid to the other, the radius and the height change by the same amount. That is not the test: compare the two ratios.' }
              : { id: 'gss_same_kind_similar', answer: 'yes', witness: `Both solids are ${kind}s, but that alone does not make them similar. Compare the two ratios.` },
        ],
      ),
    ],
    params: { variant: 'check', kind, r, h, R, H, unit, alike, evenly },
  }
}

// --- the draw --------------------------------------------------------------------------------------------------------------

/** Scale factors in lowest terms, from 1 to 6. */
export const FACTORS: readonly (readonly [number, number])[] = [1, 2, 3, 4, 5].flatMap((a) => [2, 3, 4, 5, 6].filter((b) => b > a && gcd(a, b) === 1).map((b) => [a, b] as const))

/** `alike`: similar. `even`: not similar, with equal differences. `other`: not similar, with different ones. */
function drawCheck(rng: Rng, unit: Unit, sort: 'alike' | 'even' | 'other'): PartsDraft | null {
  const [a, b] = rng.pick(FACTORS)
  const [g, j] = [rng.int(2, 5), rng.int(2, 6)]
  const [r, R] = [g * a, g * b]
  let [h, H] = [j * a, j * b]
  if (sort !== 'alike') {
    h = rng.int(3, 24)
    H = sort === 'even' ? h + (R - r) : h + rng.int(2, 12)
    if (r * H === R * h || gcd(h, H) === 1 || (sort === 'other' && H - h === R - r)) return null
  }
  // r = h would make equal ratios and equal differences the same thing.
  if (R > 15 || H > 30 || r === h || h > 5 * r || 4 * h < r || r < 2 || h < 3) return null
  const flip = rng.chance(0.4)
  const [one, two_]: (readonly [number, number])[] = [[r, h], [R, H]]
  return checkDraft({ kind: rng.pick(['cylinder', 'cone'] as const), first: flip ? two_! : one!, second: flip ? one! : two_!, unit, noFirst: rng.chance(0.5) })
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { pair: 20, fromAreas: 15, fromVolumes: 15, other: 20, cut: 15, alike: 7.5, even: 3.75, unlike: 3.75 })
  const unit = rng.pick(UNITS)
  if (plan === 'alike' || plan === 'even') return drawCheck(rng, unit, plan)
  if (plan === 'unlike') return drawCheck(rng, unit, 'other')
  const [a, b] = rng.pick(FACTORS)
  const down = rng.chance(0.4)
  const say = rng.int(0, 1)
  if (plan === 'cut') {
    const g = rng.int(2, 6)
    if (g * b > 30) return null
    return cutDraft({ kind: rng.pick(['cone', 'cone', 'pyramid'] as const), a, b, g, unit, say }, rng.pick([['whole', 'below'], ['whole', 'below'], ['whole'], ['below']] as const))
  }
  if (plan === 'fromAreas') {
    const kind = rng.pick(['cylinder', 'cone', 'sphere', 'pyramid', 'prism'] as const)
    // The area of a sphere with a whole or half radius is a square number of π.
    const k = kind === 'sphere' ? rng.pick([4, 16, 36]) : rng.int(kind === 'cylinder' || kind === 'cone' ? 3 : 10, 30)
    return fromAreasDraft({ kind, a, b, down, k, unit, say })
  }
  if (plan === 'fromVolumes') {
    const kind = rng.pick(['cylinder', 'cone', 'pyramid', 'prism'] as const)
    const k = rng.int(2, 12)
    return k * b ** 3 > 2000 ? null : fromVolumesDraft({ kind, a, b, down, k, unit, say })
  }
  const g = rng.int(2, 6)
  if (g * b > 30) return null
  const words = { a, b, down, g, unit, say: rng.int(0, 2) }
  if (plan === 'pair') {
    const [kind, measure] = rng.pick([['cylinder', 'radius'], ['cylinder', 'height'], ['cone', 'radius'], ['cone', 'height'], ['cone', 'slant height'], ['sphere', 'radius'], ['pyramid', 'height'], ['pyramid', 'base edge'], ['prism', 'height']] as const)
    return pairDraft({ ...words, kind, measure }, rng.pick([['lengths', 'areas', 'volumes'], ['lengths', 'areas', 'volumes'], ['areas', 'volumes'], ['lengths', 'areas'], ['volumes']] as const))
  }
  const [kind, measure] = rng.pick([['cylinder', 'radius'], ['cylinder', 'height'], ['cone', 'radius'], ['cone', 'height'], ['pyramid', 'height'], ['pyramid', 'base edge'], ['prism', 'height']] as const)
  const what = rng.pick(['volume', 'volume', 'area'] as const)
  const [lo, hi] = ROOM[`${kind} ${measure}`]![what]
  const unitSize = g ** (what === 'area' ? 2 : 3)
  const [from, to] = [Math.ceil(lo * unitSize), Math.floor(hi * unitSize)]
  if (from > to) return null
  const m = rng.int(Math.max(2, from), Math.max(2, to))
  return m * b ** (what === 'area' ? 2 : 3) > 6000 ? null : otherDraft({ ...words, kind, measure, what, m })
}

export const SIMILAR: PartsTemplate = {
  id: 'gss.similar',
  title: 'Similar solids',
  description: 'Ratios of lengths, areas and volumes, back from areas and volumes, a cone cut parallel to its base, and whether two solids are similar.',
  draw,
}
