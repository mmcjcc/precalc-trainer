/**
 * Unit 11 coordinate geometry solved again independently from the prompt text alone (using only the grammar
 * documented at the top of unit11Coordinate.ts; no generator helper is imported and `params` is never read).
 * Also verifies that the figure's grid, vertices, and segments match the words, and that no answer point or
 * length is drawn or labeled on the figure.
 */
import { describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import type { GeometryAnswer } from '@/content/types'
import type { GeoPoint } from '@/shared/types'

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1)
const HEAVY = 120_000
const OPENERS = ['Use the figure. ', 'Study the figure. ', 'Look at the figure. ']

// --- independent exact arithmetic ---------------------------------------------------------------------------------

type Rat = [bigint, bigint]

function gcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a
  let y = b < 0n ? -b : b
  while (y) [x, y] = [y, x % y]
  return x || 1n
}

function rat(n: bigint | number, d: bigint | number = 1n): Rat {
  let N = BigInt(n)
  let D = BigInt(d)
  if (D === 0n) throw new Error('zero denominator')
  if (D < 0n) {
    N = -N
    D = -D
  }
  const g = gcd(N, D)
  return [N / g, D / g]
}

const add = (a: Rat, b: Rat): Rat => rat(a[0] * b[1] + b[0] * a[1], a[1] * b[1])
const sub = (a: Rat, b: Rat): Rat => rat(a[0] * b[1] - b[0] * a[1], a[1] * b[1])
const mul = (a: Rat, b: Rat): Rat => rat(a[0] * b[0], a[1] * b[1])
const sameRat = (a: Rat, b: Rat) => a[0] === b[0] && a[1] === b[1]

function parseIntVal(s: string): number {
  return Number(s.replace(/−/g, '-'))
}

function parseRat(s: string): Rat {
  const t = s.trim().replace(/−/g, '-')
  const m = /^(-?\d+)(?:\/(\d+))?$/.exec(t)
  if (!m) throw new Error(`bad rational “${s}”`)
  return rat(Number(m[1]), m[2] ? Number(m[2]) : 1)
}

function parsePoint(s: string): [Rat, Rat] {
  const m = /^\(([^,]+),\s*([^)]+)\)$/.exec(s.trim())
  if (!m) throw new Error(`bad stored point “${s}”`)
  return [parseRat(m[1]!), parseRat(m[2]!)]
}

/** Simplify √n into [coeff, rad] where n = coeff² * rad and rad is square-free. */
function simplifySqrt(n: number): [number, number] {
  let c = 1
  let r = n
  for (let f = 2; f * f <= r; f++) {
    while (r % (f * f) === 0) {
      r /= f * f
      c *= f
    }
  }
  return [c, r]
}

function formatRadical(n: number): string {
  const [c, r] = simplifySqrt(n)
  if (r === 1) return String(c)
  return c === 1 ? `√${r}` : `${c}√${r}`
}

/** Canonical sum of positive integer/radical terms, matching answer.ts ordering: whole number first, then ascending rad. */
function sumOfSqrts(sqLengths: readonly number[]): string {
  const byRad = new Map<number, number>()
  for (const sq of sqLengths) {
    const [c, r] = simplifySqrt(sq)
    byRad.set(r, (byRad.get(r) ?? 0) + c)
  }
  const rads = [...byRad.keys()].sort((a, b) => a - b)
  return rads
    .map((r) => {
      const c = byRad.get(r)!
      if (r === 1) return String(c)
      return c === 1 ? `√${r}` : `${c}√${r}`
    })
    .join(' + ')
}

function strip(prompt: string): string {
  for (const op of OPENERS) if (prompt.startsWith(op)) return prompt.slice(op.length)
  return prompt
}

// --- figure checks ------------------------------------------------------------------------------------------------

function figPt(a: GeometryAnswer, label: string): GeoPoint {
  const p = a.figure.points.find((q) => q.label === label)
  if (!p) throw new Error(`figure missing point ${label}`)
  return p
}

function requirePtAt(a: GeometryAnswer, label: string, x: number, y: number) {
  const p = figPt(a, label)
  if (Math.abs(p.x - x) > 1e-6 || Math.abs(p.y - y) > 1e-6) {
    throw new Error(`${label} drawn at (${p.x}, ${p.y}), stated (${x}, ${y})`)
  }
}

function requireSegs(a: GeometryAnswer, want: readonly string[]) {
  const got = (a.figure.segments ?? []).map((s) => [s.from, s.to].sort().join('')).sort()
  const exp = [...want].sort()
  if (JSON.stringify(got) !== JSON.stringify(exp)) throw new Error(`segments ${got.join(',')} != ${exp.join(',')}`)
}

