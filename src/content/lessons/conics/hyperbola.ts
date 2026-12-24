/** cn.hyperbola: center, vertices, foci and the slope of the asymptotes from the standard form. */
import { makePart, planOf } from '@/content/parts/build'
import { tex } from '@/content/parts/format'
import type { Part, PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { Conic } from '@/engine/plot'
import type { PlotItem } from '@/shared/plot'
import { halvesCalc, hyperbolaHeight } from './calc'
import { overTex, ratioOfRoots, TWO_POINTS_HINT } from './ellipse'
import { acrossOrUp, bothWays, curveItem, dashed, dot, extent, hyperbolaText, otherAxis, plane, point, pointTex, printedAlready, readZeros, root, rootTex, signsFlipped, squareOf, twoDots, twoPoints, twoTyped, windowAround, type Axis, type Pair } from './write'

const TITLE = 'Features of a hyperbola'
/** "\sqrt{16} = 4", or only the root itself when nothing comes out. */
const sizeTex = (n: number): string => `\\sqrt{${n}}`

/** The hyperbola that opens along `axis`, with a² under that letter's square and b² under the other one. */
export function hyperbolaDraft(center: Pair, axis: Axis, a2: number, b2: number): PartsDraft {
  const [h, k] = center
  const across = otherAxis(axis)
  const c2 = a2 + b2
  const [m, n] = axis === 'x' ? [a2, b2] : [b2, a2]
  const along = axis === 'x' ? h : k

  const [a, b, c] = [Math.sqrt(a2), Math.sqrt(b2), Math.sqrt(c2)]
  const conic: Conic = { kind: 'hyperbola', center, a, b, axis }
  const window = windowAround(extent(conic))
  const curve = curveItem(conic, window)
  const picture = (more: PlotItem[], words: string): PartsFigure => plane([curve, dot(center, 'C'), ...more], `A hyperbola that opens ${acrossOrUp(axis)}, with ${words}.`, window)
  const marked = [...twoDots(center, axis, a, 'navy'), ...twoDots(center, axis, c, 'teal', 'F')]
  const steep = Math.sqrt(n) / Math.sqrt(m)

  const [vertices, foci] = [twoPoints(center, axis, a2), twoPoints(center, axis, c2)]
  const parts: Part[] = [
    makePart(
      {
        id: 'a',
        label: 'Center',
        ask: 'Find the center.',
        kind: 'point',
        as: 'point',
        answer: [String(h), String(k)],
        nudge: 'The center is the point where both squares are zero. Which x and which y make that happen?',
        ruleCard: 'cn-vertex',
        reveal: [readZeros(center), `So the center is $${point(h, k)}$.`],
        wrongNote: 'Find the x and the y that make the two squares zero, and write the x first.',
      },
      [
        { id: 'geo_center_signs_flipped', answer: point(0 - h, 0 - k), witness: signsFlipped(center) },
        axis === 'y' && { id: 'cn_vertex_order', answer: point(k, h), witness: 'You wrote the numbers in the order in which the equation shows them. Here y comes first in the equation, but never in a point.' },
      ],
    ),
    makePart(
      {
        id: 'b',
        label: 'Vertices',
        ask: 'Find the two vertices.',
        kind: 'values',
        what: 'vertices',
        answer: vertices,
        hint: TWO_POINTS_HINT,
        nudge: 'Which of the two squares is positive? The curve opens in the direction of that letter.',
        ruleCard: 'cn-hyperbola-axis',
        reveal: [
          `$${tex(squareOf(axis, along))}$ is the positive square, so the hyperbola opens ${acrossOrUp(axis)}. Under it stands $a^2 = ${a2}$, so $a = ${rootTex(a2)}$.`,
          `${bothWays(along, a2)}, so the vertices are $${pointTex(vertices[0]!)}$ and $${pointTex(vertices[1]!)}$.`,
        ],
        wrongNote: 'Go from the center in the direction of the letter with the positive square, by the root of the number under it, both ways.',
        figureAfter: picture(twoDots(center, axis, a, 'navy', 'V'), 'its center C and its vertices V₁ and V₂ marked'),
      },
      [
        b2 > a2 && { id: 'cn_transverse_by_size', answer: twoTyped(center, across, b2), witness: `You let the larger number, ${b2}, choose the direction. The square above it has a minus sign.` },
        { id: 'cn_denominator_unrooted', answer: twoTyped(center, axis, a2 * a2), witness: `You moved ${a2} units from the center. That number is a², not a.` },
      ],
    ),
    makePart(
      {
        id: 'c',
        label: 'Foci',
        ask: 'Find the two foci.',
        kind: 'values',
        what: 'foci',
        answer: foci,
        hint: TWO_POINTS_HINT,
        nudge: 'The foci lie on the line through the vertices, but farther out. Find their distance c from the center first. How are a, b and c connected here?',
        ruleCard: 'cn-hyperbola-c',
        reveal: [`$c^2 = a^2 + b^2 = ${a2} + ${b2} = ${c2}$, so $c = ${rootTex(c2)}$.`, `${bothWays(along, c2)}, so the foci are $${pointTex(foci[0]!)}$ and $${pointTex(foci[1]!)}$.`],
        wrongNote: 'Find c² from the two numbers underneath, take its root, and go that far from the center on the line through the vertices, both ways.',
        figureAfter: picture(marked, 'its center C, its vertices and its foci F₁ and F₂ marked'),
      },
      [
        { id: 'cn_hyperbola_c_subtracted', answer: twoTyped(center, axis, Math.abs(a2 - b2)), witness: `You subtracted ${Math.min(a2, b2)} from ${Math.max(a2, b2)}. That is the rule for an ellipse.` },
        { id: 'cn_focus_wrong_axis', answer: twoTyped(center, across, c2), witness: 'The distance is right, but you left the line that the vertices lie on.' },
        { id: 'cn_denominator_unrooted', answer: twoTyped(center, axis, c2 * c2), witness: `You moved ${c2} units from the center. That number is c², not c.` },
      ],
    ),
    makePart(
      {
        id: 'd',
        label: 'Slope of the asymptote',
        ask: 'Two asymptotes run through the center, one rising and one falling. Find the slope of the rising one. Give the exact value.',
        kind: 'exact',
        answer: ratioOfRoots(n, m),
        nudge: 'A slope is rise over run. Which of the two distances goes up, and which one goes across?',
        ruleCard: 'cn-asymptotes',
        reveal: [`$${n}$ stands under the square of $y$ and $${m}$ under the square of $x$.`, `The slope is $\\dfrac{${sizeTex(n)}}{${sizeTex(m)}} = ${overTex(n, m)}$.`],
        wrongNote: 'Take the root of each number underneath. Put the one that goes with y on top and the one that goes with x on the bottom.',
        figureAfter: picture([dashed(center, steep), dashed(center, -steep), ...marked], 'its foci marked and its two asymptotes dashed'),
      },
      [
        { id: 'cn_asymptote_inverted', answer: ratioOfRoots(m, n), witness: 'You divided the distance across by the distance up. That is run over rise.' },
        { id: 'cn_denominator_unrooted', answer: ratioOfRoots(n * n, m * m), witness: `You divided ${n} by ${m} without taking their square roots.` },
        { id: 'cn_denominator_unrooted', answer: ratioOfRoots(m * m, n * n), witness: `You divided ${m} by ${n} without taking their square roots.` },
      ],
    ),
  ]
  const reach = Math.max(...[h, k].map(Math.abs)) + c
  return {
    title: TITLE,
    prompt: 'A hyperbola has this equation.',
    display: [`$${tex(hyperbolaText(center, axis, a2, b2))}$`],
    parts,
    calc: halvesCalc('hyperbola', center, hyperbolaHeight(h, axis, m, n), reach, 'The two branches turn around at the vertices, and far out they run beside the asymptotes.'),
    params: { h, k, a2, b2, axis, variant: root(a2).includes('√') || root(b2).includes('√') || root(c2).includes('√') ? 'radicals' : 'whole numbers' },
  }
}

// --- the draw ---------------------------------------------------------------------------------------------------

/** a² and b². The first list of each row has the larger number under the negative square, the second one under the positive one. */
const NUMBERS = {
  whole: { minus: [[9, 16], [36, 64], [25, 144]], plus: [[16, 9], [64, 36], [144, 25]] },
  // With a² = 4 and b² = 12, a² would also be c: the slip and the foci could not be told apart.
  root: { minus: [[9, 27], [16, 48], [9, 36], [4, 9], [4, 16]], plus: [[12, 4], [27, 9], [48, 16], [36, 9], [9, 4], [16, 4]] },
} as const

const upTo = (rng: Rng, most: number): number => rng.sign() * rng.int(1, most)

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { wholeMinus: 37.5, wholePlus: 37.5, rootMinus: 12.5, rootPlus: 12.5 })
  const [a2, b2] = rng.pick<readonly [number, number]>(NUMBERS[plan.startsWith('whole') ? 'whole' : 'root'][plan.endsWith('Minus') ? 'minus' : 'plus'])
  const center: Pair = rng.chance(0.2) ? [0, 0] : [upTo(rng, 6), upTo(rng, 6)]
  const slopes = [a2 / b2, b2 / a2].flatMap((v) => [v, Math.sqrt(v)])
  return printedAlready(slopes, center) ? null : hyperbolaDraft(center, rng.chance(0.5) ? 'x' : 'y', a2, b2)
}

export const HYPERBOLA: PartsTemplate = {
  id: 'cn.hyperbola',
  title: TITLE,
  description: 'Find the center, the vertices, the foci and the asymptotes of a hyperbola from its equation.',
  draw,
}
