/**
 * Honors geometry Unit 3. Every seed grades its own answers, keeps the promised trap as a real
 * candidate, and leaves the answer out of anything she can read before she finishes.
 */
import { describe, expect, it } from 'vitest'
import { generateProblem, getModule } from '@/content'
import { ERROR_PATTERNS } from '@/engine'
import type { GeoFigureSpec } from '@/shared/types'
import type { ModuleId } from '@/shared/types'
import { readLine, sameLine } from './lines'
import { GEO_UNIT3_MISTAKE_IDS, containsAnswer, exampleShowsAnswer, gradeGeoStage, stageDisplay } from './grade'
import { PARALLEL_RULES, POLYGON_RULES } from './unit3Rules'
import type { GeometryAnswer } from './build'
import { lin } from './expr'
import { handConverse, handConverseX, handEquation, handParallelSolve, handPolygon, handRelation, handSides, handSlope, handTransversalPairs } from './unit3Make'

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1)
const HEAVY = 120_000

const TEMPLATES: { module: ModuleId; template: string; cards: typeof PARALLEL_RULES }[] = [
  { module: 'geoParallel', template: 'gl3.pairs', cards: PARALLEL_RULES },
  { module: 'geoParallel', template: 'gl3.solve', cards: PARALLEL_RULES },
  { module: 'geoParallel', template: 'gl3.converse', cards: PARALLEL_RULES },
  { module: 'geoParallel', template: 'gl3.slopes', cards: PARALLEL_RULES },
  { module: 'geoPolygonAngles', template: 'gpa.triangle', cards: POLYGON_RULES },
  { module: 'geoPolygonAngles', template: 'gpa.polygon', cards: POLYGON_RULES },
]

function answerOf(module: ModuleId, template: string, seed: number): GeometryAnswer {
  const p = generateProblem(module, template, seed)
  if (p.answer.type !== 'geometry') throw new Error(`${template}/${seed} is ${p.answer.type}`)
  return p.answer
}

function wedge(v: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }): number {
  const a1 = Math.atan2(a.y - v.y, a.x - v.x)
  const a2 = Math.atan2(b.y - v.y, b.x - v.x)
  let d = a2 - a1
  while (d <= -Math.PI) d += 2 * Math.PI
  while (d > Math.PI) d -= 2 * Math.PI
  return (Math.abs(d) * 180) / Math.PI
}

function point(fig: GeoFigureSpec, id: string): { x: number; y: number } {
  const p = fig.points.find((item) => item.id === id)
  if (!p) throw new Error(`missing ${id}`)
  return p
}

function convexPolygon(fig: GeoFigureSpec): number {
  const vs = fig.points.filter((p) => /^V\d+$/.test(p.id)).sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)))
  if (vs.length < 3) return vs.length
  let sign = 0
  for (let i = 0; i < vs.length; i++) {
    const a = vs[i]!
    const b = vs[(i + 1) % vs.length]!
    const c = vs[(i + 2) % vs.length]!
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)
    if (Math.abs(cross) < 1e-4) throw new Error('flat polygon')
    const s = Math.sign(cross)
    if (sign === 0) sign = s
    else if (s !== sign) throw new Error('not convex')
  }
  return vs.length
}

/** ∠3 = (2x + 10)° and ∠6 = (3x + 20)°, on one side between the lines. */
const SOLVE_SSI = { a: 3, b: 6, left: lin(2, 10), right: lin(3, 20), x: 30, ask: 3 }

describe('geometry unit 3 registration', () => {
  it('puts both modules after the Unit 2 modules', () => {
    const parallel = getModule('geoParallel')
    const polygons = getModule('geoPolygonAngles')
    expect(parallel.subject).toBe('Geometry')
    expect(polygons.subject).toBe('Geometry')
    expect(parallel.title).toBe('Parallel lines and transversals')
    expect(polygons.title).toBe('Angles of triangles and polygons')
    expect(parallel.order).toBe(13)
    expect(polygons.order).toBe(14)
    expect(parallel.order).toBeGreaterThan(getModule('geoProof').order)
    expect(parallel.templates.map((t) => t.id)).toEqual(['gl3.pairs', 'gl3.solve', 'gl3.converse', 'gl3.slopes'])
    expect(polygons.templates.map((t) => t.id)).toEqual(['gpa.triangle', 'gpa.polygon'])
    const sample = generateProblem('geoParallel', 'gl3.pairs', 1)
    expect(parallel.progress(sample, null, false)).toMatchObject({ stage: 0, total: 1 })
    expect(parallel.nextStep(sample, null, false)).toBeNull()
    expect(polygons.nextStep(sample, null, false)).toBeNull()
  })

  it('the first hand-worked problem of each template shows the trap named in the progress log', () => {
    const trap = (module: ModuleId, template: string) => answerOf(module, template, 1).trap
    expect(handTransversalPairs(4, 6).answer.trap).toBe('geo_alt_int_corr_swapped')
    expect(handParallelSolve(SOLVE_SSI).answer.trap).toBe('geo_same_side_congruent')
    expect(handConverse(4, 6, 70, 70).answer.trap).toBe('geo_congruent_as_same_side')
    expect(handSlope({ m: [2, 1], k: 3 }, 'perp').answer.trap).toBe('geo_perp_reciprocal_only')
    expect(trap('geoPolygonAngles', 'gpa.triangle')).toBe('geo_exterior_adjacent')
    expect(handPolygon(7, 'sum').answer.trap).toBe('geo_interior_sum_n180')
  })
})

