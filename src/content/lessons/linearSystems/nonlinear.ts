/** sy.nonlinear: a line with a circle, a line with a parabola, and a circle with a parabola. */
import { makePart, planOf } from '@/content/parts/build'
import { poly, shift, signed, sum } from '@/content/parts/format'
import type { Part, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { conicCurve } from '@/engine/plot'
import type { PlotItem, XY } from '@/shared/plot'
import { askedPart } from './asked'
import { crossingCalc } from './calc'
import { dot, parabolaItem, plane, pointText, show, times, windowAround, worked } from './write'

const PROMPT = 'Find every point where the two graphs meet.'
const REDUCED_HINT = 'Type a whole equation, like x^2 + bx + c = 0 with your own numbers. Any multiple of it is fine too.'

/** Where the roots of an equation in one letter are looked for. All of them lie between −9 and 9. */
const ROOTS: [number, number] = [-24, 24]

const listed = (points: readonly XY[]): string => points.map(pointText).join(', ')

/** The part that asks for the points. Slips in the order that settles a tie. */
function pointsPart(points: readonly XY[], reveal: string[], nudge: string, wrongNote: string, figureAfter: Part['figureAfter'], slips: (PartTrap | false)[]): Part {
  return makePart(
    {
      id: 'b',
      label: 'Points',
      ask: 'Give every point where the graphs meet.',
      kind: 'values',
      answer: points.map(pointText),
      what: 'points',
      hint: 'Type each point in parentheses, with a comma between points, like (43, −47), (47, 43).',
      nudge,
      ruleCard: 'sy-points',
      reveal,
      wrongNote,
      ...(figureAfter ? { figureAfter } : {}),
    },
    slips,
  )
}

/** The slips on the points of a line with a curve: two points, one of them perhaps at x = 0. */
function lineSlips([p, q]: readonly [XY, XY]): PartTrap[] {
  const other = p[0] === 0 ? q : q[0] === 0 ? p : null
  const one = (at: XY): PartTrap => ({ id: 'sy_one_point_only', answer: pointText(at), witness: 'That point is on both graphs, but you stopped there. Your equation has another root.' })
  return [
    ...(other ? [{ id: 'divide_by_variable', answer: pointText(other), witness: 'You divided both sides by x. That is only allowed where x is not zero, so a root got lost.' } as const] : []),
    one(p),
    one(q),
    { id: 'sy_pairs_mixed', answer: listed([[p[0], q[1]], [q[0], p[1]]]), witness: 'You found all the right numbers, but paired each x with the y that belongs to the other one.' },
  ]
}

/** "(x - 3)(x + 4) = 0", with a factor of x in front: "x(x - 4) = 0". */
function factored(lead: number, v: string, roots: readonly number[]): string {
  const [a, b] = [...roots].sort((s, t) => Number(t === 0) - Number(s === 0)) as [number, number]
  const front = lead === 1 ? '' : lead === -1 ? '-' : String(lead)
  return `${front}${a === 0 ? v : `(${shift(v, a)})`}(${shift(v, b)}) = 0`
}

const rootsLine = (lead: number, v: string, roots: readonly number[]): string => `${show(factored(lead, v, roots))}, so $${v} = ${roots[0]}$ or $${v} = ${roots[1]}$.`

/** "2(3) - 3" for y = 2x − 3 at 3. TeX. */
const lineAt = (m: number, b: number, x: number): string => `${times(m, x)}${b === 0 ? '' : ` ${b < 0 ? '-' : '+'} ${Math.abs(b)}`}`
const pairLine = (m: number, b: number, points: readonly XY[]): string =>
  `In the line: ${points.map(([x, y]) => `$x = ${x}$ gives $y = ${worked(lineAt(m, b, x), y)}$`).join(', and ')}.`

/** y = mx + b, or the same line with both letters on the left. */
const lineText = (m: number, b: number, standard: boolean): string => (standard ? (m < 0 ? `${sum([[-m, 'x'], [1, 'y']])} = ${b}` : `${sum([[m, 'x'], [-1, 'y']])} = ${-b}`) : `y = ${poly([m, b])}`)
const solveFirst = (m: number, b: number, standard: boolean): string => (standard ? `The line is ${show(`y = ${poly([m, b])}`)}. ` : '')

// --- a line and a circle ----------------------------------------------------------------------------------------

export function lineCircleDraft(r2: number, m: number, b: number, points: readonly [XY, XY], standard = false): PartsDraft {
  const [p, q] = points
  const lead = 1 + m * m
  const reduced = `${poly([lead, 2 * m * b, b * b - r2])} = 0`
  const window = windowAround([[Math.sqrt(r2), Math.sqrt(r2)], [-Math.sqrt(r2), -Math.sqrt(r2)]])
  const items: PlotItem[] = [{ kind: 'curve', pieces: conicCurve({ kind: 'circle', center: [0, 0], r: Math.sqrt(r2) }, window), color: 'navy' }, { kind: 'line', through: [0, b], slope: m, color: 'teal' }, dot(p), dot(q)]
  const both = points.flatMap(([x, y]): XY[] => (y === 0 ? [[x, y]] : [[x, y], [x, -y]]))
  return {
    title: 'Where a line meets a circle',
    prompt: PROMPT,
    display: [show(`x^2 + y^2 = ${r2}`), show(lineText(m, b, standard))],
    parts: [
      askedPart(
        {
          id: 'a',
          label: 'Equation in x',
          ask: 'Put the line into the circle, multiply out and collect the terms. Write the equation in $x$ that you get.',
          kind: 'equation',
          answer: reduced,
          vars: ['x'],
          sample: { x: ROOTS },
          hint: REDUCED_HINT,
          nudge: 'What does the line say y is? Put all of it, in parentheses, where the circle has y.',
          ruleCard: 'sy-substitution',
          reveal: [`${solveFirst(m, b, standard)}${show(`x^2 + (${poly([m, b])})^2 = ${r2}`)}`, `${show(`x^2 + ${m * m === 1 ? '' : m * m}x^2${signed(2 * m * b, 'x')} + ${b * b} = ${r2}`)}, so ${show(reduced)}.`],
          wrongNote: 'Write the square as two equal factors and multiply them out: that gives three terms. Then collect everything on one side.',
        },
        [{ id: 'power_over_sum', answer: `${poly([lead, 0, b * b])} = ${r2}`, witness: 'You squared the two terms of the line one by one. The square of a sum has a middle term too.' }],
        { collected: true },
      ),
      pointsPart(
        points,
        [rootsLine(lead, 'x', [p[0], q[0]]), pairLine(m, b, points)],
        'Factor your equation to get the values of x. Where do you put each one to get its y?',
        'Check each point in the circle and in the line. It has to fit both.',
        plane(window, items, 'A coordinate plane with a circle around the origin and a line that crosses it at two marked points.'),
        [...lineSlips(points), { id: 'sy_extra_points', answer: listed(both), witness: 'You put x back into the circle and kept both square roots. Some of those points are not on the line.' }],
      ),
    ],
    params: { r2, m, b, variant: 'line and circle' },
  }
}

interface LineCircle {
  r2: number
  m: number
  b: number
  points: [XY, XY]
}

/**
 * Every circle around the origin and slanted line with whole numbers that meet at two whole-number points. The line's
 * height at x = 0 lies inside the circle, so that squaring term by term still leads to an equation with roots: a slip that
 * looks believable is the one worth naming.
 */
const LINE_CIRCLES: readonly LineCircle[] = (() => {
  const out: LineCircle[] = []
  const all: XY[] = []
  for (let x = -9; x <= 9; x++) for (let y = -9; y <= 9; y++) if (x * x + y * y >= 5 && x * x + y * y <= 100) all.push([x, y])
  all.forEach((p, i) => {
    for (const q of all.slice(i + 1)) {
      const r2 = p[0] ** 2 + p[1] ** 2
      if (q[0] ** 2 + q[1] ** 2 !== r2 || q[0] === p[0]) continue
      const m = (q[1] - p[1]) / (q[0] - p[0])
      const b = p[1] - m * p[0]
      if (Number.isInteger(m) && m !== 0 && Math.abs(m) <= 3 && b !== 0 && b * b <= r2) out.push({ r2, m, b, points: [p, q] })
    }
  })
  return out
})()

const atZero = ({ points }: LineCircle): boolean => points.some((p) => p[0] === 0)
const ZERO_CIRCLES = LINE_CIRCLES.filter(atZero)
const OTHER_CIRCLES = LINE_CIRCLES.filter((c) => !atZero(c))

function drawLineCircle(rng: Rng, zero: boolean): PartsDraft {
  const { r2, m, b, points } = rng.pick(zero ? ZERO_CIRCLES : OTHER_CIRCLES)
  return lineCircleDraft(r2, m, b, rng.chance(0.5) ? points : [points[1], points[0]], rng.chance(0.4))
}

// --- a line and a parabola --------------------------------------------------------------------------------------

/** y = ax² + bx + c and y = mx + d. */
export function lineParabolaDraft([a, b, c]: readonly [number, number, number], m: number, d: number, points: readonly [XY, XY], standard = false): PartsDraft {
  const [p, q] = points
  const curve = poly([a, b, c])
  const line = poly([m, d])
  const reduced = (middle: number, last: number): string => `${poly([a, middle, last])} = 0`
  const vertex: XY = [-b / (2 * a), c - (b * b) / (4 * a)]
  const window = windowAround([p, q, ...(Math.abs(vertex[1]) <= 10 ? [vertex] : [])])
  const items: PlotItem[] = [parabolaItem([a, b, c], window, 'navy'), { kind: 'line', through: p, slope: m, color: 'teal' }, dot(p), dot(q)]
  return {
    title: 'Where a line meets a parabola',
    prompt: PROMPT,
    display: [show(`y = ${curve}`), show(lineText(m, d, standard))],
    parts: [
      askedPart(
        {
          id: 'a',
          label: 'Equation in x',
          ask: 'Set the two expressions for $y$ equal and collect the terms. Write the equation in $x$ that you get.',
          kind: 'equation',
          answer: reduced(b - m, c - d),
          vars: ['x'],
          sample: { x: ROOTS },
          hint: REDUCED_HINT,
          nudge: 'At a meeting point both graphs have the same y. What does that say about the two right sides?',
          ruleCard: 'sy-substitution',
          reveal: [`${solveFirst(m, d, standard)}${show(`${curve} = ${line}`)}`, show(reduced(b - m, c - d))],
          wrongNote: 'Take away the whole line from both sides: its x-term and its number. Then combine the like terms.',
        },
        [
          { id: 'term_across_sign', answer: reduced(b + m, c - d), witness: 'You moved the x-term of the line to the other side and kept its sign.' },
          d !== 0 && { id: 'term_across_sign', answer: reduced(b - m, c + d), witness: 'You moved the number at the end of the line to the other side and kept its sign.' },
        ],
        { collected: true },
      ),
      pointsPart(
        points,
        [rootsLine(a, 'x', [p[0], q[0]]), pairLine(m, d, points)],
        'Factor your equation to get the values of x. Where do you put each one to get its y?',
        'Check each point in the parabola and in the line. It has to fit both.',
        plane(window, items, 'A coordinate plane with a parabola and a line that crosses it at two marked points.'),
        lineSlips(points),
      ),
    ],
    calc: crossingCalc({ y1: curve.replace(/ /g, ''), y2: line.replace(/ /g, ''), sees: `The two crossings are ${pointText(p)} and ${pointText(q)}.`.replace(/-/g, '−') }),
    params: { a, b, c, m, d, variant: 'line and parabola' },
  }
}

function drawLineParabola(rng: Rng, zero: boolean): PartsDraft | null {
  const a = rng.pick([1, 1, 1, 1, -1, -1, 2])
  const x1 = zero ? 0 : rng.intExcept(-6, 6, [0])
  const x2 = rng.intExcept(-6, 6, [0, x1])
  const m = rng.intExcept(-4, 4, [0])
  const d = rng.int(-9, 9)
  const [b, c] = [m - a * (x1 + x2), d + a * x1 * x2]
  const points: [XY, XY] = [[x1, m * x1 + d], [x2, m * x2 + d]]
  if (Math.abs(b) > 9 || Math.abs(c) > 16 || points.some(([, y]) => Math.abs(y) > 9)) return null
  // As with the circles: a term that keeps its sign leaves an equation that still has roots.
  if ((b + m) ** 2 < 4 * a * (c - d) || (b - m) ** 2 < 4 * a * (c + d)) return null
  return lineParabolaDraft([a, b, c], m, d, points, rng.chance(0.3))
}

// --- a circle and a parabola ------------------------------------------------------------------------------------

/** x² + y² = r² and the parabola x² = ky + n, which has its vertex on the y-axis. `y1` is the higher of the two roots. */
export function circleParabolaDraft(r2: number, k: number, n: number, y1: number, form: 'y' | 'square' = 'y'): PartsDraft {
  const y2 = -k - y1
  const reduced = (last: number, middle = k): string => `${poly([1, middle, last], 'y')} = 0`
  const across = (y: number): number => Math.sqrt(k * y + n)
  const at = (x: number, y: number): XY[] => (x === 0 ? [[0, y]] : [[x, y], [-x, y]])
  const [p, q] = [across(y1), across(y2)]
  const points = [...at(p, y1), ...at(q, y2)]
  // The parabola as y = (1/k)x² − n/k.
  const curve = `${k < 0 ? '-' : ''}${Math.abs(k) === 1 ? '' : `(1/${Math.abs(k)})`}x^2${n === 0 ? '' : ` ${-n / k < 0 ? '-' : '+'} ${Math.abs(n / k)}`}`
  const square = poly([k, n], 'y')
  // The vertex is left out where it is far away: the circle and its points would shrink to a dot.
  const vertex: XY[] = Math.abs(n / k) <= 2 * Math.sqrt(r2) ? [[0, -n / k]] : []
  const window = windowAround([[Math.sqrt(r2), Math.sqrt(r2)], [-Math.sqrt(r2), -Math.sqrt(r2)], ...vertex])
  const items: PlotItem[] = [
    { kind: 'curve', pieces: conicCurve({ kind: 'circle', center: [0, 0], r: Math.sqrt(r2) }, window), color: 'navy' },
    parabolaItem([1 / k, 0, -n / k], window, 'teal'),
    ...points.map(dot),
  ]
  const root = (y: number, x: number): string => `$y = ${y}$ gives $x^2 = ${worked(`${times(k, y)}${n === 0 ? '' : ` ${n < 0 ? '-' : '+'} ${Math.abs(n)}`}`, x * x)}$, so $x = ${x === 0 ? '0' : `\\pm ${x}`}$`
  return {
    title: 'Where a parabola meets a circle',
    prompt: PROMPT,
    display: [show(`x^2 + y^2 = ${r2}`), show(form === 'y' ? `y = ${curve}` : `${sum([[1, 'x^2'], [-k, 'y']])} = ${n}`)],
    parts: [
      askedPart(
        {
          id: 'a',
          label: 'Equation in y',
          ask: 'Both equations contain an $x^2$. Use that to get rid of $x$, and collect the terms. Write the equation in $y$ that you get.',
          kind: 'equation',
          answer: reduced(n - r2),
          vars: ['y'],
          sample: { y: ROOTS },
          hint: 'Type a whole equation, like y^2 + by + c = 0 with your own numbers. Any multiple of it is fine too.',
          nudge: 'Solve the parabola for x squared. Where in the circle can you put that?',
          ruleCard: 'sy-substitution',
          reveal: [`The parabola gives ${show(`x^2 = ${square}`)}. Put that into the circle: ${show(`${square} + y^2 = ${r2}`)}.`, show(reduced(n - r2))],
          wrongNote: 'Solve the parabola for x squared once more, sign by sign. Then put it in place of the x squared in the circle.',
        },
        // As the parabola is printed, one of its terms has to change sides: the number, or the one with y.
        form === 'square'
          ? [{ id: 'term_across_sign', answer: reduced(n - r2, -k), witness: 'You moved the y-term of the parabola to the other side and kept its sign.' }]
          : [n !== 0 && { id: 'term_across_sign', answer: reduced(-n - r2), witness: 'You moved the number in the parabola to the other side and kept its sign.' }],
        { collected: true },
      ),
      pointsPart(
        points,
        [rootsLine(1, 'y', [y1, y2]), `In the parabola: ${root(y1, p)}; ${root(y2, q)}.`],
        'Factor your equation to get the values of y. Put each one back into the parabola and solve for x. How many x can one y have?',
        'Check each point in the circle and in the parabola. Then ask whether its mirror image across the y-axis fits too.',
        plane(window, items, 'A coordinate plane with a circle around the origin and a parabola. Every point where they meet is marked.'),
        [
          { id: 'dropped_pm', answer: listed(points.filter(([x]) => x >= 0)), witness: 'You kept only the positive square roots. A negative x has the same square.' },
          { id: 'sy_pairs_mixed', answer: listed([...at(p, y2), ...at(q, y1)]), witness: 'You found the right numbers, but paired each x with the y that belongs to the other one.' },
        ],
      ),
    ],
    params: { r2, k, n, y1, variant: 'circle and parabola' },
  }
}

interface CircleParabola {
  r2: number
  k: number
  n: number
  y1: number
}

const CIRCLE_PARABOLAS: readonly CircleParabola[] = (() => {
  const out: CircleParabola[] = []
  for (const k of [1, -1, 2, -2]) {
    for (let y1 = -9; y1 <= 9; y1++) {
      const y2 = -k - y1
      if (y1 <= y2 || y2 < -9) continue
      for (let p = 0; p <= 9; p++) {
        const n = p * p - k * y1
        const q = Math.sqrt(k * y2 + n)
        const r2 = p * p + y1 * y1
        if (Number.isInteger(q) && q <= 9 && r2 >= 4 && r2 <= 100 && Number.isInteger(n / k) && n - r2 !== 0) out.push({ r2, k, n, y1 })
      }
    }
  }
  return out
})()

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { circle: 30, circleZero: 5, parabola: 34, parabolaZero: 6, both: 25 })
  if (plan === 'circle' || plan === 'circleZero') return drawLineCircle(rng, plan === 'circleZero')
  if (plan === 'parabola' || plan === 'parabolaZero') return drawLineParabola(rng, plan === 'parabolaZero')
  const { r2, k, n, y1 } = rng.pick(CIRCLE_PARABOLAS)
  return circleParabolaDraft(r2, k, n, y1, rng.chance(0.5) ? 'y' : 'square')
}

export const NONLINEAR: PartsTemplate = {
  id: 'sy.nonlinear',
  title: 'Line, parabola, circle',
  description: 'Find the points where a line, a parabola and a circle meet, by substitution.',
  draw,
}
