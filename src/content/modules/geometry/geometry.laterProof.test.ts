/**
 * The later two-column proofs, 300 seeds a template: the same seed gives the same problem, every slip is graded as its
 * own mistake, nothing on screen gives a part away, the figure reads cleanly at phone width and marks only what is
 * given, and the draws are varied and evenly shared.
 */
import { describe, expect, it } from 'vitest'
import { geoFigureLayout, type GeoLabelBox, type Stroke } from '@/components/GeoFigure'
import { SPECIES } from '@/components/monsters/species'
import { generateProblem, getModule } from '@/content'
import type { GeometryAnswer } from '@/content/types'
import { ERROR_PATTERNS } from '@/engine'
import type { ErrorPatternId, GeoFigureSpec, ModuleId } from '@/shared/types'
import { GEO_LATER_PROOF_MISTAKE_IDS, containsAnswer, gradeGeoStage, stageDisplay, type GeoMistakeId } from './grade'
import { QUAD_PROOF_RULES, SIMILAR_PROOF_RULES } from './laterProofRules'
import { factKey } from './laterProof'
import { REASONS, reasonsInGroup, reasonLabel } from './reasons'
import { GEO_RULE_FOR } from './rules'

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1)
const HEAVY = 240_000

const TEMPLATES: { moduleId: ModuleId; id: string; skeletons: number; promises: ErrorPatternId[] }[] = [
  {
    moduleId: 'geoQuadProofs',
    id: 'gpf.triangles',
    skeletons: 6,
    promises: ['geo_pf_theorem_for_converse', 'geo_pf_converse_for_theorem', 'geo_vertices_out_of_order', 'geo_shared_side_missed', 'geo_cpctc_too_soon', 'geo_hl_no_right'],
  },
  {
    moduleId: 'geoQuadProofs',
    id: 'gpf.quads',
    skeletons: 6,
    promises: ['geo_pf_property_for_test', 'geo_pf_test_for_property', 'geo_pf_theorem_for_converse', 'geo_pf_converse_for_theorem', 'geo_diagonals_assumed_congruent'],
  },
  {
    moduleId: 'geoSimilarProofs',
    id: 'gpf.similar',
    skeletons: 5,
    promises: ['geo_pf_congruent_for_similar', 'geo_pf_similar_too_soon', 'geo_pf_cross_skipped', 'geo_pf_converse_for_theorem', 'geo_pf_theorem_for_converse'],
  },
]

function problem(moduleId: ModuleId, template: string, seed: number) {
  const p = generateProblem(moduleId, template, seed)
  if (p.answer.type !== 'geometry') throw new Error('not geometry')
  return { p, a: p.answer as GeometryAnswer }
}

