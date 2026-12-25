/**
 * Exact rational functions for the rationalFns module. Polynomials are the engine's (`src/engine/functions/poly`);
 * every comparison is rational. Floats appear only when a graph coordinate is handed to the plotter.
 */
import type { GraphSpec, Rational } from '@/shared/types'
import { readFormula } from '@/engine/polynomials/common'
import {
  P_ONE,
  P_X,
  factoredText,
  linearFactorText,
  polyAdd,
  polyDeg,
  polyDivmod,
  polyEval,
  polyIsZero,
  polyLead,
  polyMul,
  polySub,
  polyToText,
  ratFnReduce,
  ratFnToText,
  rationalRoots,
  type Poly,
  type RatFn,
} from '@/engine/functions/poly'
import { pretty } from '@/engine/functions/text'
import {
  allReals,
  rat,
  ratCompare,
  ratDiv,
  ratEquals,
  ratMul,
  ratToNumber,
  ratToString,
  setDifference,
  setFromPieces,
  setToInterval,
} from '@/notation'

export interface RfPoint {
  x: Rational
  y: Rational
}

export type AsymptoteKind = 'horizontal' | 'slant' | 'none'
export type RfForm = 'factored' | 'standard'

/** A drawn function that did not pass the generator's filters. Not a bug in the arithmetic. */
export class RfSkip extends Error {}

export interface RfFeatures {
  num: Poly
  den: Poly
  reduced: RatFn
  degreeNum: number
  degreeDen: number
  vas: Rational[]
  holes: RfPoint[]
  xIntercepts: RfPoint[]
  yIntercept: RfPoint | null
  asymptoteKind: AsymptoteKind
  /** The line, or null when the numerator is two or more degrees higher (no horizontal or slant asymptote). */
  asymptote: Poly | null
  quotient: Poly
  remainder: Poly
  domainText: string
  vaText: string
  holesText: string
  asymptoteText: string
  xIntText: string
  yIntText: string
}

export interface RfEquation {
  left: RatFn
  right: RatFn
  /** Roots of the cleared polynomial, before the denominator check. */
  candidates: Rational[]
  /** Values that make a denominator 0. */
  excluded: Rational[]
  solutions: Rational[]
  solutionText: string
}

export function math(text: string): string {
  return pretty(text)
}

export function pointText(p: RfPoint): string {
  return `(${ratToString(p.x)}, ${ratToString(p.y)})`
}

export function pointsText(ps: readonly RfPoint[]): string {
  if (ps.length === 0) return 'none'
  return [...ps]
    .sort((a, b) => ratCompare(a.x, b.x) || ratCompare(a.y, b.y))
    .map(pointText)
    .join(', ')
}

export function vaText(xs: readonly Rational[]): string {
  if (xs.length === 0) return 'none'
  return [...xs]
    .sort(ratCompare)
    .map((x) => `x = ${ratToString(x)}`)
    .join(', ')
}

export function lineText(p: Poly): string {
  return `y = ${polyToText(p)}`
}

export function domainText(excluded: readonly Rational[]): string {
  return setToInterval(setDifference(allReals(), setFromPieces([], [...excluded])))
}

export function solutionText(values: readonly Rational[]): string {
  if (values.length === 0) return 'no solution'
  return setToInterval(setFromPieces([], [...values]))
}

export function samePoints(a: readonly RfPoint[], b: readonly RfPoint[]): boolean {
  if (a.length !== b.length) return false
  const as = [...a].sort((p, q) => ratCompare(p.x, q.x) || ratCompare(p.y, q.y))
  const bs = [...b].sort((p, q) => ratCompare(p.x, q.x) || ratCompare(p.y, q.y))
  return as.every((p, i) => ratEquals(p.x, bs[i]!.x) && ratEquals(p.y, bs[i]!.y))
}

export function sameRats(a: readonly Rational[], b: readonly Rational[]): boolean {
  if (a.length !== b.length) return false
  const as = [...a].sort(ratCompare)
  const bs = [...b].sort(ratCompare)
  return as.every((r, i) => ratEquals(r, bs[i]!))
}

/** num/den and other/other are the same function when num·otherDen − otherNum·den is the zero polynomial. */
export function sameRational(a: RatFn, b: RatFn): boolean {
  return polyIsZero(polySub(polyMul(a.num, b.den), polyMul(b.num, a.den)))
}

