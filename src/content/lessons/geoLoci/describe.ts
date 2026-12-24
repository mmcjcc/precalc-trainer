/**
 * glo.describe: which set of points fits a rule, and a number about that set.
 *
 * Every set of choices belongs to one kind of thing (a point, a line, two points, two lines, an angle), and the rule
 * decides which of the four is right: in a plane or in space, exactly or at most, anywhere or only on a segment, as far
 * from A as from B or as far from M as A is. The words that decide are always there: "in a plane", "in space", "flat",
 * "up and down", "exactly", "at most", "of segment AB", "as far from M as A is".
 */
import { makePart, planOf } from '@/content/parts/build'
import { DEGREES_HINT } from '@/content/parts/format'
import type { Part, PartChoice, PartsDraft, PartsFigure, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { between, figureOf, pickTriples, polar, UNITS, type Pose, type Scene, type Unit } from './scene'

/** What only changes how a problem looks: the order of the choices, the first words, a story or none, and the turn of the figure. */
export interface Look {
  shuffle: <T>(items: readonly T[]) => T[]
  lead: string
  /** Which story, or null for the plain rule. */
  story: number | null
  turn: number
}
export const PLAIN: Look = { shuffle: (items) => [...items], lead: 'Look at', story: null, turn: 0 }
const LEADS = ['Look at', 'Take', 'Think of'] as const

type Length = Unit | 'km'
const pose = (look: Look): Pose => ({ turn: look.turn, flip: false })
const told = (look: Look, stories: readonly string[], plain: string): string => (look.story === null ? plain : stories[look.story % stories.length]!)

/** The four sets she chooses from. What each wrong one is called depends on the rule. */
function setPart(look: Look, texts: Record<string, string>, right: string, slips: Record<string, [PartTrap['id'], string]>, words: { nudge: string; ruleCard: string; reveal: string }): Part {
  const choices: PartChoice[] = look.shuffle(Object.entries(texts).map(([id, text]) => ({ id, text })))
  return makePart(
    {
      id: 'a',
      label: 'The set of points',
      ask: 'Which set holds every point that fits, and no other point?',
      kind: 'choice',
      answer: right,
      choices,
      nudge: words.nudge,
      ruleCard: words.ruleCard,
      reveal: [words.reveal],
      wrongNote: 'Pick one point of the set you chose and test it. Then look for a point that fits and is not in your set.',
    },
    Object.entries(slips).map(([answer, [id, witness]]) => ({ id, answer, witness })),
  )
}

interface NumberWords {
  label: string
  ask: string
  answer: number
  unit: string
  nudge: string
  ruleCard: string
  reveal: string[]
  wrongNote: string
}
function numberPart(w: NumberWords, slips: readonly (PartTrap | false)[]): Part {
  const degrees = w.unit === '°'
  return makePart({ id: 'b', kind: 'exact', hint: degrees ? DEGREES_HINT : 'Type a whole number, like 43.', ...w, answer: String(w.answer), ...(degrees ? { angle: 'deg' as const } : {}) }, slips)
}

// --- a fixed distance from a point ------------------------------------------------------------------------------

export interface Reach {
  where: 'plane' | 'space'
  how: 'exactly' | 'at most'
}

export function pointDraft(d: number, unit: Unit, P: string, { where, how }: Reach, look: Look = PLAIN): PartsDraft {
  const right = where === 'plane' ? (how === 'exactly' ? 'circle' : 'disk') : how === 'exactly' ? 'sphere' : 'ball'
  const stories = {
    'plane exactly': [`All the tents of a camp have to stand on a flat field, exactly $${d}$ ${unit} from the water pump $${P}$.`, `A robot drives around on a flat parking lot. It has to stay exactly $${d}$ ${unit} from a post at point $${P}$.`],
    'plane at most': [`A dog in a flat yard is tied to a post at point $${P}$. The rope lets it go at most $${d}$ ${unit} from the post.`, `A sprinkler at point $${P}$ waters every spot of a flat lawn that is at most $${d}$ ${unit} away.`],
    'space exactly': [`A drone has to hover exactly $${d}$ ${unit} from the top $${P}$ of a flagpole. It may be in any direction from there, up and down too.`, `A bird darts about near the top $${P}$ of a tall tree. It can fly in any direction, up and down too, but it always stays exactly $${d}$ ${unit} from $${P}$.`],
    'space at most': [`A router at point $${P}$ reaches every device that is at most $${d}$ ${unit} away, in any direction, up and down too.`, `A lamp at point $${P}$ lights up everything that is at most $${d}$ ${unit} away, in any direction, up and down too.`],
  }[`${where} ${how}`]
  const flat = where === 'plane'
  const space: [PartTrap['id'], string] = flat
    ? ['glo_flat_in_space', 'Your set leaves the plane. Here the points have to stay on a flat surface.']
    : ['glo_flat_in_space', 'Your set stays flat. Here the points may lie in any direction, up and down as well.']
  const inside: [PartTrap['id'], string] = how === 'exactly' ? ['glo_inside_mixed', `Your set also takes in points that are nearer to ${P}. The rule says “exactly”.`] : ['glo_inside_mixed', `Your set leaves out the points that are nearer to ${P}. The rule says “at most”.`]
  const slips = { circle: flat ? inside : space, disk: flat ? inside : space, sphere: flat ? space : inside, ball: flat ? space : inside }
  return {
    title: 'What set of points?',
    prompt: told(look, stories, `${look.lead} all the points in ${flat ? 'a plane' : 'space'} that are ${how} $${d}$ ${unit} from a point $${P}$.`),
    parts: [
      setPart(look, { circle: `A circle with center $${P}$`, disk: `A circle with center $${P}$ and its inside`, sphere: `A sphere with center $${P}$`, ball: `A sphere with center $${P}$ and its inside` }, right, slips, {
        nudge: `Mark a few points that fit, in different directions from ${P}. Which directions are allowed, and may a point be nearer?`,
        ruleCard: 'glo-point',
        reveal: `${flat ? `In a plane, the points $${d}$ ${unit} from $${P}$ go all the way around it: a circle with center $${P}$.` : `In space, the points $${d}$ ${unit} from $${P}$ lie in every direction from it, up and down too: a sphere with center $${P}$.`} ${how === 'exactly' ? '“Exactly” leaves out the points that are nearer.' : '“At most” takes in the points that are nearer as well, so the inside belongs to the set.'}`,
      }),
      numberPart(
        {
          label: 'Greatest distance',
          ask: 'What is the greatest distance between two points of this set?',
          answer: 2 * d,
          unit,
          nudge: `Take two points of the set that are as far apart as they can be. Where does ${P} lie between them?`,
          ruleCard: 'glo-point',
          reveal: [`Take two points on opposite sides of $${P}$. The way from one to the other goes through $${P}$: $${d} + ${d} = ${2 * d}$ ${unit}.`],
          wrongNote: `Go from one side of the set straight through ${P} to the other side.`,
        },
        [{ id: 'glo_one_side_only', answer: String(d), given: true, witness: `That is the distance from ${P} to one point of the set. Two points of the set can be farther apart than that.` }],
      ),
    ],
    params: { d, unit, where, how, variant: flat ? 'point' : 'space' },
  }
}

// --- a fixed distance from a line -------------------------------------------------------------------------------

const LINE_SETS = { one: 'One line parallel to $ℓ$, on one side of it', two: 'Two lines parallel to $ℓ$, one on each side', strip: 'A flat strip with $ℓ$ along its middle', tube: 'A round tube with $ℓ$ along its middle' }

/** `Q`: a point on one side, when the rule keeps to that side, and its distance from the line. */
export function lineDraft(d: number, unit: Unit, { where, how }: Reach, look: Look = PLAIN, Q?: { name: string; far: number }): PartsDraft {
  const right = Q ? 'one' : where === 'space' ? 'tube' : how === 'exactly' ? 'two' : 'strip'
  const stories = Q
    ? [`A straight fence $ℓ$ runs across a flat field. A tree at point $${Q.name}$ is $${Q.far}$ ${unit} from the fence. Flowers may be planted exactly $${d}$ ${unit} from the fence, on the side where the tree is.`]
    : where === 'space'
      ? [`A straight cable $ℓ$ is stretched between two tall towers, high above the ground. A drone may fly anywhere in the space around it, as long as it stays exactly $${d}$ ${unit} from $ℓ$.`]
      : how === 'exactly'
        ? [`A straight cable $ℓ$ is buried under a flat field. Marker posts may stand anywhere on the field, exactly $${d}$ ${unit} from the cable.`]
        : [`A straight gas pipe $ℓ$ is buried under a flat field. Nobody may dig at a spot that is at most $${d}$ ${unit} from the pipe.`]
  const plain = Q
    ? `Line $ℓ$ and point $${Q.name}$ lie in a plane, and $${Q.name}$ is $${Q.far}$ ${unit} from $ℓ$. ${look.lead} all the points of the plane that are exactly $${d}$ ${unit} from $ℓ$, on the same side of it as $${Q.name}$.`
    : `${look.lead} all the points in ${where === 'plane' ? 'a plane' : 'space'} that are ${how} $${d}$ ${unit} from a line $ℓ$${where === 'plane' ? ' in that plane' : ''}.`
  const inSpace: [PartTrap['id'], string] = ['glo_flat_in_space', 'Your set stays in one plane. Here you may leave the line in any direction, all the way around it.']
  const slips: Record<string, [PartTrap['id'], string]> = {
    one: ['glo_one_line', where === 'space' ? 'Your set lies on one side of ℓ only. Here you may leave the line in any direction, all the way around it.' : 'Your set lies on one side of ℓ only. The rule allows both sides.'],
    two: where === 'space' ? inSpace : Q ? ['glo_side_ignored', `Your set lies on both sides of ℓ. The rule keeps to the side of ${Q.name}.`] : ['glo_inside_mixed', 'Your set leaves out the points that are nearer to ℓ. The rule says “at most”.'],
    strip: where === 'space' ? inSpace : ['glo_inside_mixed', 'Your set also takes in points that are nearer to ℓ. The rule says “exactly”.'],
    tube: ['glo_flat_in_space', 'Your set leaves the plane. Here the points have to stay on a flat surface.'],
  }
  delete slips[right]
  const reveal = {
    one: `The points $${d}$ ${unit} from $ℓ$ on that side make one line parallel to $ℓ$. The rule leaves out the other side.`,
    two: `On each side of $ℓ$, the points $${d}$ ${unit} away make a line parallel to $ℓ$. There are two sides, so there are two lines.`,
    strip: `The points $${d}$ ${unit} away make a parallel line on each side of $ℓ$. “At most” takes in everything between those lines: a flat strip with $ℓ$ along its middle.`,
    tube: `In space you can go $${d}$ ${unit} away from $ℓ$ in every direction around it. All those points make a round tube with $ℓ$ along its middle. In geometry it is called a cylinder with axis $ℓ$.`,
  }[right]
  const across = { two: 'How far apart are the two lines?', strip: 'How wide is the strip?', tube: 'How far is it straight across the tube?' }
  return {
    title: 'What set of points?',
    prompt: told(look, stories, plain),
    figures: [lineFigure(look, Q)],
    parts: [
      setPart(look, LINE_SETS, right, slips, { nudge: 'Mark one point that fits. Then look for others: along the line, on its other side, and out of the plane if you are allowed to leave it.', ruleCard: 'glo-line', reveal }),
      right === 'one'
        ? numberPart(
            {
              label: `Distance from ${Q!.name}`,
              ask: `How far is $${Q!.name}$ from the nearest point of the set?`,
              answer: Math.abs(Q!.far - d),
              unit,
              nudge: `Go straight from ${Q!.name} toward ℓ, or away from it. Where do you meet the set?`,
              ruleCard: 'glo-line',
              reveal: [`$${Q!.name}$ is $${Q!.far}$ ${unit} from $ℓ$ and the set is $${d}$ ${unit} from $ℓ$, on the same side: $${Math.max(Q!.far, d)} - ${Math.min(Q!.far, d)} = ${Math.abs(Q!.far - d)}$ ${unit}.`],
              wrongNote: `ℓ, the set and ${Q!.name} are in a row, not always in this order. Two of the distances are given. Which one is asked?`,
            },
            [{ id: 'glo_side_ignored', answer: String(Q!.far + d), witness: `That is how far ${Q!.name} is from the parallel line on the other side of ℓ.` }],
          )
        : numberPart(
            {
              label: 'Distance across',
              ask: across[right],
              answer: 2 * d,
              unit,
              nudge: 'Start on one side and walk straight across ℓ to the other side.',
              ruleCard: 'glo-line',
              reveal: [`From one side to $ℓ$ it is $${d}$ ${unit}, and from $ℓ$ to the other side it is $${d}$ ${unit} again: $${d} + ${d} = ${2 * d}$ ${unit}.`],
              wrongNote: 'Go from one side of the set straight across ℓ to the other side.',
            },
            [{ id: 'glo_one_side_only', answer: String(d), given: true, witness: 'That takes you from ℓ to one side of the set. You are asked for the whole way across.' }],
          ),
    ],
    params: { d, unit, where, how, ...(Q ? { q: Q.far } : {}), variant: Q ? 'one side of a line' : 'line' },
  }
}

function lineFigure(look: Look, Q?: { name: string; far: number }): PartsFigure {
  const height = Q ? Math.min(2.6, 0.9 + Q.far / 16) : 0
  const scene: Scene = { dots: Q ? [{ name: Q.name, at: [0.8, height] }] : [], items: [{ is: 'line', from: [-3.4, 0], to: [3.4, 0], ends: 'both', name: 'ℓ' }] }
  return figureOf(scene, Q ? `A line ℓ and a point ${Q.name} that is not on it. Nothing else is drawn.` : 'A line ℓ. Nothing else is drawn.', pose(look))
}

// --- the same distance from two points --------------------------------------------------------------------------

/** `around`: the rule measures from the midpoint M alone, so the set goes around it. */
export type Room = 'plane' | 'space' | 'segment' | 'around'
const MIDDLE = 'M'

const pointSets = (A: string, B: string): Record<string, string> => ({
  point: `Only the midpoint of $${A}${B}$`,
  line: `The line perpendicular to $${A}${B}$ at its midpoint`,
  plane: `The plane perpendicular to $${A}${B}$ at its midpoint`,
  circle: `The circle that has $${A}${B}$ as a diameter`,
})
const CIRCLE_FOR_EQUAL = (A: string, B: string): [PartTrap['id'], string] => ['glo_always_circle', `Go along your circle toward ${A}. You come nearer to ${A} and get farther from ${B}.`]

/** What the other sets mean when the rule measures from the midpoint of two points alone. */
const MEASURED_FROM = (A: string, B: string): Record<'point' | 'line', [PartTrap['id'], string]> => ({
  point: ['glo_which_distance', `${MIDDLE} itself is where you measure from. The rule asks for points that are as far from ${MIDDLE} as ${A} is.`],
  line: ['glo_which_distance', `The points of your line are as far from ${A} as from ${B}. The rule measures from ${MIDDLE} alone.`],
})
const AROUND = {
  nudge: (from: string, like: string): string => `The rule measures from ${from} alone. How far is ${like} from ${from}? Mark a few points at that distance, in different directions from ${from}.`,
  reveal: (from: string, like: string, circle: string): string => `The rule fixes one distance from one point: every point of the set is as far from $${from}$ as ${like} is. In a plane that is a circle with center $${from}$, and it is ${circle}.`,
}

export function twoPointsDraft(c: number, unit: Unit, [A, B]: readonly [string, string], room: Room, look: Look = PLAIN): PartsDraft {
  const right = ({ segment: 'point', plane: 'line', space: 'plane', around: 'circle' } as const)[room]
  const stories = {
    plane: [`Two campsites $${A}$ and $${B}$ are $${c}$ ${unit} apart on flat land. A well may be dug anywhere on that land, as long as it is as far from $${A}$ as from $${B}$.`, `Two radio towers $${A}$ and $${B}$ stand $${c}$ ${unit} apart on a flat plain. A hiker walks on the plain and always stays as far from $${A}$ as from $${B}$.`],
    space: [`Two drones hover at points $${A}$ and $${B}$, $${c}$ ${unit} apart. A third drone may fly anywhere in space, as long as it is as far from $${A}$ as from $${B}$.`],
    segment: [`A straight path of $${c}$ ${unit} leads from gate $${A}$ to gate $${B}$. A bench has to stand on segment $${A}${B}$, as far from $${A}$ as from $${B}$.`],
    around: [`Two posts $${A}$ and $${B}$ are $${c}$ ${unit} apart on a flat field, and a tap $${MIDDLE}$ is at the midpoint of segment $${A}${B}$. A tree may be planted anywhere on the field, as long as it is as far from $${MIDDLE}$ as post $${A}$ is.`],
  }[room]
  const same = `the same distance from $${A}$ as from $${B}$`
  const plain = {
    plane: `Points $${A}$ and $${B}$ are $${c}$ ${unit} apart in a plane. ${look.lead} all the points of the plane that are ${same}.`,
    space: `Points $${A}$ and $${B}$ are $${c}$ ${unit} apart. ${look.lead} all the points in space that are ${same}.`,
    segment: `Points $${A}$ and $${B}$ are $${c}$ ${unit} apart. ${look.lead} all the points of segment $${A}${B}$ that are ${same}.`,
    around: `Points $${A}$ and $${B}$ are $${c}$ ${unit} apart in a plane, and $${MIDDLE}$ is the midpoint of segment $${A}${B}$. ${look.lead} all the points of the plane that are as far from $${MIDDLE}$ as $${A}$ is.`,
  }[room]
  const around = room === 'around'
  const whichDistance = MEASURED_FROM(A, B)
  const slips: Record<string, [PartTrap['id'], string]> = {
    point: around ? whichDistance.point : ['glo_single_point', `The midpoint of ${A}${B} fits, but there are other points that are as far from ${A} as from ${B}.`],
    line: around ? whichDistance.line : room === 'segment' ? ['glo_room_ignored', `Most of your line lies off segment ${A}${B}. The rule keeps you on the segment.`] : ['glo_flat_in_space', 'Your set goes in one direction only. In space there are more points that fit, in front of the page and behind it.'],
    plane: room === 'segment' ? ['glo_room_ignored', `Most of your plane lies off segment ${A}${B}. The rule keeps you on the segment.`] : ['glo_flat_in_space', 'Your set leaves the plane. Here the points have to stay on a flat surface.'],
    circle: CIRCLE_FOR_EQUAL(A, B),
  }
  delete slips[right]
  return {
    title: 'What set of points?',
    prompt: told(look, stories, plain),
    // With M in the picture the length has a line of its own: beside AM it would read as half of AB.
    figures: [figureOf({ dots: [{ name: A, at: [-2.6, 0] }, { name: B, at: [2.6, 0] }, ...(around ? [{ name: MIDDLE, at: [0, 0] as const }] : [])], items: around ? [{ is: 'line', from: [-2.6, 0], to: [2.6, 0] }, { is: 'line', from: [-2.6, -0.6], to: [2.6, -0.6], look: 'aid', ends: 'both', label: `${c} ${unit}` }] : [{ is: 'line', from: [-2.6, 0], to: [2.6, 0], label: `${c} ${unit}` }] }, `Segment ${A}${B}, ${c} ${unit} long${around ? `, with its midpoint ${MIDDLE}` : ''}. Nothing else is drawn.`, pose(look))],
    parts: [
      setPart(look, pointSets(A, B), right, slips, {
        nudge: around ? AROUND.nudge(MIDDLE, A) : `Find one point that is as far from ${A} as from ${B}. Which way can you move away from it so that the two distances stay equal, and does the rule let you go there?`,
        ruleCard: around ? 'glo-point' : 'glo-equal',
        reveal: {
          point: `On segment $${A}${B}$, moving off the midpoint brings you nearer to one end. So only the midpoint of $${A}${B}$ fits.`,
          line: `The midpoint fits. So does every point straight above or below it: the line perpendicular to $${A}${B}$ at its midpoint, which is the perpendicular bisector of $${A}${B}$.`,
          plane: `The midpoint fits. So does every point you reach from it at a right angle to $${A}${B}$, in any direction. Together they make the plane perpendicular to $${A}${B}$ at its midpoint.`,
          circle: AROUND.reveal(MIDDLE, `$${A}$`, `the one that has $${A}${B}$ as a diameter`),
        }[right],
      }),
      around ? aroundPart(MIDDLE, c, unit, `$${MIDDLE}$ is the midpoint of $${A}${B}$, so it is as far from $${A}$ as from $${B}$`, `That is the whole way from ${A} to ${B}.`) : halfPart({ from: A, half: c, unit, ask: room === 'segment' ? `How far is $${A}$ from that point?` : `How far is $${A}$ from the nearest point of the set?`, near: room === 'segment' ? `That point is the midpoint of $${A}${B}$` : `The nearest point is the midpoint of $${A}${B}$`, whole: `That is the whole way from ${A} to ${B}.` }),
    ],
    params: { c, unit, room, variant: around ? 'around the middle' : 'two points' },
  }
}

/** The number part when the rule measures from the middle of a gap: the distance of the set from there. */
function aroundPart(from: string, gap: number, unit: string, why: string, whole: string): Part {
  return numberPart(
    {
      label: `Distance from ${from}`,
      ask: `How far is each point of the set from $${from}$?`,
      answer: gap / 2,
      unit,
      nudge: `Every point of the set is equally far from ${from}, so one point is enough. Which one do you know already?`,
      ruleCard: 'glo-point',
      reveal: [`${why}: $${gap} \\div 2 = ${gap / 2}$ ${unit}. Every point of the set has that distance from $${from}$.`],
      wrongNote: `${from} is halfway across the gap that is given. Start from that.`,
    },
    [{ id: 'glo_full_gap', answer: String(gap), given: true, witness: whole }],
  )
}

/** Half of a given gap: the number part of every "same distance" rule. */
function halfPart(w: { from: string; half: number; unit: string; ask: string; near: string; whole: string }): Part {
  const degrees = w.unit === '°'
  const [whole, half] = degrees ? [`${w.half}^\\circ`, `${w.half / 2}^\\circ`] : [`${w.half}`, `${w.half / 2}`]
  return numberPart(
    {
      label: degrees ? 'Angle with one side' : `Distance from ${w.from}`,
      ask: w.ask,
      answer: w.half / 2,
      unit: w.unit,
      nudge: degrees ? 'The set splits the angle. How do the two pieces compare?' : 'The set splits the gap. How do the two pieces compare?',
      ruleCard: 'glo-equal',
      reveal: [`${w.near}: $${whole} \\div 2 = ${half}$${degrees ? '' : ` ${w.unit}`}.`],
      wrongNote: `The set splits ${degrees ? 'the angle' : 'the gap'} into two equal parts. You are asked for one of them.`,
    },
    [{ id: 'glo_full_gap', answer: String(w.half), given: true, witness: w.whole }],
  )
}

// --- the same distance from two parallel lines or planes ----------------------------------------------------------

/** `around`: the rule measures from a point T midway between the lines. */
export type Between = 'lines' | 'planes' | 'on a line' | 'around'
const MIDWAY = 'T'

export function twoLinesDraft(w: number, unit: Unit, [j, k]: readonly [string, string], between: Between, look: Look = PLAIN): PartsDraft {
  const right = { lines: 'line', planes: 'plane', 'on a line': 'point', around: 'circle' }[between]
  const around = between === 'around'
  const same = `the same distance from $${j}$ as from $${k}$`
  const plain = {
    lines: `${look.lead === 'Take' ? `In a plane, two parallel lines $${j}$ and $${k}$ are $${w}$ ${unit} apart.` : `Lines $${j}$ and $${k}$ lie in a plane. They are parallel, and they are $${w}$ ${unit} apart.`} ${look.lead} all the points of the plane that are ${same}.`,
    planes: `Planes $${j}$ and $${k}$ are parallel, and they are $${w}$ ${unit} apart. ${look.lead} all the points in space that are ${same}.`,
    'on a line': `Lines $${j}$ and $${k}$ are parallel, and they are $${w}$ ${unit} apart. Line $t$ crosses both of them. ${look.lead} all the points of line $t$ that are ${same}.`,
    around: `In a plane, two parallel lines $${j}$ and $${k}$ are $${w}$ ${unit} apart. Point $${MIDWAY}$ is midway between them. ${look.lead} all the points of the plane that are as far from $${MIDWAY}$ as line $${j}$ is.`,
  }[between]
  const stories = {
    lines: [`Two straight fences $${j}$ and $${k}$ on a flat field are parallel, and they are $${w}$ ${unit} apart. A goat grazes on the field and always stays as far from $${j}$ as from $${k}$.`],
    planes: [`In a gym, the floor $${j}$ and the ceiling $${k}$ are parallel, and they are $${w}$ ${unit} apart. A moth flies around in the gym and always stays as far from the floor as from the ceiling.`],
    'on a line': [`The banks $${j}$ and $${k}$ of a canal are straight and parallel, and they are $${w}$ ${unit} apart. A rope is stretched along a straight line $t$ that crosses both banks. A lantern has to hang on line $t$, as far from $${j}$ as from $${k}$.`],
    around: [`Two straight fences $${j}$ and $${k}$ on a flat field are parallel, and they are $${w}$ ${unit} apart. A water tap $${MIDWAY}$ is midway between them. A tree may be planted anywhere on the field, as long as it is as far from $${MIDWAY}$ as fence $${j}$ is.`],
  }[between]
  const onT = between === 'on a line'
  const slips: Record<string, [PartTrap['id'], string]> = {
    point: around ? ['glo_which_distance', `${MIDWAY} itself is where you measure from. The rule asks for points that are as far from ${MIDWAY} as line ${j} is.`] : ['glo_single_point', `One point midway fits, but you can move away from it and stay as far from ${j} as from ${k}.`],
    line: around ? ['glo_which_distance', `The points of your line are as far from ${j} as from ${k}. The rule measures from ${MIDWAY} alone.`] : onT ? ['glo_room_ignored', 'Most of your line lies off line t. The rule keeps you on t.'] : ['glo_flat_in_space', 'Your set goes in one direction only. In space you can also move off your line, forward and back, and the two distances stay equal.'],
    plane: onT ? ['glo_room_ignored', 'Most of your plane lies off line t. The rule keeps you on t.'] : ['glo_flat_in_space', 'Your set leaves the plane. Here the points have to stay on a flat surface.'],
    circle: ['glo_always_circle', `Go along your circle to the place where it touches ${j}. There you are much nearer to ${j} than to ${k}.`],
  }
  delete slips[right]
  return {
    title: 'What set of points?',
    prompt: told(look, stories, plain),
    ...(between === 'planes' ? {} : { figures: [twoLinesFigure(w, unit, [j, k], onT, around, look)] }),
    parts: [
      setPart(look, { point: 'One point, midway between them', line: 'One line, midway between them', plane: 'One plane, midway between them', circle: 'One circle, touching both of them' }, right, slips, {
        nudge: around ? AROUND.nudge(MIDWAY, `line ${j}`) : `Find one point that is as far from ${j} as from ${k}. Which way can you move away from it so that the two distances stay equal, and does the rule let you go there?`,
        ruleCard: around ? 'glo-point' : 'glo-equal',
        reveal: {
          point: `Moving along $t$ brings you nearer to one of the two lines. So only one point of $t$ fits, midway between them.`,
          line: `A point midway between $${j}$ and $${k}$ can move along with them and stay midway. In the plane that gives one line, parallel to both.`,
          plane: `A point midway between $${j}$ and $${k}$ can move in every direction that is level with them and stay midway. That gives one plane, parallel to both.`,
          circle: AROUND.reveal(MIDWAY, `line $${j}$`, `just large enough to touch $${j}$ and $${k}$`),
        }[right]!,
      }),
      around ? aroundPart(MIDWAY, w, unit, `$${MIDWAY}$ is midway between $${j}$ and $${k}$`, `That is the whole gap between ${j} and ${k}.`) : halfPart({ from: j, half: w, unit, ask: onT ? `How far is that point from $${j}$?` : `How far is each point of the set from $${j}$?`, near: `The two distances are equal, and together they are the gap between $${j}$ and $${k}$`, whole: `That is the whole gap between ${j} and ${k}.` }),
    ],
    params: { w, unit, between, variant: around ? 'around the middle' : 'two parallel lines or planes' },
  }
}

function twoLinesFigure(w: number, unit: Unit, [j, k]: readonly [string, string], t: boolean, middle: boolean, look: Look): PartsFigure {
  const scene: Scene = {
    dots: middle ? [{ name: MIDWAY, at: [-0.4, 0] }] : [],
    items: [
      { is: 'line', from: [-3.4, 1.1], to: [3.4, 1.1], ends: 'both', name: j },
      { is: 'line', from: [-3.4, -1.1], to: [3.4, -1.1], ends: 'both', name: k },
      { is: 'line', from: [1.9, -1.1], to: [1.9, 1.1], look: 'aid', label: `${w} ${unit}` },
      ...(t ? [{ is: 'line' as const, from: [-1.3, -1.9] as const, to: [0.5, 1.9] as const, ends: 'both' as const, name: 't' }] : []),
    ],
  }
  return figureOf(scene, `Two parallel lines ${j} and ${k}, ${w} ${unit} apart${t ? ', and a slanted line t that crosses both' : middle ? `, and a point ${MIDWAY} midway between them` : ''}. Nothing else is drawn.`, pose(look))
}

// --- an angle, and the two points on its sides --------------------------------------------------------------------

export type Compared = 'sides' | 'points' | 'segment' | 'around'

export function angleDraft(theta: number, c: number, unit: Length, [A, B, C]: readonly [string, string, string], compared: Compared, look: Look = PLAIN): PartsDraft {
  const right = { sides: 'ray', points: 'line', segment: 'point', around: 'circle' }[compared]
  const around = compared === 'around'
  const whichDistance = MEASURED_FROM(A, C)
  const angle = `∠${A}${B}${C}`
  const rule = {
    sides: `all the points inside the angle that are the same distance from side $${B}${A}$ as from side $${B}${C}$`,
    points: `all the points of the plane that are the same distance from point $${A}$ as from point $${C}$`,
    segment: `all the points of segment $${A}${C}$ that are the same distance from point $${A}$ as from point $${C}$`,
    around: `all the points of the plane that are as far from $${MIDDLE}$ as $${A}$ is`,
  }[compared]
  const plain = `$${angle}$ measures $${theta}^\\circ$. Points $${A}$ and $${C}$ on its sides are $${c}$ ${unit} apart${around ? `, and $${MIDDLE}$ is the midpoint of segment $${A}${C}$` : ''}. ${look.lead} ${rule}.`
  const start = `On flat land, two straight roads leave the village $${B}$ and make an angle of $${theta}^\\circ$. Farm $${A}$ is on one road and farm $${C}$ on the other, $${c}$ ${unit} apart.`
  const stories = {
    sides: [`${start} A windmill is to be built between the two roads, as far from road $${B}${A}$ as from road $${B}${C}$.`],
    points: [`${start} A water tower may be built anywhere on the land, as long as it is as far from farm $${A}$ as from farm $${C}$.`],
    segment: [`${start} A straight path joins the farms. A gate has to stand on segment $${A}${C}$, as far from farm $${A}$ as from farm $${C}$.`],
    around: [`${start} A radio tower $${MIDDLE}$ is at the midpoint of segment $${A}${C}$. A windmill may be built anywhere on the land, as long as it is as far from $${MIDDLE}$ as farm $${A}$ is.`],
  }[compared]
  const bySides = compared === 'sides'
  const slips: Record<string, [PartTrap['id'], string]> = {
    ray: around ? ['glo_which_distance', `The points of your ray are as far from side ${B}${A} as from side ${B}${C}. The rule measures from ${MIDDLE} alone.`] : ['glo_points_for_sides', `The points of your ray are as far from side ${B}${A} as from side ${B}${C}. The rule compares the distances to the points ${A} and ${C}.`],
    line: around ? whichDistance.line : compared === 'segment' ? ['glo_room_ignored', `Most of your line lies off segment ${A}${C}. The rule keeps you on the segment.`] : ['glo_points_for_sides', `The points of your line are as far from point ${A} as from point ${C}. The rule compares the distances to the two sides.`],
    point: around ? whichDistance.point : bySides ? ['glo_points_for_sides', `The midpoint of ${A}${C} is as far from point ${A} as from point ${C}. The rule compares the distances to the two sides, all through the angle.`] : ['glo_single_point', `The midpoint of ${A}${C} fits, but there are other points that are as far from ${A} as from ${C}.`],
    circle: bySides ? ['glo_always_circle', `Your circle goes through ${A}, which is on side ${B}${A} itself. There the distance to that side is zero, and the distance to the other side is not.`] : CIRCLE_FOR_EQUAL(A, C),
  }
  delete slips[right]
  // One side is always longer than the other, so that the ray and the line are two different lines in the picture.
  const at = { A: polar([0, 0], 2.1, theta), C: [3.6, 0] as const }
  const scene: Scene = {
    dots: [{ name: A, at: at.A }, { name: B, at: [0, 0] }, { name: C, at: at.C }, ...(around ? [{ name: MIDDLE, at: between(at.A, at.C, 0.5) }] : [])],
    items: [
      { is: 'line', from: [0, 0], to: polar([0, 0], 3.1, theta), ends: 'one' },
      { is: 'line', from: [0, 0], to: [4.4, 0], ends: 'one' },
      // In a wide angle the middle of AC is where the degrees stand, so the length moves toward C. Beside M it would read as half of AC.
      { is: 'line', from: at.A, to: at.C, look: 'aid', ...(around ? {} : { label: `${c} ${unit}` }), ...(theta > 100 ? { labelOn: [0.64, 1] as const } : {}) },
      { is: 'angle', at: [0, 0], from: 0, to: theta, label: `${theta}°`, r: theta > 125 ? 14 : 24 },
    ],
  }
  return {
    title: 'What set of points?',
    prompt: told(look, stories, plain),
    figures: [figureOf(scene, `Angle ${A}${B}${C} of ${theta} degrees. Its sides are rays from ${B}. ${A} is on one side, ${C} is on the other and farther from ${B}, and ${A} and ${C} are ${c} ${unit} apart.${around ? ` ${MIDDLE} is the midpoint of segment ${A}${C}.` : ''}`, pose(look))],
    parts: [
      setPart(look, { ray: `The ray that cuts $${angle}$ in half`, line: `The line perpendicular to $${A}${C}$ at its midpoint`, point: `Only the midpoint of $${A}${C}$`, circle: `The circle that has $${A}${C}$ as a diameter` }, right, slips, {
        nudge: around ? AROUND.nudge(MIDDLE, A) : 'Read what the two distances are measured to: the two sides, or the two points. Then find one place that fits, and look for more.',
        ruleCard: around ? 'glo-point' : 'glo-equal',
        reveal: {
          ray: `Inside an angle, the points that are as far from one side as from the other make the ray from $${B}$ that cuts $${angle}$ in half: its bisector.`,
          line: `The rule compares two points, so the sides of the angle do not matter. The points that fit make the line perpendicular to $${A}${C}$ at its midpoint: the perpendicular bisector of $${A}${C}$.`,
          point: `On segment $${A}${C}$, moving off the midpoint brings you nearer to one end. So only the midpoint of $${A}${C}$ fits.`,
          circle: AROUND.reveal(MIDDLE, `$${A}$`, `the one that has $${A}${C}$ as a diameter`),
        }[right]!,
      }),
      bySides
        ? halfPart({ from: B, half: theta, unit: '°', ask: `What angle does the set make with side $${B}${A}$?`, near: 'The two angles are equal, and together they are the whole angle', whole: `That is all of ∠${A}${B}${C}.` })
        : around
          ? aroundPart(MIDDLE, c, unit, `$${MIDDLE}$ is the midpoint of $${A}${C}$, so it is as far from $${A}$ as from $${C}$`, `That is the whole way from ${A} to ${C}.`)
          : halfPart({ from: A, half: c, unit, ask: compared === 'segment' ? `How far is $${A}$ from that point?` : `How far is $${A}$ from the nearest point of the set?`, near: compared === 'segment' ? `That point is the midpoint of $${A}${C}$` : `The nearest point is the midpoint of $${A}${C}$`, whole: `That is the whole way from ${A} to ${C}.` }),
    ],
    params: { theta, c, unit, compared, variant: around ? 'around the middle' : bySides ? 'sides of an angle' : 'points on an angle' },
  }
}

// --- the draw ----------------------------------------------------------------------------------------------------

const PLANS = {
  'line two': 8,
  'line strip': 4,
  'line tube': 4,
  'line one': 4,
  'point exactly': 9,
  'point at most': 6,
  'space exactly': 9,
  'space at most': 6,
  'points plane': 7,
  'points space': 5,
  'points segment': 4,
  'points around': 4,
  'lines lines': 7,
  'lines planes': 5,
  'lines on a line': 4,
  'lines around': 4,
  'angle sides': 4,
  'angle points': 2,
  'angle segment': 2,
  'angle around': 2,
}

const even = (rng: Rng, lo: number, hi: number): number => 2 * rng.int(lo / 2, hi / 2)

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, PLANS)
  const story = rng.chance(0.3) ? rng.int(0, 5) : null
  const look: Look = { shuffle: (items) => rng.shuffle(items), lead: rng.pick(LEADS), story, turn: rng.pick([0, 0, 8, -8, 15, -15]) }
  // A yard or a tower is measured in meters or feet.
  const unit: Unit = story === null ? rng.pick(UNITS) : rng.pick(['m', 'ft'])
  const d = rng.int(2, 20)
  const gap = even(rng, 6, 40)
  const [first, second] = pickTriples(rng) as [[string, string, string], string[]]
  switch (plan) {
    case 'line two':
      return lineDraft(d, unit, { where: 'plane', how: 'exactly' }, look)
    case 'line strip':
      return lineDraft(d, unit, { where: 'plane', how: 'at most' }, look)
    case 'line tube':
      return lineDraft(d, unit, { where: 'space', how: 'exactly' }, look)
    case 'line one': {
      const far = rng.intExcept(3, 30, [d, 2 * d])
      return lineDraft(d, unit, { where: 'plane', how: 'exactly' }, look, { name: rng.pick(['P', 'Q', 'T']), far })
    }
    case 'point exactly':
    case 'point at most':
      return pointDraft(d, unit, rng.pick([...first, ...second]), { where: 'plane', how: plan === 'point exactly' ? 'exactly' : 'at most' }, look)
    case 'space exactly':
    case 'space at most':
      return pointDraft(d, unit, rng.pick([...first, ...second]), { where: 'space', how: plan === 'space exactly' ? 'exactly' : 'at most' }, look)
    case 'points plane':
    case 'points space':
    case 'points segment':
    case 'points around':
      return twoPointsDraft(gap, unit, [first[0], first[1]], plan.slice(7) as Room, look)
    case 'lines lines':
    case 'lines on a line':
    case 'lines around':
      return twoLinesDraft(gap, unit, rng.pick([['j', 'k'], ['m', 'n'], ['p', 'q'], ['r', 's']] as const), plan.slice(6) as Between, look)
    case 'lines planes':
      return twoLinesDraft(gap, unit, story === null ? rng.pick([['M', 'N'], ['R', 'S'], ['E', 'F']] as const) : ['F', 'C'], 'planes', look)
    default: {
      const theta = even(rng, 30, 160)
      if (theta === 90 || theta === gap || theta / 2 === gap || theta === gap / 2) return null
      return angleDraft(theta, gap, story === null ? unit : 'km', first, plan.slice(6) as Compared, look)
    }
  }
}

export const DESCRIBE: PartsTemplate = {
  id: 'glo.describe',
  title: 'What set of points?',
  description: 'Say which set of points fits a rule about distances, and work out a length or an angle of that set.',
  draw,
}
