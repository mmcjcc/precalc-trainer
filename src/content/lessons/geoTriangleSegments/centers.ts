/**
 * gts.centers: which of the four centers it is, and where it lies in this triangle.
 *
 * What the words always hold: the three angles as numbers of degrees, and either the segments that meet or a job for the
 * point. There is no figure, because a drawing would show the second answer.
 */
import { makePart, planOf } from '@/content/parts/build'
import { facts } from './write'
import type { PartChoice, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'

export type Center = 'centroid' | 'circumcenter' | 'incenter' | 'orthocenter'
export type Where = 'inside' | 'outside' | 'vertex' | 'midpoint'

export const CENTERS: readonly PartChoice[] = [
  { id: 'centroid', text: 'Centroid' },
  { id: 'circumcenter', text: 'Circumcenter' },
  { id: 'incenter', text: 'Incenter' },
  { id: 'orthocenter', text: 'Orthocenter' },
]

export const PLACES: readonly PartChoice[] = [
  { id: 'inside', text: 'Inside the triangle' },
  { id: 'outside', text: 'Outside the triangle' },
  { id: 'vertex', text: 'At a vertex' },
  { id: 'midpoint', text: 'At the midpoint of the longest side' },
]

/** "The three medians of the triangle meet at P." */
const MEET: Record<Center, (P: string) => string> = {
  centroid: (P) => `The three medians of the triangle meet at $${P}$.`,
  circumcenter: (P) => `The perpendicular bisectors of the three sides meet at $${P}$.`,
  incenter: (P) => `The three angle bisectors of the triangle meet at $${P}$.`,
  orthocenter: (P) => `The three lines that contain the altitudes of the triangle meet at $${P}$.`,
}

/** Jobs for a point, by the center that does them: the story, with the triangle's angles after it. */
export const JOBS: Record<Exclude<Center, 'orthocenter'>, readonly ((P: string) => string)[]> = {
  circumcenter: [
    (P) => `Three houses stand at the vertices of the triangle. A well at $${P}$ is to be the same distance from all three houses.`,
    (P) => `Three towns lie at the vertices of the triangle. A radio tower at $${P}$ is to be equally far from all three towns.`,
    (P) => `Three campsites are at the vertices of the triangle. The campers want to meet at $${P}$, so that everyone has the same straight distance to walk.`,
    (P) => `Three old trees stand at the vertices of the triangle. A round path with its center at $${P}$ is to pass all three trees.`,
  ],
  incenter: [
    (P) => `The triangle is a yard with a fence on each side. The largest round pool that fits in the yard touches all three fences, and its center is $${P}$.`,
    (P) => `The triangle is a wooden board. The largest round tabletop that can be cut from it has its center at $${P}$.`,
    (P) => `The triangle is a small park with a street along each side. A fountain at $${P}$ is to be equally far from all three streets.`,
    (P) => `The triangle is the floor of a room. A lamp above $${P}$ is to be the same distance from all three walls.`,
  ],
  centroid: [
    (P) => `The triangle is a flat sheet of metal, equally thick everywhere. It balances on the tip of a pencil at $${P}$.`,
    (P) => `The triangle is cut from thick cardboard. Hung from one string at $${P}$, it stays level.`,
    (P) => `The triangle is a plain wooden tray. A waiter carries it level on one fingertip at $${P}$.`,
  ],
}

const WHY: Record<Center, string> = {
  centroid: 'The medians meet at the centroid, which is also the balance point.',
  circumcenter: 'The perpendicular bisectors of the sides meet at the circumcenter, the same distance from every vertex.',
  incenter: 'The angle bisectors meet at the incenter, the same distance from every side.',
  orthocenter: 'The lines of the altitudes meet at the orthocenter.',
}

/** What is true of the center she picked, without a word about the right one. */
const TO_SIDES = 'That center is equally far from the three sides. It comes from cutting the angles in half.'
const TO_VERTICES = 'That center is equally far from the three vertices. It comes from cutting the sides in half at right angles.'
const FROM_ALTITUDES = 'That is where the lines of the altitudes meet. They start at the vertices and meet the sides at right angles.'
const FROM_MEDIANS = 'That is where the medians meet. They run from the vertices to the middles of the sides.'

const PICK_SLIPS: Record<Center, readonly PartTrap[]> = {
  circumcenter: [
    { id: 'gts_distance_swapped', answer: 'incenter', witness: TO_SIDES },
    { id: 'gts_vertex_missed', answer: 'orthocenter', witness: FROM_ALTITUDES },
  ],
  incenter: [{ id: 'gts_distance_swapped', answer: 'circumcenter', witness: TO_VERTICES }],
  centroid: [{ id: 'gts_median_altitude_swapped', answer: 'orthocenter', witness: FROM_ALTITUDES }],
  orthocenter: [{ id: 'gts_median_altitude_swapped', answer: 'centroid', witness: FROM_MEDIANS }],
}

export function whereOf(center: Center, angles: readonly number[]): Where {
  const largest = Math.max(...angles)
  if (center === 'centroid' || center === 'incenter' || largest < 90) return 'inside'
  if (largest > 90) return 'outside'
  return center === 'circumcenter' ? 'midpoint' : 'vertex'
}

function whereWork(center: Center, angles: readonly number[]): string[] {
  const largest = Math.max(...angles)
  if (center === 'centroid' || center === 'incenter') return [`The ${center} is inside every triangle, whatever its angles are.`]
  const kind = largest < 90 ? `Every angle is less than $90^\\circ$, so the triangle is acute` : largest > 90 ? `The largest angle is $${largest}^\\circ$, so the triangle is obtuse` : 'One angle is $90^\\circ$, so the triangle is right'
  const place = { inside: 'inside it', outside: 'outside it', vertex: 'at the vertex of the right angle', midpoint: 'at the midpoint of the hypotenuse, the longest side' }[whereOf(center, angles)]
  return [`${kind}.`, `Then the ${center} is ${place}.`]
}

export interface CenterProblem {
  center: Center
  angles: readonly [number, number, number]
  /** Which of the center's jobs is told; none: the segments that meet. */
  job?: number
  P: string
  centers: readonly PartChoice[]
  places: readonly PartChoice[]
}

export function centersDraft(o: CenterProblem): PartsDraft {
  const job = o.job === undefined || o.center === 'orthocenter' ? undefined : JOBS[o.center][o.job]
  const where = whereOf(o.center, o.angles)
  const moves = o.center === 'circumcenter' || o.center === 'orthocenter'
  const right = Math.max(...o.angles) === 90
  const SWAPPED = 'You mixed up the two centers of a right triangle that are not inside it. Your place belongs to the other one.'
  return {
    title: 'Which center, and where?',
    prompt: `The angles of a triangle are ${facts(o.angles.map((a) => `${a}^\\circ`))}. ${(job ?? MEET[o.center])(o.P)}`,
    parts: [
      makePart(
        {
          id: 'a',
          label: 'The center',
          ask: `Which center of the triangle is $${o.P}$?`,
          kind: 'choice',
          answer: o.center,
          choices: [...o.centers],
          nudge: job ? 'What does the point have to do: be equally far from corners, be equally far from sides, or balance the shape?' : 'Which segments or lines meet here? Each kind has a center of its own.',
          ruleCard: 'gts-centers',
          reveal: [WHY[o.center]],
          wrongNote: job ? 'Say what the point is equally far from, or whether it has to balance the shape.' : 'Say what each of these segments does to the triangle: halve a side, halve an angle, or make a right angle.',
        },
        PICK_SLIPS[o.center],
      ),
      makePart(
        {
          id: 'b',
          label: 'Its place',
          ask: `Where is $${o.P}$ in this triangle?`,
          kind: 'choice',
          answer: where,
          choices: [...o.places],
          nudge: 'First ask whether this center can ever leave the triangle. If it can, the largest angle decides.',
          ruleCard: 'gts-where',
          reveal: whereWork(o.center, o.angles),
          wrongNote: 'Decide from the angles whether the triangle is acute, right or obtuse, and then think of this one center.',
        },
        [
          moves && right && { id: 'gts_right_swapped', answer: o.center === 'circumcenter' ? 'vertex' : 'midpoint', witness: SWAPPED },
          moves && { id: 'gts_always_inside', answer: 'inside', witness: 'You put the center inside. This one can also lie on the triangle or outside it, and the largest angle decides.' },
        ],
      ),
    ],
    params: { variant: `${o.center}${job ? ', job' : ''}`, a: o.angles[0], b: o.angles[1], c: o.angles[2] },
  }
}

// --- the draw ----------------------------------------------------------------------------------------------------------

function drawAngles(rng: Rng, kind: 'acute' | 'right' | 'obtuse'): [number, number, number] | null {
  const first = kind === 'right' ? 90 : kind === 'obtuse' ? rng.int(96, 140) : rng.int(62, 84)
  const second = kind === 'acute' ? rng.int(180 - first - 84, 84) : rng.int(15, 180 - first - 15)
  const third = 180 - first - second
  if (third < 15 || new Set([first, second, third]).size < 3) return null
  return rng.shuffle([first, second, third]) as [number, number, number]
}

/** The two shares are drawn from two streams, so that no kind of triangle goes with one center. */
const KIND_SALT = 0x5c3f

function draw(rng: Rng, seed: number): PartsDraft | null {
  const center = planOf(seed, { circumcenter: 35, orthocenter: 30, incenter: 20, centroid: 15 })
  const angles = drawAngles(rng, planOf(seed ^ KIND_SALT, { acute: 34, right: 33, obtuse: 33 }))
  if (!angles) return null
  // Three in ten of all problems tell a job, and the orthocenter has none.
  const job = center !== 'orthocenter' && rng.chance(0.43) ? rng.int(0, JOBS[center].length - 1) : undefined
  return centersDraft({ center, angles, ...(job === undefined ? {} : { job }), P: rng.pick(['P', 'Q', 'K', 'T']), centers: rng.shuffle(CENTERS), places: rng.shuffle(PLACES) })
}

export const CENTER_KINDS: PartsTemplate = {
  id: 'gts.centers',
  title: 'Which center, and where',
  description: 'Name the centroid, the circumcenter, the incenter or the orthocenter, and tell from the angles where it lies.',
  draw,
}
