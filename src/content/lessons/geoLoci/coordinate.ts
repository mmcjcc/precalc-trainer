/**
 * glo.coordinate: sets of points on the grid. The two lines at a distance from a line, the line midway between two lines,
 * and the points of a line that are a given distance from a point.
 */
import { makePart, planOf } from '@/content/parts/build'
import { inBrackets, pretty } from '@/content/parts/format'
import type { Part, PartsDraft, PartsFigure, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { conicCurve } from '@/engine/plot'
import type { PlotItem, XY } from '@/shared/plot'

/** x = at (vertical) or y = at (level). */
export interface Line {
  of: 'x' | 'y'
  at: number
}
type Axis = Line['of']
const other = (of: Axis): Axis => (of === 'x' ? 'y' : 'x')
const equation = (of: Axis, at: number): string => `${of} = ${at}`
const LINE_HINT = 'Type a whole equation, like y = −43.'
/** What the smaller and the greater side of a line are called. */
const SIDES = { x: ['left', 'right'], y: ['lower', 'upper'] } as const
const WAY = { x: ['to the left', 'to the right'], y: ['down', 'up'] } as const

/** The same window on every seed, so that its edges say nothing. */
function grid(items: PlotItem[], ariaLabel: string): PartsFigure {
  return { kind: 'plot', spec: { x: [-10, 10], y: [-10, 10], step: { x: 1, y: 1 }, items, ariaLabel } }
}
const lineItem = ({ of, at }: Line, color: 'navy' | 'coral' = 'navy'): PlotItem => ({ kind: 'line', through: of === 'x' ? [at, 0] : [0, at], slope: of === 'x' ? 'vertical' : 0, color, label: pretty(equation(of, at)) })
const kindOf = ({ of }: Line): string => (of === 'x' ? 'vertical' : 'horizontal')

const letterSlip = (of: Axis, at: number): PartTrap => ({ id: 'glo_line_letter', answer: equation(other(of), at), witness: `The number fits, but your line runs the other way. Every point of a ${of === 'x' ? 'vertical' : 'horizontal'} line has the same ${of}.` })

// --- the two lines at a distance from a line -------------------------------------------------------------------------

export function stripDraft({ of, at }: Line, d: number): PartsDraft {
  const part = (id: 'a' | 'b', i: 0 | 1): Part => {
    const answer = i === 0 ? at - d : at + d
    const side = SIDES[of][i]
    return makePart(
      {
        id,
        label: of === 'x' ? `Line on the ${side}` : `${side === 'lower' ? 'Lower' : 'Upper'} line`,
        ask: i === 0 ? `These points make two lines. Give the equation of the ${of === 'x' ? 'one on the left' : 'lower one'}.` : `Give the equation of the ${of === 'x' ? 'line on the right' : 'upper line'}.`,
        kind: 'equation',
        answer: equation(of, answer),
        vars: ['x', 'y'],
        hint: LINE_HINT,
        nudge: `Start on the given line and count the units ${WAY[of][i]}. What do all the points you reach have in common?`,
        ruleCard: 'glo-grid',
        reveal: [`From the given line go $${d}$ units ${WAY[of][i]}: $${at} ${i === 0 ? '-' : '+'} ${d} = ${answer}$. The line is $${equation(of, answer)}$.`],
        wrongNote: `Start on the given line, not on an axis, and count ${WAY[of][i]}.`,
        ...(i === 1 ? { figureAfter: grid([lineItem({ of, at }), lineItem({ of, at: at - d }, 'coral'), lineItem({ of, at: at + d }, 'coral')], `The grid with the given line and the two lines you found, one on each side of it.`) } : {}),
      },
      [
        { id: 'glo_from_axis', answer: equation(of, i === 0 ? -d : d), witness: `That line is ${d} units from the ${other(of)}-axis. The points have to be ${d} units from the given line.` },
        letterSlip(of, answer),
      ],
    )
  }
  const given: Line = { of, at }
  return {
    title: 'A distance from a line',
    prompt: `Look at all the points of the coordinate plane that are exactly $${d}$ units from the line $${equation(of, at)}$.`,
    figures: [grid([lineItem(given)], `A grid with one ${kindOf(given)} line, ${pretty(equation(of, at))}.`)],
    parts: [part('a', 0), part('b', 1)],
    params: { of, at, d, variant: 'distance from a line' },
  }
}

// --- the line midway between two lines ---------------------------------------------------------------------------------

export function middleDraft(of: Axis, first: number, second: number): PartsDraft {
  const [lo, hi] = [Math.min(first, second), Math.max(first, second)]
  const mid = (lo + hi) / 2
  const half = (hi - lo) / 2
  const halfWitness = `Half of the gap between the lines is ${half} units. That is how far the set is from each line, not where it is.`
  return {
    title: 'The same distance from two lines',
    prompt: `Look at all the points of the coordinate plane that are the same distance from the line $${equation(of, first)}$ as from the line $${equation(of, second)}$.`,
    figures: [grid([lineItem({ of, at: first }), lineItem({ of, at: second })], `A grid with two ${kindOf({ of, at: 0 })} lines, ${pretty(equation(of, first))} and ${pretty(equation(of, second))}.`)],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Equation of the set',
          ask: 'These points make one line. Give its equation.',
          kind: 'equation',
          answer: equation(of, mid),
          vars: ['x', 'y'],
          hint: LINE_HINT,
          nudge: 'Find one point that is just as far from one line as from the other. What do all such points have in common?',
          ruleCard: 'glo-grid',
          reveal: [`Halfway between $${lo}$ and $${hi}$ is half of their sum: $\\dfrac{${lo} + ${inBrackets(hi)}}{2} = ${mid}$. The line is $${equation(of, mid)}$.`],
          wrongNote: 'Count the units from one line to the other. The set is halfway.',
          figureAfter: grid([lineItem({ of, at: first }), lineItem({ of, at: second }), lineItem({ of, at: mid }, 'coral')], 'The grid with the two given lines and the line you found, midway between them.'),
        },
        [
          { id: 'geo_midpoint_subtracted', answer: equation(of, half), witness: halfWitness },
          { id: 'geo_midpoint_subtracted', answer: equation(of, -half), witness: halfWitness },
          { id: 'glo_sum_not_halved', answer: equation(of, lo + hi), witness: `You added ${pretty(String(lo))} and ${pretty(String(hi))}, and stopped there. That line is closer to one of the two lines than to the other.` },
          letterSlip(of, mid),
        ],
      ),
    ],
    params: { of, first, second, variant: 'midway between two lines' },
  }
}

