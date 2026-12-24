/**
 * gsy.figure: lines of symmetry, the smallest turn that leaves a figure unchanged, and where a turn carries a vertex.
 *
 * What the words always hold: a named figure with what it is not ("Rectangle PQRS is not a square."), or "regular hexagon",
 * or the smallest turn in degrees, or the polygon's letters counterclockwise with the turn, its direction and the vertex.
 */
import { makePart, planOf } from '@/content/parts/build'
import { DEGREES_HINT, frac } from '@/content/parts/format'
import type { PartChoice, PartsDraft, PartsFigure, PartsTemplate, PartTrap } from '@/content/parts/types'
import { pointOf } from '@/content/modules/geometry/unit7Build'
import type { Rng } from '@/content/rng'

// --- figures with a name ---------------------------------------------------------------------------------------

export type Named = 'rectangle' | 'rhombus' | 'parallelogram' | 'trapezoid' | 'kite' | 'isosceles' | 'equilateral' | 'square'
type Lines = 'none' | 'one' | 'two' | 'three' | 'four'
type Turn = '90' | '120' | '180' | '360'

const LINES: readonly PartChoice[] = [
  { id: 'none', text: 'No lines of symmetry' },
  { id: 'one', text: 'One line of symmetry' },
  { id: 'two', text: 'Two lines of symmetry' },
  { id: 'three', text: 'Three lines of symmetry' },
  { id: 'four', text: 'Four lines of symmetry' },
]
const TURNS: readonly PartChoice[] = (['90', '120', '180', '360'] as const).map((t) => ({ id: t, text: `$${t}^\\circ$` }))

interface Facts {
  corners: 3 | 4
  /** The prompt, with the name of the figure. */
  words: (name: string) => string
  lines: Lines
  turn: Turn
  linesSlips: readonly (Omit<PartTrap, 'answer'> & { answer: Lines })[]
  turnSlips: readonly (Omit<PartTrap, 'answer'> & { answer: Turn })[]
  linesReveal: string
  turnReveal: string
}

const assumed = (witness: string): Facts['turnSlips'][number] => ({ id: 'gsy_half_turn_assumed', answer: '180', witness })
const missed: Facts['turnSlips'][number] = { id: 'gsy_half_turn_missed', answer: '360', witness: 'Going all the way around always works. You passed over a smaller turn that works as well.' }

