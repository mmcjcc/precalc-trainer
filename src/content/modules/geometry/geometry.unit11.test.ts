/**
 * Honors geometry Unit 11 (coordinate geometry). Every seed grades its own answers, keeps the promised trap as a
 * real candidate, leaves every answer out of everything she can read before she answers, never asks for a value
 * the problem already gives, and reads as English. Figures are checked with GeoFigure's own layout at 375 px.
 * Examples on the catalog entries, the rule cards and the format hints never show an answer a template can
 * generate, and the hints' own example values are never an answer.
 */
import { describe, expect, it } from 'vitest'
import { generateProblem, getModule } from '@/content'
import { geoFigureLayout, type GeoLabelBox, type Stroke } from '@/components/GeoFigure'
import { SPECIES } from '@/components/monsters/species'
import { ERROR_PATTERNS } from '@/engine'
import type { GeometryAnswer } from '@/content/types'
import type { GeoFigureSpec } from '@/shared/types'
import { readGeoAnswer, sameGeoValue, type GeoValue } from './answer'
import { GEO_UNIT11_MISTAKE_IDS, containsAnswer, exampleShowsAnswer, exposedExact, gradeGeoStage, stageDisplay } from './grade'
import { GEO_RULE_FOR } from './rules'
import { AREA_HINT11, EXACT_HINT11, PERIM_HINT11, PICK_HINT11, RESERVED11, SLOPE_HINT11, SLOPE_UNDEF_HINT11 } from './unit11Coordinate'
import { COORDINATE_MISTAKE_IDS, COORDINATE_RULES } from './unit11CoordinateRules'
import { FRAC_POINT_HINT12, NUM_HINT12 } from './unit12Transform'

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1)
const HEAVY = 120_000
const SWEEP = 240_000
const TEMPLATES = ['cg.partition', 'cg.vector', 'cg.figure', 'cg.classify'] as const
type Template = (typeof TEMPLATES)[number]
const METHOD = [/postulate/i, /congruent/i, /add to 90/i, /add to 180/i, /midpoint formula/i, /distance formula/i]

function answerOf(template: string, seed: number): GeometryAnswer {
  const p = generateProblem('geoCoordinate', template, seed)
  if (p.answer.type !== 'geometry') throw new Error(`${template}/${seed} is ${p.answer.type}`)
  return p.answer
}

function spellings(display: string): string[] {
  const out = [display]
  if (display.includes('-')) out.push(display.replace(/-/g, '−'))
  return out
}

function showsNum(blob: string, display: string): boolean {
  return spellings(display).some((d) => exposedExact(blob, d))
}