// --- the points of a line at a distance from a point ----------------------------------------------------------------------

/** The points r from P that are on the line. The legs must come out whole. */
export function crossDraft(name: string, [h, k]: XY, r: number, { of, at }: Line): PartsDraft {
  // `along` is the coordinate that changes on the line: y on a vertical line.
  const along = other(of)
  const [across0, along0] = of === 'x' ? [h, k] : [k, h]
  const gap = Math.abs(at - across0)
  const leg = Math.sqrt(r * r - gap * gap)
  const point = (v: number): XY => (of === 'x' ? [at, v + 0] : [v + 0, at])
  const typed = (v: number): string => `(${point(v).join(', ')})`
  const show = (v: number): string => `$(${point(v).join(',\\ ')})$`
  const fromOrigin = Math.sqrt(Math.max(0, r * r - at * at))
  const words = of === 'x' ? (['upper', 'lower'] as const) : (['right', 'left'] as const)
  const go = of === 'x' ? (['up', 'down'] as const) : (['to the right', 'to the left'] as const)
  /** The shortest way from the point to the line. */
  const there = of === 'x' ? (at > across0 ? 'to the right' : 'to the left') : at > across0 ? 'up' : 'down'
  const answers = [along0 + leg, along0 - leg] as const
  const given: Line = { of, at }
  const base = [lineItem(given), { kind: 'point', at: [h, k], label: name } as const] satisfies PlotItem[]
  const part = (id: 'a' | 'b', i: 0 | 1): Part => {
    const s = i === 0 ? 1 : -1
    return makePart(
      {
        id,
        label: of === 'x' ? `${i === 0 ? 'Upper' : 'Lower'} point` : `Point on the ${words[i]}`,
        ask: i === 0 ? `Two points of the line fit. Give the ${of === 'x' ? 'upper one' : 'one on the right'}.` : `Give the ${of === 'x' ? 'lower point' : 'point on the left'}.`,
        kind: 'point',
        as: 'point',
        answer: point(answers[i]).map(String),
        nudge: i === 0 ? `Go straight ${there} from ${name} to the line, then along the line to the point you want. That makes a right triangle. Which of its sides is the given distance?` : 'The right triangle for this point is the mirror image of the one before. Which way do you go along the line now?',
        ruleCard: 'glo-grid',
        reveal: [
          i === 0 ? `Go straight ${there} from $${name}$: the line is $${gap}$ units away, and that is one leg. The hypotenuse is $${r}$, so the other leg is $\\sqrt{${r}^2 - ${gap}^2} = ${leg}$.` : `It is the same right triangle, turned over: along the line it is $${leg}$ units again.`,
          `So go $${leg}$ units ${go[i]} from $${along} = ${along0}$: $${along0} ${i === 0 ? '+' : '-'} ${leg} = ${answers[i]}$. The point is ${show(answers[i])}.`,
        ],
        wrongNote: `Check three things. Is your point on the line ${pretty(equation(of, at))}? Is it ${r} units from ${name}, measured straight there? And is it the ${of === 'x' ? `${words[i]} one` : `one on the ${words[i]}`} of the two?`,
        ...(i === 1
          ? {
              figureAfter: grid(
                [{ kind: 'curve', pieces: conicCurve({ kind: 'circle', center: [h, k], r }, { x: [-10, 10], y: [-10, 10] }), color: 'teal', dashed: true }, ...base, { kind: 'point', at: point(answers[0]), color: 'coral' }, { kind: 'point', at: point(answers[1]), color: 'coral' }],
                `The grid with the line, the circle of radius ${r} around ${name}, and the two points where they meet.`,
              ),
            }
          : {}),
      },
      [
        Number.isInteger(fromOrigin) && { id: 'glo_from_axis', answer: typed(s * fromOrigin), witness: `That point is ${r} units from the origin. The distance has to be measured from ${name}.` },
        { id: 'glo_radius_straight_up', answer: typed(along0 + s * r), witness: `You went all ${r} units along the line. But ${name} is not on the line, so your point is farther from ${name} than ${r} units.` },
        { id: 'geo_distance_not_squared', answer: typed(along0 + s * (r - gap)), witness: `You used ${gap} units to reach the line and the other ${r - gap} to go along it. That counts steps on the grid. The distance runs straight from ${name} to the point.` },
      ],
    )
  }
  return {
    title: 'Points of a line at a given distance',
    prompt: `You are looking for the points of the line $${equation(of, at)}$ that are exactly $${r}$ units from the point $${name}(${h},\\ ${k})$.`,
    figures: [grid(base, `A grid with point ${name} at (${h}, ${k}) and the ${kindOf(given)} line ${pretty(equation(of, at))}.`)],
    parts: [part('a', 0), part('b', 1)],
    params: { h, k, r, of, at, variant: 'points of a line' },
  }
}

