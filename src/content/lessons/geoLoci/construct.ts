/**
 * glo.construct: compass-and-straightedge constructions, asked without drawing. Which construction is it, which step comes
 * next, how far must the compass be open, and why does it work.
 *
 * A next step is always chosen from four: two places for the compass point, each with two openings. So no single feature
 * points at the right one: "keep the opening", "change the opening" and every pair of centers are right in some
 * constructions and wrong in others, in the same words.
 */
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartChoice, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { figureOf, LEVEL, type Item, type Pose, type Scene } from './scene'
import {
  bisectorPicture,
  copyAnglePicture,
  copySegmentPicture,
  copyTrianglePicture,
  equilateralPicture,
  joined,
  parallelPicture,
  perpendicularBisectorPicture,
  pickNames,
  SIZE,
  tangentPicture,
  throughOffPicture,
  throughOnPicture,
  type Names,
  type Size,
} from './steps'

export interface View {
  size: Size
  pose: Pose
  shuffle: <T>(items: readonly T[]) => T[]
  /** Which of the ways to say it, where a problem has the same words every time. */
  wording?: number
}
export const VIEW: View = { size: SIZE, pose: LEVEL, shuffle: (items) => [...items] }

const SWAPPED = 'glo_construction_swapped'

// --- which construction ------------------------------------------------------------------------------------------

export type Known = 'segment bisector' | 'angle bisector' | 'through on' | 'through off' | 'copied angle' | 'parallel'

const KNOWN: Record<Known, { text: string; twin: Known; /** What its picture would have. */ would: string; picture: (n: Names, s: Size) => Scene; aria: (n: Names) => string; reveal: (n: Names) => string }> = {
  'segment bisector': {
    text: 'The perpendicular bisector of a segment',
    twin: 'angle bisector',
    would: 'That one starts with arcs from the two ends of a segment. Nothing is drawn before them.',
    picture: (n, s) => perpendicularBisectorPicture(n, s).done,
    aria: ({ given: [A, B], pair: [C, D] }) => `Segment ${A}${B}. Dashed arcs with centers ${A} and ${B} cross at ${C} on one side of the segment and at ${D} on the other side. A thick line runs through ${C} and ${D}.`,
    reveal: ({ given: [A, B], pair: [C, D] }) => `The only centers are the ends $${A}$ and $${B}$ of a segment. The arcs from both ends have one opening, so $${C}$ and $${D}$ are each as far from $${A}$ as from $${B}$. The line through them is the perpendicular bisector of $${A}${B}$.`,
  },
  'angle bisector': {
    text: 'The bisector of an angle',
    twin: 'segment bisector',
    would: 'That one starts with an arc from the vertex of an angle that crosses both of its sides.',
    picture: (n, s) => bisectorPicture(n, s).done,
    aria: ({ given: [A, B, C], pair: [D, E], meet: F }) => `Two rays from ${B}, one through ${A} and one through ${C}. A dashed arc with center ${B} crosses them at ${D} and ${E}. Dashed arcs with centers ${D} and ${E} meet at ${F}. A thick ray runs from ${B} through ${F}.`,
    reveal: ({ given: [A, B, C], pair: [D, E], meet: F }) => `The first arc has its center at the vertex $${B}$ and marks $${D}$ and $${E}$ on the two sides. Arcs with one opening from $${D}$ and $${E}$ meet at $${F}$. So ray $${B}${F}$ bisects $∠${A}${B}${C}$.`,
  },
  'through on': {
    text: 'The perpendicular to a line through a point on it',
    twin: 'through off',
    would: 'That one starts with two arcs from a point on the line, one on each side of the point.',
    picture: (n, s) => throughOnPicture(n, s).done,
    aria: ({ given: [P], pair: [A, B], meet: Q }) => `Line ℓ with point ${P} on it. Dashed arcs with center ${P} cross ℓ at ${A} and ${B}, one on each side of ${P}. Dashed arcs with centers ${A} and ${B} meet at ${Q}, off the line. A thick line runs through ${P} and ${Q}.`,
    reveal: ({ given: [P], pair: [A, B], meet: Q }) => `The first arcs have their center at $${P}$, which is on $ℓ$, and mark $${A}$ and $${B}$. Wider arcs from $${A}$ and $${B}$ meet at $${Q}$. The line through $${P}$ and $${Q}$ is perpendicular to $ℓ$ at $${P}$.`,
  },
  'through off': {
    text: 'The perpendicular to a line through a point off it',
    twin: 'through on',
    would: 'That one starts with an arc from a point that is not on the line. The arc crosses the line twice.',
    picture: (n, s) => throughOffPicture(n, s).done,
    aria: ({ given: [P], pair: [A, B], meet: Q }) => `Line ℓ and a point ${P} that is not on it. A dashed arc with center ${P} crosses ℓ at ${A} and ${B}. Dashed arcs with centers ${A} and ${B} meet at ${Q}, on the other side of ℓ. A thick line runs through ${P} and ${Q}.`,
    reveal: ({ given: [P], pair: [A, B], meet: Q }) => `The first arc has its center at $${P}$, which is not on $ℓ$, and crosses $ℓ$ at $${A}$ and $${B}$. Arcs with one opening from $${A}$ and $${B}$ meet at $${Q}$. The line through $${P}$ and $${Q}$ is perpendicular to $ℓ$.`,
  },
  'copied angle': {
    text: 'The copy of an angle',
    twin: 'parallel',
    would: 'That one has two separate angles, each with its own vertex.',
    picture: (n, s) => copyAnglePicture(n, s).done,
    aria: ({ given: [A, B, C], pair: [D, E], copy: [Q, R, S] }) => `On the left, two rays from ${B}, one through ${A} and one through ${C}. A dashed arc with center ${B} crosses them at ${E} and ${D}. On the right, a ray from ${Q}. A dashed arc with center ${Q} crosses it at ${R}. A short dashed arc with center ${R} crosses that arc at ${S}. A thick ray runs from ${Q} through ${S}.`,
    reveal: ({ given: [A, B, C], pair: [D, E], copy: [Q, R, S] }) => `The arcs from $${B}$ and $${Q}$ have one opening. The short arc from $${R}$ has the opening $${D}${E}$. So the angle at $${Q}$ is just as wide as $∠${A}${B}${C}$: ray $${Q}${S}$ completes a copy of it.`,
  },
  parallel: {
    text: 'The parallel to a line through a point off it',
    twin: 'copied angle',
    would: 'That one starts with a second line, drawn through a point so that it crosses the given line.',
    picture: (n, s) => parallelPicture(n, s).done,
    aria: ({ given: [P, A], pair: [D, E], copy: [F, G] }) => `Line ℓ and a slanted line that crosses it at ${A} and goes on through ${P}. A dashed arc with center ${A} crosses ℓ at ${D} and the slanted line at ${E}. A dashed arc with center ${P} crosses the slanted line at ${F}. A short dashed arc with center ${F} crosses that arc at ${G}. A thick line runs through ${P} and ${G}.`,
    reveal: ({ given: [P, A], pair: [D, E], copy: [F, G] }) => `The angle at $${A}$ is copied to $${P}$: the arcs from $${A}$ and $${P}$ have one opening, and the short arc from $${F}$ has the opening $${D}${E}$. The two angles are corresponding angles and congruent, so the line through $${P}$ and $${G}$ is parallel to $ℓ$.`,
  },
}

