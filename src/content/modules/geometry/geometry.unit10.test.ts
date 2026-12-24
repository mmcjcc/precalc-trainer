/**
 * Honors geometry Unit 10, first half (prisms and pyramids). Every seed grades its own answers, keeps the promised
 * trap as a real candidate, leaves every answer out of everything she can read before she answers, and reads as
 * English. Figures are checked with the Unit 7 layout at 375 px, and the solid is the shape the prompt describes.
 */
import { describe, expect, it } from 'vitest'
import { generateProblem, getModule } from '@/content'
import { SPECIES } from '@/components/monsters/species'
import { ERROR_PATTERNS } from '@/engine'
import type { GeometryAnswer } from '@/content/types'
import type { GeoFigureSpec, GeoPoint } from '@/shared/types'
import { readGeoAnswer, sameGeoValue, type GeoValue } from './answer'
import { GEO_UNIT10_MISTAKE_IDS, exampleShowsAnswer, exposedExact, gradeGeoStage, stageDisplay } from './grade'
import { GEO_RULE_FOR } from './rules'
import { figureIssues7 } from './unit7Build'
import { EXACT_HINT9 } from './unit9Polygons'
import { PYR_OBLIQUE_K, PYR_OBLIQUE_THETAS, RESERVED10, SUM_HINT10 } from './unit10Solids'
import { SOLID_MISTAKE_IDS, SOLID_RULES } from './unit10SolidRules'

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1)
const HEAVY = 240_000
const TEMPLATES = ['sv.prism', 'sv.pyramid', 'sv.reverse'] as const
const METHOD = [/postulate/i, /congruent/i, /add to 90/i, /add to 180/i, /midpoint formula/i, /distance formula/i]

function answerOf(template: string, seed: number): GeometryAnswer {
  const p = generateProblem('geoPrismsPyramids', template, seed)
  if (p.answer.type !== 'geometry') throw new Error(`${template}/${seed} is ${p.answer.type}`)
  return p.answer
}

function valueOf(text: string): GeoValue | null {
  const r = readGeoAnswer(text, { sum: true })
  return r.ok ? r.value : null
}

const sameText = (a: string, b: string) => {
  const va = valueOf(a)
  const vb = valueOf(b)
  return !!va && !!vb && sameGeoValue(va, vb)
}

function shows(blob: string, display: string): boolean {
  if (/[A-Za-z]{4}/.test(display)) return blob.toLowerCase().includes(display.toLowerCase())
  return exposedExact(blob, display)
}

