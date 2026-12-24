/**
 * Expressions for ti.simplify and ti.verify, built from the seed. Each one starts from its simple side and is dressed up by
 * the moves the lesson teaches, so the way back is known line by line:
 *  - product:    the simple side as a product or quotient of trig functions, a square in it written as its Pythagorean partner
 *                (1 − cos²x) or as the two conjugate brackets (1 − cos x)(1 + cos x);
 *  - two terms:  G = G cos²x + G sin²x, or G sin²x = G − G cos²x, each term dressed on its own;
 *  - factor:     (sec x − cos x), (csc x − sin x) or (tan x + cot x) times or over one more function;
 *  - conjugate:  a fraction over 1 ± sin x and its relatives, and sums of two of them (verify only).
 * Everything is a power of sin x times a power of cos x underneath, so the arithmetic is on two exponents. The caller checks
 * every line with `verifyTrigStep` and draws again when one is not kept.
 */
import type { Rng } from '@/content/rng'

export interface ItemStep {
  text: string
  /** For the worked answer: what was done to get this line. */
  why: string
  /** For the hint before she has written it: never the line itself. */
  nudge: string
}

export interface TrigItem {
  expr: string
  target: string
  steps: ItemStep[]
}

type Fn = 'sin' | 'cos' | 'tan' | 'cot' | 'sec' | 'csc'
/** sin^s x · cos^c x */
type Mono = readonly [number, number]
interface Factor {
  fn: Fn
  pow: 1 | 2
  /** Below the fraction bar. */
  under: boolean
}

const MONO: Record<Fn, Mono> = { sin: [1, 0], cos: [0, 1], tan: [1, -1], cot: [-1, 1], sec: [0, -1], csc: [-1, 0] }
const FNS = Object.keys(MONO) as Fn[]
const RECIPROCAL: Record<Fn, Fn> = { sin: 'csc', csc: 'sin', cos: 'sec', sec: 'cos', tan: 'cot', cot: 'tan' }
/** fn²x as the two squares it comes from: first ∓ second. */
const PARTNER: Record<Fn, readonly [string, '−' | '+', string]> = {
  sin: ['1', '−', 'cos'],
  cos: ['1', '−', 'sin'],
  tan: ['sec', '−', '1'],
  cot: ['csc', '−', '1'],
  sec: ['1', '+', 'tan'],
  csc: ['1', '+', 'cot'],
}

const add = (a: Mono, b: Mono, times = 1): Mono => [a[0] + times * b[0], a[1] + times * b[1]]
const same = (a: Mono, b: Mono): boolean => a[0] === b[0] && a[1] === b[1]

/** "sin x", "sin²x" */
const named = (fn: string, pow = 1): string => (pow === 1 ? `${fn} x` : `${fn}²x`)
/** One side of a Pythagorean partner: "1", "cos x" or "cos²x". */
const side = (what: string, pow: 1 | 2): string => (what === '1' ? '1' : named(what, pow))

/** Factors written next to each other: "sin x cos x", "(1 / cos x)(cos x / sin x) sin x". */
function product(parts: readonly string[]): string {
  if (!parts.length) return '1'
  return parts.reduce((left, right) => (left.endsWith(')') && right.startsWith('(') ? left + right : `${left} ${right}`))
}

const isBracket = (text: string): boolean => {
  if (!text.startsWith('(') || !text.endsWith(')')) return false
  let depth = 0
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') depth++
    if (text[i] === ')') depth--
    if (depth === 0) return i === text.length - 1
  }
  return false
}
const bracketed = (text: string): string => (isBracket(text) ? text : `(${text})`)

function quotient(top: readonly string[], bottom: readonly string[]): string {
  if (!bottom.length) return product(top)
  const over = product(top)
  const under = product(bottom)
  return `${top.length > 1 ? bracketed(over) : over} / ${bottom.length > 1 ? bracketed(under) : under}`
}

/** Lowest terms in sin x and cos x: "sin²x / cos x", "1 / (sin x cos x)". */
function lowest([s, c]: Mono): string {
  const power = (fn: Fn, e: number) => (e === 0 ? [] : [named(fn, e)])
  const over = [...power('sin', Math.max(s, 0)), ...power('cos', Math.max(c, 0))]
  const under = [...power('sin', Math.max(-s, 0)), ...power('cos', Math.max(-c, 0))]
  return under.length ? `${over.length > 1 ? `(${product(over)})` : product(over)} / ${under.length > 1 ? `(${product(under)})` : product(under)}` : product(over)
}

