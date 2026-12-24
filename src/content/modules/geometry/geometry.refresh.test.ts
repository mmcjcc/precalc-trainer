/**
 * The Unit 1 to 3 problems whose numbers come from the seed: how many different ones there are, how often each
 * kind comes up, that no figure is crowded, and the hand-worked cases of the geo-foundations refresh.
 */
import { describe, expect, it } from 'vitest'
import { generateProblem, getModule } from '@/content'
import type { GeometryAnswer } from '@/content/types'
import type { ErrorPatternId, ModuleId } from '@/shared/types'
import { LAW_CHAINS, STATEMENT_BANK } from './bank'
import type { GeoBuilt } from './build'
import { lin, type Lin } from './expr'
import { gradeGeoStage, stageDisplay } from './grade'
import { handTruth } from './logicMake'
import { handAddition, handDistance, handEndpoint, handHalves, handMidpoint, handWord, wordRow } from './make'
import { handAlgebraic, handReason, handTwoColumn } from './proofMake'
import { handEquation, handPolygon, handPolygonX, handRelation, handSides, handSlope } from './unit3Make'
import { figureIssues, figureLayout } from './unit5Layout'

const HEAVY = 240_000

/** Different problems in 60 seeds and in 300. The floors under 200 are what the bank or the allowed numbers can reach. */
const TEMPLATES: readonly { module: ModuleId; template: string; in60: number; in300: number }[] = [
  { module: 'geoSegments', template: 'gs.addition', in60: 55, in300: 250 },
  { module: 'geoSegments', template: 'gs.midpoint', in60: 55, in300: 250 },
  { module: 'geoSegments', template: 'gs.coord', in60: 55, in300: 250 },
  { module: 'geoAngles', template: 'ga.addition', in60: 55, in300: 250 },
  { module: 'geoAngles', template: 'ga.bisector', in60: 55, in300: 250 },
  { module: 'geoAngles', template: 'ga.pairs', in60: 55, in300: 250 },
  // Only 231 sentences with these multiples and differences have a whole-number angle.
  { module: 'geoAngles', template: 'ga.words', in60: 40, in300: 140 },
  { module: 'geoLogic', template: 'gl.related', in60: 40, in300: 140 },
  { module: 'geoLogic', template: 'gl.truth', in60: 40, in300: 140 },
  { module: 'geoLogic', template: 'gl.laws', in60: 40, in300: 130 },
  { module: 'geoProof', template: 'gp.reason', in60: 50, in300: 230 },
  { module: 'geoProof', template: 'gp.algebraic', in60: 50, in300: 230 },
  { module: 'geoProof', template: 'gp.twocolumn', in60: 50, in300: 230 },
  { module: 'geoParallel', template: 'gl3.pairs', in60: 40, in300: 200 },
  { module: 'geoParallel', template: 'gl3.solve', in60: 55, in300: 250 },
  { module: 'geoParallel', template: 'gl3.converse', in60: 55, in300: 250 },
  { module: 'geoParallel', template: 'gl3.slopes', in60: 55, in300: 250 },
  { module: 'geoPolygonAngles', template: 'gpa.polygon', in60: 40, in300: 150 },
]

function drawn(module: ModuleId, template: string, seed: number): GeometryAnswer {
  const p = generateProblem(module, template, seed)
  if (p.answer.type !== 'geometry') throw new Error(`${template}/${seed}`)
  return p.answer
}

/** What a student would call a different problem: its words, its lines, and what its figure says. A tilt does not count. */
function identity(a: GeometryAnswer): string {
  const { figure } = a
  return JSON.stringify([
    a.prompt,
    a.lines,
    a.stages.map((s) => s.note),
    figure.points.map((p) => (figure.grid ? [p.id, p.x, p.y] : p.label)),
    (figure.segments ?? []).map((s) => s.label),
    (figure.angles ?? []).map((g) => [g.vertex, g.from, g.to, g.label]),
  ])
}

