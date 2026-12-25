/**
 * Where sin, cos or tan has a special value, worked out in lines: the reference angle, the quadrants with the right
 * sign, the angle in each of them, and the list. uc.solve writes them for θ, the trig equations for x.
 */
import {
  angleTex,
  exactNeg,
  exactNum,
  exactTex,
  quadrantName,
  quadrantsWithSign,
  solveAnswer,
  unitPoint,
  type AngleUnit,
  type Q,
  type TrigExact,
} from '@/engine/trig'
import { m } from './text'

export type BaseFn = 'sin' | 'cos' | 'tan'

export interface Placing {
  /** Every solution is on an axis (cos x = 0): read off the unit circle, no reference angle. */
  onAxis: boolean
  /** "The reference angle is π/6, since cos(π/6) = √3/2." Empty on an axis. */
  reference: string
  /** "cos is negative in Quadrant II and Quadrant III." Empty on an axis. */
  signs: string
  /** One line for each angle. */
  angles: string[]
  /** "So x is 5π/6 or 7π/6." */
  so: string
}

/** In quadrant k, the angle with reference angle α, as the worked line writes it: π − π/3 = 2π/3. */
function inQuadrant(k: number, ref: Q, d: Q, unit: AngleUnit): string {
  const a = angleTex({ deg: ref, unit })
  const half = unit === 'deg' ? '180^{\\circ}' : '\\pi'
  const full = unit === 'deg' ? '360^{\\circ}' : '2\\pi'
  const out = angleTex({ deg: d, unit })
  if (k === 1) return `${out}`
  if (k === 2) return `${half} - ${a} = ${out}`
  if (k === 3) return `${half} + ${a} = ${out}`
  return `${full} - ${a} = ${out}`
}

function quadrantOf(d: Q): 1 | 2 | 3 | 4 {
  const v = d.n / d.d
  return v < 90 ? 1 : v < 180 ? 2 : v < 270 ? 3 : 4
}

/** `variable` as TeX: \theta or x. `rangeTex` is the interval the solutions are asked in. */
export function placing(fn: BaseFn, value: TrigExact, unit: AngleUnit, variable: string, rangeTex: string): Placing {
  const degs = solveAnswer(fn, value)
  if (!degs.length) throw new Error(`no special angle has this ${fn}`)
  const of = variable.startsWith('\\') ? `\\${fn}${variable}` : `\\${fn} ${variable}`
  const at = (d: Q) => angleTex({ deg: d, unit })
  const onAxis = degs.every((d) => d.n % 90 === 0)
  const so = `So ${degs.length === 1 ? `the only solution in ${m(rangeTex)} is ${m(`${variable} = ${at(degs[0]!)}`)}` : `${m(variable)} is ${degs.map((d) => m(at(d))).join(' or ')}`}.`
  if (onAxis) {
    const angles = degs.map((d) => {
      const p = unitPoint(d)!
      return `At ${m(`${variable} = ${at(d)}`)} the point on the unit circle is ${m(`(${exactTex(p.x)}, ${exactTex(p.y)})`)}, so ${m(`${of} = ${exactTex(value)}`)}.`
    })
    return { onAxis, reference: '', signs: '', angles, so }
  }
  const sign = exactNum(value) < 0 ? -1 : 1
  const size = sign < 0 ? exactNeg(value) : value
  const ref = solveAnswer(fn, size).find((d) => d.n > 0 && d.n < 90)!
  return {
    onAxis,
    reference: `The reference angle is ${m(at(ref))}, since ${m(`\\${fn}\\left(${at(ref)}\\right) = ${exactTex(size)}`)}.`,
    signs: `${fn} is ${sign > 0 ? 'positive' : 'negative'} in ${quadrantsWithSign(fn, sign).map((k) => quadrantName(k)).join(' and ')}.`,
    angles: degs.map((d) => `In ${quadrantName(quadrantOf(d))}: ${m(`${variable} = ${inQuadrant(quadrantOf(d), ref, d, unit)}`)}.`),
    so,
  }
}

/** All of it, in order. */
export function placingLines(p: Placing): string[] {
  return [...(p.onAxis ? [] : [`${p.reference} ${p.signs}`]), ...p.angles, p.so]
}