describe.each(TEMPLATES)('$module/$template over 300 seeds', ({ module, template, cards }) => {
  const cardIds = new Set(cards.map((c) => c.id))

  it('is deterministic, validates its answers, and keeps the trap as a real candidate', () => {
    for (const seed of SEEDS) {
      const p = generateProblem(module, template, seed)
      expect(generateProblem(module, template, seed)).toEqual(p)
      expect(() => JSON.stringify(p)).not.toThrow()
      // The triangles are the one Unit 3 template whose numbers did not change.
      expect(p.id).toBe(`${module}/${template}@${template === 'gpa.triangle' ? 1 : 2}/${seed.toString(36)}`)
      expect(p.kind).toBe('geometry')
      expect(p.answer.type).toBe('geometry')
      if (p.answer.type !== 'geometry') throw new Error('not geometry')
      const a = p.answer
      expect(a.stages.length).toBeGreaterThan(0)
      for (const n of a.angles) expect(n > 0 && n < 180, `${p.id} angle ${n}`).toBe(true)
      for (const ang of a.figure.angles ?? []) {
        const got = wedge(point(a.figure, ang.vertex), point(a.figure, ang.from), point(a.figure, ang.to))
        expect(got > 0.5 && got < 179.5, `${p.id} drew ${got}`).toBe(true)
      }
      if (template === 'gpa.polygon') {
        // "How many sides?" draws one corner: the whole polygon could be counted.
        const n = convexPolygon(a.figure)
        if (a.prompt.includes('How many sides')) expect(n, `${p.id} draws a polygon she can count`).toBe(0)
        else expect(n >= 4 && n <= 36, `${p.id} has ${n} sides`).toBe(true)
      }
      const before = [a.prompt, a.figure.ariaLabel]
      for (const stage of a.stages) before.push(stage.hint, stage.nudge, stage.note ?? '')
      for (const ang of a.figure.angles ?? []) if (ang.label) before.push(ang.label)
      for (const line of a.figure.lines ?? []) if (line.label) before.push(line.label)
      const blob = before.join('\n')
      for (const stage of a.stages) {
        expect(cardIds.has(stage.ruleCard), stage.ruleCard).toBe(true)
        expect(gradeGeoStage(a, stage.id, stage.answerText).verdict, `${p.id} ${stage.id}`).toBe('correct')
        const display = stageDisplay(stage)
        expect(containsAnswer(blob, display), `${p.id} shows “${display}”`).toBe(false)
        expect(display).not.toBe('4')
        expect(display).not.toBe('-4')
        expect(display).not.toBe('x = 4')
        const garbage = stage.kind === 'choice' ? '' : stage.kind === 'line' ? 'banana' : '???'
        expect(gradeGeoStage(a, stage.id, garbage).verdict, `${p.id} garbage`).toBe('invalid')
      }
      const promised = a.stages.find((s) => s.id === a.trapStage)
      expect(promised?.traps.some((t) => t.id === a.trap && t.text === a.trapAnswer), `${p.id} ${a.trap}`).toBe(true)
      const trapGrade = gradeGeoStage(a, a.trapStage, a.trapAnswer)
      expect(trapGrade.verdict, `${p.id} ${a.trapAnswer}`).toBe('mistake')
      if (trapGrade.verdict === 'mistake') expect(trapGrade.mistake).toBe(a.trap)
    }
  }, HEAVY)
})

describe('geometry unit 3 trap coverage', () => {
  it('every new geo_ id is a real candidate on some seed, and vertical and horizontal lines appear', () => {
    const seen = new Set<string>()
    let vertical = 0
    let horizontal = 0
    for (const { module, template } of TEMPLATES) {
      for (const seed of SEEDS) {
        const a = answerOf(module, template, seed)
        for (const stage of a.stages) for (const trap of stage.traps) seen.add(trap.id)
        if (template === 'gl3.slopes') {
          if (/the line x = [−-]?\d+/.test(a.prompt)) vertical += 1
          if (/the line y = [−-]?\d+(?![\dx/])/.test(a.prompt)) horizontal += 1
        }
      }
    }
    for (const id of GEO_UNIT3_MISTAKE_IDS) expect(seen.has(id), id).toBe(true)
    for (const id of GEO_UNIT3_MISTAKE_IDS) {
      expect(ERROR_PATTERNS[id].lesson.length).toBeGreaterThan(0)
      expect(ERROR_PATTERNS[id].example).toContain('✗')
    }
    expect(vertical).toBeGreaterThan(0)
    expect(horizontal).toBeGreaterThan(0)
  }, HEAVY)

  it('rule cards and catalog examples use the reserved story, not a generated answer, over 2000 seeds', () => {
    const clashes: string[] = []
    for (const { module, template, cards } of TEMPLATES) {
      for (let seed = 1; seed <= 2000; seed++) {
        const a = answerOf(module, template, seed)
        for (const stage of a.stages) {
          const display = stageDisplay(stage)
          for (const trap of stage.traps) {
            const info = ERROR_PATTERNS[trap.id]
            const blob = `${info.title}\n${info.lesson}\n${info.example}`
            if (containsAnswer(blob, display) || exampleShowsAnswer(info.example, display)) {
              clashes.push(`${template}/${seed} ${display}: ${trap.id}`)
            }
          }
          for (const card of cards) {
            const blob = `${card.title}\n${card.body}\n${card.example ?? ''}`
            const result = (card.example ?? '').split(/=|→/).pop()?.trim() ?? ''
            if (containsAnswer(blob, display) || (result && exampleShowsAnswer(result, display))) {
              clashes.push(`${template}/${seed} ${display}: rule ${card.id}`)
            }
          }
        }
      }
    }
    expect(clashes.slice(0, 8)).toEqual([])
  }, HEAVY)
})

