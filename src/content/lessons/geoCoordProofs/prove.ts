/**
 * gcp.prove: a figure given in letters, two or three parts that compute, and the fact they prove about every such figure.
 *
 * What the words always hold: the kind of figure, its name (vertices in order), every vertex as "C(8a + 2b, 2c)", and
 * which midpoints have a name. Every computing part names its segment in `ask`.
 */
import { makePart, planOf } from '@/content/parts/build'
import { sum } from '@/content/parts/format'
import type { Part, PartChoice, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { XY } from '@/shared/plot'
import { levelPart } from './place'
import { A, ANY, B, C, EVEN, half, idOf, inside, listed, minus, named, onAxes, pair, pairTex, pickDifferent, pickDrawn, pickMiddles, pickNames, plus, pointChoice, positive, say, times, ZERO, type Drawn, type Lin, type Pt } from './write'

export type Shuffle = <T>(items: readonly T[]) => T[]

interface End {
  name: string
  at: Pt
}

// --- parts that compute ----------------------------------------------------------------------------------------
//
// The four choices of every computing part are a grid: this problem's numbers or their look-alike, each worked correctly or
// with one slip. Nobody can tell from the choices alone which numbers are the right ones.

const TRADED = 'The numbers in front of a and b have traded places.'

/** What was left undone, or done too often, on the way from the sum to the midpoint. */
export type Miss = 'whole' | 'across' | 'up' | 'a' | 'b' | 'twice'

const MISSED: Record<Miss, { id: PartTrap['id']; of: (x: Lin, y: Lin) => Pt; witness: string; also: string }> = {
  whole: { id: 'gcp_half_left_off', of: (x, y) => [x, y], witness: 'You added the coordinates and stopped there. That point is twice as far from the origin as the midpoint.', also: 'Nothing was halved either.' },
  across: { id: 'gcp_half_one_term', of: (x, y) => [x, half(y)], witness: 'You halved the second coordinate only. The first one needs it too.', also: 'And only the second coordinate was halved.' },
  up: { id: 'gcp_half_one_term', of: (x, y) => [half(x), y], witness: 'You halved the first coordinate only. The second one needs it too.', also: 'And only the first coordinate was halved.' },
  a: { id: 'gcp_half_one_term', of: (x, y) => [[x[0], x[1] / 2, 0], half(y)], witness: 'You did not halve the a term. Half of a sum is half of every term in it.', also: 'And the a term was not halved.' },
  b: { id: 'gcp_half_one_term', of: (x, y) => [[x[0] / 2, x[1], 0], half(y)], witness: 'You did not halve the b term. Half of a sum is half of every term in it.', also: 'And the b term was not halved.' },
  twice: { id: 'gcp_halved_twice', of: (x, y) => [half(half(x)), half(half(y))], witness: 'You halved the sum, and then halved it again. That point is too close to the origin.', also: 'It was also halved twice.' },
}

/** The midpoint of a segment. The look-alike has the other sign in front of b, or the numbers of a and b traded. */
function midpointPart(id: string, p: End, q: End, name: string | null, miss: Miss, shuffle: Shuffle): Part {
  const [x, y] = [plus(p.at[0], q.at[0]), plus(p.at[1], q.at[1])]
  const seg = `${p.name}${q.name}`
  const right: Pt = [half(x), half(y)]
  const fromOrigin = [p, q].some((e) => e.at.every((v) => v.every((n) => n === 0)))
  const signed = x[1] !== 0
  const [x2, y2]: Pt = signed ? [[x[0], -x[1], 0], y] : [A(y[1]), B(x[0])]
  let like: { id: PartTrap['id']; witness: string }
  if (!signed) like = { id: 'gcp_numbers_traded', witness: `${TRADED} Read the coordinates of ${p.name} and ${q.name} again.` }
  // From the origin, half of the difference is the midpoint too, so subtracting is no slip there.
  else if (fromOrigin) like = { id: 'gcp_sign_lost', witness: `The sign of your b term is not the one that ${q.name} has. Half of a number keeps its sign.` }
  else if (x[1] > 0) like = { id: 'geo_midpoint_subtracted', witness: 'You subtracted the first coordinates. Halfway between two points is half of the sum.' }
  // Subtracting leads here as well as a lost minus sign does, so the note is true of both.
  else like = { id: 'gcp_sign_lost', witness: `Your b term has the wrong sign. ${q.name} is to the left of the y-axis, so its first coordinate is negative. Add the two coordinates as they are printed.` }
  const missed = MISSED[miss]
  const wrong: [Pt, PartTrap['id'], string][] = [
    [[half(x2), half(y2)], like.id, like.witness],
    [missed.of(x, y), missed.id, missed.witness],
    [missed.of(x2, y2), like.id, `${like.witness} ${missed.also}`],
  ]
  const line = (i: 0 | 1) => `\\dfrac{${say(p.at[i])} + ${inside(q.at[i])}}{2}`
  return makePart(
    {
      id,
      label: name ? `Midpoint ${name}` : `Midpoint of ${seg}`,
      ask: name ? `Find $${name}$, the midpoint of $${seg}$.` : `Find the midpoint of diagonal $${seg}$.`,
      kind: 'choice',
      answer: idOf(pair(right)),
      choices: shuffle([right, ...wrong.map(([at]) => at)].map((at) => pointChoice(at, name ? `$${name}$ is ` : `The midpoint of $${seg}$ is `))),
      nudge: 'The midpoint is halfway across and halfway up. What do you do with two numbers to land halfway between them?',
      ruleCard: 'gcp-formula',
      reveal: [`$\\left(${line(0)},\\ ${line(1)}\\right) = ${pairTex(right)}$`],
      wrongNote: 'Add the two first coordinates and halve the whole sum. Then do the same with the second ones.',
    },
    wrong.map(([at, slip, witness]) => ({ id: slip, answer: idOf(pair(at)), witness })),
  )
}

type Change = readonly [number, 'a' | 'b' | 'c']

/** What went wrong on the way from the two changes to the distance. */
export type Form = 'no root' | 'number not squared' | 'sum' | 'subtracted'
export const FORMS: readonly Form[] = ['no root', 'number not squared', 'sum', 'subtracted']

/** √(36a² + 16b²), its slips, and the changes across and up it comes from. */
function distancePart(id: string, p: End, q: End, form: Form, what: string, shuffle: Shuffle): Part {
  const seg = `${p.name}${q.name}`
  const change = (i: 0 | 1): Change => {
    const d = minus(q.at[i], p.at[i])
    const at = d.findIndex((n) => n !== 0)
    return [d[at]!, 'abc'[at] as Change[1]]
  }
  const changes = [change(0), change(1)] as const
  const [[m, u], [n, v]] = changes.map(([k, letter]) => [Math.abs(k), letter] as const) as [Change, Change]
  const left = changes[0][0] < 0
  const of = (s: number, t: number, power: '^2' | ''): string => sum([[s, `${u}${power}`], [t, `${v}${power}`]])
  const root = (inner: string): string => `\\sqrt{${inner}}`
  const distance = (s: number, t: number): string => root(of(s * s, t * t, '^2'))
  const slips: Record<Form, { id: PartTrap['id']; value: (s: number, t: number) => string; witness: string }> = {
    'no root': { id: 'geo_distance_no_root', value: (s, t) => of(s * s, t * t, '^2'), witness: 'You added the two squares and stopped there. That is the square of the distance.' },
    'number not squared': { id: 'gcp_coefficient_not_squared', value: (s, t) => root(of(s, t, '^2')), witness: 'You squared the letters but not the numbers in front of them.' },
    sum: { id: 'geo_distance_not_squared', value: (s, t) => of(s, t, ''), witness: 'You added the change across and the change up. That is the way along the axes, not the straight distance.' },
    subtracted: {
      id: 'gcp_squares_subtracted',
      // (−4a)² taken as −16a² leaves √(36b² − 16a²).
      value: (s, t) => root(left ? sum([[t * t, `${v}^2`], [-s * s, `${u}^2`]]) : of(s * s, -t * t, '^2')),
      witness: left ? 'You counted the square of the negative change as negative. The square of a negative number is positive, so the two squares get added.' : 'You subtracted one square from the other. Both squares are positive, and they get added.',
    },
  }
  const slip = slips[form]
  const traded = `The numbers in front of ${u} and ${v} have traded places.`
  const right = distance(m, n)
  const wrong: [string, PartTrap['id'], string][] = [
    [distance(n, m), 'gcp_numbers_traded', `${traded} Read off again how far across and how far up it is from ${p.name} to ${q.name}.`],
    [slip.value(m, n), slip.id, slip.witness],
    [slip.value(n, m), slip.id, `${slip.witness} ${traded.replace('have', 'have also')}`],
  ]
  const steps = changes.map(([k, letter]) => `(${sum([[k, letter]])})^2`).join(' + ')
  return makePart(
    {
      id,
      label: `Length of ${seg}`,
      ask: `Find ${what} $${seg}$.`,
      kind: 'choice',
      answer: idOf(right),
      // Two equal numbers have nothing to trade; the lesson never draws them.
      choices: shuffle([...new Set([right, ...wrong.map(([value]) => value)])].map((value): PartChoice => ({ id: idOf(value), text: `$${seg} = ${value}$` }))),
      nudge: 'How far across and how far up is it from one end to the other? Those two changes are the legs of a right triangle.',
      ruleCard: 'gcp-formula',
      reveal: [`From $${p.name}$ to $${q.name}$ it is $${sum([[m, u]])}$ to the ${left ? 'left' : 'right'} and $${sum([[n, v]])}$ up.`, `$${seg} = ${root(steps)} = ${right}$`],
      wrongNote: 'Square both changes, the numbers in front included. Add the squares, then take the square root.',
    },
    wrong.map(([value, slipId, witness]) => ({ id: slipId, answer: idOf(value), witness })),
  )
}

/** The slope of a square's diagonal: 1 or −1. */
function slopePart(id: string, p: End, q: End, size: string, shuffle: Shuffle): Part {
  const seg = `${p.name}${q.name}`
  const rises = minus(q.at[0], p.at[0])[0] > 0
  const choice = (value: string): PartChoice => ({ id: idOf(value), text: `The slope of $${seg}$ is $${value}$` })
  const notDivided = 'You found a change in one coordinate. A slope is the change in y divided by the change in x.'
  return makePart(
    {
      id,
      label: `Slope of ${seg}`,
      ask: `Find the slope of diagonal $${seg}$.`,
      kind: 'choice',
      answer: rises ? '1' : '-1',
      choices: shuffle(['1', '-1', size, `-${size}`].map(choice)),
      nudge: 'Going from one end to the other, how do the change up and the change across compare, and do they have the same sign?',
      ruleCard: 'gcp-formula',
      reveal: [`From $${p.name}$ to $${q.name}$: $\\dfrac{${say(q.at[1])} - ${say(p.at[1])}}{${say(q.at[0])} - ${say(p.at[0])}} = \\dfrac{${say(minus(q.at[1], p.at[1]))}}{${say(minus(q.at[0], p.at[0]))}} = ${rises ? '1' : '-1'}$`],
      wrongNote: 'Put the change in y over the change in x, both taken from the same end, and simplify.',
    },
    [
      { id: 'gcp_slope_sign', answer: rises ? '-1' : '1', witness: 'The size fits, but the sign does not. Either a minus sign got lost, or you started from different ends on top and below.' },
      { id: 'gcp_slope_not_divided', answer: size, witness: notDivided },
      { id: 'gcp_slope_not_divided', answer: `-${size}`, witness: notDivided },
    ],
  )
}

// --- the conclusion --------------------------------------------------------------------------------------------

export type Fact = 'bisect' | 'congruent' | 'perpendicular' | 'sides'

const FACTS: Record<Fact, string> = {
  bisect: 'Its diagonals bisect each other',
  congruent: 'Its diagonals are congruent',
  perpendicular: 'Its diagonals are perpendicular',
  sides: 'Its opposite sides are congruent',
}

const LAST_NUDGE = 'What did you find: midpoints, lengths or slopes? Look for the statement that needs just that.'

function factPart(id: string, kind: string, right: Fact, why: Partial<Record<Fact, string>>, reveal: string, shuffle: Shuffle): Part {
  return makePart(
    {
      id,
      label: 'What it proves',
      ask: `What do your results prove about every ${kind}?`,
      kind: 'choice',
      answer: right,
      choices: shuffle((Object.keys(FACTS) as Fact[]).map((f) => ({ id: f, text: FACTS[f] }))),
      nudge: LAST_NUDGE,
      ruleCard: 'gcp-shown',
      reveal: [reveal, kind === 'square' ? 'The letter $a$ may be any positive number, so this holds for every square.' : `The letters may be any positive numbers, so this holds for every ${kind}.`],
      wrongNote: 'Read your results again. Which statement do they prove without any more work?',
    },
    (Object.entries(why) as [Fact, string][]).map(([f, witness]) => ({ id: 'gcp_shown_too_much', answer: f, witness })),
  )
}

// --- the themes ------------------------------------------------------------------------------------------------

export interface Look {
  names: readonly string[]
  middles: readonly [string, string]
  drawn: Drawn
  /** What went undone on the wrong midpoints: first and second midpoint. */
  misses: readonly [Miss, Miss]
  /** What went wrong on the wrong lengths: first and second length. */
  forms: readonly [Form, Form]
  /** The wrong length of a horizontal side: the first coordinate of its right end, or the sum of both. */
  level: 'end' | 'sum'
  shuffle: Shuffle
}

const ends = (names: readonly string[], vertices: readonly Pt[]): End[] => vertices.map((at, i) => ({ name: names[i]!, at }))
const opening = (kind: string, all: readonly End[]): string => `${kind} $${all.map((e) => e.name).join('')}$ has vertices ${listed(all.map((e) => named(e.name, e.at)))}, ${positive(all.map((e) => e.at))}.`

function picture(kind: string, all: readonly End[], at: readonly XY[], more: { across?: readonly [XY, XY][]; points?: readonly { name: string; at: XY }[]; words?: string } = {}) {
  const name = all.map((e) => e.name).join('')
  return onAxes(all.map((e, i) => ({ name: e.name, at: at[i]!, coords: e.at })), `Axes without numbers. ${kind} ${name} has ${all[0]!.name} at the origin and ${all[1]!.name} on the x-axis.${more.words ? ` ${more.words}` : ''}`, more)
}

const slanted = (m: number, n: number, k: number, lean: 1 | -1): Pt[] => {
  const s = times(lean, B(n))
  return [[ZERO, ZERO], [A(m), ZERO], [plus(A(m), s), C(k)], [s, C(k)]]
}
const slantedAt = (d: Drawn, lean: 1 | -1): XY[] => [[0, 0], [d.across, 0], [d.across + lean * d.shift, d.up], [lean * d.shift, d.up]]
const rightAt = (w: number, h: number): XY[] => [[0, 0], [w, 0], [w, h], [0, h]]
const diagonals = (at: readonly XY[]): [XY, XY][] => [[at[0]!, at[2]!], [at[1]!, at[3]!]]
const DIAGONALS = 'Both diagonals are drawn.'

/** The two diagonals have one midpoint. */
export function bisectDraft(m: number, n: number, k: number, lean: 1 | -1, { names, drawn, misses, shuffle }: Look): PartsDraft {
  const all = ends(names, slanted(m, n, k, lean)) as [End, End, End, End]
  const [p, q, r, s] = all
  const at = slantedAt(drawn, lean)
  const middle = pairTex([half(r.at[0]), half(r.at[1])])
  return {
    title: 'A proof about parallelograms',
    prompt: opening('Parallelogram', all),
    figures: [picture('Parallelogram', all, at, { across: diagonals(at), words: DIAGONALS })],
    parts: [
      midpointPart('a', p, r, null, misses[0], shuffle),
      midpointPart('b', q, s, null, misses[1], shuffle),
      factPart(
        'c',
        'parallelogram',
        'bisect',
        {
          congruent: 'You found where the middle of each diagonal is, not how long the diagonals are. That statement needs lengths, and it holds for rectangles only.',
          perpendicular: 'You found where the middle of each diagonal is, not its slope. That statement holds for rhombuses only.',
          sides: 'That is true of every parallelogram, but your two results are about the diagonals.',
        },
        `Both diagonals have the midpoint $${middle}$, so each one cuts the other in half.`,
        shuffle,
      ),
    ],
    cards: ['gcp-every'],
    params: { m, n, k, lean, variant: 'parallelogram, diagonals' },
  }
}

/** Opposite sides have one length. */
export function sidesDraft(m: number, n: number, k: number, lean: 1 | -1, { names, drawn, forms, level, shuffle }: Look): PartsDraft {
  const all = ends(names, slanted(m, n, k, lean)) as [End, End, End, End]
  const [p, q, r, s] = all
  const slant = `${p.name}${s.name}`
  const [bottom, top] = [`${p.name}${q.name}`, `${s.name}${r.name}`]
  return {
    title: 'A proof about parallelograms',
    prompt: opening('Parallelogram', all),
    figures: [picture('Parallelogram', all, slantedAt(drawn, lean))],
    parts: [
      distancePart('a', p, s, forms[0], 'the length of side', shuffle),
      distancePart('b', q, r, forms[1], 'the length of side', shuffle),
      levelPart('c', [s.name, r.name], s.at, r.at, shuffle, 'side', {
        wrong: level,
        like: ([a, b]) => [(a / m) * n, (b / n) * m, 0],
        id: 'gcp_numbers_traded',
        witness: `${TRADED} Read the coordinates of ${s.name} and ${r.name} again.`,
        both: `${TRADED} And the two first coordinates were not subtracted.`,
      }),
      factPart(
        'd',
        'parallelogram',
        'sides',
        {
          bisect: 'That is true of every parallelogram, but you worked out no midpoints. Your results are about the sides.',
          congruent: 'Your lengths are the lengths of sides, not of diagonals. That statement holds for rectangles only.',
          perpendicular: 'You worked out lengths of sides, not slopes of diagonals. That statement holds for rhombuses only.',
        },
        `$${slant}$ and $${q.name}${r.name}$ are equally long, and so are $${bottom}$ and $${top}$, which are both $${say(A(m))}$.`,
        shuffle,
      ),
    ],
    cards: ['gcp-every'],
    params: { m, n, k, lean, variant: 'parallelogram, sides' },
  }
}

/** Both diagonals of a rectangle have one length. */
export function rectangleDraft(m: number, n: number, { names, drawn, forms, shuffle }: Look): PartsDraft {
  const all = ends(names, [[ZERO, ZERO], [A(m), ZERO], [A(m), B(n)], [ZERO, B(n)]]) as [End, End, End, End]
  const [p, q, r, s] = all
  const at = rightAt(drawn.across, drawn.up)
  return {
    title: 'A proof about rectangles',
    prompt: opening('Rectangle', all),
    figures: [picture('Rectangle', all, at, { across: diagonals(at), words: DIAGONALS })],
    parts: [
      distancePart('a', p, r, forms[0], 'the length of diagonal', shuffle),
      distancePart('b', q, s, forms[1], 'the length of diagonal', shuffle),
      factPart(
        'c',
        'rectangle',
        'congruent',
        {
          bisect: 'That is true of every rectangle, but it needs midpoints. You worked out two lengths.',
          perpendicular: 'You found how long the diagonals are, not their slopes. That statement holds only when the rectangle is a square.',
          sides: 'That is true of every rectangle, but you did not work out the lengths of its sides.',
        },
        `$${p.name}${r.name}$ and $${q.name}${s.name}$ have the same length, $\\sqrt{${sum([[m * m, 'a^2'], [n * n, 'b^2']])}}$.`,
        shuffle,
      ),
    ],
    cards: ['gcp-every'],
    params: { m, n, variant: 'rectangle' },
  }
}

/** The slopes of a square's diagonals are 1 and −1. `first` is the diagonal asked in part a. */
export function squareDraft(m: number, first: 'rising' | 'falling', { names, drawn, shuffle }: Look): PartsDraft {
  const all = ends(names, [[ZERO, ZERO], [A(m), ZERO], [A(m), A(m)], [ZERO, A(m)]]) as [End, End, End, End]
  const [p, q, r, s] = all
  const at = rightAt(drawn.up + 1, drawn.up + 1)
  const pairs = first === 'rising' ? ([[p, r], [q, s]] as const) : ([[q, s], [p, r]] as const)
  return {
    title: 'A proof about squares',
    prompt: opening('Square', all),
    figures: [picture('Square', all, at, { across: diagonals(at), words: DIAGONALS })],
    parts: [
      slopePart('a', ...pairs[0], say(A(m)), shuffle),
      slopePart('b', ...pairs[1], say(A(m)), shuffle),
      factPart(
        'c',
        'square',
        'perpendicular',
        {
          congruent: 'That is true of every square, but slopes say nothing about lengths.',
          bisect: 'That is true of every square, but slopes do not tell you where the middle of a diagonal is.',
          sides: 'That is true of every square, but your results are the slopes of the diagonals.',
        },
        'The slopes are $1$ and $-1$, and their product is $-1$. Lines with such slopes meet at a right angle.',
        shuffle,
      ),
    ],
    cards: ['gcp-every'],
    params: { m, first, variant: 'square' },
  }
}

/** The segment between the midpoints of the two upper sides. */
export function midsegmentDraft(m: number, n: number, k: number, lean: 1 | -1, { names, middles, drawn, misses, level, shuffle }: Look): PartsDraft {
  const x = times(lean, B(n))
  const all = ends(names, [[ZERO, ZERO], [A(m), ZERO], [x, C(k)]]) as [End, End, End]
  const [p, q, r] = all
  const [M, N] = middles
  const at: XY[] = [[0, 0], [drawn.across, 0], [lean * drawn.shift, drawn.up + 1]]
  const mid = (i: number, j: number): XY => [(at[i]![0] + at[j]![0]) / 2, (at[i]![1] + at[j]![1]) / 2]
  const [m1, m2] = [mid(0, 2), mid(1, 2)]
  const [base, side] = [`${p.name}${q.name}`, `${p.name}${r.name}`]
  const from: Pt = [half(x), half(C(k))]
  const to: Pt = [half(plus(A(m), x)), half(C(k))]
  const says = (along: string, long: string): string => `$${M}${N}$ is parallel to $${along}$ and half as long as $${long}$`
  return {
    title: 'A proof about triangles',
    prompt: `${opening('Triangle', all)} $${M}$ is the midpoint of $${side}$, and $${N}$ is the midpoint of $${q.name}${r.name}$.`,
    figures: [picture('Triangle', all, at, { across: [[m1, m2]], points: [{ name: M, at: m1 }, { name: N, at: m2 }], words: `${M} is on side ${side}, ${N} is on side ${q.name}${r.name}, and segment ${M}${N} is drawn.` })],
    parts: [
      midpointPart('a', p, r, M, misses[0], shuffle),
      midpointPart('b', q, r, N, misses[1], shuffle),
      levelPart('c', [M, N], from, to, shuffle, 'segment', {
        wrong: level,
        // Beside numbers that were halved twice above, the look-alike is the smaller one here as well.
        ...(misses[1] === 'twice'
          ? { like: half, id: 'gcp_halved_twice', witness: `You halved once too often. The coordinates of ${M} and ${N} are halved already.`, both: 'You halved once too often, and the two first coordinates were not subtracted.' }
          : { like: (v: Lin) => times(2, v), id: 'gcp_half_left_off', witness: `That is how long ${base} is. Segment ${M}${N} runs from one midpoint to the other.`, both: 'Nothing was halved, and the two first coordinates were not subtracted.' }),
      }),
      makePart(
        {
          id: 'd',
          label: 'What it proves',
          ask: 'What do your results prove about every triangle?',
          kind: 'choice',
          answer: 'base/base',
          choices: shuffle([
            { id: 'base/base', text: says(base, base) },
            { id: 'base/side', text: says(base, side) },
            { id: 'side/base', text: says(side, base) },
            { id: 'side/side', text: says(side, side) },
          ]),
          nudge: `Compare the heights of ${M} and ${N} to see which way the segment runs. Then compare its length with the sides you know.`,
          ruleCard: 'gcp-shown',
          reveal: [
            `$${M}$ and $${N}$ are both $${say(half(C(k)))}$ up, so $${M}${N}$ is horizontal, like $${base}$.`,
            `$${M}${N} = ${say(A(m / 2))}$ is half of $${base} = ${say(A(m))}$. The letters may be any positive numbers, so this holds for every triangle.`,
          ],
          wrongNote: `Which side of the triangle is horizontal, like ${M}${N}? Compare lengths with that side.`,
        },
        [{ id: 'gcp_shown_too_much', answer: 'base/side', witness: `You never worked out how long ${side} is. That statement holds only when ${side} and ${base} are congruent.` }],
      ),
    ],
    cards: ['gcp-every'],
    params: { m, n, k, lean, variant: 'triangle' },
  }
}

/** The midpoint of the hypotenuse. The last question comes in words or as equal lengths. */
export function hypotenuseDraft(m: number, n: number, last: 'words' | 'lengths', { names, middles, drawn, misses, forms, shuffle }: Look): PartsDraft {
  const all = ends(names, [[ZERO, ZERO], [A(m), ZERO], [ZERO, B(n)]]) as [End, End, End]
  const [p, q, r] = all
  const [M] = middles
  const mid: End = { name: M, at: [half(A(m)), half(B(n))] }
  const at: XY[] = [[0, 0], [drawn.across, 0], [0, drawn.up + 0.6]]
  const m1: XY = [drawn.across / 2, (drawn.up + 0.6) / 2]
  const [MA, MB, MC, AB, AC] = [`${M}${p.name}`, `${M}${q.name}`, `${M}${r.name}`, `${p.name}${q.name}`, `${p.name}${r.name}`]
  const legs = 'That holds only when the two legs are congruent. Your results compare the distances to vertices, and the legs here are any two lengths.'
  const words = {
    choices: [
      { id: 'vertices', text: `$${M}$ is the same distance from all three vertices` },
      { id: 'sides', text: `$${M}$ is the same distance from all three sides` },
      { id: 'legs', text: `$${M}$ is the same distance from both legs` },
      { id: 'middles', text: `$${M}$ is the same distance from the middles of both legs` },
    ],
    slips: [
      { id: 'gcp_shown_too_much' as const, answer: 'sides', witness: 'You worked out distances to vertices, not to sides. Nothing in your results is about the distance to a side.' },
      { id: 'gcp_shown_too_much' as const, answer: 'legs', witness: legs },
      { id: 'gcp_shown_too_much' as const, answer: 'middles', witness: legs },
    ],
  }
  const special = (leg: string): string => `You never compared a distance with ${leg}. That statement holds only for a right triangle with one special shape.`
  const lengths = {
    choices: [
      { id: 'vertices', text: `$${MA} = ${MB} = ${MC}$` },
      { id: 'legs', text: `$${MA} = ${AB} = ${AC}$` },
      { id: 'bottom', text: `$${MA} = ${MB} = ${AB}$` },
      { id: 'left', text: `$${MA} = ${MC} = ${AC}$` },
    ],
    slips: [
      { id: 'gcp_shown_too_much' as const, answer: 'legs', witness: 'You never compared a distance with the legs. Your results are about the distances from the midpoint.' },
      { id: 'gcp_shown_too_much' as const, answer: 'bottom', witness: special(AB) },
      { id: 'gcp_shown_too_much' as const, answer: 'left', witness: special(AC) },
    ],
  }
  const { choices, slips } = last === 'words' ? words : lengths
  return {
    title: 'A proof about right triangles',
    prompt: `${opening('Right triangle', all)} $${M}$ is the midpoint of the hypotenuse $${q.name}${r.name}$.`,
    figures: [picture('Right triangle', all, at, { across: [[at[0]!, m1]], points: [{ name: M, at: m1 }], words: `${M} is on side ${q.name}${r.name}, and segment ${p.name}${M} is drawn.` })],
    parts: [
      midpointPart('a', q, r, M, misses[0], shuffle),
      distancePart('b', p, mid, forms[0], 'the distance', shuffle),
      distancePart('c', q, mid, forms[1], 'the distance', shuffle),
      makePart(
        {
          id: 'd',
          label: 'What it proves',
          ask: 'What do your results prove about every right triangle?',
          kind: 'choice',
          answer: 'vertices',
          choices: shuffle(choices),
          nudge: `Which segments did you compare? Remember that ${M} is a midpoint, so ${MB} and ${MC} go together.`,
          ruleCard: 'gcp-shown',
          reveal: [
            `$${p.name}${M}$ and $${q.name}${M}$ are both $\\sqrt{${sum([[(m * m) / 4, 'a^2'], [(n * n) / 4, 'b^2']])}}$, and $${r.name}${M}$ is as long as $${q.name}${M}$ because $${M}$ is the midpoint.`,
            `So $${M}$ is equally far from $${p.name}$, $${q.name}$ and $${r.name}$. The letters may be any positive numbers, so this holds for every right triangle.`,
          ],
          wrongNote: 'Read your two distances again. Which points are they the distances to?',
        },
        slips,
      ),
    ],
    cards: ['gcp-every'],
    params: { m, n, last, variant: 'right triangle' },
  }
}

// --- the draw --------------------------------------------------------------------------------------------------

/** Numbers whose half can be halved again without a fraction: there "halved twice" is one of the choices. */
const FOURS = [4, 8, 12] as const

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { bisect: 12, sides: 10, triangle: 20, rectangle: 20, right: 20, square: 18 })
  const run = pickNames(rng, plan === 'triangle' || plan === 'right' ? 3 : 4)
  // Around a triangle any order will do. In the order of the alphabet the first two would always name the base.
  const names = plan === 'triangle' ? rng.shuffle(run) : run
  // In four of ten midpoint problems the right numbers are the large ones, so small ones are no sign of being right.
  const again = rng.chance(0.4)
  const miss = (all: readonly Miss[]): Miss => (again ? 'twice' : rng.pick(all))
  const oneTerm = ['whole', 'across', 'up'] as const
  const misses: Look['misses'] = plan === 'bisect' ? [miss(['a', 'b']), miss(['whole', 'whole', 'a', 'b'])] : [miss(oneTerm), miss(['whole', 'whole', 'a', 'b'])]
  const [f1, f2] = rng.shuffle(FORMS)
  const look: Look = { names, middles: pickMiddles(rng, names), drawn: pickDrawn(rng), misses, forms: [f1!, f2!], level: rng.pick(['end', 'sum']), shuffle: (items) => rng.shuffle(items) }
  const [m, n, k] = pickDifferent(rng, again ? FOURS : EVEN, 3) as [number, number, number]
  // Leaning to the left, 8a − 2b looks like the point on the right that it is; 2a − 8b would not. With the larger number
  // in front of a every time, both directions come up equally often, and neither sign is the likelier one.
  const [big, small] = [Math.max(m, n), Math.min(m, n)]
  if (plan === 'bisect') return bisectDraft(big, small, k, rng.sign(), look)
  if (plan === 'triangle') return midsegmentDraft(big, small, k, rng.sign(), look)
  if (plan === 'right') return hypotenuseDraft(m, n, rng.pick(['words', 'lengths']), look)
  const [s, t, u] = pickDifferent(rng, ANY, 3) as [number, number, number]
  if (plan === 'sides') return sidesDraft(s, t, u, t < s ? rng.sign() : 1, look)
  if (plan === 'rectangle') return rectangleDraft(s, t, look)
  return squareDraft(s, rng.pick(['rising', 'falling']), look)
}

export const PROVE: PartsTemplate = {
  id: 'gcp.prove',
  title: 'What do the letters show?',
  description: 'Work out midpoints, lengths or slopes in letters, then say what they prove about every figure of that kind.',
  draw,
}
