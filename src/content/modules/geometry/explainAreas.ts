/**
 * Worked lines for the areas of polygons: which lengths belong together, the formula with the numbers in it, the answer.
 * Every sentence starts with a capital letter, as the gate of these units asks. Special triangles are named in words:
 * a part must not print the number a later part asks for, and "60" could be an area.
 */
import type { GeoQty } from './answer'
import { qSay, rad, shows7 } from './unit7Build'

/** The units as the last sentence says them: "cm" and "cm²", "inches" and "square inches". */
export interface Said {
  length: string
  area: string
}

const times = (...factors: GeoQty[]): GeoQty => factors.reduce((a, b) => rad(a.n * b.n, a.d * b.d, a.rad * b.rad))
const whole = (n: number): GeoQty => rad(n, 1, 1)
const half = (q: GeoQty): GeoQty => rad(q.n, q.d * 2, q.rad)
const say = qSay

/**
 * A height from the hypotenuse and the other leg: the squares, then the root. The number of the squares can be the area
 * she is asked for next (13² − 5² = 144 and 12 · 12 = 144); then the working out is left to her.
 */
function heightBySquares(hyp: number, leg: number, h: number, area: GeoQty, u: Said): { squares: string; root: string } {
  const squares = `${hyp}² − ${leg}²`
  const worked = `${squares} = ${hyp * hyp} − ${leg * leg} = ${h * h}`
  return shows7(worked, say(area))
    ? { squares, root: `Work that out and take the square root: the height is ${h} ${u.length}.` }
    : { squares: worked, root: `Take the square root: √${h * h} = ${h}, so the height is ${h} ${u.length}.` }
}

const areaIs = (area: GeoQty, u: Said) => `so the area is ${say(area)} ${u.area}.`

/** "½ · 10 · 12 = 60, so the area is 60 cm²." */
const halfOf = (a: string, b: string, area: GeoQty, u: Said) => `½ · ${a} · ${b} = ${say(area)}, ${areaIs(area, u)}`

/** A missing length from "area = product": divide, after the half is doubled away. */
const divided = (letter: string, product: number, by: number, answer: number, what: string, u: Said) =>
  `Divide both sides by ${by}: ${letter} = ${product} ÷ ${by} = ${answer}, so the ${what} is ${answer} ${u.length}.`

// --- one step: the formula ------------------------------------------------------------------------------------

export function rectangleLines(ask: 'area' | 'base' | 'height', b: number, h: number, u: Said): string[] {
  const area = b * h
  if (ask === 'area') return ['The sides of a rectangle meet at right angles, so one is the base and the other is the height.', `Base times height: ${b} · ${h} = ${area}, ${areaIs(whole(area), u)}`]
  return [`The area is base times height: ${area} = ${ask === 'base' ? `b · ${h}` : `${b} · h`}.`, ask === 'base' ? divided('b', area, h, b, 'base', u) : divided('h', area, b, h, 'height', u)]
}

export function parallelogramLines(ask: 'area' | 'base' | 'height', b: number, h: number, slant: number, u: Said): string[] {
  const area = b * h
  if (ask === 'area') return [`The height is the line that meets the base at a right angle: ${h}. The slanted side, ${slant}, is not used.`, `Base times height: ${b} · ${h} = ${area}, ${areaIs(whole(area), u)}`]
  return [
    `The area is base times height: ${area} = ${ask === 'base' ? `b · ${h}` : `${b} · h`}. The slanted side, ${slant}, is not the height.`,
    ask === 'base' ? divided('b', area, h, b, 'base', u) : divided('h', area, b, h, 'height', u),
  ]
}

export function triangleLines(ask: 'area' | 'base' | 'height', b: number, h: number, slant: GeoQty, area: GeoQty, u: Said): string[] {
  if (ask === 'area') return [`The base and the height are the two sides that meet at a right angle: ${b} and ${h}. The slanted side, ${say(slant)}, is not used.`, `Half the base times the height: ${halfOf(`${b}`, `${h}`, area, u)}`]
  const [equation, doubled] = ask === 'base' ? [`½ · b · ${h}`, `b · ${h}`] : [`½ · ${b} · h`, `${b} · h`]
  return [
    `The area is half the base times the height: ${say(area)} = ${equation}. The slanted side is not used.`,
    `Double both sides, and the half is gone: ${b * h} = ${doubled}.`,
    ask === 'base' ? divided('b', b * h, h, b, 'base', u) : divided('h', b * h, b, h, 'height', u),
  ]
}