const FINISHED = [
  'The dashed arcs in the picture were made with a compass. The thick line or ray was drawn last, and it finishes the construction.',
  'Here is a finished construction. The compass drew the dashed arcs, and the thick line or ray was added at the end.',
  'Read this picture like a story: somebody drew the dashed arcs with a compass, and then the thick line or ray.',
]

/** `besides`: another construction whose twin is offered too, so that every choice has its twin beside it. */
export function whichDraft(known: Known, besides: Known, names: Names, view: View = VIEW): PartsDraft {
  const k = KNOWN[known]
  const offered = view.shuffle([known, k.twin, besides, KNOWN[besides].twin])
  return {
    title: 'Which construction is it?',
    prompt: FINISHED[(view.wording ?? 0) % FINISHED.length]!,
    figures: [figureOf(k.picture(names, view.size), k.aria(names), view.pose)],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'The construction',
          ask: 'What was constructed?',
          kind: 'choice',
          answer: known,
          choices: offered.map((id) => ({ id, text: KNOWN[id].text })),
          nudge: 'Put your finger on the center of each arc, one after the other. Is it the end of a segment, the vertex of an angle, or a point on or off a line?',
          ruleCard: 'glo-which',
          reveal: [k.reveal(names)],
          wrongNote: 'Find the centers of the arcs first, then follow the order in which they were drawn.',
        },
        offered.filter((id) => id !== known).map((id): PartTrap => ({ id: SWAPPED, answer: id, witness: `${KNOWN[id].would} Look for that in the picture.` })),
      ),
    ],
    params: { known, besides, names: names.given.join(''), turn: view.pose.turn, variant: 'which construction' },
  }
}

// --- the next step -----------------------------------------------------------------------------------------------

export type Stage = 'bisect angle' | 'bisect segment' | 'through on' | 'through off' | 'copy segment' | 'angle first' | 'angle second' | 'parallel first' | 'parallel second' | 'tangent' | 'triangle' | 'equilateral'

interface Next {
  prompt: string
  now: Scene
  done: Scene
  aria: string
  /** The step in words, from an opening and a center. */
  say: (opening: string, center: string) => string
  opening: { right: string; wrong: string; witness: string }
  center: { right: string; wrong: string; witness: string; id?: 'glo_construction_swapped' }
  nudge: string
  reveal: string[]
}

const BOTH = ['both with the same opening', 'each with its own opening'] as const
const from = (opening: string, center: string): string => `${opening}, and draw an arc from ${center}`
const pairFrom = (opening: string, center: string): string => `Draw ${center}, ${opening}`
const both = (opening: string, center: string): string => `${opening}, and draw ${center}`
const two = (A: string, B: string): string => `an arc from $${A}$ and one from $${B}$`
const KEEP = 'Keep the opening'
const CHANGE = 'Change the opening'
const changeTo = (A: string, B: string): string => `${CHANGE} to $${A}${B}$`

