/** cn.parabola: vertex, direction, p, focus and directrix from the standard form. */
import { makePart, planOf } from '@/content/parts/build'
import { frac, pretty, tex } from '@/content/parts/format'
import type { Part, PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { Conic } from '@/engine/plot'
import type { PlotItem } from '@/shared/plot'
import { parabolaCalc } from './calc'
import { bracketTex, curveItem, directrixItem, dot, extent, otherAxis, parabolaText, plane, plusTex, point, pointTex, printedAlready, readZeros, signsFlipped, squareOf, windowAround, type Axis, type Pair } from './write'

const TITLE = 'Vertex, focus and directrix'

type Way = 'up' | 'down' | 'right' | 'left'
const WAYS: readonly { id: Way; text: string }[] = [
  { id: 'up', text: 'Up' },
  { id: 'down', text: 'Down' },
  { id: 'right', text: 'To the right' },
  { id: 'left', text: 'To the left' },
]
const inWords: Record<Way, string> = { up: 'up', down: 'down', right: 'to the right', left: 'to the left' }
const wayOf = (axis: Axis, positive: boolean): Way => (axis === 'y' ? (positive ? 'up' : 'down') : positive ? 'right' : 'left')

/** The parabola with this vertex whose axis of symmetry runs along `axis`, with `f` = 4p in front. */
export function parabolaDraft(vertex: Pair, axis: Axis, f: number): PartsDraft {
  const [h, k] = vertex
  const equation = parabolaText(vertex, axis, f)
  const squared = otherAxis(axis)
  const along = axis === 'y' ? k : h
  const p = f / 4
  /** The vertex's coordinate along the axis, moved by n/4. */
  const moved = (n: number): string => frac(4 * along + n, 4)
  const at = (n: number, on: Axis = axis): string => (on === 'x' ? point(frac(4 * h + n, 4), k) : point(h, frac(4 * k + n, 4)))
  const line = (letter: Axis, value: string): string => `${letter} = ${value}`
  const pText = frac(f, 4)
  const way = wayOf(axis, f > 0)

  const conic: Conic = { kind: 'parabola', vertex, p, axis }
  const window = windowAround(extent(conic))
  const curve = curveItem(conic, window)
  const picture = (more: PlotItem[], words: string): PartsFigure => plane([curve, dot(vertex, 'V'), ...more], `A parabola that opens ${inWords[way]}, with ${words}.`, window)
  const focus = dot(axis === 'x' ? [h + p, k] : [h, k + p], 'F', 'teal')

  const parts: Part[] = [
    makePart(
      {
        id: 'a',
        label: 'Vertex',
        ask: 'Find the vertex.',
        kind: 'point',
        as: 'point',
        answer: [String(h), String(k)],
        nudge: 'At the vertex both sides of the equation are zero. Which x and which y make that happen?',
        ruleCard: 'cn-vertex',
        reveal: [readZeros(vertex), `So the vertex is $${point(h, k)}$.`],
        wrongNote: 'Find the x and the y that make both sides of the equation zero, and write the x first.',
      },
      [
        { id: 'geo_center_signs_flipped', answer: point(0 - h, 0 - k), witness: signsFlipped(vertex) },
        axis === 'x' && { id: 'cn_vertex_order', answer: point(k, h), witness: 'You wrote the numbers in the order in which the equation shows them. Here y comes first in the equation, but never in a point.' },
      ],
    ),
    makePart(
      {
        id: 'b',
        label: 'Opens',
        ask: 'Which way does the parabola open?',
        kind: 'choice',
        answer: way,
        choices: WAYS.map((w) => ({ ...w })),
        nudge: 'A square is never negative, so the other side of the equation cannot be negative either. Where does that put the curve?',
        ruleCard: 'cn-parabola',
        reveal: [`$${tex(squareOf(squared, squared === 'x' ? h : k))}$ is never negative, so $${tex(equation.split(' = ')[1]!)} \\ge 0$.`, `That means $${axis} ${f > 0 ? '\\ge' : '\\le'} ${along}$: the parabola opens ${inWords[way]}.`],
        wrongNote: 'Look at two things: which letter is not squared, and the sign of the number in front on the other side.',
        figureAfter: picture([], 'its vertex V marked'),
      },
      [
        f < 0 && { id: 'cn_opens_sign_missed', answer: wayOf(axis, true), witness: 'You have the right axis, but you passed over the minus sign in front.' },
        { id: 'cn_square_wrong_letter', answer: wayOf(squared, f > 0), witness: `You let the curve run along the ${squared}-axis because ${squared} is squared.` },
        f < 0 && { id: 'cn_square_wrong_letter', answer: wayOf(squared, true), witness: `You let the curve run along the ${squared}-axis because ${squared} is squared.` },
      ],
    ),
    makePart(
      {
        id: 'c',
        label: 'Value of p',
        ask: `Compare the equation with $${axis === 'y' ? '(x - h)^2 = 4p(y - k)' : '(y - k)^2 = 4p(x - h)'}$. What is $p$? Keep its sign.`,
        kind: 'exact',
        answer: pText,
        nudge: 'The whole number in front on the right side is 4p. How do you get p alone?',
        ruleCard: 'cn-parabola',
        reveal: [`$4p = ${f}$, so $p = ${f} \\div 4 = ${tex(pText)}$.`],
        wrongNote: 'Set 4p equal to the number in front on the right side, sign included, and solve for p.',
      },
      [
        { id: 'cn_p_not_quartered', answer: String(f), witness: 'You gave the whole number in front. That number is 4p.' },
        f < 0 && { id: 'cn_opens_sign_missed', answer: frac(-f, 4), witness: 'The size is right, but you left out the sign. The number in front is negative.' },
      ],
    ),
    makePart(
      {
        id: 'd',
        label: 'Focus',
        ask: 'Find the focus.',
        kind: 'point',
        as: 'point',
        answer: axis === 'x' ? [moved(f), String(k)] : [String(h), moved(f)],
        nudge: 'The focus lies on the axis of symmetry, inside the curve. Start at the vertex and move by p.',
        ruleCard: 'cn-parabola',
        reveal: [`From the vertex, only the ${axis}-coordinate changes: $${plusTex(along, pText, moved(f))}$.`, `The focus is $${pointTex(at(f))}$.`],
        wrongNote: 'Start at the vertex. One coordinate stays as it is, and p is added to the other one.',
        figureAfter: picture([focus], 'its vertex V and its focus F marked'),
      },
      [
        { id: 'cn_p_not_quartered', answer: at(4 * f), witness: `You moved ${pretty(String(Math.abs(f)))} units from the vertex. That is the whole number in front, not p.` },
        { id: 'cn_focus_wrong_axis', answer: at(f, squared), witness: `You added p to the ${squared}-coordinate. That leaves the axis of symmetry.` },
        f < 0 && { id: 'cn_opens_sign_missed', answer: at(-f), witness: 'You moved the right distance, but as if p were positive. That point is behind the curve.' },
      ],
    ),
    makePart(
      {
        id: 'e',
        label: 'Directrix',
        ask: 'Write the equation of the directrix.',
        kind: 'equation',
        vars: ['x', 'y'],
        answer: line(axis, moved(-f)),
        hint: 'Type the equation of a line, like x = 43 or y = 43.',
        nudge: 'The directrix lies on the other side of the vertex, just as far away as the focus.',
        ruleCard: 'cn-directrix',
        reveal: [`Go the other way from the vertex: $${along} - ${bracketTex(pText)} = ${tex(moved(-f))}$.`, `The directrix is ${axis === 'y' ? 'horizontal' : 'vertical'}: $${tex(line(axis, moved(-f)))}$.`],
        wrongNote: 'Start at the vertex and take p away along the axis of symmetry. Then write the line that crosses the axis there.',
        figureAfter: picture([focus, directrixItem(axis, along - p)], 'its focus F and its dashed directrix'),
      },
      [
        { id: 'cn_directrix_side', answer: line(axis, moved(f)), witness: 'You put the line on the same side of the vertex as the focus. That line runs through the focus itself.' },
        { id: 'cn_focus_wrong_axis', answer: line(squared, moved(-f)), witness: `You wrote a ${squared === 'x' ? 'vertical' : 'horizontal'} line. That one runs in the same direction as the axis of symmetry.` },
        { id: 'cn_focus_wrong_axis', answer: line(squared, frac(4 * (squared === 'x' ? h : k) - f, 4)), witness: `You wrote a ${squared === 'x' ? 'vertical' : 'horizontal'} line. That one runs in the same direction as the axis of symmetry.` },
      ],
    ),
  ]
  return {
    title: TITLE,
    prompt: 'A parabola has this equation.',
    display: [`$${tex(equation)}$`],
    parts,
    calc: parabolaCalc(vertex, axis, f),
    params: { h, k, axis, f, variant: f % 4 === 0 ? 'whole p' : 'fraction p' },
  }
}

const nonzero = (rng: Rng, most: number): number => rng.sign() * rng.int(1, most)

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { whole: 80, half: 20 })
  const f = rng.sign() * (plan === 'whole' ? rng.pick([4, 8, 12, 16, 20]) : rng.pick([2, 6, 10]))
  const axis = rng.chance(0.5) ? 'x' : 'y'
  let [h, k] = [nonzero(rng, 6), nonzero(rng, 6)]
  if (rng.chance(0.25)) {
    // A vertex on the x-axis or the y-axis, now and then at the origin.
    const zero = rng.pick(['h', 'h', 'k', 'k', 'both'])
    if (zero !== 'k') h = 0
    if (zero !== 'h') k = 0
  }
  return printedAlready([f, f / 4], [h, k]) ? null : parabolaDraft([h, k], axis, f)
}

export const PARABOLA: PartsTemplate = {
  id: 'cn.parabola',
  title: TITLE,
  description: 'Read a parabola’s vertex, direction, focus and directrix from its equation.',
  draw,
}
