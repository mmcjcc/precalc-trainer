/** po.equation: circles and lines, from polar to rectangular form and back. */
import { makePart, planOf } from '@/content/parts/build'
import { gcd, inBrackets, signed, sum, term, tex } from '@/content/parts/format'
import type { Part, PartsDraft, PartsFigure, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { CalcPanels } from '@/shared/types'
import { polarGraphCalc } from './calc'
import { circlePicture, linePicture, otherFn, type Fn } from './write'

const TITLE = 'Polar and rectangular equations'

/** cos θ goes with x and sin θ with y. */
const letterOf = (fn: Fn): 'x' | 'y' => (fn === 'cos' ? 'x' : 'y')
/** What one over cos θ and one over sin θ are called. */
const overOf = (fn: Fn): 'sec' | 'csc' => (fn === 'cos' ? 'sec' : 'csc')
const wordOf = { cos: 'cosine', sin: 'sine' } as const

const ti = (n: number): string => (n < 0 ? `(−) ${-n}` : `${n}`)
const ns = (n: number): string => String(n).replace('-', '−')

const CHECK = 'Stop at a few points and compare: x and y on the screen fit the rectangular equation.'

interface Written {
  answer: string
  reveal: string[]
  slips: (PartTrap | false)[]
  figure?: PartsFigure
}

/** The way in: a circle through the pole needs an r on both sides, a line and a circle around the pole do not. */
type WayIn = Pick<Part, 'nudge' | 'ruleCard' | 'wrongNote'>

const THROUGH_POLE: WayIn = {
  nudge: 'Which combinations of r and θ can you trade for x, for y and for the sum of their squares? You may have to multiply by r first.',
  ruleCard: 'po-equation',
  wrongNote: 'Look for r cos θ, r sin θ and r² in the equation. Those are the pieces that turn into x and y.',
}

const AROUND_POLE: WayIn = {
  nudge: 'What do you have to do to r before you can trade it for x² + y²?',
  ruleCard: 'po-equation',
  wrongNote: 'The piece that you can trade for x and y is r², not r itself. Whatever you do to r, do it to the other side as well.',
}

const STRAIGHT: WayIn = {
  nudge: 'What is a secant or a cosecant one over? Clear that fraction first.',
  ruleCard: 'po-line',
  wrongNote: 'Write the secant or the cosecant as one over another function and clear the fraction. Then look for a piece that is x or y.',
}

function toRectangular({ answer, reveal, slips, figure }: Written, wayIn: WayIn): Part {
  return makePart(
    {
      id: 'a',
      label: 'Rectangular equation',
      ask: 'Write it as an equation in $x$ and $y$.',
      kind: 'equation',
      vars: ['x', 'y'],
      answer,
      reveal,
      ...wayIn,
      ...(figure ? { figureAfter: figure } : {}),
    },
    slips,
  )
}

function toPolar({ answer, reveal, slips, figure }: Written): Part {
  return makePart(
    {
      id: 'a',
      label: 'Polar equation',
      ask: 'Write it as a polar equation, solved for $r$: $r = \\ldots$',
      kind: 'expression',
      vars: ['θ'],
      answer,
      hint: 'Type what r equals, a formula in θ. You can type θ as the word theta.',
      nudge: 'Put polar expressions in place of x and y. Then get r alone on one side.',
      ruleCard: 'po-equation',
      reveal,
      wrongNote: 'Replace x by r cos θ and y by r sin θ, wherever they stand, and then solve for r.',
      ...(figure ? { figureAfter: figure } : {}),
    },
    slips,
  )
}

const SWAPPED = 'You matched the sine with x and the cosine with y. They go the other way around.'
/** For a line written with sec or csc: she may also have matched x and y well, and taken csc for one over cos. */
const OTHER_LINE = 'That is the other kind of line: an upright one and a level one are easy to mix up here. Check which function goes with which letter, and check what sec θ is one over and what csc θ is one over.'

const draftOf = (prompt: string, parts: Part[], calc: CalcPanels, params: PartsDraft['params'], cards: string[] = []): PartsDraft => ({ title: TITLE, prompt, parts, cards, calc, params })

// --- circles through the pole --------------------------------------------------------------------------------------

const circleCalc = (a: number, fn: Fn): CalcPanels => polarGraphCalc([`${ti(a)} ${fn.toUpperCase()}( θ )`, `${ns(a)}·${fn}(θ)`], CHECK)

/** The circle r = a cos θ or r = a sin θ, true to size. */
function circleAt(a: number, fn: Fn, words: string): PartsFigure {
  return circlePicture(fn === 'cos' ? [a / 2, 0] : [0, a / 2], Math.abs(a / 2), words)
}

/** r = a cos θ or r = a sin θ is given: the equation, the radius, the center. `a` is even. */
export function circleToRectangularDraft(a: number, fn: Fn): PartsDraft {
  const [letter, other] = [letterOf(fn), letterOf(otherFn(fn))]
  const half = a / 2
  const center = (v: Fn): [string, string] => (v === 'cos' ? [`${half}`, '0'] : ['0', `${half}`])
  const asLetter = `You put ${letter} in place of ${fn} θ alone. The ${wordOf[fn]} is not ${letter} itself; r takes part in it.`
  const squared = `(${letter}${signed(-half)})^2 + ${other}^2`
  return draftOf(
    `A polar equation is $r = ${a}\\${fn}\\theta$.`,
    [
      toRectangular({
        answer: `x^2 + y^2 = ${a}${letter}`,
        reveal: [`Multiply both sides by $r$: $r^2 = ${a}r\\${fn}\\theta$.`, `$r^2$ is $x^2 + y^2$ and $r\\${fn}\\theta$ is $${letter}$, so $x^2 + y^2 = ${a}${letter}$.`],
        slips: [
          { id: 'po_xy_swapped', answer: `x^2 + y^2 = ${a}${other}`, witness: SWAPPED },
          { id: 'po_cos_as_x', answer: `x^2 + y^2 = ${a * a}${letter}^2`, witness: asLetter },
          // The same, before she squares both sides.
          { id: 'po_cos_as_x', answer: `√(x^2 + y^2) = ${a}${letter}`, witness: asLetter },
        ],
      }, THROUGH_POLE),
      makePart(
        {
          id: 'b',
          label: 'Radius',
          ask: 'The graph is a circle through the pole. Find its radius.',
          kind: 'exact',
          answer: `${Math.abs(half)}`,
          nudge: 'How far from the pole does the curve get, and what part of the circle is that distance?',
          ruleCard: 'po-circle',
          reveal: [`The circle starts at the pole and gets $${Math.abs(a)}$ away from it, when $\\${fn}\\theta$ is $1$ or $-1$. That is the diameter.`, `Half of $${Math.abs(a)}$ is $${Math.abs(half)}$.`],
          wrongNote: 'Find the point of the circle that is farthest from the pole, and think about what joins it to the pole.',
        },
        [{ id: 'geo_diameter_for_radius', answer: `${Math.abs(a)}`, given: true, witness: 'That is how far the circle reaches from the pole. It goes all the way across the circle.' }],
      ),
      makePart(
        {
          id: 'c',
          label: 'Center',
          ask: 'Find the center in rectangular coordinates $(x, y)$.',
          kind: 'point',
          as: 'point',
          answer: center(fn),
          nudge: 'Complete the square in your rectangular equation, or go one radius from the pole along the right axis.',
          ruleCard: 'po-circle',
          reveal: [`Complete the square: $${tex(`${letter}^2${signed(-a, letter)} + ${half * half} + ${other}^2`)} = ${half * half}$, so $${tex(squared)} = ${half * half}$.`, `The center is $(${center(fn).join(', ')})$.`],
          wrongNote: 'Check which axis the circle lies on, and to which side of the pole.',
          figureAfter: circleAt(a, fn, 'A coordinate plane with a circle through the origin. Its center is marked C.'),
        },
        [{ id: 'po_xy_swapped', answer: `(${center(otherFn(fn)).join(', ')})`, witness: `You put the center on the other axis. The ${wordOf[fn]} goes with ${letter}.` }],
      ),
    ],
    circleCalc(a, fn),
    { a, fn, variant: 'circle to rectangular' },
  )
}

/** x² + y² = ax or x² + y² = ay is given. */
export function circleToPolarDraft(a: number, fn: Fn): PartsDraft {
  const letter = letterOf(fn)
  return draftOf(
    `A circle has the equation $x^2 + y^2 = ${a}${letter}$.`,
    [
      toPolar({
        answer: `r = ${a}${fn}(θ)`,
        reveal: [`$x^2 + y^2$ is $r^2$ and $${letter}$ is $r\\${fn}\\theta$, so $r^2 = ${a}r\\${fn}\\theta$.`, `Divide both sides by $r$: $r = ${a}\\${fn}\\theta$.`],
        slips: [{ id: 'po_xy_swapped', answer: `r = ${a}${otherFn(fn)}(θ)`, witness: SWAPPED }],
        figure: circleAt(a, fn, 'A coordinate plane with a circle through the origin. Its center is marked C.'),
      }),
    ],
    circleCalc(a, fn),
    { a, fn, variant: 'circle to polar' },
    ['po-circle'],
  )
}

/** r = a is given, a circle around the pole. */
export function aroundPoleDraft(a: number): PartsDraft {
  return draftOf(
    `A polar equation is $r = ${a}$.`,
    [
      toRectangular({
        answer: `x^2 + y^2 = ${a * a}`,
        reveal: [`Square both sides: $r^2 = ${a}^2 = ${a * a}$.`, `$r^2$ is $x^2 + y^2$, so $x^2 + y^2 = ${a * a}$.`],
        slips: [{ id: 'geo_radius_unsquared', answer: `x^2 + y^2 = ${a}`, witness: 'You turned r into x² + y². Those two squares add up to r², so the number has to be squared too.' }],
        figure: circlePicture([0, 0], a, 'A coordinate plane with a circle around the origin. Its center is marked C.'),
      }, AROUND_POLE),
    ],
    polarGraphCalc([`${a}`, `${a}`], CHECK),
    { a, variant: 'circle around the pole' },
  )
}

// --- lines ---------------------------------------------------------------------------------------------------------

const lineAt = (c: number, fn: Fn): PartsFigure => linePicture(fn === 'cos' ? 1 : 0, fn === 'cos' ? 0 : 1, c, `A coordinate plane with a ${fn === 'cos' ? 'vertical' : 'horizontal'} line.`)
const straightCalc = (c: number, fn: Fn): CalcPanels => polarGraphCalc([`${ti(c)} ÷ ${fn.toUpperCase()}( θ )`, `${ns(c)}/${fn}(θ)`], CHECK)

/** x = c (with the cosine) or y = c (with the sine) is given. */
export function lineToPolarDraft(c: number, fn: Fn): PartsDraft {
  const letter = letterOf(fn)
  const over = overOf(fn)
  return draftOf(
    `A line has the equation $${letter} = ${c}$.`,
    [
      toPolar({
        answer: `r = ${c}${over}(θ)`,
        reveal: [`$${letter}$ is $r\\${fn}\\theta$, so $r\\${fn}\\theta = ${c}$.`, `Divide by $\\${fn}\\theta$: $r = \\dfrac{${c}}{\\${fn}\\theta} = ${c}\\${over}\\theta$.`],
        slips: [
          { id: 'po_xy_swapped', answer: `r = ${c}${overOf(otherFn(fn))}(θ)`, witness: OTHER_LINE },
          { id: 'po_line_multiplied', answer: `r = ${c}${fn}(θ)`, witness: `You multiplied by the ${wordOf[fn]}. It stands beside r, so getting r alone takes a division.` },
        ],
        figure: lineAt(c, fn),
      }),
    ],
    straightCalc(c, fn),
    { c, fn, variant: 'line to polar' },
    ['po-line'],
  )
}

/** r = c sec θ or r = c csc θ is given. */
export function lineToRectangularDraft(c: number, fn: Fn): PartsDraft {
  const over = overOf(fn)
  return draftOf(
    `A polar equation is $r = ${c}\\${over}\\theta$.`,
    [
      toRectangular({
        answer: `${letterOf(fn)} = ${c}`,
        reveal: [`$\\${over}\\theta$ is one over $\\${fn}\\theta$, so $r = \\dfrac{${c}}{\\${fn}\\theta}$.`, `Multiply by $\\${fn}\\theta$: $r\\${fn}\\theta = ${c}$, and that is $${letterOf(fn)} = ${c}$.`],
        slips: [{ id: 'po_xy_swapped', answer: `${letterOf(otherFn(fn))} = ${c}`, witness: OTHER_LINE }],
        figure: lineAt(c, fn),
      }, STRAIGHT),
    ],
    straightCalc(c, fn),
    { c, fn, variant: 'line to rectangular' },
    ['po-equation'],
  )
}

/** The slanted line ax + by = c is given. */
export function slantedDraft(a: number, b: number, c: number): PartsDraft {
  const under = (p: number, q: number): string => sum([[p, 'cos(θ)'], [q, 'sin(θ)']])
  const answer = `r = ${c}/(${under(a, b)})`
  const underTex = tex(under(a, b))
  // The denominator as it is keyed, with a true minus sign for a negative first number.
  const keyed = (times: string, minus: (n: number) => string, call: (fn: Fn) => string): string =>
    `${Math.abs(a) === 1 ? (a < 0 ? minus(1).replace('1', '') : '') : `${minus(a)}${times}`}${call('cos')} ${b < 0 ? '−' : '+'} ${Math.abs(b) === 1 ? '' : `${Math.abs(b)}${times}`}${call('sin')}`
  return draftOf(
    `A line has the equation $${tex(`${sum([[a, 'x'], [b, 'y']])} = ${c}`)}$.`,
    [
      toPolar({
        answer,
        reveal: [`Put $r\\cos\\theta$ in place of $x$ and $r\\sin\\theta$ in place of $y$: $${tex(`${term(a, 'r')}`)}\\cos\\theta ${b < 0 ? '-' : '+'} ${tex(term(Math.abs(b), 'r'))}\\sin\\theta = ${c}$.`, `Take $r$ out: $r\\left(${underTex}\\right) = ${c}$. Divide by the expression in parentheses: $${tex(answer)}$.`],
        slips: [
          { id: 'po_xy_swapped', answer: `r = ${c}/(${sum([[a, 'sin(θ)'], [b, 'cos(θ)']])})`, witness: SWAPPED },
          { id: 'po_line_multiplied', answer: `r = ${inBrackets(c)}(${under(a, b)})`, witness: 'You multiplied by the expression in parentheses. It stands beside r, so getting r alone takes a division.' },
        ],
        figure: linePicture(a, b, c, 'A coordinate plane with a slanted line.'),
      }),
    ],
    polarGraphCalc([`${ti(c)} ÷ ( ${keyed(' ', ti, (fn) => `${fn.toUpperCase()}( θ )`)} )`, `${ns(c)}/(${keyed('·', ns, (fn) => `${fn}(θ)`)})`], CHECK),
    { a, b, c, variant: 'slanted line' },
    ['po-line'],
  )
}

// --- the draw --------------------------------------------------------------------------------------------------------

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { circle: 30, back: 20, lineIn: 13, lineOut: 12, slanted: 15, pole: 10 })
  const fn: Fn = rng.chance(0.5) ? 'cos' : 'sin'
  if (plan === 'circle') return circleToRectangularDraft(rng.sign() * 2 * rng.int(1, 6), fn)
  if (plan === 'back') return circleToPolarDraft(rng.sign() * 2 * rng.int(1, 6), fn)
  if (plan === 'pole') return aroundPoleDraft(rng.int(2, 12))
  if (plan === 'slanted') {
    const [a, b, c] = [rng.int(1, 5), rng.sign() * rng.int(1, 5), rng.sign() * rng.int(1, 12)]
    // In lowest terms, so that the answer has one natural form.
    return gcd(gcd(a, b), c) === 1 ? slantedDraft(a, b, c) : null
  }
  const c = rng.sign() * rng.int(2, 12)
  return plan === 'lineIn' ? lineToRectangularDraft(c, fn) : lineToPolarDraft(c, fn)
}

export const EQUATION: PartsTemplate = {
  id: 'po.equation',
  title: TITLE,
  description: 'Trade r and θ for x and y, or x and y for r and θ, in the equations of circles and lines.',
  draw,
}