/** The arithmetic ("Square each change", "the square root", "squared") is not the name of the figure; anything else is. */
function showsChoice(blob: string, display: string): boolean {
  return blob
    .replace(/square root|square each|squared/gi, '')
    .toLowerCase()
    .includes(display.toLowerCase())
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
  if (/\b1 (?:units|degrees)\b/.test(text) || /\b(?:[02-9]|\d{2,}) (?:unit|degree)\b/.test(text)) out.push(`plural: ${text}`)
  if (/\[object|undefined|NaN/.test(text)) out.push(`broken text: ${text}`)
  for (const s of sentences(text)) if (!/^[A-Z]/.test(s)) out.push(`sentence starts with “${s.slice(0, 40)}”`)
  return out
}

function beforeBlob(a: GeometryAnswer): string {
  const before = [a.prompt, a.figure.ariaLabel]
  for (const stage of a.stages) before.push(stage.hint, stage.nudge, stage.note ?? '')
  for (const pt of a.figure.points) before.push(pt.label ?? '')
  for (const s of a.figure.segments ?? []) before.push(s.label ?? '')
  for (const g of a.figure.angles ?? []) before.push(g.label ?? '')
  for (const l of a.figure.lines ?? []) before.push(l.label ?? '')
  return before.join('\n')
}

function valueOf(text: string): GeoValue | null {
  const r = readGeoAnswer(text, { sum: true, allowUndefined: true })
  return r.ok ? r.value : null
}

const sameText = (a: string, b: string) => {
  const va = valueOf(a)
  const vb = valueOf(b)
  if (!va || !vb) return a.trim() === b.trim()
  return sameGeoValue(va, vb)
}

function givenPointsAndNums(a: GeometryAnswer): { points: GeoValue[]; nums: GeoValue[] } {
  const points: GeoValue[] = []
  const nums: GeoValue[] = []
  for (const m of a.prompt.matchAll(/\(([−-]?\d+),\s*([−-]?\d+)\)/g)) {
    const pv = valueOf(`(${m[1]}, ${m[2]})`)
    if (pv) points.push(pv)
    const x = valueOf(m[1]!)
    const y = valueOf(m[2]!)
    if (x) nums.push(x)
    if (y) nums.push(y)
  }
  for (const m of a.prompt.matchAll(/⟨([−-]?\d+),\s*([−-]?\d+)⟩/g)) {
    const x = valueOf(m[1]!)
    const y = valueOf(m[2]!)
    if (x) nums.push(x)
    if (y) nums.push(y)
  }
  return { points, nums }
}

function crosses([x1, y1, x2, y2]: Stroke, box: { l: number; t: number; r: number; b: number }, margin: number): boolean {
  const l = box.l - margin
  const r = box.r + margin
  const t = box.t - margin
  const b = box.b + margin
  let lo = 0
  let hi = 1
  const dx = x2 - x1
  const dy = y2 - y1
  for (const [p, q] of [
    [-dx, x1 - l],
    [dx, r - x1],
    [-dy, y1 - t],
    [dy, b - y1],
  ] as const) {
    if (p === 0) {
      if (q < 0) return false
    } else if (p < 0) lo = Math.max(lo, q / p)
    else hi = Math.min(hi, q / p)
    if (lo > hi) return false
  }
  return true
}

const apart = (p: GeoLabelBox, q: GeoLabelBox) => p.r <= q.l || q.r <= p.l || p.b <= q.t || q.b <= p.t

function layoutProblems(spec: GeoFigureSpec): string[] {
  const { width, height, strokes, dots, labels, leaders } = geoFigureLayout(spec)
  const out: string[] = []
  for (const leader of leaders) {
    for (const label of labels) {
      if (label.text !== leader.text && crosses(leader.stroke, label, 0)) out.push(`leader crosses ${label.kind} ${label.text}`)
    }
  }
  for (const label of labels) {
    if (label.l < 0 || label.t < 0 || label.r > width || label.b > height) out.push(`${label.kind} ${label.text} leaves the figure`)
    if (strokes.some((s) => crosses(s, label, 1))) out.push(`${label.kind} ${label.text} sits on a line`)
    if (label.kind !== 'point' && dots.some((d) => !apart(label, { ...d, kind: 'point', text: '•' }))) out.push(`${label.kind} ${label.text} covers a dot`)
  }
  for (let i = 0; i < labels.length; i++) {
    for (let j = i + 1; j < labels.length; j++) {
      if (!apart(labels[i]!, labels[j]!)) out.push(`${labels[i]!.kind} ${labels[i]!.text} covers ${labels[j]!.kind} ${labels[j]!.text}`)
    }
  }
  return out
}

const ALLOWED_HINTS = new Set([FRAC_POINT_HINT12, NUM_HINT12, EXACT_HINT11, PERIM_HINT11, AREA_HINT11, SLOPE_HINT11, SLOPE_UNDEF_HINT11, PICK_HINT11])

describe('geometry unit 11 coordinate geometry: registration', () => {
  it('registers geoCoordinate at order 37 with its four templates and rule cards', () => {
    const mod = getModule('geoCoordinate')
    expect(mod.title).toBe('Coordinate geometry')
    expect(mod.order).toBe(37)
    expect(mod.templates.map((t) => t.id)).toEqual([...TEMPLATES])
    expect(mod.ruleCards).toBe(COORDINATE_RULES)
    for (const card of COORDINATE_RULES) expect(card.id).toMatch(/^geo11-/)
    const joined = COORDINATE_RULES.map((c) => `${c.title} ${c.body} ${c.example}`).join('\n')
    expect(joined).not.toMatch(/\d/)
    expect(joined).not.toMatch(/√/)
    for (const word of ['ratio', 'centroid', 'vector', 'magnitude', 'perimeter', 'area', 'slope']) {
      expect(joined.toLowerCase(), word).toContain(word)
    }
    for (const card of COORDINATE_RULES) expect(card.body.toLowerCase()).not.toContain('this problem')
  })

  it('lists the nine new mistakes in GEO_UNIT11_MISTAKE_IDS, together in The Mismeasurer, with cards and digit-free catalog entries', () => {
    expect([...GEO_UNIT11_MISTAKE_IDS]).toEqual([...COORDINATE_MISTAKE_IDS])
    const cardIds = new Set(COORDINATE_RULES.map((c) => c.id))
    const mismeasure = SPECIES.find((s) => s.id === 'mismeasure')!
    const at = mismeasure.variants.indexOf(COORDINATE_MISTAKE_IDS[0]!)
    expect(mismeasure.variants.slice(at, at + COORDINATE_MISTAKE_IDS.length)).toEqual([...COORDINATE_MISTAKE_IDS])
    expect(mismeasure.family.toLowerCase()).toContain('coordinate geometry')
    for (const id of COORDINATE_MISTAKE_IDS) {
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

const QUESTION_OF: Record<Template, GeometryAnswer['question']> = {
  'cg.partition': 'coordPartition',
  'cg.vector': 'coordVector',
  'cg.figure': 'coordFigure',
  'cg.classify': 'coordQuad',
}

describe.each(TEMPLATES)('%s over 300 seeds', (template) => {
  const cardIds = new Set(COORDINATE_RULES.map((card) => card.id))

  it(
    'is deterministic, validates answers and traps, never leaks, and keeps 375 px layout clean',
    () => {
      for (const seed of SEEDS) {
        const p = generateProblem('geoCoordinate', template, seed)
        expect(generateProblem('geoCoordinate', template, seed)).toEqual(p)
        expect(p.kind).toBe('geometry')
        if (p.answer.type !== 'geometry') throw new Error('not geometry')
        const a = p.answer
        const where = `${template}/${seed}`
        expect(a.question, where).toBe(QUESTION_OF[template])
        expect(a.figure.grid, where).toBeDefined()
        expect(a.figure.ariaLabel, where).not.toMatch(/\d/)
        expect(layoutProblems(a.figure), where).toEqual([])
        const blob = beforeBlob(a)
        expect(blob, where).not.toMatch(/\[object|undefined|NaN/)
        for (const line of a.reveal) expect(line, where).not.toMatch(/\[object|undefined|NaN/)
        const displays = a.stages.map((stage) => stageDisplay(stage))
        for (let i = 0; i < a.stages.length; i++) {
          const st = a.stages[i]!
          const display = displays[i]!
          if (st.kind === 'choice') expect(containsAnswer(blob, display), `${where} shows “${display}”`).toBe(false)
          else expect(showsNum(blob, display), `${where} shows “${display}”`).toBe(false)
        }
        const { points: givenPts, nums: givenNums } = givenPointsAndNums(a)
        for (const [index, stage] of a.stages.entries()) {
          expect(cardIds.has(stage.ruleCard), `${where} ${stage.ruleCard}`).toBe(true)
          expect(gradeGeoStage(a, stage.id, stage.answerText).verdict, where).toBe('correct')
          expect(stage.traps.length, `${where} ${stage.id} has no slip`).toBeGreaterThan(0)
          expect(ALLOWED_HINTS.has(stage.hint), `${where} unexpected hint ${stage.hint}`).toBe(true)
          if (stage.kind !== 'choice') {
            for (const r of RESERVED11) expect(sameText(r, stage.answerText), `${where} reserved ${stage.answerText}`).toBe(false)
            const v = valueOf(stage.answerText)!
            if (stage.kind === 'number') {
              expect(givenNums.some((g) => sameGeoValue(g, v)), `${where} answer ${stage.answerText} is given`).toBe(false)
            } else {
              expect(givenPts.some((g) => sameGeoValue(g, v)), `${where} answer ${stage.answerText} is a given point`).toBe(false)
            }
          }
          for (const line of stage.reveal) expect(blob.includes(line), `${where} reveal on screen`).toBe(false)
          const garbage = stage.kind === 'choice' ? '' : '???'
          expect(gradeGeoStage(a, stage.id, garbage).verdict, where).toBe('invalid')
          const retry = gradeGeoStage(a, stage.id, stage.kind === 'choice' ? 'not-a-choice' : stage.kind === 'point' ? '(999, 999)' : '999999')
          if (retry.verdict !== 'correct') {
            const said = retry.verdict === 'mistake' ? retry.witness : retry.message
            for (let j = index; j < displays.length; j++) {
              const d = displays[j]!
              const s = a.stages[j]!
              expect(s.kind === 'choice' ? showsChoice(said, d) : showsNum(said, d), `${where} retry shows “${d}”`).toBe(false)
            }
          }
          const seen: string[] = []
          for (const trap of stage.traps) {
            const g = gradeGeoStage(a, stage.id, trap.text)
            expect(g.verdict === 'mistake' && g.mistake === trap.id, `${where} ${trap.id} “${trap.text}” graded ${g.verdict}`).toBe(true)
            expect(seen.some((t) => sameText(t, trap.text)), `${where} duplicate trap ${trap.text}`).toBe(false)
            seen.push(trap.text)
            expect(sameText(trap.text, stage.answerText), `${where} trap equals answer`).toBe(false)
            for (let j = 0; j < displays.length; j++) {
              const d = displays[j]!
              const s = a.stages[j]!
              expect(s.kind === 'choice' ? showsChoice(trap.witness, d) : showsNum(trap.witness, d), `${where} witness shows ${d}`).toBe(false)
            }
            expect(englishProblems(trap.witness), where).toEqual([])
          }
          for (const line of [stage.hint, stage.nudge, ...stage.reveal]) expect(englishProblems(line), `${where}: ${line}`).toEqual([])
        }
        for (const pt of a.figure.points) expect(pt.label ?? '', where).not.toMatch(/\d/)
        for (const seg of a.figure.segments ?? []) expect(seg.label ?? '', where).toBe('')
        for (let i = 0; i < a.stages.length; i++) {
          for (let j = i + 1; j < a.stages.length; j++) {
            const d = displays[j]!
            const s = a.stages[j]!
            for (const line of a.stages[i]!.reveal) {
              expect(s.kind === 'choice' ? showsChoice(line, d) : showsNum(line, d), `${where} earlier reveal shows later answer`).toBe(false)
            }
          }
        }
        const promisedAt = a.stages.findIndex((stage) => stage.id === a.trapStage)
        const promised = a.stages[promisedAt]!
        expect(promised.traps.some((trap) => trap.id === a.trap && trap.text === a.trapAnswer), `${where} ${a.trap}`).toBe(true)
        const pg = gradeGeoStage(a, a.trapStage, a.trapAnswer)
        expect(pg.verdict === 'mistake' && pg.mistake === a.trap, `${where} promised ${a.trap}`).toBe(true)
        if (promised.kind !== 'choice') {
          for (const later of a.stages.slice(promisedAt)) expect(sameText(later.answerText, a.trapAnswer), `${where} promised slip is a later answer`).toBe(false)
        }
        expect(englishProblems(a.prompt), where).toEqual([])
        expect(englishProblems(a.figure.ariaLabel), where).toEqual([])
        for (const phrase of METHOD) expect(a.prompt, where).not.toMatch(phrase)
      }
    },
    HEAVY,
  )
})

const EXPECTED: Record<Template, string[]> = {
  'cg.partition': ['geo_partition_part_ratio', 'geo_partition_wrong_end', 'geo_centroid_div_two'],
  'cg.vector': ['geo_vector_reversed', 'geo_magnitude_no_root', 'geo_magnitude_added', 'geo_vector_perp_sign'],
  'cg.figure': ['geo_area_not_halved', 'geo_half_applied', 'geo_distance_no_root'],
  'cg.classify': ['geo_coord_quad_less_specific', 'geo_coord_quad_one_pair', 'geo_slope_inverted'],
}

describe('geometry unit 11 coordinate geometry: trap coverage and 2000-seed sweep', () => {
  it(
    'every one of the nine new slips is named and promised within 300 seeds',
    () => {
      const promised = new Set<string>()
      for (const template of TEMPLATES) {
        const ownSeen = new Set<string>()
        const ownPromised = new Set<string>()
        for (const seed of SEEDS) {
          const a = answerOf(template, seed)
          ownPromised.add(a.trap)
          for (const stage of a.stages) for (const trap of stage.traps) ownSeen.add(trap.id)
        }
        for (const id of EXPECTED[template]) {
          expect(ownSeen.has(id), `${template} names ${id}`).toBe(true)
          expect(ownPromised.has(id), `${template} promises ${id}`).toBe(true)
        }
        for (const id of ownPromised) promised.add(id)
      }
      for (const id of COORDINATE_MISTAKE_IDS) expect(promised.has(id), `${id} promised`).toBe(true)
    },
    HEAVY,
  )

  it(
    'every seed draws over 2000 seeds and no reserved value, hint, card or catalog entry shows an answer',
    () => {
      const clashes: string[] = []
      const failures: string[] = []
      const cardData = COORDINATE_RULES.map((c) => ({ id: c.id, example: c.example ?? '', body: c.body, result: (c.example ?? '').split(/=|→/).pop()!.trim() }))
      for (const template of TEMPLATES) {
        for (let seed = 1; seed <= 2000; seed++) {
          let a: GeometryAnswer
          try {
            a = answerOf(template, seed)
          } catch (e) {
            failures.push(`${template}/${seed}: ${e instanceof Error ? e.message : String(e)}`)
            continue
          }
          for (const stage of a.stages) {
            const display = stageDisplay(stage)
            if (stage.kind !== 'choice') {
              for (const r of RESERVED11) if (sameText(r, display)) clashes.push(`${template}/${seed} ${display}: reserved`)
              if (showsNum([stage.hint, stage.nudge, stage.note ?? ''].join('\n'), display)) clashes.push(`${template}/${seed} ${display}: hint`)
              for (const trap of stage.traps) {
                const info = ERROR_PATTERNS[trap.id]
                if (showsNum(`${info.title}\n${info.lesson}\n${info.example}`, display) || exampleShowsAnswer(info.example, display)) {
                  clashes.push(`${template}/${seed} ${display}: ${trap.id}`)
                }
                if (showsNum(trap.witness, display)) clashes.push(`${template}/${seed} ${display}: witness`)
              }
              for (const card of cardData) {
                if (showsNum(card.example, display) || exampleShowsAnswer(card.example, display) || (card.result && exampleShowsAnswer(card.result, display))) {
                  clashes.push(`${template}/${seed} ${display}: rule ${card.id}`)
                }
                if (showsNum(card.body, display)) clashes.push(`${template}/${seed} ${display}: rule body ${card.id}`)
              }
            } else {
              for (const trap of stage.traps) {
                const info = ERROR_PATTERNS[trap.id]
                if (showsChoice(`${info.title}\n${info.lesson}\n${info.example}`, display)) clashes.push(`${template}/${seed} ${display}: ${trap.id}`)
                if (showsChoice(trap.witness, display)) clashes.push(`${template}/${seed} ${display}: witness`)
              }
              for (const card of cardData) {
                if (showsChoice(card.example, display)) clashes.push(`${template}/${seed} ${display}: rule ${card.id}`)
              }
            }
          }
        }
      }
      expect(failures.slice(0, 5)).toEqual([])
      expect(clashes.slice(0, 8)).toEqual([])
    },
    SWEEP,
  )
})

describe('geometry unit 11 coordinate geometry: variety and mix', () => {
  it(
    'each template has high prompt/figure variety and no single numeric or point answer above 10% of 300 seeds per part',
    () => {
      for (const template of TEMPLATES) {
        const prompts = new Set<string>()
        const figures = new Set<string>()
        const perPart = new Map<string, { kind: string; counts: Map<string, number> }>()
        for (const seed of SEEDS) {
          const a = answerOf(template, seed)
          prompts.add(a.prompt)
          figures.add(JSON.stringify(a.figure.points.map((p) => [p.id, Math.round(p.x * 100), Math.round(p.y * 100)])))
          for (const stage of a.stages) {
            const key = `${stage.id}:${stage.label}`
            const entry = perPart.get(key) ?? { kind: stage.kind, counts: new Map<string, number>() }
            entry.counts.set(stage.answerText, (entry.counts.get(stage.answerText) ?? 0) + 1)
            perPart.set(key, entry)
          }
        }
        expect(prompts.size, template).toBeGreaterThanOrEqual(25)
        expect(figures.size, template).toBeGreaterThanOrEqual(150)
        for (const [key, { kind, counts }] of perPart) {
          const top = [...counts.entries()].sort((p, q) => q[1] - p[1])[0]!
          // A 6-choice question has minimum possible max share 1/6 (~16.7%); numeric and point parts stay <= 10%.
          const cap = kind === 'choice' ? 0.24 : 0.1
          expect(top[1] / SEEDS.length, `${template} ${key} “${top[0]}” ${top[1]}/${SEEDS.length}`).toBeLessThanOrEqual(cap)
        }
      }
    },
    HEAVY,
  )

  it(
    'every variant appears in balanced shares',
    () => {
      const share = (template: Template, key: (p: Record<string, string | number | boolean>) => string) => {
        const counts = new Map<string, number>()
        for (const seed of SEEDS) {
          const k = key(generateProblem('geoCoordinate', template, seed).params)
          counts.set(k, (counts.get(k) ?? 0) + 1)
        }
        return counts
      }
      const band = (counts: Map<string, number>, keys: string[], lo: number, hi: number, what: string) => {
        for (const k of keys) {
          const n = counts.get(k) ?? 0
          expect(n / 300, `${what} ${k} ${n}`).toBeGreaterThanOrEqual(lo)
          expect(n / 300, `${what} ${k} ${n}`).toBeLessThanOrEqual(hi)
        }
      }
      band(share('cg.partition', (p) => String(p.variant)), ['partition'], 0.55, 0.78, 'cg.partition')
      band(share('cg.partition', (p) => String(p.variant)), ['centroid'], 0.22, 0.45, 'cg.partition')
      band(share('cg.vector', (p) => String(p.variant)), ['fromPoints', 'magnitude', 'sum', 'scalar', 'relation'], 0.14, 0.28, 'cg.vector')
      band(share('cg.figure', (p) => String(p.shape)), ['triangle', 'parallelogram', 'trapezoid', 'rectangle'], 0.18, 0.32, 'cg.figure')
      band(share('cg.classify', (p) => String(p.kind)), ['parallelogram', 'rectangle', 'rhombus', 'square', 'trapezoid', 'none'], 0.1, 0.24, 'cg.classify')
    },
    HEAVY,
  )
})
