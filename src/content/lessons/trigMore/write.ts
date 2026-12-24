/** Numbers with a root, angles as multiples of π, and how this lesson writes its equations. */
import { piTimes, radical, tex } from '@/content/parts/format'
import { qMul, q, readExact, solveAnswer, type Q } from '@/engine/trig'

export type Fn = 'sin' | 'cos' | 'tan'

/** n√r, written [n, r]: [3, 1] is 3 and [-2, 3] is −2√3. The roots here are only √2 and √3. */
export type Surd = readonly [number, number]

export const whole = (n: number): Surd => [n, 1]
export const minus = ([n, r]: Surd): Surd => [-n, r]
export const times = ([a, r]: Surd, [b, s]: Surd): Surd => (r === s ? [a * b * r, 1] : [a * b, r * s])
export function plus(a: Surd, b: Surd): Surd {
  if (a[0] === 0) return b
  if (b[0] === 0) return a
  if (a[1] !== b[1]) throw new Error('trigMore: unlike roots do not add up')
  return [a[0] + b[0], a[1]]
}
/** a/b in simplest form, typed: "-√2/2". */
export function quotient([a, r]: Surd, [b, s]: Surd): string {
  const sign = b < 0 ? -1 : 1
  return radical(sign * a, r * s, sign * b * s)
}

const sizeOf = ([n, r]: Surd): string => radical(Math.abs(n), r)

/** A coefficient and what it multiplies, '' for a constant. */
export type Term = readonly [Surd, string]

/** Terms added up; those with a zero in front are left out. `say` writes a number: tex() here, plain text for calculator keys. */
export function sumOf(terms: readonly Term[], say: (typed: string) => string = tex): string {
  let out = ''
  for (const [c, name] of terms) {
    if (c[0] === 0) continue
    const size = sizeOf(c)
    const text = name === '' ? say(size) : `${size === '1' ? '' : say(size)}${name}`
    out += out === '' ? `${c[0] < 0 ? '-' : ''}${text}` : ` ${c[0] < 0 ? '-' : '+'} ${text}`
  }
  return out || '0'
}

/** A sum for a calculator: "2sin(2X)−√(3)". */
export const keysOf = (terms: readonly Term[]): string => sumOf(terms, (t) => t.replace(/√(\d+)/, '√($1)')).replace(/ /g, '').replace(/-/g, '−')

// --- angles ----------------------------------------------------------------------------------------------------------

/** Every angle of one turn, in degrees, where the function has this special value (typed), in increasing order. */
export function anglesIn(fn: Fn, value: string): Q[] {
  const exact = readExact(value)
  if (!exact || exact === 'undefined') throw new Error(`trigMore: ${value} is not an exact value`)
  return solveAnswer(fn, exact)
}

export const scaled = (deg: Q, by: Q): Q => qMul(deg, by)
/** Typed, in radians: "5π/6". */
export const angle = (deg: Q): string => piTimes(deg.n, deg.d * 180)
export const degrees = (deg: Q): number => deg.n / deg.d
export const byAngle = (list: readonly Q[]): Q[] => [...list].sort((a, b) => degrees(a) - degrees(b))
/** "π/6, 5π/6" in KaTeX. */
export const listTex = (list: readonly Q[]): string => list.map((d) => tex(angle(d))).join(',\\ ')
export { q, type Q }

export const RADIANS_HINT = 'Type every angle in radians, with a comma between them.'