/** One function in sin x and cos x, bracketed when it is a fraction: "cos x", "(1 / cos²x)". */
const inSines = (f: Factor): string => {
  const m = MONO[f.fn]
  const text = lowest([m[0] * f.pow, m[1] * f.pow])
  return text.includes('/') ? `(${text})` : text
}

const valueOf = (factors: readonly Factor[]): Mono => factors.reduce<Mono>((m, f) => add(m, MONO[f.fn], (f.under ? -1 : 1) * f.pow), [0, 0])

/** The names an answer can go by. Only the first seven are "a single trig function or a constant". */
const SINGLE: readonly string[] = ['1', ...FNS.map((fn) => named(fn))]
const NAMES: readonly (readonly [string, Mono])[] = [
  ['1', [0, 0]],
  ...FNS.map((fn) => [named(fn), MONO[fn]] as const),
  ...FNS.map((fn) => [named(fn, 2), [2 * MONO[fn][0], 2 * MONO[fn][1]]] as const),
  ['sin x cos x', [1, 1]],
  ['sec x csc x', [-1, -1]],
  ['sin x tan x', [2, -1]],
  ['cos x cot x', [-1, 2]],
  ['sec x tan x', [1, -2]],
  ['csc x cot x', [-2, 1]],
  ['sec²x csc²x', [-2, -2]],
]

/** This draw makes no problem; the caller draws again. */
export class NoItem extends Error {
  constructor() {
    super('no item from this draw')
  }
}

// ---------------------------------------------------------------------------
// The lines on the way back
// ---------------------------------------------------------------------------