const NEXT: Record<Stage, (n: Names, s: Size) => Next> = {
  'bisect angle': (n, s) => {
    const { given: [A, B, C], pair: [D, E], meet: F } = n
    const p = bisectorPicture(n, s)
    return {
      prompt: `You are bisecting $∠${A}${B}${C}$. So far you have drawn an arc from $${B}$. It crosses side $${B}${A}$ at $${D}$ and side $${B}${C}$ at $${E}$.`,
      now: p.now,
      done: p.done,
      aria: `Angle ${A}${B}${C}. A dashed arc with center ${B} crosses one side at ${D} and the other at ${E}.`,
      say: pairFrom,
      opening: { right: BOTH[0], wrong: BOTH[1], witness: `With two openings, your arcs meet at a point that is not as far from ${D} as from ${E}. Then it lies nearer to one side of the angle.` },
      center: { right: two(D, E), wrong: two(A, C), id: SWAPPED, witness: `Arcs with one opening from ${A} and ${C} belong to segment ${A}${C}: they lead to its perpendicular bisector, and that line does not have to go through ${B}.` },
      nudge: `You need one more point that is as far from one side as from the other. ${B} is already one such point.`,
      reveal: [`$${D}$ and $${E}$ are equally far from $${B}$. Arcs with the same opening from $${D}$ and $${E}$ meet at $${F}$, which is just as far from $${D}$ as from $${E}$.`, `Then draw ray $${B}${F}$. It bisects the angle.`],
    }
  },
  'bisect segment': (n, s) => {
    const { given: [A, B], pair: [C, D], meet: F } = n
    const p = perpendicularBisectorPicture(n, s, F)
    return {
      prompt: `You are drawing the perpendicular bisector of $${A}${B}$. So far you have opened the compass to more than half of $${A}${B}$ and drawn an arc from $${A}$. It crosses $${A}${B}$ at $${F}$.`,
      now: p.now,
      done: p.done,
      aria: `Segment ${A}${B}. A long dashed arc with center ${A} crosses the segment at ${F}.`,
      say: from,
      opening: { right: KEEP, wrong: changeTo(F, B), witness: `Then your two arcs have different openings. They only touch each other, at ${F}, and ${F} is not as far from ${A} as from ${B}.` },
      center: { right: `$${B}$`, wrong: `$${F}$`, witness: `${F} is only the place where the first arc happens to cross the segment. The bisector depends on the two ends.` },
      nudge: `Every point of the bisector is as far from ${A} as from ${B}. How can the compass make two distances equal?`,
      reveal: [`An arc from $${B}$ with the opening you have meets the first arc at $${C}$ and $${D}$. Each of them is as far from $${A}$ as from $${B}$.`, `Then draw the line through $${C}$ and $${D}$.`],
    }
  },
  'through on': (n, s) => {
    const { given: [P], pair: [A, B], meet: Q } = n
    const p = throughOnPicture(n, s)
    return {
      prompt: `Point $${P}$ is on line $ℓ$, and you are drawing the perpendicular to $ℓ$ through $${P}$. So far you have drawn two arcs from $${P}$ with one opening. They cross $ℓ$ at $${A}$ and $${B}$.`,
      now: p.now,
      done: p.done,
      aria: `Line ℓ with point ${P} on it. Dashed arcs with center ${P} cross ℓ at ${A} and ${B}, one on each side of ${P}.`,
      say: both,
      opening: { right: CHANGE, wrong: KEEP, witness: `The opening you have is exactly the distance from ${A} or ${B} to ${P}. Your arcs only touch each other, at ${P}, and give you no new point.` },
      center: { right: two(A, B), wrong: two(P, A), id: SWAPPED, witness: `Arcs with one opening from ${P} and ${A} belong to segment ${P}${A}: they lead to its perpendicular bisector, not to a line through ${P}.` },
      nudge: `You need a point off ℓ that is as far from one marked point as from the other. Where would the arcs meet with the opening you have now?`,
      reveal: [`With a wider opening, the arcs from $${A}$ and $${B}$ meet at $${Q}$, off the line. $${P}$ and $${Q}$ are each as far from $${A}$ as from $${B}$.`, `Then draw the line through $${P}$ and $${Q}$.`],
    }
  },
  'through off': (n, s) => {
    const { given: [P], pair: [A, B], meet: Q } = n
    const p = throughOffPicture(n, s)
    return {
      prompt: `Point $${P}$ is not on line $ℓ$, and you are drawing the perpendicular to $ℓ$ through $${P}$. So far you have drawn an arc from $${P}$. It crosses $ℓ$ at $${A}$ and $${B}$.`,
      now: p.now,
      done: p.done,
      aria: `Line ℓ and a point ${P} that is not on it. A dashed arc with center ${P} crosses ℓ at ${A} and ${B}.`,
      say: pairFrom,
      opening: { right: BOTH[0], wrong: BOTH[1], witness: `With two openings, your arcs meet at a point that is not as far from ${A} as from ${B}. The line through ${P} and that point is slanted.` },
      center: { right: two(A, B), wrong: two(P, A), id: SWAPPED, witness: `Arcs with one opening from ${P} and ${A} belong to segment ${P}${A}: they lead to its perpendicular bisector, not to a line through ${P}.` },
      nudge: `${P} is as far from one marked point as from the other. You need one more point like that, on the other side of ℓ.`,
      reveal: [`Arcs with the same opening from $${A}$ and $${B}$ meet at $${Q}$, on the other side of $ℓ$. $${P}$ and $${Q}$ are each as far from $${A}$ as from $${B}$.`, `Then draw the line through $${P}$ and $${Q}$.`],
    }
  },
  'copy segment': (n, s) => {
    const { given: [A, B], copy: [Q, R] } = n
    const p = copySegmentPicture(n, s)
    return {
      prompt: `You are copying segment $${A}${B}$ onto a ray that starts at $${Q}$. So far you have put the compass point on $${A}$ and opened the compass until the pencil is on $${B}$.`,
      now: p.now,
      done: p.done,
      aria: `Segment ${A}${B}, and below it a longer ray that starts at ${Q}.`,
      say: from,
      opening: { right: KEEP, wrong: changeTo(B, Q), witness: `Then the compass carries the distance from ${B} to ${Q}. It no longer carries the length of ${A}${B}.` },
      center: { right: `$${Q}$`, wrong: `$${B}$`, witness: `An arc from ${B} marks points around the old segment. The copy has to lie on the ray.` },
      nudge: 'Which length is the compass holding now, and where does the copy of that length begin?',
      reveal: [`The compass holds the length $${A}${B}$. An arc from $${Q}$ with that opening crosses the ray at $${R}$, so $${Q}${R} = ${A}${B}$.`],
    }
  },
  'angle first': (n, s) => {
    const { given: [A, B, C], pair: [D, E], copy: [Q, R] } = n
    const p = copyAnglePicture(n, s)
    return {
      prompt: `You are copying $∠${A}${B}${C}$. So far you have drawn an arc from $${B}$, which crosses the sides at $${D}$ and $${E}$, and a new ray that starts at $${Q}$.`,
      now: p.now,
      done: p.done,
      aria: `Angle ${A}${B}${C}. A dashed arc with center ${B} crosses its sides at ${D} and ${E}. Beside it, a ray that starts at ${Q}.`,
      say: from,
      opening: { right: KEEP, wrong: changeTo(D, E), witness: `Then the arc at ${Q} does not have the same radius as the arc at ${B}, and the two pictures no longer match.` },
      center: { right: `$${Q}$`, wrong: `$${D}$`, witness: `An arc from ${D} stays at the old angle. The copy has its vertex somewhere else.` },
      nudge: 'The copy repeats the old picture step by step, in a new place. What was the first arc of the old picture?',
      reveal: [`The copy starts like the original: an arc from the vertex $${Q}$ with the same opening. It crosses the new ray at $${R}$.`, `After that, change the opening to $${D}${E}$ and draw an arc from $${R}$.`],
    }
  },
  'angle second': (n, s) => {
    const { given: [A, B, C], pair: [D, E], copy: [Q, R, S] } = n
    const p = copyAnglePicture(n, s, true)
    return {
      prompt: `You are copying $∠${A}${B}${C}$ onto a ray that starts at $${Q}$. So far you have drawn two arcs with one opening. The arc from $${B}$ crosses the sides at $${D}$ and $${E}$, and the arc from $${Q}$ crosses the new ray at $${R}$.`,
      now: p.now,
      done: p.done,
      aria: `Angle ${A}${B}${C}. A dashed arc with center ${B} crosses its sides at ${D} and ${E}. Beside it, a ray that starts at ${Q}, and a dashed arc with center ${Q} that crosses the ray at ${R}.`,
      say: from,
      opening: { right: changeTo(D, E), wrong: KEEP, witness: `The opening you have only says how far ${D} and ${E} are from ${B}. It says nothing about how wide the angle is.` },
      center: { right: `$${R}$`, wrong: `$${Q}$`, witness: `${Q} is the vertex of the copy, and its arc is already there. What is missing is how far to go along that arc.` },
      nudge: `How wide the angle is shows in how far apart the two crossings are. Where does that distance begin in the copy?`,
      reveal: [`The distance $${D}${E}$ shows how wide the angle is. An arc from $${R}$ with that opening crosses the arc from $${Q}$ at $${S}$, so $${R}${S} = ${D}${E}$.`, `Then draw ray $${Q}${S}$.`],
    }
  },
  'parallel first': (n, s) => {
    const { given: [P, A], pair: [D, E], copy: [F] } = n
    const p = parallelPicture(n, s)
    return {
      prompt: `You are drawing the line through $${P}$ that is parallel to $ℓ$, by copying an angle. So far you have drawn a line through $${P}$ that crosses $ℓ$ at $${A}$, and an arc from $${A}$ that crosses $ℓ$ at $${D}$ and line $${A}${P}$ at $${E}$.`,
      now: p.now,
      done: p.done,
      aria: `Line ℓ and a slanted line that crosses it at ${A} and goes on through ${P}. A dashed arc with center ${A} crosses ℓ at ${D} and the slanted line at ${E}.`,
      say: from,
      opening: { right: KEEP, wrong: changeTo(D, E), witness: `Then the arc at ${P} does not have the same radius as the arc at ${A}, and the two angles are not built alike.` },
      center: { right: `$${P}$`, wrong: `$${D}$`, witness: `An arc from ${D} stays at the old angle. The copy has its vertex somewhere else.` },
      nudge: `The angle at ${A} is going to be copied. Which point is the vertex of the copy, and what was the first arc at the old vertex?`,
      reveal: [`The copy of the angle has its vertex at $${P}$. It starts like the original: an arc from $${P}$ with the same opening. It crosses line $${A}${P}$ at $${F}$, beyond $${P}$.`, `After that, change the opening to $${D}${E}$ and draw an arc from $${F}$.`],
    }
  },
  'parallel second': (n, s) => {
    const { given: [P, A], pair: [D, E], copy: [F, G] } = n
    const p = parallelPicture(n, s, true)
    return {
      prompt: `You are drawing the line through $${P}$ that is parallel to $ℓ$, by copying the angle at $${A}$. So far you have drawn two arcs with one opening. The arc from $${A}$ crosses $ℓ$ at $${D}$ and line $${A}${P}$ at $${E}$, and the arc from $${P}$ crosses line $${A}${P}$ at $${F}$.`,
      now: p.now,
      done: p.done,
      aria: `Line ℓ and a slanted line that crosses it at ${A} and goes on through ${P}. A dashed arc with center ${A} crosses ℓ at ${D} and the slanted line at ${E}. A dashed arc with center ${P} crosses the slanted line at ${F}.`,
      say: from,
      opening: { right: changeTo(D, E), wrong: KEEP, witness: `The opening you have only says how far ${D} and ${E} are from ${A}. It says nothing about how wide the angle is.` },
      center: { right: `$${F}$`, wrong: `$${P}$`, witness: `${P} is the vertex of the copy, and its arc is already there. What is missing is how far to go along that arc.` },
      nudge: `How wide the angle at ${A} is shows in how far apart the two crossings on its arc are. Where does that distance begin in the copy?`,
      reveal: [`The distance $${D}${E}$ shows how wide the angle at $${A}$ is. An arc from $${F}$ with that opening crosses the arc from $${P}$ at $${G}$.`, `Then draw the line through $${P}$ and $${G}$. The corresponding angles are congruent, so it is parallel to $ℓ$.`],
    }
  },
  tangent: (n, s) => {
    const { given: [O, T], pair: [A, B], meet: Q } = n
    const p = tangentPicture(n, s)
    return {
      prompt: `You are drawing the tangent at point $${T}$ of a circle with center $${O}$. So far you have drawn ray $${O}${T}$ and two arcs from $${T}$ with one opening. They cross the ray at $${A}$ and $${B}$.`,
      now: p.now,
      done: p.done,
      aria: `A circle with center ${O} and a ray from ${O} through point ${T} of the circle. Dashed arcs with center ${T} cross the ray at ${A}, inside the circle, and at ${B}, outside it.`,
      say: both,
      opening: { right: CHANGE, wrong: KEEP, witness: `The opening you have is exactly the distance from ${A} or ${B} to ${T}. Your arcs only touch each other, at ${T}, and give you no new point.` },
      center: { right: two(A, B), wrong: two(T, A), id: SWAPPED, witness: `Arcs with one opening from ${T} and ${A} belong to segment ${T}${A}: they lead to its perpendicular bisector, not to a line through ${T}.` },
      nudge: `The tangent is perpendicular to ray ${O}${T} at ${T}. So you need a point off the ray that is as far from one marked point as from the other.`,
      reveal: [`With a wider opening, the arcs from $${A}$ and $${B}$ meet at $${Q}$, off the ray. $${T}$ and $${Q}$ are each as far from $${A}$ as from $${B}$, so the line through them is perpendicular to the radius $${O}${T}$.`, `Then draw the line through $${T}$ and $${Q}$. It is the tangent.`],
    }
  },
  equilateral: (n, s) => {
    const { given: [P], pair: [A, B], meet: Q } = n
    const p = equilateralPicture(n, s)
    return {
      prompt: `Point $${P}$ is on line $ℓ$, and you are constructing an equilateral triangle with one vertex at $${P}$. So far you have drawn two arcs from $${P}$ with one opening. They cross $ℓ$ at $${A}$ and $${B}$. Segment $${P}${A}$ is going to be one side of the triangle.`,
      now: p.now,
      done: p.done,
      aria: `Line ℓ with point ${P} on it. Dashed arcs with center ${P} cross ℓ at ${A} and ${B}, one on each side of ${P}.`,
      say: both,
      opening: { right: KEEP, wrong: CHANGE, witness: `Then the two new sides are as long as each other, but not as long as ${P}${A}.` },
      center: { right: two(P, A), wrong: two(A, B), witness: `Arcs from ${A} and ${B} belong to segment ${A}${B}. That is not a side of this triangle.` },
      nudge: `How far does the third vertex have to be from ${P}, and how far from ${A}? Which length is the compass holding now?`,
      reveal: [`All three sides have to be as long as $${P}${A}$, and the compass still holds that length. Arcs from $${P}$ and $${A}$ with that opening meet at $${Q}$, so $${P}${Q} = ${A}${Q} = ${P}${A}$.`, `Then draw $${P}${Q}$ and $${A}${Q}$.`],
    }
  },
  triangle: (n, s) => {
    const { given: [A, B, C], pair: [D, E], meet: F } = n
    const p = copyTrianglePicture(n, s)
    return {
      prompt: `You are copying $\\triangle ${A}${B}${C}$, which has three sides of different lengths. So far you have drawn segment $${D}${E}$ with the same length as $${A}${B}$.`,
      now: p.now,
      done: p.done,
      aria: `Triangle ${A}${B}${C} with ${A}${B} at the bottom. Beside it, segment ${D}${E}, as long as ${A}${B}.`,
      say: pairFrom,
      opening: { right: BOTH[1], wrong: BOTH[0], witness: `With one opening for both arcs, the two new sides come out equally long. In △${A}${B}${C} they are not.` },
      center: { right: two(D, E), wrong: two(A, B), witness: `Arcs from ${A} and ${B} stay at the old triangle. The copy stands on another segment.` },
      nudge: `The third vertex of the copy is as far from the two ends of its base as ${C} is from ${A} and ${B}. Are those two distances equal?`,
      reveal: [`The arc from $${D}$ carries the length $${A}${C}$, and the arc from $${E}$ carries the length $${B}${C}$. They meet at $${F}$.`, `Then draw $${D}${F}$ and $${E}${F}$. All three pairs of sides are congruent.`],
    }
  },
}

