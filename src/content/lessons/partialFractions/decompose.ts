/** pf.decompose: the form of a partial fraction decomposition, then its constants. */
import { makePart, planOf } from '@/content/parts/build'
import { frac, poly, shift, signed, tex, term } from '@/content/parts/format'
import type { PartChoice, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { CalcPanels } from '@/shared/types'

/** Coefficients from the highest power down. */
type Poly = readonly number[]

const mul = (p: Poly, q: Poly): number[] => {
  const out = Array<number>(p.length + q.length - 1).fill(0)
  p.forEach((a, i) => q.forEach((b, j) => (out[i + j]! += a * b)))
  return out
}
const add = (p: Poly, q: Poly): number[] => {
  const size = Math.max(p.length, q.length)
  const at = (r: Poly, i: number): number => r[i - (size - r.length)] ?? 0
  return Array.from({ length: size }, (_, i) => at(p, i) + at(q, i))
}
const scaled = (k: number, p: Poly): number[] => p.map((c) => k * c)
const at = (p: Poly, x: number): number => p.reduce((v, c) => v * x + c, 0)
/** Without zeros in front. */
const trimmed = (p: Poly): number[] => p.slice(p.findIndex((c) => c !== 0))

/** "x - 3" for the root 3, and the same with brackets where it is a factor: "x" needs none. Typed. */
const plain = (r: number): string => shift('x', r)
const factor = (r: number): string => (r === 0 ? 'x' : `(${plain(r)})`)
const linear = (r: number): Poly => [1, -r]

const over = (top: string, bottom: string): string => `\\dfrac{${top}}{${bottom}}`
const LETTERS = ['A', 'B', 'C'] as const

/** What is on the bottom, by kind. The letters go with the fractions in this order. */
export type Shape =
  /** (x − r)(x − s), or three such factors. */
  | { kind: 'distinct'; roots: readonly number[] }
  /** (x − r)², or with a factor x − s in front of it. */
  | { kind: 'repeated'; root: number; other?: number }
  /** (x − s)(x² + c). */
  | { kind: 'quadratic'; root: number; c: number }

/** How the bottom is printed: `factored`, or with its quadratic multiplied out. */
export type Printed = 'factored' | 'expanded'

interface Parts {
  /** The tops' multipliers once the bottom is cleared: N = Σ letter · multiplier (B·x and C for a linear top). */
  multipliers: Poly[]
  /** The same as it is written: "A(x + 2) + B(x - 1)". Typed. */
  cleared: string
  bottom: Poly
  /** Typed. */
  factored: string
  expanded: string
}

function partsOf(shape: Shape): Parts {
  if (shape.kind === 'distinct') {
    const { roots } = shape
    const others = roots.map((_, i) => roots.filter((__, j) => j !== i))
    const pair = roots.slice(-2)
    return {
      multipliers: others.map((o) => o.map(linear).reduce(mul, [1])),
      cleared: others.map((o, i) => `${LETTERS[i]!}${o.map(factor).join('')}`).join(' + '),
      bottom: roots.map(linear).reduce(mul, [1]),
      factored: roots.map(factor).join(''),
      expanded: `${roots.length > 2 ? factor(roots[0]!) : ''}${bracketed(poly(mul(linear(pair[0]!), linear(pair[1]!))), roots.length > 2)}`,
    }
  }
  if (shape.kind === 'repeated') {
    const { root: r, other: s } = shape
    const square = mul(linear(r), linear(r))
    const squareText = `${factor(r)}^2`
    if (s === undefined) return { multipliers: [linear(r), [1]], cleared: `A${factor(r)} + B`, bottom: square, factored: squareText, expanded: poly(square) }
    return {
      multipliers: [square, mul(linear(s), linear(r)), linear(s)],
      cleared: `A${squareText} + B${factor(s)}${factor(r)} + C${factor(s)}`,
      bottom: mul(linear(s), square),
      factored: `${factor(s)}${squareText}`,
      expanded: `${factor(s)}(${poly(square)})`,
    }
  }
  const { root: s, c } = shape
  const quadratic: Poly = [1, 0, c]
  const factored = `${factor(s)}(${poly(quadratic)})`
  return { multipliers: [quadratic, mul([1, 0], linear(s)), linear(s)], cleared: `A(${poly(quadratic)}) + (Bx + C)${factor(s)}`, bottom: mul(linear(s), quadratic), factored, expanded: factored }
}

const bracketed = (text: string, yes: boolean): string => (yes ? `(${text})` : text)

// --- the choices ------------------------------------------------------------------------------------------------

interface Form extends PartChoice {
  trap?: Pick<PartTrap, 'id' | 'witness'>
}

const signSlip = (printed: Printed): Pick<PartTrap, 'id' | 'witness'> => ({
  id: 'pf_root_sign',
  witness: printed === 'factored' ? 'The signs in your denominators are the opposite of the ones in the problem.' : 'Your factors have the opposite signs. Multiply them back together: the x-term comes out with the wrong sign.',
})

const ONE_SIGN: Pick<PartTrap, 'id' | 'witness'> = { id: 'pf_root_sign', witness: 'One of your factors has the wrong sign. Multiply them back together and compare with the problem.' }

/**
 * Four forms that differ in two ways, each of them twice: the signs in the factors, and the tops or powers. So no choice
 * stands out from the others, and no feature of the right one is the most common.
 */
function formsOf(shape: Shape, printed: Printed): Form[] {
  const flip = signSlip(printed)
  const cross = (write: (sign: 1 | -1, right: boolean) => string, slip?: Pick<PartTrap, 'id' | 'witness'>): Form[] => [
    { id: 'right', text: `$${write(1, true)}$` },
    { id: 'signs', text: `$${write(-1, true)}$`, trap: flip },
    { id: 'tops', text: `$${write(1, false)}$`, ...(slip ? { trap: slip } : {}) },
    { id: 'both', text: `$${write(-1, false)}$` },
  ]
  const single = (letter: string, r: number): string => over(letter, plain(r))
  if (shape.kind === 'distinct' && shape.roots.length === 2) {
    const [r, s] = shape.roots as [number, number]
    if (printed === 'expanded' && r !== 0 && s !== 0) {
      const signs = (a: 1 | -1, b: 1 | -1): string => `$${single('A', a * r)} + ${single('B', b * s)}$`
      return [{ id: 'right', text: signs(1, 1) }, { id: 'signs', text: signs(-1, -1), trap: flip }, { id: 'first', text: signs(-1, 1), trap: ONE_SIGN }, { id: 'second', text: signs(1, -1), trap: ONE_SIGN }]
    }
    return cross((k, right) => (right ? `${single('A', k * r)} + ${single('B', k * s)}` : `${single('Ax + B', k * r)} + ${single('Cx + D', k * s)}`))
  }
  if (shape.kind === 'distinct') {
    const roots = shape.roots
    return cross((k, right) => (right ? roots.map((r, i) => single(LETTERS[i]!, k * r)).join(' + ') : `${single('A', k * roots[0]!)} + ${over('B', `${tex(roots.slice(1).map((r) => factor(k * r)).join(''))}`)}`))
  }
  if (shape.kind === 'repeated') {
    const { root: r, other: s } = shape
    const [first, last] = s === undefined ? ['A', 'B'] : ['B', 'C']
    const lead = (k: 1 | -1): string => (s === undefined ? '' : `${single('A', k * s)} + `)
    return cross((k, right) => `${lead(k)}${single(first!, k * r)} + ${right ? over(last!, `(${plain(k * r)})^2`) : single(last!, k * r)}`, { id: 'pf_repeated_missing', witness: 'You used the repeated factor twice, but both times to the first power.' })
  }
  const { root: s, c } = shape
  return cross((k, right) => `${single('A', k * s)} + ${over(right ? 'Bx + C' : 'B', `x^2 + ${c}`)}`, { id: 'pf_linear_top_missing', witness: 'You put a single letter over the quadratic factor.' })
}

const FORM_NOTES: Record<Shape['kind'], string> = {
  distinct: 'Multiply the denominators of your choice back together, signs included. Then look at each fraction: is its denominator fully factored, and how much belongs on top of a linear factor?',
  repeated: 'Multiply the denominators out, signs included. Then ask whether adding your fractions could really give the denominator in the problem.',
  quadratic: 'Check the signs in the denominators. Then ask what may stand on top of a linear factor, and what on top of a quadratic one.',
}

const FORM_REASONS: Record<Shape['kind'], string> = {
  distinct: 'Each linear factor appears once, so each gets one fraction with a constant on top.',
  repeated: 'The squared factor needs one fraction for each power, with a constant on top each time.',
  quadratic: 'The linear factor gets a constant. The quadratic cannot be factored, so its numerator needs an x-term and a constant.',
}

// --- the constants -------------------------------------------------------------------------------------------------

function constantLines(shape: Shape, N: Poly, values: readonly number[], parts: Parts): string[] {
  const lines = [`Clear the fractions: $${tex(poly(N))} = ${parts.cleared}$.`]
  const put = (x: number, k: number, letter: string, value: number): string => `$x = ${x}$: $${at(N, x)} = ${term(k, letter)}$${k === 1 ? '' : `, so $${letter} = ${value}$`}.`
  const [A, B, C] = values as [number, number, number?]
  if (shape.kind === 'distinct') return [...lines, shape.roots.map((r, i) => put(r, at(parts.multipliers[i]!, r), LETTERS[i]!, values[i]!)).join(' ')]
  const top = (power: number): number => N[N.length - 1 - power] ?? 0
  if (shape.kind === 'repeated') {
    const { root: r, other: s } = shape
    if (s === undefined) return [...lines, `${put(r, 1, 'B', B)} Compare the $x$-terms: $A = ${A}$.`]
    return [...lines, `${put(s, at(parts.multipliers[0]!, s), 'A', A)} ${put(r, at(parts.multipliers[2]!, r), 'C', C!)}`, `Compare the $x^2$-terms: $${top(2)} = A + B$, so $B = ${B}$.`]
  }
  const { root: s, c } = shape
  return [
    ...lines,
    `${put(s, s * s + c, 'A', A)} Compare the $x^2$-terms: $${top(2)} = A + B$, so $B = ${B}$.`,
    `Compare the constant terms: $${top(0)} = ${term(c, 'A')}${signed(-s, 'C')}$, so $C = ${C}$.`,
  ]
}

function constantSlips(shape: Shape, N: Poly, values: readonly number[]): (PartTrap | false)[] {
  const last = values.length - 1
  const swapped = values.map((v, i) => (i === last ? values[last - 1]! : i === last - 1 ? values[last]! : v))
  const turned = (): string[] => {
    const { roots } = shape as Extract<Shape, { kind: 'distinct' }>
    return roots.map((r, i) => frac(at(N, -r), roots.reduce((k, s, j) => (j === i ? k : k * (-r - s)), 1)))
  }
  return [
    { id: 'pf_constants_swapped', answer: swapped.join('; '), witness: shape.kind === 'quadratic' ? 'You gave B and C each other’s numbers. Check which of them is multiplied by x.' : 'You gave two of the letters each other’s numbers. Check which factor each letter stands over.' },
    shape.kind === 'distinct' && { id: 'pf_root_sign', answer: turned().join('; '), witness: 'You put in the roots with the opposite sign. Check which x really makes each factor zero.' },
    shape.kind === 'repeated' && shape.other === undefined && { id: 'pf_repeated_constant', answer: `${values[0]}; ${at(N, 0)}`, witness: 'You took B straight from the constant term of the numerator. Part of that number comes from A.' },
  ]
}

function tableCalc(N: Poly, bottom: string): CalcPanels {
  const typed = (t: string): string => t.replace(/ /g, '').replace(/\^2/g, '²').replace(/-/g, '−')
  const fraction = `(${typed(poly(N))})/(${typed(bottom)})`
  const caution = 'Put parentheses around every whole numerator and every whole denominator.'
  const why = 'The two columns must agree in every row. Where a denominator is zero, both show an error.'
  const yours = 'your fractions added up, with your numbers in place of the letters'
  return {
    ti84: [
      { title: 'Enter the fraction', keys: `Y= → Y1 = ${fraction.replace(/x/g, 'X')}`, caution },
      { title: 'Enter your answer', keys: `Y2 = ${yours}` },
      { title: 'Compare the tables', keys: '2nd GRAPH (TABLE)', why },
    ],
    nspire: [
      { title: 'Enter the fraction', keys: `ctrl doc → 2:Add Graphs → f1(x) = ${fraction}`, caution },
      { title: 'Enter your answer', keys: `tab → f2(x) = ${yours}` },
      { title: 'Compare the tables', keys: 'ctrl T', why },
    ],
  }
}

const PROMPTS: readonly string[] = ['Write this fraction as a sum of partial fractions.', 'Split this fraction into partial fractions.', 'Find the partial fraction decomposition.']

/** `order` is the order of the four forms on screen. */
export function decomposeDraft(shape: Shape, values: readonly number[], printed: Printed = 'factored', order: readonly number[] = [0, 1, 2, 3], prompt = PROMPTS[0]!): PartsDraft {
  const parts = partsOf(shape)
  const N = trimmed(values.reduce<number[]>((sum, v, i) => add(sum, scaled(v, parts.multipliers[i]!)), [0]))
  const forms = formsOf(shape, printed)
  const bottom = printed === 'factored' ? parts.factored : parts.expanded
  const roots = shape.kind === 'distinct' ? shape.roots : shape.kind === 'quadratic' ? [shape.root] : shape.other === undefined ? [shape.root] : [shape.other, shape.root]
  const letters = LETTERS.slice(0, values.length)
  const factoring = printed === 'expanded' && parts.expanded !== parts.factored ? [`Factor the denominator: $${tex(`${bottom} = ${parts.factored}`)}$.`] : []
  return {
    title: 'Partial fractions',
    prompt,
    display: [`$${over(tex(poly(N)), tex(bottom))}$`],
    parts: [
      makePart(
        {
          id: 'a',
          label: 'Form',
          ask: 'Which form does the decomposition have? The capital letters stand for constants.',
          kind: 'choice',
          answer: 'right',
          choices: order.map((i) => ({ id: forms[i]!.id, text: forms[i]!.text })),
          nudge: 'Start with the denominator. Which factors does it have, and how often does each one appear?',
          ruleCard: 'pf-form',
          reveal: [...factoring, `${FORM_REASONS[shape.kind]} That gives ${forms[0]!.text}.`],
          wrongNote: FORM_NOTES[shape.kind],
        },
        forms.map((f) => f.trap !== undefined && { ...f.trap, answer: f.id }),
      ),
      makePart(
        {
          id: 'b',
          label: 'Constants',
          ask: 'Find the constants in that form.',
          kind: 'boxes',
          layout: 'row',
          boxes: letters.map((l) => ({ id: l, label: l })),
          answer: values.join('; '),
          nudge: 'Multiply both sides by the whole denominator. Which values of x make one of the factors zero?',
          ruleCard: 'pf-constants',
          reveal: constantLines(shape, N, values, parts),
          wrongNote: 'Put in an x that makes no denominator zero, once in the fraction and once in your sum. The two should agree.',
        },
        constantSlips(shape, N, values),
      ),
    ],
    calc: tableCalc(N, bottom),
    params: { values: values.join(','), roots: roots.join(','), printed, variant: shape.kind === 'distinct' ? `${roots.length} different factors` : shape.kind === 'repeated' ? (shape.other === undefined ? 'squared factor' : 'squared factor and another') : 'quadratic factor' },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------------

/**
 * Different roots, and never r beside −r: with those the slip with the roots' signs divides by zero. A root 0 comes first,
 * because a book writes x(x + r) and A/x in front.
 */
function drawRoots(rng: Rng, n: number, most: number): number[] {
  const out: number[] = []
  while (out.length < n) out.push(rng.intExcept(-most, most, out.flatMap((r) => [r, -r])))
  return out.sort((a, b) => Number(b === 0) - Number(a === 0))
}

function drawShape(rng: Rng, plan: string): { shape: Shape; printed: Printed } {
  if (plan === 'two') return { shape: { kind: 'distinct', roots: drawRoots(rng, 2, 7) }, printed: rng.chance(0.7) ? 'expanded' : 'factored' }
  if (plan === 'three') return { shape: { kind: 'distinct', roots: drawRoots(rng, 3, 4) }, printed: rng.chance(0.6) ? 'expanded' : 'factored' }
  if (plan === 'square') return { shape: { kind: 'repeated', root: rng.intExcept(-7, 7, [0]) }, printed: rng.chance(0.65) ? 'expanded' : 'factored' }
  if (plan === 'squareAnd') {
    const root = rng.intExcept(-4, 4, [0])
    return { shape: { kind: 'repeated', root, other: rng.chance(0.5) ? 0 : rng.intExcept(-4, 4, [root, -root]) }, printed: rng.chance(0.65) ? 'expanded' : 'factored' }
  }
  return { shape: { kind: 'quadratic', root: rng.intExcept(-4, 4, [0]), c: rng.int(1, 9) }, printed: 'factored' }
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { two: 40, three: 10, square: 12, squareAnd: 13, quadratic: 25 })
  const { shape, printed } = drawShape(rng, plan)
  const values: number[] = []
  while (values.length < (plan === 'two' || plan === 'square' ? 2 : 3)) values.push(rng.intExcept(-6, 6, [0, ...values]))
  const { multipliers } = partsOf(shape)
  const N = values.reduce<number[]>((sum, v, i) => add(sum, scaled(v, multipliers[i]!)), [0])
  if (N.some((c) => Math.abs(c) > 30)) return null
  // With opposite last constants the last two fractions add up to a plain number over both factors: the form that stops
  // factoring too early would then be true as well.
  if (plan === 'three' && values[1]! + values[2]! === 0) return null
  return decomposeDraft(shape, values, printed, rng.shuffle([0, 1, 2, 3]), rng.pick(PROMPTS))
}

export const DECOMPOSE: PartsTemplate = {
  id: 'pf.decompose',
  title: 'Partial fractions',
  description: 'Choose the form of the decomposition, then find the constants.',
  draw,
}