function text(a: GeometryAnswer, id: GeometryAnswer['stages'][number]['id']): string {
  const stage = a.stages.find((s) => s.id === id)
  if (!stage) throw new Error(`no ${id}`)
  return stage.answerText
}

/** The words on a choice part's buttons, sorted, since the order is shuffled by seed. */
function choiceTexts(a: GeometryAnswer, id: GeometryAnswer['stages'][number]['id']): string[] {
  const stage = a.stages.find((s) => s.id === id)
  if (!stage) throw new Error(`no ${id}`)
  return (stage.choices ?? []).map((c) => c.text).sort()
}

function trapText(a: GeometryAnswer, id: string): string {
  for (const stage of a.stages) {
    const hit = stage.traps.find((t) => t.id === id)
    if (hit) return hit.text
  }
  throw new Error(`no trap ${id}`)
}

describe('hand-worked unit 3', () => {
  it('pairs: angles 4 and 6 are alternate interior, and corresponding is the trap', () => {
    const a = handTransversalPairs(4, 6).answer
    expect(a.prompt).toContain('∠4')
    expect(a.prompt).toContain('∠6')
    expect(text(a, 'a')).toBe('alt-int')
    expect(a.trap).toBe('geo_alt_int_corr_swapped')
    expect(a.trapAnswer).toBe('corr')
    expect(gradeGeoStage(a, 'a', 'corr')).toMatchObject({ verdict: 'mistake', mistake: 'geo_alt_int_corr_swapped' })
    expect(gradeGeoStage(a, 'a', 'alt-int').verdict).toBe('correct')
  })

  it('pairs: angles 1 and 7 are alternate exterior', () => {
    const a = handTransversalPairs(1, 7).answer
    expect(text(a, 'a')).toBe('alt-ext')
    expect(trapText(a, 'geo_alt_ext_corr_swapped')).toBe('corr')
    expect(gradeGeoStage(a, 'a', 'corr')).toMatchObject({ verdict: 'mistake', mistake: 'geo_alt_ext_corr_swapped' })
  })

  it('pairs: angles 2 and 6 are corresponding, and alternate interior is the trap', () => {
    const a = handTransversalPairs(2, 6).answer
    expect(text(a, 'a')).toBe('corr')
    expect(trapText(a, 'geo_alt_int_corr_swapped')).toBe('alt-int')
    expect(gradeGeoStage(a, 'a', 'alt-int')).toMatchObject({ verdict: 'mistake', mistake: 'geo_alt_int_corr_swapped' })
  })

  it('solve: same-side (2x + 10) and (3x + 20) give x = 30, not x = -10', () => {
    const a = handParallelSolve(SOLVE_SSI).answer
    // (2x + 10) + (3x + 20) = 180 → 5x + 30 = 180 → x = 30. m∠3 = 70. Setting them equal gives x = -10.
    expect(a.prompt).toContain('∠3 = (2x + 10)°')
    expect(a.prompt).toContain('∠6 = (3x + 20)°')
    expect(text(a, 'x')).toBe('30')
    expect(text(a, 'result')).toBe('70')
    expect(a.angles).toEqual([70, 110])
    expect(trapText(a, 'geo_same_side_congruent')).toBe('-10')
    expect(gradeGeoStage(a, 'x', '-10')).toMatchObject({ verdict: 'mistake', mistake: 'geo_same_side_congruent' })
    expect(gradeGeoStage(a, 'x', '−10')).toMatchObject({ verdict: 'mistake', mistake: 'geo_same_side_congruent' })
    expect(gradeGeoStage(a, 'x', 'x = 30').verdict).toBe('correct')
    expect(gradeGeoStage(a, 'x', '30°').verdict).toBe('invalid')
    expect(gradeGeoStage(a, 'result', 'm∠3 = 70').verdict).toBe('correct')
    expect(gradeGeoStage(a, 'result', '70°').verdict).toBe('correct')
  })

  it('solve: alternate interior (4x + 6) and (6x − 14) give x = 10, not 94/5', () => {
    const a = handParallelSolve({ a: 4, b: 6, left: lin(4, 6), right: lin(6, -14), x: 10, ask: 4 }).answer
    // 4x + 6 = 6x − 14 → x = 10. m∠4 = 46. Adding them to 180 gives 10x − 8 = 180 → x = 94/5.
    expect(a.prompt).toContain('∠4 = (4x + 6)°')
    expect(a.prompt).toContain('∠6 = (6x − 14)°')
    expect(text(a, 'x')).toBe('10')
    expect(text(a, 'result')).toBe('46')
    expect(trapText(a, 'geo_congruent_as_same_side')).toBe('94/5')
    expect(gradeGeoStage(a, 'x', '94/5')).toMatchObject({ verdict: 'mistake', mistake: 'geo_congruent_as_same_side' })
  })

  it('converse: angles 4 and 6 both 70, so the lines are parallel, and the pair is alternate interior', () => {
    const a = handConverse(4, 6, 70, 70).answer
    expect(a.prompt).toBe('∠4 = 70° and ∠6 = 70°. Are lines m and n parallel? Name the angle pair that decides it.')
    expect(a.stages.map((s) => s.label)).toEqual(['Parallel?', 'The angle pair'])
    expect(choiceTexts(a, 'a')).toEqual(['Can’t tell from these angles', 'No', 'Yes'])
    expect(choiceTexts(a, 'b')).toEqual(['Alternate exterior angles', 'Alternate interior angles', 'Corresponding angles', 'None: these two angles do not decide it', 'Same-side interior angles'])
    expect(text(a, 'a')).toBe('yes')
    expect(text(a, 'b')).toBe('alt-int')
    // Adding a matching pair to 180 gives 70 + 70 ≠ 180, so that slip answers No.
    expect(a.trap).toBe('geo_congruent_as_same_side')
    expect(a.trapStage).toBe('a')
    expect(a.trapAnswer).toBe('no')
    expect(gradeGeoStage(a, 'a', 'no')).toMatchObject({ verdict: 'mistake', mistake: 'geo_congruent_as_same_side' })
    expect(gradeGeoStage(a, 'a', 'cant').verdict).toBe('wrong')
    expect(gradeGeoStage(a, 'b', 'corr')).toMatchObject({ verdict: 'mistake', mistake: 'geo_alt_int_corr_swapped' })
    expect(gradeGeoStage(a, 'b', 'none').verdict).toBe('wrong')
  })

  it('converse: vertical angles 1 and 3 both 70 cannot tell, so Yes and No are both the slip', () => {
    const a = handConverse(1, 3, 70, 70).answer
    expect(a.prompt).toBe('∠1 = 70° and ∠3 = 70°. Are lines m and n parallel? Name the angle pair that decides it.')
    expect(text(a, 'a')).toBe('cant')
    expect(text(a, 'b')).toBe('none')
    expect(stageDisplay(a.stages[0]!)).toBe('Can’t tell from these angles')
    expect(stageDisplay(a.stages[1]!)).toBe('None: these two angles do not decide it')
    expect(gradeGeoStage(a, 'a', 'cant').verdict).toBe('correct')
    expect(gradeGeoStage(a, 'a', 'yes')).toMatchObject({ verdict: 'mistake', mistake: 'geo_parallel_only_when_not' })
    expect(gradeGeoStage(a, 'a', 'no')).toMatchObject({ verdict: 'mistake', mistake: 'geo_parallel_only_when_not' })
    expect(gradeGeoStage(a, 'b', 'corr')).toMatchObject({ verdict: 'mistake', mistake: 'geo_parallel_only_when_not' })
    expect(gradeGeoStage(a, 'b', 'alt-int').verdict).toBe('wrong')
    // The lesson teaches that these angles cannot tell, not that the lines meet.
    const lesson = ERROR_PATTERNS.geo_parallel_only_when_not
    expect(lesson.lesson).toContain('cannot show that the lines are parallel')
    expect(lesson.lesson).toContain('cannot show that the lines meet')
    expect(lesson.example).toMatch(/✗ → .*cannot tell/)
    // Drawn the way a textbook asks it: the lines look parallel (∠3 and ∠7 drawn equal), with no arrow marks.
    const fig = a.figure
    const drawn = (n: string) => {
      const ang = fig.angles!.find((item) => item.label === n)!
      return wedge(point(fig, ang.vertex), point(fig, ang.from), point(fig, ang.to))
    }
    expect(Math.abs(drawn('3') - drawn('7'))).toBeLessThan(0.8)
    expect(fig.lines?.some((l) => l.arrows)).toBe(false)
  })

  it('converse: alternate interior 64° and 79° do not fit, so the answer is No and the pair is still named', () => {
    const a = handConverse(4, 6, 64, 79).answer
    expect(a.prompt).toBe('∠4 = 64° and ∠6 = 79°. Are lines m and n parallel? Name the angle pair that decides it.')
    expect(text(a, 'a')).toBe('no')
    expect(text(a, 'b')).toBe('alt-int')
    // 64 + 79 ≠ 180 and 64 ≠ 79: no named slip lands on Yes or on can't tell, so those are plain wrong.
    expect(gradeGeoStage(a, 'a', 'yes').verdict).toBe('wrong')
    expect(gradeGeoStage(a, 'a', 'cant').verdict).toBe('wrong')
    expect(gradeGeoStage(a, 'b', 'corr')).toMatchObject({ verdict: 'mistake', mistake: 'geo_alt_int_corr_swapped' })
    expect(gradeGeoStage(a, 'b', 'none').verdict).toBe('wrong')
  })

  it('converse: same-side interior 52° and 128° are parallel; treating them as a matching pair says No', () => {
    const a = handConverse(3, 6, 52, 128).answer
    expect(a.prompt).toBe('∠3 = 52° and ∠6 = 128°. Are lines m and n parallel? Name the angle pair that decides it.')
    expect(text(a, 'a')).toBe('yes')
    expect(text(a, 'b')).toBe('ssi')
    expect(gradeGeoStage(a, 'a', 'no')).toMatchObject({ verdict: 'mistake', mistake: 'geo_same_side_congruent' })
    expect(gradeGeoStage(a, 'b', 'corr')).toMatchObject({ verdict: 'mistake', mistake: 'geo_same_side_congruent' })
  })

  it('converse: same-side interior 64° and 64° are not parallel; treating them as a matching pair says Yes', () => {
    const a = handConverse(3, 6, 64, 64).answer
    expect(a.prompt).toBe('∠3 = 64° and ∠6 = 64°. Are lines m and n parallel? Name the angle pair that decides it.')
    expect(text(a, 'a')).toBe('no')
    expect(text(a, 'b')).toBe('ssi')
    expect(gradeGeoStage(a, 'a', 'yes')).toMatchObject({ verdict: 'mistake', mistake: 'geo_same_side_congruent' })
    expect(gradeGeoStage(a, 'a', 'cant').verdict).toBe('wrong')
  })

  it('converse: find x so angles 3 and 6 are same-side interior', () => {
    const a = handConverseX(SOLVE_SSI).answer
    // Same expressions as the solve: (2x + 10) + (3x + 20) = 180 → x = 30. Setting them equal gives x = -10.
    expect(a.prompt).toContain('Find x so that lines m and n are parallel')
    expect(text(a, 'x')).toBe('30')
    expect(text(a, 'result')).toBe('ssi')
    expect(trapText(a, 'geo_same_side_congruent')).toBe('-10')
    expect(a.stages[1]!.kind).toBe('choice')
    expect(gradeGeoStage(a, 'x', '-10')).toMatchObject({ verdict: 'mistake', mistake: 'geo_same_side_congruent' })
    expect(gradeGeoStage(a, 'result', 'corr')).toMatchObject({ verdict: 'mistake', mistake: 'geo_same_side_congruent' })
  })

  it('slopes: a line perpendicular to y = 2x + 3 has slope -1/2, not 1/2', () => {
    const a = handSlope({ m: [2, 1], k: 3 }, 'perp').answer
    expect(a.prompt).toContain('perpendicular')
    expect(a.prompt).toContain('y = 2x + 3')
    expect(text(a, 'result')).toBe('-1/2')
    expect(trapText(a, 'geo_perp_reciprocal_only')).toBe('1/2')
    expect(gradeGeoStage(a, 'result', '1/2')).toMatchObject({ verdict: 'mistake', mistake: 'geo_perp_reciprocal_only' })
    expect(gradeGeoStage(a, 'result', '−1/2').verdict).toBe('correct')
    expect(gradeGeoStage(a, 'result', 'undefined').verdict).toBe('invalid')
  })

  it('slopes: the parallel through (1, 4) is y = 2x + 2, not the original line', () => {
    const a = handEquation({ m: [2, 1], k: 3 }, [1, 4], 'parallel').answer
    expect(a.prompt).toContain('through (1, 4)')
    expect(a.prompt).toContain('parallel')
    expect(text(a, 'result')).toBe('y = 2x + 2')
    const right = readLine(text(a, 'result'))
    const kept = readLine(trapText(a, 'geo_parallel_kept_intercept'))
    const equiv = readLine('y - 4 = 2(x - 1)')
    const original = readLine('y = 2x + 3')
    if (!right.ok || !kept.ok || !equiv.ok || !original.ok) throw new Error('line')
    expect(sameLine(right.line, equiv.line)).toBe(true)
    expect(sameLine(kept.line, original.line)).toBe(true)
    expect(gradeGeoStage(a, 'result', 'y - 4 = 2(x - 1)').verdict).toBe('correct')
    expect(gradeGeoStage(a, 'result', 'y − 4 = 2(x − 1)').verdict).toBe('correct')
    expect(gradeGeoStage(a, 'result', '2x - y = -2').verdict).toBe('correct')
    expect(gradeGeoStage(a, 'result', 'y = 2x + 3')).toMatchObject({ verdict: 'mistake', mistake: 'geo_parallel_kept_intercept' })
  })

  it('slopes: perpendicular to y = 3x − 1 is -1/3, not -3', () => {
    const a = handSlope({ m: [3, 1], k: -1 }, 'perp').answer
    expect(text(a, 'result')).toBe('-1/3')
    expect(trapText(a, 'geo_perp_sign_only')).toBe('-3')
    expect(gradeGeoStage(a, 'result', '-3')).toMatchObject({ verdict: 'mistake', mistake: 'geo_perp_sign_only' })
    expect(gradeGeoStage(a, 'result', '−3')).toMatchObject({ verdict: 'mistake', mistake: 'geo_perp_sign_only' })
  })

  it('slopes: y = 2x + 1 and y = 2x − 4 are parallel, not perpendicular', () => {
    const a = handRelation({ m: [2, 1], k: 1 }, { m: [2, 1], k: -4 }).answer
    expect(text(a, 'a')).toBe('par')
    expect(a.trapAnswer).toBe('perp')
    expect(gradeGeoStage(a, 'a', 'perp')).toMatchObject({ verdict: 'mistake', mistake: 'geo_lines_relation_swapped' })
    expect(gradeGeoStage(a, 'a', 'neither').verdict).toBe('wrong')
  })

  it('slopes: a line parallel to x = 2 has undefined slope, not 0', () => {
    const a = handSlope({ x: 2 }, 'parallel').answer
    expect(a.prompt).toContain('x = 2')
    expect(text(a, 'result')).toBe('undefined')
    expect(a.stages[0]!.allowUndefined).toBe(true)
    expect(trapText(a, 'geo_vertical_as_zero')).toBe('0')
    expect(gradeGeoStage(a, 'result', '0')).toMatchObject({ verdict: 'mistake', mistake: 'geo_vertical_as_zero' })
    expect(gradeGeoStage(a, 'result', 'Undefined').verdict).toBe('correct')
  })

  it('triangle: exterior (6x − 5) equals (3x + 2) + (2x + 1) only at x = 8, not 182/11', () => {
    const a = answerOf('geoPolygonAngles', 'gpa.triangle', 1)
    // 3x + 2 + 2x + 1 = 5x + 3. Set equal to 6x − 5 → x = 8. Exterior = 43.
    // The angle beside it: 6x − 5 = 180 − (5x + 3) → x = 182/11.
    expect(a.prompt).toContain('(3x + 2)°')
    expect(a.prompt).toContain('(2x + 1)°')
    expect(a.prompt).toContain('(6x − 5)°')
    expect(text(a, 'x')).toBe('8')
    expect(text(a, 'result')).toBe('43')
    expect(a.angles).toEqual([26, 17, 137, 43])
    expect(trapText(a, 'geo_exterior_adjacent')).toBe('182/11')
    expect(gradeGeoStage(a, 'x', '182/11')).toMatchObject({ verdict: 'mistake', mistake: 'geo_exterior_adjacent' })
    expect(gradeGeoStage(a, 'result', '43°').verdict).toBe('correct')
    expect(a.figure.points.some((p) => p.id === 'D')).toBe(true)
  })

  it('triangle: 2x, 3x, and 4x sum to 180, so x = 20 and m∠B = 60, not x = 60', () => {
    const a = answerOf('geoPolygonAngles', 'gpa.triangle', 2)
    // 9x = 180 → x = 20. m∠B = 60. Using three straight angles gives 9x = 540 → x = 60.
    expect(a.prompt).toContain('m∠A = (2x)°')
    expect(a.prompt).toContain('m∠B = (3x)°')
    expect(a.prompt).toContain('m∠C = (4x)°')
    expect(text(a, 'x')).toBe('20')
    expect(text(a, 'result')).toBe('60')
    expect(a.angles).toEqual([40, 60, 80])
    expect(trapText(a, 'geo_interior_sum_n180')).toBe('60')
    expect(gradeGeoStage(a, 'x', '60')).toMatchObject({ verdict: 'mistake', mistake: 'geo_interior_sum_n180' })
    expect(gradeGeoStage(a, 'result', 'm∠B = 60').verdict).toBe('correct')
    expect(a.figure.points.some((p) => p.id === 'D')).toBe(false)
  })

  it('polygon: a convex heptagon sums to 900, not 1260', () => {
    const a = handPolygon(7, 'sum').answer
    expect(a.prompt).toContain('convex 7-gon')
    expect(text(a, 'result')).toBe('900')
    expect(trapText(a, 'geo_interior_sum_n180')).toBe('1260')
    expect(gradeGeoStage(a, 'result', '1260')).toMatchObject({ verdict: 'mistake', mistake: 'geo_interior_sum_n180' })
    expect(gradeGeoStage(a, 'result', '900°').verdict).toBe('correct')
  })

  it('polygon: each interior angle of a regular octagon is 135, not 1080', () => {
    const a = handPolygon(8, 'each-int').answer
    // (8 − 2) × 180 = 1080, and 1080 / 8 = 135.
    expect(a.prompt).toContain('regular octagon')
    expect(text(a, 'result')).toBe('135')
    expect(trapText(a, 'geo_interior_not_divided')).toBe('1080')
    expect(gradeGeoStage(a, 'result', '1080')).toMatchObject({ verdict: 'mistake', mistake: 'geo_interior_not_divided' })
  })

  it('polygon: each exterior angle of a regular hexagon is 60, not 30', () => {
    const a = handPolygon(6, 'each-ext').answer
    // 360 / 6 = 60. A straight angle shared out is 180 / 6 = 30.
    expect(a.prompt).toContain('regular hexagon')
    expect(text(a, 'result')).toBe('60')
    expect(trapText(a, 'geo_exterior_180_over_n')).toBe('30')
    expect(gradeGeoStage(a, 'result', '30')).toMatchObject({ verdict: 'mistake', mistake: 'geo_exterior_180_over_n' })
  })

  it('polygon: an interior angle of 120° means 6 sides, not 3', () => {
    const a = handSides('int', 120).answer
    // Exterior angle 60°, and 360 / 60 = 6. 360 / 120 = 3.
    expect(a.prompt).toContain('120°')
    expect(text(a, 'result')).toBe('6')
    expect(a.stages[0]!.unit).toBeUndefined()
    expect(trapText(a, 'geo_sides_from_interior_360')).toBe('3')
    expect(gradeGeoStage(a, 'result', '3')).toMatchObject({ verdict: 'mistake', mistake: 'geo_sides_from_interior_360' })
    expect(gradeGeoStage(a, 'result', '6°').verdict).toBe('invalid')
    expect(convexPolygon(a.figure)).toBe(0)
    expect(a.figure.ariaLabel).toMatch(/^One corner of a regular polygon\. .*120 degrees/)
  })

  it('polygon: the exterior angles of a convex decagon sum to 360, not 1440', () => {
    const a = handPolygon(10, 'ext-sum').answer
    // (10 − 2) × 180 = 1440 is the interior sum. The exterior sum is 360.
    expect(a.prompt).toContain('convex decagon')
    expect(text(a, 'result')).toBe('360')
    expect(trapText(a, 'geo_exterior_sum_as_interior')).toBe('1440')
    expect(gradeGeoStage(a, 'result', '1440')).toMatchObject({ verdict: 'mistake', mistake: 'geo_exterior_sum_as_interior' })
  })
})