export const STAGES = Object.keys(NEXT) as Stage[]
/**
 * Three of them twice, so that the words alone do not favor one opening. The choices of the equilateral triangle read like
 * those of the two perpendiculars drawn at a point, where the other opening is right; and of the six steps with one arc,
 * four keep the opening.
 */
export const DEALT: readonly Stage[] = [...STAGES, 'equilateral', 'angle second', 'parallel second']

export function nextDraft(stage: Stage, names: Names, view: View = VIEW): PartsDraft {
  const n = NEXT[stage](names, view.size)
  const cells = [
    { id: 'p', text: n.say(n.opening.right, n.center.right) },
    { id: 'q', text: n.say(n.opening.wrong, n.center.right) },
    { id: 'r', text: n.say(n.opening.right, n.center.wrong) },
    { id: 's', text: n.say(n.opening.wrong, n.center.wrong) },
  ]
  return {
    title: 'The next step',
    prompt: n.prompt,
    figures: [figureOf(n.now, n.aria, view.pose)],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Next step',
          ask: 'Which step comes next?',
          kind: 'choice',
          answer: 'p',
          choices: view.shuffle(cells),
          nudge: n.nudge,
          ruleCard: 'glo-compass',
          reveal: n.reveal,
          wrongNote: 'Ask two things: where does the compass point go, and which length does the opening have to carry?',
          figureAfter: figureOf(n.done, 'The finished construction, with every arc and the thick line or segments that complete it.', view.pose),
        },
        [
          { id: 'glo_opening_changed', answer: 'q', witness: n.opening.witness },
          { id: n.center.id ?? 'glo_wrong_center', answer: 'r', witness: n.center.witness },
          { id: 'glo_wrong_center', answer: 's', witness: 'Look at where your arcs start. From there, no opening leads to what you are drawing.' },
        ],
      ),
    ],
    params: { stage, names: names.given.join(''), turn: view.pose.turn, variant: 'next step' },
  }
}

