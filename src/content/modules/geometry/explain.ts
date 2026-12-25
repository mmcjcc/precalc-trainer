/**
 * Worked lines for right-triangle ratios, tangents and circle equations: the way from the given numbers to the answer.
 * Every sentence starts with a capital letter and no number follows "a", as the gate of these units asks of all text.
 */
import type { RtFn, RtRole } from '@/engine/trig'
import type { GeoQty } from './answer'
import { atX, formatLin, showNum, showPt, type Lin } from './expr'
import { gcdN, isWholeQ, qSay, roundedText, squareQ, type Places } from './unit7Build'
import { circleEq, sqTerm } from './unit8Build'

const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1)

// --- ratios of a right triangle ------------------------------------------------------------------------------

/** The acute angle, and the sides by their letters as that angle sees them. */
export interface SeenFrom {
  A: string
  opp: string
  adj: string
  hyp: string
}

const WORD: Record<RtFn, string> = { sin: 'sine', cos: 'cosine', tan: 'tangent' }
const TOP: Record<RtFn, RtRole> = { sin: 'opp', cos: 'adj', tan: 'opp' }
const BOTTOM: Record<RtFn, RtRole> = { sin: 'hyp', cos: 'hyp', tan: 'adj' }
const OVER: Record<RtFn, string> = { sin: 'opposite over hypotenuse', cos: 'adjacent over hypotenuse', tan: 'opposite over adjacent' }

function role(t: SeenFrom, side: RtRole): string {
  if (side === 'opp') return `${t.opp} is across from angle ${t.A}, so it is the opposite leg.`
  if (side === 'adj') return `${t.adj} is the leg that touches angle ${t.A}, so it is the adjacent leg.`
  return `${t.hyp} is across from the right angle, so it is the hypotenuse.`
}

/** The two sides of the ratio, top first. */
const roles = (t: SeenFrom, fn: RtFn) => `${role(t, TOP[fn])} ${role(t, BOTTOM[fn])}`

/** "20/52", "4/(2√13)", "(2√21)/10". */
function over(top: GeoQty, bottom: GeoQty): string {
  const wrapped = (q: GeoQty) => (q.rad > 1 && q.n !== 1 ? `(${qSay(q)})` : qSay(q))
  return `${wrapped(top)}/${wrapped(bottom)}`
}

/** From the ratio of two sides (whole numbers, or one of them k√m) to lowest terms. */
function lowest(name: string, top: GeoQty, bottom: GeoQty, answer: GeoQty): string[] {
  const g = gcdN(top.n, bottom.n)
  const done = `${name} = ${qSay(answer)}`
  if (bottom.rad === 1) return [g > 1 ? `Divide the top and the bottom by ${g}: ${done}.` : `The top and the bottom share no factor, so ${done} is in lowest terms.`]
  const [a, b] = [{ ...top, n: top.n / g }, { ...bottom, n: bottom.n / g }]
  return [...(g > 1 ? [`Divide the top and the bottom by ${g}: ${over(a, b)}.`] : []), `Multiply the top and the bottom by √${b.rad}, so that no root is left below: ${done}.`]
}

export function ratioLines(t: SeenFrom, fn: RtFn, sides: { opp: GeoQty; adj: GeoQty; hyp: GeoQty }, answer: GeoQty): string[] {
  const [top, bottom] = [TOP[fn], BOTTOM[fn]]
  const name = `${fn} ${t.A}`
  return [roles(t, fn), `${capital(WORD[fn])} is ${OVER[fn]}: ${name} = ${t[top]}/${t[bottom]} = ${over(sides[top], sides[bottom])}.`, ...lowest(name, sides[top], sides[bottom], answer)]
}

export const whichLines = (t: SeenFrom, fn: RtFn): string[] => [roles(t, fn), `${capital(OVER[fn])} is the ${WORD[fn]} ratio.`]

/** The unrounded value with enough places to round it right: two more than asked, more when it is close to a half. */
function unrounded(value: number, places: Places, answerText: string): string {
  let digits = places + 2
  while (digits < places + 5 && roundedText(Number(value.toFixed(digits)), places) !== answerText) digits++
  return value.toFixed(digits)
}