const list = (words: readonly string[]): string => (words.length < 3 ? words.join(' and ') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`)

/** "Rewrite tan x and csc x in terms of sin x and cos x." */
function inSinesStep(text: string, factors: readonly Factor[], also = ''): ItemStep {
  const others = [...new Set(factors.filter((f) => f.fn !== 'sin' && f.fn !== 'cos').map((f) => named(f.fn, f.pow)))]
  return { text, why: `Rewrite ${list(others)} in terms of sin x and cos x.`, nudge: `Rewrite ${list(others)} in terms of sin x and cos x${also}.` }
}

/** From a product in sin x and cos x to its name: cancel, then the reciprocal or quotient identity. */
function finish(value: Mono, target: string): ItemStep[] {
  const low = lowest(value)
  const steps: ItemStep[] = [{ text: low, why: 'Write it as one fraction and cancel what the top and the bottom share.', nudge: 'Write it as one fraction, and cancel whatever the top and the bottom share.' }]
  if (low !== target) steps.push({ text: target, why: `Write ${low} as ${target}.`, nudge: 'What is left has a name: use a reciprocal or a quotient identity.' })
  return steps
}

const partnerText = (fn: Fn): string => {
  const [a, sign, b] = PARTNER[fn]
  return `(${side(a, 2)} ${sign} ${side(b, 2)})`
}
const pythagorean = (fn: Fn): Omit<ItemStep, 'text'> => ({
  why: `Use the Pythagorean identity ${partnerText(fn).slice(1, -1)} = ${named(fn, 2)}.`,
  nudge: `Look at ${partnerText(fn)}: which Pythagorean identity writes it as one square?`,
})

// ---------------------------------------------------------------------------
// Product
// ---------------------------------------------------------------------------

/** All products and quotients of `count` functions with this value. At most one factor is below the bar, and at most two are squares. */
const cache = new Map<string, Factor[][]>()
function dressings(value: Mono, count: 1 | 2 | 3): Factor[][] {
  const key = `${value.join()}:${count}`
  const kept = cache.get(key)
  if (kept) return kept
  const all: Factor[] = FNS.flatMap((fn) => ([1, 2] as const).flatMap((pow) => [false, true].map((under) => ({ fn, pow, under }))))
  const out: Factor[][] = []
  const go = (from: number, picked: Factor[]) => {
    if (picked.length === count) {
      const squares = picked.filter((f) => f.pow === 2).length
      const under = picked.filter((f) => f.under).length
      if (same(valueOf(picked), value) && under <= 1 && under < count && squares <= 2) out.push([...picked].sort((a, b) => Number(a.under) - Number(b.under)))
      return
    }
    for (let i = from; i < all.length; i++) {
      const f = all[i]!
      // The same function twice, or one beside its reciprocal, is no work: only sec²x (1 − sin²x) = 1 and the like are.
      const clash = picked.some((g) => g.fn === f.fn || (g.under === f.under ? RECIPROCAL[g.fn] === f.fn && !(count === 2 && g.pow === 2 && f.pow === 2) : false))
      if (!clash) go(i + 1, [...picked, f])
    }
  }
  go(0, [])
  cache.set(key, out)
  return out
}

function productItem(rng: Rng, value: Mono, target: string): TrigItem {
  const choices = dressings(value, rng.chance(0.3) ? 2 : 3)
  if (!choices.length) throw new NoItem()
  const factors = rng.pick(choices)
  const squares = factors.flatMap((f, i) => (f.pow === 2 ? [i] : []))
  // Two squares: one of them has to be a Pythagorean partner, or it is only a reciprocal squared.
  const partnerAt = squares.length === 2 || (squares.length === 1 && rng.chance(0.85)) ? rng.pick(squares) : -1
  const partner = partnerAt >= 0 ? factors[partnerAt]! : null
  const conjugate = partner !== null && PARTNER[partner.fn][1] === '−' && rng.chance(0.35)
  const first = partner !== null && !partner.under && rng.chance(0.5)
  const write = (bracket: string | null, how: (f: Factor) => string = (f) => named(f.fn, f.pow)): string => {
    const texts = factors.map((f, i) => ({ f, text: i === partnerAt && bracket !== null ? bracket : how(f) }))
    const over = texts.filter((t) => !t.f.under)
    if (first) over.sort((a, b) => Number(b.f === partner) - Number(a.f === partner))
    return quotient(over.map((t) => t.text), texts.filter((t) => t.f.under).map((t) => t.text))
  }
  const steps: ItemStep[] = []
  let expr = write(null)
  if (partner) {
    const square = expr
    expr = write(partnerText(partner.fn))
    if (conjugate) {
      const [a, , b] = PARTNER[partner.fn]
      const [plus, minus] = [`(${side(a, 1)} + ${side(b, 1)})`, `(${side(a, 1)} − ${side(b, 1)})`]
      steps.push({ text: expr, why: 'Multiply the two brackets: (a − b)(a + b) = a² − b².', nudge: 'The two brackets are conjugates. Multiply them: the middle terms cancel and a difference of squares is left.' })
      const pair = rng.chance(0.5) ? plus + minus : minus + plus
      // A pair of brackets under the bar, or beside another bracket, stays together.
      expr = write(partner.under ? `(${pair})` : pair)
    }
    steps.push({ text: square, ...pythagorean(partner.fn) })
  }
  const sines = write(null, inSines)
  if (factors.some((f) => f.fn !== 'sin' && f.fn !== 'cos')) steps.push(inSinesStep(sines, factors))
  steps.push(...finish(value, target))
  return { expr, target, steps }
}

// ---------------------------------------------------------------------------
// Two terms
// ---------------------------------------------------------------------------

/** One term of a sum: a function, a square, or a product of two functions. */
function term(rng: Rng, value: Mono): Factor[] {
  const flat = [...dressings(value, 1), ...dressings(value, 2).filter((fs) => fs.every((f) => !f.under && f.pow === 1))]
  if (!flat.length) throw new NoItem()
  return rng.pick(flat)
}
const termText = (factors: readonly Factor[]): string => product(factors.map((f) => named(f.fn, f.pow)))
/** Plain factors first: "sin x (sin x / cos x)". */
const termInSines = (factors: readonly Factor[]): string => product(factors.map(inSines).sort((a, b) => Number(a.startsWith('(')) - Number(b.startsWith('('))))

const OVER: readonly Mono[] = [[0, 0], [0, -1], [-1, 0], [-1, -1], [0, -2], [-2, 0]]
/** `top` over the common denominator of G = 1/(…): "(1 − cos²x) / cos x". */
function overCommon(top: string, g: Mono): string {
  if (same(g, [0, 0])) return top
  const under = lowest([-g[0], -g[1]])
  return `${/ [+−] /.test(top) ? `(${top})` : top} / ${g[0] && g[1] ? `(${under})` : under}`
}
const combine: Omit<ItemStep, 'text'> = { why: 'Write both terms over one common denominator.', nudge: 'Write the two terms over one common denominator, then add or subtract the tops.' }
const collect: Omit<ItemStep, 'text'> = { why: 'Simplify each term.', nudge: 'Cancel inside each term first.' }

function twoTermItem(rng: Rng, target: string, value: Mono): TrigItem {
  const plus = value[0] <= 0 && value[1] <= 0 && rng.chance(0.5)
  // plus: value = G, from G cos² + G sin². minus: value = G·kept², from G − G·other².
  const kept: Fn = rng.pick(['sin', 'cos'] as const)
  const other: Fn = kept === 'sin' ? 'cos' : 'sin'
  const g = plus ? value : add(value, MONO[kept], -2)
  if (!OVER.some((m) => same(m, g))) throw new NoItem()
  const [a, b] = [plus ? term(rng, add(g, MONO[kept], 2)) : same(g, [0, 0]) ? [] : term(rng, g), term(rng, add(g, MONO[other], 2))]
  if (a.length + b.length > 4) throw new NoItem()
  const sign = plus ? '+' : '−'
  const write = (how: (fs: readonly Factor[]) => string) => `${how(a)} ${sign} ${how(b)}`
  const square = plus ? '1' : named(kept, 2)
  const top = plus ? `${named(kept, 2)} + ${named(other, 2)}` : `1 − ${named(other, 2)}`
  const factors = [...a, ...b]
  if (factors.every((f) => f.fn === 'sin' || f.fn === 'cos')) throw new NoItem()
  const steps: ItemStep[] = [
    inSinesStep(write(termInSines), factors),
    { text: overCommon(top, g), ...(same(g, [0, 0]) ? collect : combine) },
    {
      text: overCommon(square, g),
      why: `Use the Pythagorean identity ${top} = ${square}.`,
      nudge: 'The top is one side of a Pythagorean identity. Which one?',
    },
    ...finish(value, target),
  ]
  return { expr: write(termText), target, steps }
}

// ---------------------------------------------------------------------------
// A factor beside two terms
// ---------------------------------------------------------------------------

const INNER = [
  { text: 'sec x − cos x', sines: '(1 / cos x) − cos x', one: '(1 − cos²x) / cos x', square: 'sin²x', under: 'cos x', value: [2, -1] as Mono, fns: ['sec'] as Fn[] },
  { text: 'csc x − sin x', sines: '(1 / sin x) − sin x', one: '(1 − sin²x) / sin x', square: 'cos²x', under: 'sin x', value: [-1, 2] as Mono, fns: ['csc'] as Fn[] },
  { text: 'tan x + cot x', sines: '(sin x / cos x) + (cos x / sin x)', one: '(sin²x + cos²x) / (sin x cos x)', square: '1', under: '(sin x cos x)', value: [-1, -1] as Mono, fns: ['tan', 'cot'] as Fn[] },
] as const

function factorItem(rng: Rng, value: Mono, target: string): TrigItem {
  const choices = INNER.flatMap((inner) =>
    FNS.flatMap((fn) => [false, true].map((under) => ({ inner, outer: { fn, pow: 1, under } as Factor }))).filter(({ outer }) => same(add(inner.value, MONO[outer.fn], outer.under ? -1 : 1), value)),
  )
  if (!choices.length) throw new NoItem()
  const { inner, outer } = rng.pick(choices)
  const after = rng.chance(0.5)
  const write = (middle: string, factor: string) => (outer.under ? `(${middle}) / ${factor}` : after ? product([`(${middle})`, factor]) : product([factor, `(${middle})`]))
  const h = inSines(outer)
  const steps: ItemStep[] = [
    inSinesStep(write(inner.sines, h), [...inner.fns.map((fn) => ({ fn, pow: 1, under: false }) as Factor), outer]),
    { text: write(inner.one, h), ...combine },
    { text: write(`${inner.square} / ${inner.under}`, h), why: `Use the Pythagorean identity ${inner.one.slice(1, inner.one.indexOf(')'))} = ${inner.square}.`, nudge: 'The top of the first fraction is one side of a Pythagorean identity. Which one?' },
    ...finish(value, target),
  ]
  return { expr: write(inner.text, named(outer.fn)), target, steps }
}

// ---------------------------------------------------------------------------
// Conjugates under the bar
// ---------------------------------------------------------------------------

/** first² − second² = root² (root = null: 1). */
const CONJUGATES: readonly { first: string; second: string; root: Fn | null }[] = [
  { first: '1', second: 'sin', root: 'cos' },
  { first: '1', second: 'cos', root: 'sin' },
  { first: 'sec', second: '1', root: 'tan' },
  { first: 'csc', second: '1', root: 'cot' },
  { first: 'sec', second: 'tan', root: null },
  { first: 'csc', second: 'cot', root: null },
]

function conjugateItem(rng: Rng): TrigItem {
  const { first, second, root } = rng.pick(CONJUGATES)
  const [a, b] = [side(first, 1), side(second, 1)]
  const squares = `${side(first, 2)} − ${side(second, 2)}`
  const byIdentity = { why: `Use the Pythagorean identity ${squares} = ${root ? named(root, 2) : '1'}.`, nudge: 'The bottom is now a difference of two squares. Which Pythagorean identity writes it as one square or as a number?' }
  const difference = { why: 'Multiply the brackets on the bottom: (a − b)(a + b) = a² − b².', nudge: 'Multiply the two brackets on the bottom. They are conjugates, so a difference of squares is left.' }
  const minus = rng.chance(0.5)
  const [under, over] = minus ? [`(${a} − ${b})`, `(${a} + ${b})`] : [`(${a} + ${b})`, `(${a} − ${b})`]
  const plain = over.slice(1, -1)
  const byConjugate = { why: `Multiply the top and the bottom by the conjugate ${plain}.`, nudge: `The bottom is ${under.slice(1, -1)}. Multiply the top and the bottom by its conjugate.` }

  if (root && first === '1' && rng.chance(0.5)) {
    // Two fractions over conjugate brackets: 2/root², or 2/root with root on both tops.
    const top = rng.chance(0.5) ? named(root) : '1'
    const each = (bracket: string) => (top === '1' ? bracket.slice(1, -1) : `${top} ${bracket}`)
    const name = named(RECIPROCAL[root], top === '1' ? 2 : 1)
    const twice = top === '1' ? '2' : `(2 ${top})`
    return {
      expr: `${top} / ${under} + ${top} / ${over}`,
      target: `2 ${name}`,
      steps: [
        { text: `(${each(over)} + ${each(under)}) / (${under}${over})`, why: 'Write both fractions over the product of the two bottoms.', nudge: 'Write the two fractions over one common denominator: the product of the two bottoms.' },
        { text: `${twice} / (${squares})`, why: 'Add on the top, and multiply the conjugate brackets on the bottom.', nudge: 'Collect like terms on the top, and multiply the two conjugate brackets on the bottom.' },
        { text: `${twice} / ${named(root, 2)}`, ...byIdentity },
        { text: `2 ${name}`, why: `Use the reciprocal identity 1 / ${named(root)} = ${named(RECIPROCAL[root])}.`, nudge: 'Cancel what you can, then use a reciprocal identity.' },
      ],
    }
  }

  if (!root) {
    return {
      expr: `1 / ${under}`,
      target: plain,
      steps: [
        { text: `${over} / (${under}${over})`, ...byConjugate },
        { text: `${over} / (${squares})`, ...difference },
        { text: plain, ...byIdentity },
      ],
    }
  }

  const pow = rng.pick([1, 1, 2] as const)
  const top = named(root, pow)
  const steps: ItemStep[] = [
    { text: `(${top} ${over}) / (${under}${over})`, ...byConjugate },
    { text: `(${top} ${over}) / (${squares})`, ...difference },
    { text: `(${top} ${over}) / ${named(root, 2)}`, ...byIdentity },
  ]
  if (pow === 2) return { expr: `${top} / ${under}`, target: plain, steps: [...steps, { text: plain, why: `Cancel ${top}.`, nudge: 'The top and the bottom share a factor. Cancel it.' }] }
  const one = `${over} / ${top}`
  steps.push({ text: one, why: `Cancel one ${top}.`, nudge: 'The top and the bottom share a factor. Cancel it.' })
  if (first === '1' && rng.chance(0.5)) {
    const split = `${named(RECIPROCAL[root])} ${minus ? '+' : '−'} ${root === 'cos' ? 'tan x' : 'cot x'}`
    steps.push({ text: split, why: `Split the fraction in two: ${one} = ${split}.`, nudge: 'Split it into two fractions over the same bottom. Each of them has a name.' })
    return { expr: `${top} / ${under}`, target: split, steps }
  }
  return { expr: `${top} / ${under}`, target: one, steps }
}

/** One expression with the way back to its simple side. Throws NoItem when the draw makes no problem. */
export function drawTrigItem(kind: 'simplify' | 'verify', rng: Rng): TrigItem {
  const which = rng.next()
  if (kind === 'verify' && which < 0.22) return conjugateItem(rng)
  const targets = kind === 'simplify' ? NAMES.filter(([name]) => SINGLE.includes(name)) : NAMES
  // The kind of expression stays while the simple side is drawn again: few of them suit two terms.
  for (let n = 0; n < 40; n++) {
    const [target, value] = rng.pick(targets)
    try {
      return which < 0.6 ? productItem(rng, value, target) : which < 0.85 ? twoTermItem(rng, target, value) : factorItem(rng, value, target)
    } catch (e) {
      if (!(e instanceof NoItem)) throw e
    }
  }
  throw new NoItem()
}