// --- how far to open the compass ------------------------------------------------------------------------------------

export function openingDraft(c: number, unit: 'cm' | 'mm', where: 'segment' | 'line', names: Names, view: View = VIEW): PartsDraft {
  const { given, pair } = names
  const [A, B] = where === 'segment' ? given : pair
  const P = given[0]
  const prompt =
    where === 'segment'
      ? `Segment $${A}${B}$ is $${c}$ ${unit} long. To find its perpendicular bisector, you draw arcs from $${A}$ and from $${B}$, all with one opening.`
      : `Point $${P}$ is not on line $ℓ$. To draw the perpendicular to $ℓ$ through $${P}$, you first draw an arc from $${P}$. It crosses $ℓ$ at $${A}$ and $${B}$, which are $${c}$ ${unit} apart. Next come arcs from $${A}$ and from $${B}$, both with one opening.`
  const scene: Scene = where === 'segment' ? { dots: [{ name: A, at: [-2.6, 0] }, { name: B, at: [2.6, 0] }], items: [{ is: 'line', from: [-2.6, 0], to: [2.6, 0], label: `${c} ${unit}` }] } : throughOffPicture(names, view.size).now
  const aria = where === 'segment' ? `Segment ${A}${B}, ${c} ${unit} long. Nothing else is drawn.` : NEXT['through off'](names, view.size).aria
  return {
    title: 'How far to open the compass',
    prompt,
    figures: [figureOf(scene, aria, view.pose)],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'The opening has to be more than',
          ask: `The arcs from $${A}$ and $${B}$ have to cross each other. The opening must be more than which length?`,
          kind: 'exact',
          answer: String(c / 2),
          unit,
          hint: 'Type a whole number, like 43.',
          nudge: `Imagine a very small opening, and let it grow. Where are the two arcs when they reach each other for the first time?`,
          ruleCard: 'glo-opening',
          reveal: [`With an opening of $${c} \\div 2 = ${c / 2}$ ${unit}, the two arcs only touch, at the midpoint of $${A}${B}$. With more than $${c / 2}$ ${unit} they cross on both sides of $${A}${B}$.`],
          wrongNote: 'Look for the opening at which the two arcs just begin to reach each other. Any larger opening works, and any smaller one does not.',
        },
        [{ id: 'glo_full_gap', answer: String(c), given: true, witness: `That is the whole way from ${A} to ${B}. The arcs do cross with such an opening, but they already cross with a smaller one.` }],
      ),
    ],
    params: { c, unit, where, variant: 'opening' },
  }
}