export function showPoly(p: Poly, form: RfForm): string {
  if (form === 'factored') {
    const factored = factoredText(p)
    // One factor alone, "(x - 2)", goes without its parentheses.
    if (factored) return /^\([^()]*\)$/.test(factored) ? factored.slice(1, -1) : factored
  }
  return polyToText(p)
}

/** Both sides of a fraction stay in parentheses, so a product is not read as multiplication by the denominator. */
export function fractionText(num: Poly, den: Poly, form: RfForm): string {
  if (polyIsZero(den)) throw new RfSkip('zero denominator')
  if (polyDeg(den) === 0 && ratEquals(polyLead(den), rat(1))) return showPoly(num, form)
  if (polyDeg(den) === 0) return `(${showPoly(num, form)})/(${ratToString(polyLead(den))})`
  return `(${showPoly(num, form)})/(${showPoly(den, form)})`
}

function joinAnd(parts: readonly string[]): string {
  if (parts.length <= 1) return parts[0] ?? ''
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
}

function xsText(xs: readonly Rational[]): string {
  return joinAnd([...xs].sort(ratCompare).map((x) => `x = ${math(ratToString(x))}`))
}

interface RootInfo {
  r: Rational
  m: number
}

function rootsOf(p: Poly): RootInfo[] {
  if (polyIsZero(p)) throw new RfSkip('zero polynomial')
  if (polyDeg(p) < 1) return []
  const found = rationalRoots(p)
  if (polyDeg(found.rest) >= 1) throw new RfSkip('a factor does not split into rational roots')
  return found.roots.map((r, i) => ({ r, m: found.mult[i]! }))
}

function multAt(roots: readonly RootInfo[], x: Rational): number {
  return roots.find((item) => ratEquals(item.r, x))?.m ?? 0
}

function holeHeight(reduced: RatFn, x: Rational): Rational {
  const d = polyEval(reduced.den, x)
  if (d.n === 0) throw new RfSkip('the reduced denominator is still 0 at a hole')
  return ratDiv(polyEval(reduced.num, x), d)
}

/**
 * Domain, holes, asymptotes and intercepts of num/den.
 * A denominator zero that outnumbers the numerator is a vertical asymptote. A shared factor that
 * cancels (the numerator has it at least as many times) is a hole, and its height is the reduced
 * function. An x-intercept is a numerator zero the denominator does not have.
 */
export function featuresFrom(num: Poly, den: Poly): RfFeatures {
  if (polyIsZero(den)) throw new RfSkip('zero denominator')
  if (polyIsZero(num)) throw new RfSkip('zero numerator')
  const reduced = ratFnReduce({ num, den })
  if (polyIsZero(reduced.den)) throw new RfSkip('zero denominator')
  const numRoots = rootsOf(num)
  const denRoots = rootsOf(den)
  const seen = new Map<string, Rational>()
  for (const item of [...numRoots, ...denRoots]) seen.set(ratToString(item.r), item.r)
  const vas: Rational[] = []
  const holes: RfPoint[] = []
  for (const x of [...seen.values()].sort(ratCompare)) {
    const mN = multAt(numRoots, x)
    const mD = multAt(denRoots, x)
    if (mD > mN) vas.push(x)
    else if (mD > 0 && mN >= mD) holes.push({ x, y: holeHeight(reduced, x) })
  }
  const xIntercepts: RfPoint[] = numRoots
    .filter((item) => multAt(denRoots, item.r) === 0)
    .map((item) => ({ x: item.r, y: rat(0) }))
  const excluded = [...vas, ...holes.map((h) => h.x)].sort(ratCompare)
  const zero = rat(0)
  const yIntercept = excluded.some((x) => ratEquals(x, zero))
    ? null
    : { x: zero, y: ratDiv(polyEval(num, zero), polyEval(den, zero)) }
  const degreeNum = polyDeg(num)
  const degreeDen = polyDeg(den)
  const diff = degreeNum - degreeDen
  const { q: quotient, r: remainder } = polyDivmod(num, den)
  let asymptoteKind: AsymptoteKind
  let asymptote: Poly | null
  if (diff >= 2) {
    asymptoteKind = 'none'
    asymptote = null
  } else if (diff < 0) {
    asymptoteKind = 'horizontal'
    asymptote = []
  } else if (diff === 0) {
    asymptoteKind = 'horizontal'
    asymptote = [ratDiv(polyLead(num), polyLead(den))]
  } else {
    asymptoteKind = 'slant'
    asymptote = quotient
  }
  return {
    num,
    den,
    reduced,
    degreeNum,
    degreeDen,
    vas,
    holes,
    xIntercepts,
    yIntercept,
    asymptoteKind,
    asymptote,
    quotient,
    remainder,
    domainText: domainText(excluded),
    vaText: vaText(vas),
    holesText: pointsText(holes),
    asymptoteText: asymptote ? lineText(asymptote) : 'none',
    xIntText: pointsText(xIntercepts),
    yIntText: yIntercept ? pointText(yIntercept) : 'none',
  }
}

