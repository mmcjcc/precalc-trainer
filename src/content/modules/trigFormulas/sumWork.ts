/**
 * The work of ta.sumdiff, line by line, with the numbers of the item: the angle as a sum or difference, the formula with
 * her two angles in it, and the value (multiplied out, the roots cleared from the bottom, the reciprocal at the end).
 * Every value here is exact. The last one is the catalog's own, and a line whose value would differ from it throws.
 */
import type { TrigFn } from '@/engine/trig'
import { m } from '../trig/text'

export type Base = 'sin' | 'cos' | 'tan'

export interface Split {
  a: number
  b: number
  op: '+' | '-'
}

export const RADIAN: Record<15 | 75 | 105 | 165, string> = {
  15: '\\frac{\\pi}{12}',
  75: '\\frac{5\\pi}{12}',
  105: '\\frac{7\\pi}{12}',
  165: '\\frac{11\\pi}{12}',
}

export function splitLabel(s: Split): string {
  const sign = s.op === '+' ? '+' : '−'
  return `${s.a}° ${sign} ${s.b}°`
}

export function splitWork(item: { deg: number; unit: 'deg' | 'rad'; split: Split }): string[] {
  const { deg, unit, split } = item
  const twelfths = deg / 15
  return [
    ...(unit === 'rad' ? [`In degrees, ${m(RADIAN[deg as 15])} is ${twelfths === 1 ? '' : `${twelfths} · `}180° ÷ 12 = ${deg}°.`] : []),
    `${deg}° = ${splitLabel(split)}, and the values for ${split.a}° and ${split.b}° are on the unit circle.`,
  ]
}

const FORMULA: Record<Base, Record<'+' | '-', string>> = {
  sin: { '+': '\\sin(A + B) = \\sin A\\cos B + \\cos A\\sin B', '-': '\\sin(A - B) = \\sin A\\cos B - \\cos A\\sin B' },
  cos: { '+': '\\cos(A + B) = \\cos A\\cos B - \\sin A\\sin B', '-': '\\cos(A - B) = \\cos A\\cos B + \\sin A\\sin B' },
  tan: { '+': '\\tan(A + B) = \\frac{\\tan A + \\tan B}{1 - \\tan A\\tan B}', '-': '\\tan(A - B) = \\frac{\\tan A - \\tan B}{1 + \\tan A\\tan B}' },
}

/** `written`: the formula with the two angles in it, as the right choice shows it. */
export function formulaWork(fn: TrigFn, base: Base, s: Split, written: string): string[] {
  return [
    ...(fn === base ? [] : [`${fn} is 1 over ${base}, so find ${base} first.`]),
    `${m(FORMULA[base][s.op])}.`,
    `With A = ${s.a}° and B = ${s.b}°: ${written}.`,
  ]
}

/** A sine or cosine from the unit circle: sign · √root / 2. */
interface Half {
  sign: 1 | -1
  root: 1 | 2 | 3
}
const h = (sign: 1 | -1, root: 1 | 2 | 3): Half => ({ sign, root })
const SIN: Record<number, Half> = { 30: h(1, 1), 45: h(1, 2), 60: h(1, 3), 120: h(1, 3), 135: h(1, 2), 150: h(1, 1) }
const COS: Record<number, Half> = { 30: h(1, 3), 45: h(1, 2), 60: h(1, 1), 120: h(-1, 1), 135: h(-1, 2), 150: h(-1, 3) }

const rootTex = (n: number) => (n === 1 ? '1' : `\\sqrt{${n}}`)

function halfTex(v: Half): string {
  const body = `\\frac{${rootTex(v.root)}}{2}`
  return v.sign < 0 ? `\\left(-${body}\\right)` : body
}

/** "(√6+√2)/4", "-(√6-√2)" or "√3-2" as TeX. */
function exactTeX(text: string): string {
  const roots = (s: string) => s.replace(/√(\d+)/g, '\\sqrt{$1}').replace(/([+-])/g, (sign, _s, at: number) => (at === 0 ? sign : ` ${sign} `))
  const over = /^(-?)\((.+)\)\/(\d+)$/.exec(text)
  if (over) return `${over[1]}\\frac{${roots(over[2]!)}}{${over[3]}}`
  const minus = /^-\((.+)\)$/.exec(text)
  return minus ? `-(${roots(minus[1]!)})` : roots(text)
}

