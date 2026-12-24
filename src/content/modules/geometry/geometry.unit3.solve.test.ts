/**
 * Independent re-solve of Honors Geometry Unit 3 (written by the reviewer, not the generator's author).
 * Every problem is solved again from its own wording with exact fractions: the angle pair from the
 * eight positions, x from the pair's relation, slopes and lines from a separate line reader, and the
 * triangle and polygon formulas. The stored answers and the promised slips must agree.
 */
import { describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import type { GeometryAnswer } from '@/content/types'
import { gradeGeoStage } from './grade'
import { handEquation } from './unit3Make'

type Q = { n: bigint; d: bigint }
const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b))
const q = (n: bigint | number, d: bigint | number = 1n): Q => {
  let N = BigInt(n)
  let D = BigInt(d)
  if (D === 0n) throw new Error('division by zero')
  if (D < 0n) [N, D] = [-N, -D]
  const g = gcd(N, D) || 1n
  return { n: N / g, d: D / g }
}
const add = (a: Q, b: Q) => q(a.n * b.d + b.n * a.d, a.d * b.d)
const sub = (a: Q, b: Q) => q(a.n * b.d - b.n * a.d, a.d * b.d)
const mul = (a: Q, b: Q) => q(a.n * b.n, a.d * b.d)
const div = (a: Q, b: Q) => q(a.n * b.d, a.d * b.n)
const eq = (a: Q, b: Q) => a.n === b.n && a.d === b.d
const show = (a: Q) => (a.d === 1n ? `${a.n}` : `${a.n}/${a.d}`)
const num = (a: Q) => Number(a.n) / Number(a.d)
const readQ = (text: string): Q => {
  const s = text.replace(/−/g, '-').replace(/\s+/g, '').replace(/°$/, '').replace(/^x=/, '')
  const m = /^(-?\d+)(?:\/(\d+))?$/.exec(s)
  if (!m) throw new Error(`not a number: ${text}`)
  return q(BigInt(m[1]!), BigInt(m[2] ?? 1))
}

/** "2x + 10", "x − 1", "2x", "65" as [coefficient of x, constant]. */
type Lin = [Q, Q]
function lin(text: string): Lin {
  const s = text.replace(/−/g, '-').replace(/\s+/g, '')
  const m = /^([+-]?\d*)x([+-]\d+)?$/.exec(s)
  if (m) {
    const c = m[1] === '' || m[1] === '+' ? 1 : m[1] === '-' ? -1 : Number(m[1])
    return [q(c), q(Number(m[2] ?? 0))]
  }
  if (/^[+-]?\d+$/.test(s)) return [q(0), q(Number(s))]
  throw new Error(`not linear: ${text}`)
}
const at = (e: Lin, x: Q) => add(mul(e[0], x), e[1])
/** The x with a = b (or a + b = total); null when there is no single solution. */
function solveEqual(a: Lin, b: Lin): Q | null {
  const c = sub(a[0], b[0])
  return c.n === 0n ? null : div(sub(b[1], a[1]), c)
}
function solveSum(a: Lin, b: Lin, total: number): Q | null {
  const c = add(a[0], b[0])
  return c.n === 0n ? null : div(sub(q(total), add(a[1], b[1])), c)
}