export function featuresFromText(expr: string): RfFeatures {
  const read = readFormula(expr)
  if (!read.ok || !read.ratFn) throw new RfSkip(read.ok ? 'not a rational function' : read.error.message)
  if (polyIsZero(read.ratFn.den)) throw new RfSkip('zero denominator')
  return featuresFrom(read.ratFn.num, read.ratFn.den)
}

/** The term that decides far out: -2x^3. */
function leadTerm(p: Poly): string {
  return polyToText(p.map((k, i) => (i === polyDeg(p) ? k : rat(0))))
}

/** A fraction in a sentence, in factors: -2x(2x - 3)/(x(x + 5)), 3/(2x + 1). Parentheses only where they are needed. */
function factoredFraction(num: Poly, den: Poly): string {
  const top = showPoly(num, 'factored')
  const bottom = showPoly(den, 'factored')
  const isSum = / [+-] /.test(top.replace(/\([^()]*\)/g, ''))
  return `${isSum ? `(${top})` : top}/${/^(?:\d+|x)$/.test(bottom) ? bottom : `(${bottom})`}`
}

const degreeWord = (p: Poly) => (polyDeg(p) === 0 ? 'is a number' : `has degree ${polyDeg(p)}`)

/** How each part is found on this function's own numbers. `form` is how the problem writes the function. */
export function explainFeatures(f: RfFeatures, form: RfForm): Record<'domain' | 'va' | 'holes' | 'asymptote' | 'xint' | 'yint', string[]> {
  const excluded = [...f.vas, ...f.holes.map((h) => h.x)]
  const canceled = `The factor ${joinAnd(f.holes.map((h) => linearFactorText(h.x)))}`
  const domain: string[] = []
  if (form === 'standard' && Math.max(f.degreeNum, f.degreeDen) >= 2) domain.push(`Factor first: f(x) = ${factoredFraction(f.num, f.den)}.`)
  domain.push(
    excluded.length
      ? `The denominator is 0 at ${xsText(excluded)}, so ${excluded.length === 1 ? 'that number is' : 'those numbers are'} left out. The domain is ${f.domainText}.`
      : `The denominator is never 0, so the domain is every real number, ${f.domainText}.`,
  )

  const va = [
    !f.vas.length
      ? 'After canceling, nothing is left that makes the denominator 0, so there is no vertical asymptote.'
      : f.holes.length
        ? `${canceled} is in the numerator and in the denominator, so it cancels. What is left in the denominator is 0 at ${xsText(f.vas)}. ${f.vas.length === 1 ? 'That is the vertical asymptote.' : 'Those are the vertical asymptotes.'}`
        : `No factor of the denominator cancels, so each of its zeros gives a vertical asymptote: ${xsText(f.vas)}.`,
  ]

  const holes = f.holes.length
    ? f.holes.map((h) => {
        const x = ratToString(h.x)
        const [top, bottom] = [polyEval(f.reduced.num, h.x), polyEval(f.reduced.den, h.x)]
        return `The factor ${linearFactorText(h.x)} cancels, so there is a hole at x = ${x}. What is left is ${factoredFraction(f.reduced.num, f.reduced.den)}. At x = ${x} its top is ${ratToString(top)} and its bottom is ${ratToString(bottom)}, so the hole is ${pointText(h)}.`
      })
    : ['No factor is in both the numerator and the denominator, so there is no hole.']

  const degrees = `The numerator ${degreeWord(f.num)} and the denominator ${degreeWord(f.den)}.`
  let asymptote: string[]
  if (f.asymptoteKind === 'none') {
    asymptote = [`${degrees} The top is higher by ${f.degreeNum - f.degreeDen}, so there is no horizontal or slant asymptote.`]
  } else if (f.degreeNum < f.degreeDen) {
    asymptote = [`${degrees} The bottom grows faster, so the horizontal asymptote is ${f.asymptoteText}.`]
  } else if (f.degreeNum === f.degreeDen) {
    const ratio = `${ratToString(polyLead(f.num))}/${ratToString(polyLead(f.den))}`
    const value = ratToString(ratDiv(polyLead(f.num), polyLead(f.den)))
    const products = form === 'factored' && [f.num, f.den].some((p) => showPoly(p, 'factored').includes('('))
    asymptote = [
      `The degrees are the same, ${f.degreeNum}, so only the leading terms count${products ? ' once everything is multiplied out' : ''}: ${leadTerm(f.num)} over ${leadTerm(f.den)}.`,
      `The horizontal asymptote is the ratio of their coefficients, y = ${ratio === value || polyLead(f.den).n === 1 ? value : `${ratio} = ${value}`}.`,
    ]
  } else {
    const left = polyIsZero(f.remainder) ? 'with nothing left over' : `with remainder ${polyToText(f.remainder)}`
    asymptote = [
      `The numerator has degree ${f.degreeNum}, one more than the denominator, so there is a slant asymptote. Divide to find it.`,
      `${polyToText(f.num)} divided by ${polyToText(f.den)} is ${polyToText(f.quotient)}, ${left}. The quotient is the line: ${f.asymptoteText}.${polyIsZero(f.remainder) ? '' : ' The remainder is not part of it.'}`,
    ]
  }

  const top = f.holes.length ? 'After canceling, the numerator' : 'The numerator'
  const xint = [
    f.xIntercepts.length
      ? `${top} is 0 at ${xsText(f.xIntercepts.map((p) => p.x))}, so the x-intercept${f.xIntercepts.length === 1 ? ' is' : 's are'} ${joinAnd(f.xIntercepts.map(pointText))}.`
      : `${top} is ${polyDeg(f.reduced.num) === 0 ? polyToText(f.reduced.num) : 'a number'}, and that is never 0, so there is no x-intercept.`,
  ]
  const zero = rat(0)
  const yint = [
    f.yIntercept
      ? `Put 0 in for x: the top is ${ratToString(polyEval(f.num, zero))} and the bottom is ${ratToString(polyEval(f.den, zero))}, so f(0) = ${ratToString(f.yIntercept.y)}. The y-intercept is ${f.yIntText}.`
      : 'x = 0 makes the denominator 0, so there is no y-intercept.',
  ]
  // `math` makes every hyphen a minus sign; "x-intercept" keeps its own.
  const shown = (lines: string[]) => lines.map((line) => math(line).replace(/([xy])−(?=intercept)/g, '$1-'))
  return { domain: shown(domain), va: shown(va), holes: shown(holes), asymptote: shown(asymptote), xint: shown(xint), yint: shown(yint) }
}

