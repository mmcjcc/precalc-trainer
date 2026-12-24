/** cn.write: the equation of an ellipse, a hyperbola or a parabola from its main points, its axes or its directrix. */
import { makePart, planOf } from '@/content/parts/build'
import { inBrackets, pretty, tex } from '@/content/parts/format'
import type { Part, PartsDraft, PartsFigure, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { Conic, PlotWindow } from '@/engine/plot'
import { ellipseHeight, halvesCalc, hyperbolaHeight, parabolaCalc } from './calc'
import { curveItem, directrixItem, dot, ellipseText, extent, hyperbolaText, isSquare, otherAxis, parabolaText, plane, point, printedAlready, squareOf, twoDots, windowAround, type Axis, type Pair } from './write'

const TITLE = 'Write the equation'

type TwoSided = 'ellipse' | 'hyperbola'
const across = (axis: Axis): string => (axis === 'x' ? 'horizontal' : 'vertical')

/** The point d away from the center along `axis`. */
const away = ([h, k]: Pair, axis: Axis, d: number): Pair => (axis === 'x' ? [h + d, k] : [h, k + d])
const at = (p: Pair): string => point(p[0], p[1])
/** "(−3, 0) and (3, 0)", the smaller coordinate first. */
const twoGiven = (center: Pair, axis: Axis, d: number): string => `$${at(away(center, axis, -d))}$ and $${at(away(center, axis, d))}$`

/** The curve's equation, and what the slips make of it. */
function equationOf(kind: TwoSided, center: Pair, axis: Axis, a2: number, b2: number): string {
  if (kind === 'hyperbola') return hyperbolaText(center, axis, a2, b2)
  return axis === 'x' ? ellipseText(center, a2, b2) : ellipseText(center, b2, a2)
}

const SIGNS_WRITTEN = (name: 'center' | 'vertex'): string => `You wrote the ${name}’s coordinates with their own signs. The equation takes them away: x − h and y − k.`
const COPIED_ROOT = (name: 'a' | 'b'): string => `You gave ${name} itself, the distance. The question asks for its square.`

interface Given {
  prompt: string
  /** Shown with the problem. */
  figure?: (window: PlotWindow) => PartsFigure
  /** The first part, when the center is not given. */
  center?: Part
  square: Pick<Part, 'nudge' | 'reveal' | 'wrongNote'> & { slips: (PartTrap | false)[] }
  other: Pick<Part, 'nudge' | 'reveal' | 'wrongNote' | 'ruleCard'> & { slips: (PartTrap | false)[] }
  variant: string
}

/** The parts an ellipse and a hyperbola share: a², b², the equation. */
function twoSidedDraft(kind: TwoSided, center: Pair, axis: Axis, a2: number, b2: number, given: Given): PartsDraft {
  const conic: Conic = { kind, center, a: Math.sqrt(a2), b: Math.sqrt(b2), axis }
  const window = windowAround(extent(conic))
  const answer = equationOf(kind, center, axis, a2, b2)
  const id = (i: number): string => 'abcd'[given.center ? i : i - 1]!
  const [h, k] = center
  const parts: Part[] = [
    ...(given.center ? [given.center] : []),
    makePart(
      { id: id(1), label: 'a²', ask: 'Find $a^2$.', kind: 'exact', answer: String(a2), nudge: given.square.nudge, ruleCard: 'cn-write', reveal: given.square.reveal, wrongNote: given.square.wrongNote },
      given.square.slips,
    ),
    makePart(
      { id: id(2), label: 'b²', ask: 'Find $b^2$.', kind: 'exact', answer: String(b2), nudge: given.other.nudge, ruleCard: given.other.ruleCard, reveal: given.other.reveal, wrongNote: given.other.wrongNote },
      given.other.slips,
    ),
    makePart(
      {
        id: id(3),
        label: 'Equation',
        ask: `Write the equation of the ${kind}.`,
        kind: 'equation',
        vars: ['x', 'y'],
        answer,
        hint: 'Type the whole equation, with an equals sign. Use ^ for a power and / for a fraction. Any correct form counts.',
        nudge: kind === 'ellipse' ? 'Put the center inside the two sets of parentheses. Then decide which letter stands above a².' : 'Put the center inside the two sets of parentheses. Then decide which of the two squares is positive.',
        ruleCard: kind === 'ellipse' ? 'cn-ellipse-axis' : 'cn-hyperbola-axis',
        reveal: [
          `The ${kind === 'ellipse' ? 'major axis' : 'line through the vertices'} is ${across(axis)}, so $a^2 = ${a2}$ goes under $${tex(squareOf(axis, axis === 'x' ? h : k))}$${kind === 'ellipse' ? '' : ', the positive square'}.`,
          `$${tex(answer)}$`,
        ],
        wrongNote: kind === 'ellipse' ? 'Check three things: the signs inside the parentheses, which letter stands above a², and the one on the right side.' : 'Check three things: the signs inside the parentheses, which square comes first with a² under it, and the minus sign between the two fractions.',
        figureAfter: plane([curveItem(conic, window), dot(center, 'C')], `${kind === 'ellipse' ? 'An ellipse' : 'A hyperbola'} with its center C marked.`, window),
      },
      [
        kind === 'ellipse' && { id: 'cn_axis_swapped', answer: equationOf(kind, center, otherAxis(axis), a2, b2), witness: 'You put a² under the wrong letter. That ellipse is long in the other direction.' },
        kind === 'hyperbola' && { id: 'cn_square_wrong_letter', answer: equationOf(kind, center, otherAxis(axis), a2, b2), witness: 'You made the wrong square positive. That hyperbola opens in the other direction.' },
        kind === 'hyperbola' && { id: 'cn_square_wrong_letter', answer: hyperbolaText(center, otherAxis(axis), b2, a2), witness: 'You made the wrong square positive. That hyperbola opens in the other direction.' },
        { id: 'geo_center_signs_flipped', answer: equationOf(kind, [0 - h, 0 - k], axis, a2, b2), witness: SIGNS_WRITTEN('center') },
        isSquare(a2) && isSquare(b2) && { id: 'cn_a_not_squared', answer: equationOf(kind, center, axis, Math.sqrt(a2), Math.sqrt(b2)), witness: 'You put a and b underneath, not their squares.' },
      ],
    ),
  ]
  const [m, n] = axis === 'x' ? [a2, b2] : [b2, a2]
  const reach = Math.max(Math.abs(h), Math.abs(k)) + Math.sqrt(kind === 'ellipse' ? a2 : a2 + b2)
  return {
    title: TITLE,
    prompt: given.prompt,
    ...(given.figure ? { figures: [given.figure(window)] } : {}),
    parts,
    calc: halvesCalc(kind, center, kind === 'ellipse' ? ellipseHeight(h, m, n) : hyperbolaHeight(h, axis, m, n), reach, 'Check that the curve goes through the vertices.'),
    params: { h, k, axis, a2, b2, variant: given.variant },
  }
}

/** Halfway between two points that the problem gives. */
function centerPart(center: Pair, axis: Axis, a: number): Part {
  const middle = axis === 'x' ? center[0] : center[1]
  const [lo, hi] = [middle - a, middle + a]
  /** Half of the difference, taken either way round: from both coordinates (the shared one gives 0), or from the one that differs. */
  const halved = [a, -a].flatMap((d) => (axis === 'x' ? [at([d, 0]), at([d, center[1]])] : [at([0, d]), at([center[0], d])]))
  return makePart(
    {
      id: 'a',
      label: 'Center',
      ask: 'Find the center.',
      kind: 'point',
      as: 'point',
      answer: [String(center[0]), String(center[1])],
      nudge: 'The curve looks the same on both sides of its center. So where does the center lie between the two vertices?',
      ruleCard: 'cn-write',
      reveal: [`Halfway between the vertices, the ${axis}-coordinate is $\\dfrac{${lo} + ${inBrackets(hi)}}{2} = ${middle}$.`, `The other coordinate is the same for both vertices. The center is $${at(center)}$.`],
      wrongNote: 'Take the two vertices. One coordinate is the same in both, and the other one has to be the number halfway between.',
    },
    halved.map((answer) => ({ id: 'geo_midpoint_subtracted', answer, witness: 'You subtracted the coordinates and halved the difference. That is a distance, not the place in the middle.' })),
  )
}

/** An ellipse or a hyperbola from its vertices and foci: a and c are whole numbers. */
export function fromPointsDraft(kind: TwoSided, center: Pair, axis: Axis, a: number, c: number): PartsDraft {
  const [a2, c2] = [a * a, c * c]
  const b2 = Math.abs(a2 - c2)
  const items = [...twoDots(center, axis, a, 'navy', 'V'), ...twoDots(center, axis, c, 'teal', 'F')]
  const [vertices, foci] = [`its vertices at ${twoGiven(center, axis, a)}`, `its foci at ${twoGiven(center, axis, c)}`]
  const ellipse = kind === 'ellipse'
  return twoSidedDraft(kind, center, axis, a2, b2, {
    prompt: ellipse ? `An ellipse has ${foci}, and ${vertices}.` : `A hyperbola has ${vertices}, and ${foci}.`,
    figure: (window) => plane(items, 'Four points on one line: two vertices, V₁ and V₂, and two foci, F₁ and F₂.', window),
    center: centerPart(center, axis, a),
    square: {
      nudge: 'The letter a stands for the distance from the center to a vertex.',
      reveal: [`From the center to a vertex it is $${a}$ units, so $a^2 = ${a}^2 = ${a2}$.`],
      wrongNote: 'Measure from the center to one vertex, and square that distance.',
      slips: [
        { id: 'cn_a_not_squared', answer: String(a), given: true, witness: COPIED_ROOT('a') },
        { id: 'cn_full_axis_as_a', answer: String(4 * a2), witness: 'You squared the whole distance from one vertex to the other. The distance a starts at the center.' },
      ],
    },
    other: {
      nudge: ellipse ? 'The foci give you c, the distance from the center to a focus. How are a, b and c connected in an ellipse?' : 'The foci give you c, the distance from the center to a focus. How are a, b and c connected in a hyperbola?',
      ruleCard: ellipse ? 'cn-ellipse-c' : 'cn-hyperbola-c',
      reveal: [
        `From the center to a focus it is $${c}$ ${c === 1 ? 'unit' : 'units'}, so $c^2 = ${c2}$.`,
        ellipse ? `In an ellipse $c^2 = a^2 - b^2$, so $b^2 = a^2 - c^2 = ${a2} - ${c2} = ${b2}$.` : `In a hyperbola $c^2 = a^2 + b^2$, so $b^2 = c^2 - a^2 = ${c2} - ${a2} = ${b2}$.`,
      ],
      wrongNote: 'Measure c from the center to a focus and square it. Then use the rule that ties the three squares together for this curve.',
      slips: [
        ellipse
          ? { id: 'cn_ellipse_c_added', answer: String(a2 + c2), witness: `You added ${a2} and ${c2}. In an ellipse a is the longest of the three, so b² cannot be larger than a².` }
          : { id: 'cn_hyperbola_c_subtracted', answer: String(a2 + c2), witness: `You added ${a2} and ${c2}. In a hyperbola c is the longest of the three, so b² cannot be larger than c².` },
        isSquare(b2) && { id: 'cn_a_not_squared', answer: String(Math.sqrt(b2)), given: true, witness: COPIED_ROOT('b') },
      ],
    },
    variant: `${kind} from points`,
  })
}

/** An ellipse from its center and the lengths of its axes. The center is given, so it is not asked for. */
export function fromAxesDraft(center: Pair, axis: Axis, a: number, b: number): PartsDraft {
  const half = (whole: number, name: 'a' | 'b'): string => `Half of $${2 * whole}$ is $${whole}$, so $${name}^2 = ${whole}^2 = ${whole * whole}$.`
  return twoSidedDraft('ellipse', center, axis, a * a, b * b, {
    prompt: `An ellipse has its center at $${at(center)}$. Its major axis is ${across(axis)} and $${2 * a}$ units long. Its minor axis is $${2 * b}$ units long.`,
    square: {
      nudge: 'The letter a goes from the center to one end of the major axis. How much of the axis is that?',
      reveal: [half(a, 'a')],
      wrongNote: 'Start with the length of the major axis. Find the distance from the center to one of its ends, and square it.',
      slips: [
        { id: 'cn_a_not_squared', answer: String(a), given: true, witness: COPIED_ROOT('a') },
        { id: 'cn_full_axis_as_a', answer: String(4 * a * a), witness: 'You squared the whole length of the major axis. The distance a starts at the center.' },
      ],
    },
    other: {
      nudge: 'The letter b goes from the center to one end of the minor axis.',
      ruleCard: 'cn-write',
      reveal: [half(b, 'b')],
      wrongNote: 'Start with the length of the minor axis. Find the distance from the center to one of its ends, and square it.',
      slips: [
        { id: 'cn_a_not_squared', answer: String(b), given: true, witness: COPIED_ROOT('b') },
        { id: 'cn_full_axis_as_a', answer: String(4 * b * b), witness: 'You squared the whole length of the minor axis. The distance b starts at the center.' },
      ],
    },
    variant: 'ellipse from axes',
  })
}

/** A parabola from its focus and its directrix. */
export function fromDirectrixDraft(vertex: Pair, axis: Axis, p: number): PartsDraft {
  const [h, k] = vertex
  const along = axis === 'x' ? h : k
  const focus = away(vertex, axis, p)
  const line = `${axis} = ${along - p}`
  const answer = parabolaText(vertex, axis, 4 * p)
  const conic: Conic = { kind: 'parabola', vertex, p, axis }
  const window = windowAround(extent(conic))
  const given = [dot(focus, 'F', 'teal'), directrixItem(axis, along - p)]
  const form = axis === 'y' ? '(x - h)^2 = 4p(y - k)' : '(y - k)^2 = 4p(x - h)'
  const parts: Part[] = [
    makePart({
      id: 'a',
      label: 'Vertex',
      ask: 'Find the vertex.',
      kind: 'point',
      as: 'point',
      answer: [String(h), String(k)],
      nudge: 'Every point of a parabola is as far from the focus as from the directrix. Which point straight between the two is that?',
      ruleCard: 'cn-directrix',
      reveal: [`The ${axis}-coordinate is halfway between $${along + p}$ and $${along - p}$: $\\dfrac{${along + p} + ${inBrackets(along - p)}}{2} = ${along}$.`, `The other coordinate is the same as the focus’s. The vertex is $${at(vertex)}$.`],
      wrongNote: 'Go straight from the focus to the directrix and stop halfway. Only one of the focus’s coordinates changes.',
    }),
    makePart(
      {
        id: 'b',
        label: 'Value of p',
        ask: 'Find $p$, the directed distance from the vertex to the focus. Give its sign too.',
        kind: 'exact',
        answer: String(p),
        nudge: 'How far is it from the vertex to the focus, and does that go with the arrow of the axis or against it?',
        ruleCard: 'cn-parabola',
        reveal: [`From the vertex to the focus the ${axis}-coordinate changes from $${along}$ to $${along + p}$, so $p = ${along + p} - ${inBrackets(along)} = ${p}$.`],
        wrongNote: 'Take the vertex’s coordinate away from the focus’s coordinate, along the axis of symmetry.',
      },
      [
        { id: 'cn_p_full_distance', answer: String(2 * p), witness: 'You measured from the directrix all the way to the focus. The distance p starts at the vertex.' },
        p < 0 && { id: 'cn_opens_sign_missed', answer: String(-p), witness: 'The distance is right, but the sign is missing. Look at which side of the vertex the focus lies on.' },
        p < 0 && { id: 'cn_p_full_distance', answer: String(-2 * p), witness: 'You measured from the directrix all the way to the focus. The distance p starts at the vertex, and it has a sign.' },
      ],
    ),
    makePart(
      {
        id: 'c',
        label: 'Equation',
        ask: 'Write the equation of the parabola.',
        kind: 'equation',
        vars: ['x', 'y'],
        answer,
        hint: 'Type the whole equation, with an equals sign. Use ^ for a power. Any correct form counts.',
        nudge: 'The directrix crosses the axis of symmetry. So along which axis does the curve open, and which letter carries the square?',
        ruleCard: 'cn-parabola',
        reveal: [`The directrix is ${axis === 'y' ? 'horizontal' : 'vertical'}, so ${otherAxis(axis)} is squared: $${form}$.`, `$4p = 4 \\cdot ${inBrackets(p)} = ${4 * p}$, so $${tex(answer)}$.`],
        wrongNote: 'Check three things: which letter is squared, the signs inside the parentheses, and the number in front, which is 4p.',
        figureAfter: plane([curveItem(conic, window), ...given, dot(vertex, 'V')], 'A parabola with its vertex V, its focus F and its dashed directrix.', window),
      },
      [
        { id: 'cn_four_dropped', answer: parabolaText(vertex, axis, p), witness: `You put p itself, ${pretty(String(p))}, in front of the parentheses.` },
        p < 0 && { id: 'cn_opens_sign_missed', answer: parabolaText(vertex, axis, -4 * p), witness: 'You left out the minus sign of p. That parabola opens the other way.' },
        { id: 'cn_square_wrong_letter', answer: parabolaText(vertex, otherAxis(axis), 4 * p), witness: 'You squared the other letter. That parabola opens along the other axis.' },
        { id: 'geo_center_signs_flipped', answer: parabolaText([0 - h, 0 - k], axis, 4 * p), witness: SIGNS_WRITTEN('vertex') },
      ],
    ),
  ]
  return {
    title: TITLE,
    prompt: `A parabola has its focus at $${at(focus)}$, and its directrix is the line $${line}$.`,
    figures: [plane(given, 'A point F, the focus, and a dashed line, the directrix.', window)],
    parts,
    calc: parabolaCalc(vertex, axis, 4 * p),
    params: { h, k, axis, p, variant: 'parabola' },
  }
}

// --- the draw ---------------------------------------------------------------------------------------------------

const nonzero = (rng: Rng, most: number): number => rng.sign() * rng.int(1, most)

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { ellipsePoints: 25, ellipseAxes: 15, hyperbola: 30, parabola: 30 })
  const axis: Axis = rng.chance(0.5) ? 'x' : 'y'
  const center: Pair = [nonzero(rng, 6), nonzero(rng, 6)]
  if (plan === 'parabola') {
    const [p, along] = [nonzero(rng, 6), axis === 'x' ? center[0] : center[1]]
    const beside = axis === 'x' ? center[1] : center[0]
    return printedAlready([p, 2 * p], [along + p, along - p, beside]) ? null : fromDirectrixDraft(center, axis, p)
  }
  if (plan === 'ellipseAxes') {
    const a = rng.int(4, 9)
    return fromAxesDraft(center, axis, a, rng.int(3, a - 1))
  }
  const middle: Pair = rng.chance(0.15) ? [0, 0] : center
  if (plan === 'ellipsePoints') {
    const a = rng.int(3, 10)
    return fromPointsDraft('ellipse', middle, axis, a, rng.int(1, a - 1))
  }
  const a = rng.int(2, 8)
  return fromPointsDraft('hyperbola', middle, axis, a, rng.int(a + 1, a + 4))
}

export const WRITE: PartsTemplate = {
  id: 'cn.write',
  title: TITLE,
  description: 'Find the equation of an ellipse, a hyperbola or a parabola from its foci, vertices, axes or directrix.',
  draw,
}
