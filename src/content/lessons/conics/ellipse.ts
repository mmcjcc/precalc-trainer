/** cn.ellipse: center, vertices, foci and eccentricity, from the standard form or from Ax² + By² = C. */
import { makePart, planOf } from '@/content/parts/build'
import { lcm, radical, signed, term, tex } from '@/content/parts/format'
import type { Part, PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { Conic } from '@/engine/plot'
import type { PlotItem } from '@/shared/plot'
import { ellipseHeight, halvesCalc } from './calc'
import { acrossOrUp, bothWays, curveItem, dot, ellipseText, extent, isSquare, otherAxis, plane, point, pointTex, readZeros, root, rootTex, signsFlipped, squareOf, twoDots, twoPoints, twoTyped, windowAround, type Axis, type Pair } from './write'

const TITLE = 'Features of an ellipse'
export const TWO_POINTS_HINT = 'Type both points with a comma between them, like (43, 47), (43, −47). You can also type (43, ±47).'

/** The ellipse with m under the square of x and n under the square of y. With `right`, it is printed as Ax² + By² = right. */
export function ellipseDraft(center: Pair, m: number, n: number, right?: number): PartsDraft {
  const [h, k] = center
  const axis: Axis = m > n ? 'x' : 'y'
  const [a2, b2] = [Math.max(m, n), Math.min(m, n)]
  const c2 = a2 - b2
  const standard = ellipseText(center, m, n)
  const front = right === undefined ? null : { x: right / m, y: right / n }
  const equation = front ? `${term(front.x, 'x^2')}${signed(front.y, 'y^2')} = ${right}` : standard
  const along = axis === 'x' ? h : k

  const conic: Conic = { kind: 'ellipse', center, a: Math.sqrt(a2), b: Math.sqrt(b2), axis }
  const window = windowAround(extent(conic))
  const curve = curveItem(conic, window)
  const shape = `An ellipse that is ${axis === 'x' ? 'wider than it is tall' : 'taller than it is wide'}`
  const picture = (more: PlotItem[], words: string): PartsFigure => plane([curve, dot(center, 'C'), ...more], `${shape}, with ${words}.`, window)
  const ends = (letter?: string): PlotItem[] => twoDots(center, axis, Math.sqrt(a2), 'navy', letter)

  const [vertices, foci] = [twoPoints(center, axis, a2), twoPoints(center, axis, c2)]
  // What stands in front of the larger of the two printed numbers, for a student who reads it as a number underneath.
  const frontSwap = front && { axis: (front.x > front.y ? 'x' : 'y') as Axis, size: Math.max(front.x, front.y) }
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
        wrongNote: 'Find the x that makes the first square zero and the y that makes the second one zero.',
      },
      [{ id: 'geo_center_signs_flipped', answer: point(0 - h, 0 - k), witness: signsFlipped(center) }],
    ),
    makePart(
      {
        id: 'b',
        label: 'Vertices',
        ask: 'Find the two vertices, the ends of the major axis.',
        kind: 'values',
        what: 'vertices',
        answer: vertices,
        hint: TWO_POINTS_HINT,
        nudge: front ? 'Divide both sides by the number on the right first, so that it becomes one. Then compare the two numbers underneath.' : 'Compare the two numbers underneath. The major axis runs in the direction of the letter that has the larger one.',
        ruleCard: 'cn-ellipse-axis',
        reveal: [
          ...(front ? [`Divide both sides by $${right}$: $${tex(standard)}$.`] : []),
          `The larger number underneath is $${a2}$, under $${tex(squareOf(axis, along))}$. So the major axis runs ${acrossOrUp(axis)}, and $a = ${rootTex(a2)}$.`,
          `${bothWays(along, a2)}, so the vertices are $${pointTex(vertices[0]!)}$ and $${pointTex(vertices[1]!)}$.`,
        ],
        wrongNote: 'Decide first which way the longer axis runs. Then go from the center by the square root of the larger number underneath, both ways.',
        figureAfter: picture(ends('V'), 'its center C and its vertices V₁ and V₂ marked'),
      },
      [
        frontSwap &&
          isSquare(frontSwap.size) && {
            id: 'cn_coefficients_as_sizes',
            answer: twoTyped(center, frontSwap.axis, frontSwap.size),
            witness: `You used ${frontSwap.size} as if it stood under ${frontSwap.axis}². In this equation it stands in front of it.`,
          },
        { id: 'cn_axis_swapped', answer: twoTyped(center, otherAxis(axis), a2), witness: `You used the larger number, but went ${acrossOrUp(otherAxis(axis))} with it. It does not stand under ${otherAxis(axis)}.` },
        { id: 'cn_axis_swapped', answer: twoTyped(center, otherAxis(axis), b2), witness: 'Those are the ends of the shorter axis. You used the smaller of the two numbers underneath.' },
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
        nudge: 'The foci lie on the major axis, inside the ellipse. Find their distance c from the center first. How are a, b and c connected here?',
        ruleCard: 'cn-ellipse-c',
        reveal: [`$c^2 = a^2 - b^2 = ${a2} - ${b2} = ${c2}$, so $c = ${rootTex(c2)}$.`, `${bothWays(along, c2)}, so the foci are $${pointTex(foci[0]!)}$ and $${pointTex(foci[1]!)}$.`],
        wrongNote: 'Find c² from the two numbers underneath, take its root, and go that far from the center along the major axis, both ways.',
        figureAfter: picture([...ends(), ...twoDots(center, axis, Math.sqrt(c2), 'teal', 'F')], 'its center C, its vertices and its foci F₁ and F₂ marked'),
      },
      [
        { id: 'cn_ellipse_c_added', answer: twoTyped(center, axis, a2 + b2), witness: `You added ${a2} and ${b2}. That puts the foci outside the ellipse.` },
        { id: 'cn_focus_wrong_axis', answer: twoTyped(center, otherAxis(axis), c2), witness: 'The distance is right, but you went along the shorter axis.' },
        { id: 'cn_denominator_unrooted', answer: twoTyped(center, axis, c2 * c2), witness: `You moved ${c2} units from the center. That number is c², not c.` },
      ],
    ),
    makePart(
      {
        id: 'd',
        label: 'Eccentricity',
        ask: 'Find the eccentricity $e$. Give the exact value.',
        kind: 'exact',
        answer: ratioOfRoots(c2, a2),
        nudge: 'The eccentricity compares two distances from the center: the one to a focus and the one to a vertex.',
        ruleCard: 'cn-eccentricity',
        reveal: [`$e = \\dfrac{c}{a} = ${overTex(c2, a2)}$.`],
        wrongNote: 'Use the distances c and a you have already found, and divide one by the other.',
      },
      [{ id: 'cn_eccentricity_inverted', answer: ratioOfRoots(a2, c2), witness: 'You divided a by c. That gives more than one, which no ellipse can have.' }],
    ),
  ]
  const reach = Math.max(...[h, k].map(Math.abs)) + Math.sqrt(a2)
  return {
    title: TITLE,
    prompt: 'An ellipse has this equation.',
    display: [`$${tex(equation)}$`],
    parts,
    calc: halvesCalc('ellipse', center, ellipseHeight(h, m, n), reach, 'The curve is as wide and as tall as the two axes you found.'),
    params: { h, k, m, n, variant: front ? 'divide first' : 'standard form' },
  }
}

