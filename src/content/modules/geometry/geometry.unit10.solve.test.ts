/**
 * Unit 10 solved again from what she reads. The prompt is parsed with the grammar at the top of unit10Solids.ts.
 * Nothing here calls a generator helper: the areas and the volume are worked from the formulas, then held against
 * the answers, and the figure is measured against those same lengths.
 */
import { describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import type { GeometryAnswer } from '@/content/types'
import type { GeoFigureSpec, GeoPoint } from '@/shared/types'
import { geoSum, readGeoAnswer, sameGeoValue, simplifyRadical, type GeoQty, type GeoValue } from './answer'
import { PYR_OBLIQUE_K, PYR_OBLIQUE_THETAS } from './unit10Solids'

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1)
const HEAVY = 240_000
const TEMPLATES = ['sv.prism', 'sv.pyramid', 'sv.reverse'] as const
const OPENERS = ['Use the figure. ', 'Study the figure. ', 'Look at the figure. ']
const TOKEN = String.raw`(?:\d+√\d+|\(\d+√\d+\)\/\d+|√\d+\/\d+|√\d+|\d+\/\d+|\d+)`
const QTY = String.raw`${TOKEN}(?: \+ ${TOKEN})?`
const U = 'cm|m|in|ft'

type Ask = 'lateral' | 'total' | 'volume' | 'height' | 'edge' | 'slant'
type PrismBase = 'rectangle' | 'square' | 'right' | 'equilateral' | 'hexagon' | 'cube'
type PyrBase = 'square' | 'hexagon' | 'equilateral'
type Rat = { n: number; d: number }

interface Solved {
  asks: Ask[]
  values: GeoValue[]
  /** True height of the solid, for the figure. */
  height: number
  /** True slant height, pyramids only. */
  slant: number | null
  /** Base-edge lengths in order from b0, for the figure. */
  edges: number[]
}

function Q(n: number, d = 1, rad = 1): GeoQty {
  return simplifyRadical(n, d, rad)
}

function mul(a: GeoQty, b: GeoQty): GeoQty {
  return simplifyRadical(a.n * b.n, a.d * b.d, a.rad * b.rad)
}

function times(a: GeoQty, k: number): GeoQty {
  return simplifyRadical(a.n * k, a.d, a.rad)
}

function divQ(a: GeoQty, b: GeoQty): GeoQty {
  if (a.rad === b.rad) return simplifyRadical(a.n * b.d, a.d * b.n, 1)
  if (b.rad === 1) return simplifyRadical(a.n * b.d, a.d * b.n, a.rad)
  if (a.rad === 1) return simplifyRadical(a.n * b.d, a.d * b.n * b.rad, b.rad)
  throw new Error(`radicals ${a.rad} and ${b.rad} do not divide`)
}

function sqrtOf(n: number, d: number): GeoQty {
  if (n < 0 || d < 0) {
    n = -n
    d = -d
  }
  if (n <= 0 || d <= 0) throw new Error(`sqrt of ${n}/${d}`)
  return simplifyRadical(1, d, n * d)
}

function qtyOf(text: string): GeoQty {
  const r = readGeoAnswer(text, { sum: true })
  if (!r.ok || r.value.kind !== 'qty') throw new Error(`not a single quantity: ${text}`)
  return r.value.q
}

function num(q: GeoQty): number {
  return (q.n / q.d) * Math.sqrt(q.rad)
}

function squareOf(q: GeoQty): Rat {
  return { n: q.n * q.n * q.rad, d: q.d * q.d }
}

function radd(a: Rat, b: Rat): Rat {
  return { n: a.n * b.d + b.n * a.d, d: a.d * b.d }
}

function rsub(a: Rat, b: Rat): Rat {
  return { n: a.n * b.d - b.n * a.d, d: a.d * b.d }
}

function lenWord(u: string): string {
  return u === 'in' ? 'inches' : u
}
function areaWord(u: string): string {
  return u === 'in' ? 'square inches' : `${u}²`
}
function volWord(u: string): string {
  return u === 'in' ? 'cubic inches' : `${u}³`
}

function strip(prompt: string): string {
  for (const opener of OPENERS) if (prompt.startsWith(opener)) return prompt.slice(opener.length)
  return prompt
}

function splitAsk(sentence: string): string[] {
  const m = /^Find the (.+)\.$/.exec(sentence)
  if (!m) throw new Error(`no ask: ${sentence}`)
  return m[1]!.split(/, the | and the /)
}