// --- the draw -------------------------------------------------------------------------------------------------------------

type Numbers = readonly [number, number, number]
const upTo = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i)
const nonzero = (most: number): number[] => upTo(-most, most).filter((v) => v !== 0)

/** Vertical lines closer than this have no room between them for a label, which then stands beside the wrong line. */
const ROOM = { x: 4, y: 2 } as const
/** Every line and distance whose two lines are inside the grid, no axis, and not where "from the axis" would lead. */
const STRIPS = nonzero(7).flatMap((at) => upTo(2, 8).filter((d) => Math.abs(at) + d <= 9 && Math.abs(at) !== d && Math.abs(at) !== 2 * d).map((d) => [at, d] as const))
const MIDDLES = nonzero(9).flatMap((p) => nonzero(9).filter((q) => (p + q) % 2 === 0 && p + q !== 0 && Math.abs(p - q) >= 4).map((q) => [p, q] as const))
/** The line, how far across P is, and where P is along the line. "From the origin" comes out whole too. */
const crosses = (r: number, legs: readonly number[]): Numbers[] =>
  [...legs, ...legs.map((v) => -v)].flatMap((at) =>
    legs.flatMap((gap) =>
      [at + gap, at - gap]
        .filter((across) => across !== 0 && Math.abs(across) <= 9)
        .flatMap((across) => {
          const leg = Math.sqrt(r * r - gap * gap)
          const fromOrigin = Math.sqrt(r * r - at * at)
          // The upper point measured from the origin must not be the lower point measured from P.
          return nonzero(9).filter((along) => Math.abs(along) + leg <= 10 && Math.abs(along) - leg !== fromOrigin).map((along): Numbers => [at, across, along])
        }),
    ),
  )
const CROSSES = { 5: crosses(5, [3, 4]), 10: crosses(10, [6, 8]) } as const

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { strip: 30, middle: 25, cross: 45 })
  const of = rng.pick(['x', 'y'] as const)
  if (plan === 'strip') {
    const [at, d] = rng.pick(STRIPS.filter((v) => v[1] >= ROOM[of]))
    return stripDraft({ of, at }, d)
  }
  if (plan === 'middle') {
    const [first, second] = rng.pick(MIDDLES.filter(([p, q]) => Math.abs(p - q) >= 2 * ROOM[of]))
    return middleDraft(of, first, second)
  }
  const r = rng.pick([5, 5, 5, 10] as const)
  const [at, across, along] = rng.pick(CROSSES[r])
  return crossDraft(rng.pick(['P', 'Q', 'T', 'C']), of === 'x' ? [across, along] : [along, across], r, { of, at })
}

export const COORDINATE: PartsTemplate = {
  id: 'glo.coordinate',
  title: 'Sets of points on the grid',
  description: 'Give the equations of lines, or the points, that fit a rule about distances on the coordinate plane.',
  draw,
}