describe('the refreshed templates have many problems', () => {
  it.each(TEMPLATES)('$template', ({ module, template, in60, in300 }) => {
    const seen = new Set<string>()
    for (let seed = 1; seed <= 300; seed++) {
      seen.add(identity(drawn(module, template, seed)))
      if (seed === 60) expect(seen.size, 'in 60 seeds').toBeGreaterThanOrEqual(in60)
    }
    expect(seen.size, 'in 300 seeds').toBeGreaterThanOrEqual(in300)
  }, HEAVY)

  it.each(TEMPLATES)('$template: no typed answer is above 10% of the seeds, and no choice above 60%', ({ module, template }) => {
    const typed = new Map<string, number>()
    const picked = new Map<string, number>()
    for (let seed = 1; seed <= 300; seed++) {
      for (const stage of drawn(module, template, seed).stages) {
        // The proofs ask for the reason of every row, so "Given" is the first answer each time.
        if (stage.kind === 'reason') continue
        const counts = stage.kind === 'choice' ? picked : typed
        const key = `${stage.id} ${stageDisplay(stage)}`
        counts.set(key, (counts.get(key) ?? 0) + 1)
      }
    }
    for (const [key, n] of typed) expect(n, key).toBeLessThanOrEqual(30)
    for (const [key, n] of picked) expect(n, key).toBeLessThanOrEqual(180)
  }, HEAVY)

  it.each(TEMPLATES)('$template: no label sits on a line, on another label, or outside the figure', ({ module, template }) => {
    for (let seed = 1; seed <= 300; seed++) {
      // A midpoint's label sits just above its tick, and the two lines of a transversal are named.
      const issues = figureIssues(drawn(module, template, seed).figure).filter((issue) => issue !== 'a line has a name' && !issue.endsWith('covers a tick mark'))
      // The two-column and one-line proofs keep the figures they always had.
      if (module !== 'geoProof' && module !== 'geoLogic') expect(issues, `${template}/${seed}`).toEqual([])
    }
  }, HEAVY)

  it('an old link still opens a problem, whatever its seed, and the new version is in the problem’s id', () => {
    for (const { module, template } of TEMPLATES) {
      expect(getModule(module).templates.find((t) => t.id === template)!.version, template).toBe(2)
      for (let i = 0; i < 100; i++) {
        const seed = (Math.imul(i + 1, 2654435761) ^ 0x5bd1e995) >>> 0
        const p = generateProblem(module, template, seed)
        expect(p.id).toBe(`${module}/${template}@2/${seed.toString(36)}`)
        expect(p.genVersion).toBe(2)
      }
    }
    // Their numbers did not change, so their saved attempts stay good.
    for (const [module, template] of [['geoPolygonAngles', 'gpa.triangle'], ['geoCongruence', 'gc.solve'], ['geoIsosceles', 'gi.solve']] as const) {
      expect(getModule(module).templates.find((t) => t.id === template)!.version, template).toBe(1)
    }
  }, HEAVY)
})

const SEEDS = 2000
/** The share of 2000 seeds that `kind` gives each name. */
function shares(module: ModuleId, template: string, kind: (a: GeometryAnswer) => string): Record<string, number> {
  const out: Record<string, number> = {}
  for (let seed = 1; seed <= SEEDS; seed++) {
    const key = kind(drawn(module, template, seed))
    out[key] = (out[key] ?? 0) + 100 / SEEDS
  }
  return out
}
function near(got: Record<string, number>, want: Record<string, number>) {
  expect(Object.keys(got).sort()).toEqual(Object.keys(want).sort())
  for (const [key, n] of Object.entries(want)) expect(Math.abs(got[key]! - n), `${key}: ${got[key]!.toFixed(1)}%, want ${n}%`).toBeLessThan(4)
}