function asksOf(sentence: string, unit: string): Ask[] {
  return splitAsk(sentence).map((piece) => {
    if (piece === `lateral area in ${areaWord(unit)}`) return 'lateral'
    if (piece === `total area in ${areaWord(unit)}`) return 'total'
    if (piece === `volume in ${volWord(unit)}`) return 'volume'
    if (piece === `height of the prism in ${lenWord(unit)}` || piece === `height of the pyramid in ${lenWord(unit)}` || piece === `height in ${lenWord(unit)}`) return 'height'
    if (piece === `slant height in ${lenWord(unit)}`) return 'slant'
    if (piece === `length of an edge in ${lenWord(unit)}`) return 'edge'
    throw new Error(`ask “${piece}” for ${unit}`)
  })
}

function prismShape(text: string, unit: string): { base: PrismBase; l: number; w: number } {
  const u = unit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  let m = new RegExp(`^rectangular bases that are (\\d+) ${u} by (\\d+) ${u}$`).exec(text)
  if (m) return { base: 'rectangle', l: Number(m[1]), w: Number(m[2]) }
  m = new RegExp(`^square bases with sides of length (\\d+) ${u}$`).exec(text)
  if (m) return { base: 'square', l: Number(m[1]), w: 0 }
  m = new RegExp(`^right triangular bases with legs (\\d+) ${u} and (\\d+) ${u}$`).exec(text)
  if (m) return { base: 'right', l: Number(m[1]), w: Number(m[2]) }
  m = new RegExp(`^equilateral triangular bases with sides of length (\\d+) ${u}$`).exec(text)
  if (m) return { base: 'equilateral', l: Number(m[1]), w: 0 }
  m = new RegExp(`^regular hexagonal bases with sides of length (\\d+) ${u}$`).exec(text)
  if (m) return { base: 'hexagon', l: Number(m[1]), w: 0 }
  throw new Error(`prism base: ${text}`)
}

function pyrShape(text: string, unit: string): { base: PyrBase; s: number } {
  const u = unit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  let m = new RegExp(`^a square base with sides of length (\\d+) ${u}$`).exec(text)
  if (m) return { base: 'square', s: Number(m[1]) }
  m = new RegExp(`^a regular hexagonal base with sides of length (\\d+) ${u}$`).exec(text)
  if (m) return { base: 'hexagon', s: Number(m[1]) }
  m = new RegExp(`^an equilateral triangular base with sides of length (\\d+) ${u}$`).exec(text)
  if (m) return { base: 'equilateral', s: Number(m[1]) }
  throw new Error(`pyramid base: ${text}`)
}

interface Work {
  kind: 'prism' | 'pyramid'
  prism: PrismBase
  pyr: PyrBase
  l: number
  w: number
  h: GeoQty | null
  ell: GeoQty | null
  edge: GeoQty | null
  volume: GeoQty | null
  lateral: GeoQty | null
  total: GeoQty | null
  asks: Ask[]
}

function parse(prompt: string): Work {
  const body = strip(prompt)
  const cubeTotal = new RegExp(`^The total area of a cube is (${QTY}) (${U})²\\. (.+)$`).exec(body)
  if (cubeTotal) {
    const unit = cubeTotal[2]!
    return { kind: 'prism', prism: 'cube', pyr: 'square', l: 0, w: 0, h: null, ell: null, edge: null, volume: null, lateral: null, total: qtyOf(cubeTotal[1]!), asks: asksOf(cubeTotal[3]!, unit) }
  }
  const cube = new RegExp(`^A cube has edges of length (\\d+) (${U})\\. (.+)$`).exec(body)
  if (cube) {
    const l = Number(cube[1])
    return { kind: 'prism', prism: 'cube', pyr: 'square', l, w: 0, h: Q(l), ell: null, edge: null, volume: null, lateral: null, total: null, asks: asksOf(cube[3]!, cube[2]!) }
  }
  const prismH = new RegExp(`^A right prism has (.+), and the height of the prism is (\\d+) (${U})\\. (.+)$`).exec(body)
  if (prismH) {
    const shape = prismShape(prismH[1]!, prismH[3]!)
    return { kind: 'prism', prism: shape.base, pyr: 'square', l: shape.l, w: shape.w, h: Q(Number(prismH[2])), ell: null, edge: null, volume: null, lateral: null, total: null, asks: asksOf(prismH[4]!, prismH[3]!) }
  }
  const prismV = new RegExp(`^A right prism has (.+)\\. The volume of the prism is (${QTY}) (${U})³\\. (.+)$`).exec(body)
  if (prismV) {
    const shape = prismShape(prismV[1]!, prismV[3]!)
    return { kind: 'prism', prism: shape.base, pyr: 'square', l: shape.l, w: shape.w, h: null, ell: null, edge: null, volume: qtyOf(prismV[2]!), lateral: null, total: null, asks: asksOf(prismV[4]!, prismV[3]!) }
  }
  const pyr = new RegExp(`^A regular pyramid has (.+)\\. (The height of the pyramid is|The slant height of the pyramid is|A lateral edge of the pyramid is|The volume of the pyramid is|The lateral area of the pyramid is) (${QTY}) (${U})(²|³)?\\. (.+)$`).exec(body)
  if (!pyr) throw new Error(`unparsed: ${prompt}`)
  const shape = pyrShape(pyr[1]!, pyr[4]!)
  const word = pyr[2]!
  const mark = pyr[5] ?? ''
  const qty = qtyOf(pyr[3]!)
  const work: Work = { kind: 'pyramid', prism: 'square', pyr: shape.base, l: shape.s, w: 0, h: null, ell: null, edge: null, volume: null, lateral: null, total: null, asks: asksOf(pyr[6]!, pyr[4]!) }
  if (word.startsWith('The height')) {
    if (mark) throw new Error('height carries a unit mark')
    work.h = qty
  } else if (word.startsWith('The slant')) {
    if (mark) throw new Error('slant carries a unit mark')
    work.ell = qty
  } else if (word.startsWith('A lateral')) {
    if (mark) throw new Error('edge carries a unit mark')
    work.edge = qty
  } else if (word.startsWith('The volume')) {
    if (mark !== '³') throw new Error('volume unit')
    work.volume = qty
  } else {
    if (mark !== '²') throw new Error('area unit')
    work.lateral = qty
  }
  return work
}