export const NAMED: Record<Named, Facts> = {
  rectangle: {
    corners: 4,
    words: (n) => `Rectangle $${n}$ is not a square.`,
    lines: 'two',
    turn: '180',
    linesSlips: [{ id: 'gsy_diagonals_counted', answer: 'four', witness: 'You counted the diagonals as well. Fold a sheet of paper along its diagonal: the corners do not land on each other.' }],
    turnSlips: [missed],
    linesReveal: 'The line through the midpoints of the two long sides works, and so does the one through the midpoints of the short sides. A fold along a diagonal does not match. That makes two.',
    turnReveal: 'After a quarter turn the long sides stand where the short ones were. After a half turn each vertex lands on the opposite one. So the smallest turn is $180^\\circ$.',
  },
  rhombus: {
    corners: 4,
    words: (n) => `Rhombus $${n}$ is not a square.`,
    lines: 'two',
    turn: '180',
    linesSlips: [{ id: 'gsy_lines_of_special', answer: 'four', witness: 'Four is the count for a square. The angles of this rhombus are not all congruent, so some of the folds you counted do not match.' }],
    turnSlips: [missed],
    linesReveal: 'Each diagonal is a line of symmetry, because the four sides are congruent. A fold through the midpoints of opposite sides does not match, because the sides are slanted. That makes two.',
    turnReveal: 'After a quarter turn the long diagonal lies where the short one was. After a half turn each vertex lands on the opposite one. So the smallest turn is $180^\\circ$.',
  },
  parallelogram: {
    corners: 4,
    words: (n) => `Parallelogram $${n}$ has no right angle, and its sides are not all congruent.`,
    lines: 'none',
    turn: '180',
    linesSlips: [{ id: 'gsy_diagonals_counted', answer: 'two', witness: 'You counted lines that cut the parallelogram into congruent halves, as its diagonals do. Fold along one of them: the halves do not land on each other.' }],
    turnSlips: [missed],
    linesReveal: 'Fold along a diagonal, or through the midpoints of opposite sides: the slanted sides miss each other every time. No fold works.',
    turnReveal: 'The diagonals bisect each other. So a half turn about the point where they cross carries each vertex to the opposite one. Nothing smaller works, because the sides are not all congruent: $180^\\circ$.',
  },
  trapezoid: {
    corners: 4,
    words: (n) => `In isosceles trapezoid $${n}$, only one pair of sides is parallel.`,
    lines: 'one',
    turn: '360',
    linesSlips: [{ id: 'gsy_lines_of_special', answer: 'two', witness: 'Two is the count for a rectangle. The parallel sides of this trapezoid are not equally long, so one of the folds you counted does not match.' }],
    turnSlips: [assumed('After a half turn the longer parallel side is where the shorter one was. The figure is upside down, not unchanged.')],
    linesReveal: 'Only the line through the midpoints of the two parallel sides works. It carries each leg onto the other one. That makes one.',
    turnReveal: 'The longer parallel side has to land on itself, and it is the only side of its kind. Only going all the way around does that: $360^\\circ$.',
  },
  kite: {
    corners: 4,
    words: (n) => `Kite $${n}$ is not a rhombus.`,
    lines: 'one',
    turn: '360',
    linesSlips: [{ id: 'gsy_lines_of_special', answer: 'two', witness: 'You counted both diagonals, as for a rhombus. Fold along each of them in turn: does a short side always land on a short side?' }],
    turnSlips: [assumed('After a half turn the two long sides are where the two short ones were. The kite is upside down, not unchanged.')],
    linesReveal: 'Only the diagonal between the two vertices where congruent sides meet works. A fold along the other diagonal puts a short side on a long one. That makes one.',
    turnReveal: 'The vertex between the two long sides has to land on itself. Only going all the way around does that: $360^\\circ$.',
  },
  isosceles: {
    corners: 3,
    words: (n) => `Isosceles triangle $${n}$ is not equilateral.`,
    lines: 'one',
    turn: '360',
    linesSlips: [{ id: 'gsy_lines_of_special', answer: 'three', witness: 'Three is the count for an equilateral triangle. Here only two of the sides are congruent.' }],
    turnSlips: [assumed('After a half turn the triangle is upside down. Its vertices do not land on vertices.')],
    linesReveal: 'Only the line from the vertex between the two congruent sides to the midpoint of the third side works. That makes one.',
    turnReveal: 'The side with a length of its own has to land on itself. Only going all the way around does that: $360^\\circ$.',
  },
  equilateral: {
    corners: 3,
    words: (n) => `Triangle $${n}$ is equilateral.`,
    lines: 'three',
    turn: '120',
    linesSlips: [{ id: 'gsy_lines_missed', answer: 'one', witness: 'You found the fold that every isosceles triangle has. This triangle has more pairs of congruent sides than that.' }],
    turnSlips: [assumed('After a half turn the triangle is upside down. Its vertices do not land on vertices.'), { id: 'gsy_half_turn_missed', answer: '360', witness: 'Going all the way around always works. You passed over a smaller turn that works as well.' }],
    linesReveal: 'From each vertex a line runs to the midpoint of the opposite side, and each of these folds matches. That makes three.',
    turnReveal: 'The three vertices are evenly spaced around the center: $360^\\circ \\div 3 = 120^\\circ$.',
  },
  square: {
    corners: 4,
    words: (n) => `Figure $${n}$ is a square.`,
    lines: 'four',
    turn: '90',
    linesSlips: [{ id: 'gsy_lines_missed', answer: 'two', witness: 'You found one pair of folds, either the diagonals or the lines through the midpoints of the sides. Try the other kind too.' }],
    turnSlips: [assumed('A half turn does work, but a smaller turn already puts the square back on itself.'), { id: 'gsy_half_turn_missed', answer: '360', witness: 'Going all the way around always works. You passed over a smaller turn that works as well.' }],
    linesReveal: 'Both diagonals work, and so do the two lines through the midpoints of opposite sides. That makes four.',
    turnReveal: 'The four vertices are evenly spaced around the center: $360^\\circ \\div 4 = 90^\\circ$.',
  },
}

