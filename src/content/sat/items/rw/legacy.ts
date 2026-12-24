/**
 * The language questions of the three class modules (rwTransitions, rwBoundaries, rwFormSense) as SAT templates, so every
 * screen has something to show before the new ones are written. Practice only: today a script can pick the right choice in
 * three of them without reading, and some transition questions have two defensible answers (sat-rw.md 7). When a type is
 * repaired, its item file takes a template of its own and drops the one from here.
 */
import { generateProblem } from '../../../registry'
import type { ProblemInstance, SatRwAnswer } from '../../../types'
import type { ModuleId } from '@/shared/types'
import { plainToRich } from '../../rich'
import type { Rich, SatDraft, SatTemplate, SatWrong } from '../../types'

/** The modules write a paragraph as one line with six underscores for the gap. */
const passage = (text: string): Rich => plainToRich(text).replace(/_{6}/g, '{blank}')
/** They name the right choice by its letter, and the letters are ours: 'choice C ("x")' becomes '"x"'. */
const noLetters = (text: string): Rich =>
  plainToRich(text.replace(/\b[Cc]hoice [A-D] \((".*?")\)/g, '$1')).replace(/^Therefore, ("[^"]*") is/, 'So $1 is')

/** 'Right — paired commas...' as a sentence about the choice. */
const because = (message: string): Rich => {
  const text = message.replace(/^Right — /, '')
  return plainToRich(text.charAt(0).toUpperCase() + text.slice(1))
}

/** 25 units of six characters, the right choice counted in the gap (checkItem.ts). */
const PASSAGE_MIN = 25
const passageUnits = (problem: ProblemInstance) => problem.statementText.replace('______', (problem.answer as SatRwAnswer).correctText).length / 6

export function legacyTemplate(spec: { id: string; moduleId: string; templateId: string; title: string; question: Rich }): SatTemplate {
  const make: SatTemplate['make'] = (rng): SatDraft => {
    const draw = () => generateProblem(spec.moduleId as ModuleId, spec.templateId, rng.int(1, 0x7ffffffe))
    let problem = draw()
    // A few of these passages are shorter than any on the test: draw another.
    for (let t = 0; t < 40 && passageUnits(problem) < PASSAGE_MIN; t++) problem = draw()
    const answer = problem.answer as SatRwAnswer
    const right = answer.options.find((o) => o.id === answer.correctId)!
    const wrong = answer.options
      .filter((o) => o.id !== answer.correctId)
      .map((o): SatWrong => {
        // The class grader calls a choice without a mistake a comma splice; here it is an error.
        if (!o.mistake || !o.nudge) throw new Error(`${spec.templateId}: the choice "${o.text}" names no mistake`)
        return { text: plainToRich(o.text), slip: o.mistake, why: plainToRich(o.nudge) }
      })
    return {
      format: 'mc',
      stimulus: [{ kind: 'text', text: passage(problem.statementText) }],
      question: spec.question,
      right: { text: plainToRich(right.text), why: because(answer.correctMessage) },
      wrong: wrong as [SatWrong, SatWrong, SatWrong],
      solution: answer.reveal.map(noLetters),
    }
  }
  return { id: spec.id, version: 1, title: spec.title, levels: [2], formats: ['mc'], practiceOnly: true, make }
}
