import { beforeEach, describe, expect, it } from 'vitest'
import { generateProblem, getCourse, getModule, MODULES, modulesInUnit } from '@/content'
import { falseEqualities } from '@/content/arithmetic'
import { isLessonId } from '@/shared/lessons'
import type { ModuleId } from '@/shared/types'
import {
  buildWorkedExample,
  COVERED_PARTS_TEMPLATES,
  COVERED_STEP_TEMPLATES,
  exampleStatement,
  formulasShown,
  offersExample,
  problemKey,
  recordExampleViewed,
} from '@/problem/workedExample'
import { defaultPersisted, useStore } from '@/store'

function findModuleForTemplate(templateId: string): ModuleId {
  for (const mod of MODULES) {
    if (mod.templates.some((t) => t.id === templateId)) return mod.id
  }
  throw new Error(`No module found for template ${templateId}`)
}

/** A worked-example string still holding TeX: a backslash command, or a dollar sign that is not money ("$13,225"). */
function expectPlain(text: string | undefined) {
  if (!text) return
  expect(text, text).not.toMatch(/\\[a-zA-Z]/)
  expect(text.replace(/\$\d[\d,]*(?:\.\d+)?(?![\w$^])/g, '').includes('$'), text).toBe(false)
}

describe('workedExample coverage and honesty rules', () => {
  beforeEach(() => {
    useStore.setState(defaultPersisted(1_700_000_000_000))
  })

  describe('line-by-line templates walk nextStep to completion and pass the module checker', () => {
    for (const templateId of COVERED_STEP_TEMPLATES) {
      // These 25-seed walks blow the 20s default when the suite is loaded.
      // ee.exponential's 25 seeds took 24s with four workers and about 65s on a loaded default run.
      const timeout =
        templateId === 'ee.exponential' ||
        templateId === 'ee.logarithmic' ||
        templateId === 'inv.rational' ||
        templateId === 'inv.mobius'
          ? 180_000
          : undefined
      it(`${templateId}: walks to completion and checks every line across 25 seeds`, () => {
        const moduleId = findModuleForTemplate(templateId)
        for (let seed = 1; seed <= 25; seed++) {
          const instance = generateProblem(moduleId, templateId, seed * 97 + 13)
          expect(offersExample(instance)).toBe(true)
          const ex = buildWorkedExample(instance)
          expect(ex).not.toBeNull()
          if (!ex || ex.kind !== 'steps') throw new Error(`Expected steps example for ${templateId}`)
          expect(ex.sibling.seed).not.toBe(instance.seed)
          expect(ex.sibling.statementText.trim()).not.toBe(instance.statementText.trim())
          expect(ex.everyLineChecked).toBe(true)
          expect(ex.lines.length).toBeGreaterThanOrEqual(1)
          for (const line of ex.lines) {
            expect(line.checked).toBe(true)
            expect(line.text.trim().length).toBeGreaterThan(0)
            expect(line.nudge.trim().length).toBeGreaterThan(0)
            expectPlain(line.text)
            expectPlain(line.displayText)
            expectPlain(line.nudge)
            expectPlain(line.ruleTitle)
            expectPlain(line.ruleBody)
          }
          for (const item of ex.conclusion?.items ?? []) {
            expectPlain(item.label)
            expectPlain(item.value)
          }
        }
      }, timeout)
    }
  })

  describe('parts / answer templates render each part with an answer and reason across seeds', () => {
    for (const templateId of COVERED_PARTS_TEMPLATES) {
      it(`${templateId}: builds sibling example with distinct statement and complete parts across 12 seeds`, () => {
        const moduleId = findModuleForTemplate(templateId)
        for (let seed = 1; seed <= 12; seed++) {
          const instance = generateProblem(moduleId, templateId, seed * 131 + 7)
          expect(offersExample(instance)).toBe(true)
          const ex = buildWorkedExample(instance)
          expect(ex).not.toBeNull()
          if (!ex || ex.kind !== 'parts') throw new Error(`Expected parts example for ${templateId}`)
          expect(ex.sibling.seed).not.toBe(instance.seed)
          expect(problemKey(ex.sibling)).not.toBe(problemKey(instance))
          expect(ex.parts.length).toBeGreaterThanOrEqual(1)
          for (const part of ex.parts) {
            expect(part.label.trim().length).toBeGreaterThan(0)
            expect(part.answer.trim().length).toBeGreaterThan(0)
            expect(part.why.trim().length).toBeGreaterThan(0)
            expectPlain(part.label)
            expectPlain(part.ask)
            expectPlain(part.answer)
            expectPlain(part.why)
            for (const detail of part.details ?? []) {
              expectPlain(detail)
              // A worked line is true, sign for sign.
              expect(falseEqualities(detail), detail).toEqual([])
            }
          }
        }
      })
    }
  })

  describe('Unit 1 examples read as a student needs them', () => {
    const parts = (templateId: string, seed: number) => {
      const ex = buildWorkedExample(generateProblem(findModuleForTemplate(templateId), templateId, seed))
      if (!ex || ex.kind !== 'parts') throw new Error(templateId)
      return ex
    }

    it('a problem read from a picture shows the picture, and does not print its answer as the statement', () => {
      for (const id of ['nl.read', 'gf.features', 'ops.graph', 'pw.graph', 'pw.write', 'eg.match']) {
        for (let seed = 1; seed <= 10; seed++) {
          const ex = parts(id, seed)
          expect(ex.graph && ex.graph.kind, id).toMatch(/function|numberLine/)
          expect(ex.statement, id).toBeTruthy()
          for (const part of ex.parts) if (part.answer.length > 3) expect(ex.statement, `${id}/${seed}`).not.toContain(part.answer)
        }
      }
    })

    it('a piecewise function is written out, with k where k is asked', () => {
      for (let seed = 1; seed <= 10; seed++) {
        expect(parts('pw.domain', seed).statement).toMatch(/^f\(x\) = .+ for .+/)
        expect(parts('pw.continuous', seed).statement).toMatch(/k/)
        expect(parts('pw.continuous', seed).parts[0]!.details).toHaveLength(3)
      }
    })

    it('even or odd: the check values agree with the verdict', () => {
      for (const id of ['evenOdd.poly', 'evenOdd.special']) {
        for (let seed = 1; seed <= 40; seed++) {
          const ex = parts(id, seed)
          const [, a, b] = /= (.+) and f\(.+\) = (.+)$/.exec(ex.parts.find((p) => p.id === 'check')!.answer)!
          const verdict = ex.parts.find((p) => p.id === 'verdict')!.answer
          const opposite = (s: string) => (s === '0' ? '0' : s.startsWith('−') ? s.slice(1) : `−${s}`)
          if (verdict === 'Even') expect(b, `${id}/${seed}`).toBe(a)
          else if (verdict === 'Odd') expect(b, `${id}/${seed}`).toBe(opposite(a!))
          else expect([a === b, b === opposite(a!)], `${id}/${seed}: ${a} and ${b}`).not.toEqual([true, true])
        }
      }
    })
  })

  it('steps to the next candidate seed when a candidate produces the same statementText', () => {
    const base = generateProblem('inequalities', 'ineq.linear', 42)
    const firstEx = buildWorkedExample(base, 1)
    expect(firstEx).not.toBeNull()
    const colliding = {
      ...base,
      statementText: firstEx!.sibling.statementText,
    }
    const steppedEx = buildWorkedExample(colliding, 1)
    expect(steppedEx).not.toBeNull()
    expect(steppedEx!.sibling.statementText.trim()).not.toBe(colliding.statementText.trim())
    expect(steppedEx!.sibling.seed).not.toBe(colliding.seed)
  })

  it('steps to the next candidate seed when a candidate carries the same figure', () => {
    const base = generateProblem('geoSegments', 'gs.addition', 42)
    const firstEx = buildWorkedExample(base, 1)
    expect(firstEx).not.toBeNull()
    if (!firstEx || base.answer.type !== 'geometry' || firstEx.sibling.answer.type !== 'geometry') {
      throw new Error('expected a geometry example')
    }
    const colliding = {
      ...base,
      answer: { ...base.answer, figure: firstEx.sibling.answer.figure },
    }
    const steppedEx = buildWorkedExample(colliding, 1)
    expect(steppedEx).not.toBeNull()
    if (!steppedEx || steppedEx.sibling.answer.type !== 'geometry') throw new Error('expected a geometry sibling')
    expect(JSON.stringify(steppedEx.sibling.answer.figure)).not.toBe(JSON.stringify(colliding.answer.figure))
    expect(steppedEx.sibling.seed).not.toBe(firstEx.sibling.seed)
    expect(steppedEx.sibling.seed).not.toBe(colliding.seed)
    expect(steppedEx.sibling.statementText.trim()).not.toBe(colliding.statementText.trim())
  })

  it('roots in sentences have a root sign: hints, worked lines, rule cards and answers', () => {
    const typed: string[] = []
    const look = (where: string, texts: readonly (string | undefined)[]) => typed.push(...texts.filter((t) => /(?:sqrt|cbrt)\(/.test(t ?? '')).map((t) => `${where}: ${t}`))
    for (const id of ['dr.domain', 'dr.range', 'comp.value', 'comp.domain', 'comp.decompose', 'tr.equation', 'tr.steps', 'inv.cbrt-shift', 'inv.quadratic-not', 'dq.radical', 'lp.expand', 'lp.condense', 'evenOdd.special']) {
      const moduleId = findModuleForTemplate(id)
      look(id, getModule(moduleId).ruleCards.flatMap((c) => [c.body, c.example]))
      for (let seed = 1; seed <= 12; seed++) {
        const p = generateProblem(moduleId, id, seed)
        look(id, p.canonical.map((s) => s.nudge))
        // The answer lines of a log problem are formulas; the screen writes them with say().
        if ('reveal' in p.answer && p.answer.type !== 'logProperties') look(id, p.answer.reveal as string[])
        const ex = buildWorkedExample(p)
        if (ex?.kind === 'parts') look(id, ex.parts.flatMap((part) => [part.ask, part.answer, part.why, part.ruleBody, ...(part.details ?? [])]))
        if (ex?.kind === 'steps') look(id, [...ex.lines.flatMap((l) => [l.nudge, l.ruleBody]), ...(ex.conclusion?.items.map((x) => x.value) ?? [])])
      }
    }
    expect(typed).toEqual([])
  }, 60_000)

  it('a sentence on top of an example is never drawn as one long formula', () => {
    const names = /(?<![A-Za-z])(?:sqrt|cbrt|abs|log|ln|sin|cos|tan|sec|csc|cot|arcsin|arccos|arctan|pi|inf)(?![A-Za-z])/g
    const run: string[] = []
    // The kit's lessons (answer type 'parts') write their math as TeX and check their examples themselves.
    for (const mod of MODULES.filter((m) => !isLessonId(m.id)))
      for (const t of mod.templates)
        for (let seed = 1; seed <= 4; seed++) {
          const inst = generateProblem(mod.id, t.id, seed * 57 + 1)
          const ex = inst.answer.type === 'parts' ? null : buildWorkedExample(inst)
          if (!ex) continue
          const { text, math } = exampleStatement(ex)
          if (math && /[A-Za-z]{3,}/.test(text.replace(names, ''))) run.push(`${t.id}: ${text}`)
        }
    expect(run).toEqual([])
    // A formula alone is still drawn as one.
    const formula = buildWorkedExample(generateProblem('inequalities', 'ineq.linear', 17))!
    expect(exampleStatement(formula).math).toBe(true)
    for (const statementText of ['f(x) = -2sqrt(x + 4) + 1', 'g(x) = 3 / (x - 2)', '2 sin(x) + 1 = 0', '4log_5(x) - log_5(3) + 2']) {
      expect(exampleStatement({ ...formula, sibling: { ...formula.sibling, statementText } }).math, statementText).toBe(true)
    }
  }, 120_000)

  it('chemistry answers are printed with their subscripts and charges', () => {
    expect(['NaNO3', 'Ca(OH)2', 'CuSO4·5H2O', 'Mg^2+', 'F^-', 'Al3+, Mg2+, F-'].map(formulasShown)).toEqual(['NaNO₃', 'Ca(OH)₂', 'CuSO₄·5H₂O', 'Mg²⁺', 'F⁻', 'Al³⁺, Mg²⁺, F⁻'])
    expect(['Te, Sn, In', '2 6 2 3', '3:2', '109.5', 'No reaction', '[Ne]', 'I₂: the bigger one', '14'].map(formulasShown)).toEqual(['Te, Sn, In', '2 6 2 3', '3:2', '109.5', 'No reaction', '[Ne]', 'I₂: the bigger one', '14'])
    // A letter right before a plain digit, or a caret, is a formula that was not set.
    const raw: string[] = []
    for (const mod of getCourse('chemistry')!.units.flatMap(modulesInUnit).filter((m) => !isLessonId(m.id)))
      for (const t of mod.templates)
        for (let seed = 1; seed <= 12; seed++) {
          const ex = buildWorkedExample(generateProblem(mod.id, t.id, seed * 31 + 5))
          if (ex?.kind !== 'parts') continue
          for (const p of ex.parts)
            for (const text of [p.answer, p.why, ...(p.details ?? [])]) if (/[A-Za-z)]\d|\^/.test(text ?? '')) raw.push(`${t.id}: ${text}`)
        }
    expect(raw).toEqual([])
  }, 60_000)

  it('gc.which, ga.words and gl3.pairs: another picture or another sentence, and a line that says what to look for', () => {
    for (const [templateId, why] of [
      ['gc.which', /pair|marked/],
      ['ga.words', /Let the angle be/],
      ['gl3.pairs', /∠\d and ∠\d/],
    ] as const) {
      for (let seed = 1; seed <= 24; seed++) {
        const hers = generateProblem(findModuleForTemplate(templateId), templateId, seed)
        const ex = buildWorkedExample(hers)
        if (ex?.kind !== 'parts' || ex.sibling.answer.type !== 'geometry' || hers.answer.type !== 'geometry') throw new Error(`${templateId}/${seed}`)
        expect([ex.sibling.statementText, ex.sibling.answer.figure]).not.toEqual([hers.statementText, hers.answer.figure])
        expect([ex.parts[0]!.why, ...(ex.parts[0]!.details ?? [])].join(' '), `${templateId}/${seed}`).toMatch(why)
      }
    }
  })

  it('excludes own-problem instances', () => {
    const ownInst = {
      ...generateProblem('inequalities', 'ineq.linear', 17),
      own: '2x + 3 < 9',
    }
    expect(offersExample(ownInst)).toBe(false)
    expect(buildWorkedExample(ownInst)).toBeNull()
  })

  it('logs example_viewed without touching the active attempt first-try or revealed state', () => {
    const inst = generateProblem('inequalities', 'ineq.linear', 99)
    useStore.getState().startAttempt({
      problemId: inst.id,
      moduleId: inst.moduleId,
      templateId: inst.templateId,
      skill: inst.skill,
      seed: inst.seed.toString(36),
      difficulty: '',
      genVersion: inst.genVersion,
      mode: 'normal',
    })
    useStore.getState().acceptStep({
      text: '2x < 6',
      propertyTag: 'sub_both',
    })

    recordExampleViewed(inst.skill, inst.moduleId, 1_700_000_005_000)

    const state = useStore.getState()
    const exEvents = state.events.filter((e) => e.t === 'example_viewed')
    expect(exEvents).toEqual([
      {
        t: 'example_viewed',
        skill: 'ineq.linear',
        moduleId: 'inequalities',
        at: 1_700_000_005_000,
      },
    ])
    expect(state.attempt?.steps[0]?.firstTry).toBe(true)
    expect(state.attempt?.steps[0]?.revealed).toBe(false)
    expect(state.attempt?.hintsUsed).toEqual({})
    expect(state.attempt?.final?.revealed).toBeUndefined()
  })
})