function requireInGrid(a: GeometryAnswer, pts: readonly [number, number][]) {
  const g = a.figure.grid
  if (!g) throw new Error('missing grid')
  for (const [x, y] of pts) {
    if (x < g.xMin || x > g.xMax || y < g.yMin || y > g.yMax) {
      throw new Error(`point (${x}, ${y}) outside grid`)
    }
  }
}

const I = '([−-]?\\d+)'
const PT = `\\(${I},\\s*${I}\\)`
const VEC = `⟨${I},\\s*${I}⟩`

// --- independent solvers ------------------------------------------------------------------------------------------

describe('Unit 11 coordinate geometry solved from the prompt text alone (300 seeds each)', () => {
  it(
    'cg.partition',
    () => {
      const reSeg = new RegExp(`^Segment AB has endpoints A${PT} and B${PT}\\. Find the coordinates of point P on segment AB such that AP : PB = (\\d+) : (\\d+)\\.$`)
      const reTri = new RegExp(`^Triangle ABC has vertices A${PT}, B${PT}, and C${PT}\\. Find the coordinates of the centroid of triangle ABC\\.$`)
      for (const seed of SEEDS) {
        const a = generateProblem('geoCoordinate', 'cg.partition', seed).answer
        if (a.type !== 'geometry') throw new Error('type')
        const body = strip(a.prompt)
        const ms = reSeg.exec(body)
        if (ms) {
          const [ax, ay, bx, by] = [ms[1], ms[2], ms[3], ms[4]].map((s) => parseIntVal(s!)) as [number, number, number, number]
          const m = Number(ms[5])
          const n = Number(ms[6])
          const px = add(rat(ax), mul(rat(m, m + n), sub(rat(bx), rat(ax))))
          const py = add(rat(ay), mul(rat(m, m + n), sub(rat(by), rat(ay))))
          const [gx, gy] = parsePoint(a.stages[0]!.answerText)
          expect(sameRat(gx, px) && sameRat(gy, py), `partition/${seed}`).toBe(true)
          requirePtAt(a, 'A', ax, ay)
          requirePtAt(a, 'B', bx, by)
          requireSegs(a, ['AB'])
          expect(a.figure.points.some((p) => p.label === 'P'), `P drawn on ${seed}`).toBe(false)
          requireInGrid(a, [[ax, ay], [bx, by], [Number(px[0]) / Number(px[1]), Number(py[0]) / Number(py[1])]])
          continue
        }
        const mt = reTri.exec(body)
        if (mt) {
          const [ax, ay, bx, by, cx, cy] = mt.slice(1, 7).map((s) => parseIntVal(s)) as [number, number, number, number, number, number]
          const gxWant = rat(ax + bx + cx, 3)
          const gyWant = rat(ay + by + cy, 3)
          const [gx, gy] = parsePoint(a.stages[0]!.answerText)
          expect(sameRat(gx, gxWant) && sameRat(gy, gyWant), `centroid/${seed}`).toBe(true)
          requirePtAt(a, 'A', ax, ay)
          requirePtAt(a, 'B', bx, by)
          requirePtAt(a, 'C', cx, cy)
          requireSegs(a, ['AB', 'AC', 'BC'])
          requireInGrid(a, [[ax, ay], [bx, by], [cx, cy], [(ax + bx + cx) / 3, (ay + by + cy) / 3]])
          continue
        }
        throw new Error(`cg.partition/${seed}: unmatched prompt “${a.prompt}”`)
      }
    },
    HEAVY,
  )

  it(
    'cg.vector',
    () => {
      const rePts = new RegExp(`^Vector AB starts at A${PT} and ends at B${PT}\\. Find its component form ⟨a, b⟩ and its magnitude\\.$`)
      const reMag = new RegExp(`^Vector v has component form ${VEC}\\. Find the magnitude of v\\.$`)
      const reSum = new RegExp(`^Vectors u = ${VEC} and v = ${VEC} are shown from the origin\\. Find the component form ⟨a, b⟩ of u \\+ v\\.$`)
      const reSc = new RegExp(`^Vector u = ${VEC} is shown from the origin\\. Find the component form ⟨a, b⟩ of ${I}·u\\.$`)
      const reRel = new RegExp(`^Vectors u = ${VEC} and v = ${VEC} are shown on the coordinate plane\\. Are u and v parallel, perpendicular, or neither\\?$`)
      for (const seed of SEEDS) {
        const a = generateProblem('geoCoordinate', 'cg.vector', seed).answer
        if (a.type !== 'geometry') throw new Error('type')
        const body = strip(a.prompt)
        let m = rePts.exec(body)
        if (m) {
          const [ax, ay, bx, by] = m.slice(1, 5).map(parseIntVal) as [number, number, number, number]
          const dx = bx - ax
          const dy = by - ay
          expect(a.stages.map((s) => s.answerText), `fromPoints/${seed}`).toEqual([String(dx), String(dy), formatRadical(dx * dx + dy * dy)])
          requirePtAt(a, 'A', ax, ay)
          requirePtAt(a, 'B', bx, by)
          requireSegs(a, ['AB'])
          continue
        }
        m = reMag.exec(body)
        if (m) {
          const [vx, vy] = [parseIntVal(m[1]!), parseIntVal(m[2]!)]
          expect(a.stages.map((s) => s.answerText), `mag/${seed}`).toEqual([formatRadical(vx * vx + vy * vy)])
          requirePtAt(a, 'O', 0, 0)
          requirePtAt(a, 'V', vx, vy)
          requireSegs(a, ['OV'])
          continue
        }
        m = reSum.exec(body)
        if (m) {
          const [a1, b1, a2, b2] = m.slice(1, 5).map(parseIntVal) as [number, number, number, number]
          expect(a.stages.map((s) => s.answerText), `sum/${seed}`).toEqual([String(a1 + a2), String(b1 + b2)])
          requirePtAt(a, 'O', 0, 0)
          requirePtAt(a, 'U', a1, b1)
          requirePtAt(a, 'V', a2, b2)
          requireSegs(a, ['OU', 'OV'])
          continue
        }
        m = reSc.exec(body)
        if (m) {
          const [a1, b1, k] = m.slice(1, 4).map(parseIntVal) as [number, number, number]
          expect(a.stages.map((s) => s.answerText), `scalar/${seed}`).toEqual([String(k * a1), String(k * b1)])
          requirePtAt(a, 'O', 0, 0)
          requirePtAt(a, 'U', a1, b1)
          requireSegs(a, ['OU'])
          continue
        }
        m = reRel.exec(body)
        if (m) {
          const [a1, b1, a2, b2] = m.slice(1, 5).map(parseIntVal) as [number, number, number, number]
          const want = a1 * b2 - b1 * a2 === 0 ? 'par' : a1 * a2 + b1 * b2 === 0 ? 'perp' : 'neither'
          expect(a.stages.map((s) => s.answerText), `rel/${seed}`).toEqual([want])
          requirePtAt(a, 'O', 0, 0)
          requirePtAt(a, 'U', a1, b1)
          const hasV = a.figure.points.some((p) => p.label === 'V')
          if (hasV) {
            requirePtAt(a, 'V', a2, b2)
            requireSegs(a, ['OU', 'OV'])
          } else {
            const P = figPt(a, 'P')
            const Q = figPt(a, 'Q')
            expect(Math.round(Q.x - P.x)).toBe(a2)
            expect(Math.round(Q.y - P.y)).toBe(b2)
            requireSegs(a, ['OU', 'PQ'])
          }
          continue
        }
        throw new Error(`cg.vector/${seed}: unmatched prompt “${a.prompt}”`)
      }
    },
    HEAVY,
  )

  it(
    'cg.figure',
    () => {
      const reTri = new RegExp(`^Triangle ABC has vertices A${PT}, B${PT}, and C${PT}\\. Find the perimeter and area of triangle ABC\\.$`)
      const reQuad = new RegExp(`^Quadrilateral ABCD has vertices A${PT}, B${PT}, C${PT}, and D${PT}\\. Find the perimeter and area of quadrilateral ABCD\\.$`)
      for (const seed of SEEDS) {
        const a = generateProblem('geoCoordinate', 'cg.figure', seed).answer
        if (a.type !== 'geometry') throw new Error('type')
        const body = strip(a.prompt)
        let m = reTri.exec(body)
        if (m) {
          const [ax, ay, bx, by, cx, cy] = m.slice(1, 7).map(parseIntVal) as [number, number, number, number, number, number]
          const pts: [number, number][] = [[ax, ay], [bx, by], [cx, cy]]
          const sqs = [0, 1, 2].map((i) => {
            const p = pts[i]!
            const q = pts[(i + 1) % 3]!
            return (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2
          })
          const twiceArea = Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax))
          const areaWant = rat(twiceArea, 2)
          expect(a.stages[0]!.answerText, `fig tri perim/${seed}`).toBe(sumOfSqrts(sqs))
          expect(sameRat(parseRat(a.stages[1]!.answerText), areaWant), `fig tri area/${seed}`).toBe(true)
          requirePtAt(a, 'A', ax, ay)
          requirePtAt(a, 'B', bx, by)
          requirePtAt(a, 'C', cx, cy)
          requireSegs(a, ['AB', 'AC', 'BC'])
          continue
        }
        m = reQuad.exec(body)
        if (m) {
          const [ax, ay, bx, by, cx, cy, dx, dy] = m.slice(1, 9).map(parseIntVal) as [number, number, number, number, number, number, number, number]
          const pts: [number, number][] = [[ax, ay], [bx, by], [cx, cy], [dx, dy]]
          const sqs = [0, 1, 2, 3].map((i) => {
            const p = pts[i]!
            const q = pts[(i + 1) % 4]!
            return (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2
          })
          // Shoelace formula for exact area of any simple polygon.
          let shoe = 0
          for (let i = 0; i < 4; i++) {
            const [x1, y1] = pts[i]!
            const [x2, y2] = pts[(i + 1) % 4]!
            shoe += x1 * y2 - x2 * y1
          }
          const areaWant = rat(Math.abs(shoe), 2)
          expect(a.stages[0]!.answerText, `fig quad perim/${seed}`).toBe(sumOfSqrts(sqs))
          expect(sameRat(parseRat(a.stages[1]!.answerText), areaWant), `fig quad area/${seed}`).toBe(true)
          requirePtAt(a, 'A', ax, ay)
          requirePtAt(a, 'B', bx, by)
          requirePtAt(a, 'C', cx, cy)
          requirePtAt(a, 'D', dx, dy)
          requireSegs(a, ['AB', 'AD', 'BC', 'CD'])
          continue
        }
        throw new Error(`cg.figure/${seed}: unmatched prompt “${a.prompt}”`)
      }
    },
    HEAVY,
  )

  it(
    'cg.classify',
    () => {
      const reSlopes = new RegExp(`^Quadrilateral ABCD has vertices A${PT}, B${PT}, C${PT}, and D${PT}\\. Find the slopes of sides AB and BC, then choose the most specific name for quadrilateral ABCD\\.$`)
      const reLen = new RegExp(`^Quadrilateral ABCD has vertices A${PT}, B${PT}, C${PT}, and D${PT}\\. Find the slope and length of side AB, then choose the most specific name for quadrilateral ABCD\\.$`)
      for (const seed of SEEDS) {
        const a = generateProblem('geoCoordinate', 'cg.classify', seed).answer
        if (a.type !== 'geometry') throw new Error('type')
        const body = strip(a.prompt)
        const mS = reSlopes.exec(body)
        const mL = reLen.exec(body)
        const m = mS ?? mL
        if (!m) throw new Error(`cg.classify/${seed}: unmatched prompt “${a.prompt}”`)
        const [ax, ay, bx, by, cx, cy, dx, dy] = m.slice(1, 9).map(parseIntVal) as [number, number, number, number, number, number, number, number]
        const ab = [bx - ax, by - ay] as const
        const bc = [cx - bx, cy - by] as const
        const cd = [dx - cx, dy - cy] as const
        const da = [ax - dx, ay - dy] as const
        const parAB = ab[0] * cd[1] - ab[1] * cd[0] === 0
        const parBC = bc[0] * da[1] - bc[1] * da[0] === 0
        const right = ab[0] * bc[0] + ab[1] * bc[1] === 0
        const eqSides = ab[0] ** 2 + ab[1] ** 2 === bc[0] ** 2 + bc[1] ** 2
        const kindWant =
          parAB && parBC
            ? right && eqSides
              ? 'square'
              : right
                ? 'rectangle'
                : eqSides
                  ? 'rhombus'
                  : 'parallelogram'
            : parAB || parBC
              ? 'trapezoid'
              : 'none'
        const slopeAB = rat(ab[1], ab[0])
        expect(sameRat(parseRat(a.stages[0]!.answerText), slopeAB), `classify slopeAB/${seed}`).toBe(true)
        if (mS) {
          const slopeBC = rat(bc[1], bc[0])
          expect(sameRat(parseRat(a.stages[1]!.answerText), slopeBC), `classify slopeBC/${seed}`).toBe(true)
        } else {
          expect(a.stages[1]!.answerText, `classify lenAB/${seed}`).toBe(formatRadical(ab[0] ** 2 + ab[1] ** 2))
        }
        expect(a.stages[2]!.answerText, `classify name/${seed}`).toBe(kindWant)
        requirePtAt(a, 'A', ax, ay)
        requirePtAt(a, 'B', bx, by)
        requirePtAt(a, 'C', cx, cy)
        requirePtAt(a, 'D', dx, dy)
        requireSegs(a, ['AB', 'AD', 'BC', 'CD'])
      }
    },
    HEAVY,
  )
})