export function namedDraft(figure: Named, names: string): PartsDraft {
  const f = NAMED[figure]
  return {
    title: 'Symmetry of a figure',
    prompt: f.words(names),
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Lines of symmetry',
          ask: 'How many lines of symmetry does it have?',
          kind: 'choice',
          answer: f.lines,
          choices: [...LINES],
          nudge: 'Sketch the figure and fold it in your mind: through vertices, and through midpoints of sides. When do the halves match?',
          ruleCard: 'gsy-line',
          reveal: [f.linesReveal],
          wrongNote: 'Sketch the figure, try each fold through a vertex or a midpoint of a side, and keep only those where the halves match.',
        },
        f.linesSlips,
      ),
      makePart(
        {
          id: 'b',
          label: 'Smallest turn',
          ask: 'Now look at its rotational symmetry. What is the smallest turn about a point after which it looks exactly the same as before?',
          kind: 'choice',
          answer: f.turn,
          choices: [...TURNS],
          layout: 'grid',
          nudge: 'Turn a copy on top of the original, a little at a time. When do all the vertices land on vertices?',
          ruleCard: 'gsy-turn',
          reveal: [f.turnReveal],
          wrongNote: 'Try the turn on a sketch. Every side has to land on a side of the same length, and nothing smaller may work.',
        },
        f.turnSlips,
      ),
    ],
    params: { figure, variant: 'named' },
  }
}

// --- regular polygons ------------------------------------------------------------------------------------------

const POLYGON: Readonly<Record<number, string>> = { 3: 'triangle', 4: 'quadrilateral', 5: 'pentagon', 6: 'hexagon', 8: 'octagon', 9: 'nonagon', 10: 'decagon', 12: 'dodecagon' }
export const SIDES = [5, 6, 8, 9, 10, 12] as const
export const THINGS = ['A floor tile', 'A mirror', 'A tabletop', 'A picture frame', 'A garden bed', 'A window', 'A wall clock', 'A serving tray'] as const

const LINES_LABEL = 'Lines of symmetry'

export function regularDraft(n: number, thing: string): PartsDraft {
  const half = n / 2
  return {
    title: 'Symmetry of a regular polygon',
    prompt: `${thing} has the shape of a regular ${POLYGON[n]}.`,
    parts: [
      makePart(
        {
          id: 'a',
          label: LINES_LABEL,
          ask: 'How many lines of symmetry does the shape have?',
          kind: 'exact',
          answer: `${n}`,
          unit: 'lines',
          hint: 'Type a whole number, like 43.',
          nudge: 'Lines of symmetry run through the center. Where can they leave the polygon: at a vertex, or at the midpoint of a side?',
          ruleCard: 'gsy-regular',
          reveal:
            n % 2 === 0
              ? [`${half} lines run through two opposite vertices, and ${half} run through the midpoints of two opposite sides: $${half} + ${half} = ${n}$.`]
              : [`Each line runs through one vertex and the midpoint of the side across from it. There is one for each of the ${n} vertices.`],
          wrongNote: 'Count the sides first. Then count the folds through the center, each line once.',
        },
        [
          { id: 'gsy_lines_doubled', answer: `${2 * n}`, witness: 'You counted every line twice, once at each of its two ends.' },
          n % 2 === 0 && { id: 'gsy_lines_missed', answer: `${half}`, witness: 'You found one kind of line, either through the vertices or through the midpoints of the sides. The other kind works too.' },
        ],
      ),
      makePart(
        {
          id: 'b',
          label: 'Smallest turn',
          ask: 'The shape has rotational symmetry. What is the smallest turn about its center after which it looks exactly the same as before?',
          kind: 'exact',
          answer: `${360 / n}`,
          angle: 'deg',
          unit: '°',
          hint: DEGREES_HINT,
          nudge: 'The turn has to carry each vertex to the next one. How many equal steps make it all the way around?',
          ruleCard: 'gsy-regular',
          reveal: [`$${n}$ equal steps make a full turn: $360^\\circ \\div ${n} = ${360 / n}^\\circ$.`],
          wrongNote: 'Share a full turn equally among the vertices.',
        },
        [
          { id: 'gsy_half_turn_step', answer: `${180 / n}`, witness: 'You shared half a turn among the vertices. They go all the way around the center.' },
          { id: 'gsy_interior_for_turn', answer: `${(180 * (n - 2)) / n}`, witness: 'That is the size of one interior angle, at a vertex. The turn is measured at the center.' },
        ],
      ),
    ],
    params: { n, variant: 'regular' },
  }
}