/** The pair two numbered angles make, from where the figure draws them: each line's rays are L (left) and R (right). */
function pairOf(fig: GeoFigureSpec, a: number, b: number): 'corr' | 'alt-int' | 'alt-ext' | 'ssi' | 'vert' | 'linear' | 'none' {
  const at = (n: number) => {
    const ang = fig.angles!.find((item) => item.label === String(n))!
    const ends = [ang.from, ang.to]
    const low = ang.vertex === 'Q'
    // Above its own line, an upper angle reaches U and a lower one reaches back up to P.
    return { low, up: ends.includes(low ? 'P' : 'U'), left: ends.some((id) => id.startsWith('L')) }
  }
  const A = at(a)
  const B = at(b)
  if (A.low === B.low) return A.up !== B.up && A.left !== B.left ? 'vert' : 'linear'
  if (A.up === B.up && A.left === B.left) return 'corr'
  // Between the two lines: below the upper line, or above the lower line.
  const inside = (p: typeof A) => (p.low ? p.up : !p.up)
  if (inside(A) && inside(B)) return A.left === B.left ? 'ssi' : 'alt-int'
  if (!inside(A) && !inside(B) && A.left !== B.left) return 'alt-ext'
  return 'none'
}

const NUMERIC = /^∠(\d) = (\d+)° and ∠(\d) = (\d+)°\. Are lines [a-z] and [a-z] parallel\? Name the angle pair that decides it\.$/