/** A side x from an angle and the side `value`: the ratio with the numbers, solved for x, then the keys. */
export function sideLines(t: SeenFrom, fn: RtFn, o: { onTop: boolean; deg: number; value: number; exact: number; places: 1 | 2; answerText: string }): string[] {
  const ratio = `${fn} ${o.deg}°`
  return [
    roles(t, fn),
    o.onTop
      ? `${capital(WORD[fn])} is ${OVER[fn]}, so ${ratio} = x/${o.value}. Multiply both sides by ${o.value}: x = ${o.value} · ${ratio}.`
      : `${capital(WORD[fn])} is ${OVER[fn]}, so ${ratio} = ${o.value}/x. Multiply by x and divide by ${ratio}: x = ${o.value}/${ratio}.`,
    `On the calculator, in DEGREE mode: ${o.value} ${o.onTop ? '×' : '÷'} ${fn.toUpperCase()}(${o.deg}), then ENTER.`,
    `That is about ${unrounded(o.exact, o.places, o.answerText)}, so ${t[o.onTop ? TOP[fn] : BOTTOM[fn]]} = ${o.answerText} to the nearest ${o.places === 2 ? 'hundredth' : 'tenth'}.`,
  ]
}

/** The angle from two sides: the ratio with the numbers, the inverse, then the keys. */
export function angleLines(t: SeenFrom, fn: RtFn, o: { top: number; bottom: number; exact: number; places: Places; answerText: string }): string[] {
  const key = fn.toUpperCase()
  return [
    roles(t, fn),
    `${capital(WORD[fn])} is ${OVER[fn]}, so ${fn} ${t.A} = ${o.top}/${o.bottom}. The inverse gives the angle: ${fn}⁻¹(${o.top}/${o.bottom}).`,
    `On the calculator, in DEGREE mode: 2nd ${key}, which prints ${key}⁻¹(, then ${o.top} ÷ ${o.bottom}) and ENTER.`,
    `That is about ${unrounded(o.exact, o.places, o.answerText)}, so angle ${t.A} measures ${o.answerText}° to the nearest ${o.places === 0 ? 'degree' : 'tenth of a degree'}.`,
  ]
}

// --- tangents ------------------------------------------------------------------------------------------------

/** The square root of a whole number, simplified: "√144 = 12.", "√52 = √(4 · 13) = 2√13.", or why it stays a root. */
function root(q: GeoQty): string {
  const [square] = squareQ(q)
  if (isWholeQ(q)) return `√${square} = ${q.n}.`
  if (q.n > 1) return `√${square} = √(${q.n * q.n} · ${q.rad}) = ${qSay(q)}.`
  return `√${square}. No square number above 1 divides ${square}, so it stays a root.`
}

/** The right triangle O, T, P with its right angle at T: two sides give the third. */
export function tangentLines(p: string, ask: 'tan' | 'rad' | 'hyp', first: number, second: number, answer: GeoQty): string[] {
  const [tan, hyp] = [`${p}T`, `O${p}`]
  const [name, a, b] = ask === 'tan' ? ([tan, hyp, 'OT'] as const) : ask === 'rad' ? (['OT', hyp, tan] as const) : ([hyp, 'OT', tan] as const)
  const sign = ask === 'hyp' ? '+' : '−'
  const [x, y] = [first * first, second * second]
  return [
    `The tangent meets the radius at a right angle at T, so O${p} is the hypotenuse of triangle OT${p}.`,
    `${ask === 'hyp' ? 'Add the squares of the legs' : 'Subtract the square of the leg'}: ${name}² = ${a}² ${sign} ${b}² = ${first}² ${sign} ${second}² = ${x} ${sign} ${y} = ${ask === 'hyp' ? x + y : x - y}.`,
    `Take the square root: ${name} = ${root(answer)}`,
  ]
}

/** Three lengths, and where their right angle is: at T for a tangent, at the center for no tangent. */
export function isTangentLines(p: string, ot: number, pt: number, op: number): string[] {
  const yes = op > pt
  const [short, long] = yes ? ([pt, op] as const) : ([op, pt] as const)
  return [
    `Test the squares: ${ot}² + ${short}² = ${ot * ot} + ${short * short} = ${long * long}, and ${long}² = ${long * long}. So this is a right triangle.`,
    `Its right angle is across from the longest side, ${yes ? `O${p}` : `${p}T`}. That is at ${yes ? 'T, where the radius ends on the circle' : 'O, the center'}.`,
    yes ? `A line at a right angle to a radius at that end is a tangent, so yes: ${p}T is a tangent.` : `A tangent needs the right angle at T, so no: ${p}T is not a tangent.`,
  ]
}

/** Two expressions for the same length: equal, solved, and put back in. */
export function sameLengthLines(e1: Lin, e2: Lin, x: number, length: number): string[] {
  const [small, big] = e1.a < e2.a ? [e1, e2] : [e2, e1]
  const rest = { a: big.a - small.a, b: big.b }
  // "24 = 3x + 18" still needs 24 − 18 = 6; "4 = 2x" and "0 = x − 8" do not.
  const work = small.b === 0 || rest.b === 0 ? '' : `${showNum(small.b)} ${rest.b < 0 ? '+' : '−'} ${Math.abs(rest.b)} = `
  return [
    `Two tangent segments from the same point are congruent, so ${formatLin(e1)} = ${formatLin(e2)}.`,
    `Take ${formatLin({ a: small.a, b: 0 })} from both sides: ${showNum(small.b)} = ${formatLin(rest)}. ${rest.a > 1 && rest.b !== 0 ? `Then ${rest.a}x = ${work}${showNum(small.b - rest.b)}, so x = ${x}.` : `So x = ${work}${x}.`}`,
    `Put x = ${x} back in: ${atX(e1, x)} and ${atX(e2, x)}. Each tangent segment is ${length}.`,
  ]
}