function baseOf(base: PrismBase | PyrBase, l: number, w: number): { B: GeoQty; p: number; edges: number[] } {
  if (base === 'rectangle') return { B: Q(l * w), p: 2 * (l + w), edges: [l, w, l, w] }
  if (base === 'square' || base === 'cube') return { B: Q(l * l), p: 4 * l, edges: [l, l, l, l] }
  if (base === 'right') {
    const c2 = l * l + w * w
    const c = Math.round(Math.sqrt(c2))
    if (c * c !== c2) throw new Error(`legs ${l}, ${w} are not a triple`)
    return { B: Q((l * w) / 2), p: l + w + c, edges: [l, c, w] }
  }
  if (base === 'equilateral') return { B: Q(l * l, 4, 3), p: 3 * l, edges: [l, l, l] }
  return { B: Q(3 * l * l, 2, 3), p: 6 * l, edges: [l, l, l, l, l, l] }
}

function apothem2(base: PyrBase, s: number): Rat {
  if (base === 'square') return { n: s * s, d: 4 }
  if (base === 'hexagon') return { n: 3 * s * s, d: 4 }
  return { n: s * s, d: 12 }
}

function solve(work: Work): Solved {
  if (work.kind === 'prism') {
    if (work.total && work.prism === 'cube') {
      const s = sqrtOf(work.total.n, work.total.d * 6)
      const edge = num(s)
      return { asks: work.asks, values: [ { kind: 'qty', q: s } ], height: edge, slant: null, edges: [edge, edge, edge, edge] }
    }
    const base = baseOf(work.prism, work.l, work.w)
    const h = work.h ?? divQ(work.volume!, base.B)
    const L = mul(Q(base.p), h)
    const T = geoSum([L, times(base.B, 2)])
    const V = mul(base.B, h)
    const byAsk: Record<string, GeoValue> = { lateral: { kind: 'qty', q: L }, total: T, volume: { kind: 'qty', q: V }, height: { kind: 'qty', q: h } }
    return { asks: work.asks, values: work.asks.map((ask) => byAsk[ask]!), height: num(h), slant: null, edges: base.edges }
  }
  const base = baseOf(work.pyr, work.l, 0)
  const a2 = apothem2(work.pyr, work.l)
  let h = work.h
  let ell = work.ell
  if (work.volume && !h) h = divQ(times(work.volume, 3), base.B)
  if (work.edge) {
    const diff = rsub(squareOf(work.edge), { n: work.l * work.l, d: 4 })
    ell = sqrtOf(diff.n, diff.d)
  }
  if (work.lateral) ell = divQ(times(work.lateral, 2), Q(base.p))
  if (h && !ell) {
    const sum = radd(squareOf(h), a2)
    ell = sqrtOf(sum.n, sum.d)
  }
  if (ell && !h) {
    const diff = rsub(squareOf(ell), a2)
    h = sqrtOf(diff.n, diff.d)
  }
  if (!h || !ell) throw new Error('pyramid is missing a length')
  if (!work.edge && !work.lateral && work.h) {
    /* slant already from the height */
  }
  const L = divQ(mul(ell, Q(base.p)), Q(2))
  const T = geoSum([L, base.B])
  const V = divQ(mul(base.B, h), Q(3))
  const byAsk: Record<string, GeoValue> = {
    slant: { kind: 'qty', q: ell },
    height: { kind: 'qty', q: h },
    lateral: { kind: 'qty', q: L },
    total: T,
    volume: { kind: 'qty', q: V },
  }
  return { asks: work.asks, values: work.asks.map((ask) => byAsk[ask]!), height: num(h), slant: num(ell), edges: base.edges }
}