// --- why it works -----------------------------------------------------------------------------------------------------

export type Proof = 'angle halves' | 'segment angles' | 'copied angle' | 'off angles' | 'segment middle' | 'segment right' | 'off middle'
type Reason = 'SSS' | 'SAS' | 'ASA' | 'HL'
const REASONS: readonly PartChoice[] = [
  { id: 'SSS', text: 'SSS' },
  { id: 'SAS', text: 'SAS' },
  { id: 'ASA', text: 'ASA' },
  { id: 'HL', text: 'HL' },
]

interface Why {
  prompt: string
  goal: string
  scene: Scene
  aria: string
  /**
   * The two triangles, vertices in corresponding order, and the second one again in an order that does not match. The
   * vertices never stand in the order of the angles the problem prints: then she would only have to copy the letters.
   */
  pair: [string, string]
  order: string
  /** Two triangles that hold the wrong parts, in the same style. */
  wrong?: { pair: [string, string]; order: string; witness: string }
  nudge: string
  holds: string
  reason: 'SSS' | 'SAS'
  facts: string
}

const tick = (from_: Item & { is: 'line' }, ticks: 1 | 2): Item => ({ ...from_, ticks })
const side = (a: readonly [number, number], b: readonly [number, number], ticks?: 1 | 2): Item => (ticks ? tick({ is: 'line', from: a, to: b }, ticks) : { is: 'line', from: a, to: b, look: 'aid' })

const WHY: Record<Proof, (n: Names, s: Size) => Why> = {
  'angle halves': (n, s) => {
    const { given: [A, B, C], pair: [D, E], meet: F } = n
    const { done, at } = bisectorPicture(n, s)
    return {
      prompt: `Ray $${B}${F}$ was constructed to bisect $∠${A}${B}${C}$. The arc from $${B}$ crosses the sides at $${D}$ and $${E}$, and arcs with one opening from $${D}$ and $${E}$ meet at $${F}$.`,
      goal: `$∠${D}${B}${F} \\cong ∠${E}${B}${F}$`,
      scene: joined(done, [], [side(at.B, at.D, 1), side(at.B, at.E, 1), side(at.D, at.F, 2), side(at.E, at.F, 2), side(at.D, at.E)]),
      aria: `${KNOWN['angle bisector'].aria(n)} ${B}${D} and ${B}${E} have one tick mark each. ${D}${F} and ${E}${F} have two tick marks each. ${D} and ${E} are joined.`,
      pair: [`${B}${D}${F}`, `${B}${E}${F}`],
      order: `${B}${F}${E}`,
      wrong: { pair: [`${D}${B}${E}`, `${D}${F}${E}`], order: `${D}${E}${F}`, witness: `Neither of these triangles has ∠${D}${B}${F} or ∠${E}${B}${F} as one of its angles.` },
      nudge: 'Find a triangle that has the first angle as one of its angles, and another one that has the second angle.',
      holds: `$∠${D}${B}${F}$ is an angle of $\\triangle ${B}${D}${F}$, and $∠${E}${B}${F}$ is the matching angle of $\\triangle ${B}${E}${F}$.`,
      reason: 'SSS',
      facts: `$${B}${D} = ${B}${E}$ and $${D}${F} = ${E}${F}$, because each pair was drawn with one opening. $${B}${F}$ is a side of both triangles.`,
    }
  },
  'segment angles': (n, s) => {
    const { given: [A, B], pair: [C, D] } = n
    const { done, at } = perpendicularBisectorPicture(n, s)
    return {
      prompt: `Line $${C}${D}$ was constructed as the perpendicular bisector of $${A}${B}$. All arcs, from $${A}$ and from $${B}$, were drawn with one opening, and they meet at $${C}$ and $${D}$. You are starting the proof that the construction works.`,
      goal: `$∠${A}${C}${D} \\cong ∠${B}${C}${D}$`,
      scene: joined(done, [], [side(at.A, at.C, 1), side(at.B, at.C, 1), side(at.A, at.D, 1), side(at.B, at.D, 1)]),
      aria: `${KNOWN['segment bisector'].aria(n)} ${A}${C}, ${B}${C}, ${A}${D} and ${B}${D} have one tick mark each.`,
      pair: [`${C}${A}${D}`, `${C}${B}${D}`],
      order: `${C}${D}${B}`,
      wrong: { pair: [`${A}${C}${B}`, `${A}${D}${B}`], order: `${A}${B}${D}`, witness: `Neither of these triangles has ∠${A}${C}${D} or ∠${B}${C}${D} as one of its angles.` },
      nudge: 'Find a triangle that has the first angle as one of its angles, and another one that has the second angle.',
      holds: `$∠${A}${C}${D}$ is an angle of $\\triangle ${C}${A}${D}$, and $∠${B}${C}${D}$ is the matching angle of $\\triangle ${C}${B}${D}$.`,
      reason: 'SSS',
      facts: `$${A}${C} = ${B}${C}$ and $${A}${D} = ${B}${D}$, because all arcs were drawn with one opening. $${C}${D}$ is a side of both triangles.`,
    }
  },
  'copied angle': (n, s) => {
    const { given: [A, B, C], pair: [D, E], copy: [Q, R, S] } = n
    const { done, at } = copyAnglePicture(n, s)
    return {
      prompt: `$∠${A}${B}${C}$ was copied. The arcs from $${B}$ and $${Q}$ were drawn with one opening. The arc from $${R}$ was drawn with the opening $${D}${E}$, and it meets the arc from $${Q}$ at $${S}$.`,
      goal: `$∠${D}${B}${E} \\cong ∠${R}${Q}${S}$`,
      scene: joined(done, [], [side(at.B, at.D, 1), side(at.B, at.E, 1), side(at.Q, at.R, 1), side(at.Q, at.S, 1), side(at.D, at.E, 2), side(at.R, at.S, 2)]),
      aria: `${KNOWN['copied angle'].aria(n)} ${B}${D}, ${B}${E}, ${Q}${R} and ${Q}${S} have one tick mark each. ${D}${E} and ${R}${S} have two tick marks each.`,
      pair: [`${B}${D}${E}`, `${Q}${R}${S}`],
      order: `${S}${R}${Q}`,
      nudge: 'The order of the letters says which vertex belongs to which. Where are the two angles you want to compare?',
      holds: `The two angles are at $${B}$ and at $${Q}$, so these two vertices stand in the same place in both names.`,
      reason: 'SSS',
      facts: `$${B}${D} = ${Q}${R}$ and $${B}${E} = ${Q}${S}$, because the arcs from $${B}$ and $${Q}$ have one opening. $${D}${E} = ${R}${S}$, because the compass carried that length over.`,
    }
  },
  'off angles': (n, s) => {
    const { given: [P], pair: [A, B], meet: Q } = n
    const { done, at } = throughOffPicture(n, s)
    return {
      prompt: `Line $${P}${Q}$ was constructed as the perpendicular to $ℓ$ through $${P}$. The arc from $${P}$ crosses $ℓ$ at $${A}$ and $${B}$, and arcs with one opening from $${A}$ and $${B}$ meet at $${Q}$. You are starting the proof that the construction works.`,
      goal: `$∠${A}${P}${Q} \\cong ∠${B}${P}${Q}$`,
      scene: joined(done, [], [side(at.P, at.A, 1), side(at.P, at.B, 1), side(at.A, at.Q, 2), side(at.B, at.Q, 2)]),
      aria: `${KNOWN['through off'].aria(n)} ${P}${A} and ${P}${B} have one tick mark each. ${A}${Q} and ${B}${Q} have two tick marks each.`,
      pair: [`${P}${A}${Q}`, `${P}${B}${Q}`],
      order: `${P}${Q}${B}`,
      wrong: { pair: [`${A}${P}${B}`, `${A}${Q}${B}`], order: `${A}${B}${Q}`, witness: `Neither of these triangles has ∠${A}${P}${Q} or ∠${B}${P}${Q} as one of its angles.` },
      nudge: 'Find a triangle that has the first angle as one of its angles, and another one that has the second angle.',
      holds: `$∠${A}${P}${Q}$ is an angle of $\\triangle ${P}${A}${Q}$, and $∠${B}${P}${Q}$ is the matching angle of $\\triangle ${P}${B}${Q}$.`,
      reason: 'SSS',
      facts: `$${P}${A} = ${P}${B}$ and $${A}${Q} = ${B}${Q}$, because each pair was drawn with one opening. $${P}${Q}$ is a side of both triangles.`,
    }
  },
  'segment middle': (n, s) => middle(n, s, 'length'),
  'segment right': (n, s) => middle(n, s, 'angle'),
  'off middle': (n, s) => {
    const { given: [P], pair: [A, B], meet: Q } = n
    const { done, at } = throughOffPicture(n, s)
    return {
      prompt: `Line $${P}${Q}$ was constructed as the perpendicular to $ℓ$ through $${P}$, and it crosses $ℓ$ at $M$. The arc from $${P}$ crosses $ℓ$ at $${A}$ and $${B}$, so $${P}${A} = ${P}${B}$. It has already been shown that $∠${A}${P}M \\cong ∠${B}${P}M$.`,
      goal: `$∠${A}M${P} \\cong ∠${B}M${P}$`,
      scene: joined(done, [{ name: 'M', at: at.M }], [side(at.P, at.A, 1), side(at.P, at.B, 1), side(at.A, at.Q), side(at.B, at.Q)]),
      aria: `${KNOWN['through off'].aria(n)} It crosses ℓ at M. ${P}${A} and ${P}${B} have one tick mark each. ${Q} is joined to ${A} and ${B}.`,
      pair: [`${P}${A}M`, `${P}${B}M`],
      order: `M${B}${P}`,
      wrong: { pair: [`${P}${A}M`, `${Q}${A}M`], order: `M${A}${Q}`, witness: `The first triangle has ∠${A}M${P} as an angle, but the second one does not have ∠${B}M${P}.` },
      nudge: 'Find a small triangle that has the first angle as one of its angles, and another one that has the second angle.',
      holds: `$∠${A}M${P}$ is an angle of $\\triangle ${P}${A}M$, and $∠${B}M${P}$ is the matching angle of $\\triangle ${P}${B}M$.`,
      reason: 'SAS',
      facts: `$${P}${A} = ${P}${B}$, $∠${A}${P}M \\cong ∠${B}${P}M$, and $${P}M$ is a side of both triangles. The angle lies between the two sides.`,
    }
  },
}