describe('how often each kind comes up', () => {
  it('segment and angle addition: what is printed as a number', () => {
    for (const [module, template] of [['geoSegments', 'gs.addition'], ['geoAngles', 'ga.addition']] as const) {
      const isNumber = (a: GeometryAnswer) => [...a.prompt.matchAll(/ = ([^,.]+?)(?=, |\. )/g)].map((m) => /^\d+$/.test(m[1]!))
      near(shares(module, template, (a) => { const [p, q, whole] = isNumber(a); return whole ? 'whole' : p || q ? 'piece' : 'none' }), { whole: 50, none: 30, piece: 20 })
      near(shares(module, template, (a) => (/^(AC|m∠ABC)$/.test(a.stages[1]!.label) ? 'whole' : 'piece')), { piece: 70, whole: 30 })
    }
  }, HEAVY)

  it('midpoints, bisectors, and the plane', () => {
    near(shares('geoSegments', 'gs.midpoint', (a) => (a.prompt.includes('MB =') ? 'halves' : 'whole')), { halves: 50, whole: 50 })
    near(shares('geoAngles', 'ga.bisector', (a) => (a.prompt.includes('m∠DBC =') ? 'halves' : 'whole')), { halves: 50, whole: 50 })
    near(
      shares('geoSegments', 'gs.coord', (a) => {
        const { answerText } = a.stages[0]!
        if (a.prompt.startsWith('M is')) return 'endpoint'
        if (a.prompt.startsWith('Find the mid')) return answerText.includes('/') ? 'half' : 'midpoint'
        return answerText.includes('√') ? 'radical' : 'whole'
      }),
      { midpoint: 22.7, half: 11.3, endpoint: 33, radical: 16.5, whole: 16.5 },
    )
    // Every distance needs a subtraction: no end at the origin, and no level segment.
    for (let seed = 1; seed <= 300; seed++) {
      const a = drawn('geoSegments', 'gs.coord', seed)
      const [p, q] = [a.figure.points[0]!, a.figure.points[1]!]
      for (const at of [p, q]) expect(Math.max(Math.abs(at.x), Math.abs(at.y))).toBeLessThanOrEqual(9)
      if (!a.prompt.startsWith('Find the distance')) continue
      expect(p.x === q.x || p.y === q.y || (p.x === 0 && p.y === 0) || (q.x === 0 && q.y === 0), `gs.coord/${seed}`).toBe(false)
    }
  }, HEAVY)

  it('angle pairs and angle sentences', () => {
    near(shares('geoAngles', 'ga.pairs', (a) => /are (complementary|supplementary|vertical|a linear)/.exec(a.prompt)![1]!), { complementary: 25, supplementary: 25, vertical: 25, 'a linear': 25 })
    near(shares('geoAngles', 'ga.words', (a) => /(complement|supplement)/.exec(a.prompt)![1]!), { complement: 50, supplement: 50 })
    near(
      shares('geoAngles', 'ga.words', (a) => (/less than/.test(a.prompt) ? 'less' : /more than its/.test(a.prompt) ? 'more' : /more than/.test(a.prompt) ? 'times, then more' : 'times')),
      { less: 35, more: 20, 'times, then more': 35, times: 10 },
    )
  }, HEAVY)

  it('transversals', () => {
    const pairs = shares('geoParallel', 'gl3.pairs', (a) => a.stages[0]!.answerText)
    expect(pairs.none!).toBeGreaterThan(5)
    expect(pairs.none!).toBeLessThan(10)
    for (const rel of ['corr', 'alt-int', 'alt-ext', 'ssi', 'vert', 'linear']) {
      expect(pairs[rel]!, rel).toBeGreaterThan(12)
      expect(pairs[rel]!, rel).toBeLessThan(20)
    }
    near(shares('geoParallel', 'gl3.solve', (a) => (a.stages[0]!.traps[0]!.id === 'geo_same_side_congruent' ? 'sum' : 'equal')), { equal: 60, sum: 40 })
    near(shares('geoParallel', 'gl3.converse', (a) => (a.stages[0]!.kind === 'number' ? 'find x' : 'measures')), { measures: 80, 'find x': 20 })
  }, HEAVY)

  it('slopes and polygons', () => {
    near(
      shares('geoParallel', 'gl3.slopes', (a) => (a.stages[0]!.kind === 'choice' ? 'compare' : a.stages[0]!.kind === 'line' ? (/line \d*x [+−] \d*y = /.test(a.prompt) ? 'equation, standard form' : 'equation') : 'slope')),
      { slope: 25, compare: 25, equation: 33.3 + 1.7, 'equation, standard form': 16.7 - 1.7 },
    )
    near(shares('geoParallel', 'gl3.slopes', (a) => (/the line [xy] = −?\d+(?![\dx/(])/.test(a.prompt) ? 'level' : 'slanted')), { level: 10, slanted: 90 })
    near(
      shares('geoPolygonAngles', 'gpa.polygon', (a) => {
        if (a.stages.length === 2) return 'in x'
        if (/^Each/.test(a.prompt)) return 'sides'
        return `${/sum/.test(a.prompt) ? 'sum' : 'each'} ${/interior/.test(a.prompt) ? 'interior' : 'exterior'}`
      }),
      { 'sum interior': 15, 'each interior': 15, 'each exterior': 10, sides: 20, 'sum exterior': 5, 'in x': 35 },
    )
  }, HEAVY)

  it('half of the algebraic proofs distribute, and the x side is turned around first or last', () => {
    const kinds = shares('geoProof', 'gp.algebraic', (a) => (a.lines![0]!.includes('(') ? 'distribute' : a.lines!.length === 3 ? 'divide' : 'chain'))
    near(kinds, { distribute: 50, divide: 25, chain: 25 })
    near(
      shares('geoProof', 'gp.algebraic', (a) => (a.lines!.length === 6 ? 'chain' : a.stages.at(-1)!.answerText === 'eq-sym' ? 'last' : 'first')),
      { chain: 25, first: 37.5, last: 37.5 },
    )
  }, HEAVY)
})

describe('the logic bank', () => {
  it('has at least 30 statements and 26 chains, and a renamed statement renames every point in it', () => {
    expect(STATEMENT_BANK.length).toBeGreaterThanOrEqual(30)
    expect(LAW_CHAINS.length).toBeGreaterThanOrEqual(26)
    const names = new Set<string>()
    for (let seed = 1; seed <= 300; seed++) {
      const a = drawn('geoLogic', 'gl.truth', seed)
      const said = [a.prompt, ...a.stages.flatMap((s) => s.choices!.map((c) => c.text))].join('\n')
      const inWords = new Set([...said.matchAll(/\b[A-Z]{2,3}\b/g)].flatMap((m) => [...m[0]]))
      const inFigure = new Set(a.figure.points.map((p) => p.label).filter(Boolean))
      for (const letter of inWords) expect(inFigure.has(letter), `gl.truth/${seed} ${letter}: ${said}`).toBe(true)
      for (const letter of inWords) names.add(letter)
    }
    expect(names.size).toBeGreaterThan(12)
  }, HEAVY)
})

function text(built: GeoBuilt, id: 'x' | 'result' | 'a'): string {
  return built.answer.stages.find((s) => s.id === id)!.answerText
}
/** The slips a part offers, each graded as its own name. */
function slips(built: GeoBuilt, id: 'x' | 'result' | 'a'): [ErrorPatternId, string][] {
  const stage = built.answer.stages.find((s) => s.id === id)!
  for (const t of stage.traps) expect(gradeGeoStage(built.answer, id, t.text), t.text).toMatchObject({ verdict: 'mistake', mistake: t.id })
  expect(gradeGeoStage(built.answer, id, stage.answerText).verdict).toBe('correct')
  return stage.traps.map((t) => [t.id, t.text])
}

describe('hand-worked: Unit 1', () => {
  // (3x + 4) + (2x − 5) = 59 → 5x − 1 = 59 → x = 12: 40 and 19. The other rows are worked the same way.
  const SUMS: { left: Lin; right: Lin; whole: Lin; x: number; sizes: [number, number, number]; equal: string; part: string }[] = [
    { left: lin(3, 4), right: lin(2, -5), whole: lin(0, 59), x: 12, sizes: [40, 19, 59], equal: '-9', part: '55/3' },
    { left: lin(1, 9), right: lin(4, -6), whole: lin(3, 31), x: 14, sizes: [23, 50, 73], equal: '5', part: '-11' },
    { left: lin(5, -8), right: lin(2, 3), whole: lin(0, 65), x: 10, sizes: [42, 23, 65], equal: '11/3', part: '73/5' },
    { left: lin(0, 24), right: lin(3, -7), whole: lin(5, 1), x: 8, sizes: [24, 17, 41], equal: '31/3', part: '23/5' },
  ]
  it.each(SUMS)('the pieces $sizes, as a segment and as an angle', ({ left, right, whole, x, sizes, equal, part }) => {
    for (const topic of ['segment', 'angle'] as const) {
      const asks = [left.a !== 0 ? 'left' : 'right', ...(whole.a !== 0 ? ['whole' as const] : [])] as const
      for (const ask of asks) {
        const built = handAddition(topic, { x, left, right, whole, ask: ask as 'left' | 'right' | 'whole' })
        expect(text(built, 'x')).toBe(String(x))
        expect(text(built, 'result')).toBe(String(sizes[ask === 'left' ? 0 : ask === 'right' ? 1 : 2]))
        expect(slips(built, 'x')).toEqual([['geo_parts_equal', equal], ['geo_part_equals_whole', part]])
        // The whole when a piece is asked, and the first piece when the whole is asked.
        expect(slips(built, 'result')).toEqual([['geo_answered_x', String(x)], ['geo_half_for_whole', String(ask === 'whole' ? sizes[0] : sizes[2])]])
      }
    }
  })

  it('halves: 4x − 5 = 2x + 13, and 2(3x + 2) = 5x + 14', () => {
    for (const topic of ['midpoint', 'bisector'] as const) {
      const a = handHalves(topic, { shape: 'A', x: 9, left: lin(4, -5), right: lin(2, 13), whole: lin(0, 62), ask: 'whole' })
      expect([text(a, 'x'), text(a, 'result')]).toEqual(['9', '62'])
      expect(slips(a, 'result')).toEqual([['geo_half_for_whole', '31'], ['geo_answered_x', '9']])
      const b = handHalves(topic, { shape: 'B', x: 10, left: lin(3, 2), right: lin(0, 0), whole: lin(5, 14), ask: 'left' })
      expect([text(b, 'x'), text(b, 'result')]).toEqual(['10', '32'])
      expect(slips(b, 'x')).toEqual([['geo_part_equals_whole', '-6']])
      expect(slips(b, 'result')).toEqual([['geo_half_for_whole', '64'], ['geo_answered_x', '10']])
      const c = handHalves(topic, { shape: 'A', x: 7, left: lin(7, -12), right: lin(3, 16), whole: lin(0, 74), ask: 'whole' })
      expect([text(c, 'x'), text(c, 'result')]).toEqual(['7', '74'])
      expect(slips(c, 'result')[0]).toEqual(['geo_half_for_whole', '37'])
      const d = handHalves(topic, { shape: 'B', x: 11, left: lin(2, 9), right: lin(0, 0), whole: lin(3, 29), ask: 'left' })
      expect([text(d, 'x'), text(d, 'result')]).toEqual(['11', '31'])
      expect(slips(d, 'x')).toEqual([['geo_part_equals_whole', '-20']])
      expect(slips(d, 'result')[0]).toEqual(['geo_half_for_whole', '62'])
    }
    // 2(2x + 5) = 4x + 10 is true for every x, so it is refused.
    expect(() => handHalves('midpoint', { shape: 'B', x: 7, left: lin(2, 5), right: lin(0, 0), whole: lin(4, 10), ask: 'left' })).toThrow()
  })

  it('the plane: a midpoint with halves, the other endpoint, and two distances', () => {
    const mid = handMidpoint([-7, 4], [2, -5])
    expect(text(mid, 'result')).toBe('(-5/2, -1/2)')
    expect(slips(mid, 'result')).toEqual([['geo_midpoint_subtracted', '(-9/2, 9/2)']])
    expect(mid.answer.reveal).toEqual(['The midpoint is ((−7 + 2) / 2, (4 + (−5)) / 2) = (−5/2, −1/2).'])
    const end = handEndpoint([-3, 8], [1, 3])
    expect(text(end, 'result')).toBe('(5, -2)')
    expect(slips(end, 'result')).toEqual([['geo_endpoint_averaged', '(-1, 11/2)']])
    expect(end.answer.reveal).toEqual(['B = 2M − A = (2 · 1 − (−3), 2 · 3 − 8) = (5, −2).'])
    const ten = handDistance([-4, -1], [2, 7])
    expect(text(ten, 'result')).toBe('10')
    expect(slips(ten, 'result')).toEqual([['geo_distance_not_squared', '14'], ['geo_distance_no_root', '100']])
    expect(ten.answer.reveal).toEqual(['AB = √((2 − (−4))² + (7 − (−1))²) = √(6² + 8²).', 'That is √(36 + 64) = √100 = 10.'])
    const root = handDistance([-3, 5], [4, -2])
    expect(text(root, 'result')).toBe('7√2')
    expect(slips(root, 'result')).toEqual([['geo_distance_not_squared', '14'], ['geo_distance_no_root', '98']])
    expect(root.answer.reveal.at(-1)).toBe('That is √(49 + 49) = √98 = 7√2.')
  })

  it('no worked line prints two minus signs in a row', () => {
    for (let seed = 1; seed <= 300; seed++) {
      for (const line of drawn('geoSegments', 'gs.coord', seed).reveal) expect(line, `gs.coord/${seed}`).not.toMatch(/[−+·] ?[−-]\d|-\d/)
    }
  })

  it('an angle sentence: the angle is a whole number, and the other total may not be', () => {
    // a = 3(180 − a) − 24 → 4a = 516 → a = 129. With 90 instead of 180: 4a = 246, so 123/2.
    const built = handWord({ kind: 'supp', rel: 'less', k: 3, n: 24 })
    expect(text(built, 'result')).toBe('129')
    expect(slips(built, 'result')).toEqual([['geo_complement_reversed', '51'], ['geo_comp_supp_swapped', '123/2']])
    expect(built.answer.reveal[1]).toBe('The sentence says a = 3(180 − a) − 24. That is a = 516 − 3a, so 4a = 516 and a = 129.')
    // "Three times its complement" is 67.5°, so it is never asked.
    expect(wordRow({ kind: 'comp', rel: 'times', k: 3, n: 0 })).toBeNull()
  })
})

describe('hand-worked: Unit 2', () => {
  it('a proof with other letters and angle numbers is the same proof', () => {
    const built = handTwoColumn(2, 'PQRSTU', [5, 3, 6])
    expect(built.answer.prompt).toBe('Angle 5 and angle 3 form a linear pair, and angle 3 is congruent to angle 6. Fill in each row of the proof.')
    expect(built.answer.stages.map((s) => s.answerText)).toEqual(handTwoColumn(2).answer.stages.map((s) => s.answerText))
    expect(built.answer.stages.at(-1)!.choices!.find((c) => c.id === 'right')!.text).toBe('Angle 5 and angle 6 are supplementary')
    expect(built.answer.figure.angles!.map((g) => g.label)).toEqual(['5', '3', '6'])
    expect(handReason('trans-cong', 'ABCDEF', [7, 2, 5]).answer.prompt).toContain('Angle 7 is congruent to angle 5 because angle 7 is congruent to angle 2 and angle 2 is congruent to angle 5.')
  })

  it('a distributive proof turns the sides around first or last, and names the way the constant leaves', () => {
    // 21 = 3(x − 8) → 21 = 3x − 24 → 45 = 3x (add 24) → 15 = x → x = 15.
    const last = handAlgebraic({ kind: 'distribute', n: 3, b: -8, x: 15, turn: 'last' }).answer
    expect(last.lines).toEqual(['21 = 3(x − 8)', '21 = 3x − 24', '45 = 3x', '15 = x', 'x = 15'])
    expect(last.stages.map((s) => s.answerText)).toEqual(['given', 'eq-dist', 'eq-add', 'eq-div', 'eq-sym'])
    expect(gradeGeoStage(last, 'e', 'eq-refl')).toMatchObject({ verdict: 'mistake', mistake: 'geo_reflexive_for_symmetric' })
    const first = handAlgebraic({ kind: 'distribute', n: 3, b: 8, x: 15, turn: 'first' }).answer
    expect(first.lines).toEqual(['69 = 3(x + 8)', '3(x + 8) = 69', '3x + 24 = 69', '3x = 45', 'x = 15'])
    expect(first.stages.map((s) => s.answerText)).toEqual(['given', 'eq-sym', 'eq-dist', 'eq-sub', 'eq-div'])
  })
})

describe('hand-worked: Unit 3', () => {
  it('slopes and lines', () => {
    const slope = handSlope({ points: [[-3, 4], [5, -2]] }, 'perp')
    expect(slope.answer.prompt).toBe('What is the slope of a line perpendicular to the line through (−3, 4) and (5, −2)?')
    expect(text(slope, 'result')).toBe('4/3')
    expect(slips(slope, 'result')).toEqual([['geo_perp_reciprocal_only', '-4/3'], ['geo_perp_sign_only', '3/4'], ['geo_lines_relation_swapped', '-3/4']])
    const parallel = handEquation({ m: [3, 2], k: 5 }, [4, -1], 'parallel')
    expect(text(parallel, 'result')).toBe('y = (3/2)x - 7')
    expect(slips(parallel, 'result')).toEqual([['geo_parallel_kept_intercept', 'y = (3/2)x + 5']])
    const perp = handEquation({ standard: [2, 3, 12] }, [-6, 2], 'perp')
    expect(text(perp, 'result')).toBe('y = (3/2)x + 11')
    expect(slips(perp, 'result')).toEqual([
      ['geo_perp_reciprocal_only', 'y = -(3/2)x - 7'],
      ['geo_perp_sign_only', 'y = (2/3)x + 6'],
      ['geo_lines_relation_swapped', 'y = -(2/3)x - 2'],
    ])
    const relation = handRelation({ standard: [3, -4, 8] }, { standard: [8, 6, 5] })
    expect(text(relation, 'a')).toBe('perp')
    expect(slips(relation, 'a')).toEqual([['geo_lines_relation_swapped', 'par']])
    expect(() => handEquation({ m: [2, 1], k: 3 }, [1, 5], 'parallel')).toThrow('point is on the given line')
  })

  it('polygon sums and regular polygons', () => {
    const sum = handPolygon(13, 'sum')
    expect(text(sum, 'result')).toBe('1980')
    expect(slips(sum, 'result')).toEqual([['geo_interior_sum_n180', '2340']])
    const each = handPolygon(15, 'each-int')
    expect(text(each, 'result')).toBe('156')
    expect(slips(each, 'result')).toEqual([['geo_interior_not_divided', '2340']])
    const sides = handSides('int', 140)
    expect(text(sides, 'result')).toBe('9')
    expect(slips(sides, 'result')).toEqual([['geo_sides_from_interior_360', '18/7']])
  })

  it('angles in x: the interior angles of a quadrilateral, and one exterior angle at each vertex of a pentagon', () => {
    // 10x + 60 = 360 → x = 30: 70, 85, 70, 135. With 4 · 180: 10x + 60 = 720 → 66.
    const inside = handPolygonX({ kind: 'interior', names: 'ABCD', exprs: [lin(2, 10), lin(3, -5), lin(1, 40), lin(4, 15)], x: 30 })
    expect(inside.answer.prompt).toBe('In convex quadrilateral ABCD, m∠A = (2x + 10)°, m∠B = (3x − 5)°, m∠C = (x + 40)°, and m∠D = (4x + 15)°. Find x, then m∠D, the largest of these angles.')
    expect(inside.answer.angles).toEqual([70, 85, 70, 135])
    expect([text(inside, 'x'), text(inside, 'result')]).toEqual(['30', '135'])
    expect(slips(inside, 'x')).toEqual([['geo_interior_sum_n180', '66']])
    expect(slips(inside, 'result')).toEqual([['geo_answered_x', '30']])
    // 9x + 18 = 360 → x = 38: 48, 71, 63, 114, 64. With the interior sum: 9x + 18 = 540 → 58.
    const outside = handPolygonX({ kind: 'exterior', names: 'ABCDE', exprs: [lin(1, 10), lin(2, -5), lin(1, 25), lin(3, 0), lin(2, -12)], x: 38 })
    expect(outside.answer.angles).toEqual([48, 71, 63, 114, 64])
    expect([text(outside, 'x'), text(outside, 'result')]).toEqual(['38', '114'])
    expect(outside.answer.stages[1]!.label).toBe('Exterior angle at D')
    expect(slips(outside, 'x')).toEqual([['geo_exterior_sum_as_interior', '58']])
    expect(slips(outside, 'result')).toEqual([['geo_answered_x', '38']])
    // The two sums of a quadrilateral are the same, so its exterior angles are never asked.
    expect(() => handPolygonX({ kind: 'exterior', names: 'ABCD', exprs: [lin(1, 10), lin(2, 0), lin(3, 0), lin(4, 50)], x: 30 })).toThrow('the slip gives the right equation')
  })
})

/** Text with every minus sign typed the same way and no spaces, so a card and an answer can be compared. */
const flat = (text: string) => text.replace(/−/g, '-').replace(/\s+/g, '')

describe('after the check', () => {
  it('two premises come with no figure: a drawing can only agree with them, contradict them, or settle the question', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const { figure } = drawn('geoLogic', 'gl.laws', seed)
      expect(figure.points, `gl.laws/${seed}`).toEqual([])
      expect(figure.segments ?? figure.lines ?? figure.rays ?? figure.angles, `gl.laws/${seed}`).toBeUndefined()
      expect(figure.ariaLabel).toMatch(/^No diagram\./)
    }
  }, HEAVY)

  it('an if-and-only-if sentence fails when one part holds alone, and every text says so', () => {
    const part = handTruth('right-angles-congruent', 'iff').answer.stages[1]!
    expect(part.nudge).toBe('An if-and-only-if sentence fails when one part holds and the other does not. A situation where both parts hold, or where both fail, does not break it.')
    expect(part.reveal).toEqual([
      'This situation is a counterexample: Angle 1 and angle 2 both measure 45 degrees.',
      'An if-and-only-if sentence fails when one part holds and the other does not. Here the two angles are congruent, but they are not both right angles.',
    ])
    expect(part.traps.map((t) => t.witness)).toEqual(part.traps.map(() => 'In that situation both parts fail together, so it does not break the sentence.'))
    // An if-then keeps its own words.
    expect(handTruth('right-angles-congruent', 'converse').answer.stages[1]!.reveal).toEqual(['A counterexample is a situation that fits the opening and misses the ending: Angle 1 and angle 2 both measure 45 degrees.'])
    const heres = new Set<string>()
    for (const { id, conditional, converse } of STATEMENT_BANK) {
      const { stages } = handTruth(id, 'iff').answer
      const said = stages.flatMap((s) => [s.hint, s.nudge, ...s.reveal, ...s.traps.map((t) => t.witness)]).join('\n')
      expect(said, id).not.toMatch(/opening|ending|not a rearrangement/)
      const entry = STATEMENT_BANK.find((row) => row.id === id)!
      // The note is true of every pick that carries it: neither part holds there.
      for (const trap of stages[1]!.traps) {
        const text = stages[1]!.choices!.find((c) => c.id === trap.text)!.text
        const situation = [...entry.situations, ...Object.values(entry.counterexamples)].find((s) => s.text === text)!
        expect([situation.p, situation.q], `${id}: ${text}`).toEqual([false, false])
      }
      if (conditional && converse) continue
      const here = /Here (.+, but .+)\.$/.exec(stages[1]!.reveal[1]!)
      expect(here, id).not.toBeNull()
      expect(here![1], id).not.toMatch(/^(two|an?) |\b(two angles|an angle|a number|a city)\b.*, but (two|an?) /)
      heres.add(here![1]!)
    }
    expect(heres).toContain('there is no school, but it is not Saturday')
    expect(heres).toContain('the square of the number is 25, but the number is not 5')
    expect(heres).toContain('the number is divisible by 3, but it is not divisible by 9')
  })

  it('“How many sides?” draws one corner with the true angle, never a polygon she can count', () => {
    let seen = 0
    for (let seed = 1; seed <= 600; seed++) {
      const a = drawn('geoPolygonAngles', 'gpa.polygon', seed)
      if (!a.prompt.includes('How many sides')) continue
      seen++
      const where = `gpa.polygon/${seed}: ${a.prompt}`
      const { points, segments = [], rays = [], angles = [] } = a.figure
      const at = (id: string) => points.find((p) => p.id === id)!
      const dir = (id: string) => (Math.atan2(at(id).y - at('V').y, at(id).x - at('V').x) * 180) / Math.PI
      // Two sides leave the one corner, and each runs on dashed. Nothing else is drawn but the extended side.
      expect(segments.filter((s) => !s.dashed).map((s) => s.from), where).toEqual(['V', 'V'])
      expect(segments.filter((s) => s.dashed).map((s) => s.from).sort(), where).toEqual(segments.filter((s) => !s.dashed).map((s) => s.to).sort())
      expect(segments, where).toHaveLength(4)
      expect(rays, where).toHaveLength(a.prompt.includes('exterior') ? 1 : 0)
      expect(angles, where).toHaveLength(1)
      const degrees = Number(/measures (\d+)°/.exec(a.prompt)![1])
      const drawnAngle = Math.abs(((dir(angles[0]!.to) - dir(angles[0]!.from) + 540) % 360) - 180)
      expect(Math.abs(drawnAngle - degrees), where).toBeLessThan(0.1)
      expect(angles[0]!.label, where).toBe(`${degrees}°`)
      if (rays.length === 1) expect(Math.abs(Math.abs(dir('E') - dir('A')) - 180), where).toBeLessThan(0.1)
    }
    expect(seen).toBeGreaterThan(80)
  }, HEAVY)

  it('the notes on x in a polygon say where her x came from', () => {
    const outside = handPolygonX({ kind: 'exterior', names: 'ABCDE', exprs: [lin(1, 10), lin(2, -5), lin(1, 25), lin(3, 0), lin(2, -12)], x: 38 })
    expect(outside.answer.stages[0]!.traps[0]!.witness).toBe('x = 58 comes from making these angles add to 540°, the interior sum of a pentagon. These are exterior angles, one at each vertex.')
    const inside = handPolygonX({ kind: 'interior', names: 'ABCD', exprs: [lin(2, 10), lin(3, -5), lin(1, 40), lin(4, 15)], x: 30 })
    expect(inside.answer.stages[0]!.traps[0]!.witness).toBe('x = 66 comes from making these angles add to 4 · 180 = 720°. That counts a straight angle for every side.')
    // The sum questions keep the notes about a sum.
    expect(handPolygon(13, 'sum').answer.stages[0]!.traps[0]!.witness).toMatch(/^That count uses one straight angle for every side\./)
  })

  it('no rule card prints the line she is asked for', () => {
    const cards = getModule('geoParallel').ruleCards.map((c) => flat(`${c.body} ${c.example ?? ''}`)).join('\n')
    for (const seed of [781, 2625, ...Array.from({ length: 3000 }, (_, i) => i + 1)]) {
      for (const stage of drawn('geoParallel', 'gl3.slopes', seed).stages) {
        if (stage.kind !== 'line') continue
        const line = flat(stage.answerText)
        // y = 4x − 1 and y = 4 are not on a card just because y = 4x − 15 is.
        const printed = cards.split(line).slice(1).some((after) => !/^[\dx]/.test(after))
        expect(printed, `gl3.slopes/${seed} ${stage.answerText}`).toBe(false)
      }
    }
    // y = 4x − 15 and y = 4x + 17 are the two lines on the card about a line through a point.
    expect(() => handEquation({ m: [-1, 4], k: 8 }, [4, 1], 'perp')).toThrow('rule card')
    expect(() => handEquation({ m: [4, 1], k: 3 }, [-3, 5], 'parallel')).toThrow('contains “y = 4x + 17”')
  }, HEAVY)

  it('two lines on the grid can be told apart', () => {
    let pairs = 0
    for (let seed = 1; seed <= 4000; seed++) {
      const { figure } = drawn('geoParallel', 'gl3.slopes', seed)
      if (figure.lines?.length !== 2) continue
      pairs++
      const [first, second] = figureLayout(figure).strokes
      const [x1, y1, x2, y2] = first!
      const off = (x: number, y: number) => Math.abs((x2 - x1) * (y - y1) - (y2 - y1) * (x - x1)) / Math.hypot(x2 - x1, y2 - y1)
      expect(Math.max(off(second![0], second![1]), off(second![2], second![3])), `gl3.slopes/${seed}`).toBeGreaterThanOrEqual(12)
    }
    expect(pairs).toBeGreaterThan(700)
  }, HEAVY)

  it('a sentence she reads never prints a hyphen for a minus sign', () => {
    for (const { module, template } of [...TEMPLATES, { module: 'geoPolygonAngles', template: 'gpa.triangle' }] as const) {
      for (let seed = 1; seed <= 300; seed++) {
        const a = drawn(module, template, seed)
        // The hints show what to type, so they keep the keyboard's own sign.
        for (const said of [a.prompt, a.figure.ariaLabel, ...a.stages.flatMap((s) => [s.nudge, s.note ?? '', ...s.reveal, ...s.traps.map((t) => t.witness)])]) {
          expect(said, `${template}/${seed}`).not.toMatch(/(^|[^\w])-[\d(x√]/)
        }
      }
    }
  }, HEAVY)
})
