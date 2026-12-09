/**
 * Unit 12 transformations solved again independently from the prompt text alone (using only the grammar documented at
 * the top of unit12Transform.ts; no generator helper is imported and `params` is never read). Also verifies that the
 * figure's grid, vertices, triangle segments, reflection lines, and centers match the words, and that the image is
 * never drawn when it is the answer.
 */
import { describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import type { GeometryAnswer } from '@/content/types'
import type { GeoPoint } from '@/shared/types'

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1)
const HEAVY = 120_000
const OPENERS = ['Use the figure. ', 'Study the figure. ', 'Look at the figure. ']

// --- independent exact rational arithmetic ------------------------------------------------------------------------

type Rat = [bigint, bigint]
type Pt = [Rat, Rat]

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
const div = (a: Rat, b: Rat): Rat => rat(a[0] * b[1], a[1] * b[0])
const neg = (a: Rat): Rat => [-a[0], a[1]]
const sameRat = (a: Rat, b: Rat) => a[0] === b[0] && a[1] === b[1]
const samePt = (a: Pt, b: Pt) => sameRat(a[0], b[0]) && sameRat(a[1], b[1])
const num = (r: Rat) => Number(r[0]) / Number(r[1])

function parseIntVal(s: string): number {
  return Number(s.replace(/−/g, '-'))
}

function parseRat(s: string): Rat {
  const t = s.trim().replace(/−/g, '-')
  const m = /^(-?\d+)(?:\/(\d+))?$/.exec(t)
  if (!m) throw new Error(`bad rational “${s}”`)
  return rat(Number(m[1]), m[2] ? Number(m[2]) : 1)
}

function parseStoredPoint(s: string): Pt {
  const m = /^\(([^,]+),\s*([^)]+)\)$/.exec(s.trim())
  if (!m) throw new Error(`bad stored point “${s}”`)
  return [parseRat(m[1]!), parseRat(m[2]!)]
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
  if (Math.abs(p.x - x) > 1e-6 || Math.abs(p.y - y) > 1e-6) throw new Error(`${label} drawn at (${p.x}, ${p.y}), stated (${x}, ${y})`)
}

function requireTriangle(a: GeometryAnswer, verts: Record<'A' | 'B' | 'C', [number, number]>) {
  requirePtAt(a, 'A', verts.A[0], verts.A[1])
  requirePtAt(a, 'B', verts.B[0], verts.B[1])
  requirePtAt(a, 'C', verts.C[0], verts.C[1])
  const segs = (a.figure.segments ?? []).map((s) => [s.from, s.to].sort().join('')).sort()
  if (JSON.stringify(segs) !== JSON.stringify(['AB', 'AC', 'BC'])) throw new Error(`bad segments: ${segs.join(', ')}`)
}

function requireNoImageDrawn(a: GeometryAnswer, forbidden: readonly string[]) {
  for (const p of a.figure.points) {
    if (forbidden.includes(p.label ?? '')) throw new Error(`image point ${p.label} was drawn`)
  }
}

function requireInGrid(a: GeometryAnswer, pts: readonly [number, number][]) {
  const g = a.figure.grid
  if (!g) throw new Error('missing coordinate grid')
  for (const [x, y] of pts) {
    if (x < g.xMin || x > g.xMax || y < g.yMin || y > g.yMax) {
      throw new Error(`point (${x}, ${y}) outside grid [${g.xMin}, ${g.xMax}] x [${g.yMin}, ${g.yMax}]`)
    }
  }
}

type LineSpec =
  | { kind: 'xAxis' }
  | { kind: 'yAxis' }
  | { kind: 'yEqX' }
  | { kind: 'yEqNegX' }
  | { kind: 'vert'; c: number }
  | { kind: 'horiz'; c: number }

function parseLine(s: string): LineSpec {
  if (s === 'the x-axis') return { kind: 'xAxis' }
  if (s === 'the y-axis') return { kind: 'yAxis' }
  if (s === 'the line y = x') return { kind: 'yEqX' }
  if (s === 'the line y = −x') return { kind: 'yEqNegX' }
  let m = /^the line x = ([−-]?\d+)$/.exec(s)
  if (m) return { kind: 'vert', c: parseIntVal(m[1]!) }
  m = /^the line y = ([−-]?\d+)$/.exec(s)
  if (m) return { kind: 'horiz', c: parseIntVal(m[1]!) }
  throw new Error(`unreadable line “${s}”`)
}