/** √top/√bottom in simplest form, typed: "4/5", "√3/2", "(2√3)/3". */
export function ratioOfRoots(top: number, bottom: number): string {
  return isSquare(bottom) ? radical(1, top, Math.sqrt(bottom)) : radical(1, top * bottom, bottom)
}

/** The same as a worked line: "\frac{2\sqrt{3}}{4} = \frac{\sqrt{3}}{2}". */
export function overTex(top: number, bottom: number): string {
  const first = `\\dfrac{${tex(root(top))}}{${tex(root(bottom))}}`
  const last = tex(ratioOfRoots(top, bottom))
  // Nothing to simplify: 4/5, √5/3.
  return plainRatio(top, bottom) ? first : `${first} = ${last}`
}

function plainRatio(top: number, bottom: number): boolean {
  const [t, b] = [root(top), root(bottom)]
  return !/√/.test(b) && b !== '1' && [`${t}/${b}`, `(${t})/${b}`].includes(ratioOfRoots(top, bottom))
}

// --- the draw ---------------------------------------------------------------------------------------------------

const PAIRS = [[5, 3], [5, 4], [10, 6], [13, 5], [13, 12], [4, 2], [6, 3], [3, 2], [4, 3], [6, 4]] as const
/** Pairs whose Ax² + By² = C keeps small numbers. */
const TO_DIVIDE = PAIRS.filter(([a]) => a < 13)

const upTo = (rng: Rng, most: number): number => rng.sign() * rng.int(1, most)

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { divide: 20, origin: 10, shifted: 70 })
  const [a, b] = rng.pick(plan === 'divide' ? TO_DIVIDE : PAIRS)
  const [m, n] = rng.chance(0.5) ? [a * a, b * b] : [b * b, a * a]
  if (plan === 'divide') return ellipseDraft([0, 0], m, n, lcm(m, n))
  if (plan === 'origin') return ellipseDraft([0, 0], m, n)
  const center: Pair = [upTo(rng, 6), upTo(rng, 6)]
  return ellipseDraft(rng.chance(0.12) ? (rng.chance(0.5) ? [0, center[1]] : [center[0], 0]) : center, m, n)
}

export const ELLIPSE: PartsTemplate = {
  id: 'cn.ellipse',
  title: TITLE,
  description: 'Find the center, the vertices, the foci and the eccentricity of an ellipse from its equation.',
  draw,
}
