/** tm.identity: equations that need an identity before they can be factored, solved on one full turn. */
import { makePart, planOf } from '@/content/parts/build'
import { tex } from '@/content/parts/format'
import type { Part, PartChoice, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { crossingCalc } from './calc'
import { angle, anglesIn, byAngle, keysOf, listTex, minus, plus, quotient, RADIANS_HINT, sumOf, times, whole, type Fn, type Q, type Surd, type Term } from './write'

/** αt + β, where t is the function. Its zero is −β/α. */
export type Linear = readonly [Surd, Surd]

/** The factor whose zero is n√r/d: for −1/2 it is 2t + 1. */
export const zeroAt = (n: number, d = 1, r = 1): Linear => [whole(d), [-n, r]]

const PROMPTS = ['Find every solution in one full turn, starting at zero and stopping just before $2\\pi$.', 'Solve for $x$ in radians. List every solution in one full turn, starting at zero and stopping just before $2\\pi$.'] as const

const NEVER_PAST_ONE = { sin: 'Sine', cos: 'Cosine' } as const

/** How the equation is printed: with the lone square or double angle on its left, all on its left, or in between. */
export type Layout = 'solved' | 'mixed' | 'zero'

/** The equation as it is printed, from "lead = m·t + n". */
function printed(lead: Term, linear: Term, n: number, layout: Layout): { left: Term[]; right: Term[] } {
  const constant: Term = [whole(n), '']
  const moved: Term = [minus(linear[0]), linear[1]]
  if (layout === 'solved') return { left: [lead], right: linear[0][0] < 0 && n > 0 ? [constant, linear] : [linear, constant] }
  if (layout === 'mixed') return { left: [lead, moved], right: [constant] }
  return { left: [lead, moved, [whole(-n), '']], right: [] }
}

const equationTex = (left: readonly Term[], right: readonly Term[]): string => `$${sumOf(left)} = ${sumOf(right)}$`

/** Four equations that differ in two ways, each of them twice, so that no choice stands out from the others. */
function rewritePart(options: { id: string; tex: string; trap?: Omit<PartTrap, 'answer'> }[], order: readonly number[], base: { ask: string; nudge: string; card: string; reveal: string[]; wrongNote: string }): Part {
  const choices: PartChoice[] = order.map((i) => ({ id: options[i]!.id, text: options[i]!.tex }))
  return makePart(
    { id: 'a', label: 'Rewritten equation', ask: base.ask, kind: 'choice', answer: 'right', choices, nudge: base.nudge, ruleCard: base.card, reveal: base.reveal, wrongNote: base.wrongNote },
    options.map((o) => o.trap !== undefined && { ...o.trap, answer: o.id }),
  )
}

const MOVED: Omit<PartTrap, 'answer'> = { id: 'term_across_sign', witness: 'The identity is fine, but a sign went wrong after that. A term that crosses the equals sign changes its sign. If you turn an equation’s signs around, every term has to turn.' }

const typed = (list: readonly Q[]): string => list.map(angle).join(', ')

/** Where zero is a solution, 2π solves the equation too: listed beside zero, or in its place. */
function endCounted(answer: readonly Q[]): (PartTrap | false)[] {
  const later = answer.filter((d) => d.n !== 0)
  const witness = 'You listed 2π. It makes the equation true, but the interval stops just before it.'
  return later.length === answer.length ? [] : [answer, later].map((list) => ({ id: 'tm_end_counted', answer: `${typed(list)}, 2π`, witness }))
}

function solutionsPart(id: string, answer: readonly Q[], reveal: string[], nudge: string, slips: (PartTrap | false)[]): Part {
  return makePart(
    {
      id,
      label: 'All solutions',
      ask: 'List every solution $x$ in that full turn.',
      kind: 'values',
      what: 'solutions',
      answer: answer.map(angle),
      angle: 'rad',
      hint: RADIANS_HINT,
      nudge,
      ruleCard: 'te-solve',
      reveal,
      // The end of the interval is named on every problem: named only where 2π is a likely entry, it would say that zero is a solution.
      wrongNote: 'Take one value at a time. In which quadrants, or on which axis, does the function have it? Put your angles back into the equation to test them. Then check that every angle lies in the interval: it starts at zero and stops just before 2π.',
    },
    [...slips, ...endCounted(answer)],
  )
}

/** "sin x = 1/2 at x = π/6, 5π/6." */
const whereLine = (fn: Fn, value: string): string => `$\\${fn} x = ${tex(value)}$ at $x = ${listTex(anglesIn(fn, value))}$.`

// --- a square, cos 2x or sec²x traded for the other function -----------------------------------------------------------

export type Trade = 'square' | 'double' | 'secant'

export interface Quadratic {
  trade: Trade
  /** The one function that is left. */
  fn: Fn
  /** scale · (first factor)(second factor) = 0 is the equation it leads to. */
  factors: readonly [Linear, Linear]
  scale?: number
  layout?: Layout
  /** The order of the four equations on screen: right, identity slip, sign slip, both. */
  order?: readonly number[]
  prompt?: string
}

export function quadraticDraft({ trade, fn, factors, scale = 1, layout = 'solved', order = [0, 1, 2, 3], prompt = PROMPTS[0] }: Quadratic): PartsDraft {
  const [[a1, b1], [a2, b2]] = factors
  const by = whole(scale)
  const p = times(by, times(a1, a2))[0]
  const q = times(by, plus(times(a1, b2), times(a2, b1)))
  const r = times(by, times(b1, b2))[0]
  const t = `\\${fn} x`
  const square = `\\${fn}^2 x`
  const other = fn === 'sin' ? 'cos' : 'sin'
  const quadratic = (linear: Surd, constant: number): string => equationTex([[whole(p), square], [linear, t], [whole(constant), '']], [])

  // Which "lead = m·t + n" turns into p t² + q t + r = 0, and what the identity slip turns it into.
  const [lead, name, m, n, slipQ, slipR]: [number, string, Surd, number, Surd, number] =
    trade === 'square' ? [p, `\\${other}^2 x`, q, r + p, minus(q), -(r + 2 * p)]
    : trade === 'secant' ? [p, '\\sec^2 x', minus(q), p - r, q, r - 2 * p]
    : fn === 'sin' ? [p / 2, '\\cos 2x', q, r + p / 2, minus(q), -(r + p)]
    : [p / 2, '\\cos 2x', minus(q), -r - p / 2, minus(q), -(r + p)]
  const { left, right } = printed([whole(lead), name], [m, t], n, layout)
  const keyName: Record<string, string> = { [t]: `${fn}(X)`, '\\cos 2x': 'cos(2X)', '\\sec^2 x': '(1/cos(X))²', '\\sin^2 x': '(sin(X))²', '\\cos^2 x': '(cos(X))²' }
  const keys = (terms: readonly Term[]): string => keysOf(terms.map(([c, what]): Term => [c, keyName[what] ?? what]))

  const form = fn === 'sin' ? '1 - 2\\sin^2 x' : '2\\cos^2 x - 1'
  const identity =
    trade === 'square' ? `$\\${other}^2 x = 1 - ${square}$`
    : trade === 'secant' ? '$\\sec^2 x = 1 + \\tan^2 x$'
    : `$\\cos 2x = ${form}$`
  const opened =
    trade === 'square' ? (p === 1 ? `1 - ${square}` : `${p}(1 - ${square})`)
    : trade === 'secant' ? (p === 1 ? '1 + \\tan^2 x' : `${p}(1 + \\tan^2 x)`)
    : lead === 1 ? form : `${lead}(${form})`
  const afterLead = sumOf(left.slice(1))
  const openedLine = `$${opened}${afterLead === '0' ? '' : afterLead.startsWith('-') ? ` - ${afterLead.slice(1)}` : ` + ${afterLead}`} = ${sumOf(right)}$`

  const identitySlip: Omit<PartTrap, 'answer'> =
    trade === 'double'
      ? { id: 'ta_double_mix', witness: 'You opened the double angle with its two squares exchanged. That is the opposite of the cosine of the double angle.' }
      : { id: 'trig_pythag_sign', witness: `You used the identity for ${trade === 'square' ? other : 'sec'}²x with a wrong sign in it.` }
  // For cos 2x = sin x the squares exchanged only turn the middle sign. Then the constant is what the other two differ in.
  const twin = slipR === r
  const options = twin
    ? [{ id: 'right', tex: quadratic(q, r) }, { id: 'identity', tex: quadratic(slipQ, r), trap: identitySlip }, { id: 'sign', tex: quadratic(q, -r), trap: MOVED }, { id: 'both', tex: quadratic(slipQ, -r), trap: MOVED }]
    : [{ id: 'right', tex: quadratic(q, r) }, { id: 'identity', tex: quadratic(slipQ, slipR), trap: identitySlip }, { id: 'sign', tex: quadratic(minus(q), r), trap: MOVED }, { id: 'both', tex: quadratic(minus(slipQ), slipR), trap: identitySlip }]

  // The values of the function, and which of them it can really have.
  const double = quotient(b1, a1) === quotient(b2, a2)
  const zeros = (double ? [factors[0]] : [...factors]).map(([a, b]) => quotient(minus(b), a))
  const sizes = (double ? [factors[0]] : [...factors]).map(([a, b]) => Math.abs((b[0] * Math.sqrt(b[1])) / (a[0] * Math.sqrt(a[1]))))
  const possible = zeros.filter((_, i) => fn === 'tan' || sizes[i]! <= 1)
  const impossible = zeros.filter((v) => !possible.includes(v))
  const opposite = (list: readonly string[]): string => list.map((v) => (v === '0' ? v : v.startsWith('-') ? v.slice(1) : `-${v}`)).join(', ')
  const factorTex = ([a, b]: Linear): string => (b[0] === 0 ? t : `(${sumOf([[a, t], [b, '']])})`)
  const inOrder = [...factors].sort((f, g) => Number(g[1][0] === 0) - Number(f[1][0] === 0))
  const factored = `${scale === 1 ? '' : scale}${double ? `${factorTex(factors[0])}^2` : inOrder.map(factorTex).join('')}`
  const says = (v: string): string => `$${t} = ${tex(v)}$`
  const signsTurned = 'Your values have the wrong signs. Put one of them into its factor and see whether the factor really becomes zero.'

  const all = byAngle(possible.flatMap((v) => anglesIn(fn, v)))
  const oneEach = byAngle(possible.map((v) => anglesIn(fn, v)[0]!))

  return {
    title: 'An equation that needs an identity',
    prompt,
    display: [equationTex(left, right)],
    parts: [
      rewritePart(options, order, {
        ask: `${trade === 'double' ? 'Open the double angle' : 'Use an identity'} so that $${t}$ is the only function left, and move everything to one side. Which equation do you get?`,
        nudge: trade === 'double' ? 'Cosine of the double angle has three forms. Which one fits the other function in the equation?' : 'Which identity links the squared function to the other function in the equation?',
        card: trade === 'double' ? 'tm-double' : 'tm-identity',
        reveal: [`Use ${identity}: ${openedLine}.`, `Move everything to one side: ${options[0]!.tex}.`],
        wrongNote: 'Write the identity down on its own first. Then replace the whole term, with parentheses around the new expression, and watch every sign.',
      }),
      makePart(
        {
          id: 'b',
          label: `Values of ${fn} x`,
          ask: `Solve that equation for $${t}$. List every value that $${t}$ can really have.`,
          kind: 'values',
          what: 'values',
          answer: possible,
          hint: 'Type every value, with a comma between them. Fractions like 43/2 and radicals like 3√11 are fine.',
          nudge: `Treat ${fn} x as one letter. Which two factors multiply to that quadratic?`,
          ruleCard: 'tm-identity',
          reveal: [
            `Factor: $${factored} = 0$.`,
            `So ${zeros.map(says).join(' or ')}.${impossible.length > 0 ? ` ${NEVER_PAST_ONE[fn as 'sin' | 'cos']} never goes past one in size, so ${says(impossible[0]!)} is impossible.` : ''}`,
          ],
          wrongNote: 'Multiply your factors back together and compare with the equation. Then set each factor equal to zero, and ask whether the function can have that value.',
        },
        [
          { id: 'poly_zero_sign_reversed', answer: opposite(possible), witness: signsTurned },
          impossible.length > 0 && { id: 'te_no_solution', answer: zeros.join(', '), witness: `You also listed a value that ${NEVER_PAST_ONE[fn as 'sin' | 'cos'].toLowerCase()} never has.` },
          impossible.length > 0 && { id: 'poly_zero_sign_reversed', answer: opposite(zeros), witness: signsTurned },
          zeros.length > 1 && zeros.includes('0') && { id: 'te_lost_solution', answer: zeros.filter((v) => v !== '0').join(', '), witness: `You divided both sides by ${fn} x. That is not allowed when it can be zero.` },
        ],
      ),
      solutionsPart('c', all, possible.map((v) => whereLine(fn, v)), 'Take each value on its own. Where on the unit circle does the function have it?', [
        { id: 'te_one_quadrant', answer: typed(oneEach), witness: 'You found one angle for each value. Some values come up in more than one place in a full turn.' },
      ]),
    ],
    calc: crossingCalc(keys(left), keys(right), true),
    params: { trade, fn, zeros: zeros.join(','), layout, variant: { square: 'a square and the other function', double: 'cosine of the double angle', secant: 'secant and tangent' }[trade] },
  }
}

// --- sin 2x next to sin x or cos x -------------------------------------------------------------------------------------

export interface Product {
  /** a·sin 2x = b·fn x. */
  a: Surd
  b: Surd
  fn: 'sin' | 'cos'
  /** The side with the single angle is printed first. */
  turned?: boolean
  order?: readonly number[]
  prompt?: string
}

export function productDraft({ a, b, fn, turned = false, order = [0, 1, 2, 3], prompt = PROMPTS[0] }: Product): PartsDraft {
  const t = `\\${fn} x`
  const other: Fn = fn === 'sin' ? 'cos' : 'sin'
  const u = `\\${other} x`
  const twice = times(whole(2), a)
  const sides: [Term[], Term[]] = [[[a, '\\sin 2x']], [[b, t]]]
  if (turned) sides.reverse()
  const value = quotient(b, twice)
  const [own, rest] = [anglesIn(fn, '0'), anglesIn(other, value)]
  const all = byAngle([...own, ...rest])
  const equationWith = (size: Surd, first: string) => (last: Surd): string => equationTex([[size, first], [last, t]], [])
  const opened = equationWith(twice, '\\sin x\\cos x')
  // Next to sin x, twice the sine would leave like terms, 2 sin x − sin x, which rule themselves out. There the slip is the lost 2.
  const slipped = fn === 'cos' ? equationWith(twice, '\\sin x') : equationWith(a, '\\sin x\\cos x')
  const wrongFormula: Omit<PartTrap, 'answer'> =
    fn === 'cos'
      ? { id: 'ta_double_linear', witness: 'You wrote sine of the double angle as twice the sine. A factor is missing.' }
      : { id: 'tm_double_two_lost', witness: 'You wrote sine of the double angle as sine times cosine. A number is missing in front.' }
  const right = opened(minus(b))
  const keys = ([[c, what]]: Term[]): string => keysOf([[c, what === t ? `${fn}(X)` : 'sin(2X)']])
  return {
    title: 'An equation that needs an identity',
    prompt,
    display: [equationTex(...sides)],
    parts: [
      rewritePart(
        [
          { id: 'right', tex: right },
          { id: 'identity', tex: slipped(minus(b)), trap: wrongFormula },
          { id: 'sign', tex: opened(b), trap: MOVED },
          { id: 'both', tex: slipped(b), trap: wrongFormula },
        ],
        order,
        {
          ask: 'Open the double angle and move everything to one side. Which equation do you get?',
          nudge: 'Sine of the double angle is a product. Which functions are in it, and what stands in front?',
          card: 'tm-double',
          reveal: [`Use $\\sin 2x = 2\\sin x\\cos x$: ${equationTex([[twice, '\\sin x\\cos x']], [[b, t]])}.`, `Move everything to one side: ${right}.`],
          wrongNote: 'Write the formula for the double angle down on its own first. Then watch the sign of the term that changes sides.',
        },
      ),
      solutionsPart(
        'b',
        all,
        [`Factor: $${t}(${sumOf([[twice, u], [minus(b), '']])}) = 0$.`, `${whereLine(fn, '0')} ${whereLine(other, value)}`],
        'Both terms share a factor. Take it out in front, then set each factor equal to zero.',
        [
          { id: 'te_lost_solution', answer: typed(rest), witness: `You divided both sides by ${fn} x. The angles where it is zero are missing from your list.` },
          { id: 'te_one_quadrant', answer: typed(byAngle([own[0]!, rest[0]!])), witness: 'You found one angle for each factor. Each of them is zero in more than one place.' },
        ],
      ),
    ],
    calc: crossingCalc(keys(sides[0]), keys(sides[1]), true),
    params: { trade: 'product', fn, value, variant: 'sine of the double angle' },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------------------

const HALVES = [zeroAt(1, 2), zeroAt(-1, 2)] as const
const ONES = [zeroAt(1), zeroAt(-1)] as const
const ZERO = zeroAt(0)

type Pair = readonly [Linear, Linear]

/** Two different values of sine or cosine. Never opposite ones: then the equation holds only one function. */
const RATIONAL: readonly Pair[] = [...HALVES.flatMap((h): Pair[] => [...ONES.map((o): Pair => [h, o]), [ZERO, h]]), ...ONES.map((o): Pair => [ZERO, o])]
const ROOTS: readonly Pair[] = [2, 3].flatMap((r): Pair[] => [[ZERO, zeroAt(1, 2, r)], [ZERO, zeroAt(-1, 2, r)]])
/** Never the value one twice: the equation it leads to ends in + 1 = 0, so the answer would stand in it. */
const DOUBLED: readonly Pair[] = [...HALVES, zeroAt(-1)].map((f): Pair => [f, f])
/** One value that is possible, and one that is not. */
const PAST_ONE: readonly Pair[] = HALVES.flatMap((h) => [2, -2, 3, -3].map((n): Pair => [h, zeroAt(n)]))

const TANGENTS: readonly Pair[] = [1, -1].flatMap((s): Pair[] => {
  const [one, big, small, smallest]: Linear[] = [zeroAt(s), zeroAt(s, 1, 3), zeroAt(s, 3, 3), [[1, 3], whole(-s)]]
  return [[ZERO, one!], [ZERO, big!], [ZERO, small!], ...(s < 0 ? [[one!, one!] as const] : []), [big!, big!], [smallest!, smallest!]]
})

const PRODUCTS: readonly (readonly [Surd, Surd])[] = [[whole(1), whole(1)], [whole(1), [1, 2]], [whole(1), [1, 3]], [[1, 2], whole(2)], [[1, 3], whole(3)]]

function pairFor(rng: Rng, trade: 'square' | 'double'): Pair {
  if (rng.chance(0.2)) {
    // With 1/2 and −2 the slip in sin² + cos² = 1 gives the same equation as a lost sign.
    return rng.pick(trade === 'square' ? PAST_ONE.filter(([h, w]) => h[1][0] * w[1][0] !== -2) : PAST_ONE)
  }
  const roll = rng.next()
  return rng.pick(roll < 0.6 ? RATIONAL : roll < 0.85 ? ROOTS : DOUBLED)
}

/** The value one alone stands in the catalog's example for a zero read with the wrong sign, so there that slip has no name. */
function withoutTheExample(draft: PartsDraft): PartsDraft {
  const values = draft.parts[1]!
  if (values.kind === 'values' && values.answer.length === 1 && /^-?1$/.test(values.answer[0]!)) values.traps = values.traps.filter((t) => t.id !== 'poly_zero_sign_reversed')
  return draft
}

function draw(rng: Rng, seed: number): PartsDraft {
  const plan = planOf(seed, { square: 35, product: 25, double: 25, secant: 15 })
  const order = rng.shuffle([0, 1, 2, 3])
  const prompt = rng.pick(PROMPTS)
  if (plan === 'product') {
    const [a, size] = rng.pick(PRODUCTS)
    const negative = rng.chance(0.5)
    return productDraft({ a, b: negative ? minus(size) : size, fn: rng.pick(['sin', 'cos'] as const), turned: !negative && rng.chance(0.5), order, prompt })
  }
  const layout = rng.pick(['solved', 'mixed', 'zero'] as const)
  if (plan === 'secant') return withoutTheExample(quadraticDraft({ trade: plan, fn: 'tan', factors: rng.pick(TANGENTS), layout, order, prompt }))
  const factors = pairFor(rng, plan)
  // cos 2x brings its own 2, so the square needs an even number in front.
  const odd = times(factors[0][0], factors[1][0])[0] % 2 !== 0
  return withoutTheExample(quadraticDraft({ trade: plan, fn: rng.pick(['sin', 'cos'] as const), factors, scale: plan === 'double' && odd ? 2 : 1, layout, order, prompt }))
}

export const IDENTITY: PartsTemplate = {
  id: 'tm.identity',
  title: 'Equations that need an identity',
  description: 'Use an identity to get one function of one angle, then factor and find every solution on one full turn.',
  draw,
}