export const TURN_SIZES = [10, 12, 15, 18, 20, 24, 30, 36, 40, 45, 72] as const

export function fromTurnDraft(turn: number): PartsDraft {
  const n = 360 / turn
  return {
    title: 'From the turn to the lines',
    prompt: `The smallest turn that leaves a certain regular polygon looking the same is $${turn}^\\circ$.`,
    parts: [
      makePart(
        {
          id: 'a',
          label: LINES_LABEL,
          ask: 'How many lines of symmetry does the polygon have?',
          kind: 'exact',
          answer: `${n}`,
          unit: 'lines',
          hint: 'Type a whole number, like 43.',
          nudge: 'How many of these turns make it all the way around? That tells you how many sides there are.',
          ruleCard: 'gsy-regular',
          reveal: [`A full turn is made of $360^\\circ \\div ${turn}^\\circ = ${n}$ of these turns, so the polygon has ${n} sides.`, 'A regular polygon has one line of symmetry for each side.'],
          wrongNote: 'Find the number of sides first: how often does this turn fit into a full turn?',
        },
        [
          // With an even number of sides, counting one kind of line gives the same number as sharing out half a turn.
          n % 2 === 0
            ? { id: 'gsy_lines_halved', answer: `${n / 2}`, witness: 'That is half of the lines. Either you divided half a turn instead of a full one, or you counted one kind of line only: through the vertices, or through the midpoints of the sides.' }
            : { id: 'gsy_half_turn_step', answer: frac(180, turn), witness: `You divided half a turn by ${turn}°. The vertices go all the way around.` },
          { id: 'gsy_lines_doubled', answer: `${2 * n}`, witness: 'You counted every line twice, once at each of its two ends.' },
        ],
      ),
    ],
    params: { turn, variant: 'from the turn' },
  }
}

// --- which vertex ----------------------------------------------------------------------------------------------

export type Way = 'clockwise' | 'counterclockwise'

/** The polygon with its letters. `tilt` turns the whole drawing, in degrees. */
function lettered(names: string, tilt: number, aria: string): PartsFigure {
  const n = names.length
  const points = [...names].map((name, i) => {
    const t = ((90 + tilt + (360 * i) / n) * Math.PI) / 180
    return pointOf(name, { x: 2.2 * Math.cos(t), y: 2.2 * Math.sin(t) }, { x: 0, y: 0 })
  })
  return { kind: 'geo', spec: { ariaLabel: aria, points: [...points, { id: 'center', x: 0, y: 0, label: '' }], segments: [...names].map((from, i) => ({ from, to: names[(i + 1) % n]! })) } }
}