/** The graph of the reduced function: the curve breaks only at vertical asymptotes, and a hole is an open dot. */
export function graphOfFeatures(f: RfFeatures): GraphSpec {
  const xs = [...f.vas, ...f.holes.map((h) => h.x), ...f.xIntercepts.map((p) => p.x)]
  const ys = [...f.holes.map((h) => h.y), ...f.xIntercepts.map((p) => p.y)]
  if (f.yIntercept) {
    xs.push(f.yIntercept.x)
    ys.push(f.yIntercept.y)
  }
  const lineSamples: number[] = []
  if (f.asymptote && f.asymptote.length <= 2) {
    const at = (x: number) => {
      let acc = 0
      for (let k = f.asymptote!.length - 1; k >= 0; k--) acc = acc * x + ratToNumber(f.asymptote![k]!)
      return acc
    }
    lineSamples.push(at(0), at(-2), at(2))
  }
  const values = [...xs.map((x) => ratToNumber(x)), ...ys.map((y) => ratToNumber(y)), ...lineSamples]
  return {
    kind: 'function',
    f: ratFnToText(f.reduced),
    fBreaks: f.vas.map((x) => ratToNumber(x)),
    xDomain: windowOf(values),
    guides: [
      ...f.vas.map((x) => ({ x: ratToNumber(x), label: `x = ${ratToString(x)}` })),
      ...(f.asymptote ? [{ expr: polyToText(f.asymptote), label: f.asymptoteText }] : []),
    ],
    dots: f.holes.map((h) => ({ x: ratToNumber(h.x), y: ratToNumber(h.y), closed: false })),
  }
}