function reflectPt(p: Pt, line: LineSpec): Pt {
  if (line.kind === 'xAxis') return [p[0], neg(p[1])]
  if (line.kind === 'yAxis') return [neg(p[0]), p[1]]
  if (line.kind === 'yEqX') return [p[1], p[0]]
  if (line.kind === 'yEqNegX') return [neg(p[1]), neg(p[0])]
  if (line.kind === 'vert') return [sub(rat(2 * line.c), p[0]), p[1]]
  return [p[0], sub(rat(2 * line.c), p[1])]
}

function requireLineDrawn(a: GeometryAnswer, line: LineSpec) {
  const lines = a.figure.lines ?? []
  if (lines.length !== 1) throw new Error(`expected 1 reflection line, found ${lines.length}`)
  const [id1, id2] = lines[0]!.through
  const p1 = a.figure.points.find((p) => p.id === id1)
  const p2 = a.figure.points.find((p) => p.id === id2)
  if (!p1 || !p2) throw new Error('line endpoints missing')
  if (Math.hypot(p1.x - p2.x, p1.y - p2.y) < 1e-6) throw new Error('degenerate reflection line')
  for (const p of [p1, p2]) {
    if (line.kind === 'xAxis' && Math.abs(p.y) > 1e-6) throw new Error('line not x-axis')
    if (line.kind === 'yAxis' && Math.abs(p.x) > 1e-6) throw new Error('line not y-axis')
    if (line.kind === 'yEqX' && Math.abs(p.x - p.y) > 1e-6) throw new Error('line not y = x')
    if (line.kind === 'yEqNegX' && Math.abs(p.x + p.y) > 1e-6) throw new Error('line not y = -x')
    if (line.kind === 'vert' && Math.abs(p.x - line.c) > 1e-6) throw new Error(`line not x = ${line.c}`)
    if (line.kind === 'horiz' && Math.abs(p.y - line.c) > 1e-6) throw new Error(`line not y = ${line.c}`)
  }
}

function rotatePt(p: Pt, rot: string): Pt {
  if (rot === '90° counterclockwise') return [neg(p[1]), p[0]]
  if (rot === '90° clockwise' || rot === '270° counterclockwise') return [p[1], neg(p[0])]
  if (rot === '180° counterclockwise' || rot === '180° clockwise') return [neg(p[0]), neg(p[1])]
  throw new Error(`unknown rotation “${rot}”`)
}

function parseRule(s: string): [number, number] {
  const m = /^\(x, y\) → \(x ([+−-]) (\d+), y ([+−-]) (\d+)\)$/.exec(s)
  if (!m) throw new Error(`bad rule “${s}”`)
  const a = (m[1] === '+' ? 1 : -1) * Number(m[2])
  const b = (m[3] === '+' ? 1 : -1) * Number(m[4])
  return [a, b]
}

function parseWords(s: string): [number, number] {
  const m = /^(\d+) units? (left|right) and (\d+) units? (up|down)$/.exec(s)
  if (!m) throw new Error(`bad words “${s}”`)
  const a = (m[2] === 'right' ? 1 : -1) * Number(m[1])
  const b = (m[4] === 'up' ? 1 : -1) * Number(m[3])
  return [a, b]
}

const TRI_RE = /^Triangle ABC has vertices A\(([−-]?\d+), ([−-]?\d+)\), B\(([−-]?\d+), ([−-]?\d+)\), and C\(([−-]?\d+), ([−-]?\d+)\)\. (.+)$/

function parseTriHeader(body: string): { verts: Record<'A' | 'B' | 'C', [number, number]>; rest: string } {
  const m = TRI_RE.exec(body)
  if (!m) throw new Error(`missing triangle header: ${body}`)
  return {
    verts: {
      A: [parseIntVal(m[1]!), parseIntVal(m[2]!)],
      B: [parseIntVal(m[3]!), parseIntVal(m[4]!)],
      C: [parseIntVal(m[5]!), parseIntVal(m[6]!)],
    },
    rest: m[7]!,
  }
}

function checkPointStages(a: GeometryAnswer, expected: Pt[]) {
  if (a.stages.length !== expected.length) throw new Error(`expected ${expected.length} parts, got ${a.stages.length}`)
  a.stages.forEach((s, i) => {
    const got = parseStoredPoint(s.answerText)
    if (!samePt(got, expected[i]!)) throw new Error(`${s.label}: stored ${s.answerText}, computed (${num(expected[i]![0])}, ${num(expected[i]![1])})`)
  })
}