const LABEL: Record<Ask, string> = {
  lateral: 'Lateral area',
  total: 'Total area',
  volume: 'Volume',
  height: 'Height',
  edge: 'Edge',
  slant: 'Slant height',
}

function point(fig: GeoFigureSpec, id: string): GeoPoint {
  const p = fig.points.find((q) => q.id === id)
  if (!p) throw new Error(`no point ${id}`)
  return p
}

function dist(a: GeoPoint, b: GeoPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function unprojectPyr(p: GeoPoint, center: GeoPoint, thetaDeg: number): { x: number; z: number } {
  const t = (thetaDeg * Math.PI) / 180
  const px = p.x - center.x
  const py = p.y - center.y
  const z = py / (PYR_OBLIQUE_K * Math.sin(t))
  const x = px - PYR_OBLIQUE_K * z * Math.cos(t)
  return { x, z }
}

function distPointSeg(p: GeoPoint, a: GeoPoint, b: GeoPoint): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const l2 = dx * dx + dy * dy || 1
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

function pointInOrOnPoly(p: GeoPoint, poly: GeoPoint[]): boolean {
  for (let i = 0; i < poly.length; i++) {
    if (distPointSeg(p, poly[i]!, poly[(i + 1) % poly.length]!) < 1e-4) return true
  }
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!
    const b = poly[j]!
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

function figureAgrees(a: GeometryAnswer, solved: Solved): string | null {
  const fig = a.figure
  const close = (got: number, want: number) => Math.abs(got - want) < 1e-4
  const top = fig.points.find((q) => q.id === 't0')
  if (top) {
    if (!close(dist(point(fig, 'b0'), top), solved.height)) return `height drawn ${dist(point(fig, 'b0'), top)} want ${solved.height}`
    for (let i = 0; i < solved.edges.length; i++) {
      const got = dist(point(fig, `b${i}`), point(fig, `b${(i + 1) % solved.edges.length}`))
      // A right triangle stores the hypotenuse on b1–b2, then the second leg closes b2–b0.
      const want = solved.edges[i]!
      if (!close(got, want)) return `base edge b${i} drawn ${got} want ${want}`
    }
    return null
  }
  const apex = point(fig, 'a')
  const center = point(fig, 'o')
  if (!close(apex.x, center.x) || !close(apex.y - center.y, solved.height)) return 'pyramid apex not directly above center at height'
  if (solved.slant !== null && !close(dist(apex, point(fig, 'm')), solved.slant)) return 'slant height'
  const n = solved.edges.length
  const basePts = Array.from({ length: n }, (_, i) => point(fig, `b${i}`))
  if (pointInOrOnPoly(apex, basePts)) return 'pyramid apex inside base polygon'
  const matches = PYR_OBLIQUE_THETAS.some((theta) => {
    const unproj = basePts.map((p) => unprojectPyr(p, center, theta))
    return unproj.every((p, i) => {
      const q = unproj[(i + 1) % n]!
      return close(Math.hypot(q.x - p.x, q.z - p.z), solved.edges[i]!)
    })
  })
  if (!matches) return 'pyramid base edges do not match oblique projection'
  return null
}

describe.each(TEMPLATES)('%s solved from the prompt, 300 seeds', (template) => {
  it(
    'the prompt, the answers and the figure agree with the formulas',
    () => {
      for (const seed of SEEDS) {
        const p = generateProblem('geoPrismsPyramids', template, seed)
        if (p.answer.type !== 'geometry') throw new Error('not geometry')
        const a = p.answer
        const where = `${template}/${seed}`
        const solved = solve(parse(a.prompt))
        expect(a.stages.map((s) => s.label), where).toEqual(solved.asks.map((ask) => LABEL[ask]))
        for (let i = 0; i < solved.values.length; i++) {
          const got = readGeoAnswer(a.stages[i]!.answerText, { sum: true })
          expect(got.ok, `${where} ${a.stages[i]!.answerText}`).toBe(true)
          if (!got.ok) continue
          expect(sameGeoValue(got.value, solved.values[i]!), `${where} ${a.stages[i]!.label}: ${a.stages[i]!.answerText}`).toBe(true)
        }
        expect(figureAgrees(a, solved), where).toBeNull()
      }
    },
    HEAVY,
  )
})