export function trapezoidLines(ask: 'area' | 'height', b1: number, b2: number, h: number, u: Said): string[] {
  const sum = b1 + b2
  const added = `Add the two bases: ${b1} + ${b2} = ${sum}.`
  if (ask === 'area') return [added, `Half the height times that sum: ${halfOf(`${h}`, `${sum}`, rad(h * sum, 2, 1), u)}`]
  return [added, `The area is half the height times that sum: ${(h * sum) / 2} = ½ · h · ${sum}.`, `Double both sides, and the half is gone: ${h * sum} = h · ${sum}.`, divided('h', h * sum, sum, h, 'height', u)]
}

/** A kite or a rhombus by its diagonals. */
export function diagonalsLines(ask: 'area' | 'diagonal', d1: number, d2: number, u: Said): string[] {
  const product = d1 * d2
  if (ask === 'area') return ['The diagonals cross at right angles, so the area is half their product.', `Put in the two lengths: ${halfOf(`${d1}`, `${d2}`, rad(product, 2, 1), u)}`]
  return [`The area is half the product of the diagonals: ${product / 2} = ½ · ${d1} · d.`, `Double both sides, and the half is gone: ${product} = ${d1} · d.`, divided('d', product, d1, d2, 'other diagonal', u)]
}

// --- two steps: a height first, then the area -----------------------------------------------------------------

/** Legs `leg`, `leg` and the base: the height stands in the middle of the base. */
export function isoTriangleLines(leg: number, base: number, h: number, u: Said): [string[], string[]] {
  const m = base / 2
  const area = whole(m * h)
  const { squares, root } = heightBySquares(leg, m, h, area, u)
  return [
    [`The height cuts the base in half: ${base} ÷ 2 = ${m}. That makes a right triangle with the hypotenuse ${leg} and one leg ${m}.`, `The height is the other leg, so subtract the squares: ${squares}.`, root],
    [`The height ${h} stands on the base ${base}, so these two belong together.`, `Half the base times the height: ${halfOf(`${base}`, `${h}`, area, u)}`],
  ]
}

const LEGS = 'The legs meet at the right angle, so one is the base and the other is the height.'

export function rightTriangleLines(ask: 'hypotenuse' | 'leg', a: number, b: number, c: number, u: Said): [string[], string[]] {
  const area = rad(a * b, 2, 1)
  const squares = ask === 'hypotenuse' ? `Both legs are given, so add their squares: ${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c}.` : `The hypotenuse is ${c}, so subtract the square of the leg: ${c}² − ${a}² = ${c * c} − ${a * a} = ${b * b}.`
  const found = ask === 'hypotenuse' ? c : b
  return [
    [squares, `Take the square root: √${found * found} = ${found}, so the ${ask === 'hypotenuse' ? 'hypotenuse' : 'other leg'} is ${found} ${u.length}.`],
    [LEGS, `Half the base times the height: ${halfOf(`${a}`, `${b}`, area, u)}`],
  ]
}

/** (s²√3)/4 with the number in it, as a check of the way over the height. */
function fromSide(s: number, area: GeoQty): string {
  const first = `(${s}²√3)/4 = (${s * s}√3)/4`
  return first.endsWith(` ${say(area)}`) ? first : `${first} = ${say(area)}`
}

export function equilateralLines(s: number, height: GeoQty, area: GeoQty, u: Said): [string[], string[]] {
  const short = half(whole(s))
  return [
    [
      `The height cuts the triangle into two thirty-sixty-ninety triangles. In each one the hypotenuse is the side, ${s}, and the short leg is half of it, ${say(short)}.`,
      `The height is the long leg, the short leg times √3: ${say(short)} · √3 = ${say(height)}, so the height is ${say(height)} ${u.length}.`,
    ],
    [`Half the base times the height: ½ · ${s} · ${say(height)} = ${say(area)}.`, `The formula with only the side gives the same: ${fromSide(s, area)}, ${areaIs(area, u)}`],
  ]
}