/** The small triangles at the crossing point of a perpendicular bisector: the second half of its proof. */
function middle(n: Names, s: Size, wanted: 'length' | 'angle'): Why {
  const { given: [A, B], pair: [C, D] } = n
  const { done, at } = perpendicularBisectorPicture(n, s)
  const part = (X: string): string => (wanted === 'length' ? `${X}M` : `∠${X}M${C}`)
  return {
    prompt: `Line $${C}${D}$ was constructed as the perpendicular bisector of $${A}${B}$, and it crosses $${A}${B}$ at $M$. The arcs from $${A}$ and $${B}$ have one opening, so $${A}${C} = ${B}${C}$. It has already been shown that $∠${A}${C}M \\cong ∠${B}${C}M$.`,
    goal: wanted === 'length' ? `$${A}M = ${B}M$` : `$∠${A}M${C} \\cong ∠${B}M${C}$`,
    scene: joined(done, [{ name: 'M', at: at.M }], [side(at.A, at.C, 1), side(at.B, at.C, 1), side(at.A, at.D), side(at.B, at.D)]),
    aria: `${KNOWN['segment bisector'].aria(n)} It crosses the segment at M. ${A}${C} and ${B}${C} have one tick mark each. ${D} is joined to ${A} and ${B}.`,
    pair: [`${C}${A}M`, `${C}${B}M`],
    order: `M${B}${C}`,
    wrong: { pair: [`${C}${A}M`, `${D}${A}M`], order: `M${A}${D}`, witness: `The first triangle has ${part(A)} as one of its parts, but the second one does not have ${part(B)}.` },
    nudge: wanted === 'length' ? 'Find a small triangle that has the first segment as a side, and another one that has the second segment.' : 'Find a small triangle that has the first angle as one of its angles, and another one that has the second angle.',
    holds: wanted === 'length' ? `$${A}M$ is a side of $\\triangle ${C}${A}M$, and $${B}M$ is the matching side of $\\triangle ${C}${B}M$.` : `$∠${A}M${C}$ is an angle of $\\triangle ${C}${A}M$, and $∠${B}M${C}$ is the matching angle of $\\triangle ${C}${B}M$.`,
    reason: 'SAS',
    facts: `$${A}${C} = ${B}${C}$, $∠${A}${C}M \\cong ∠${B}${C}M$, and $${C}M$ is a side of both triangles. The angle lies between the two sides.`,
  }
}