function crosses([x1, y1, x2, y2]: Stroke, box: { l: number; t: number; r: number; b: number }): boolean {
  let lo = 0
  let hi = 1
  for (const [p, q] of [
    [x1 - x2, x1 - box.l],
    [x2 - x1, box.r - x1],
    [y1 - y2, y1 - box.t],
    [y2 - y1, box.b - y1],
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
  const { width, height, strokes, dots, labels } = geoFigureLayout(spec)
  const out: string[] = []
  labels.forEach((label, i) => {
    if (label.l < 0 || label.t < 0 || label.r > width || label.b > height) out.push(`${label.text} leaves the figure`)
    if (strokes.some((s) => crosses(s, label))) out.push(`${label.text} sits on a line`)
    if (labels.slice(i + 1).some((other) => !apart(label, other))) out.push(`${label.text} covers a letter`)
  })
  const middle = dots.map((d) => ({ x: (d.l + d.r) / 2, y: (d.t + d.b) / 2 }))
  middle.forEach((p, i) => {
    if (middle.slice(i + 1).some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 30)) out.push('two points are close together')
  })
  return out
}

/** Every mark in the figure, as the fact it states, in the wording of the Given list. */
function markedFacts(f: GeoFigureSpec): string[] {
  const out: string[] = []
  const groups = <T>(items: T[], n: (item: T) => number | undefined) => {
    const by = new Map<number, T[]>()
    for (const item of items) if (n(item)) by.set(n(item)!, [...(by.get(n(item)!) ?? []), item])
    return [...by.values()]
  }
  for (const group of groups(f.segments ?? [], (s) => s.ticks)) {
    expect(group).toHaveLength(2)
    out.push(factKey(`${group[0]!.from}${group[0]!.to} ≅ ${group[1]!.from}${group[1]!.to}`))
  }
  const name = (a: { from: string; vertex: string; to: string }) => `${a.from}${a.vertex}${a.to}`
  for (const group of groups(f.angles ?? [], (a) => (a.right ? undefined : a.marks))) {
    expect(group).toHaveLength(2)
    out.push(factKey(`∠${name(group[0]!)} ≅ ∠${name(group[1]!)}`))
  }
  for (const group of groups(f.lines ?? [], (l) => l.arrows)) {
    expect(group).toHaveLength(2)
    out.push(factKey(`${group[0]!.through.join('')} ∥ ${group[1]!.through.join('')}`))
  }
  return out
}

function badEnglish(text: string): string[] {
  const out: string[] = []
  if (/\[object|undefined|NaN|[{}]| {2}|\.\.| [.,]/.test(text)) out.push(`broken text: ${text}`)
  for (const s of text.split(/(?<=[.?!])\s+/).filter(Boolean)) if (!/^[A-Z“∠△]/.test(s) || !/[.?!]$/.test(s)) out.push(`not a sentence: ${s}`)
  return out
}

describe('later proofs: registration', () => {
  it('adds the two modules at the end of Units 5 and 6', () => {
    const quads = getModule('geoQuadProofs')
    expect([quads.title, quads.order]).toEqual(['Longer proofs and quadrilaterals', 20.5])
    expect(quads.templates.map((t) => t.id)).toEqual(['gpf.triangles', 'gpf.quads'])
    expect(quads.ruleCards).toBe(QUAD_PROOF_RULES)
    const similar = getModule('geoSimilarProofs')
    expect([similar.title, similar.order]).toEqual(['Proofs with similar triangles', 23.5])
    expect(similar.templates.map((t) => t.id)).toEqual(['gpf.similar'])
    expect(similar.ruleCards).toBe(SIMILAR_PROOF_RULES)
    for (const cards of [QUAD_PROOF_RULES, SIMILAR_PROOF_RULES]) expect(new Set(cards.map((card) => card.id)).size).toBe(cards.length)
  })

  it('lists the seven new mistakes, each with a card and a home among the monsters', () => {
    const cards = new Set([...QUAD_PROOF_RULES, ...SIMILAR_PROOF_RULES].map((card) => card.id))
    const reason = SPECIES.find((s) => s.id === 'reason')!
    const at = GEO_LATER_PROOF_MISTAKE_IDS.map((id) => reason.variants.indexOf(id))
    expect(at.every((i) => i >= 0)).toBe(true)
    expect(at).toEqual([...at].sort((a, b) => a - b))
    for (const id of GEO_LATER_PROOF_MISTAKE_IDS) {
      expect(cards.has(GEO_RULE_FOR[id]!), id).toBe(true)
      const info = ERROR_PATTERNS[id]
      expect(info.id).toBe(id)
      expect(info.lesson.length, id).toBeGreaterThan(40)
      expect(info.example, id).toContain('✗')
      expect(info.example, id).toContain('→')
    }
  })

  it('keeps the new reasons out of the shorter lists of Units 2 and 4', () => {
    const later = REASONS.filter((reason) => 'later' in reason)
    expect(later).toHaveLength(22)
    const groups = ['given', 'equality', 'congruence', 'definition', 'postulate', 'theorem'] as const
    expect(groups.flatMap((g) => reasonsInGroup(g)).some((reason) => 'later' in reason)).toBe(false)
    expect(groups.flatMap((g) => reasonsInGroup(g, true))).toHaveLength(REASONS.length)
  })
})

describe.each(TEMPLATES)('$id over 300 seeds', ({ moduleId, id, skeletons, promises }) => {
  const cards = new Set(getModule(moduleId).ruleCards.map((card) => card.id))

  it(
    'grades its own answers and slips, gives nothing away, and draws a clean figure',
    () => {
      for (const seed of SEEDS) {
        const { p, a } = problem(moduleId, id, seed)
        const where = `${id}/${seed}`
        expect(generateProblem(moduleId, id, seed), where).toEqual(p)
        expect(a.question, where).toBe('laterProof')
        expect(a.stages.length, where).toBeLessThanOrEqual(8)
        expect(a.stages.map((stage) => stage.id), where).toEqual('abcdefgh'.slice(0, a.stages.length).split(''))
        expect(a.prompt, where).toMatch(/^Given: .+\. Prove: .+\.$/)
        const asked = a.stages.filter((stage) => stage.kind === 'choice')
        expect(asked.length, where).toBe(p.params.asks === 'statement' ? 1 : 0)

        const shared = [a.prompt, a.figure.ariaLabel, ...a.stages.flatMap((stage) => [stage.hint, stage.nudge, stage.note ?? ''])].join('\n')
        a.stages.forEach((stage, i) => {
          const at = `${where} row ${i + 1}`
          const display = stageDisplay(stage)
          expect(cards.has(stage.ruleCard), `${at} ${stage.ruleCard}`).toBe(true)
          expect(gradeGeoStage(a, stage.id, stage.answerText).verdict, at).toBe('correct')
          expect(gradeGeoStage(a, stage.id, '').verdict, at).toBe('invalid')
          if (stage.answerText !== 'given') expect(containsAnswer(shared, display), `${at} shows “${display}”`).toBe(false)
          if (stage.kind === 'choice') {
            expect(stage.choices, at).toHaveLength(4)
            expect(new Set(stage.choices!.map((choice) => factKey(choice.text))).size, at).toBe(4)
            // What she opened on an earlier row does not already state this one.
            const earlier = a.stages.slice(0, i).flatMap((other) => [...other.reveal, ...other.traps.map((trap) => trap.witness)])
            expect(containsAnswer(earlier.join('\n'), display), at).toBe(false)
            // This row's worked line does not name a reason that a later row still asks for.
            for (const later of a.stages.slice(i + 1)) expect(containsAnswer(stage.reveal.join('\n'), stageDisplay(later)), at).toBe(false)
          }
          expect(new Set(stage.traps.map((trap) => trap.text)).size, at).toBe(stage.traps.length)
          for (const trap of stage.traps) {
            const grade = gradeGeoStage(a, stage.id, trap.text)
            expect(grade.verdict === 'mistake' ? grade.mistake : grade.verdict, `${at} ${trap.text}`).toBe(trap.id)
            if (grade.verdict === 'mistake') expect(grade.witness, at).toBe(trap.witness)
            // A slip that several units share has no card of its own and opens its row's card.
            expect(cards.has(GEO_RULE_FOR[trap.id as GeoMistakeId] ?? stage.ruleCard), `${at} ${trap.id} opens a card this lesson does not have`).toBe(true)
            for (const other of a.stages) if (other.answerText !== 'given') expect(containsAnswer(trap.witness, stageDisplay(other)), `${at} “${trap.witness}”`).toBe(false)
            expect(badEnglish(trap.witness), at).toEqual([])
          }
          if (stage.kind === 'reason') {
            // Any other pick is a plain wrong answer: no unit's list of slips speaks up for this row.
            for (const reason of REASONS) {
              if (reason.id === stage.answerText || stage.accept?.includes(reason.id) || stage.traps.some((trap) => trap.text === reason.id)) continue
              expect(gradeGeoStage(a, stage.id, reason.id).verdict, `${at} ${reason.id}`).toBe('wrong')
            }
          }
          for (const line of [stage.hint, stage.nudge, ...stage.reveal]) expect(badEnglish(line.replace(/^Row \d: /, 'Row. ')), at).toEqual([])
          // The worked line has the statement and its reason, and names a second reason where one is accepted.
          expect(a.reveal[i], at).toMatch(/^Row \d: .+\. Reason: .+\. .+/)
          for (const twin of stage.accept ?? []) expect(a.reveal[i], at).toContain(reasonLabel(twin))
        })
        const promised = gradeGeoStage(a, a.trapStage, a.trapAnswer)
        expect(promised.verdict === 'mistake' && promised.mistake, where).toBe(a.trap)
        expect(badEnglish(a.prompt), where).toEqual([])
        expect(badEnglish(a.figure.ariaLabel), where).toEqual([])

        expect(layoutProblems(a.figure), where).toEqual([])
        const given = /^Given: (.+?)\. /.exec(a.prompt)![1]!.split(', ')
        const marked = markedFacts(a.figure)
        for (const fact of marked) expect(given.map(factKey), where).toContain(fact)
        // A square is drawn only where the Given list makes a right angle.
        if ((a.figure.angles ?? []).some((angle) => angle.right)) expect(given.join(), where).toMatch(/right angle|⊥|rectangle/)
        // In the overlapping pair the two whole sides hold the ticked pieces, so only the pieces carry ticks.
        const pictured = given.filter((fact, i) => /≅ [A-Z∠]|∥/.test(fact) && !fact.startsWith('△') && !(p.params.skeleton === 'overlap-sas' && i === 0))
        expect(marked, where).toHaveLength(pictured.length)
      }
    },
    HEAVY,
  )

  it(
    'is varied: the proofs share the seeds evenly, half ask for a statement, and no place in the list is favored',
    () => {
      const prompts: string[] = []
      const proofs = new Map<string, number>()
      const places = [0, 0, 0, 0]
      const picks = new Map<string, number>()
      const promised = new Set<ErrorPatternId>()
      let asks = 0
      for (const seed of SEEDS) {
        const { p, a } = problem(moduleId, id, seed)
        prompts.push(`${a.prompt} ${JSON.stringify(a.figure.points)}`)
        const skeleton = String(p.params.skeleton)
        proofs.set(skeleton, (proofs.get(skeleton) ?? 0) + 1)
        promised.add(a.trap)
        const asked = a.stages.find((stage) => stage.kind === 'choice')
        if (!asked) continue
        asks++
        const place = asked.choices!.findIndex((choice) => choice.id === asked.answerText)
        places[place]!++
        picks.set(stageDisplay(asked), (picks.get(stageDisplay(asked)) ?? 0) + 1)
      }
      expect(new Set(prompts.slice(0, 60)).size).toBeGreaterThanOrEqual(40)
      expect(new Set(prompts).size).toBeGreaterThanOrEqual(200)
      expect(proofs.size).toBe(skeletons)
      for (const [name, n] of proofs) expect(n, name).toBeGreaterThan((SEEDS.length / skeletons) * 0.6)
      expect(asks).toBeGreaterThan(SEEDS.length * 0.4)
      expect(asks).toBeLessThan(SEEDS.length * 0.6)
      for (const n of places) expect(n / asks).toBeLessThan(0.4)
      for (const [text, n] of picks) expect(n / asks, text).toBeLessThan(0.1)
      for (const mistake of promises) expect(promised.has(mistake), mistake).toBe(true)
    },
    HEAVY,
  )

  it(
    'draws a problem for 3000 seeds spread over the whole range',
    () => {
      const failed: string[] = []
      for (let n = 0; n < 3000; n++) {
        const seed = (n * 1_431_655 + 77) >>> 0
        try {
          problem(moduleId, id, seed)
        } catch (e) {
          failed.push(`${seed}: ${e instanceof Error ? e.message : String(e)}`)
        }
      }
      expect(failed).toEqual([])
    },
    HEAVY,
  )
})

describe('later proofs: what the checker found', () => {
  const each = (visit: (where: string, a: GeometryAnswer) => void) => {
    for (const { moduleId, id } of TEMPLATES) for (const seed of SEEDS) visit(`${id}/${seed}`, problem(moduleId, id, seed).a)
  }

  it(
    'a note that sends her to a later row is right about that row',
    () => {
      each((where, a) =>
        a.stages.forEach((stage, i) => {
          const later = a.reveal.slice(i + 1).join('\n')
          for (const trap of stage.traps) {
            if (/ratios come on a later row/.test(trap.witness)) expect(later, `${where} row ${i + 1}: ${trap.witness}`).toContain(reasonLabel('sim-sides'))
            if (/parts come on a later row/.test(trap.witness)) expect(later, `${where} row ${i + 1}: ${trap.witness}`).toContain(reasonLabel('thm-cpctc'))
          }
        }),
      )
    },
    HEAVY,
  )

  it('the lesson for ratios taken too soon also holds when the proof starts from the ratios', () => {
    const { title, lesson, example } = ERROR_PATTERNS.geo_pf_similar_too_soon
    expect([title, lesson, example].join(' ')).not.toMatch(/row after|later|before their ratios|come first/)
  })

  it(
    'the question for a statement does not say what kind of statement it is',
    () => {
      each((where, a) => {
        for (const stage of a.stages) {
          if (stage.kind !== 'choice') continue
          const question = stage.note!.split(/(?<=\.) /).at(-1)!
          expect(question, where).toMatch(/^Which statement .+\?$/)
          expect(question, where).not.toMatch(/angle|side|segment|diagonal|triangle|ratio|product|part|parallel|perpendicular/)
        }
      })
    },
    HEAVY,
  )

  it(
    'no triangle, angle or quadrilateral has a crude name, the ones with M included',
    () => {
      const crude = /FUC|FUQ|CUM|CUN|BUM|WTF|ARSE/
      const check = (where: string, a: GeometryAnswer) => {
        for (const [name] of JSON.stringify(a).matchAll(/(?<=[△∠])[A-Z]{3}|[A-Z]{4}(?= is a )/g)) expect(name, where).not.toMatch(crude)
      }
      check('gpf.triangles/40', problem('geoQuadProofs', 'gpf.triangles', 40).a)
      check('gpf.quads/251', problem('geoQuadProofs', 'gpf.quads', 251).a)
      for (const { moduleId, id } of TEMPLATES) for (let seed = 1; seed <= 3000; seed++) check(`${id}/${seed}`, problem(moduleId, id, seed).a)
    },
    HEAVY,
  )
})
