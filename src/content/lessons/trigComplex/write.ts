/** How this lesson writes complex numbers and angles, and the pictures of them. Every angle is kept in whole degrees. */
import { conicCurve } from '@/engine/plot'
import { piTimes, radical, tex } from '@/content/parts/format'
import type { Part, PartsFigure } from '@/content/parts/types'
import type { PlotItem, PlotSpec, XY } from '@/shared/plot'

export type Unit = 'deg' | 'rad'

/** n√r, as [n, r]. */
export type Surd = readonly [number, number]
export const sizeOf = ([n, r]: Surd): number => n * Math.sqrt(r)
export const typed = ([n, r]: Surd): string => radical(n, r)

/** (n√r)^k. */
export const surdPower = ([n, r]: Surd, k: number): Surd => [n ** k * r ** Math.floor(k / 2), k % 2 ? r : 1]

const toRadians = (deg: number): number => (deg * Math.PI) / 180
/** From 0° up to, not including, 360°. */
export const turn = (deg: number): number => ((deg % 360) + 360) % 360
/** An angle with exact values: a multiple of 30° or of 45°. */
export const isSpecial = (deg: number): boolean => deg % 30 === 0 || deg % 45 === 0
export const onAxis = (deg: number): boolean => deg % 90 === 0

const QUADRANT = ['I', 'II', 'III', 'IV'] as const
export const quadrantOf = (deg: number): (typeof QUADRANT)[number] => QUADRANT[Math.floor(turn(deg) / 90)]!

/** The direction of a + bi, for the special angles this lesson builds its numbers from. */
export const directionOf = (a: Surd, b: Surd): number => turn(Math.round((Math.atan2(sizeOf(b), sizeOf(a)) * 180) / Math.PI))

// --- angles -------------------------------------------------------------------------------------------------

/** Typed: "150", or "5π/6" (radians are only ever asked for multiples of 15°). */
export const angleText = (deg: number, unit: Unit): string => (unit === 'deg' ? `${deg}` : piTimes(deg / 15, 12))
export const angleTex = (deg: number, unit: Unit): string => (unit === 'deg' ? `${deg}^\\circ` : tex(angleText(deg, 'rad')).trim())
export const angleLabel = (deg: number, unit: Unit): string => (unit === 'deg' ? `${deg}°` : angleText(deg, 'rad'))

/** The range, as it stands in a question. */
export const RANGE: Record<Unit, string> = { deg: '$0^\\circ \\le \\theta < 360^\\circ$', rad: '$0 \\le \\theta < 2\\pi$' }

const RAD_HINT = 'Type the exact angle in radians, like 43π. The word pi works too.'
const DEG_HINT = 'Type a number of degrees, like 43. You do not have to type the degree sign.'

/** What every argument part shares: the answer, its unit, and the note for a coterminal angle. */
export function angleAnswer(deg: number, unit: Unit): { kind: 'exact'; answer: string; angle: Unit; oneTurn: true; hint: string; unit?: string } {
  const answer = { kind: 'exact' as const, answer: angleText(deg, unit), angle: unit, oneTurn: true as const, hint: unit === 'deg' ? DEG_HINT : RAD_HINT }
  return unit === 'deg' ? { ...answer, unit: '°' } : answer
}

/** "420° − 360° = 60°" as a second line, when the angle left the one turn that is asked for. */
export function intoOneTurn(deg: number, unit: Unit): string[] {
  const at = turn(deg)
  if (at === deg) return []
  const turns = Math.abs(Math.round((deg - at) / 360))
  const whole = unit === 'deg' ? '360^\\circ' : '2\\pi'
  const words = deg < 0 ? 'Add a whole turn' : turns === 1 ? 'Take off a whole turn' : 'Take off whole turns'
  return [`${words}: $${angleTex(deg, unit)} ${deg < 0 ? '+' : '-'} ${turns === 1 ? '' : `${turns} \\cdot `}${whole} = ${angleTex(at, unit)}$.`]
}

// --- complex numbers ----------------------------------------------------------------------------------------

/** A typed real number as the coefficient of i: "3i", "√3 i", "(1/2)i", "i". The sign is left to the caller. */
function timesI(size: string): string {
  if (size === '1') return 'i'
  if (size.includes('/')) return `(${size.replace(/^\((√\d+)\)/, '$1')})i`
  return size.includes('√') ? `${size} i` : `${size}i`
}

