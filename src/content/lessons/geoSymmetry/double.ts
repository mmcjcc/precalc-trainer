/**
 * gsy.double: a point reflected in two parallel lines of the grid, and what two or three reflections make in general.
 *
 * What the words always hold: the point and the two lines in order ("P(1, 3) ... x = 2 ... x = 5"), or two parallel lines
 * and the distance between them, or two crossing lines and the acute angle between them, or a third line: parallel to two
 * others with both distances, or perpendicular to both.
 */
import { makePart, planOf } from '@/content/parts/build'
import { article, DEGREES_HINT } from '@/content/parts/format'
import type { Part, PartChoice, PartsDraft, PartsFigure, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { GeoPoint, GeoSegment } from '@/shared/types'
import { across, grid, mirrorSlips, mirrorWords, onGrid, other, pointTex, POINTS, reflect, reflectWork, same, slide, typed, type Mirror, type XY } from './plane'

const POINT_HINT = 'Type the two coordinates with a comma between them, like (43, −47).'

/** Across the first line, then across the second one. */
export function pointsDraft(name: string, p: XY, first: Mirror, second: Mirror): PartsDraft {
  const one = reflect(p, first)
  const two = reflect(one, second)
  const gap = second.at - first.at
  const level = first.of === 'y'
  return {
    title: 'Two reflections, one after the other',
    prompt: `$${name}${pointTex(p)}$ is reflected across ${mirrorWords(first)}. Then its image $${name}'$ is reflected across ${mirrorWords(second)}.`,
    figures: [grid([{ name, at: p }], [first, second], `A grid with point ${name} and two ${level ? 'horizontal' : 'vertical'} lines.`)],
    parts: [
      makePart(
        {
          id: 'a',
          label: `First image ${name}′`,
          ask: `Find $${name}'$, the image after the first reflection.`,
          kind: 'point',
          answer: one.map(String),
          as: 'point',
          hint: POINT_HINT,
          nudge: `How far is ${name} from the first line? The image is just as far on the other side.`,
          ruleCard: 'gsy-mirror',
          reveal: [reflectWork(p, first, `${name}'`)],
          wrongNote: 'Count the squares from the point straight to the line, then go on just as far behind it.',
        },
        mirrorSlips(p, first),
      ),
      makePart(
        {
          id: 'b',
          label: `Second image ${name}″`,
          ask: `Find $${name}''$, the image of $${name}'$ after the second reflection.`,
          kind: 'point',
          answer: two.map(String),
          as: 'point',
          hint: POINT_HINT,
          nudge: `Now start from ${name}′. How far is it from the second line, and on which side?`,
          ruleCard: 'gsy-mirror',
          reveal: [
            reflectWork(one, second, `${name}''`),
            `$${name}''$ is $${Math.abs(2 * gap)}$ units from $${name}$. The two lines are $${Math.abs(gap)}$ ${Math.abs(gap) === 1 ? 'unit' : 'units'} apart, so the point moved twice that far.`,
          ],
          wrongNote: `Start from ${name}′, not from ${name}. Count the squares to the second line, then go on just as far behind it.`,
        },
        [
          { id: 'geo_compose_wrong_order', answer: typed(reflect(reflect(p, second), first)), witness: 'You reflected in the two lines in the other order. The point goes across the first line first.' },
          { id: 'gsy_double_missed', answer: typed(slide(p, first.of, gap)), witness: `You moved ${name} by the distance between the two lines. Two reflections move it farther than that.` },
          { id: 'gsy_started_over', answer: typed(reflect(p, second)), witness: `You reflected ${name} itself in the second line. The second reflection starts from ${name}′.` },
          ...mirrorSlips(one, second),
        ],
      ),
    ],
    cards: ['gsy-two-lines'],
    params: { x: p[0], y: p[1], of: first.of, first: first.at, second: second.at, variant: 'points' },
  }
}

// --- the single motion that does the same ------------------------------------------------------------------------

type Motion = 'translation' | 'rotation' | 'reflection' | 'glide'
/** After two reflections the first two can be right, after three the last two. */
const MOTIONS: readonly (PartChoice & { id: Motion })[] = [
  { id: 'translation', text: 'A translation' },
  { id: 'rotation', text: 'A rotation' },
  { id: 'reflection', text: 'A reflection' },
  { id: 'glide', text: 'A glide reflection' },
]

const TWICE = 'That motion leaves a mirror image of the figure. Here the second reflection undoes the mirror image that the first one made.'
const THREE = 'That motion never leaves a mirror image. Here the second reflection undoes the mirror image that the first one made, but then there is a third one.'
const FIRST_TWO = 'That is what the first two lines make together. The third one has not been used yet.'

/** The lines by name, in the order they are used, and what each wrong motion misses. */
function motionPart(right: Motion, lines: readonly string[], choices: readonly PartChoice[]): Part {
  const [m, n, p] = lines
  const facts: Record<Motion, { reveal: string[]; slips: PartTrap[] }> = {
    translation: {
      reveal: ['The second reflection undoes the mirror image that the first one made, so the figure is only moved.', `$${m}$ and $${n}$ never meet, so there is no point to turn around. The figure slides: it is a translation.`],
      slips: [
        { id: 'gsy_motion_swapped', answer: 'rotation', witness: 'A figure turns around a fixed point. These two lines have no point in common.' },
        { id: 'gsy_flip_left', answer: 'reflection', witness: TWICE },
        { id: 'gsy_flip_left', answer: 'glide', witness: TWICE },
      ],
    },
    rotation: {
      reveal: ['The second reflection undoes the mirror image that the first one made, so the figure is only moved.', `The point where $${m}$ and $${n}$ cross stays where it is both times. The figure turns around it: it is a rotation.`],
      slips: [
        { id: 'gsy_motion_swapped', answer: 'translation', witness: 'In a slide every point moves. Here the point where the lines cross stays where it is.' },
        { id: 'gsy_flip_left', answer: 'reflection', witness: TWICE },
        { id: 'gsy_flip_left', answer: 'glide', witness: TWICE },
      ],
    },
    reflection: {
      reveal: [`The first two reflections slide the figure straight across the lines. The third one flips it, so the last figure is a mirror image.`, `The slide goes straight across $${p}$, not along it. So it only changes where the mirror stands: the whole is one flip over a line parallel to these three, a reflection.`],
      slips: [
        { id: 'gsy_third_line_left_out', answer: 'translation', witness: FIRST_TWO },
        { id: 'gsy_flip_left', answer: 'rotation', witness: THREE },
        { id: 'gsy_slide_across', answer: 'glide', witness: `The first two lines do slide the figure, but straight across ${p}. In that motion the slide has to run along the line of the flip.` },
      ],
    },
    glide: {
      reveal: [`The first two reflections slide the figure straight across $${m}$ and $${n}$. That is along $${p}$, because $${p}$ is perpendicular to both.`, `Then the figure is flipped over $${p}$. A slide along a line and a flip over the same line: it is a glide reflection.`],
      slips: [
        { id: 'gsy_third_line_left_out', answer: 'translation', witness: FIRST_TWO },
        { id: 'gsy_flip_left', answer: 'rotation', witness: THREE },
        { id: 'gsy_slide_left_out', answer: 'reflection', witness: `The flip over ${p} is only a part of it. The first two lines moved the figure as well.` },
      ],
    },
  }
  return makePart(
    {
      id: 'a',
      label: p ? 'One motion instead of three' : 'One motion instead of two',
      ask: 'Which single motion takes the first figure straight to the last one?',
      kind: 'choice',
      answer: right,
      choices: [...choices],
      nudge: `Sketch a flag and reflect it ${p ? 'three times' : 'twice'}. Is the last flag a mirror image of the first one? Does its pole still point the same way?`,
      ruleCard: p ? 'gsy-three-lines' : 'gsy-two-lines',
      reveal: facts[right].reveal,
      wrongNote: 'Ask two questions: is the last figure a mirror image, and is there a point that never moves?',
    },
    facts[right].slips,
  )
}

export type Unit = 'cm' | 'm' | 'in' | 'ft'
export interface Scene {
  /** "A flag", "Triangle ABC". */
  thing: string
  lines: readonly [string, string]
  /** The third line, where there is one. */
  third: string
  /** How the picture is turned, in degrees. */
  tilt: number
  choices: readonly PartChoice[]
}

const story = ({ thing, lines: [m, n] }: Scene): string => `${thing} is reflected across $${m}$, and then its image is reflected across $${n}$.`
const longStory = ({ thing, lines: [m, n], third }: Scene): string => `${thing} is reflected across $${m}$, then its image across $${n}$, and then that image across $${third}$.`

const at = (id: string, r: number, deg: number, from: XY = [0, 0]): GeoPoint => ({ id, x: from[0] + r * Math.cos((deg * Math.PI) / 180), y: from[1] + r * Math.sin((deg * Math.PI) / 180), label: '' })

/** A line's name, written beside a short piece of it: the figure check measures the label of a segment against everything else. */
const nameOn = (from: string, to: string, name: string): GeoSegment => ({ from, to, label: name })

function parallelFigure({ lines: [m, n], tilt }: Scene, label: string): PartsFigure {
  const foot = at('G', 3, tilt - 90)
  const ends = (name: string, from: XY): GeoPoint[] => [at(`${name}1`, 2, tilt + 180, from), at(`${name}2`, 2, tilt, from), at(`${name}3`, 1.2, tilt + 180, from)]
  return {
    kind: 'geo',
    spec: {
      ariaLabel: `Two parallel lines ${m} and ${n}, ${label} apart.`,
      points: [at('F', 0, 0), foot, ...ends('M', [0, 0]), ...ends('N', [foot.x, foot.y])],
      lines: [{ through: ['M1', 'M2'], arrows: 1 }, { through: ['N1', 'N2'], arrows: 1 }],
      segments: [{ from: 'F', to: 'G', label, dashed: true }, nameOn('M1', 'M3', m), nameOn('N1', 'N3', n)],
      angles: [{ vertex: 'F', from: 'G', to: 'M2', right: true }],
    },
  }
}

export function parallelDraft(d: number, unit: Unit, scene: Scene): PartsDraft {
  const [m, n] = scene.lines
  return {
    title: 'Two reflections as one motion',
    prompt: `Lines $${m}$ and $${n}$ are parallel and $${d}$ ${unit} apart. ${story(scene)}`,
    figures: [parallelFigure(scene, `${d} ${unit}`)],
    parts: [
      motionPart('translation', scene.lines, scene.choices),
      makePart(
        {
          id: 'b',
          label: 'How far it moves',
          ask: 'How far is each point of the last figure from where it started?',
          kind: 'exact',
          answer: `${2 * d}`,
          unit,
          hint: 'Type a whole number, like 43.',
          nudge: 'Follow one point that starts on the first line. Where does each reflection take it?',
          ruleCard: 'gsy-two-lines',
          reveal: [`A point on $${m}$ stays there the first time. The second time it goes $${d}$ ${unit} to $${n}$ and $${d}$ ${unit} beyond: $2 \\cdot ${d} = ${2 * d}$ ${unit}.`],
          wrongNote: 'Take a point on the first line and follow it through both reflections.',
        },
        [{ id: 'gsy_double_missed', answer: `${d}`, given: true, witness: 'That is the distance between the two lines. Follow one point: it goes farther than that.' }],
      ),
    ],
    params: { d, unit, variant: 'parallel' },
  }
}

function crossingFigure({ lines: [m, n], tilt }: Scene, theta: number): PartsFigure {
  return {
    kind: 'geo',
    spec: {
      ariaLabel: `Two lines ${m} and ${n} that cross at ${article(theta)} ${theta} degree angle.`,
      points: [at('O', 0, 0), at('M1', 3, tilt + 180), at('M2', 3, tilt), at('N1', 3, tilt + theta + 180), at('N2', 3, tilt + theta), at('M3', 2.2, tilt + 180), at('N3', 2.2, tilt + theta)],
      lines: [{ through: ['M1', 'M2'] }, { through: ['N1', 'N2'] }],
      // Each name on the outer side of the half where its line is the upper one.
      segments: [nameOn('M1', 'M3', m), nameOn('N3', 'N2', n)],
      angles: [{ vertex: 'O', from: 'M2', to: 'N2', label: `${theta}°`, radius: theta < 25 ? 46 : 30 }],
    },
  }
}

export function crossingDraft(theta: number, scene: Scene): PartsDraft {
  const [m, n] = scene.lines
  return {
    title: 'Two reflections as one motion',
    prompt: `Lines $${m}$ and $${n}$ cross, and the acute angle between them is $${theta}^\\circ$. ${story(scene)}`,
    figures: [crossingFigure(scene, theta)],
    parts: [
      motionPart('rotation', scene.lines, scene.choices),
      makePart(
        {
          id: 'b',
          label: 'Size of the turn',
          ask: 'Through how many degrees does the figure turn? Give the shorter way around.',
          kind: 'exact',
          answer: `${2 * theta}`,
          angle: 'deg',
          unit: '°',
          hint: DEGREES_HINT,
          nudge: 'Follow one point that starts on the first line. By what angle does each reflection move it?',
          ruleCard: 'gsy-two-lines',
          reveal: [`A point on $${m}$ stays there the first time. The second time it turns $${theta}^\\circ$ to $${n}$ and $${theta}^\\circ$ beyond: $2 \\cdot ${theta}^\\circ = ${2 * theta}^\\circ$.`],
          wrongNote: 'Take a point on the first line and follow it through both reflections. The shorter way around is less than half a turn.',
        },
        [{ id: 'gsy_double_missed', answer: `${theta}`, given: true, witness: 'That is the angle between the two lines. Follow one point: it turns farther than that.' }],
      ),
    ],
    params: { theta, variant: 'crossing' },
  }
}

// --- three lines -------------------------------------------------------------------------------------------------

/** Three parallel lines, the two distances drawn roughly in proportion. */
function threeFigure({ lines: [m, n], third, tilt }: Scene, d1: number, d2: number, unit: Unit): PartsFigure {
  const wide = Math.min(2.9, Math.max(1.7, (4.6 * d1) / (d1 + d2)))
  const [second, last] = [at('G', wide, tilt - 90), at('H', 4.6, tilt - 90)]
  const ends = (name: string, from: XY): GeoPoint[] => [at(`${name}1`, 2, tilt + 180, from), at(`${name}2`, 2, tilt, from), at(`${name}3`, 1.2, tilt + 180, from)]
  return {
    kind: 'geo',
    spec: {
      ariaLabel: `Three parallel lines, ${m}, ${n} and ${third} in this order. ${m} and ${n} are ${d1} ${unit} apart, ${n} and ${third} are ${d2} ${unit} apart.`,
      points: [at('F', 0, 0), second, last, ...ends('M', [0, 0]), ...ends('N', [second.x, second.y]), ...ends('P', [last.x, last.y])],
      lines: ['M', 'N', 'P'].map((name) => ({ through: [`${name}1`, `${name}2`] as [string, string], arrows: 1 as const })),
      segments: [{ from: 'F', to: 'G', label: `${d1} ${unit}`, dashed: true }, { from: 'G', to: 'H', label: `${d2} ${unit}`, dashed: true }, nameOn('M1', 'M3', m), nameOn('N1', 'N3', n), nameOn('P1', 'P3', third)],
      angles: [{ vertex: 'F', from: 'G', to: 'M2', right: true }],
    },
  }
}

/** Three parallel lines make one reflection. A point of the first line ends up twice the second distance away from it. */
export function threeDraft(d1: number, d2: number, unit: Unit, scene: Scene): PartsDraft {
  const [m, n] = scene.lines
  const p = scene.third
  return {
    title: 'Three reflections as one motion',
    prompt: `Lines $${m}$, $${n}$ and $${p}$ are parallel, in this order. It is $${d1}$ ${unit} from $${m}$ to $${n}$ and $${d2}$ ${unit} from $${n}$ to $${p}$. ${longStory(scene)}`,
    figures: [threeFigure(scene, d1, d2, unit)],
    parts: [
      motionPart('reflection', [m, n, p], scene.choices),
      makePart(
        {
          id: 'b',
          label: 'Where a point ends',
          ask: `One point of the first figure lies on $${m}$. How far from $${m}$ is it after all three reflections?`,
          kind: 'exact',
          answer: `${2 * d2}`,
          unit,
          hint: 'Type a whole number, like 43.',
          nudge: `Follow the point line by line. After each reflection, how far is it from $${m}$?`,
          ruleCard: 'gsy-three-lines',
          reveal: [
            `The point stays on $${m}$ the first time. Then it goes $${d1}$ ${unit} to $${n}$ and $${d1}$ ${unit} beyond, so it is $${2 * d1}$ ${unit} from $${m}$.`,
            `Line $${p}$ is $${d1} + ${d2} = ${d1 + d2}$ ${unit} from $${m}$. Reflected across it, the point is $2 \\cdot ${d1 + d2} - ${2 * d1} = ${2 * d2}$ ${unit} from $${m}$.`,
          ],
          wrongNote: `Write down how far the point is from $${m}$ after the second reflection. Then measure from there to $${p}$, and go on just as far behind it.`,
        },
        [
          { id: 'gsy_third_line_left_out', answer: `${2 * d1}`, witness: 'That is where the point is after the second reflection. The third one moves it again.' },
          { id: 'gsy_started_over', answer: `${2 * (d1 + d2)}`, witness: `That is twice the distance from ${m} to ${p}. But the point no longer lies on ${m} when it is reflected across ${p}.` },
          { id: 'gsy_double_missed', answer: `${d2}`, given: true, witness: `That is the distance between ${n} and ${p}. Follow the point across every line instead.` },
        ],
      ),
    ],
    cards: ['gsy-two-lines'],
    params: { d1, d2, unit, variant: 'three parallel' },
  }
}

/** Two parallel lines and a third one across both. */
function acrossFigure({ lines: [m, n], third, tilt }: Scene, label: string): PartsFigure {
  // Along the parallel lines, and from the first one to the second.
  const spot = (id: string, along: number, over: number): GeoPoint => {
    const foot = at('', over, tilt - 90)
    return at(id, along, tilt, [foot.x, foot.y])
  }
  return {
    kind: 'geo',
    spec: {
      ariaLabel: `Two parallel lines ${m} and ${n}, ${label} apart, and line ${third} perpendicular to both.`,
      points: [spot('M1', -2.4, 0), spot('M2', 2, 0), spot('M3', -1.6, 0), spot('N1', -2.4, 3), spot('N2', 2, 3), spot('N3', -1.6, 3), spot('P1', -0.7, -1.6), spot('P2', -0.7, 4.4), spot('P3', -0.7, -0.8), spot('X', -0.7, 0), spot('F', 1, 0), spot('G', 1, 3)],
      lines: [{ through: ['M1', 'M2'], arrows: 1 }, { through: ['N1', 'N2'], arrows: 1 }, { through: ['P1', 'P2'] }],
      segments: [{ from: 'F', to: 'G', label, dashed: true }, nameOn('M1', 'M3', m), nameOn('N1', 'N3', n), nameOn('P1', 'P3', third)],
      angles: [{ vertex: 'X', from: 'P2', to: 'M2', right: true }],
    },
  }
}

/** Two parallel lines slide the figure along the third one, which flips it. */
export function acrossDraft(d: number, unit: Unit, scene: Scene): PartsDraft {
  const [m, n] = scene.lines
  const p = scene.third
  return {
    title: 'Three reflections as one motion',
    prompt: `Lines $${m}$ and $${n}$ are parallel and $${d}$ ${unit} apart. Line $${p}$ is perpendicular to both. ${longStory(scene)}`,
    figures: [acrossFigure(scene, `${d} ${unit}`)],
    parts: [
      motionPart('glide', [m, n, p], scene.choices),
      makePart(
        {
          id: 'b',
          label: 'How far it slides',
          ask: `How far does the figure slide along $${p}$?`,
          kind: 'exact',
          answer: `${2 * d}`,
          unit,
          hint: 'Type a whole number, like 43.',
          nudge: `Only the first two lines slide the figure. Follow a point that starts on $${m}$.`,
          ruleCard: 'gsy-two-lines',
          reveal: [`A point on $${m}$ stays there the first time. The second time it goes $${d}$ ${unit} to $${n}$ and $${d}$ ${unit} beyond: $2 \\cdot ${d} = ${2 * d}$ ${unit}. The flip over $${p}$ does not move it along $${p}$.`],
          wrongNote: 'Take a point on the first line and follow it through the first two reflections.',
        },
        [{ id: 'gsy_double_missed', answer: `${d}`, given: true, witness: 'That is the distance between the two parallel lines. Follow one point: it goes farther than that.' }],
      ),
    ],
    params: { d, unit, variant: 'two parallel, one across' },
  }
}

// --- the draw --------------------------------------------------------------------------------------------------

export const THINGS = ['A flag', 'A letter F', 'A footprint', 'A scalene triangle', 'An arrow with a curved tail', 'A drawing of a hand', 'A mitten', 'A right triangle'] as const
const UNITS = ['cm', 'm', 'in', 'ft'] as const

function drawPoints(rng: Rng): PartsDraft | null {
  const of = rng.pick(['x', 'y'] as const)
  const first: Mirror = { of, at: rng.intExcept(-6, 6, [0]) }
  const second: Mirror = { of, at: rng.intExcept(-6, 6, [0, first.at]) }
  const p: XY = [rng.int(-8, 8), rng.int(-8, 8)]
  const one = reflect(p, first)
  const two = reflect(one, second)
  if (![one, two].every(onGrid)) return null
  // Every reflection has to move the point.
  if ([across(p, first) - first.at, across(p, second) - second.at, across(one, second) - second.at].includes(0)) return null
  if (same(two, p) || same(reflect(p, other(first)), p)) return null
  // Each way of going wrong has a point of its own, and none ends at the first image, so that every note is true of her.
  const thoughts = [one, reflect(reflect(p, second), first), slide(p, of, second.at - first.at), reflect(p, second), ...(across(one, first) === 0 ? [] : [reflect(one, { of, at: 0 })])]
  if (new Set(thoughts.map(typed)).size < thoughts.length) return null
  return pointsDraft(rng.pick(POINTS), p, first, second)
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { points: 40, parallel: 20, crossing: 22, three: 9, across: 9 })
  if (plan === 'points') return drawPoints(rng)
  const [m, n, p] = rng.pick([['m', 'n', 'p'], ['j', 'k', 'm'], ['p', 'q', 'r'], ['r', 's', 't']] as const)
  const scene: Scene = {
    thing: rng.pick(THINGS),
    lines: [m, n],
    third: p,
    tilt: plan === 'crossing' ? rng.pick([0, 10, -10, -20]) : rng.pick([80, 85, 90, 95, 100]),
    choices: rng.shuffle(MOTIONS),
  }
  if (plan === 'crossing') return crossingDraft(rng.intExcept(12, 85, [45]), scene)
  const [unit, d] = [rng.pick(UNITS), rng.int(3, 20)]
  if (plan === 'parallel') return parallelDraft(d, unit, scene)
  if (plan === 'across') return acrossDraft(d, unit, scene)
  // The answer is twice the second distance, so it may not be the first one, nor the other way around.
  const [d1, d2] = [rng.int(3, 12), rng.int(3, 12)]
  return d1 === d2 || d1 === 2 * d2 || d2 === 2 * d1 ? null : threeDraft(d1, d2, unit, scene)
}

export const DOUBLE: PartsTemplate = {
  id: 'gsy.double',
  title: 'Reflections in a row',
  description: 'Reflect a point in one line and then in another, and name the one motion that two or three reflections make.',
  draw,
}