// --- per-template solvers -----------------------------------------------------------------------------------------

function solveReflect(a: GeometryAnswer) {
  const { verts, rest } = parseTriHeader(strip(a.prompt))
  requireTriangle(a, verts)
  requireNoImageDrawn(a, ['A′', 'B′', 'C′'])
  let m = /^Find the image ([ABC])′ of vertex \1 when triangle ABC is reflected across (.+)\.$/.exec(rest)
  if (m) {
    const v = m[1] as 'A' | 'B' | 'C'
    const line = parseLine(m[2]!)
    const pt: Pt = [rat(verts[v][0]), rat(verts[v][1])]
    const img = reflectPt(pt, line)
    checkPointStages(a, [img])
    requireLineDrawn(a, line)
    requireInGrid(a, [verts.A, verts.B, verts.C, [num(img[0]), num(img[1])]])
    return
  }
  m = /^Triangle ABC is reflected across (.+)\. Find the coordinates of A′, B′, and C′\.$/.exec(rest)
  if (!m) throw new Error(`unreadable reflect ask: ${rest}`)
  const line = parseLine(m[1]!)
  const imgs = (['A', 'B', 'C'] as const).map((v) => reflectPt([rat(verts[v][0]), rat(verts[v][1])], line))
  checkPointStages(a, imgs)
  requireLineDrawn(a, line)
  requireInGrid(a, [verts.A, verts.B, verts.C, ...imgs.map((p): [number, number] => [num(p[0]), num(p[1])])])
}

function solveTranslate(a: GeometryAnswer) {
  const body = strip(a.prompt)
  const fm = /^A translation maps point P\(([−-]?\d+), ([−-]?\d+)\) to P′\(([−-]?\d+), ([−-]?\d+)\)\. Write the translation rule in the form \(x, y\) → \(x \+ a, y \+ b\) by finding a and b\.$/.exec(body)
  if (fm) {
    const [x1, y1, x2, y2] = [parseIntVal(fm[1]!), parseIntVal(fm[2]!), parseIntVal(fm[3]!), parseIntVal(fm[4]!)]
    requirePtAt(a, 'P', x1, y1)
    requirePtAt(a, 'P′', x2, y2)
    requireInGrid(a, [[x1, y1], [x2, y2]])
    if (a.stages.length !== 2) throw new Error('expected 2 parts for find rule')
    if (!sameRat(parseRat(a.stages[0]!.answerText), rat(x2 - x1))) throw new Error('wrong a')
    if (!sameRat(parseRat(a.stages[1]!.answerText), rat(y2 - y1))) throw new Error('wrong b')
    return
  }
  const { verts, rest } = parseTriHeader(body)
  requireTriangle(a, verts)
  requireNoImageDrawn(a, ['A′', 'B′', 'C′'])
  let shift: [number, number]
  let asked: ('A' | 'B' | 'C')[]
  let m: RegExpExecArray | null
  if ((m = /^Find the image ([ABC])′ of vertex \1 under the translation (.+)\.$/.exec(rest))) {
    asked = [m[1] as 'A' | 'B' | 'C']
    shift = parseRule(m[2]!)
  } else if ((m = /^Triangle ABC is translated by (.+)\. Find the coordinates of A′, B′, and C′\.$/.exec(rest))) {
    asked = ['A', 'B', 'C']
    shift = parseRule(m[1]!)
  } else if ((m = /^Find the image ([ABC])′ of vertex \1 when triangle ABC is translated (.+)\.$/.exec(rest))) {
    asked = [m[1] as 'A' | 'B' | 'C']
    shift = parseWords(m[2]!)
  } else if ((m = /^Triangle ABC is translated (.+)\. Find the coordinates of A′, B′, and C′\.$/.exec(rest))) {
    asked = ['A', 'B', 'C']
    shift = parseWords(m[1]!)
  } else {
    throw new Error(`unreadable translate ask: ${rest}`)
  }
  const imgs = asked.map((v): Pt => [rat(verts[v][0] + shift[0]), rat(verts[v][1] + shift[1])])
  checkPointStages(a, imgs)
  requireInGrid(a, [verts.A, verts.B, verts.C, ...imgs.map((p): [number, number] => [num(p[0]), num(p[1])])])
}