/** Typed: "-3√3 + 3i", "-8i", "16" from the two typed parts. */
export function complexText(re: string, im: string): string {
  const down = im.startsWith('-')
  const size = timesI(im.replace(/^-/, ''))
  if (im === '0') return re
  if (re === '0') return `${down ? '-' : ''}${size}`
  return `${re} ${down ? '-' : '+'} ${size}`
}

/** The same in KaTeX. */
export function complexTex(re: string, im: string): string {
  if (im === '0') return tex(re)
  const down = im.startsWith('-')
  const bare = im.replace(/^-/, '')
  const size = bare === '1' ? 'i' : `${tex(bare)}${/[√/]/.test(bare) ? '\\,' : ''}i`
  if (re === '0') return `${down ? '-' : ''}${size}`
  return `${tex(re)} ${down ? '-' : '+'} ${size}`
}

/** r cos θ and r sin θ for a special angle, typed and exact. `r` is n√q. */
export function parts([n, q]: Surd, deg: number): [string, string] {
  // Four times the square of cos θ is 0, 1, 2, 3 or 4 at these angles, so r cos θ is n√(4q cos² θ) / 2 with its sign.
  const part = (value: number): string => {
    const four = Math.round(4 * value * value)
    return four === 0 ? '0' : radical(Math.sign(value) * n, q * four, 2)
  }
  return [part(Math.cos(toRadians(deg))), part(Math.sin(toRadians(deg)))]
}

const ONE: Surd = [1, 1]
/** cos θ and sin θ, typed. */
export const cosAndSin = (deg: number): [string, string] => parts(ONE, deg)

/** "6(cos 150° + i sin 150°)" in KaTeX. */
export function trigFormTex(r: Surd, deg: number, unit: Unit): string {
  const angle = angleTex(deg, unit)
  return `${tex(typed(r))}\\left(\\cos ${angle} + i\\sin ${angle}\\right)`
}

/** "√((−1)² + (√3)²) = √4 = 2" for the modulus of a + bi. */
export function modulusTex(a: Surd, b: Surd): string {
  const square = a[0] ** 2 * a[1] + b[0] ** 2 * b[1]
  const size = radical(1, square)
  const term = (s: Surd): string => (s[1] !== 1 || s[0] < 0 ? `(${tex(typed(s))})^2` : `${s[0]}^2`)
  return `\\sqrt{${term(a)} + ${term(b)}} = \\sqrt{${square}}${size === `√${square}` ? '' : ` = ${tex(size)}`}`
}

// --- the last part of three of the types: from trig form to a + bi ---------------------------------------------

export const STANDARD_HINT = 'Type it as a + bi, like 43 − 47i. A radical goes in front of the i, like 3√11 i.'
export const STANDARD_NUDGE = 'The cosine belongs to the real part and the sine to the imaginary part. What does the modulus multiply?'

/** The worked lines: the exact cosine and sine, then the multiplication. */
export function standardReveal(name: string, r: Surd, deg: number, unit: Unit): string[] {
  const [c, s] = cosAndSin(deg)
  const angle = angleTex(deg, unit)
  const [re, im] = parts(r, deg)
  const inside = complexTex(c, s)
  return [`$\\cos ${angle} = ${tex(c)}$ and $\\sin ${angle} = ${tex(s)}$.`, `$${name} = ${tex(typed(r))}\\left(${inside}\\right) = ${complexTex(re, im)}$`]
}

/** The slips every step from trig form to a + bi can show. `makePart` leaves out those these numbers cannot tell apart. */
export function standardSlips(r: Surd, deg: number): Part['traps'] {
  const [re, im] = parts(r, deg)
  return [
    { id: 'trig_sin_cos_swapped', answer: complexText(im, re), witness: 'You used the sine for the real part and the cosine for the imaginary part. They go the other way around.' },
    { id: 'zt_r_one_part', answer: complexText(re, cosAndSin(deg)[1]), witness: 'You multiplied the real part by the modulus, but left the imaginary part as the sine alone.' },
  ]
}

// --- pictures -----------------------------------------------------------------------------------------------

const ORIGIN: XY = [0, 0]
const AXES = { x: 'Real', y: 'Imaginary' }