function windowOf(values: readonly number[]): [number, number] {
  const vs = values.filter((v) => Number.isFinite(v))
  if (vs.length === 0) return [-8, 8]
  let lo = Math.min(...vs)
  let hi = Math.max(...vs)
  if (hi - lo < 8) {
    const mid = (lo + hi) / 2
    lo = mid - 4
    hi = mid + 4
  } else {
    lo -= 1
    hi += 1
  }
  return [lo, hi]
}

export function equationFromSides(left: RatFn, right: RatFn): RfEquation {
  if (polyIsZero(left.den) || polyIsZero(right.den)) throw new RfSkip('zero denominator')
  const cleared = polySub(polyMul(left.num, right.den), polyMul(right.num, left.den))
  if (polyIsZero(cleared)) throw new RfSkip('the equation is an identity')
  if (polyDeg(cleared) > 2) throw new RfSkip('clearing denominators leaves a degree above 2')
  const found = polyDeg(cleared) >= 1 ? rationalRoots(cleared) : { roots: [], mult: [], rest: cleared }
  if (polyDeg(found.rest) >= 1) throw new RfSkip('a candidate is not rational')
  const excluded = uniqueRats([...rootsOf(left.den).map((item) => item.r), ...rootsOf(right.den).map((item) => item.r)])
  const candidates = found.roots
  const solutions = candidates.filter((x) => !excluded.some((e) => ratEquals(e, x)))
  return {
    left,
    right,
    candidates,
    excluded,
    solutions,
    solutionText: solutionText(solutions),
  }
}

export function equationFromText(text: string): RfEquation {
  const parts = splitEquation(text)
  if (!parts) throw new RfSkip('an equation needs one = sign')
  const left = readSide(parts[0])
  const right = readSide(parts[1])
  return equationFromSides(left, right)
}

function readSide(text: string): RatFn {
  const read = readFormula(text)
  if (!read.ok || !read.ratFn) throw new RfSkip(read.ok ? `"${text}" is not a rational expression` : read.error.message)
  return read.ratFn
}

/** Split on the top-level = (the one not inside parentheses). */
export function splitEquation(text: string): [string, string] | null {
  let depth = 0
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '(') depth++
    else if (c === ')') depth--
    else if (c === '=' && depth === 0) {
      const left = text.slice(0, i).trim()
      const right = text.slice(i + 1).trim()
      if (!left || !right || right.includes('=')) return null
      return [left, right]
    }
  }
  return null
}

function uniqueRats(values: readonly Rational[]): Rational[] {
  const out: Rational[] = []
  for (const v of values) if (!out.some((u) => ratEquals(u, v))) out.push(v)
  return out.sort(ratCompare)
}

/** The solving on this equation's own numbers. `form` is how the problem writes the polynomials. */
export function explainEquation(eq: RfEquation, form: RfForm): string[] {
  const { left, right } = eq
  const xIs = (x: Rational) => `x = ${ratToString(x)}`
  const bad = joinAnd(eq.excluded.map(ratToString))
  const lines = [`The denominator is 0 at ${joinAnd(eq.excluded.map(xIs))}, so ${bad} cannot be a solution.`]
  const den = polyToText(left.den)
  const found = joinAnd(eq.solutions.map(xIs))
  const stays = `The denominator is not 0 there, so the solution set is ${eq.solutionText}.`
  if (polyIsZero(right.num)) {
    lines.push(`A fraction is 0 only when its numerator is 0: ${polyToText(left.num)} = 0, so ${found}.`, stays)
  } else if (polyIsZero(polySub(left.den, right.den))) {
    lines.push(`Both sides have the denominator ${den}, so the numerators are equal: ${polyToText(left.num)} = ${polyToText(right.num)}. That gives ${found}.`, stays)
    lines.push(`Cross multiplying gives ${joinAnd(eq.excluded.map(xIs))} as well, and that one has to go.`)
  } else if (polyDeg(right.den) === 0) {
    const cleared = polySub(left.num, polyMul(right.num, left.den))
    const factor = polyToText(right.num)
    const times = factor === '1' ? den : factor === '-1' ? `-(${den})` : `${factor}(${den})`
    lines.push(`Multiply both sides by ${den}: ${showPoly(left.num, form)} = ${times}.`)
    lines.push(`Bring everything to one side: ${polyToText(cleared)} = 0, and that is ${showPoly(cleared, 'factored')} = 0.`)
    lines.push(`So ${eq.candidates.length === 1 ? `the only candidate is ${xIs(eq.candidates[0]!)}` : `the candidates are ${joinAnd(eq.candidates.map(xIs))}`}.`)
    const dropped = eq.candidates.filter((x) => eq.excluded.some((e) => ratEquals(e, x)))
    if (dropped.length) lines.push(`${joinAnd(dropped.map(xIs))} makes the denominator 0, so it is not a solution.`)
    lines.push(eq.solutions.length ? `The solution set is ${eq.solutionText}.` : 'No other candidate is left, so there is no solution.')
  } else {
    lines.push(`Multiply both sides by the denominators and solve. That gives ${joinAnd(eq.candidates.map(xIs)) || 'nothing'}.`)
    lines.push(eq.solutions.length ? `The solution set is ${eq.solutionText}.` : 'There is no solution.')
  }
  return lines.map(math)
}