/** `names` run counterclockwise; the turn is `steps` vertices long. */
export function vertexDraft(names: string, start: string, steps: number, way: Way, tilt: number): PartsDraft {
  const n = names.length
  const one = 360 / n
  const sign = way === 'counterclockwise' ? 1 : -1
  const after = (k: number): string => names[(((names.indexOf(start) + sign * k) % n) + n) % n]!
  const right = after(steps)
  const opposite = after(-steps)
  const short = after(steps - 1)
  // One step alone has no "one short": the start itself. One step too many takes its place.
  const extra = steps > 1 ? [short, after(1 - steps)] : [after(2), after(-2)]
  const near = [...new Set([right, opposite, ...extra])].filter((v) => v !== start)
  // Next to the half turn two of these are one vertex; then one step too many is offered as well.
  const offered = [...new Set([...near, ...(near.length < 4 && n > 4 ? [after(steps + 1)] : [])])].filter((v) => v !== start).sort()
  const kind = n === 4 ? 'Square' : n === 3 ? 'Equilateral triangle' : `Regular ${POLYGON[n]}`
  const passed = Array.from({ length: steps }, (_, i) => `$${after(i + 1)}$`)
  const wrongWay = way === 'clockwise' ? 'counterclockwise' : 'clockwise'
  return {
    title: 'Turning a regular polygon',
    prompt: `${kind} $${names}$ is lettered counterclockwise. It is turned $${steps * one}^\\circ$ ${way} about its center.`,
    figures: [lettered(names, tilt, `${kind} ${names}, with its center marked and its letters in order counterclockwise.`)],
    parts: [
      makePart(
        {
          id: 'a',
          label: `Where ${start} lands`,
          ask: `At which vertex does $${start}$ land?`,
          kind: 'choice',
          answer: right,
          choices: offered.map((v) => ({ id: v, text: `Vertex $${v}$` })),
          nudge: 'How large is the turn from one vertex to the next? Then see how many of those steps the whole turn makes, and in which direction.',
          ruleCard: 'gsy-steps',
          reveal: [
            `One step from vertex to vertex is $360^\\circ \\div ${n} = ${one}^\\circ$.`,
            steps === 1 ? `So the turn is one step ${way}, from $${start}$ to $${right}$.` : `$${steps * one}^\\circ \\div ${one}^\\circ = ${steps}$ steps. Count ${way} from $${start}$: ${passed.join(', ')}.`,
          ],
          wrongNote: 'Find the size of one step first. Then count the steps one by one in the direction of the turn.',
        },
        [
          // Around a triangle, one step too few or too many ends where the other direction does.
          { id: 'gsy_turned_other_way', answer: opposite, witness: n === 3 ? `Either the direction or the count is off. The turn is ${way}, and ${start} itself is step zero.` : `You turned the polygon ${wrongWay}. Look at the direction again, and at the way the letters run.` },
          steps > 1 && { id: 'gsy_start_counted', answer: short, witness: `You went one step too few. That happens when you count ${start} itself as the first step.` },
        ],
      ),
    ],
    cards: ['gsy-regular'],
    params: { n, steps, way, start, variant: 'vertex' },
  }
}

// --- the draw --------------------------------------------------------------------------------------------------

/** Letters without I and O, which look like a number and a center. */
const LETTERS = ['ABCDEFGH', 'JKLMN', 'PQRSTUVWXYZ'] as const
function lettersFor(rng: Rng, n: number): string {
  const starts = LETTERS.flatMap((run) => Array.from({ length: Math.max(0, run.length - n + 1) }, (_, i) => run.slice(i, i + n)))
  return rng.pick(starts)
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { named: 25, regular: 15, fromTurn: 15, vertex: 45 })
  if (plan === 'named') {
    const figure = rng.pick(Object.keys(NAMED) as Named[])
    return namedDraft(figure, lettersFor(rng, NAMED[figure].corners))
  }
  if (plan === 'regular') return regularDraft(rng.pick(SIDES), rng.pick(THINGS))
  // The sizes that lead to a polygon without a common name come up twice as often: the others are asked in words already.
  const unnamed = TURN_SIZES.filter((turn) => !(360 / turn in POLYGON))
  if (plan === 'fromTurn') return fromTurnDraft(rng.pick([...TURN_SIZES, ...unnamed]))
  const n = rng.pick([3, 4, 5, 5, 6, 6, 8, 8, 9, 10])
  const names = lettersFor(rng, n)
  // Half of the way around, both directions end at the same vertex. Half a step past it, the other direction ends where
  // one step too few does. Only a triangle has no turn left without that.
  const steps = rng.pick(Array.from({ length: n - 1 }, (_, i) => i + 1).filter((k) => 2 * k !== n && (n === 3 || 2 * k !== n + 1)))
  return vertexDraft(names, rng.pick([...names]), steps, rng.pick(['clockwise', 'counterclockwise']), rng.pick([0, 12, -15]))
}

export const FIGURE: PartsTemplate = {
  id: 'gsy.figure',
  title: 'Lines of symmetry and turns',
  description: 'Count lines of symmetry, find the smallest turn that leaves a figure unchanged, and see where a turn carries a vertex.',
  draw,
}