describe('numeric converse: yes, no, or can’t tell', () => {
  it('over 2000 seeds, vertical angles, a linear pair, or an unrelated pair never answers Yes or No', () => {
    const seen = { yes: 0, no: 0, vert: 0, linear: 0, unrelated: 0, flatLook: 0, tiltLook: 0 }
    for (let seed = 1; seed <= 2000; seed++) {
      const a = answerOf('geoParallel', 'gl3.converse', seed)
      const m = NUMERIC.exec(a.prompt)
      if (!m) {
        expect(a.prompt, `gl3.converse/${seed}`).toMatch(/Find x so that lines [a-z] and [a-z] are parallel, and name the fact that decides it\.$/)
        continue
      }
      const where = `gl3.converse/${seed}: ${a.prompt}`
      const [i, left, j, right] = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])]
      const rel = pairOf(a.figure, i, j)
      const verdict = text(a, 'a')
      const pair = text(a, 'b')
      if (rel === 'vert' || rel === 'linear' || rel === 'none') {
        expect(verdict, where).toBe('cant')
        expect(pair, where).toBe('none')
        expect(stageDisplay(a.stages[0]!), where).toBe('Can’t tell from these angles')
        // Only a measure that can exist: vertical angles match, a linear pair adds to 180.
        if (rel === 'vert') expect(left, where).toBe(right)
        if (rel === 'linear') expect(left + right, where).toBe(180)
        // Deciding either way is the named slip, and its witness says the pair fits whatever the lines do.
        for (const pick of ['yes', 'no']) {
          const g = gradeGeoStage(a, 'a', pick)
          expect(g, `${where} ${pick}`).toMatchObject({ verdict: 'mistake', mistake: 'geo_parallel_only_when_not' })
          if (g.verdict === 'mistake') expect(g.witness, where).toMatch(/whether or not the lines are parallel/)
        }
        if (rel === 'none') seen.unrelated += 1
        else seen[rel] += 1
        const fig = a.figure
        // The lower-right angles of the two crossings correspond, whatever they are numbered.
        const upper = wedge(point(fig, 'P'), point(fig, 'R1'), point(fig, 'Q'))
        const lower = wedge(point(fig, 'Q'), point(fig, 'R2'), point(fig, 'D'))
        if (Math.abs(upper - lower) < 0.8) seen.flatLook += 1
        else seen.tiltLook += 1
        continue
      }
      // A deciding pair settles it either way, and the pair is named both times.
      const fit = rel === 'ssi' ? left + right === 180 : left === right
      expect(verdict, where).toBe(fit ? 'yes' : 'no')
      expect(pair, where).toBe(rel)
      seen[fit ? 'yes' : 'no'] += 1
    }
    expect(seen.yes, JSON.stringify(seen)).toBeGreaterThan(100)
    expect(seen.no, JSON.stringify(seen)).toBeGreaterThan(100)
    expect(seen.vert, JSON.stringify(seen)).toBeGreaterThan(100)
    expect(seen.linear, JSON.stringify(seen)).toBeGreaterThan(50)
    // Any other pair with one angle at each crossing decides the lines in two steps (∠1 = ∠3, then ∠3 and
    // ∠6 are same-side interior), so "can't tell" would be wrong for it: the template never asks one.
    expect(seen.unrelated, JSON.stringify(seen)).toBe(0)
    // A can't-tell picture is drawn both ways, so the look of the lines never answers for her.
    expect(seen.flatLook, JSON.stringify(seen)).toBeGreaterThan(50)
    expect(seen.tiltLook, JSON.stringify(seen)).toBeGreaterThan(50)
  }, HEAVY)

  it('the algebraic converse keeps its wording and its facts', () => {
    const a = handConverseX(SOLVE_SSI).answer
    expect(a.stages.map((s) => s.label)).toEqual(['x', 'The fact'])
    expect(choiceTexts(a, 'result')).toEqual([
      'Alternate exterior angles match',
      'Alternate interior angles match',
      'Corresponding angles match',
      'None of these facts',
      'Same-side interior angles add to a straight angle',
    ])
  })
})