function sentences(text: string): string[] {
  return text
    .split(/(?<=[.?!])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function englishProblems(text: string): string[] {
  const out: string[] = []
  if (/\b[Aa]n? \d/.test(text)) out.push(`article before a number: ${text}`)
  if (/\[object|undefined|NaN|\\/.test(text)) out.push(`broken text: ${text}`)
  for (const s of sentences(text)) if (!/^[A-Z0-9√]/.test(s)) out.push(`sentence starts with “${s.slice(0, 40)}”`)
  return out
}

function beforeBlob(a: GeometryAnswer): string {
  const before = [a.prompt, a.figure.ariaLabel]
  for (const stage of a.stages) before.push(stage.hint, stage.nudge, stage.note ?? '')
  for (const pt of a.figure.points) before.push(pt.label ?? '')
  for (const s of a.figure.segments ?? []) before.push(s.label ?? '')
  for (const g of a.figure.angles ?? []) before.push(g.label ?? '')
  return before.join('\n')
}

function givenValues(a: GeometryAnswer): GeoValue[] {
  const texts = [a.prompt, ...(a.figure.segments ?? []).map((s) => s.label ?? '')]
  const out: GeoValue[] = []
  const token = /\d+√\d+|\(\d+√\d+\)\/\d+|√\d+|\d+\/\d+|\d+/g
  for (const t of texts) {
    for (const m of t.matchAll(token)) {
      const v = valueOf(m[0])
      if (v) out.push(v)
    }
  }
  return out
}

function point(fig: GeoFigureSpec, id: string): GeoPoint | undefined {
  return fig.points.find((p) => p.id === id)
}

function dist(a: GeoPoint, b: GeoPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function near(a: number, b: number): boolean {
  return Math.abs(a - b) < 1e-4
}

function unprojectPyr(p: GeoPoint, center: GeoPoint, thetaDeg: number): { x: number; z: number } {
  const t = (thetaDeg * Math.PI) / 180
  const px = p.x - center.x
  const py = p.y - center.y
  const z = py / (PYR_OBLIQUE_K * Math.sin(t))
  const x = px - PYR_OBLIQUE_K * z * Math.cos(t)
  return { x, z }
}

function unprojectedDist(a: GeoPoint, b: GeoPoint, center: GeoPoint, thetaDeg: number): number {
  const ua = unprojectPyr(a, center, thetaDeg)
  const ub = unprojectPyr(b, center, thetaDeg)
  return Math.hypot(ub.x - ua.x, ub.z - ua.z)
}

function findPyrTheta(base: GeoPoint[], center: GeoPoint): number | null {
  const n = base.length
  for (const theta of PYR_OBLIQUE_THETAS) {
    const pts = base.map((p) => unprojectPyr(p, center, theta))
    const edges = pts.map((p, i) => {
      const q = pts[(i + 1) % n]!
      return Math.hypot(q.x - p.x, q.z - p.z)
    })
    const radii = pts.map((p) => Math.hypot(p.x, p.z))
    if (edges.every((e) => near(e, edges[0]!)) && radii.every((r) => near(r, radii[0]!))) return theta
  }
  return null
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

/** The oblique solid is the shape named in the prompt: equal lateral edges, a regular base, a true right angle. */
function shapeProblems(a: GeometryAnswer): string[] {
  const fig = a.figure
  const out: string[] = []
  const seg = (from: string, to: string) => (fig.segments ?? []).find((s) => s.from === from && s.to === to)
  const b = (i: number) => point(fig, `b${i}`)
  const ids = fig.points.filter((p) => /^b\d+$/.test(p.id))
  if (point(fig, 't0')) {
    const n = ids.length
    const edges: number[] = []
    for (let i = 0; i < n; i++) {
      const p = b(i)
      const q = b((i + 1) % n)
      const top = point(fig, `t${i}`)
      const up = point(fig, `t${(i + 1) % n}`)
      if (!p || !q || !top || !up) return [`missing prism point`]
      edges.push(dist(p, q))
      if (!near(dist(top, up), dist(p, q))) out.push('a top edge is not the base edge')
      if (i > 0 && !near(dist(b(0)!, point(fig, 't0')!), dist(p, top))) out.push('lateral edges differ')
    }
    if (!(fig.segments ?? []).some((s) => s.dashed)) out.push('no hidden edge')
    // A right triangle also has three base edges, and they are not equal. A regular one has no right-angle mark.
    if (n === 6 || (n === 3 && !fig.angles?.some((g) => g.right))) {
      if (!edges.every((e) => near(e, edges[0]!))) out.push('a regular base has unequal edges')
    }
    if (n === 4) {
      if (!near(edges[0]!, edges[2]!) || !near(edges[1]!, edges[3]!)) out.push('opposite base edges differ')
      const p0 = b(0)!
      const p1 = b(1)!
      const p3 = b(3)!
      const dot = (p1.x - p0.x) * (p3.x - p0.x) + (p1.y - p0.y) * (p3.y - p0.y)
      if (Math.abs(dot) > 1e-4) out.push('the base right angle is not square')
    }
    if (n === 3 && fig.angles?.some((g) => g.right)) {
      const p0 = b(0)!
      const p1 = b(1)!
      const p2 = b(2)!
      const dot = (p1.x - p0.x) * (p2.x - p0.x) + (p1.y - p0.y) * (p2.y - p0.y)
      if (Math.abs(dot) > 1e-4) out.push('the triangular right angle is not square')
    }
  }
  const apex = point(fig, 'a')
  const center = point(fig, 'o')
  let pyrTheta: number | null = null
  if (apex && center) {
    const n = ids.length
    const m = point(fig, 'm')
    if (!m) return ['pyramid has no apothem']
    const basePts: GeoPoint[] = []
    for (let i = 0; i < n; i++) {
      const p = b(i)
      if (!p) return ['missing pyramid base point']
      basePts.push(p)
    }
    const mid = { x: (basePts[0]!.x + basePts[1]!.x) / 2, y: (basePts[0]!.y + basePts[1]!.y) / 2 }
    if (!near(m.x, mid.x) || !near(m.y, mid.y)) out.push('m is not the midpoint of the first base edge')
    if (!near(apex.x, center.x) || !(apex.y > center.y)) out.push('the apex is not directly above the center')
    if (!near(m.y, center.y)) out.push('the apothem is not horizontal')
    if (pointInOrOnPoly(apex, basePts)) out.push('the apex lies inside the drawn base polygon')
    const dot = (apex.x - center.x) * (m.x - center.x) + (apex.y - center.y) * (m.y - center.y)
    if (Math.abs(dot) > 1e-4) out.push('the altitude does not meet the apothem at a right angle')
    if (!seg('a', 'o')?.dashed) out.push('the altitude is not dashed')
    if (!seg('o', 'm')?.dashed) out.push('the apothem is not dashed')
    if (!fig.angles?.some((g) => g.vertex === 'o' && g.right)) out.push('no right-angle mark at the center')
    pyrTheta = findPyrTheta(basePts, center)
    if (pyrTheta === null) out.push('a regular pyramid base does not unproject to a regular polygon')
    const front = basePts.map((p, i) => {
      const q = basePts[(i + 1) % n]!
      return (q.x - p.x) * (apex.y - p.y) - (q.y - p.y) * (apex.x - p.x) > 1e-6
    })
    if (!front.some((f) => !f)) out.push('no hidden pyramid face')
    for (let i = 0; i < n; i++) {
      const bs = seg(`b${i}`, `b${(i + 1) % n}`)
      if (!bs || Boolean(bs.dashed) !== !front[i]) out.push(`base edge b${i} visibility mismatch`)
      const ls = seg('a', `b${i}`)
      const visLat = front[(i - 1 + n) % n] || front[i]
      if (!ls || Boolean(ls.dashed) !== !visLat) out.push(`lateral edge a-b${i} visibility mismatch`)
    }
    let cx = 0
    let cy = 0
    for (let i = 0; i < n; i++) {
      cx += basePts[i]!.x
      cy += basePts[i]!.y
    }
    if (!near(center.x, cx / n) || !near(center.y, cy / n)) out.push('the base center is not the centroid')
  }
  for (const s of fig.segments ?? []) {
    if (!s.label) continue
    if (!a.prompt.includes(s.label)) out.push(`label ${s.label} is not in the prompt`)
    const v = valueOf(s.label)
    const from = point(fig, s.from)
    const to = point(fig, s.to)
    if (!v || v.kind !== 'qty' || !from || !to) {
      out.push(`label ${s.label} is not a length`)
      continue
    }
    const want = (v.q.n / v.q.d) * Math.sqrt(v.q.rad)
    const isPyrBase = Boolean(apex && center && /^b\d+$/.test(s.from) && /^b\d+$/.test(s.to))
    if (isPyrBase && s.dashed) out.push(`base-edge label ${s.label} sits on a hidden edge`)
    if (isPyrBase && !near(from.y, to.y)) {
      const got = pyrTheta !== null ? unprojectedDist(from, to, center!, pyrTheta) : NaN
      if (!near(got, want)) out.push(`receding label ${s.label} of ${s.from}-${s.to} unprojects to ${got}`)
    } else if (!near(dist(from, to), want)) {
      out.push(`label ${s.label} of ${s.from}-${s.to} is drawn ${dist(from, to)}`)
    }
  }
  return out
}

function questionOf(a: GeometryAnswer): 'solidArea' | 'solidVolume' {
  const volumeAsked = a.stages.some((s) => s.label === 'Volume')
  const heightFromVolume = /volume of the (prism|pyramid)/.test(a.prompt) && a.stages.some((s) => s.label === 'Height')
  return volumeAsked || heightFromVolume ? 'solidVolume' : 'solidArea'
}

describe('geometry unit 10 prisms and pyramids: registration', () => {
  it('puts the module after the area ratios, with its own rule cards', () => {
    const solids = getModule('geoPrismsPyramids')
    const ratios = getModule('geoAreaRatios')
    expect(solids.title).toBe('Prisms and pyramids')
    expect(solids.blurb.toLowerCase()).toContain('lateral area')
    expect(solids.blurb.toLowerCase()).toContain('total area')
    expect(solids.blurb.toLowerCase()).toContain('volume')
    expect(solids.order).toBe(35)
    expect(solids.order).toBeGreaterThan(ratios.order)
    expect(solids.templates.map((t) => [t.id, t.title])).toEqual([
      ['sv.prism', 'Prisms'],
      ['sv.pyramid', 'Regular pyramids'],
      ['sv.reverse', 'Working backwards'],
    ])
    expect(solids.ruleCards).toBe(SOLID_RULES)
    const joined = SOLID_RULES.map((c) => `${c.title} ${c.body} ${c.example}`).join('\n')
    expect(joined).not.toMatch(/\d/)
    expect(joined).not.toMatch(/√/)
    for (const word of ['lateral area', 'total area', 'volume', 'slant height', 'apothem', 'third', 'both bases', 'one base']) {
      expect(joined.toLowerCase(), word).toContain(word)
    }
  })

  it('lists the eight new mistakes after the area-ratio mistakes, each with a card, a catalog entry and a monster', () => {
    expect([...GEO_UNIT10_MISTAKE_IDS]).toEqual([...SOLID_MISTAKE_IDS])
    const cardIds = new Set(SOLID_RULES.map((c) => c.id))
    const mismeasure = SPECIES.find((s) => s.id === 'mismeasure')!
    const at = mismeasure.variants.indexOf(SOLID_MISTAKE_IDS[0]!)
    expect(mismeasure.variants.slice(at, at + SOLID_MISTAKE_IDS.length)).toEqual([...SOLID_MISTAKE_IDS])
    expect(mismeasure.family.toLowerCase()).toContain('prism')
    expect(mismeasure.family.toLowerCase()).toContain('pyramid')
    for (const id of SOLID_MISTAKE_IDS) {
      expect(cardIds.has(GEO_RULE_FOR[id]!), id).toBe(true)
      const info = ERROR_PATTERNS[id]
      expect(info.id).toBe(id)
      expect(info.lesson.length, id).toBeGreaterThan(40)
      expect(info.example, id).toContain('✗')
      expect(info.example, id).toContain('→')
      expect(`${info.title} ${info.lesson} ${info.example}`, id).not.toMatch(/\d/)
      for (const s of SPECIES) if (s.id !== 'mismeasure') expect(s.variants.includes(id), `${id} in ${s.id}`).toBe(false)
    }
  })
})

describe.each(TEMPLATES)('%s over 300 seeds', (template) => {
  const cardIds = new Set(SOLID_RULES.map((card) => card.id))

  it(
    'is deterministic, validates its answers, keeps the trap, and never shows an answer early',
    () => {
      for (const seed of SEEDS) {
        const p = generateProblem('geoPrismsPyramids', template, seed)
        expect(generateProblem('geoPrismsPyramids', template, seed)).toEqual(p)
        expect(p.kind).toBe('geometry')
        if (p.answer.type !== 'geometry') throw new Error('not geometry')
        const a = p.answer
        const where = `${template}/${seed}`
        expect(a.question, where).toBe(questionOf(a))
        expect(a.figure.ariaLabel, where).not.toMatch(/\d/)
        expect(figureIssues7(a.figure), where).toEqual([])
        expect(shapeProblems(a), `${where} ${a.prompt}`).toEqual([])
        const blob = beforeBlob(a)
        expect(blob, where).not.toMatch(/\[object|undefined|NaN/)
        const displays = a.stages.map((stage) => stageDisplay(stage))
        for (const display of displays) expect(shows(blob, display), `${where} shows “${display}”`).toBe(false)
        const givens = givenValues(a)
        for (const [index, stage] of a.stages.entries()) {
          expect(cardIds.has(stage.ruleCard), `${where} ${stage.ruleCard}`).toBe(true)
          expect(gradeGeoStage(a, stage.id, stage.answerText).verdict, where).toBe('correct')
          expect(stage.traps.length, `${where} ${stage.id} has no slip`).toBeGreaterThan(0)
          expect(stage.hint, where).toBe(stage.sum ? SUM_HINT10 : EXACT_HINT9)
          for (const line of stage.reveal) expect(blob.includes(line), `${where} reveal on screen`).toBe(false)
          expect(gradeGeoStage(a, stage.id, '???').verdict, where).toBe('invalid')
          const seen: string[] = []
          for (const trap of stage.traps) {
            const g = gradeGeoStage(a, stage.id, trap.text)
            expect(g.verdict === 'mistake' && g.mistake === trap.id, `${where} ${trap.id} “${trap.text}” graded ${g.verdict}`).toBe(true)
            expect(seen.some((t) => sameText(t, trap.text)), `${where} duplicate trap ${trap.text}`).toBe(false)
            seen.push(trap.text)
            expect(sameText(trap.text, stage.answerText), `${where} trap equals the answer`).toBe(false)
            for (const display of displays) expect(shows(trap.witness, display), `${where} witness shows ${display}`).toBe(false)
            expect(englishProblems(trap.witness), where).toEqual([])
            const v = valueOf(trap.text)
            expect(v, `${where} ${trap.text}`).not.toBeNull()
            expect(givens.some((g) => sameGeoValue(g, v!)), `${where} ${trap.id} copies a given`).toBe(false)
            const info = ERROR_PATTERNS[trap.id]
            const card = SOLID_RULES.find((c) => c.id === stage.ruleCard)!
            expect(shows(`${info.title}\n${info.lesson}\n${info.example}`, displays[index]!), `${where} catalog shows ${displays[index]}`).toBe(false)
            expect(exampleShowsAnswer(info.example, displays[index]!), where).toBe(false)
            expect(shows(`${card.body}\n${card.example ?? ''}`, displays[index]!), where).toBe(false)
          }
          for (const line of [stage.hint, stage.nudge, ...stage.reveal]) expect(englishProblems(line), `${where}: ${line}`).toEqual([])
        }
        for (let i = 0; i < a.stages.length; i++) {
          for (let j = i + 1; j < a.stages.length; j++) {
            expect(sameText(a.stages[i]!.answerText, a.stages[j]!.answerText), `${where} two parts share an answer`).toBe(false)
            for (const line of a.stages[i]!.reveal) expect(shows(line, displays[j]!), `${where} earlier reveal shows later answer`).toBe(false)
          }
        }
        const promised = a.stages.find((stage) => stage.id === a.trapStage)!
        expect(promised.traps.some((trap) => trap.id === a.trap && trap.text === a.trapAnswer), `${where} ${a.trap}`).toBe(true)
        const g = gradeGeoStage(a, a.trapStage, a.trapAnswer)
        expect(g.verdict === 'mistake' && g.mistake === a.trap, `${where} promised ${a.trap}`).toBe(true)
        expect(englishProblems(a.prompt), where).toEqual([])
        expect(a.prompt, where).not.toMatch(/[\\$]/)
        for (const phrase of METHOD) expect(a.prompt, where).not.toMatch(phrase)
      }
    },
    HEAVY,
  )

  it(
    'no answer is reserved, and no answer is a number the problem gives',
    () => {
      for (const seed of SEEDS) {
        const a = answerOf(template, seed)
        const given = givenValues(a)
        for (const stage of a.stages) {
          expect(valueOf(stage.answerText), `${template}/${seed} ${stage.answerText}`).not.toBeNull()
          for (const r of RESERVED10) expect(sameText(r, stage.answerText), `${template}/${seed} ${stage.answerText} is reserved`).toBe(false)
          expect(given.some((g) => sameGeoValue(g, valueOf(stage.answerText)!)), `${template}/${seed} ${stage.answerText} is given`).toBe(false)
        }
      }
    },
    HEAVY,
  )
})

describe('geometry unit 10: variety, mix and the new slips', () => {
  it(
    'each template shows at least 25 distinct problems, no typed answer is more than a tenth, and the figures differ',
    () => {
      for (const template of TEMPLATES) {
        const prompts = new Set<string>()
        const perPart = new Map<string, Map<string, number>>()
        const figures = new Set<string>()
        const bases = new Set<string>()
        const asks = new Set<string>()
        const givens = new Set<string>()
        const units = new Set<string>()
        for (const seed of SEEDS) {
          const p = generateProblem('geoPrismsPyramids', template, seed)
          if (p.answer.type !== 'geometry') throw new Error('not geometry')
          const a = p.answer
          prompts.add(a.prompt)
          figures.add(JSON.stringify(a.figure.points.map((pt) => [Math.round(pt.x * 100), Math.round(pt.y * 100)])))
          bases.add(String(p.params.base))
          asks.add(String(p.params.ask))
          givens.add(String(p.params.given))
          units.add(String(p.params.unit))
          for (const stage of a.stages) {
            const key = `${stage.id}:${stage.label}`
            const m = perPart.get(key) ?? new Map<string, number>()
            m.set(stage.answerText, (m.get(stage.answerText) ?? 0) + 1)
            perPart.set(key, m)
          }
        }
        expect(prompts.size, template).toBeGreaterThanOrEqual(25)
        expect(figures.size, template).toBeGreaterThanOrEqual(250)
        expect(units, template).toEqual(new Set(['cm', 'm', 'in', 'ft']))
        for (const [key, m] of perPart) {
          const top = [...m.entries()].sort((p, q) => q[1] - p[1])[0]!
          expect(top[1] / SEEDS.length, `${template} ${key} “${top[0]}” ${top[1]}/${SEEDS.length}`).toBeLessThanOrEqual(0.1)
        }
        if (template === 'sv.prism') {
          expect(bases).toEqual(new Set(['square', 'rectangle', 'right', 'equilateral', 'hexagon', 'cube']))
          expect(asks).toEqual(new Set(['lateral', 'total', 'volume', 'lateral+total+volume', 'height', 'edge']))
        }
        if (template === 'sv.pyramid') {
          expect(bases).toEqual(new Set(['square', 'hexagon', 'equilateral']))
          expect(givens.has('height') && givens.has('slant') && givens.has('edge'), [...givens].join()).toBe(true)
        }
        if (template === 'sv.reverse') {
          expect(givens.has('volume') && givens.has('lateral'), [...givens].join()).toBe(true)
          for (const base of ['square', 'rectangle', 'right', 'equilateral', 'hexagon']) expect(bases.has(base), base).toBe(true)
        }
      }
    },
    HEAVY,
  )

  it(
    'every new slip is a real candidate and is promised somewhere',
    () => {
      const named = new Set<string>()
      const promised = new Set<string>()
      for (const template of TEMPLATES) {
        for (const seed of SEEDS) {
          const a = answerOf(template, seed)
          promised.add(a.trap)
          for (const stage of a.stages) for (const trap of stage.traps) named.add(trap.id)
        }
      }
      for (const id of SOLID_MISTAKE_IDS) {
        expect(named.has(id), `${id} named`).toBe(true)
        expect(promised.has(id), `${id} promised`).toBe(true)
      }
    },
    HEAVY,
  )
})