function solveRotate(a: GeometryAnswer) {
  const { verts, rest } = parseTriHeader(strip(a.prompt))
  requireTriangle(a, verts)
  requirePtAt(a, 'O', 0, 0)
  requireNoImageDrawn(a, ['A′', 'B′', 'C′'])
  let m = /^Find the image ([ABC])′ of vertex \1 when triangle ABC is rotated (.+) about the origin O\(0, 0\)\.$/.exec(rest)
  if (m) {
    const v = m[1] as 'A' | 'B' | 'C'
    const img = rotatePt([rat(verts[v][0]), rat(verts[v][1])], m[2]!)
    checkPointStages(a, [img])
    requireInGrid(a, [verts.A, verts.B, verts.C, [0, 0], [num(img[0]), num(img[1])]])
    return
  }
  m = /^Triangle ABC is rotated (.+) about the origin O\(0, 0\)\. Find the coordinates of A′, B′, and C′\.$/.exec(rest)
  if (!m) throw new Error(`unreadable rotate ask: ${rest}`)
  const imgs = (['A', 'B', 'C'] as const).map((v) => rotatePt([rat(verts[v][0]), rat(verts[v][1])], m![1]!))
  checkPointStages(a, imgs)
  requireInGrid(a, [verts.A, verts.B, verts.C, [0, 0], ...imgs.map((p): [number, number] => [num(p[0]), num(p[1])])])
}

function solveDilate(a: GeometryAnswer) {
  const body = strip(a.prompt)
  const fm = /^A dilation centered at the origin O\(0, 0\) maps point A\(([−-]?\d+), ([−-]?\d+)\) to A′\(([−-]?\d+), ([−-]?\d+)\)\. Find the scale factor of the dilation\.$/.exec(body)
  if (fm) {
    const [x1, y1, x2, y2] = [parseIntVal(fm[1]!), parseIntVal(fm[2]!), parseIntVal(fm[3]!), parseIntVal(fm[4]!)]
    requirePtAt(a, 'O', 0, 0)
    requirePtAt(a, 'A', x1, y1)
    requirePtAt(a, 'A′', x2, y2)
    requireInGrid(a, [[0, 0], [x1, y1], [x2, y2]])
    const kx = div(rat(x2), rat(x1))
    const ky = div(rat(y2), rat(y1))
    if (!sameRat(kx, ky)) throw new Error('inconsistent dilation scale factor')
    if (a.stages.length !== 1 || !sameRat(parseRat(a.stages[0]!.answerText), kx)) throw new Error('wrong scale factor')
    return
  }
  const { verts, rest } = parseTriHeader(body)
  requireTriangle(a, verts)
  requireNoImageDrawn(a, ['A′', 'B′', 'C′'])
  let m: RegExpExecArray | null
  if ((m = /^Find the image ([ABC])′ of vertex \1 under a dilation centered at the origin O\(0, 0\) with scale factor (\d+(?:\/\d+)?)\.$/.exec(rest))) {
    const v = m[1] as 'A' | 'B' | 'C'
    const k = parseRat(m[2]!)
    const img: Pt = [mul(k, rat(verts[v][0])), mul(k, rat(verts[v][1]))]
    requirePtAt(a, 'O', 0, 0)
    checkPointStages(a, [img])
    requireInGrid(a, [verts.A, verts.B, verts.C, [0, 0], [num(img[0]), num(img[1])]])
    return
  }
  if ((m = /^Triangle ABC is dilated about the origin O\(0, 0\) with scale factor (\d+(?:\/\d+)?)\. Find the coordinates of A′, B′, and C′\.$/.exec(rest))) {
    const k = parseRat(m[1]!)
    const imgs = (['A', 'B', 'C'] as const).map((v): Pt => [mul(k, rat(verts[v][0])), mul(k, rat(verts[v][1]))])
    requirePtAt(a, 'O', 0, 0)
    checkPointStages(a, imgs)
    requireInGrid(a, [verts.A, verts.B, verts.C, [0, 0], ...imgs.map((p): [number, number] => [num(p[0]), num(p[1])])])
    return
  }
  if ((m = /^Find the image ([ABC])′ of vertex \1 under a dilation centered at P\(([−-]?\d+), ([−-]?\d+)\) with scale factor (\d+(?:\/\d+)?)\.$/.exec(rest))) {
    const v = m[1] as 'A' | 'B' | 'C'
    const px = parseIntVal(m[2]!)
    const py = parseIntVal(m[3]!)
    const k = parseRat(m[4]!)
    const img: Pt = [add(rat(px), mul(k, rat(verts[v][0] - px))), add(rat(py), mul(k, rat(verts[v][1] - py)))]
    requirePtAt(a, 'P', px, py)
    checkPointStages(a, [img])
    requireInGrid(a, [verts.A, verts.B, verts.C, [px, py], [num(img[0]), num(img[1])]])
    return
  }
  throw new Error(`unreadable dilate ask: ${rest}`)
}

