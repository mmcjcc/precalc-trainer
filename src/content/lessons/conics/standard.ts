/**
 * cn.standard: from Ax² + Cy² + Dx + Ey + F = 0 to the standard form, one number at a time. The first part names the
 * curve, so nothing before it may tell: the number of parts stays hidden, and every kind lists the same cards.
 */
import { makePart, planOf } from '@/content/parts/build'
import { frac, gcd, lcm, shift, term, tex } from '@/content/parts/format'
import type { Part, PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { Conic } from '@/engine/plot'
import type { CalcPanels } from '@/shared/types'
import { circleHeight, ellipseHeight, halvesCalc, hyperbolaHeight, parabolaCalc } from './calc'
import { curveItem, dot, extent, isSquare, otherAxis, plane, point, rootTex, signsFlipped, squareOf, windowAround, written, type Axis, type Pair } from './write'

const TITLE = 'From general form to standard form'
const PROMPT = 'This equation is in general form.'
const CARDS = ['cn-kinds', 'cn-complete', 'cn-vertex', 'cn-divide']

type Kind = 'circle' | 'ellipse' | 'hyperbola' | 'parabola'
const KINDS: readonly { id: Kind; text: string }[] = [
  { id: 'circle', text: 'Circle' },
  { id: 'ellipse', text: 'Ellipse' },
  { id: 'hyperbola', text: 'Hyperbola' },
  { id: 'parabola', text: 'Parabola' },
]

/** What x² and y² have in front of them. */
function kindPart(kind: Kind, reveal: string): Part {
  return makePart(
    {
      id: 'a',
      label: 'Kind of curve',
      ask: 'Which kind of curve does it draw?',
      kind: 'choice',
      answer: kind,
      choices: KINDS.map((c) => ({ ...c })),
      nudge: 'Look only at the squared terms. How many are there, and what stands in front of them?',
      ruleCard: 'cn-kinds',
      reveal: [reveal],
      wrongNote: 'Cover everything except the squared terms. Count them, then compare the numbers in front and their signs.',
    },
    [
      kind === 'ellipse' && { id: 'cn_equal_coefficients', answer: 'circle', witness: 'You saw two squares with the same sign and stopped there. The numbers in front of them are not equal.' },
      kind === 'hyperbola' && { id: 'cn_kind_sign_missed', answer: 'ellipse', witness: 'You passed over the minus sign in front of one of the squares.' },
    ],
  )
}

function pictureOf(conic: Conic, label: string, words: string): PartsFigure {
  const window = windowAround(extent(conic))
  return plane([curveItem(conic, window), dot(conic.kind === 'parabola' ? ('vertex' in conic ? conic.vertex : conic.focus) : conic.center, label)], words, window)
}

/** "u² − 6u" or, completed, "u² − 6u + 9". */
const group = (v: Axis, by: number, completed: boolean): string => written([[1, `${v}^2`], [-2 * by, v], ...(completed ? [[by * by, ''] as const] : [])])
const inFront = (n: number): string => (Math.abs(n) === 1 ? '' : String(Math.abs(n)))

/**
 * p(first letter)² + q(other letter)² with this center and `right` on the right side once both squares are completed.
 * p is positive, q is negative for a hyperbola, and equal numbers make a circle.
 */
export function twoSquaresDraft(center: Pair, first: Axis, p: number, q: number, right: number): PartsDraft {
  const second = otherAxis(first)
  const [u, w] = first === 'x' ? [center[0], center[1]] : [center[1], center[0]]
  const constant = p * u * u + q * w * w - right
  const kind: Kind = q < 0 ? 'hyperbola' : p === q ? 'circle' : 'ellipse'
  const equation = `${written([[p, `${first}^2`], [q, `${second}^2`], [-2 * p * u, first], [-2 * q * w, second], [constant, '']])} = 0`
  const [sizeFirst, sizeSecond] = [Math.abs(right / p), Math.abs(right / q)]
  const [m, n] = first === 'x' ? [sizeFirst, sizeSecond] : [sizeSecond, sizeFirst]
  const [A, C] = first === 'x' ? [p, Math.abs(q)] : [Math.abs(q), p]

  const line = (left: (v: Axis, by: number) => string): string => `${inFront(p)}${left(first, u)} ${q < 0 ? '-' : '+'} ${inFront(q)}${left(second, w)}`
  const grouped = (completed: boolean): string => line((v, by) => `(${group(v, by, completed)})`)
  const boxes = line((v) => `(${v} - \\square)^2`)
  const added = (coefficient: number, square: number): string => ` ${coefficient < 0 ? '-' : '+'} ${Math.abs(coefficient) === 1 ? '' : `${Math.abs(coefficient)} \\cdot `}${square}`

  /** One squared term over the right side, and what it becomes: a minus divided by a minus is a plus. */
  const divided = (v: Axis): string => {
    const [front, by, size] = [v === first ? p : q, v === 'x' ? center[0] : center[1], v === 'x' ? m : n]
    return `\\dfrac{${term(front, squareOf(v, by))}}{${right}} = ${front * right < 0 ? '-' : ''}\\dfrac{${squareOf(v, by)}}{${size}}`
  }

  const conic: Conic =
    kind === 'circle'
      ? { kind, center, r: Math.sqrt(sizeFirst) }
      : kind === 'ellipse'
        ? { kind, center, a: Math.sqrt(Math.max(m, n)), b: Math.sqrt(Math.min(m, n)), axis: m > n ? 'x' : 'y' }
        : { kind, center, a: Math.sqrt(right > 0 ? sizeFirst : sizeSecond), b: Math.sqrt(right > 0 ? sizeSecond : sizeFirst), axis: right > 0 ? first : second }
  const picture = pictureOf(conic, 'C', `${kind === 'ellipse' ? 'An' : 'A'} ${kind} with its center C marked.`)

  const parts: Part[] = [
    kindPart(
      kind,
      kind === 'circle'
        ? `The same number, $${p}$, stands in front of $x^2$ and $y^2$. That makes a circle.`
        : kind === 'ellipse'
          ? `$${A}$ and $${C}$ have the same sign but are not equal. That makes an ellipse.`
          : `One square is positive and the other one is negative. That makes a hyperbola.`,
    ),
    makePart(
      {
        id: 'b',
        label: 'Right side',
        ask: `Complete both squares, and do not divide yet. Which number ends up on the right? $${boxes} = \\;?$`,
        kind: 'exact',
        answer: String(right),
        nudge: 'Move the plain number to the right. Then every number you add on the left has to be added on the right too, with whatever stands in front of its brackets.',
        ruleCard: 'cn-complete',
        reveal: [`Group the terms and move the plain number: $${grouped(false)} = ${-constant}$.`, `Complete both squares: $${grouped(true)} = ${-constant}${added(p, u * u)}${added(q, w * w)} = ${right}$.`],
        wrongNote: 'Take it in steps: move the plain number across, complete each square inside its brackets, and work out how much each group has really gained.',
      },
      [
        q < 0 && { id: 'cn_negative_group_added', answer: String(-constant + p * u * u - q * w * w), witness: `You added both amounts on the right. The ${second}-group has a minus sign in front, so on the left you took something away.` },
        { id: 'poly_cs_constant_not_scaled', answer: String(-constant + u * u + w * w), witness: `You added ${u * u} and ${w * w} on the right. Inside the brackets those numbers are multiplied by what stands in front, so the right side needs the multiplied amounts.` },
        { id: 'poly_cs_unbalanced', answer: String(-constant), given: true, witness: 'You completed the squares on the left and left the right side alone. In an equation, what you add on one side goes on the other side too.' },
      ],
    ),
    makePart(
      {
        id: 'c',
        label: 'Center',
        ask: 'What is the center?',
        kind: 'point',
        as: 'point',
        answer: [String(center[0]), String(center[1])],
        nudge: 'Write each completed group as a squared bracket. Where is each bracket zero?',
        ruleCard: 'cn-vertex',
        reveal: [`$${group(first, u, true)} = ${squareOf(first, u)}$ and $${group(second, w, true)} = ${squareOf(second, w)}$.`, `The brackets are zero at $x = ${center[0]}$ and $y = ${center[1]}$, so the center is $${point(...center)}$.`],
        wrongNote: 'Half of the number beside each letter goes into its bracket. Then find the x and the y that make the brackets zero, and write the x first.',
      },
      [
        { id: 'geo_center_signs_flipped', answer: point(-center[0], -center[1]), witness: signsFlipped(center) },
        first === 'y' && { id: 'cn_vertex_order', answer: point(center[1], center[0]), witness: 'You wrote the numbers in the order in which the equation shows them. Here y comes first in the equation, but never in a point.' },
      ],
    ),
    kind === 'circle'
      ? makePart(
          {
            id: 'd',
            label: 'Radius',
            ask: 'What is the radius?',
            kind: 'exact',
            answer: String(Math.sqrt(sizeFirst)),
            nudge: 'Once nothing stands in front of the squares, the right side is the radius squared.',
            ruleCard: 'cn-divide',
            reveal: [...(p === 1 ? [] : [`Divide both sides by $${p}$: the right side becomes $${right} \\div ${p} = ${sizeFirst}$.`]), `$r^2 = ${sizeFirst}$, so $r = ${rootTex(sizeFirst)}$.`],
            wrongNote: 'Make sure nothing stands in front of the squared brackets. Then the right side is the radius times itself.',
            figureAfter: picture,
          },
          [
            {
              id: 'geo_radius_unsquared',
              answer: String(sizeFirst),
              witness: p === 1 ? 'You gave the right side itself. In the equation of a circle the radius is squared there.' : 'You divided by the number in front, but what you gave is still the radius squared.',
            },
            p !== 1 && { id: 'cn_front_not_divided', answer: String(right), witness: `You gave the right side as it was while ${p} still stood in front of the squares.` },
            p !== 1 && isSquare(right) && { id: 'cn_front_not_divided', answer: String(Math.sqrt(right)), witness: `You took the root while ${p} still stood in front of the squares.` },
          ],
        )
      : makePart(
          {
            id: 'd',
            label: 'Numbers underneath',
            ask: 'Now divide both sides by the number on the right, so that the right side becomes one. Which numbers stand under the squares? Give both as positive numbers.',
            kind: 'boxes',
            layout: 'row',
            boxes: [
              { id: 'x', label: 'the x-part' },
              { id: 'y', label: 'the y-part' },
            ],
            answer: `${m}; ${n}`,
            nudge: 'Divide each term by the right side. What is left under a square when the number in front of it is cancelled?',
            ruleCard: 'cn-divide',
            reveal: [
              ...(right > 0
                ? [`The x-part: $${right} \\div ${A} = ${m}$. The y-part: $${right} \\div ${C} = ${n}$.`]
                : [`Dividing by $${right}$ turns both signs around, so the square of $${second}$ becomes the positive one.`, `The x-part: $${divided('x')}$. The y-part: $${divided('y')}$.`]),
              `The standard form is $${tex(standardText(center, first, sizeFirst, sizeSecond, q, right))}$.`,
            ],
            wrongNote: 'For each square, divide the right side by the number in front of that square. A minus sign goes in front of the fraction, not into the box.',
            figureAfter: picture,
          },
          [
            { id: 'cn_coefficients_as_sizes', answer: `${A}; ${C}`, witness: `You copied ${A} and ${C}. Those numbers stand in front of the squares, not under them.` },
            isSquare(m) && isSquare(n) && { id: 'cn_a_not_squared', answer: `${Math.sqrt(m)}; ${Math.sqrt(n)}`, witness: 'You gave the square roots. The question asks for the numbers that stand in the equation.' },
          ],
        ),
  ]
  const reach = Math.max(...center.map(Math.abs)) + Math.sqrt(kind === 'hyperbola' ? m + n : Math.max(m, n))
  return { title: TITLE, prompt: PROMPT, display: [`$${tex(equation)}$`], parts, cards: CARDS, countAfter: 'a', calc: calcOf(kind, center, m, n, conic, reach), params: { h: center[0], k: center[1], first, p, q, right, variant: kind } }
}

/** The finished equation with one on the right and the positive square first. */
function standardText([h, k]: Pair, first: Axis, sizeFirst: number, sizeSecond: number, q: number, right: number): string {
  const second = otherAxis(first)
  const piece = (v: Axis, size: number): string => `${squareOf(v, v === 'x' ? h : k)}/${size}`
  const [a, b] = [piece(first, sizeFirst), piece(second, sizeSecond)]
  if (q > 0) return `${a} + ${b} = 1`
  return right > 0 ? `${a} - ${b} = 1` : `${b} - ${a} = 1`
}

function calcOf(kind: Exclude<Kind, 'parabola'>, center: Pair, m: number, n: number, conic: Conic, reach: number): CalcPanels {
  const height = conic.kind === 'hyperbola' ? hyperbolaHeight(center[0], conic.axis, m, n) : kind === 'circle' ? circleHeight(center[0], m) : ellipseHeight(center[0], m, n)
  return halvesCalc(kind, center, height, reach, 'The curve is the same on both sides of its center. Check that its middle is where you said.')
}

/** One squared letter: the parabola with this vertex and 4p = f, with `front` before the square. */
export function oneSquareDraft(vertex: Pair, axis: Axis, f: number, front: number): PartsDraft {
  const squared = otherAxis(axis)
  const [s, o] = axis === 'y' ? [vertex[0], vertex[1]] : [vertex[1], vertex[0]]
  /** The plain number once nothing stands in front of the square. */
  const plain = s * s + f * o
  const general = (by: number): string => `${written([[by, `${squared}^2`], [-2 * by * s, squared], [-by * f, axis], [by * plain, '']])} = 0`
  const at = (along: string): string => (axis === 'y' ? point(s, along) : point(along, s))
  const rightSide = written([[f, axis], [-f * o, '']])
  const conic: Conic = { kind: 'parabola', vertex, p: f / 4, axis }

  const parts: Part[] = [
    kindPart('parabola', `Only $${squared}$ is squared. That makes a parabola.`),
    makePart(
      {
        id: 'b',
        label: 'Vertex',
        ask: 'Complete the square. What is the vertex?',
        kind: 'point',
        as: 'point',
        answer: [String(vertex[0]), String(vertex[1])],
        nudge: 'Keep the terms with the squared letter on the left and move the others to the right. What you add on the left goes on the right too.',
        ruleCard: 'cn-complete',
        reveal: [
          ...(front === 1 ? [] : [`Divide both sides by $${front}$: $${tex(general(1))}$.`]),
          `Half of $${-2 * s}$ is $${-s}$, and its square is $${s * s}$: $${tex(squareOf(squared, s))} = ${written([[f, axis], [-plain, '']])} + ${s * s} = ${rightSide}$.`,
          `The left side is zero at $${squared} = ${s}$ and the right side at $${axis} = ${o}$, so the vertex is $${point(...vertex)}$.`,
        ],
        wrongNote: 'Complete the square for the squared letter, and add the same number on the right. Then find where each side is zero, and write the x first.',
      },
      [
        { id: 'geo_center_signs_flipped', answer: point(-vertex[0], -vertex[1]), witness: signsFlipped(vertex) },
        axis === 'x' && { id: 'cn_vertex_order', answer: point(vertex[1], vertex[0]), witness: 'You wrote the y-coordinate first. The squared letter comes first in the equation, but in a point x does.' },
        { id: 'poly_cs_unbalanced', answer: at(frac(plain, f)), witness: `You completed the square on the left, but the right side did not get the same ${s * s}. In an equation, what you add on one side goes on the other side too.` },
        front !== 1 && { id: 'poly_cs_constant_not_scaled', answer: at(frac(front * plain - s * s, front * f)), witness: `You added ${s * s} on the right. On the left it stands inside brackets with ${front} in front, so it counts ${front === 2 ? 'twice' : `${front} times`}.` },
      ],
    ),
    makePart(
      {
        id: 'c',
        label: 'Number in front',
        ask: `Write the equation as $(${squared} - ${squared === 'x' ? 'h' : 'k'})^2 = \\square\\,(${axis} - ${axis === 'x' ? 'h' : 'k'})$. Which number goes in the box?`,
        kind: 'exact',
        answer: String(f),
        nudge: 'The square stands alone on the left. On the right, take the number beside the letter out of both terms.',
        ruleCard: 'cn-divide',
        reveal: [`$${rightSide} = ${tex(`${f}(${shift(axis, o)})`)}$, so the number in the box is $${f}$.`],
        wrongNote: 'Get the square alone on the left, with nothing in front of it. Then see what stands beside the other letter on the right.',
        figureAfter: pictureOf(conic, 'V', 'A parabola with its vertex V marked.'),
      },
      [
        { id: 'term_across_sign', answer: String(-f), witness: `You moved the ${axis}-term to the other side but kept its sign.` },
        front !== 1 && { id: 'cn_front_not_divided', answer: String(front * f), witness: `You read the number off while ${front} still stood in front of the square.` },
      ],
    ),
  ]
  return { title: TITLE, prompt: PROMPT, display: [`$${tex(general(front))}$`], parts, cards: CARDS, countAfter: 'a', calc: parabolaCalc(vertex, axis, f), params: { h: vertex[0], k: vertex[1], axis, f, front, variant: 'parabola' } }
}

// --- the draw ---------------------------------------------------------------------------------------------------

const SQUARES = [1, 4, 9, 16, 25] as const
const nonzero = (rng: Rng, most: number): number => rng.sign() * rng.int(1, most)
const small = (terms: readonly number[]): boolean => terms.every((t) => Math.abs(t) <= 200)

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { circle: 20, ellipse: 30, hyperbola: 30, parabola: 20 })
  const center: Pair = [nonzero(rng, 5), nonzero(rng, 5)]
  if (plan === 'parabola') {
    const f = rng.sign() * (rng.chance(0.8) ? rng.pick([4, 8, 12, 16]) : rng.pick([2, 6, 10]))
    return oneSquareDraft(center, rng.chance(0.5) ? 'x' : 'y', f, rng.chance(0.7) ? 1 : rng.int(2, 3))
  }
  if (plan === 'circle') {
    const front = rng.chance(0.65) ? 1 : rng.int(2, 5)
    const r = rng.int(2, 9)
    const constant = front * (center[0] ** 2 + center[1] ** 2 - r * r)
    return constant !== 0 && small([constant]) ? twoSquaresDraft(center, 'x', front, front, front * r * r) : null
  }
  // Numbers are drawn until the general form is short enough to read.
  for (let tries = 0; tries < 60; tries++) {
    const [p, q] = [rng.pick(SQUARES), rng.pick(SQUARES)]
    if (gcd(p, q) !== 1 || p === q) continue
    const times = rng.chance(0.15) ? rng.int(2, 3) : 1
    const right = lcm(p, q) * rng.int(1, 9)
    if (right / Math.min(p, q) > 64) continue
    const [u, w] = [nonzero(rng, 5), nonzero(rng, 5)]
    const minus = plan === 'hyperbola' ? -1 : 1
    const sign = plan === 'hyperbola' && rng.chance(0.3) ? -1 : 1
    const constant = times * (p * u * u + minus * q * w * w - sign * right)
    if (constant === 0 || !small([constant, 2 * times * p * u, 2 * times * q * w])) continue
    // A hyperbola may have the square of y in front.
    const first: Axis = plan === 'hyperbola' && rng.chance(0.5) ? 'y' : 'x'
    return twoSquaresDraft(first === 'x' ? [u, w] : [w, u], first, times * p, times * minus * q, times * sign * right)
  }
  return null
}

export const STANDARD: PartsTemplate = {
  id: 'cn.standard',
  title: 'From general form',
  description: 'Name the curve, complete the squares, and read its center and its sizes from the standard form.',
  draw,
}