function near(a: number, b: number, what: string): void {
  if (Math.abs(a - b) > 1e-9 * Math.max(1, Math.abs(b))) throw new Error(`${what}: the work gives ${a}, the answer is ${b}`)
}

/** sin or cos: two products over 4, one with √6 and one with √2. */
function sinCosWork(fn: TrigFn, base: 'sin' | 'cos', deg: number, s: Split, exact: Record<string, string>): string[] {
  const [A, B] = [s.a, s.b]
  const pairs: [Half, Half][] = base === 'sin' ? [[SIN[A]!, COS[B]!], [COS[A]!, SIN[B]!]] : [[COS[A]!, COS[B]!], [SIN[A]!, SIN[B]!]]
  // sin(A ± B) keeps the sign between the angles, cos(A ± B) turns it round.
  const middle: 1 | -1 = (s.op === '+') === (base === 'sin') ? 1 : -1
  const products = pairs.map(([x, y], i) => ({ sign: x.sign * y.sign * (i === 1 ? middle : 1), root: x.root * y.root }))
  const put = `${halfTex(pairs[0]![0])} \\cdot ${halfTex(pairs[0]![1])} ${middle > 0 ? '+' : '-'} ${halfTex(pairs[1]![0])} \\cdot ${halfTex(pairs[1]![1])}`
  const sum = products.map((p, i) => `${p.sign < 0 ? (i ? '- ' : '-') : i ? '+ ' : ''}\\frac{${rootTex(p.root)}}{4}`).join(' ')
  const value = products.reduce((t, p) => t + (p.sign * Math.sqrt(p.root)) / 4, 0)
  near(value, Math[base]((deg * Math.PI) / 180), `${base} ${deg}°`)
  const baseText = exact[`${base}${deg}`]!
  const lines = [`Put in the values: ${m(`${put} = ${sum}`)}.`, `So ${m(`\\${base} ${deg}^{\\circ} = ${exactTeX(baseText)}`)}.`]
  if (fn === base) return lines
  const six = products.find((p) => p.root === 6)!.sign
  const two = products.find((p) => p.root === 2)!.sign
  const [over, times, below] =
    six > 0
      ? [`\\frac{4}{\\sqrt{6} ${two > 0 ? '+' : '-'} \\sqrt{2}}`, `\\sqrt{6} ${two > 0 ? '-' : '+'} \\sqrt{2}`, '6 - 2']
      : two > 0
        ? ['\\frac{4}{\\sqrt{2} - \\sqrt{6}}', '\\sqrt{2} + \\sqrt{6}', '2 - 6']
        : ['-\\frac{4}{\\sqrt{6} + \\sqrt{2}}', '\\sqrt{6} - \\sqrt{2}', '6 - 2']
  return [
    ...lines,
    `${fn} is 1 over that: ${m(over!)}.`,
    `To clear the roots from the bottom, multiply top and bottom by ${m(times!)}: ${m(`${over!.startsWith('-') ? '-' : ''}\\frac{4(${times})}{${below}} = ${exactTeX(exact[`${fn}${deg}`]!)}`)}.`,
  ]
}

/** p + q√3 with whole p and q. */
interface Lin {
  p: number
  q: number
}

function linTex({ p, q }: Lin): string {
  const root = Math.abs(q) === 1 ? '\\sqrt{3}' : `${Math.abs(q)}\\sqrt{3}`
  if (q === 0) return String(p)
  if (p === 0) return `${q < 0 ? '-' : ''}${root}`
  return `${p} ${q < 0 ? '-' : '+'} ${root}`
}

const linNum = ({ p, q }: Lin) => p + q * Math.sqrt(3)

/** Tangents in thirds of p + q√3: tan 30° = √3/3 is q = 1, tan 45° = 1 is p = 3. */
const TAN: Record<number, { third: Lin; tex: string }> = {
  30: { third: { p: 0, q: 1 }, tex: '\\frac{\\sqrt{3}}{3}' },
  45: { third: { p: 3, q: 0 }, tex: '1' },
  60: { third: { p: 0, q: 3 }, tex: '\\sqrt{3}' },
  120: { third: { p: 0, q: -3 }, tex: '-\\sqrt{3}' },
  135: { third: { p: -3, q: 0 }, tex: '-1' },
  150: { third: { p: 0, q: -1 }, tex: '-\\frac{\\sqrt{3}}{3}' },
}

