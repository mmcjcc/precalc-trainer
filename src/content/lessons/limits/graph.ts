/** lm.graph: the one-sided limits, the value and the limit, read off one graph. */
import { sampleFunction, type PlotWindow } from '@/engine/plot'
import { planOf } from '@/content/parts/build'
import type { Part, PartsDraft, PartsFigure, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { PlotItem, XY } from '@/shared/plot'
import { dot, infinite, infTex, lettered, lim, limitPart, said, unlessLater, upright, valuePart } from './write'

const WINDOW: PlotWindow = { x: [-6, 6], y: [-6, 6] }

/** Slope and bend at the point: y = height + m(x − a) + q(x − a)². */
export type Bend = readonly [m: number, q: number]

export type GraphShape =
  | { kind: 'hole'; a: number; height: number; value: number | null; twoFirst: boolean; bend: Bend }
  | { kind: 'jump'; a: number; left: number; right: number; filled: 'left' | 'right'; twoFirst?: boolean; bends: readonly [Bend, Bend] }
  | { kind: 'asymptote'; a: number; left: 1 | -1; right: 1 | -1; level: number; twoFirst?: boolean }

const curveOf = (a: number, height: number, [m, q]: Bend) => (x: number): number => height + m * (x - a) + q * (x - a) ** 2

function figure(items: PlotItem[], ariaLabel: string): PartsFigure {
  return { kind: 'plot', spec: { x: [WINDOW.x[0], WINDOW.x[1]], y: [WINDOW.y[0], WINDOW.y[1]], step: { x: 1, y: 1 }, items, ariaLabel } }
}
const stretch = (f: (x: number) => number, from: number, to: number): PlotItem => ({ kind: 'curve', pieces: sampleFunction(f, WINDOW, { from, to }) })

/** The graph itself. Its words say what is drawn, without a height: reading those is the problem. */
function drawn(s: GraphShape): PartsFigure {
  const { a } = s
  if (s.kind === 'asymptote') {
    const f = (x: number) => (s.left === s.right ? s.right / (x - a) ** 2 : s.right / (x - a)) + s.level
    return figure([upright(a), { kind: 'curve', pieces: sampleFunction(f, WINDOW, { breaks: [a] }) }], `The graph of f in two branches, one on each side of a dashed vertical line at x = ${said(a)}. Near the line both branches run off the picture.`)
  }
  if (s.kind === 'hole') {
    const f = curveOf(a, s.height, s.bend)
    const spot = s.value === null ? '' : ` There is also a single filled dot ${s.value > s.height ? 'above' : 'below'} the hollow one.`
    return figure([stretch(f, WINDOW.x[0], WINDOW.x[1]), dot([a, s.height], true), ...(s.value === null ? [] : [dot([a, s.value])])], `The graph of f: one curve with a hollow dot on it at x = ${said(a)}.${spot}`)
  }
  const ends: XY[] = [[a, s.left], [a, s.right]]
  const words = (side: 'left' | 'right') => (s.filled === side ? 'a filled' : 'a hollow')
  return figure(
    [stretch(curveOf(a, s.left, s.bends[0]), WINDOW.x[0], a), stretch(curveOf(a, s.right, s.bends[1]), a, WINDOW.x[1]), dot(ends[0]!, s.filled !== 'left'), dot(ends[1]!, s.filled !== 'right')],
    `The graph of f in two pieces. The left piece ends in ${words('left')} dot at x = ${said(a)}. The right piece starts in ${words('right')} dot at x = ${said(a)}, ${s.right > s.left ? 'higher up' : 'further down'}.`,
  )
}

const OPENINGS = [
  (a: number) => `The picture shows the graph of $y = f(x)$. The question is what happens near $x = ${a}$.`,
  (a: number) => `Here is the graph of a function $f$. Look at it around $x = ${a}$.`,
  (a: number) => `Use the graph of $f$ to find two one-sided limits, the limit and the value at $x = ${a}$.`,
  (a: number) => `A function $f$ is given by its graph. Read off what it does near $x = ${a}$ and at $x = ${a}$ itself.`,
] as const

const upOrDown = (sign: number): string => (sign > 0 ? 'climbs past every height' : 'falls below every height')

export function graphDraft(s: GraphShape, opening = 0): PartsDraft {
  const { a } = s
  const sideAnswer = { left: s.kind === 'hole' ? String(s.height) : s.kind === 'jump' ? String(s.left) : infinite(s.left), right: s.kind === 'hole' ? String(s.height) : s.kind === 'jump' ? String(s.right) : infinite(s.right) }
  const both = sideAnswer.left === sideAnswer.right ? sideAnswer.left : 'does not exist'
  const value = s.kind === 'hole' ? (s.value === null ? 'undefined' : String(s.value)) : s.kind === 'jump' ? String(s[s.filled]) : 'undefined'
  // Where both sides run off the same way, "f(a) = ∞" can only be named as a slip once the limit has been found.
  const twoFirst = s.twoFirst === true || (s.kind === 'asymptote' && s.left === s.right)

  /** What is still to come when the limit is asked. */
  const still = twoFirst ? [value] : []

  // The heights stay out of these lines: the limit from both sides, which comes later, is often the same number.
  const sideLine = (side: 'left' | 'right'): string[] => {
    const other = side === 'left' ? 'right' : 'left'
    if (s.kind === 'asymptote') return [`Follow the ${side} branch toward the dashed line at $x = ${a}$. It ${upOrDown(s[side])}, so the limit from the ${side} is $${infTex(s[side])}$.`]
    const where = s.kind === 'hole' ? 'hollow' : s.filled === side ? 'filled' : 'hollow'
    return [`Follow the curve toward $x = ${a}$, coming from the ${side}. Do not look at the ${other} side yet.`, `It heads for the ${where} dot${s.kind === 'jump' ? ` where the ${side} piece ${side === 'left' ? 'ends' : 'begins'}` : ' on the curve'}. The height of that dot is the limit from the ${side}.`]
  }
  const x: PartTrap = { id: 'lm_x_for_height', answer: String(a), given: true, witness: `You gave $${a}$, the number that $x$ heads for. ${s.kind === 'asymptote' ? 'The limit is about the heights there: watch how the branch goes, up or down.' : 'A limit is a height: read it on the $y$-axis.'}` }
  /** The height at which the branch leaves the picture. */
  const edge = (sign: number): PartTrap => ({ id: 'lm_edge_of_picture', answer: String(sign > 0 ? WINDOW.y[1] : WINDOW.y[0]), witness: 'You gave the height at the edge of the picture. Does the graph stop there?' })
  // At an asymptote there is no height to read.
  const branchNudge = (side: string): string => `Put a finger on the ${side} branch and slide it toward the dashed line. Does it settle on a height, or does it run off?`
  const branchNote = (side: string): string => `Follow the ${side} branch right up to the dashed line. Does it stop at a height, or does it keep going past the edge of the picture? In which direction?`
  const left = (id: string): Part =>
    limitPart({
      id,
      label: 'Limit from the left',
      ask: `Find $${lim(a, 'left')}$, the limit from the left.`,
      answer: sideAnswer.left,
      nudge: s.kind === 'asymptote' ? branchNudge('left') : 'Put a finger on the curve to the left of the point and slide it toward the point. Which height does it head for?',
      ruleCard: 'lm-meaning',
      reveal: sideLine('left'),
      wrongNote: s.kind === 'asymptote' ? branchNote('left') : 'Start on the left part of the graph and move right until you reach the vertical line at the point. Then read the height on the y-axis.',
    }, [x, s.kind === 'asymptote' && edge(s.left)])
  const right = (id: string): Part =>
    limitPart(
      {
        id,
        label: 'Limit from the right',
        ask: `Find $${lim(a, 'right')}$, the limit from the right.`,
        answer: sideAnswer.right,
        nudge: s.kind === 'asymptote' ? branchNudge('right') : 'Now start to the right of the point and slide back toward it. Which height does the curve head for?',
        ruleCard: 'lm-meaning',
        reveal: sideLine('right'),
        wrongNote: s.kind === 'asymptote' ? branchNote('right') : 'Start on the right part of the graph and move left until you reach the vertical line at the point. Then read the height on the y-axis.',
      },
      [
        // With the filled dot on the left piece, the height on the left is also the value, which is still to come.
        s.kind !== 'hole' && sideAnswer.left !== value && { id: 'lm_sides_swapped', answer: sideAnswer.left, witness: `That is what the graph does on the left of $x = ${a}$. The small plus asks about the other side.` },
        x,
        s.kind === 'asymptote' && edge(s.right),
      ],
    )
  const valueHere = (id: string): Part =>
    valuePart(
      {
        id,
        label: 'Value of the function',
        ask: `Find $f(${a})$. If there is no value, say so.`,
        answer: value,
        nudge: 'The value belongs to the point itself. On a graph a filled dot is part of the function, and a hollow dot is not.',
        ruleCard: 'lm-meaning',
        reveal: [value === 'undefined' ? `Go up and down along the vertical line at $x = ${a}$: there is no filled dot on it, so $f(${a})$ is undefined.` : `Go up and down along the vertical line at $x = ${a}$: the filled dot is at height $${value}$, so $f(${a}) = ${value}$.`],
        wrongNote: 'Go straight up and down along the vertical line at that x, and look for a filled dot.',
      },
      [
        s.kind === 'jump' && { id: 'pw_piecewise_boundary', answer: String(s.filled === 'left' ? s.right : s.left), witness: `That is the height of the hollow dot at $x = ${a}$. A hollow dot is left out of the graph.` },
        twoFirst && s.kind === 'hole' && { id: 'lm_limit_for_value', answer: String(s.height), witness: `That is the height of the hollow dot, where the curve is heading. The point itself is left out there.` },
        ...(s.kind === 'asymptote' ? [s.left, s.right].map((sign) => unlessLater({ id: 'lm_infinity_as_value', answer: infinite(sign), witness: `You described how the graph runs off next to $x = ${a}$. The question is whether there is a point of the graph on the dashed line.` }, ...(twoFirst ? [] : [both]))) : []),
        s.kind === 'hole' && s.value !== null && { id: 'lm_filled_dot_missed', answer: 'undefined', witness: `You said that $f$ has no value at $x = ${a}$. A hollow dot there is not the whole story: follow the vertical line up and down.` },
      ],
    )
  const two = (id: string): Part =>
    limitPart(
      {
        id,
        label: 'Limit from both sides',
        ask: `Find $${lim(a)}$. This time no side is named, so both count.`,
        answer: both,
        nudge: 'Compare your two one-sided answers. Do they agree?',
        ruleCard: 'lm-sides',
        reveal: [
          both === 'does not exist'
            ? s.kind === 'jump'
              ? // One of the two heights is f(a), which may still be asked.
                twoFirst
                ? 'Your limit from the left and your limit from the right are two different numbers. The sides do not agree, so the limit does not exist.'
                : `The left side heads for $${s.left}$ and the right side heads for $${s.right}$. They do not agree, so the limit does not exist.`
              : 'One side goes up without end and the other goes down without end. They do not agree, so the limit does not exist.'
            : s.kind === 'hole'
              ? `Both sides head for $${s.height}$, so the limit is $${s.height}$. The hollow dot does not change that.`
              : `Both branches ${s.kind === 'asymptote' && s.left > 0 ? 'go up' : 'go down'} without end, so the limit is $${s.kind === 'asymptote' ? infTex(s.left) : ''}$.`,
        ],
        wrongNote: 'Put your limit from the left and your limit from the right side by side. One answer needs both of them.',
      },
      [
        s.kind === 'hole' && s.value !== null && !twoFirst && { id: 'lm_value_for_limit', answer: String(s.value), witness: `That is the height of the filled dot, the value at $x = ${a}$ itself. The curve heads somewhere else.` },
        s.kind === 'hole' && !(twoFirst && s.value === null) && { id: 'lm_hole_means_no_limit', answer: 'does not exist', witness: 'You said there is no limit. The hollow dot only means that the curve leaves that one point out.' },
        both === 'does not exist' && unlessLater({ id: 'lm_one_side_taken', answer: sideAnswer.left, witness: 'That is the limit from the left only. The right side has to agree before you can call it the limit.' }, ...still),
        both === 'does not exist' && unlessLater({ id: 'lm_one_side_taken', answer: sideAnswer.right, witness: 'That is the limit from the right only. The left side has to agree before you can call it the limit.' }, ...still),
      ],
    )

  return {
    title: 'Limits from a graph',
    prompt: OPENINGS[opening % OPENINGS.length]!(a),
    figures: [drawn(s)],
    parts: lettered(twoFirst ? [left, right, two, valueHere] : [left, right, valueHere, two]),
    params: { variant: s.kind === 'hole' ? (s.value === null ? 'hole' : 'hole and dot') : s.kind, a, twoFirst },
  }
}

const BENDS: readonly Bend[] = [[1, 0], [-1, 0], [0.5, 0], [-0.5, 0], [2, 0], [-2, 0], [0, 0.5], [0, -0.5], [1, 0.25], [-1, 0.25], [1, -0.25], [-1, -0.25], [0.5, 0.25], [-0.5, -0.25], [1.5, -0.5], [-1.5, 0.5]]

/** Bends that keep the curve on the picture for a good stretch on the given sides. */
function bendFor(rng: Rng, a: number, height: number, sides: readonly number[]): Bend | null {
  const fits = BENDS.filter((b) => sides.every((s) => Math.abs(curveOf(a, height, b)(a + 1.75 * s)) <= 5.8))
  return fits.length > 0 ? rng.pick(fits) : null
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { dot: 25, hole: 20, jump: 35, asymptote: 20 })
  const opening = rng.int(0, OPENINGS.length - 1)
  if (plan === 'asymptote') {
    const same = rng.chance(0.35)
    const right = rng.sign()
    // On the y-axis the dashed line would hide behind the axis.
    return graphDraft({ kind: 'asymptote', a: rng.intExcept(-4, 4, [0]), left: same ? right : right === 1 ? -1 : 1, right, level: rng.int(-2, 2), twoFirst: rng.chance(0.5) }, opening)
  }
  const a = rng.int(-4, 4)
  const first = rng.intExcept(-5, 5, [a])
  const second = rng.intExcept(-5, 5, [a, first])
  if (plan === 'jump') {
    const bends = [bendFor(rng, a, first, [-1]), bendFor(rng, a, second, [1])] as const
    return bends[0] && bends[1] && graphDraft({ kind: 'jump', a, left: first, right: second, filled: rng.chance(0.5) ? 'left' : 'right', twoFirst: rng.chance(0.5), bends: [bends[0], bends[1]] }, opening)
  }
  const bend = bendFor(rng, a, first, [-1, 1])
  return bend && graphDraft({ kind: 'hole', a, height: first, value: plan === 'dot' ? second : null, twoFirst: rng.chance(0.5), bend }, opening)
}

export const GRAPH: PartsTemplate = {
  id: 'lm.graph',
  title: 'Limits from a graph',
  description: 'Read the limit from the left, the limit from the right, the value at the point and the limit off one graph.',
  draw,
}