/** Both sides, for the graph. Vertical guides mark where a denominator is 0. */
export function graphOfEquation(leftText: string, rightText: string, eq: RfEquation): GraphSpec {
  const xs = [...eq.excluded, ...eq.solutions, ...eq.candidates].map((x) => ratToNumber(x))
  return {
    kind: 'function',
    f: leftText,
    fBreaks: eq.excluded.map((x) => ratToNumber(x)),
    extra: [{ expr: rightText, color: 'coral', style: 'dashed', label: 'right side' }],
    guides: eq.excluded.map((x) => ({ x: ratToNumber(x), label: `x = ${ratToString(x)}` })),
    xDomain: windowOf(xs),
  }
}

/** (d·x − n), the factor with root n/d and integer coefficients. */
export function linearFactor(root: Rational): Poly {
  return [rat(-root.n), rat(root.d)]
}

export function polyFromRoots(front: number, roots: readonly Rational[]): Poly {
  let p: Poly = front === 0 ? [] : [rat(front)]
  for (const root of roots) p = polyMul(p, linearFactor(root))
  return p
}

/** The degree that is left to factor once a common factor x is out: 2 for x^3 - 4x. */
export function degreeToFactor(p: Poly): number {
  return polyDeg(p) - p.findIndex((c) => c.n !== 0)
}

/**
 * Is a multiplied-out polynomial one to factor by hand, with the numbers of a textbook exercise? 3x^3 + 5x^2 - 26x + 8 is;
 * 108x^4 + 450x^3 + 618x^2 + 310x + 50 is not, although its zeros are simple fractions.
 */
export function handSize(p: Poly): boolean {
  if (p.some((c) => c.d !== 1 || Math.abs(c.n) > 40)) return false
  const left = degreeToFactor(p)
  const lead = Math.abs(polyLead(p).n)
  return left <= 1 || (left === 2 && lead <= 6) || (left === 3 && lead <= 3) || (left === 4 && lead === 1)
}

/** Divide by the leading term only, ignoring the rest of the divisor. A wrong quotient for a slant line. */
export function divideByLeadingTerm(num: Poly, den: Poly): Poly {
  const shift = polyDeg(den)
  const lead = polyLead(den)
  if (lead.n === 0) return []
  const acc: Rational[] = []
  for (let k = shift; k < num.length; k++) acc[k - shift] = ratDiv(num[k]!, lead)
  for (let i = 0; i < acc.length; i++) if (!acc[i]) acc[i] = rat(0)
  while (acc.length > 0 && acc[acc.length - 1]!.n === 0) acc.pop()
  return acc
}

export interface LeadParts {
  front: Rational
  inside: Rational
  constant: Rational
}

/** Leading coefficient = front × (product of each root's denominator, to its multiplicity). */
export function leadParts(p: Poly): LeadParts {
  const constant = p[0] ?? rat(0)
  if (polyDeg(p) < 1) return { front: polyLead(p), inside: rat(1), constant }
  const found = rationalRoots(p)
  let inside = rat(1)
  for (let i = 0; i < found.roots.length; i++) inside = ratMul(inside, rat(found.roots[i]!.d ** found.mult[i]!))
  return { front: ratDiv(polyLead(p), inside), inside, constant }
}

export { P_ONE, P_X, polyAdd, polyToText }