// --- the eight angles ------------------------------------------------------------------------------
// Books number them in different orders, so each angle's place is read off the figure: which crossing it is at,
// above or below its own line, and left or right of the transversal. Interior means between the two lines.
type Place = { crossing: 'upper' | 'lower'; up: boolean; left: boolean }
type XY = { x: number; y: number }
const cross = (u: XY, v: XY) => u.x * v.y - u.y * v.x
function placesOf(a: GeometryAnswer): Record<number, Place> {
  const at = (id: string): XY => a.figure.points.find((p) => p.id === id)!
  const along = (label: string): XY => {
    const [p, q] = a.figure.lines!.find((line) => line.label === label)!.through
    return { x: at(q).x - at(p).x, y: at(q).y - at(p).y }
  }
  const angles = a.figure.angles!
  const top = Math.max(...angles.map((g) => at(g.vertex).y))
  const [upper, lower] = lineNames(a)
  const t = along('t')
  const upward = t.y > 0 ? t : { x: -t.x, y: -t.y }
  const out: Record<number, Place> = {}
  for (const g of angles) {
    const v = at(g.vertex)
    const ray = (id: string): XY => {
      const d = { x: at(id).x - v.x, y: at(id).y - v.y }
      const size = Math.hypot(d.x, d.y)
      return { x: d.x / size, y: d.y / size }
    }
    const [r1, r2] = [ray(g.from), ray(g.to)]
    const middle = { x: r1.x + r2.x, y: r1.y + r2.y }
    const crossing = v.y === top ? 'upper' : 'lower'
    const own = along(crossing === 'upper' ? upper : lower)
    const rightward = own.x > 0 ? own : { x: -own.x, y: -own.y }
    out[Number(g.label)] = { crossing, up: cross(rightward, middle) > 0, left: cross(upward, middle) > 0 }
  }
  expect(Object.keys(out).sort()).toEqual(['1', '2', '3', '4', '5', '6', '7', '8'])
  return out
}
/** The two lines as the figure names them, the upper one first. The transversal is always t. */
function lineNames(a: GeometryAnswer): [string, string] {
  const names = a.figure.lines!.map((line) => line.label!)
  expect(names[2]).toBe('t')
  return [names[0]!, names[1]!]
}
const isInterior = (p: Place) => (p.crossing === 'upper' ? !p.up : p.up)
function pairKind(places: Record<number, Place>, a: number, b: number): string {
  const A = places[a]!
  const B = places[b]!
  if (A.crossing === B.crossing) {
    if (A.up !== B.up && A.left !== B.left) return 'vert'
    return 'linear'
  }
  if (A.up === B.up && A.left === B.left) return 'corr'
  if (isInterior(A) && isInterior(B)) return A.left === B.left ? 'ssi' : 'alt-int'
  if (!isInterior(A) && !isInterior(B) && A.left !== B.left) return 'alt-ext'
  return 'none'
}
/** Equal for these when the lines are parallel (or always, for vertical angles). */
const EQUAL = new Set(['corr', 'alt-int', 'alt-ext', 'vert'])
const SUPPLEMENTARY = new Set(['ssi', 'linear'])

// --- lines -----------------------------------------------------------------------------------------
/** A line as a x + b y = c, with "2/5x" read as (2/5)x. Returns the slope (null when vertical). */
interface Line {
  a: Q
  b: Q
  c: Q
}
function termsOf(side: string): { x: Q; y: Q; k: Q } {
  const s = side.replace(/−/g, '-').replace(/\s+/g, '').replace(/^\+/, '')
  const out = { x: q(0), y: q(0), k: q(0) }
  const parts = s.replace(/-/g, '+-').split('+').filter((t) => t !== '')
  for (const part of parts) {
    const m = /^(-?)(\d+(?:\/\d+)?)?\(?(\d+\/\d+)?\)?([xy])?$/.exec(part)
    if (!m) throw new Error(`term: ${part} in ${side}`)
    const sign = m[1] === '-' ? -1n : 1n
    const coefText = m[3] ?? m[2]
    const coef = coefText ? readQ(coefText) : q(1)
    const value = mul(q(sign), coef)
    if (m[4] === 'x') out.x = add(out.x, value)
    else if (m[4] === 'y') out.y = add(out.y, value)
    else out.k = add(out.k, value)
  }
  return out
}
function parseLine(text: string): Line {
  const [l, r] = text.split('=')
  if (l === undefined || r === undefined) throw new Error(`not an equation: ${text}`)
  const L = termsOf(l)
  const R = termsOf(r)
  return { a: sub(L.x, R.x), b: sub(L.y, R.y), c: sub(R.k, L.k) }
}
function lineThrough(desc: string): Line {
  const two = /^through \((-?\d+), (-?\d+)\) and \((-?\d+), (-?\d+)\)$/.exec(desc.replace(/−/g, '-'))
  if (two) {
    const [x1, y1, x2, y2] = two.slice(1).map((v) => q(Number(v)))
    // (y2 - y1) x - (x2 - x1) y = (y2 - y1) x1 - (x2 - x1) y1
    const a = sub(y2!, y1!)
    const b = sub(q(0), sub(x2!, x1!))
    return { a, b, c: add(mul(a, x1!), mul(b, y1!)) }
  }
  return parseLine(desc)
}
const slopeOf = (l: Line): Q | null => (l.b.n === 0n ? null : div(sub(q(0), l.a), l.b))
const showSlope = (m: Q | null) => (m === null ? 'undefined' : show(m))
function perpendicular(m: Q | null): Q | null {
  if (m === null) return q(0)
  if (m.n === 0n) return null
  return div(q(-1), m)
}

