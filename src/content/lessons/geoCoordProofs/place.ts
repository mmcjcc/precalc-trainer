/**
 * gcp.place: a figure on the axes whose vertices are given in letters, all but one.
 *
 * What the words always hold: the kind of figure, its name (vertices in order around it), the given vertices as
 * "A(8a, 0)", and for the triangle its height.
 */
import { makePart, planOf } from '@/content/parts/build'
import type { Part, PartChoice, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { XY } from '@/shared/plot'
import { A, ANY, B, C, half, idOf, inside, listed, minus, named, onAxes, pair, pairTex, pickDifferent, pickDrawn, pickNames, plus, pointChoice, positive, say, times, ZERO, type Drawn, type Lin, type Pt } from './write'

const HINT = 'Choose one. The letters stand for positive numbers, and the picture shows one figure of this kind.'

/** One wrong corner. Without `id` it is a mix of two slips, and the part's own note answers it. */
export interface Wrong {
  at: Pt
  id?: string
  witness?: string
}

export interface Corners {
  title: string
  /** "Parallelogram", "Square". */
  kind: string
  names: readonly string[]
  vertices: readonly Pt[]
  /** Which vertex is asked. */
  missing: number
  wrong: readonly Wrong[]
  /** More about the figure, for the prompt. */
  facts?: string
  nudge: string
  reveal: readonly string[]
  wrongNote: string
  at: readonly XY[]
  aria: string
  /** Part b, if there is one. */
  length?: Part
  shuffle: <T>(items: readonly T[]) => T[]
  params: Record<string, string | number | boolean>
}

function cornersDraft(f: Corners): PartsDraft {
  const name = f.names[f.missing]!
  const right = f.vertices[f.missing]!
  const given = f.vertices.flatMap((p, i) => (i === f.missing ? [] : [named(f.names[i]!, p)]))
  const whole = f.names.join('')
  const slips = f.wrong.flatMap(({ at, id, witness }): PartTrap[] => (id && witness ? [{ id: id as PartTrap['id'], answer: idOf(pair(at)), witness }] : []))
  return {
    title: f.title,
    prompt: `${f.kind} $${whole}$ is placed on the axes with ${listed(given)}, ${positive(f.vertices)}.${f.facts ? ` ${f.facts}` : ''}`,
    figures: [onAxes(f.names.map((n, i) => ({ name: n, at: f.at[i]!, coords: i === f.missing ? '?' : f.vertices[i]! })), f.aria)],
    parts: [
      makePart(
        {
          id: 'a',
          label: `Vertex ${name}`,
          ask: `What are the coordinates of $${name}$?`,
          kind: 'choice',
          answer: idOf(pair(right)),
          choices: f.shuffle([right, ...f.wrong.map((w) => w.at)].map((p) => pointChoice(p))),
          hint: HINT,
          nudge: f.nudge,
          ruleCard: f.kind === 'Rectangle' ? 'gcp-place' : 'gcp-letters',
          reveal: [...f.reveal],
          wrongNote: f.wrongNote,
        },
        slips,
      ),
      ...(f.length ? [f.length] : []),
    ],
    cards: ['gcp-place'],
    params: f.params,
  }
}

// --- the length of a side --------------------------------------------------------------------------------------

/** A side as an equation: "DC = 8a". */
const lengthChoice = (side: string, value: string): PartChoice => ({ id: idOf(value), text: `$${side} = ${value}$` })

/** Two of the choices with this problem's numbers, two with their look-alikes. */
export interface InPairs {
  /** The slip: the first coordinate of the right end alone, or the sum of both first coordinates. */
  wrong: 'end' | 'sum'
  /** The look-alike of a coordinate, and which mistake it is. */
  like: (v: Lin) => Lin
  id: PartTrap['id']
  witness: string
  /** The note for the look-alike of the slip. */
  both: string
}

/**
 * The horizontal side between two points at the same height, left end first. In a proof this length always has the letter a
 * alone, so `pairs` puts a second length of that kind beside it.
 */
export function levelPart(id: string, [left, right]: readonly [string, string], from: Pt, to: Pt, shuffle: Corners['shuffle'], what: 'side' | 'segment' = 'side', pairs?: InPairs): Part {
  // The top of a figure is read in the order of its letters: DC, not CD.
  const side = `${left}${right}`
  const [x1, x2] = [from[0], to[0]]
  const length = minus(x2, x1)
  const added = plus(x1, x2)
  // −2b as a distance is 2b.
  const reach = x1.some((n) => n < 0) ? times(-1, x1) : x1
  const slip = (at: Lin, witness: string): { at: Lin; id: PartTrap['id']; witness: string } => ({ at, id: 'gcp_length_not_subtracted', witness })
  const end = slip(x2, `That is the first coordinate of ${right}, so it is how far ${right} is from the y-axis. But ${side} starts at ${left}, not at the axis.`)
  const sum = slip(added, 'That is the sum of the two first coordinates. The distance between two points is a difference.')
  let wrong = [end, sum, slip(reach, `That is how far ${left} is from the y-axis. But ${side} runs from ${left} to ${right}.`)]
  if (pairs) {
    const one = pairs.wrong === 'end' ? end : sum
    const { like, id: likeId, witness, both } = pairs
    wrong = [{ at: like(length), id: likeId, witness }, one, { at: like(one.at), id: likeId, witness: both }]
  }
  return makePart(
    {
      id,
      label: `Length of ${side}`,
      ask: `How long is ${what} $${side}$?`,
      kind: 'choice',
      answer: idOf(say(length)),
      choices: shuffle([length, ...wrong.map((w) => w.at)].map((v) => lengthChoice(side, say(v)))),
      nudge: 'Both ends are at the same height. How do you get the distance between them from their first coordinates?',
      ruleCard: 'gcp-length',
      reveal: [`$${side} = ${say(x2)} - ${inside(x1)} = ${say(length)}$`],
      wrongNote: 'Take the first coordinate of the right end minus the first coordinate of the left end, and watch the signs.',
    },
    wrong.map(({ at, id: slipId, witness }) => ({ id: slipId, answer: idOf(say(at)), witness })),
  )
}

/** The right side or the top of a rectangle, from the corner opposite the origin. */
function rectangleSide(which: 'right' | 'top', names: readonly string[], m: number, n: number, shuffle: Corners['shuffle']): Part {
  const [, second, corner, fourth] = names as [string, string, string, string]
  const side = which === 'right' ? `${second}${corner}` : `${fourth}${corner}`
  const [length, other] = which === 'right' ? [B(n), A(m)] : [A(m), B(n)]
  const area = `${m * n}ab`
  const both = plus(A(m), B(n))
  return makePart(
    {
      id: 'b',
      label: `Length of ${side}`,
      ask: `How long is side $${side}$?`,
      kind: 'choice',
      answer: idOf(say(length)),
      choices: shuffle([say(length), say(other), say(both), area].map((v) => lengthChoice(side, v))),
      nudge: 'The two ends of this side share one coordinate. What happens to the other one along the side?',
      ruleCard: 'gcp-length',
      reveal: [
        which === 'right' ? `$${second}$ and $${corner}$ have the same first coordinate, so subtract the second ones.` : `$${fourth}$ and $${corner}$ have the same second coordinate, so subtract the first ones.`,
        `$${side} = ${say(length)} - 0 = ${say(length)}$`,
      ],
      wrongNote: 'Find the coordinate that changes along this side, and subtract its two values.',
    },
    [
      { id: 'gcp_length_not_subtracted', answer: idOf(say(other)), witness: 'That is the coordinate both ends share. It says where the side is, not how long it is.' },
      { id: 'gcp_length_not_subtracted', answer: idOf(say(both)), witness: `You added the two coordinates of ${corner}. That is the way along two sides of the rectangle.` },
      { id: 'gcp_length_not_subtracted', answer: idOf(area), witness: `You multiplied the two coordinates of ${corner}. That gives an area, not a length.` },
    ],
  )
}

// --- the five figures ------------------------------------------------------------------------------------------

export interface Look {
  names: readonly string[]
  drawn: Drawn
  shuffle: Corners['shuffle']
}

const SWITCHED = 'You wrote the distance up before the distance across.'

/** (0, 0), (ma, 0), (ma, nb), (0, nb). */
export function rectangleDraft(m: number, n: number, missing: 1 | 2 | 3, side: 'right' | 'top', { names, drawn, shuffle }: Look): PartsDraft {
  const [w, h] = [A(m), B(n)]
  const corner = names[missing]!
  const [first, second, , fourth] = names as [string, string, string, string]
  const [below, beside] = [second, fourth]
  const upToo: Wrong = { at: [w, w], id: 'gcp_one_length_twice', witness: `You used ${say(w)} for the distance up as well. But ${say(w)} is not the height of vertex ${beside}, so ${corner} would not be level with it.` }
  const acrossToo: Wrong = { at: [h, h], id: 'gcp_one_length_twice', witness: `You used ${say(h)} for the distance across as well. But vertex ${below} is not ${say(h)} across, so ${corner} would not be straight above it.` }
  const across = (at: Pt): Wrong => ({ at, id: 'gcp_coordinates_switched', witness: `You used ${say(w)} as a distance up. It is a distance across.` })
  const up = (at: Pt): Wrong => ({ at, id: 'gcp_coordinates_switched', witness: `You used ${say(h)} as a distance across. It is a distance up.` })
  const wrong: Record<1 | 2 | 3, Wrong[]> = {
    1: [across([ZERO, w]), up([h, ZERO]), { at: [ZERO, h] }],
    2: [{ at: [h, w], id: 'gcp_coordinates_switched', witness: SWITCHED }, upToo, acrossToo],
    3: [up([h, ZERO]), across([ZERO, w]), { at: [w, ZERO] }],
  }
  const reveal: Record<1 | 2 | 3, string> = {
    1: `$${corner}$ is on the x-axis like $${first}$, straight below $${names[2]}$. So it is $${say(w)}$ across and $0$ up: $${pairTex([w, ZERO])}$.`,
    2: `$${corner}$ is straight above $${second}$, so it is $${say(w)}$ across. It is level with $${fourth}$, so it is $${say(h)}$ up: $${pairTex([w, h])}$.`,
    3: `$${corner}$ is straight above $${first}$, so it is $0$ across. It is level with $${names[2]}$, so it is $${say(h)}$ up: $${pairTex([ZERO, h])}$.`,
  }
  return cornersDraft({
    title: 'Placing a rectangle',
    kind: 'Rectangle',
    names,
    vertices: [[ZERO, ZERO], [w, ZERO], [w, h], [ZERO, h]],
    missing,
    wrong: wrong[missing],
    nudge: 'Which given vertex is straight above or below this one, and which one is level with it?',
    reveal: [reveal[missing]],
    wrongNote: 'Every vertex of the rectangle is straight above or below one neighbor and level with the other. Take one coordinate from each.',
    at: [[0, 0], [drawn.across, 0], [drawn.across, drawn.up], [0, drawn.up]],
    aria: `Axes without numbers. Rectangle ${names.join('')} has ${first} at the origin and one side on each axis. The coordinates of ${corner} are missing.`,
    length: rectangleSide(side, names, m, n, shuffle),
    shuffle,
    params: { m, n, missing, side, variant: 'rectangle' },
  })
}

/** (0, 0), (ma, 0), (ma, ma), (0, ma). */
export function squareDraft(m: number, missing: 2 | 3, { names, drawn, shuffle }: Look): PartsDraft {
  const [s, other] = [A(m), B(m)]
  const corner = names[missing]!
  const [first, second, third, fourth] = names as [string, string, string, string]
  const extra = (at: Pt): Wrong => ({ at, id: 'gcp_extra_letter', witness: 'You brought in the new letter b. The sides of a square are all congruent, and the given vertices already say how long they are.' })
  const wrong: Wrong[] =
    missing === 2
      ? [extra([s, other]), extra([other, s]), extra([other, other])]
      : [extra([ZERO, other]), extra([other, ZERO]), { at: [s, ZERO], id: 'gcp_coordinates_switched', witness: `That point is on the x-axis, ${say(s)} across and nothing up. The distance across comes first.` }]
  return cornersDraft({
    title: 'Placing a square',
    kind: 'Square',
    names,
    vertices: [[ZERO, ZERO], [s, ZERO], [s, s], [ZERO, s]],
    missing,
    wrong,
    nudge: 'How long is each side of this square? Go that far from a vertex you know.',
    reveal: [
      missing === 2
        ? `Each side is $${say(s)}$ long. $${third}$ is straight above $${second}$, so it is $${say(s)}$ across and $${say(s)}$ up: $${pairTex([s, s])}$.`
        : `Each side is $${say(s)}$ long. $${fourth}$ is straight above $${first}$, so it is $0$ across and $${say(s)}$ up: $${pairTex([ZERO, s])}$.`,
    ],
    wrongNote: 'Find the length of a side first. Every side has it, the vertical ones too.',
    at: [[0, 0], [drawn.up + 1, 0], [drawn.up + 1, drawn.up + 1], [0, drawn.up + 1]],
    aria: `Axes without numbers. Square ${names.join('')} has ${first} at the origin and one side on each axis. The coordinates of ${corner} are missing.`,
    shuffle,
    params: { m, missing, variant: 'square' },
  })
}

/**
 * The upper vertices of a parallelogram or an isosceles trapezoid. `lean` 1 has the upper left vertex to the right of the
 * origin. `switched` says which of the two leaning corners the switched choice is made from, so that it gives nothing away.
 */
function upperDraft(kind: 'Parallelogram' | 'Isosceles trapezoid', m: number, n: number, k: number, lean: 1 | -1, missing: 2 | 3, switched: 1 | -1, length: boolean, { names, drawn, shuffle }: Look): PartsDraft {
  const trapezoid = kind === 'Isosceles trapezoid'
  const [w, s, h] = [A(m), times(lean, B(n)), C(k)]
  const upperLeft: Pt = [s, h]
  const upperRight: Pt = [trapezoid ? minus(w, s) : plus(w, s), h]
  const [first, second, third, fourth] = names as [string, string, string, string]
  const corner = names[missing]!
  const right = missing === 2 ? upperRight : upperLeft
  const straight: Pt = [missing === 2 ? w : ZERO, h]
  const mirrored: Pt = [minus(times(2, straight[0]), right[0]), h]
  const from = switched === 1 ? right : mirrored
  const below = missing === 2 ? second : first
  const size = say(B(n))
  const wrong: Wrong[] = [
    {
      at: mirrored,
      id: 'gcp_leaned_wrong_way',
      witness: missing === 2 && right[0][1] > 0 ? `You took ${size} away from ${say(w)}. That puts ${corner} on the other side of ${second}, and the picture shows it leaning the other way.` : missing === 2 ? `You added ${size} to ${say(w)}. That puts ${corner} on the other side of ${second}, and the picture shows it leaning the other way.` : `The size ${size} fits, but your point lies on the other side of the y-axis from ${corner} in the picture.`,
    },
    { at: straight, id: 'gcp_too_special', witness: `That point is straight above ${below}, so there would be a right angle at ${below}. The figure you are given has none there.` },
    { at: [from[1], from[0]], id: 'gcp_coordinates_switched', witness: switched === 1 ? SWITCHED : `${SWITCHED} And the distance across is not right either: the side leans the other way in the picture.` },
  ]
  const move = right[0][1] < 0 ? 'left' : 'right'
  const reveal = trapezoid
    ? missing === 2
      ? [`$${fourth}$ is $${size}$ to the right of $${first}$ and $${say(h)}$ up. The trapezoid is the same from both sides, so $${third}$ is $${size}$ to the left of $${second}$ and $${say(h)}$ up.`, `$${third}${pairTex(right)}$`]
      : [`$${third}$ is $${size}$ to the left of $${second}$ and $${say(h)}$ up. The trapezoid is the same from both sides, so $${fourth}$ is $${size}$ to the right of $${first}$ and $${say(h)}$ up.`, `$${fourth}${pairTex(right)}$`]
    : missing === 2
      ? [`From $${first}$ to $${fourth}$ you go $${size}$ to the ${move} and $${say(h)}$ up. The opposite side is parallel and congruent, so take the same steps from $${second}$.`, `$${third}${pairTex(right)}$`]
      : [`From $${second}$ to $${third}$ you go $${size}$ to the ${move} and $${say(h)}$ up. The opposite side is parallel and congruent, so take the same steps from $${first}$.`, `$${fourth}${pairTex(right)}$`]
  const shift = lean * drawn.shift
  const inset = trapezoid ? -shift : shift
  return cornersDraft({
    title: trapezoid ? 'Placing an isosceles trapezoid' : 'Placing a parallelogram',
    kind,
    names,
    vertices: [[ZERO, ZERO], [w, ZERO], upperRight, upperLeft],
    missing,
    wrong,
    ...(trapezoid ? { facts: `Sides $${first}${second}$ and $${fourth}${third}$ are parallel, and $${fourth}${third}$ is the shorter one.` } : {}),
    nudge: trapezoid ? 'The two slanted sides are mirror images of each other. How far in and how far up does the known one go?' : 'Opposite sides of a parallelogram are parallel and congruent. Which steps take you along the slanted side you know?',
    reveal,
    wrongNote: 'Find how far across and how far up the known slanted side goes. Then use that for the other slanted side.',
    at: [[0, 0], [drawn.across, 0], [drawn.across + inset, drawn.up], [shift, drawn.up]],
    aria: `Axes without numbers. ${kind} ${names.join('')} has ${first} at the origin and ${second} on the x-axis. ${fourth} is above the x-axis, to the ${lean === 1 ? 'right' : 'left'} of the y-axis. The coordinates of ${corner} are missing.`,
    ...(length ? { length: levelPart('b', [fourth, third], upperLeft, upperRight, shuffle) } : {}),
    shuffle,
    params: { m, n, k, lean, missing, variant: trapezoid ? 'trapezoid' : 'parallelogram' },
  })
}

export const parallelogramDraft = (m: number, n: number, k: number, lean: 1 | -1, missing: 2 | 3, switched: 1 | -1, length: boolean, look: Look): PartsDraft => upperDraft('Parallelogram', m, n, k, lean, missing, switched, length, look)
export const trapezoidDraft = (m: number, n: number, k: number, missing: 2 | 3, switched: 1 | -1, length: boolean, look: Look): PartsDraft => upperDraft('Isosceles trapezoid', m, n, k, 1, missing, switched, length, look)

/** (0, 0), (2ma, 0) and the top (ma, nb). `m` is the even number in front of a in the base. */
export function isoscelesDraft(m: number, n: number, switched: 'middle' | 'end', { names, drawn, shuffle }: Look): PartsDraft {
  const [base, h] = [A(m), B(n)]
  const middle = half(base)
  const [first, second, top] = names as [string, string, string]
  return cornersDraft({
    title: 'Placing an isosceles triangle',
    kind: 'Triangle',
    names,
    vertices: [[ZERO, ZERO], [base, ZERO], [middle, h]],
    missing: 2,
    facts: `Sides $${first}${top}$ and $${second}${top}$ are congruent, and the height from $${top}$ is $${say(h)}$.`,
    wrong: [
      { at: [base, h], id: 'gcp_half_left_off', witness: `You went all the way across the base, so your point is straight above ${second}. Then ${second}${top} is shorter than ${first}${top}.` },
      { at: [ZERO, h], id: 'gcp_too_special', witness: `Your point is straight above ${first}. That makes a right triangle, and then ${first}${top} is shorter than ${second}${top}.` },
      { at: [h, switched === 'middle' ? middle : base], id: 'gcp_coordinates_switched', witness: switched === 'middle' ? SWITCHED : `${SWITCHED} And you went all the way across the base.` },
    ],
    nudge: `${top} is the same distance from ${first} and from ${second}. Over which point of the base does it stand?`,
    reveal: [`$${top}$ is the same distance from $${first}$ and $${second}$, so it stands over the midpoint of the base. That is $${say(base)} \\div 2 = ${say(middle)}$ across.`, `The height is $${say(h)}$, so $${top}${pairTex([middle, h])}$.`],
    wrongNote: 'The two congruent sides have to come out equally long. Check how far your point is from each end of the base.',
    at: [[0, 0], [drawn.across, 0], [drawn.across / 2, drawn.up]],
    aria: `Axes without numbers. Triangle ${names.join('')} has ${first} at the origin, ${second} on the x-axis and ${top} above the base. The coordinates of ${top} are missing.`,
    shuffle,
    params: { m, n, variant: 'isosceles triangle' },
  })
}

// --- the draw --------------------------------------------------------------------------------------------------

/** The top, ma − 2nb, is a length: with m more than twice n it looks like one. */
const TRAPEZOIDS = ANY.flatMap((m) => ANY.flatMap((n) => ANY.filter((k) => m > 2 * n && k !== m && k !== n).map((k) => [m, n, k] as const)))

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { rectangle: 20, square: 20, parallelogram: 20, isosceles: 20, trapezoid: 20 })
  const look: Look = { names: pickNames(rng, plan === 'isosceles' ? 3 : 4), drawn: pickDrawn(rng), shuffle: (items) => rng.shuffle(items) }
  const [m, n, k] = (plan === 'trapezoid' ? rng.pick(TRAPEZOIDS) : pickDifferent(rng, ANY, 3)) as [number, number, number]
  const missing = rng.chance(0.5) ? 2 : 3
  const switched = rng.sign()
  if (plan === 'rectangle') return rectangleDraft(m, n, rng.pick([1, 2, 2, 3]), rng.pick(['right', 'top']), look)
  if (plan === 'square') return squareDraft(m, missing, look)
  if (plan === 'isosceles') return isoscelesDraft(2 * m, n, rng.pick(['middle', 'end']), look)
  if (plan === 'parallelogram') {
    // Only when it leans to the left is the length of the top worth asking: 8a + 2b minus 2b shows its answer at once.
    const lean = n < m && rng.chance(0.75) ? -1 : 1
    return parallelogramDraft(m, n, k, lean, missing, switched, lean === -1, look)
  }
  return trapezoidDraft(m, n, k, missing, switched, rng.chance(0.75), look)
}

export const PLACE: PartsTemplate = {
  id: 'gcp.place',
  title: 'Placing a figure',
  description: 'Find the missing vertex of a figure whose sides are given in letters, and the length of a side.',
  draw,
}