const congruent = ([p, q]: readonly [string, string]): string => `$\\triangle ${p} \\cong \\triangle ${q}$`

const REASON_NOTES: Record<'SSS' | 'SAS', Partial<Record<Reason, string>>> = {
  SSS: {
    SAS: 'SAS needs a pair of congruent angles. So far the compass has only compared lengths.',
    ASA: 'ASA needs two pairs of congruent angles. So far the compass has only compared lengths.',
    HL: 'HL is for right triangles. Nothing here says that these triangles have a right angle.',
  },
  SAS: {
    SSS: 'SSS needs three pairs of congruent sides. Look again at which sides have been compared so far.',
    ASA: 'ASA needs two pairs of congruent angles. So far only one pair is known.',
    HL: 'HL is for right triangles. Nobody has shown yet that there is a right angle in these triangles.',
  },
}

export function whyDraft(proof: Proof, names: Names, view: View = VIEW): PartsDraft {
  const w = WHY[proof](names, view.size)
  const [first, second] = w.pair
  const order = 'geo_vertices_out_of_order' as const
  const orderNote = 'The letters pair up vertices that do not match. Go through the two names letter by letter, and find each pair in the picture.'
  const others: (PartTrap & { text: string })[] = w.wrong
    ? [
        { id: order, answer: 'q', text: congruent([first, w.order]), witness: orderNote },
        { id: 'glo_wrong_pair', answer: 'r', text: congruent(w.wrong.pair), witness: w.wrong.witness },
        { id: 'glo_wrong_pair', answer: 's', text: congruent([w.wrong.pair[0], w.wrong.order]), witness: w.wrong.witness },
      ]
    : [
        { id: order, answer: 'q', text: congruent([first, w.order]), witness: orderNote },
        { id: order, answer: 'r', text: congruent([first, `${second[1]}${second[0]}${second[2]}`]), witness: orderNote },
        { id: order, answer: 's', text: congruent([first, `${second[1]}${second[2]}${second[0]}`]), witness: orderNote },
      ]
  const triangles: Part = makePart(
    {
      id: 'a',
      label: 'The two triangles',
      ask: `Which statement about triangles would show that ${w.goal}?`,
      kind: 'choice',
      answer: 'p',
      choices: view.shuffle([{ id: 'p', text: congruent(w.pair) }, ...others.map(({ answer: id, text }) => ({ id, text }))]),
      nudge: w.nudge,
      ruleCard: 'glo-why',
      reveal: [w.holds, `So you need ${congruent(w.pair)}.`],
      wrongNote: 'Find the two parts in the picture, then the two triangles they belong to. Name the matching vertices in the same order.',
    },
    others.map(({ id, answer, witness }) => ({ id, answer, witness })),
  )
  const notes = REASON_NOTES[w.reason]
  return {
    title: 'Why does it work?',
    prompt: w.prompt,
    figures: [figureOf(w.scene, w.aria, view.pose)],
    parts: [
      triangles,
      makePart(
        {
          id: 'b',
          label: 'The reason',
          ask: 'Which reason proves that these two triangles are congruent? Use only what is known so far.',
          kind: 'choice',
          layout: 'grid',
          answer: w.reason,
          choices: view.shuffle(REASONS),
          nudge: 'List three pairs of parts that you know are congruent. Do not forget a side that belongs to both triangles.',
          ruleCard: 'glo-why',
          reveal: [w.facts, w.reason === 'SSS' ? 'That makes three pairs of sides: SSS.' : 'That makes a side, an angle and a side: SAS.'],
          wrongNote: 'Mark only the pairs you are told about, and a side that belongs to both triangles.',
        },
        REASONS.flatMap(({ id }): PartTrap[] => {
          const witness = notes[id as Reason]
          return witness ? [{ id: 'glo_wrong_congruence', answer: id, witness }] : []
        }),
      ),
    ],
    params: { proof, names: names.given.join(''), turn: view.pose.turn, reason: w.reason, variant: w.reason === 'SSS' ? 'why, from lengths' : 'why, at the crossing' },
  }
}

// --- the draw ----------------------------------------------------------------------------------------------------------

const PLANS = { which: 25, next: 35, opening: 15, lengths: 12, crossing: 13 }
const LENGTHS: readonly Proof[] = ['angle halves', 'segment angles', 'copied angle', 'off angles']
const CROSSING: readonly Proof[] = ['segment middle', 'segment right', 'off middle']

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, PLANS)
  const names = pickNames(rng)
  const view: View = {
    size: { angle: rng.pick([50, 55, 60, 65, 70, 75]), wide: rng.int(0, 2) },
    pose: { turn: rng.pick([0, 0, 10, -10, 20, -20]), flip: rng.chance(0.5) },
    shuffle: (items) => rng.shuffle(items),
    wording: rng.int(0, 2),
  }
  if (plan === 'which') {
    const known = rng.pick(Object.keys(KNOWN) as Known[])
    const besides = rng.pick((Object.keys(KNOWN) as Known[]).filter((k) => k !== known && k !== KNOWN[known].twin))
    return whichDraft(known, besides, names, view)
  }
  if (plan === 'next') return nextDraft(rng.pick(DEALT), names, view)
  if (plan === 'opening') {
    // Lengths a compass can reach.
    const [c, unit] = rng.chance(0.25) ? ([2 * rng.int(3, 15), 'cm'] as const) : ([2 * rng.int(16, 60), 'mm'] as const)
    return openingDraft(c, unit, rng.pick(['segment', 'line']), names, view)
  }
  return whyDraft(rng.pick(plan === 'lengths' ? LENGTHS : CROSSING), names, view)
}

export const CONSTRUCT: PartsTemplate = {
  id: 'glo.construct',
  title: 'Constructions, step by step',
  description: 'Recognize a compass-and-straightedge construction, choose its next step, and say why it works.',
  draw,
}
