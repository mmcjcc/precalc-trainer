/** lm.algebra: substitute, name the form, simplify, substitute again. */
import { makePart, planOf } from '@/content/parts/build'
import { fixed, frac, gcd, tex } from '@/content/parts/format'
import type { Part, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import { nearCalc } from './calc'
import { degree, divided, evaluated, factorText, infinite, infTex, lettered, lim, large, limitPart, over, paren, picture, type Poly, polyTex, polyText, putIn, roughly, said, times, valueAt, zeros } from './write'

export type Form = 'number' | 'zero' | 'nonzero'

const FORMS = [
  { id: 'number', text: 'An ordinary number' },
  { id: 'zero', text: 'Zero over zero' },
  { id: 'nonzero', text: 'A nonzero number over zero' },
]

/** One problem, whatever its algebra. */
interface Task {
  variant: string
  /** The letter that moves: x, or h in ((a + h)² − a²)/h. */
  v: 'x' | 'h'
  a: number
  /** The whole fraction: TeX for her, typed for the calculator. */
  shown: string
  typed: string
  form: Form
  /** What the top and the bottom come to at a, worked out in TeX. */
  top: string
  bottom: string
  simple?: { answer: string; form: 'simplified' | 'any'; reveal: string[]; slips: (PartTrap | false)[] }
  limit: string
  limitReveal: string[]
  limitSlips: (PartTrap | false)[]
  /** The simplified function, for the picture. */
  graph: { f: (x: number) => number; height?: number; poles?: number[] }
}

const SIMPLE_HINT = (v: string): string => `Type a formula in ${v}. Use / for a fraction, ^ for a power and sqrt( ) for a square root.`

const PROMPTS = [
  'Find the limit. Start by substituting.',
  'Work out this limit by algebra, one step at a time.',
  'What does this fraction head for? Find the limit without a graph.',
] as const

/** What stopping at zero over zero gives. */
const stopped: PartTrap[] = [
  { id: 'lm_zero_over_zero_dne', answer: 'does not exist', witness: 'You stopped where the top and the bottom are both zero. That only says that there is something to cancel.' },
  { id: 'lm_zero_over_zero_zero', answer: '0', given: true, witness: 'You gave zero for the limit. That is what the top comes to before you cancel, but the bottom comes to zero there too.' },
  { id: 'lm_zero_over_zero_zero', answer: '1', given: true, witness: 'You gave one, as if zero divided by zero were one. Equal numbers cancel to one only when they are not zero.' },
]

function taskDraft(t: Task, prompt = 0): PartsDraft {
  const at = `$${t.v} = ${t.a}$`
  const form = (id: string): Part =>
    makePart(
      {
        kind: 'choice',
        id,
        label: 'First try',
        ask: `Put ${at} into the top and into the bottom. What do you get?`,
        answer: t.form,
        choices: FORMS,
        layout: 'stack',
        nudge: 'Work out the top on its own and the bottom on its own. Then look at the two results together.',
        ruleCard: 'lm-substitute',
        reveal: [`Top: $${t.top}$`, `Bottom: $${t.bottom}$`],
        wrongNote: 'Write down two results, one for the top and one for the bottom, before you choose.',
      },
      [
        t.form === 'zero' && { id: 'lm_form_missed', answer: 'nonzero', witness: `You found the zero on the bottom. Work out the top at ${at} as well.` },
        t.form !== 'number' && { id: 'lm_zero_bottom', answer: 'number', witness: `You chose an ordinary number. Work out the bottom at ${at} once more: can you divide by that?` },
        t.form === 'number' && { id: 'lm_form_guessed', answer: 'zero', witness: `You said that both parts come out zero. Put ${at} into the bottom and see what it gives.` },
        t.form === 'number' && { id: 'lm_form_guessed', answer: 'nonzero', witness: `You said that the bottom comes out zero. Put ${at} into it and see what it gives.` },
        t.form === 'nonzero' && { id: 'lm_form_guessed', answer: 'zero', witness: `You said that both parts come out zero. Put ${at} into the top and see what it gives.` },
      ],
    )
  const { simple } = t
  const simplify = (id: string): Part =>
    makePart(
      {
        kind: 'expression',
        id,
        label: 'Simplified',
        ask: `Simplify the fraction until ${at} can go in.`,
        answer: simple!.answer,
        vars: [t.v],
        form: simple!.form,
        at: { [t.v]: t.a },
        hint: SIMPLE_HINT(t.v),
        nudge: 'Something in the top and the bottom is zero at the point. Bring it out as a factor of both, and cancel it.',
        ruleCard: 'lm-zero-over-zero',
        reveal: simple!.reveal,
        wrongNote: 'Try an easy number in the fraction you were given and in your formula. The two results have to match.',
      },
      simple!.slips,
    )
  const limit = (id: string): Part =>
    limitPart(
      {
        id,
        label: 'Limit',
        ask: 'Now find the limit.',
        answer: t.limit,
        nudge: t.form === 'nonzero' ? 'With a zero on the bottom only, the size grows without end. So look at the sign, a little to the left and a little to the right.' : 'Substitute into the simplest form of the function that you have.',
        ruleCard: t.form === 'nonzero' ? 'lm-nonzero-over-zero' : 'lm-substitute',
        reveal: t.limitReveal,
        wrongNote: t.form === 'nonzero' ? 'Pick a number just left of the point and one just right of it. Find the sign of the fraction for both.' : `Put ${at} into your simplest form and work it out slowly, signs included.`,
      },
      t.limitSlips,
    )
  return {
    title: 'Limits by algebra',
    prompt: PROMPTS[prompt % PROMPTS.length]!,
    display: [`$${lim(t.a, 'both', t.shown, t.v)}$`],
    parts: withPicture(lettered(simple ? [form, simplify, limit] : [form, limit]), t),
    // The number of parts would tell what the first substitution gives.
    countAfter: 'a',
    calc: nearCalc(t.typed.replace(/h/g, 'x'), t.a),
    params: { variant: t.variant, a: t.a },
  }
}

function withPicture(parts: Part[], { graph, a, v }: Task): Part[] {
  const { f, height, poles = [] } = graph
  const figureAfter = picture({
    stretches: [{ f }],
    center: a,
    poles,
    ...(height === undefined ? {} : { dots: [{ at: [a, height], open: true }] }),
    ariaLabel: `The graph of the fraction near ${v} = ${said(a)}${poles.includes(a) ? ', with a dashed vertical line there' : height === undefined ? ', where it has no break' : ', with a hollow dot there'}.`,
  })
  const last = parts.length - 1
  return parts.map((p, i) => (i === last ? { ...p, figureAfter } : p))
}

// --- factor and cancel ----------------------------------------------------------------------------------------------

const flipLast = (p: Poly): number[] => [...p.slice(0, -1), -p[p.length - 1]!]
const fraction = (top: Poly, bottom: Poly): string => (bottom.length === 1 && bottom[0] === 1 ? polyText(top) : `(${polyText(top)})/(${bottom.length === 1 ? bottom[0] : polyText(bottom)})`)

/** top/bottom, both zero at a: a quadratic or a difference of cubes over a line, or a quadratic over a quadratic. */
export function factorDraft(top: Poly, bottom: Poly, a: number, prompt = 0): PartsDraft {
  const [q, r] = [divided(top, a), divided(bottom, a)]
  const cubic = degree(top) === 3
  const over1 = degree(bottom) === 1
  const [n, d] = [valueAt(q, a), valueAt(r, a)]
  const out = factorText(a)
  const wrongTop = cubic ? [q[0]!, -q[1]!, q[2]!] : flipLast(q)
  const wrongBottom = flipLast(r)
  const signNote = 'One sign in what is left over is turned around. Multiply your factors out again and compare them with the fraction you were given.'
  const sign = (num: Poly, den: Poly): PartTrap[] => [{ id: 'lm_factor_sign', answer: fraction(num, den), witness: signNote }]
  const signLimit = (num: Poly, den: Poly): (PartTrap | false)[] => [valueAt(den, a) !== 0 && { id: 'lm_factor_sign', answer: frac(valueAt(num, a), valueAt(den, a)), witness: 'That is what comes out when one sign in the leftover factor is turned around. Substitute into the simplified fraction once more, signs included.' }]
  // Crossing out the highest powers against each other, as if they were factors.
  const crossed: [Poly, Poly] | null = cubic ? [[1, 0, a * a], [1]] : !over1 && top[0] === 1 && bottom[0] === 1 && a !== 0 ? [top.slice(1), bottom.slice(1)] : null
  const crossedText = crossed && fraction(trimmed(crossed[0]), trimmed(crossed[1]))
  const crossedNote = cubic ? 'You divided each term by a term of its own. A sum on the bottom divides the whole top, not one term at a time.' : 'You crossed out $x^2$ against $x^2$. They are terms of a sum. Only a factor of the whole top and the whole bottom cancels.'
  const factorLine = (name: string, p: Poly, rest: Poly): string => `${name}: $${polyTex(p)} = (${out})${rest.length === 1 ? (rest[0] === 1 ? '' : `\\cdot ${rest[0]}`) : `(${polyTex(rest)})`}$`
  return taskDraft(
    {
      variant: cubic ? 'cubes' : over1 ? 'quadratic over linear' : 'quadratic over quadratic',
      v: 'x',
      a,
      shown: over(polyTex(top), polyTex(bottom)),
      typed: `(${polyText(top)})/(${polyText(bottom)})`,
      form: 'zero',
      top: evaluated(top, a),
      bottom: evaluated(bottom, a),
      simple: {
        answer: fraction(q, r),
        form: 'simplified',
        reveal: [factorLine('Top', top, q), ...(over1 ? [] : [factorLine('Bottom', bottom, r)]), `Cancel $${out}$. What is left is $${large(fraction(q, r))}$.`],
        slips: [
          ...sign(wrongTop, r),
          ...(over1 ? [] : sign(q, wrongBottom)),
          crossedText !== null && { id: 'cancel_term', answer: crossedText, witness: crossedNote },
        ],
      },
      limit: frac(n, d),
      limitReveal: [`Put $x = ${a}$ into $${large(fraction(q, r))}$: $${over1 ? evaluated(q, a) : `${over(putIn(q, a), putIn(r, a))}${asNumber(n, d)}`}$`],
      limitSlips: [
        ...(crossed !== null && valueAt(crossed[1], a) !== 0
          ? [{ id: 'cancel_term' as const, answer: frac(valueAt(crossed[0], a), valueAt(crossed[1], a)), given: true as const, witness: cubic ? 'That is what comes out when each term of the top is divided by a term of its own. Use the whole simplified formula.' : 'That is what comes out when $x^2$ is crossed out against $x^2$, or when zero over zero is taken for one. Use the simplified fraction.' }]
          : []),
        ...stopped,
        ...signLimit(wrongTop, r),
        ...(over1 ? [] : signLimit(q, wrongBottom)),
      ],
      graph: { f: (x) => valueAt(q, x) / valueAt(r, x), height: n / d, poles: zeros(r) },
    },
    prompt,
  )
}

/** " = 6/8 = 3/4", the last step only when it changes anything. */
const asNumber = (n: number, d: number): string => (d === 1 ? ` = ${n}` : ` = ${over(String(n), String(d))}${large(frac(n, d)) === over(String(n), String(d)) ? '' : ` = ${large(frac(n, d))}`}`)

function trimmed(p: Poly): Poly {
  const first = p.findIndex((c) => c !== 0)
  return first < 0 ? [0] : p.slice(first)
}

// --- the conjugate --------------------------------------------------------------------------------------------------

/** (√(x + b) − c)/(x − a) with a + b = c², or the same fraction upside down. */
export function conjugateDraft(b: number, c: number, turned = false, prompt = 0): PartsDraft {
  const a = c * c - b
  const inside = factorText(-b)
  const [root, line] = [`sqrt(${inside}) - ${c}`, factorText(a)]
  const conjugate = `sqrt(${inside}) + ${c}`
  const flipped = `1/(${conjugate})`
  const [simple, upside] = turned ? [conjugate, flipped] : [flipped, conjugate]
  const f = (x: number): number => (turned ? Math.sqrt(x + b) + c : 1 / (Math.sqrt(x + b) + c))
  const atRoot = `\\sqrt{${putIn([1, b], a)}} - ${c} = ${c} - ${c} = 0`
  const atLine = evaluated([1, -a], a)
  const product = `$(${tex(root)})(${tex(conjugate)}) = (${inside}) - ${c * c} = ${line}$`
  return taskDraft(
    {
      variant: turned ? 'root on the bottom' : 'root on top',
      v: 'x',
      a,
      shown: turned ? over(line, tex(root)) : over(tex(root), line),
      typed: turned ? `(${line})/(${root})` : `(${root})/(${line})`,
      form: 'zero',
      top: turned ? atLine : atRoot,
      bottom: turned ? atRoot : atLine,
      simple: {
        answer: simple,
        form: 'any',
        reveal: [`Multiply the top and the bottom by the conjugate, $${tex(conjugate)}$. On the ${turned ? 'bottom' : 'top'}: ${product}`, `Cancel ${a === 0 ? '$x$' : `$${line}$`}. What is left is $${large(simple)}$.`],
        slips: [
          { id: 'lm_conjugate_upside', answer: upside, witness: `You have the conjugate, but on the wrong side of the fraction. On one side it multiplies out and the root disappears. On the other side it stays as a factor. Which side is which?` },
        ],
      },
      limit: turned ? String(2 * c) : frac(1, 2 * c),
      limitReveal: [turned ? `$\\sqrt{${putIn([1, b], a)}} + ${c} = ${c} + ${c} = ${2 * c}$` : `$${over('1', `\\sqrt{${putIn([1, b], a)}} + ${c}`)} = \\dfrac{1}{${c} + ${c}} = \\dfrac{1}{${2 * c}}$`],
      limitSlips: [{ id: 'lm_conjugate_upside', answer: turned ? frac(1, 2 * c) : String(2 * c), given: true, witness: 'Your number belongs to the fraction turned over. Check whether the conjugate stands on the top or on the bottom.' }, ...stopped],
      graph: { f, height: f(a) },
    },
    prompt,
  )
}

// --- a fraction inside a fraction -----------------------------------------------------------------------------------

/** (k/(x + b) − k/c)/(x − a) with a + b = c. */
export function fractionDraft(k: number, b: number, c: number, prompt = 0): PartsDraft {
  const a = c - b
  const size = Math.abs(c)
  const [inside, line] = [factorText(-b), factorText(a)]
  const minus = c > 0
  const small = `\\dfrac{${k}}{${inside}} ${minus ? '-' : '+'} \\dfrac{${k}}{${size}}`
  // With a negative c the sign on top comes out positive.
  const bottom = b === 0 ? `${size}x` : `${size}(${inside})`
  const [simple, wrongSign] = minus ? [`-${k}/(${bottom})`, `${k}/(${bottom})`] : [`${k}/(${bottom})`, `-${k}/(${bottom})`]
  const f = (x: number): number => -k / (c * (x + b))
  const inner = b === 0 ? 'x' : `(${inside})`
  const front = k === 1 ? '' : String(k)
  const collected = minus ? `${size} - ${inner}` : `${size} + ${inner}`
  const lined = minus ? (front === '' ? `-(${line})` : `-${front}(${line})`) : front === '' ? line : `${front}(${line})`
  const topNow = a === 0 ? (minus ? `-${front}x` : `${front}x`) : lined
  const note = 'A minus got lost while you combined the two small fractions. The one in front of the second fraction reaches its whole top.'
  const plusNote = 'A sign changed on the way. Combine the two small fractions once more, and compare what you get on top with the bottom of the big fraction.'
  return taskDraft(
    {
      variant: 'fractions in the top',
      v: 'x',
      a,
      shown: over(small, line),
      typed: `(${k}/(${inside}) ${minus ? '-' : '+'} ${k}/${size})/(${line})`,
      form: 'zero',
      top: `\\dfrac{${k}}{${putIn([1, b], a)}} ${minus ? '-' : '+'} \\dfrac{${k}}{${size}} = 0`,
      bottom: evaluated([1, -a], a),
      simple: {
        answer: simple,
        form: 'any',
        reveal: [
          `Write the top over one bottom: $${small} = ${over(front === '' ? collected : `${front}(${collected})`, tex(bottom))} = ${over(topNow, tex(bottom))}$`,
          `Dividing by $${line}$ cancels it. What is left is $${large(simple)}$.`,
        ],
        slips: [{ id: 'lm_fraction_sign', answer: wrongSign, witness: minus ? note : plusNote }],
      },
      limit: frac(-k * Math.sign(c), size * size * Math.sign(c)),
      limitReveal: [`$${minus ? '-' : ''}${over(String(k), `${size}(${putIn([1, b], a)})`)} = ${minus ? '-' : ''}${over(String(k), `${size}\\cdot ${paren(c)}`)} = ${large(frac(-k, c * c))}$`],
      limitSlips: [{ id: 'lm_fraction_sign', answer: frac(k, c * c), witness: 'That sign does not come out of the simplified fraction. Put the number in once more, minus signs included.' }, ...stopped],
      graph: { f, height: f(a), poles: [-b] },
    },
    prompt,
  )
}

// --- the difference of squares in h ---------------------------------------------------------------------------------

/** (k(a + h)² − ka²)/h. */
export function squareDraft(a: number, k = 1, prompt = 0): PartsDraft {
  const front = k === 1 ? '' : k === -1 ? '-' : String(k)
  const inside = `${a} + h`
  const last = k * a * a
  const minusLast = `${last > 0 ? '-' : '+'} ${Math.abs(last)}`
  // 25 − (5 + h)² reads better than −(5 + h)² + 25.
  const turned = k === -1
  const typedTop = turned ? `${a * a} - (${inside})^2` : `${front}(${inside})^2 ${minusLast}`
  const simple = polyText([k, 2 * k * a], 'h')
  const f = (h: number): number => k * h + 2 * k * a
  const expanded = turned ? `${a * a} - (${tex(polyText([1, 2 * a, a * a], 'h'))})` : `${tex(polyText([k, 2 * k * a, k * a * a], 'h'))} ${minusLast}`
  return taskDraft(
    {
      variant: 'square with h',
      v: 'h',
      a: 0,
      shown: over(tex(typedTop), 'h'),
      typed: `(${typedTop})/h`,
      form: 'zero',
      top: turned ? `${a * a} - (${a} + 0)^2 = ${a * a} - ${a * a} = 0` : `${front}(${a} + 0)^2 ${minusLast} = ${Math.abs(last)} - ${Math.abs(last)} = 0`,
      bottom: '0',
      simple: {
        answer: simple,
        form: 'simplified',
        reveal: [`Multiply the square out. Top: $${expanded} = ${tex(polyText([k, 2 * k * a, 0], 'h'))}$`, `Every term of the top has a factor $h$. Cancel it: what is left is $${tex(simple)}$.`],
        slips: [{ id: 'power_over_sum', answer: polyText([k, 0], 'h'), witness: `You squared the two terms of $${inside}$ one at a time. Write the square as a product of two parentheses and multiply everything out.` }],
      },
      limit: String(2 * k * a),
      limitReveal: [`Put $h = 0$ into $${tex(simple)}$: $${evaluated([k, 2 * k * a], 0)}$`],
      limitSlips: stopped,
      graph: { f, height: 2 * k * a },
    },
    prompt,
  )
}

// --- nothing to cancel ----------------------------------------------------------------------------------------------

/** top/bottom with an ordinary number at a. */
export function directDraft(top: Poly, bottom: Poly, a: number, prompt = 0): PartsDraft {
  const [n, d] = [valueAt(top, a), valueAt(bottom, a)]
  // −3² in place of (−3)².
  const signLost = (p: Poly): number => (a < 0 && p.length >= 3 ? valueAt(p, a) - 2 * p[p.length - 3]! * a * a : valueAt(p, a))
  const [n2, d2] = [signLost(top), signLost(bottom)]
  return taskDraft(
    {
      variant: 'substitution',
      v: 'x',
      a,
      shown: over(polyTex(top), polyTex(bottom)),
      typed: `(${polyText(top)})/(${polyText(bottom)})`,
      form: 'number',
      top: evaluated(top, a),
      bottom: evaluated(bottom, a),
      limit: frac(n, d),
      limitReveal: [`The bottom is not zero at $x = ${a}$, so substituting is enough.`, `$${over(String(n), String(d))}${large(frac(n, d)) === over(String(n), String(d)) ? '' : ` = ${large(frac(n, d))}`}$`],
      limitSlips: [
        d2 !== 0 && { id: 'neg_power_sign', answer: frac(n2, d2), witness: `That is what comes out when the square of $${a}$ is taken as negative. A negative number times itself is positive.` },
        { id: 'lm_number_refused', answer: 'does not exist', witness: 'You said that there is no limit. Look at your first step again: it gave you something you can work out.' },
      ],
      graph: { f: (x) => valueAt(top, x) / valueAt(bottom, x), poles: zeros(bottom) },
    },
    prompt,
  )
}

// --- a zero on the bottom only --------------------------------------------------------------------------------------

/** top/bottom where only the bottom is zero at a: `other` is what multiplies x − a there, and x − a again when it is squared. */
export function poleDraft(top: Poly, a: number, other: Poly | 'squared', prompt = 0): PartsDraft {
  const squared = other === 'squared'
  const bottom = times([1, -a], squared ? [1, -a] : other)
  const bottomText = squared ? `(${factorText(a)})^2` : polyText(bottom)
  const n = valueAt(top, a)
  const f = (x: number): number => valueAt(top, x) / valueAt(bottom, x)
  const [left, right] = [Math.sign(f(a - 0.1)), Math.sign(f(a + 0.1))]
  const side = (x: number): string => `At $x = ${fixed(x, 1)}$ the top is ${roughly(valueAt(top, x))} and the bottom is ${roughly(valueAt(bottom, x))}, so the fraction is ${f(x) > 0 ? 'positive' : 'negative'}.`
  return taskDraft(
    {
      variant: squared ? 'squared factor' : 'asymptote',
      v: 'x',
      a,
      shown: over(polyTex(top), tex(bottomText)),
      typed: `(${polyText(top)})/(${bottomText})`,
      form: 'nonzero',
      top: evaluated(top, a),
      bottom: squared ? `(${putIn([1, -a], a)})^2 = 0` : evaluated(bottom, a),
      limit: left === right ? infinite(left) : 'does not exist',
      limitReveal: [side(a - 0.1), side(a + 0.1), left === right ? `Closer in, the size grows without end on both sides, with the same sign. The limit is $${infTex(left)}$.` : 'Closer in, the size grows without end, up on one side and down on the other. The limit does not exist.'],
      limitSlips: [
        ...(left === right ? [] : [infinite(left), infinite(right)].map((answer, i): PartTrap => ({ id: 'lm_one_side_taken', answer, witness: `That is what happens on the ${i === 0 ? 'left' : 'right'} of $x = ${a}$ only. Look at the other side as well.` }))),
        { id: 'lm_zero_bottom', answer: String(n), given: true, witness: `That is the top at $x = ${a}$. You left out that it is divided by a bottom that goes to zero.` },
        { id: 'lm_zero_bottom', answer: '0', given: true, witness: 'You gave zero. A fraction is zero when its top is zero, and here the zero is on the bottom.' },
      ],
      graph: { f, poles: zeros(bottom) },
    },
    prompt,
  )
}

// --- drawing the numbers --------------------------------------------------------------------------------------------

const prime = (p: Poly): boolean => p.reduce((g, c) => gcd(g, c), 0) === 1

function drawFactor(rng: Rng, kind: 'linear' | 'quadratic' | 'cubes', prompt: number): PartsDraft | null {
  const a = rng.intExcept(-5, 5, [0])
  if (kind === 'cubes') return factorDraft([1, 0, 0, -(a ** 3)], [1, -a], a, prompt)
  const q = [kind === 'linear' ? rng.pick([1, 1, 1, 2, 3]) : rng.pick([1, 1, 1, 2]), rng.intExcept(-7, 7, [0])]
  const r = kind === 'linear' ? [1] : [1, rng.intExcept(-7, 7, [0])]
  // The leftover may not be zero, and nothing more may cancel.
  if (valueAt(q, a) === 0 || valueAt(r, a) === 0 || !prime(q)) return null
  if (r.length === 2 && q[0]! * r[1]! === q[1]!) return null
  return factorDraft(times([1, -a], q), times([1, -a], r), a, prompt)
}

function drawDirect(rng: Rng, prompt: number): PartsDraft | null {
  const a = rng.intExcept(-5, 5, [0])
  const small = () => rng.int(-6, 6)
  const top = rng.chance(0.75) ? [1, rng.pick([0, 0, small()]), rng.intExcept(-9, 9, [0])] : [rng.int(2, 4), rng.intExcept(-9, 9, [0])]
  const bottom = degree(top) === 2 || rng.chance(0.4) ? [1, rng.intExcept(-6, 6, [0])] : [1, 0, rng.intExcept(-9, 9, [0])]
  const [n, d] = [valueAt(top, a), valueAt(bottom, a)]
  if (n === 0 || d === 0 || Math.abs(d / gcd(n, d)) > 6) return null
  return directDraft(top, bottom, a, prompt)
}

function drawPole(rng: Rng, squared: boolean, prompt: number): PartsDraft | null {
  const a = rng.intExcept(-5, 5, [0])
  const top = rng.chance(0.3) ? [rng.intExcept(-9, 9, [0, 1])] : [rng.pick([1, 1, 2, -1]), rng.intExcept(-9, 9, [0])]
  const other: Poly | 'squared' = squared ? 'squared' : rng.chance(0.5) ? [1, rng.intExcept(-6, 6, [0, -a])] : [1]
  const values = [a - 0.1, a, a + 0.1].map((x) => valueAt(top, x))
  if (values.some((v) => Math.sign(v) !== Math.sign(values[1]!) || Math.abs(v) < 0.5)) return null
  // A second zero that the top shares would be a hole somewhere else on the picture.
  if (Array.isArray(other) && other.length === 2 && valueAt(top, -other[1]) === 0) return null
  return poleDraft(top, a, other, prompt)
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { linear: 17, quadratic: 15, cubes: 8, conjugate: 18, fraction: 14, square: 9, direct: 10, pole: 5, squared: 4 })
  const prompt = rng.int(0, PROMPTS.length - 1)
  switch (plan) {
    case 'linear':
    case 'quadratic':
    case 'cubes':
      return drawFactor(rng, plan, prompt)
    case 'conjugate': {
      const c = rng.int(1, 7)
      return conjugateDraft(c * c - rng.int(-5, 5), c, rng.chance(0.3), prompt)
    }
    case 'fraction': {
      const c = rng.intExcept(-6, 6, [-1, 0, 1])
      const k = rng.pick([1, 1, 2, 3, 4, 5])
      const a = rng.int(-5, 5)
      return gcd(k, c) === 1 ? fractionDraft(k, c - a, c, prompt) : null
    }
    case 'square':
      return squareDraft(rng.intExcept(-9, 9, [0]), rng.pick([1, 1, 2, 3, -1]), prompt)
    case 'direct':
      return drawDirect(rng, prompt)
    default:
      return drawPole(rng, plan === 'squared', prompt)
  }
}

export const ALGEBRA: PartsTemplate = {
  id: 'lm.algebra',
  title: 'Limits by algebra',
  description: 'Substitute first. When the top and the bottom are both zero, factor, use the conjugate or combine fractions, then substitute again.',
  draw,
}