export function isoTrapezoidLines(b1: number, b2: number, leg: number, h: number, u: Said): [string[], string[]] {
  const m = (b2 - b1) / 2
  const sum = b1 + b2
  const area = rad(h * sum, 2, 1)
  const { squares, root } = heightBySquares(leg, m, h, area, u)
  return [
    [
      `The longer base is ${b2} − ${b1} = ${b2 - b1} longer, and each end gets half of that: ${b2 - b1} ÷ 2 = ${m}.`,
      `At each end there is a right triangle with the hypotenuse ${leg} and one leg ${m}. The height is the other leg, so subtract the squares: ${squares}.`,
      root,
    ],
    [`Add the two bases: ${b1} + ${b2} = ${sum}.`, `Half the height times that sum: ${halfOf(`${h}`, `${sum}`, area, u)}`],
  ]
}

/** hyp ÷ √2, the root moved to the top: "14/√2 = (14√2)/2 = 7√2". */
function overRootTwo(hyp: number, leg: GeoQty): string {
  const first = `${hyp}/√2 = (${hyp}√2)/2`
  return hyp % 2 === 0 ? `${first} = ${say(leg)}` : first
}

export function slantedParallelogramLines(angle: 30 | 45, b: number, slant: number, height: GeoQty, area: GeoQty, u: Said): [string[], string[]] {
  const first =
    angle === 30
      ? [`The height makes a thirty-sixty-ninety triangle, and the slanted side, ${slant}, is its hypotenuse.`, `The height is across from the angle of 30°, so it is the short leg, half of the hypotenuse: ${slant} ÷ 2 = ${say(height)}. The height is ${say(height)} ${u.length}.`]
      : [`The height makes a right triangle with two angles of 45°. The slanted side, ${slant}, is its hypotenuse, and the height is a leg.`, `A leg is the hypotenuse divided by √2: ${overRootTwo(slant, height)}, so the height is ${say(height)} ${u.length}.`]
  return [first, [`Use the height, not the slanted side.`, `Base times height: ${b} · ${say(height)} = ${say(area)}, ${areaIs(area, u)}`]]
}

export function tri30Lines(short: number, height: GeoQty, area: GeoQty, u: Said): [string[], string[]] {
  return [
    [`The other angle is sixty degrees, so this is a thirty-sixty-ninety triangle. The leg ${short} is the short one, and the height is the long one.`, `The long leg is the short leg times √3, so the height is ${say(height)} ${u.length}.`],
    [LEGS, `Half the base times the height: ${halfOf(`${short}`, say(height), area, u)}`],
  ]
}

export function tri45Lines(hyp: number, leg: GeoQty, area: GeoQty, u: Said): [string[], string[]] {
  return [
    [`The other angle is 45° too, so the two legs are the same length. The hypotenuse ${hyp} is a leg times √2.`, `So divide by √2: ${overRootTwo(hyp, leg)}. The height is ${say(leg)} ${u.length}.`],
    [`The two legs are the base and the height, and both are ${say(leg)}.`, `Half the base times the height: ½ · ${say(leg)} · ${say(leg)} = ½ · ${(hyp * hyp) / 2} = ${say(area)}, ${areaIs(area, u)}`],
  ]
}

// --- regular polygons ----------------------------------------------------------------------------------------

/** `side` and `apothem` as the problem prints them ("4.5"). */
export function givenRegularLines(ask: 'area' | 'perimeter', name: string, n: number, side: string, apothem: string, perimeter: string, area: number, u: Said): string[] {
  const around = `${n} · ${side} = ${perimeter}`
  const sides = `A ${name} has ${n} sides, each ${side} ${u.length} long.`
  if (ask === 'perimeter') return [`${sides} The apothem, ${apothem}, is not needed for the perimeter.`, `Together that is ${around}, so the perimeter is ${perimeter} ${u.length}.`]
  return [`${sides} So the perimeter is ${around}.`, `Half the apothem times the perimeter: ${halfOf(apothem, perimeter, whole(area), u)}`]
}