// --- the equation of a circle --------------------------------------------------------------------------------

/** "x² + 6x" */
const group = (v: string, coefficient: number) => `${v}² ${coefficient < 0 ? '−' : '+'} ${Math.abs(coefficient)}${v}`

/** x² + y² + dx + ey + f = 0 with center (h, k): the center from the halves. The radius is the next part. */
export function completeCenterLines(h: number, k: number): string[] {
  const [x, y] = [group('x', -2 * h), group('y', -2 * k)]
  return [
    `Put the x terms together and the y terms together: ${x} and ${y}.`,
    `Half of each coefficient goes into the square: ${x} is the start of ${sqTerm('x', h)}, and ${y} is the start of ${sqTerm('y', k)}.`,
    `Standard form is (x − h)² + (y − k)² = r², so both signs change: the center is ${showPt(h, k)}.`,
  ]
}

export function completeRadiusLines(h: number, k: number, r: number): string[] {
  const f = h * h + k * k - r * r
  const moved = showNum(f === 0 ? 0 : -f)
  return [
    `${f === 0 ? 'There is no plain number to move' : `Move the ${Math.abs(f)} to the other side`}: ${group('x', -2 * h)} + ${group('y', -2 * k)} = ${moved}.`,
    `To complete the squares, add ${Math.abs(h)}² = ${h * h} and ${Math.abs(k)}² = ${k * k} on both sides. The right side becomes ${moved} + ${h * h} + ${k * k} = ${r * r}.`,
    `Now ${circleEq(h, k, r * r)}. The right side is the radius squared, and √${r * r} = ${r}, so the radius is ${r}.`,
  ]
}

/** (h, k) read off the standard form. */
export function readCenterLines(h: number, k: number): string[] {
  const read = (v: string, name: string, c: number) => (c < 0 ? `${sqTerm(v, c)} is the same as (${v} − (${showNum(c)}))², so ${name} = ${showNum(c)}` : `${sqTerm(v, c)} gives ${name} = ${c}`)
  return [
    'Compare with standard form, (x − h)² + (y − k)² = r²: h and k are the numbers that are subtracted.',
    `Here ${read('x', 'h', h)}.`,
    `And ${read('y', 'k', k)}. The center is ${showPt(h, k)}.`,
  ]
}

export const readRadiusLines = (r: number): string[] => [`In standard form the right side is r², so r² = ${r * r}.`, `Take the square root: r = √${r * r} = ${r}, so the radius is ${r}.`]

interface Spot {
  letter: string
  at: { x: number; y: number }
}

/** From the center straight across or straight up to a point. */
function straight(h: number, k: number, { letter, at }: Spot): { text: string; distance: number } {
  const [v, from, to] = at.y === k ? (['x', h, at.x] as const) : (['y', k, at.y] as const)
  return { text: `From the center ${showPt(h, k)} to ${letter} ${showPt(at.x, at.y)} only ${v} changes, from ${showNum(from)} to ${showNum(to)}`, distance: Math.abs(to - from) }
}

export function writeEquationLines(h: number, k: number, r: number, point: Spot | null): string[] {
  return [
    ...(point ? [`The radius reaches from the center to the circle. ${straight(h, k, point).text}, so the radius is ${r}.`] : []),
    `Put the center ${showPt(h, k)} into (x − h)² + (y − k)²: that is ${sqTerm('x', h)} + ${sqTerm('y', k)}.`,
    `The right side is the radius squared, ${r}² = ${r * r}, so the equation is ${circleEq(h, k, r * r)}.`,
  ]
}

export function whereLines(h: number, k: number, r: number, point: Spot): string[] {
  const { text, distance } = straight(h, k, point)
  return [
    `The equation gives the center ${showPt(h, k)} and the radius √${r * r} = ${r}.`,
    `${text}, so the distance is ${distance}.`,
    distance === r ? `The distance equals the radius, so point ${point.letter} is on the circle.` : `The distance ${distance} is ${distance < r ? 'less' : 'more'} than the radius ${r}, so point ${point.letter} is in the ${distance < r ? 'interior' : 'exterior'}.`,
  ]
}