export const pointAt = (size: number, deg: number): XY => [size * Math.cos(toRadians(deg)), size * Math.sin(toRadians(deg))]

/** A square window around zero that holds these points and their labels, ruled so that the ticks have room on a phone. */
function around(points: readonly XY[]): Pick<PlotSpec, 'x' | 'y' | 'step'> {
  const reach = Math.max(...points.flat().map(Math.abs))
  const edge = Math.ceil(reach + Math.max(1, 0.25 * reach))
  const step = [1, 2, 5, 10, 20, 50].find((s) => edge / s <= 8) ?? 100
  return { x: [-edge, edge], y: [-edge, edge], step: { x: step, y: step } }
}

function plane(items: PlotItem[], ariaLabel: string, points: readonly XY[], more: Partial<PlotSpec> = {}): PartsFigure {
  return { kind: 'plot', spec: { ...around(points), axes: AXES, items, ariaLabel, ...more } }
}

const arrow = (to: XY, label: string, color: 'coral' | 'teal' | 'navy' = 'coral'): PlotItem => ({ kind: 'vector', from: ORIGIN, to, label, color })
const arc = (deg: number, label: string): PlotItem => ({ kind: 'angle', at: ORIGIN, fromDeg: 0, toDeg: deg, label })

/** A given number as a point. */
export const pointPicture = (at: XY): PartsFigure => plane([{ kind: 'point', at, label: 'z', color: 'coral' }], 'The complex plane with the number z marked as a point.', [at])

/** The same number once its argument is found: the arrow to it, and the angle. */
export const arrowPicture = (at: XY, deg: number, unit: Unit): PartsFigure => plane([arc(deg, angleLabel(deg, unit)), arrow(at, 'z')], 'The complex plane with an arrow from zero to z. An arc shows the argument of z.', [at])

/** A number given by its modulus and argument: no numbers on the axes, so the parts cannot be read off. */
export function rayPicture(r: Surd, deg: number, unit: Unit): PartsFigure {
  return plane(
    [arc(deg, angleLabel(deg, unit)), arrow(pointAt(10, deg), `r = ${typed(r)}`)],
    'The complex plane without numbers on the axes. An arrow from zero shows z, labelled with its modulus, and an arc shows its argument.',
    [pointAt(10, deg)],
    { x: [-13, 13], y: [-13, 13], step: undefined, grid: 'none' },
  )
}

/** The two given numbers, true to size. */
export function pairPicture(z: XY, w: XY): PartsFigure {
  return plane([arrow(z, 'z'), arrow(w, 'w', 'teal')], 'The complex plane with an arrow from zero to z and an arrow from zero to w.', [z, w])
}

/** The product or quotient, once its modulus and argument are found. */
export function resultPicture(at: XY, deg: number, unit: Unit, name: string, words: string): PartsFigure {
  return plane([arc(deg, angleLabel(deg, unit)), arrow(at, name, 'navy')], `The complex plane with an arrow from zero to the ${words}. An arc shows its argument.`, [at])
}

function circle(r: number): { items: PlotItem[]; corner: XY } {
  const corner: XY = [r, r]
  return { items: [{ kind: 'curve', pieces: conicCurve({ kind: 'circle', center: ORIGIN, r }, around([corner])), color: 'gray', dashed: true }], corner }
}

/** The circle the roots lie on. */
export function circlePicture(r: number): PartsFigure {
  const { items, corner } = circle(r)
  return plane(items, 'The complex plane with a dashed circle around zero. Every root lies on this circle.', [corner])
}

/** All the roots on their circle, joined up when there are more than two. */
export function rootsPicture(r: number, degs: readonly number[]): PartsFigure {
  const { items, corner } = circle(r)
  const at = degs.map((d) => pointAt(r, d))
  const sides = at.length < 3 ? [] : at.map((from, i): PlotItem => ({ kind: 'segment', from, to: at[(i + 1) % at.length]!, color: 'teal' }))
  const dots = at.map((p, i): PlotItem => ({ kind: 'point', at: p, color: 'coral', label: `${degs[i]}°` }))
  return plane([...items, ...sides, ...dots], `The complex plane with a dashed circle around zero. The roots are marked on it with their arguments${at.length < 3 ? '' : ', and neighboring roots are joined'}.`, [corner])
}