/** A fraction written right against x or a parenthesis reads as 2 over 5x. */
const BARE_FRACTION = /\d\/\d+\s*[xy(]/

describe('slopes: a fractional slope is always in parentheses', () => {
  it('every fractional slope she reads is parenthesized, over 2000 seeds', () => {
    let prompts = 0
    let answers = 0
    for (let seed = 1; seed <= 2000; seed++) {
      const a = answerOf('geoParallel', 'gl3.slopes', seed)
      const where = `gl3.slopes/${seed}`
      const stage = a.stages[0]!
      const graded = gradeGeoStage(a, stage.id, stage.answerText)
      const said = graded.verdict === 'correct' ? graded.message : ''
      const shown = [a.prompt, a.figure.ariaLabel, a.expectedDisplay, ...a.reveal, said]
      for (const s of a.stages) {
        shown.push(s.hint, s.nudge, s.note ?? '', s.answerText, ...s.reveal)
        for (const t of s.traps) shown.push(t.text, t.witness)
        for (const c of s.choices ?? []) shown.push(c.text)
      }
      for (const line of shown) expect(line, `${where}: ${line}`).not.toMatch(BARE_FRACTION)
      // Prompts keep the Unicode minus; answers and traps keep the ASCII hyphen she types.
      expect(a.prompt, where).not.toMatch(/-\(\d/)
      if (stage.kind === 'line') {
        for (const t of [stage.answerText, ...stage.traps.map((x) => x.text)]) expect(t, where).not.toContain('−')
        if (/\(\d+\/\d+\)x/.test(stage.answerText)) answers += 1
      }
      if (/\(\d+\/\d+\)x/.test(a.prompt)) prompts += 1
    }
    expect(prompts).toBeGreaterThan(100)
    expect(answers).toBeGreaterThan(50)
  }, HEAVY)

  it('an equation reads the parenthesized answer back from any spelling', () => {
    const a = handEquation({ m: [5, 1], k: 1 }, [3, 4], 'perp').answer
    expect(text(a, 'result')).toBe('y = -(1/5)x + 23/5')
    expect(gradeGeoStage(a, 'result', 'y = -1/5x + 23/5')).toMatchObject({ verdict: 'correct', message: 'Correct: y = -(1/5)x + 23/5.' })
    expect(trapText(a, 'geo_perp_reciprocal_only')).toBe('y = (1/5)x + 17/5')
    expect(gradeGeoStage(a, 'result', 'y = 1/5x + 17/5')).toMatchObject({ verdict: 'mistake', mistake: 'geo_perp_reciprocal_only' })
    expect(gradeGeoStage(a, 'result', 'y = (1/5)x + 17/5')).toMatchObject({ verdict: 'mistake', mistake: 'geo_perp_reciprocal_only' })
  })

  it('a prompt shows the slope as (2/5)x and −(5/2)x', () => {
    const a = handRelation({ m: [2, 5], k: 8 }, { m: [-5, 2], k: 11 }).answer
    expect(a.prompt).toBe('The line y = (2/5)x + 8 and the line y = −(5/2)x + 11 are drawn. Are the lines parallel, perpendicular, or neither?')
    expect(a.figure.ariaLabel).toBe('A coordinate grid showing y = (2/5)x + 8 and y = −(5/2)x + 11.')
  })
})

describe('unit 3 figures, drawn the textbook way', () => {
  it('the eight numbered angles have no arcs, and the two lines and t carry the names the prompt uses, over 300 seeds', () => {
    const pairs = new Set<string>()
    const orders = new Set<string>()
    for (const template of ['gl3.pairs', 'gl3.solve', 'gl3.converse']) {
      for (const seed of SEEDS) {
        const a = answerOf('geoParallel', template, seed)
        const where = `${template}/${seed}`
        const angles = a.figure.angles ?? []
        expect(angles.map((ang) => ang.label), where).toEqual(['1', '2', '3', '4', '5', '6', '7', '8'])
        for (const ang of angles) expect(ang.arc, where).toBe(false)
        const [upper, lower, transversal] = (a.figure.lines ?? []).map((line) => line.label)
        pairs.add(`${upper}${lower}`)
        orders.add(angles.map((ang) => `${ang.vertex}${ang.from}${ang.to}`).join())
        expect(transversal, where).toBe('t')
        expect(a.prompt, where).toMatch(new RegExp(`lines ${upper} and ${lower} `, 'i'))
        expect(a.figure.ariaLabel, where).toMatch(new RegExp(`^Line ${upper} \\(the upper line\\) and line ${lower} \\(the lower line\\) are .*transversal t\\.`))
      }
    }
    expect([...pairs].sort()).toEqual(['mn', 'pq', 'rs'])
    expect(orders.size).toBe(4)
    // The slope figures name lines by their equations, and the triangle and polygon angles keep their arcs.
    for (const seed of SEEDS.slice(0, 60)) {
      for (const line of answerOf('geoParallel', 'gl3.slopes', seed).figure.lines ?? []) expect(line.label).toBeUndefined()
      for (const ang of answerOf('geoPolygonAngles', 'gpa.triangle', seed).figure.angles ?? []) expect(ang.arc).toBeUndefined()
      for (const ang of answerOf('geoPolygonAngles', 'gpa.polygon', seed).figure.angles ?? []) expect(ang.arc).toBeUndefined()
    }
  }, HEAVY)
})