/** The conjugate step: top over bottom, multiplied by the bottom with its root's sign turned. */
function cleared(top: Lin, bottom: Lin): { times: Lin; top: Lin; bottom: number; bottomTex: string } {
  const times = { p: bottom.p, q: -bottom.q }
  return {
    times,
    top: { p: top.p * times.p + 3 * top.q * times.q, q: top.p * times.q + top.q * times.p },
    bottom: bottom.p * bottom.p - 3 * bottom.q * bottom.q,
    bottomTex: `${bottom.p * bottom.p} - ${3 * bottom.q * bottom.q}`,
  }
}

function tanWork(fn: TrigFn, deg: number, s: Split, exact: Record<string, string>): string[] {
  const A = TAN[s.a]!
  const B = TAN[s.b]!
  const plus = s.op === '+'
  const flip = (tex: string) => (tex.startsWith('-') ? tex.slice(1) : `-${tex}`)
  const join = (x: string, y: string) => `${x} ${y.startsWith('-') ? '-' : '+'} ${y.replace(/^-/, '')}`
  // One of the two tangents is 1 or −1, so the product is the other one, with that sign.
  const unit = A.third.q === 0 ? A : B
  const rest = unit === A ? B : A
  const product = unit.third.p > 0 ? rest.tex : flip(rest.tex)
  const topTex = join(A.tex, plus ? B.tex : flip(B.tex))
  const bottomTex = join('1', plus ? flip(product) : product)
  const side = plus ? 1 : -1
  const sign = unit.third.p > 0 ? 1 : -1
  let top: Lin = { p: A.third.p + side * B.third.p, q: A.third.q + side * B.third.q }
  let bottom: Lin = { p: 3 - side * sign * rest.third.p, q: -side * sign * rest.third.q }
  const thirds = [top.p, top.q, bottom.p, bottom.q].some((n) => n % 3 !== 0)
  if (!thirds) {
    top = { p: top.p / 3, q: top.q / 3 }
    bottom = { p: bottom.p / 3, q: bottom.q / 3 }
  }
  const c = cleared(top, bottom)
  const value = exact[`tan${deg}`]!
  near(linNum(top) / linNum(bottom), Math.tan((deg * Math.PI) / 180), `tan ${deg}°`)
  near(linNum(c.top) / c.bottom, Math.tan((deg * Math.PI) / 180), `tan ${deg}° cleared`)
  const lines = [
    `${m(`\\tan ${s.a}^{\\circ} = ${A.tex}`)} and ${m(`\\tan ${s.b}^{\\circ} = ${B.tex}`)}, so the top is ${m(topTex)} and the bottom is ${m(bottomTex)}.`,
    ...(thirds ? [`Multiply top and bottom by 3: ${m(`\\frac{${linTex(top)}}{${linTex(bottom)}}`)}.`] : []),
    `To clear the root from the bottom, multiply top and bottom by ${m(linTex(c.times))}: ${m(`\\frac{${linTex(c.top)}}{${c.bottomTex}} = \\frac{${linTex(c.top)}}{${c.bottom}}`)}.`,
    `So ${m(`\\tan ${deg}^{\\circ} = ${exactTeX(value)}`)}.`,
  ]
  if (fn === 'tan') return lines
  const tan: Lin = { p: c.top.p / c.bottom, q: c.top.q / c.bottom }
  const r = cleared({ p: 1, q: 0 }, tan)
  near(linNum(r.top) / r.bottom, 1 / Math.tan((deg * Math.PI) / 180), `cot ${deg}°`)
  return [
    ...lines,
    `cot is 1 over that. Multiply top and bottom by ${m(linTex(r.times))} to clear the root: ${m(`\\frac{${linTex(r.top)}}{${r.bottomTex}} = ${exactTeX(exact[`cot${deg}`]!)}`)}.`,
  ]
}

export function valueWork(fn: TrigFn, base: Base, deg: number, s: Split, exact: Record<string, string>): string[] {
  return base === 'tan' ? tanWork(fn, deg, s, exact) : sinCosWork(fn, base, deg, s, exact)
}