function parseStep(s: string): { apply: (p: Pt) => Pt; line?: LineSpec; origin?: boolean } {
  let m = /^reflected across (.+)$/.exec(s)
  if (m) {
    const line = parseLine(m[1]!)
    return { apply: (p) => reflectPt(p, line), line }
  }
  m = /^translated by (.+)$/.exec(s)
  if (m) {
    const [dx, dy] = parseRule(m[1]!)
    return { apply: (p) => [add(p[0], rat(dx)), add(p[1], rat(dy))] }
  }
  m = /^rotated (.+) about the origin O\(0, 0\)$/.exec(s)
  if (m) {
    const rot = m[1]!
    return { apply: (p) => rotatePt(p, rot), origin: true }
  }
  m = /^dilated about the origin O\(0, 0\) with scale factor (\d+(?:\/\d+)?)$/.exec(s)
  if (m) {
    const k = parseRat(m[1]!)
    return { apply: (p) => [mul(k, p[0]), mul(k, p[1])], origin: true }
  }
  throw new Error(`unreadable composition step “${s}”`)
}

function solveCompose(a: GeometryAnswer) {
  const { verts, rest } = parseTriHeader(strip(a.prompt))
  requireTriangle(a, verts)
  requireNoImageDrawn(a, ['A′', 'B′', 'C′', 'A″', 'B″', 'C″'])
  const m = /^Find the final image ([ABC])″ of vertex \1 after triangle ABC is (.+), then (.+)\.$/.exec(rest)
  if (!m) throw new Error(`unreadable compose ask: ${rest}`)
  const v = m[1] as 'A' | 'B' | 'C'
  const s1 = parseStep(m[2]!)
  const s2 = parseStep(m[3]!)
  const start: Pt = [rat(verts[v][0]), rat(verts[v][1])]
  const mid = s1.apply(start)
  const fin = s2.apply(mid)
  const rev = s1.apply(s2.apply(start))
  if (samePt(fin, rev)) throw new Error('composition order does not matter on this vertex')
  checkPointStages(a, [fin])
  const line = s1.line ?? s2.line
  if (line) requireLineDrawn(a, line)
  if (s1.origin || s2.origin) requirePtAt(a, 'O', 0, 0)
  requireInGrid(a, [verts.A, verts.B, verts.C, [num(mid[0]), num(mid[1])], [num(fin[0]), num(fin[1])]])
}

const SOLVERS: Record<string, (a: GeometryAnswer) => void> = {
  'tf.reflect': solveReflect,
  'tf.translate': solveTranslate,
  'tf.rotate': solveRotate,
  'tf.dilate': solveDilate,
  'tf.compose': solveCompose,
}

describe('unit 12 transformations solved again from the wording', () => {
  describe.each(Object.keys(SOLVERS))('%s', (template) => {
    it(
      'decides every answer from the prompt text alone and verifies the coordinate figure',
      () => {
        const bad: string[] = []
        for (const seed of SEEDS) {
          const p = generateProblem('geoTransform', template, seed)
          if (p.answer.type !== 'geometry') throw new Error('not geometry')
          const a = p.answer
          if (/\[object|undefined|NaN/.test(`${a.prompt}\n${a.figure.ariaLabel}`)) bad.push(`${template}/${seed}: broken text`)
          try {
            SOLVERS[template]!(a)
          } catch (e) {
            bad.push(`${template}/${seed}: ${e instanceof Error ? e.message : String(e)}\n${a.prompt}`)
            if (bad.length >= 6) break
          }
        }
        expect(bad.join('\n---\n')).toBe('')
      },
      HEAVY,
    )
  })
})
