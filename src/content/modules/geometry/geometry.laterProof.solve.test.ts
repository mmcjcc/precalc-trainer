/**
 * The later proofs, proved again from what she sees: the Given list, the sentence about the figure, and the figure's
 * points. For every row, each reason in the bank is tried against the rows above it. Exactly the reasons that work may
 * grade correct, and on a row that asks for its statement exactly one choice may follow from the rows above, whatever
 * reason is tried. Nothing is read from the generator: facts are parsed from the printed text, and which angles are
 * vertical, or on opposite sides of a line, is worked out from the coordinates.
 */
import { describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import type { GeometryAnswer } from '@/content/types'
import type { GeoFigureSpec, ModuleId } from '@/shared/types'
import { gradeGeoStage } from './grade'
import { REASONS, type ReasonId } from './reasons'

const SEEDS = 300
const HEAVY = 240_000
/** The figure's points are stored to six decimals, so a true fact can be off by a little. */
const EPS = 1e-5
const TEMPLATES: [ModuleId, string][] = [
  ['geoQuadProofs', 'gpf.triangles'],
  ['geoQuadProofs', 'gpf.quads'],
  ['geoSimilarProofs', 'gpf.similar'],
]

// --- facts from print ---------------------------------------------------------------------------------------

type Fact =
  | { is: 'segments' | 'parallel' | 'perpendicular'; p: string; q: string }
  | { is: 'angles'; p: string; q: string }
  | { is: 'congruent' | 'similar'; p: string; q: string }
  | { is: 'ratio' | 'product'; t: string[] }
  | { is: 'right'; p: string }
  | { is: 'midpoint'; p: string }
  | { is: 'parallelogram' | 'rectangle' | 'rhombus'; p: string }

function parse(text: string): Fact {
  let m = /^([A-Z]{2}) ([≅∥⊥]) ([A-Z]{2})$/.exec(text)
  if (m) return { is: ({ '≅': 'segments', '∥': 'parallel', '⊥': 'perpendicular' } as const)[m[2] as '≅' | '∥' | '⊥'], p: m[1]!, q: m[3]! }
  m = /^∠([A-Z]{3}|[A-Z]) ≅ ∠([A-Z]{3}|[A-Z])$/.exec(text)
  if (m) return { is: 'angles', p: m[1]!, q: m[2]! }
  m = /^△([A-Z]{3}) ([≅~]) △([A-Z]{3})$/.exec(text)
  if (m) return { is: m[2] === '≅' ? 'congruent' : 'similar', p: m[1]!, q: m[3]! }
  m = /^([A-Z]{2})\/([A-Z]{2}) = ([A-Z]{2})\/([A-Z]{2})$/.exec(text)
  if (m) return { is: 'ratio', t: m.slice(1) }
  m = /^([A-Z]{2}) · ([A-Z]{2}) = ([A-Z]{2}) · ([A-Z]{2})$/.exec(text)
  if (m) return { is: 'product', t: m.slice(1) }
  m = /^∠([A-Z]{3}) is a right angle$/.exec(text)
  if (m) return { is: 'right', p: m[1]! }
  m = /^M is the midpoint of ([A-Z]{2})$/.exec(text)
  if (m) return { is: 'midpoint', p: m[1]! }
  m = /^([A-Z]{4}) is a (parallelogram|rectangle|rhombus)$/.exec(text)
  if (m) return { is: m[2] as 'parallelogram' | 'rectangle' | 'rhombus', p: m[1]! }
  throw new Error(`not a fact: ${text}`)
}

// --- the figure ---------------------------------------------------------------------------------------------

type V = { x: number; y: number }
const sub = (a: V, b: V): V => ({ x: a.x - b.x, y: a.y - b.y })
const cross = (a: V, b: V) => (a.x * b.y - a.y * b.x) / (Math.hypot(a.x, a.y) * Math.hypot(b.x, b.y))
const dot = (a: V, b: V) => (a.x * b.x + a.y * b.y) / (Math.hypot(a.x, a.y) * Math.hypot(b.x, b.y))
const same = (a: V, b: V) => Math.abs(cross(a, b)) < EPS && dot(a, b) > 0
const opposite = (a: V, b: V) => Math.abs(cross(a, b)) < EPS && dot(a, b) < 0

class Figure {
  private points = new Map<string, V>()
  private drawn: [string, string][]
  constructor(spec: GeoFigureSpec) {
    for (const p of spec.points) this.points.set(p.id, { x: p.x, y: p.y })
    this.drawn = [...(spec.segments ?? []).map((s) => [s.from, s.to] as [string, string]), ...(spec.lines ?? []).map((l) => l.through)]
  }
  names() {
    return [...this.points.keys()]
  }
  at(id: string): V {
    const p = this.points.get(id)
    if (!p) throw new Error(`no point ${id}`)
    return p
  }
  dir(a: string, b: string): V {
    return sub(this.at(b), this.at(a))
  }
  len(s: string) {
    const d = this.dir(s[0]!, s[1]!)
    return Math.hypot(d.x, d.y)
  }
  /** On the line through the two points. */
  on(id: string, line: string) {
    return id === line[0] || id === line[1] || Math.abs(cross(this.dir(line[0]!, id), this.dir(line[0]!, line[1]!))) < EPS
  }
  /** On the segment, not at an end. */
  between(id: string, s: string) {
    return !s.includes(id) && opposite(this.dir(id, s[0]!), this.dir(id, s[1]!))
  }
  /** The two rays of an angle. A one-letter name has to have exactly two drawn directions at that point. */
  rays(name: string): { v: string; r: [V, V] } {
    if (name.length === 3) return { v: name[1]!, r: [this.dir(name[1]!, name[0]!), this.dir(name[1]!, name[2]!)] }
    const out: V[] = []
    for (const [a, b] of this.drawn) {
      const ends = a === name ? [b] : b === name ? [a] : this.between(name, a + b) ? [a, b] : []
      for (const end of ends) {
        const d = this.dir(name, end)
        if (!out.some((o) => same(o, d))) out.push(d)
      }
    }
    // Lines drawn inside a corner (a cevian, an altitude) leave its two outer sides as the angle's sides.
    const widest = out.flatMap((a, i) => out.slice(i + 1).map((b) => [a, b] as [V, V])).sort((x, y) => dot(...x) - dot(...y))[0]
    if (!widest) throw new Error(`∠${name} is not drawn`)
    if (out.some((d) => opposite(d, widest[0]) || opposite(d, widest[1]))) throw new Error(`∠${name} could be several angles`)
    return { v: name, r: widest }
  }
  sameAngle(a: string, b: string) {
    const p = this.rays(a)
    const q = this.rays(b)
    return p.v === q.v && ((same(p.r[0], q.r[0]) && same(p.r[1], q.r[1])) || (same(p.r[0], q.r[1]) && same(p.r[1], q.r[0])))
  }
  deg(name: string) {
    return (Math.acos(dot(...this.rays(name).r)) * 180) / Math.PI
  }
}

/** Is the fact true of the drawing? Measured, with no proof. */
function measured(f: Fact, fig: Figure): boolean {
  const eq = (a: number, b: number) => Math.abs(a - b) < EPS * Math.max(1, Math.abs(a))
  const sides = (t: string) => [t[0]! + t[1]!, t[1]! + t[2]!, t[0]! + t[2]!]
  switch (f.is) {
    case 'segments':
      return eq(fig.len(f.p), fig.len(f.q))
    case 'parallel':
      return Math.abs(cross(fig.dir(f.p[0]!, f.p[1]!), fig.dir(f.q[0]!, f.q[1]!))) < EPS
    case 'perpendicular':
      return Math.abs(dot(fig.dir(f.p[0]!, f.p[1]!), fig.dir(f.q[0]!, f.q[1]!))) < EPS
    case 'angles':
      return Math.abs(fig.deg(f.p) - fig.deg(f.q)) < 0.05
    case 'congruent':
      return sides(f.p).every((s, i) => eq(fig.len(s), fig.len(sides(f.q)[i]!)))
    case 'similar': {
      const r = sides(f.p).map((s, i) => fig.len(s) / fig.len(sides(f.q)[i]!))
      return eq(r[0]!, r[1]!) && eq(r[1]!, r[2]!)
    }
    case 'ratio':
      return eq(fig.len(f.t[0]!) / fig.len(f.t[1]!), fig.len(f.t[2]!) / fig.len(f.t[3]!))
    case 'product':
      return eq(fig.len(f.t[0]!) * fig.len(f.t[1]!), fig.len(f.t[2]!) * fig.len(f.t[3]!))
    case 'right':
      return Math.abs(fig.deg(f.p) - 90) < 0.05
    case 'midpoint':
      return fig.between('M', f.p) && eq(fig.len(`M${f.p[0]}`), fig.len(`M${f.p[1]}`))
    default: {
      const [a, b, c, d] = [...f.p] as [string, string, string, string]
      const pgm = same(fig.dir(a, b), fig.dir(d, c)) && same(fig.dir(a, d), fig.dir(b, c))
      if (f.is === 'rectangle') return pgm && Math.abs(fig.deg(a + b + c) - 90) < 0.05
      if (f.is === 'rhombus') return pgm && eq(fig.len(a + b), fig.len(b + c))
      return pgm
    }
  }
}

// --- one step of proof --------------------------------------------------------------------------------------

const unordered = (s: string) => [...s].sort().join('')
const sameSeg = (a: string, b: string) => unordered(a) === unordered(b)
const samePair = (a: [string, string], b: [string, string], eq: (x: string, y: string) => boolean) =>
  (eq(a[0], b[0]) && eq(a[1], b[1])) || (eq(a[0], b[1]) && eq(a[1], b[0]))

function follows(reason: ReasonId, fact: Fact, known: Fact[], given: string[], text: string, fig: Figure): boolean {
  /** The facts above this row of these kinds, with whichever of the fields each kind has. */
  const ofKind = (...kinds: Fact['is'][]) => known.filter((f) => kinds.includes(f.is)) as unknown as { is: Fact['is']; p: string; q: string; t: string[] }[]
  const angleEq = (a: string, b: string) => fig.sameAngle(a, b)
  const haveSides = (a: string, b: string) => ofKind('segments').some((f) => samePair([f.p, f.q], [a, b], sameSeg))
  const haveAngles = (a: string, b: string) => ofKind('angles').some((f) => samePair([f.p, f.q], [a, b], angleEq))
  const haveRatio = (a: string, b: string, c: string, d: string) =>
    ofKind('ratio').some((f) => {
      const [p, q, r, s] = f.t as [string, string, string, string]
      const cross1: [string, string][] = [[p, s], [q, r]]
      const cross2: [string, string][] = [[a, d], [b, c]]
      const match = (x: [string, string], y: [string, string]) => samePair(x, y, sameSeg)
      return (match(cross1[0]!, cross2[0]!) && match(cross1[1]!, cross2[1]!)) || (match(cross1[0]!, cross2[1]!) && match(cross1[1]!, cross2[0]!))
    })
  const corner = (t: string, i: number) => t[(i + 1) % 3]! + t[i]! + t[(i + 2) % 3]!
  const side = (t: string, i: number, j: number) => t[i]! + t[j]!
  const three = [0, 1, 2]
  const parallelLines = ofKind('parallel').map((f) => [f.p, f.q] as [string, string])
  const perps = ofKind('perpendicular').map((f) => [f.p, f.q] as [string, string])
  const along = (v: string, r: V, line: string) => fig.on(v, line) && Math.abs(cross(r, fig.dir(line[0]!, line[1]!))) < EPS
  const rightAt = (name: string) => {
    const a = fig.rays(name)
    return (
      ofKind('right').some((f) => fig.sameAngle(f.p, name)) ||
      perps.some(([p, q]) => (along(a.v, a.r[0], p) && along(a.v, a.r[1], q)) || (along(a.v, a.r[0], q) && along(a.v, a.r[1], p)))
    )
  }
  /** Same transversal through both corners; `side` says how the transversal rays point, `arms` how the other two do. */
  const cutBy = (a: string, b: string, arms: 'opposite' | 'same'): [V, V] | null => {
    const p = fig.rays(a)
    const q = fig.rays(b)
    if (p.v === q.v) return null
    const t = fig.dir(p.v, q.v)
    for (const i of [0, 1])
      for (const j of [0, 1]) {
        const [tp, op, tq, oq] = [p.r[i]!, p.r[1 - i]!, q.r[j]!, q.r[1 - j]!]
        if (arms === 'opposite' && same(tp, t) && opposite(tq, t) && opposite(op, oq)) return [op, oq]
        if (arms === 'same' && Math.abs(cross(tp, t)) < EPS && same(tp, tq) && same(op, oq)) return [op, oq]
      }
    return null
  }
  const linesAt = (a: string, b: string, arms: 'opposite' | 'same', lines: [string, string][]) => {
    const cut = cutBy(a, b, arms)
    const [va, vb] = [fig.rays(a).v, fig.rays(b).v]
    return !!cut && lines.some(([l, m]) => (along(va, cut[0], l) && along(vb, cut[1], m)) || (along(va, cut[0], m) && along(vb, cut[1], l)))
  }
  const quads = ofKind('parallelogram', 'rectangle', 'rhombus').map((f) => ({ is: f.is, p: f.p }))
  const oppositeSides = (q: string): [string, string][] => [[q[0]! + q[1]!, q[2]! + q[3]!], [q[1]! + q[2]!, q[3]! + q[0]!]]
  const partsMatch = (kind: 'congruent' | 'similar', a: string, b: string, angle: boolean) =>
    ofKind(kind).some((f) => {
      const [p, q] = [f.p, f.q]
      return angle
        ? three.some((i) => samePair([corner(p, i), corner(q, i)], [a, b], angleEq))
        : three.some((i) => samePair([side(p, i, (i + 1) % 3), side(q, i, (i + 1) % 3)], [a, b], sameSeg))
    })

  switch (reason) {
    case 'given':
      return given.includes(text)
    case 'cong-refl':
      return (fact.is === 'segments' && sameSeg(fact.p, fact.q)) || (fact.is === 'angles' && angleEq(fact.p, fact.q))
    case 'cong-trans':
      if (fact.is === 'segments') return fig.names().some((a) => fig.names().some((b) => a < b && haveSides(fact.p, a + b) && haveSides(a + b, fact.q)))
      return false
    case 'def-midpoint':
      return fact.is === 'segments' && ofKind('midpoint').some((f) => samePair([`M${f.p[0]}`, `M${f.p[1]}`], [fact.p, fact.q], sameSeg))
    case 'thm-vertical': {
      if (fact.is !== 'angles') return false
      const [a, b] = [fig.rays(fact.p), fig.rays(fact.q)]
      return a.v === b.v && ((opposite(a.r[0], b.r[0]) && opposite(a.r[1], b.r[1])) || (opposite(a.r[0], b.r[1]) && opposite(a.r[1], b.r[0])))
    }
    case 'thm-right-cong':
      return fact.is === 'angles' && !angleEq(fact.p, fact.q) && rightAt(fact.p) && rightAt(fact.q)
    case 'thm-perp-adj':
    case 'thm-adj-perp': {
      const adjacent = (a: string, b: string): [V, V] | null => {
        const [p, q] = [fig.rays(a), fig.rays(b)]
        if (p.v !== q.v) return null
        for (const i of [0, 1]) for (const j of [0, 1]) if (same(p.r[i]!, q.r[j]!) && opposite(p.r[1 - i]!, q.r[1 - j]!)) return [p.r[i]!, p.r[1 - i]!]
        return null
      }
      if (reason === 'thm-perp-adj') return fact.is === 'angles' && !!adjacent(fact.p, fact.q) && rightAt(fact.p) && !ofKind('right').length
      return (
        fact.is === 'perpendicular' &&
        ofKind('angles').some((f) => {
          const arms = adjacent(f.p, f.q)
          const v = fig.rays(f.p).v
          return !!arms && ((along(v, arms[0], fact.p) && along(v, arms[1], fact.q)) || (along(v, arms[0], fact.q) && along(v, arms[1], fact.p)))
        })
      )
    }
    case 'def-perp':
      return fact.is === 'right' && !ofKind('right').some((f) => fig.sameAngle(f.p, fact.p)) && rightAt(fact.p)
    case 'def-rect':
      return fact.is === 'right' && quads.some((q) => q.is === 'rectangle' && [0, 1, 2, 3].some((i) => angleEq(q.p[(i + 3) % 4]! + q.p[i]! + q.p[(i + 1) % 4]!, fact.p)))
    case 'def-rhombus':
      return fact.is === 'segments' && quads.some((q) => q.is === 'rhombus' && [fact.p, fact.q].every((s) => oppositeSides(q.p).flat().some((t) => sameSeg(s, t))))
    case 'def-pgm':
      if (fact.is === 'parallelogram') return oppositeSides(fact.p).every((pair) => parallelLines.some((l) => samePair(pair, l, sameSeg)))
      return fact.is === 'parallel' && quads.some((q) => oppositeSides(q.p).some((pair) => samePair(pair, [fact.p, fact.q], sameSeg)))
    case 'thm-pgm-sides':
      return fact.is === 'segments' && quads.some((q) => oppositeSides(q.p).some((pair) => samePair(pair, [fact.p, fact.q], sameSeg)))
    case 'thm-pgm-angles':
      return (
        fact.is === 'angles' &&
        !angleEq(fact.p, fact.q) &&
        quads.some((q) => [0, 1].some((i) => samePair([q.p[(i + 3) % 4]! + q.p[i]! + q.p[i + 1]!, q.p[i + 1]! + q.p[i + 2]! + q.p[(i + 3) % 4]!], [fact.p, fact.q], angleEq)))
      )
    case 'thm-pgm-diag':
      return (
        fact.is === 'segments' &&
        quads.some((q) =>
          [0, 1].some((i) => {
            const [x, y] = [q.p[i]!, q.p[i + 2]!]
            return fig.names().some((m) => fig.between(m, q.p[0]! + q.p[2]!) && fig.between(m, q.p[1]! + q.p[3]!) && samePair([m + x, m + y], [fact.p, fact.q], sameSeg))
          }),
        )
      )
    case 'thm-test-pair':
      return fact.is === 'parallelogram' && oppositeSides(fact.p).some((pair) => haveSides(...pair) && parallelLines.some((l) => samePair(pair, l, sameSeg)))
    case 'thm-test-sides':
      return fact.is === 'parallelogram' && oppositeSides(fact.p).every((pair) => haveSides(...pair))
    case 'thm-test-diag':
      return (
        fact.is === 'parallelogram' &&
        fig.names().some((m) => [0, 1].every((i) => fig.between(m, fact.p[i]! + fact.p[i + 2]!) && haveSides(m + fact.p[i]!, m + fact.p[i + 2]!)))
      )
    case 'thm-isos':
    case 'thm-isos-conv': {
      const n = fig.names()
      const legs = (p: string, q: string, r: string) => {
        const base: [string, string] = [p + q + r, p + r + q]
        const sides: [string, string] = [p + q, p + r]
        if (reason === 'thm-isos') return fact.is === 'angles' && haveSides(...sides) && samePair(base, [fact.p, fact.q], angleEq)
        return fact.is === 'segments' && haveAngles(...base) && samePair(sides, [fact.p, fact.q], sameSeg)
      }
      return n.some((p) => n.some((q) => n.some((r) => p !== q && q < r && r !== p && !fig.on(p, q + r) && legs(p, q, r))))
    }
    case 'thm-alt-int':
      return fact.is === 'angles' && linesAt(fact.p, fact.q, 'opposite', parallelLines)
    case 'thm-alt-int-conv':
      return fact.is === 'parallel' && ofKind('angles').some((f) => linesAt(f.p, f.q, 'opposite', [[fact.p, fact.q]]))
    case 'post-corr':
      return fact.is === 'angles' && linesAt(fact.p, fact.q, 'same', parallelLines)
    case 'post-sss':
    case 'post-sas':
    case 'post-asa':
    case 'post-aas':
    case 'thm-aas':
    case 'post-hl':
    case 'thm-hl': {
      if (fact.is !== 'congruent') return false
      const [p, q] = [fact.p, fact.q]
      const s = three.map((i) => haveSides(side(p, (i + 1) % 3, (i + 2) % 3), side(q, (i + 1) % 3, (i + 2) % 3)))
      const a = three.map((i) => haveAngles(corner(p, i), corner(q, i)))
      if (reason === 'post-sss') return s.every(Boolean)
      if (reason === 'post-sas') return three.some((i) => a[i] && s[(i + 1) % 3] && s[(i + 2) % 3])
      if (reason === 'post-asa') return three.some((i) => s[i] && a[(i + 1) % 3] && a[(i + 2) % 3])
      if (reason === 'post-aas' || reason === 'thm-aas') return three.some((i) => s[i] && a[i] && (a[(i + 1) % 3] || a[(i + 2) % 3]))
      return three.some((i) => rightAt(corner(p, i)) && rightAt(corner(q, i)) && s[i] && (s[(i + 1) % 3] || s[(i + 2) % 3]))
    }
    case 'post-aa':
    case 'thm-sas-sim':
    case 'thm-sss-sim': {
      if (fact.is !== 'similar') return false
      const [p, q] = [fact.p, fact.q]
      const a = three.map((i) => haveAngles(corner(p, i), corner(q, i)))
      const r = three.map((i) => haveRatio(side(p, i, (i + 1) % 3), side(q, i, (i + 1) % 3), side(p, i, (i + 2) % 3), side(q, i, (i + 2) % 3)))
      if (reason === 'post-aa') return a.filter(Boolean).length >= 2
      if (reason === 'thm-sas-sim') return three.some((i) => a[i] && r[i])
      return r.filter(Boolean).length >= 2
    }
    case 'thm-cpctc':
      return (fact.is === 'segments' || fact.is === 'angles') && partsMatch('congruent', fact.p, fact.q, fact.is === 'angles')
    case 'sim-angles':
      return fact.is === 'angles' && partsMatch('similar', fact.p, fact.q, true)
    case 'sim-sides':
      return (
        fact.is === 'ratio' &&
        ofKind('similar').some((f) => {
          const [p, q] = [f.p, f.q]
          const pairs = three.map((i) => [side(p, i, (i + 1) % 3), side(q, i, (i + 1) % 3)] as [string, string])
          const [a, b, c, d] = fact.t as [string, string, string, string]
          return pairs.some((x, i) =>
            pairs.some((y, j) => {
              if (i === j) return false
              // x1/x2 = y1/y2, with the four terms traded in any way that keeps the cross products.
              const swaps = [[x[0], x[1], y[0], y[1]], [x[1], x[0], y[1], y[0]], [x[0], y[0], x[1], y[1]], [y[0], x[0], y[1], x[1]]]
              return swaps.some((w) => [a, b, c, d].every((t, k) => sameSeg(t, w[k]!)))
            }),
          )
        })
      )
    case 'prop-cross':
    case 'eq-mul':
      return (
        fact.is === 'product' &&
        ofKind('ratio').some((f) => {
          const [p, q, r, s] = f.t as [string, string, string, string]
          const [a, b, c, d] = fact.t as [string, string, string, string]
          return (samePair([p, s], [a, b], sameSeg) && samePair([q, r], [c, d], sameSeg)) || (samePair([p, s], [c, d], sameSeg) && samePair([q, r], [a, b], sameSeg))
        })
      )
    default:
      // The other reasons are about measures, sums, bisectors, supplements and altitudes; none of these facts is.
      return false
  }
}

// --- the check ----------------------------------------------------------------------------------------------

function read(answer: GeometryAnswer) {
  const m = /^Given: (.+?)\. (?:In the figure, (.+?)\. )?Prove: (.+)\.$/.exec(answer.prompt)
  if (!m) throw new Error(answer.prompt)
  return { given: m[1]!.split(', '), setup: m[2] ?? '', prove: m[3]! }
}

/** What the sentence about the figure says has to be what the figure shows. */
function checkSetup(setup: string, fig: Figure, given: string[]): void {
  for (const m of setup.matchAll(/([A-Z]) is on ([A-Z]{2})/g)) expect(fig.between(m[1]!, m[2]!), setup).toBe(true)
  for (const m of setup.matchAll(/([A-Z]{2}) and ([A-Z]{2}) meet at ([A-Z])/g)) {
    expect(fig.between(m[3]!, m[1]!) && fig.between(m[3]!, m[2]!), setup).toBe(true)
  }
  const order = /([A-Z]), ([A-Z]), ([A-Z]) and ([A-Z]) lie on a line in that order/.exec(setup)
  if (order) {
    const [, a, b, c, d] = order as unknown as string[]
    expect(fig.between(b!, a! + c!) && fig.between(c!, b! + d!), setup).toBe(true)
  }
  if (setup.includes('the diagonals meet at M')) {
    const q = /^([A-Z]{4}) is a/.exec(given[0]!)![1]!
    expect(fig.between('M', q[0]! + q[2]!) && fig.between('M', q[1]! + q[3]!), setup).toBe(true)
  }
  const through = /a line through M meets ([A-Z]{2}) at ([A-Z]) and ([A-Z]{2}) at ([A-Z])/.exec(setup)
  if (through) {
    const [, s, e, t, f] = through as unknown as string[]
    expect(fig.between(e!, s!) && fig.between(f!, t!) && fig.between('M', e! + f!), setup).toBe(true)
  }
}

describe.each(TEMPLATES)('later proofs proved again: %s %s', (moduleId, template) => {
  it(
    `each row has the reasons that work and no other, and each choice row has one statement that follows (${SEEDS} seeds)`,
    () => {
      let statements = 0
      for (let seed = 1; seed <= SEEDS; seed++) {
        const answer = generateProblem(moduleId, template, seed).answer
        if (answer.type !== 'geometry') throw new Error('not geometry')
        const { given, setup, prove } = read(answer)
        const fig = new Figure(answer.figure)
        checkSetup(setup, fig, given)
        const known: Fact[] = []
        answer.stages.forEach((stage, i) => {
          const where = `${template} seed ${seed} row ${i + 1}`
          const works = (say: string) => REASONS.filter((reason) => follows(reason.id, parse(say), known, given, say, fig)).map((reason) => reason.id)
          let say: string
          if (stage.kind === 'choice') {
            statements++
            const good = stage.choices!.filter((choice) => works(choice.text).length > 0)
            expect(good.map((choice) => choice.text), `${where}: ${stage.choices!.map((c) => `${c.text} [${works(c.text).join()}]`).join('; ')}`).toHaveLength(1)
            expect(gradeGeoStage(answer, stage.id, good[0]!.id).verdict, where).toBe('correct')
            say = good[0]!.text
            for (const choice of stage.choices!) {
              if (choice.id === good[0]!.id) continue
              expect(gradeGeoStage(answer, stage.id, choice.id).verdict, `${where} ${choice.text}`).not.toBe('correct')
              // A choice with a named mistake is false of the figure, not only out of place.
              if (choice.trap) expect(measured(parse(choice.text), fig), `${where} ${choice.text}`).toBe(false)
            }
          } else {
            say = stage.note!.replace('Statement: ', '')
            const right = REASONS.filter((reason) => gradeGeoStage(answer, stage.id, reason.id).verdict === 'correct').map((reason) => reason.id)
            expect(right, `${where}: ${say}`).toEqual(works(say))
          }
          expect(measured(parse(say), fig), `${where}: ${say}`).toBe(true)
          expect(answer.reveal[i], where).toContain(`Row ${i + 1}: ${say}. `)
          known.push(parse(say))
          expect(say === prove, where).toBe(i === answer.stages.length - 1)
        })
      }
      expect(statements).toBeGreaterThan(SEEDS * 0.4)
      expect(statements).toBeLessThan(SEEDS * 0.6)
    },
    HEAVY,
  )
})