export function hexagonLines(given: 'side' | 'radius', s: number, apothem: GeoQty, area: GeoQty, u: Said): [string[], string[]] {
  const short = half(whole(s))
  return [
    [
      `The radii cut a regular hexagon into six equilateral triangles, so the ${given === 'side' ? 'radius is as long as the side' : 'side is as long as the radius'}, ${s}.`,
      `The apothem cuts one of them into two thirty-sixty-ninety triangles, with the hypotenuse ${s} and the short leg ${say(short)}.`,
      `The apothem is the long leg, the short leg times √3: ${say(short)} · √3 = ${say(apothem)}, so the apothem is ${say(apothem)} ${u.length}.`,
    ],
    [`The perimeter is six sides of ${s}: 6 · ${s} = ${6 * s}.`, `Half the apothem times the perimeter: ${halfOf(say(apothem), `${6 * s}`, area, u)}`],
  ]
}

export function squareFromSideLines(s: number, apothem: GeoQty, u: Said): [string[], string[]] {
  const area = whole(s * s)
  return [
    ['The apothem goes from the center straight to the middle of a side. The center is halfway between two opposite sides, so the apothem is half a side.', `Take half: ${s} ÷ 2 = ${say(apothem)}, so the apothem is ${say(apothem)} ${u.length}.`],
    [`The perimeter is 4 · ${s} = ${4 * s}, and half the apothem times the perimeter is ½ · ${say(apothem)} · ${4 * s} = ${s * s}.`, `Side times side gives the same: ${s} · ${s} = ${s * s}, ${areaIs(area, u)}`],
  ]
}

export function squareFromRadiusLines(r: number, apothem: GeoQty, side: GeoQty, area: GeoQty, u: Said): [string[], string[]] {
  const around = times(whole(4), side)
  const product = 4 * r * r
  return [
    [`The radius, the apothem and half a side make a right triangle with two angles of forty-five degrees. The radius ${r} is its hypotenuse, and the apothem is a leg.`, `A leg is the hypotenuse divided by √2: ${overRootTwo(r, apothem)}, so the apothem is ${say(apothem)} ${u.length}.`],
    [
      `The side is twice the apothem: 2 · ${say(apothem)} = ${say(side)}. The perimeter is four sides: 4 · ${say(side)} = ${say(around)}.`,
      `Apothem times perimeter is ${say(apothem)} · ${say(around)} = ${product}, because √2 · √2 = 2. Half of ${product} is ${say(area)}, ${areaIs(area, u)}`,
    ],
  ]
}

export function triangleFromSideLines(s: number, height: GeoQty, apothem: GeoQty, area: GeoQty, u: Said): [string[], string[]] {
  const short = half(whole(s))
  return [
    [
      `First the height of the triangle. It is the long leg of a thirty-sixty-ninety triangle whose short leg is half a side, ${say(short)}, so it is ${say(short)} · √3 = ${say(height)}.`,
      `The center is one third of the way up the height: ${say(height)} ÷ 3 = ${say(apothem)}, so the apothem is ${say(apothem)} ${u.length}.`,
    ],
    [`The perimeter is 3 · ${s} = ${3 * s}, and half the apothem times the perimeter is ½ · ${say(apothem)} · ${3 * s} = ${say(area)}.`, `The formula with only the side gives the same: ${fromSide(s, area)}, ${areaIs(area, u)}`],
  ]
}

export function triangleFromRadiusLines(r: number, apothem: GeoQty, side: GeoQty, area: GeoQty, u: Said): [string[], string[]] {
  const around = times(whole(3), side)
  return [
    [`The radius, the apothem and half a side make a thirty-sixty-ninety triangle. The radius ${r} is its hypotenuse, and the apothem is its short leg.`, `The short leg is half of the hypotenuse: ${r} ÷ 2 = ${say(apothem)}, so the apothem is ${say(apothem)} ${u.length}.`],
    [
      `Half a side is the long leg: ${say(apothem)} · √3 = ${say(half(side))}. So the side is ${say(side)}, and the perimeter is 3 · ${say(side)} = ${say(around)}.`,
      `Half the apothem times the perimeter: ${halfOf(say(apothem), say(around), area, u)}`,
    ],
  ]
}