// --- the problems ----------------------------------------------------------------------------------
const problem = (module: string, template: string, seed: number) => generateProblem(module as never, template, seed).answer as GeometryAnswer
const stage = (a: GeometryAnswer, id: string) => a.stages.find((s) => s.id === id)!
const SEEDS = Number(process.env.GEO_SEEDS ?? 2000)

function checkGrades(a: GeometryAnswer, where: string) {
  for (const s of a.stages) expect(gradeGeoStage(a, s.id, s.answerText).verdict, `${where} ${s.id} ${s.answerText}`).toBe('correct')
  const g = gradeGeoStage(a, a.trapStage, a.trapAnswer)
  expect(g.verdict === 'mistake' && g.mistake, `${where} trap ${a.trap}=${a.trapAnswer}`).toBe(a.trap)
}

/** The number of sides in "octagon" or "15-gon", as a student reads it. */
const SIDES_IN: Record<string, number> = { pentagon: 5, hexagon: 6, octagon: 8, decagon: 10, dodecagon: 12 }
const sidesIn = (name: string): number => SIDES_IN[name] ?? Number(name.replace('-gon', ''))

describe('unit 3, solved again from the wording', () => {
  it('angle pairs: the named relationship is the one the positions give', () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const a = problem('geoParallel', 'gl3.pairs', seed)
      const m = /relationship between ∠(\d) and ∠(\d)\?/.exec(a.prompt)
      expect(m, a.prompt).not.toBeNull()
      expect(a.prompt).toContain(`Lines ${lineNames(a).join(' and ')} are cut by a transversal`)
      expect(stage(a, 'a').answerText, `gl3.pairs/${seed} ∠${m![1]} ∠${m![2]}`).toBe(pairKind(placesOf(a), Number(m![1]), Number(m![2])))
      checkGrades(a, `gl3.pairs/${seed}`)
    }
  }, 120000)

  it('parallel lines: x and the angle follow from the pair, with one solution and real angles', () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const a = problem('geoParallel', 'gl3.solve', seed)
      const where = `gl3.solve/${seed}: ${a.prompt}`
      expect(a.prompt, where).toMatch(/parallel/)
      const m = /∠(\d) = \((.+?)\)° and ∠(\d) = \((.+?)\)°\. Find x, then m∠(\d)\./.exec(a.prompt)
      expect(m, where).not.toBeNull()
      const [i, j] = [Number(m![1]), Number(m![3])]
      const [e1, e2] = [lin(m![2]!), lin(m![4]!)]
      expect(a.prompt, where).toContain(`Lines ${lineNames(a).join(' and ')} are parallel`)
      const kind = pairKind(placesOf(a), i, j)
      const x = EQUAL.has(kind) ? solveEqual(e1, e2) : SUPPLEMENTARY.has(kind) ? solveSum(e1, e2, 180) : null
      expect(x, `${where} (${kind})`).not.toBeNull()
      expect(show(readQ(stage(a, 'x').answerText)), where).toBe(show(x!))
      const asked = Number(m![5]) === i ? e1 : e2
      expect(show(readQ(stage(a, 'result').answerText)), where).toBe(show(at(asked, x!)))
      for (const v of [at(e1, x!), at(e2, x!)]) expect(num(v) > 0 && num(v) < 180, `${where} angle ${show(v)}`).toBe(true)
      checkGrades(a, `gl3.solve/${seed}`)
    }
  }, 120000)

  it('converses: yes or no from a deciding pair, can’t tell from any other pair, and the named pair is that pair', () => {
    const FACT: Record<string, string> = { corr: 'corr', 'alt-int': 'alt-int', 'alt-ext': 'alt-ext', ssi: 'ssi' }
    const seen = { yes: 0, no: 0, cant: 0, solve: 0 }
    for (let seed = 1; seed <= SEEDS; seed++) {
      const a = problem('geoParallel', 'gl3.converse', seed)
      const where = `gl3.converse/${seed}: ${a.prompt}`
      const numeric = /^∠(\d) = (\d+)° and ∠(\d) = (\d+)°\. Are lines ([a-z]) and ([a-z]) parallel\?/.exec(a.prompt)
      const algebra = /^∠(\d) = \((.+?)\)° and ∠(\d) = \((.+?)\)°\. Find x so that lines ([a-z]) and ([a-z]) are parallel/.exec(a.prompt)
      expect(numeric || algebra, where).toBeTruthy()
      expect((numeric ?? algebra)!.slice(5, 7), where).toEqual(lineNames(a))
      const places = placesOf(a)
      if (numeric) {
        const kind = pairKind(places, Number(numeric[1]), Number(numeric[3]))
        const [u, v] = [Number(numeric[2]), Number(numeric[4])]
        const verdict = stage(a, 'a')
        const named = stage(a, 'b')
        if (FACT[kind]) {
          // A deciding pair settles it both ways: parallel when the measures fit the pair, and not parallel
          // when they do not, since parallel lines would make them fit. The pair is named either way.
          const parallel = kind === 'ssi' ? u + v === 180 : u === v
          expect(verdict.answerText, where).toBe(parallel ? 'yes' : 'no')
          if (parallel) seen.yes++
          else seen.no++
          expect(named.answerText, where).toBe(FACT[kind])
        } else {
          // Vertical angles, a linear pair, or an unrelated pair: these measures say nothing about the lines.
          expect(verdict.answerText, `${where} (${kind})`).toBe('cant')
          expect(verdict.choices?.find((c) => c.id === 'cant')?.text, where).toMatch(/^Can.t tell/)
          expect(named.answerText, `${where} (${kind})`).toBe('none')
          expect(named.choices?.find((c) => c.id === 'none')?.text, where).toMatch(/^None/)
          seen.cant++
        }
      } else {
        const kind = pairKind(places, Number(algebra![1]), Number(algebra![3]))
        expect(FACT[kind], `${where}: ${kind}`).toBeDefined()
        const [e1, e2] = [lin(algebra![2]!), lin(algebra![4]!)]
        const x = kind === 'ssi' ? solveSum(e1, e2, 180) : solveEqual(e1, e2)
        expect(x, where).not.toBeNull()
        expect(show(readQ(stage(a, 'x').answerText)), where).toBe(show(x!))
        for (const v of [at(e1, x!), at(e2, x!)]) expect(num(v) > 0 && num(v) < 180, `${where} angle ${show(v)}`).toBe(true)
        expect(stage(a, 'result').answerText, where).toBe(FACT[kind])
        seen.solve++
      }
      checkGrades(a, `gl3.converse/${seed}`)
    }
    expect(seen.yes > 0 && seen.no > 0 && seen.cant > 0 && seen.solve > 0, JSON.stringify(seen)).toBe(true)
  }, 120000)

  it('slopes and lines: every answer recomputed from the given line', () => {
    const kinds = new Set<string>()
    for (let seed = 1; seed <= SEEDS; seed++) {
      const a = problem('geoParallel', 'gl3.slopes', seed)
      const where = `gl3.slopes/${seed}: ${a.prompt}`
      const p = a.prompt.replace(/−/g, '-')
      const slopeQ = /^What is the slope of a line (perpendicular|parallel) to the line (.+)\?$/.exec(p)
      const lineQ = /^What is an equation of the line that passes through \((-?\d+), (-?\d+)\) and is (parallel|perpendicular) to the line (.+)\?$/.exec(p)
      const pairQ = /^The line (.+) and the line (.+) are drawn\. Are the lines parallel, perpendicular, or neither\?$/.exec(p)
      expect(slopeQ || lineQ || pairQ, where).toBeTruthy()
      if (slopeQ) {
        kinds.add('slope')
        const m = slopeOf(lineThrough(slopeQ[2]!))
        const want = slopeQ[1] === 'parallel' ? m : perpendicular(m)
        const got = stage(a, 'result').answerText
        expect(got === 'undefined' ? 'undefined' : show(readQ(got)), where).toBe(showSlope(want))
      } else if (lineQ) {
        kinds.add('line')
        const [px, py] = [q(Number(lineQ[1])), q(Number(lineQ[2]))]
        const m = slopeOf(lineThrough(lineQ[4]!))
        const want = lineQ[3] === 'parallel' ? m : perpendicular(m)
        const answer = parseLine(stage(a, 'result').answerText)
        expect(showSlope(slopeOf(answer)), `${where} slope of ${stage(a, 'result').answerText}`).toBe(showSlope(want))
        // The answer passes through the point.
        expect(eq(add(mul(answer.a, px), mul(answer.b, py)), answer.c), `${where} point`).toBe(true)
      } else {
        kinds.add('pair')
        const [m1, m2] = [slopeOf(parseLine(pairQ![1]!)), slopeOf(parseLine(pairQ![2]!))]
        const par = showSlope(m1) === showSlope(m2)
        const perp = (m1 === null && m2 !== null && m2.n === 0n) || (m2 === null && m1 !== null && m1.n === 0n) || (m1 !== null && m2 !== null && eq(mul(m1, m2), q(-1)))
        expect(stage(a, 'a').answerText, where).toBe(par ? 'par' : perp ? 'perp' : 'neither')
      }
      checkGrades(a, `gl3.slopes/${seed}`)
    }
    expect([...kinds].sort()).toEqual(['line', 'pair', 'slope'])
  }, 120000)

  it('triangles: the angle sum and the exterior angle theorem, one solution, a real triangle', () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const a = problem('geoPolygonAngles', 'gpa.triangle', seed)
      const where = `gpa.triangle/${seed}: ${a.prompt}`
      const sum = /^In △ABC, m∠A = \((.+?)\)°, m∠B = \((.+?)\)°, and m∠C = \((.+?)\)°\. Find x, then m∠([ABC])\.$/.exec(a.prompt)
      const ext = /^The exterior angle at C of △ABC measures \((.+?)\)°\. The remote interior angles measure \((.+?)\)° and \((.+?)\)°\. Find x, then the exterior angle\.$/.exec(a.prompt)
      expect(sum || ext, where).toBeTruthy()
      if (sum) {
        const [A, B, C] = [lin(sum[1]!), lin(sum[2]!), lin(sum[3]!)]
        const x = solveSum([add(A[0], B[0]), add(A[1], B[1])], C, 180)
        expect(x, where).not.toBeNull()
        expect(show(readQ(stage(a, 'x').answerText)), where).toBe(show(x!))
        const angles = [at(A, x!), at(B, x!), at(C, x!)]
        for (const v of angles) expect(num(v) > 0 && num(v) < 180, `${where} angle ${show(v)}`).toBe(true)
        const asked = { A: angles[0]!, B: angles[1]!, C: angles[2]! }[sum[4] as 'A' | 'B' | 'C']
        expect(show(readQ(stage(a, 'result').answerText)), where).toBe(show(asked))
      } else {
        const [E, R1, R2] = [lin(ext![1]!), lin(ext![2]!), lin(ext![3]!)]
        const x = solveEqual(E, [add(R1[0], R2[0]), add(R1[1], R2[1])])
        expect(x, `${where} (one solution)`).not.toBeNull()
        expect(show(readQ(stage(a, 'x').answerText)), where).toBe(show(x!))
        const [e, r1, r2] = [at(E, x!), at(R1, x!), at(R2, x!)]
        for (const v of [r1, r2]) expect(num(v) > 0, `${where} remote ${show(v)}`).toBe(true)
        expect(num(e) > 0 && num(e) < 180, `${where} exterior ${show(e)}`).toBe(true)
        expect(show(readQ(stage(a, 'result').answerText)), where).toBe(show(e))
      }
      checkGrades(a, `gpa.triangle/${seed}`)
    }
  }, 120000)

  it('polygons: the sums, the regular-polygon formulas, and angles in x, up to 36 sides', () => {
    const SIDES: Record<string, number> = { quadrilateral: 4, pentagon: 5, hexagon: 6 }
    const seen = { interior: 0, exterior: 0 }
    for (let seed = 1; seed <= SEEDS; seed++) {
      const a = problem('geoPolygonAngles', 'gpa.polygon', seed)
      const where = `gpa.polygon/${seed}: ${a.prompt}`
      const p = a.prompt
      const inside = /^In convex (\w+) ([A-Z]+), (m∠.+)\. Find x, then m∠([A-Z]), the largest of these angles\.$/.exec(p)
      const outside = /^Convex (\w+) ([A-Z]+) has one exterior angle drawn at each vertex: (.+)\. Find x, then the exterior angle at ([A-Z]), the largest of these angles\.$/.exec(p)
      const inX = inside ?? outside
      if (inX) {
        const [, word, names, list, asked] = inX as unknown as [string, string, string, string, string]
        const sides = SIDES[word]!
        expect(names, where).toHaveLength(sides)
        const read = inside
          ? [...list.matchAll(/m∠([A-Z]) = \((.+?)\)°/g)].map((g) => ({ at: g[1]!, e: lin(g[2]!) }))
          : [...list.matchAll(/\((.+?)\)° at ([A-Z])/g)].map((g) => ({ at: g[2]!, e: lin(g[1]!) }))
        expect(read.map((r) => r.at).join(''), where).toBe(names)
        const all = read.reduce<Lin>((sum, r) => [add(sum[0], r.e[0]), add(sum[1], r.e[1])], [q(0), q(0)])
        const none: Lin = [q(0), q(0)]
        const x = solveSum(all, none, inside ? 180 * sides - 360 : 360)
        expect(x, `${where} (one solution)`).not.toBeNull()
        expect(show(readQ(stage(a, 'x').answerText)), where).toBe(show(x!))
        const measures = read.map((r) => num(at(r.e, x!)))
        for (const m of measures) expect(m >= (inside ? 25 : 15) && m <= 165, `${where} angle ${m}`).toBe(true)
        expect(new Set(measures).size, where).toBe(sides)
        expect(read[measures.indexOf(Math.max(...measures))]!.at, where).toBe(asked)
        expect(Number(stage(a, 'result').answerText), where).toBe(Math.max(...measures))
        // The other sum is the slip, and on this many sides it is a different number.
        const slip = solveSum(all, none, inside ? 180 * sides : 180 * sides - 360)
        expect(stage(a, 'x').traps.map((t) => t.text), where).toEqual([show(slip!)])
        expect(show(slip!), where).not.toBe(show(x!))
        seen[inside ? 'interior' : 'exterior']++
        checkGrades(a, `gpa.polygon/${seed}`)
        continue
      }
      let want: Q
      let n: number
      let m: RegExpExecArray | null
      if ((m = /^What is the sum of the interior angles of a convex ([a-z]+|\d+-gon)\?$/.exec(p))) {
        n = sidesIn(m[1]!)
        want = q((n - 2) * 180)
      } else if ((m = /^What is each interior angle of a regular ([a-z]+|\d+-gon)\?$/.exec(p))) {
        n = sidesIn(m[1]!)
        want = q((n - 2) * 180, n)
      } else if ((m = /^What is each exterior angle of a regular ([a-z]+|\d+-gon)\?$/.exec(p))) {
        n = sidesIn(m[1]!)
        want = q(360, n)
      } else if ((m = /^Each interior angle of a regular polygon measures (\d+(?:\/\d+)?)°\. How many sides does it have\?$/.exec(p))) {
        const angle = readQ(m[1]!)
        const sides = div(q(360), sub(q(180), angle))
        expect(sides.d, `${where} whole number of sides`).toBe(1n)
        n = Number(sides.n)
        want = sides
      } else if ((m = /^Each exterior angle of a regular polygon measures (\d+(?:\/\d+)?)°\. How many sides does it have\?$/.exec(p))) {
        const sides = div(q(360), readQ(m[1]!))
        expect(sides.d, `${where} whole number of sides`).toBe(1n)
        n = Number(sides.n)
        want = sides
      } else if ((m = /^What is the sum of the exterior angles of a convex ([a-z]+|\d+-gon), one at each vertex\?$/.exec(p))) {
        n = sidesIn(m[1]!)
        want = q(360)
      } else {
        throw new Error(`unread: ${where}`)
      }
      expect(n >= 5 && n <= 36, `${where} sides ${n}`).toBe(true)
      expect(show(readQ(stage(a, 'result').answerText)), where).toBe(show(want))
      checkGrades(a, `gpa.polygon/${seed}`)
    }
    expect(seen.interior > 0 && seen.exterior > 0, JSON.stringify(seen)).toBe(true)
  }, 120000)
})

describe('line answers, read as a student writes them', () => {
  it('every equivalent form of a right line is correct; the parenthesized slope too', () => {
    // Through (3, 4), perpendicular to y = 5x + 1: y = (-1/5)x + 23/5.
    const a = handEquation({ m: [5, 1], k: 1 }, [3, 4], 'perp').answer
    expect(stage(a, 'result').answerText.replace(/\s+/g, '')).toMatch(/y=-\(?1\/5\)?x\+23\/5/)
    for (const typed of ['y = -1/5x + 23/5', 'y = (-1/5)x + 23/5', 'y = -(1/5)x + 23/5', 'y = -x/5 + 23/5', 'y - 4 = -1/5(x - 3)', 'x + 5y = 23', '5y = -x + 23']) {
      expect(gradeGeoStage(a, 'result', typed).verdict, typed).toBe('correct')
    }
    expect(gradeGeoStage(a, 'result', 'y = 5x - 11').verdict).not.toBe('correct')
  })
})
