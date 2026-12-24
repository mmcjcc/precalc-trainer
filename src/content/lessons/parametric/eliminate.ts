/** pa.eliminate: from two equations in t to one in x and y, and the x-values the curve really covers. */
import { makePart, planOf } from '@/content/parts/build'
import { poly, pretty, shift, signed, term, tex } from '@/content/parts/format'
import type { Part, PartsDraft, PartsFigure, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { graphCalc, type GraphKeys } from './calc'
import { tracedCurve } from './plane'

const TITLE = 'Eliminate the parameter'
const EVERYTHING = '(-∞, ∞)'
const read = (n: number): string => String(n).replace('-', '−')

interface EquationWork {
  /** The equations as they are printed, in KaTeX. */
  x: string
  y: string
  prompt: string
  answer: string
  nudge: string
  ruleCard: string
  reveal: string[]
  wrongNote: string
  slips: (PartTrap | false)[]
  /** The square root gives no x below zero, so her equation is only looked at to the right of it. */
  sample?: Record<string, [number, number]>
}

interface CoverWork {
  answer: string
  nudge: string
  reveal: string[]
  slips: (PartTrap | false)[]
  figure: PartsFigure
}

/** Any x at all. The equation of a line or a parabola allows that; the one of an ellipse or a circle does not even do so. */
const lost = (round: boolean): PartTrap => ({
  id: 'pa_restriction_lost',
  answer: EVERYTHING,
  witness: `You let x be any real number. ${round ? 'A cosine stays between two values, so x does too.' : 'The equation you found allows that, but the curve itself does not go that far.'}`,
})

function draftOf(first: EquationWork, second: CoverWork, calc: GraphKeys, params: PartsDraft['params']): PartsDraft {
  const equation: Part = makePart(
    {
      id: 'a',
      label: 'Equation in x and y',
      ask: 'Eliminate the parameter: write one equation in $x$ and $y$, without $t$.',
      kind: 'equation',
      vars: ['x', 'y'],
      answer: first.answer,
      nudge: first.nudge,
      ruleCard: first.ruleCard,
      reveal: first.reveal,
      wrongNote: first.wrongNote,
      ...(first.sample ? { sample: first.sample } : {}),
    },
    first.slips,
  )
  const cover: Part = makePart(
    {
      id: 'b',
      label: 'x-values',
      ask: 'Which $x$-values does the curve really cover? Give an interval.',
      kind: 'interval',
      answer: second.answer,
      nudge: second.nudge,
      ruleCard: 'pa-restriction',
      reveal: second.reveal,
      wrongNote: 'Go back to the equation for x and look at what it can give, from its smallest value to its largest.',
      figureAfter: second.figure,
    },
    [...second.slips, lost(calc.round === true)],
  )
  return { title: TITLE, prompt: first.prompt, display: [`$x = ${first.x}$`, `$y = ${first.y}$`], parts: [equation, cover], calc: graphCalc(calc), params }
}

const interval = (lo: number, hi: number): string => `[${lo}, ${hi}]`

// --- x = t + a, and a line or a parabola ----------------------------------------------------------------------

/** A number, and a power of T, for each calculator's Y= line. */
const tiSigned = (n: number): string => (n < 0 ? ` − ${-n}` : ` + ${n}`)
const tiFront = (n: number): string => (n === 1 ? '' : n === -1 ? '(−) ' : n < 0 ? `(−) ${-n} ` : `${n} `)
const nsFront = (n: number): string => (n === 1 ? '' : n === -1 ? '−' : `${read(n)}·`)
const tail = (n: number): string => (n === 0 ? '' : tiSigned(n))
const tight = (text: string): string => text.replace(/ /g, '')

/** x = t + a and y = bt² + c, or y = bt + c when `power` is 1, for t from `lo` to `hi`. */
export function polynomialDraft(a: number, b: number, c: number, power: 1 | 2, lo: number, hi: number): PartsDraft {
  const inX = (by: number): string => `(${shift('x', by)})`
  // y = b(x − a)² + c, or the line multiplied out.
  const equation = (by: number): string => (power === 2 ? `y = ${term(b, `${inX(by)}^2`)}${signed(c)}` : `y = ${poly([b, c - b * by])}`)
  const xText = shift('t', -a)
  const inBetween = `${term(b, inX(a))}${signed(c)}`
  const [left, right] = [lo + a, hi + a]
  const [x, y] = [(t: number) => t + a, (t: number) => b * t ** power + c]
  const square = power === 2
  return draftOf(
    {
      x: tex(xText),
      y: tex(square ? poly([b, 0, c], 't') : poly([b, c], 't')),
      prompt: `A curve is given by these two equations, for $${lo} \\le t \\le ${hi}$.`,
      answer: equation(a),
      nudge: 'One of the two equations is easy to solve for t. Use it to replace t in the other one.',
      ruleCard: 'pa-eliminate',
      reveal: [`$${tex(`x = ${xText}`)}$ gives $${tex(`t = ${shift('x', a)}`)}$.`, square ? `Put that in place of $t$: $${tex(equation(a))}$.` : `Put that in place of $t$: $${tex(`y = ${inBetween}`)} = ${tex(poly([b, c - a * b]))}$.`],
      wrongNote: 'Solve the equation for x to get t alone, then put all of that, in parentheses, where t stands in the other equation.',
      slips: [{ id: 'pa_solve_sign', answer: equation(-a), witness: `You solved ${pretty(`x = ${xText}`)} as ${pretty(`t = ${shift('x', -a)}`)}. Moving the number to the other side changes its sign.` }],
    },
    {
      answer: interval(left, right),
      nudge: 'The interval in the problem is for t. What does x equal at each end of it?',
      reveal: [`At $t = ${lo}$, $x = ${lo}${signed(a)} = ${left}$. At $t = ${hi}$, $x = ${hi}${signed(a)} = ${right}$.`, `In between, $x$ grows steadily, so the curve covers $[${left}, ${right}]$.`],
      slips: [{ id: 'pa_interval_of_t', answer: interval(lo, hi), witness: 'You gave the interval that belongs to t. The question asks about x.' }],
      figure: tracedCurve(x, y, [lo, hi], `A ${square ? 'curved' : 'straight'} piece of a graph with a dot at each end. Arrows show the way it is traced as t grows.`, [[left, y(lo)], [right, y(hi)]], { square: false }),
    },
    {
      x: [`T${tiSigned(a)}`, `t${tight(tiSigned(a))}`],
      y: [`${tiFront(b)}T${square ? ' x²' : ''}${tail(c)}`, `${nsFront(b)}t${square ? '²' : ''}${tight(tail(c))}`],
      from: lo < 0 ? `(−)${-lo}` : `${lo}`,
      to: `${hi}`,
      why: 'TRACE starts at one end of the curve and stops at the other. The X on the screen is the x-value there.',
    },
    { a, b, c, lo, hi, variant: square ? 'parabola' : 'line' },
  )
}

// --- x = √(t − a) and a line in t ------------------------------------------------------------------------------

/** x = √(t − a) and y = mt + k. */
export function rootDraft(a: number, m: number, k: number): PartsDraft {
  const inside = shift('t', a)
  const xText = a === 0 ? '√(t)' : `√(${inside})`
  const whole = m * a + k
  const answer = `y = ${poly([m, 0, whole])}`
  const t = a === 0 ? 'x^2' : `x^2${signed(a)}`
  const [x, y] = [(s: number) => Math.sqrt(Math.max(0, s - a)), (s: number) => m * s + k]
  return draftOf(
    {
      x: tex(xText).trim(),
      y: tex(poly([m, k], 't')),
      prompt: 'A curve is given by these two equations. Here $t$ can be any number that the square root allows.',
      answer,
      nudge: 'Get t out of the square root first. What undoes a square root?',
      ruleCard: 'pa-eliminate',
      reveal: [
        a === 0 ? '$x = \\sqrt{t}$ gives $t = x^2$.' : `$x = ${tex(xText).trim()}$ gives $${tex(`x^2 = ${inside}`)}$, so $${tex(`t = ${t}`)}$.`,
        a === 0 ? `Put that in place of $t$: $${tex(answer)}$.` : `Put that in place of $t$: $${tex(`y = ${term(m, `(${t})`)}${signed(k)}`)} = ${tex(poly([m, 0, whole]))}$.`,
      ],
      wrongNote: 'Square both sides of the equation for x, get t alone, and put that into the equation for y.',
      sample: { x: [0.3, 9] },
      slips: [{ id: 'pa_root_for_square', answer: `y = ${term(m, '√(x)')}${signed(whole)}`, witness: 'You put a square root of x where t belongs. The root stands on the t side, and it has to be undone.' }],
    },
    {
      answer: '[0, ∞)',
      nudge: 'Look at the equation for x alone. Which numbers can come out of a square root?',
      reveal: ['A square root is never negative, so $x \\ge 0$.', 'As $t$ grows, the root grows past every number, so the curve covers $[0, \\infty)$.'],
      slips: [a !== 0 && { id: 'pa_interval_of_t', answer: `[${a}, ∞)`, witness: 'Those are the values that t may take. The question asks about x.' }],
      figure: tracedCurve(x, y, [a, a + 9], 'Half of a parabola that starts at a dot on the y-axis. Arrows show the way it is traced as t grows.', [[0, y(a)]], { square: false }),
    },
    {
      x: [`2nd x² (√) T${a === 0 ? '' : tiSigned(-a)} )`, `√(t${a === 0 ? '' : tight(tiSigned(-a))})`],
      y: [`${tiFront(m)}T${tail(k)}`, `${nsFront(m)}t${tight(tail(k))}`],
      from: a < 0 ? `(−)${-a}` : `${a}`,
      to: `${a + 9}`,
      why: 'The curve starts on the y-axis and never goes to the left of it.',
    },
    { a, m, k, variant: 'square root' },
  )
}

// --- cosine and sine -------------------------------------------------------------------------------------------

const TURN = '$0 \\le t \\le 2\\pi$'
const TRIG_NOTE = 'Get cos t and sin t alone, square each of them completely, and use what their squares add up to.'
const TRIG_NUDGE = 'Solving for t is no use here. What do you know about the squares of cos t and sin t?'
/** The interval in the problem has π in it, and x does not: she copied it. */
const COPIED_TURN: PartTrap = { id: 'pa_interval_of_t', answer: '[0, 2π]', witness: 'You gave the interval that belongs to t. The question asks about x.' }
const FULL_TURN = [0, 2 * Math.PI] as const
const roundKeys = { from: '0', to: '2 2nd ^ (π)', round: true } as const

/** x = a cos t and y = b sin t. */
export function ellipseDraft(a: number, b: number): PartsDraft {
  const answer = `x^2/${a * a} + y^2/${b * b} = 1`
  const reach = Math.max(a, b) + 1
  return draftOf(
    {
      x: `${a}\\cos t`,
      y: `${b}\\sin t`,
      prompt: `A curve is given by these two equations, for ${TURN}.`,
      answer,
      nudge: TRIG_NUDGE,
      ruleCard: 'pa-trig',
      reveal: [`$\\cos t = \\dfrac{x}{${a}}$ and $\\sin t = \\dfrac{y}{${b}}$.`, `$\\cos^2 t + \\sin^2 t = 1$, so $${tex(answer)}$.`],
      wrongNote: TRIG_NOTE,
      slips: [
        { id: 'pa_radius_unsquared', answer: `x^2/${a} + y^2/${b} = 1`, witness: 'You squared the letters, but not the numbers underneath them.' },
        { id: 'pa_radii_swapped', answer: `x^2/${b * b} + y^2/${a * a} = 1`, witness: 'You put each number under the other letter.' },
      ],
    },
    {
      answer: interval(-a, a),
      nudge: 'How large can a cosine get, and how small? What does that do to x?',
      reveal: [`$\\cos t$ runs from $-1$ to $1$, so $x = ${a}\\cos t$ runs from $-${a}$ to $${a}$.`, `The curve covers $[-${a}, ${a}]$.`],
      slips: [{ id: 'pa_radii_swapped', answer: interval(-b, b), witness: 'You used the number from the equation for y. That one says how far the curve reaches up and down.' }, COPIED_TURN],
      figure: tracedCurve((t) => a * Math.cos(t), (t) => b * Math.sin(t), FULL_TURN, 'An ellipse around the origin with a dot where it starts. Arrows show the way it is traced as t grows.', [[a, 0]], { x: [-reach, reach], y: [-reach, reach] }),
    },
    { x: [`${a} COS( T )`, `${a}·cos(t)`], y: [`${b} SIN( T )`, `${b}·sin(t)`], ...roundKeys, why: 'TRACE goes once around. The first X is the largest one.' },
    { a, b, variant: 'ellipse' },
  )
}

/** x = h + r cos t and y = k + r sin t. */
export function circleDraft(h: number, k: number, r: number): PartsDraft {
  const equation = (p: number, q: number, right: number): string => `(${shift('x', p)})^2 + (${shift('y', q)})^2 = ${right}`
  return draftOf(
    {
      x: `${h} + ${r}\\cos t`,
      y: `${k} + ${r}\\sin t`,
      prompt: `A curve is given by these two equations, for ${TURN}.`,
      answer: equation(h, k, r * r),
      nudge: TRIG_NUDGE,
      ruleCard: 'pa-trig',
      reveal: [`$${tex(shift('x', h))} = ${r}\\cos t$ and $${tex(shift('y', k))} = ${r}\\sin t$.`, `Square both and add: $${tex(equation(h, k, r * r))}$, because $\\cos^2 t + \\sin^2 t = 1$.`],
      wrongNote: TRIG_NOTE,
      slips: [
        { id: 'geo_center_signs_flipped', answer: equation(-h, -k, r * r), witness: 'The signs beside x and y are the wrong way around. That circle has its center on the opposite side of the origin.' },
        { id: 'geo_radius_unsquared', answer: equation(h, k, r), witness: 'You left the radius as it is. It has to be squared like the rest.' },
      ],
    },
    {
      answer: interval(h - r, h + r),
      nudge: 'How large can a cosine get, and how small? What does that do to x?',
      reveal: [`$\\cos t$ runs from $-1$ to $1$, so $x$ runs from $${h} - ${r} = ${h - r}$ to $${h} + ${r} = ${h + r}$.`, `The curve covers $[${h - r}, ${h + r}]$.`],
      slips: [{ id: 'pa_center_ignored', answer: interval(-r, r), witness: 'You measured one radius to each side of zero. The center of this curve is somewhere else.' }, COPIED_TURN],
      figure: tracedCurve((t) => h + r * Math.cos(t), (t) => k + r * Math.sin(t), FULL_TURN, 'A circle with a dot where it starts. Arrows show the way it is traced as t grows.', [[h + r, k]], squareAround(h, k, r)),
    },
    { x: [`${h < 0 ? `(−)${-h}` : h} + ${r} COS( T )`, `${read(h)}+${r}·cos(t)`], y: [`${k < 0 ? `(−)${-k}` : k} + ${r} SIN( T )`, `${read(k)}+${r}·sin(t)`], ...roundKeys, why: 'TRACE goes once around. The first X is the largest one.' },
    { h, k, r, variant: 'circle' },
  )
}

/** A square window that holds the circle and the origin. */
function squareAround(h: number, k: number, r: number): { x: [number, number]; y: [number, number] } {
  const range = (at: number): [number, number] => [Math.min(0, at - r) - 1, Math.max(0, at + r) + 1]
  const [x, y] = [range(h), range(k)]
  const side = Math.max(x[1] - x[0], y[1] - y[0])
  const wider = ([lo, hi]: [number, number]): [number, number] => {
    const before = Math.floor((side - (hi - lo)) / 2)
    return [lo - before, lo - before + side]
  }
  return { x: wider(x), y: wider(y) }
}

// --- the draw --------------------------------------------------------------------------------------------------

const nonzero = (rng: Rng, most: number): number => rng.sign() * rng.int(1, most)

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { parabola: 24, line: 16, root: 25, ellipse: 17, circle: 18 })
  if (plan === 'parabola') return polynomialDraft(nonzero(rng, 6), nonzero(rng, 3), rng.int(-6, 6), 2, rng.int(-3, 0), rng.int(2, 4))
  if (plan === 'line') {
    const lo = rng.int(-4, 2)
    return polynomialDraft(nonzero(rng, 6), rng.sign() * rng.int(2, 6), rng.int(-6, 6), 1, lo, lo + rng.int(3, 7))
  }
  if (plan === 'root') {
    const a = rng.chance(0.4) ? 0 : nonzero(rng, 6)
    return rootDraft(a, rng.sign() * rng.int(1, 4), nonzero(rng, 6))
  }
  const [a, b] = [rng.int(2, 7), rng.int(2, 7)]
  if (plan === 'circle') return circleDraft(nonzero(rng, 6), nonzero(rng, 6), a)
  return a === b ? null : ellipseDraft(a, b)
}

export const ELIMINATE: PartsTemplate = {
  id: 'pa.eliminate',
  title: TITLE,
  description: 'Turn two equations in t into one in x and y, and say which x-values the curve covers.',
  draw,
}
