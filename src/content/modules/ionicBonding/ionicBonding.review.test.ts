/**
 * Catalog examples, rule cards, hints and nudges stay on screen while she can still answer.
 * None of them may contain an answer this template can generate for that part.
 */
import { describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import { typed } from '@/content/explain.testkit'
import { ERROR_PATTERNS } from '@/engine'
import type { IonicBondingAnswer } from '@/content/types'
import { answerLeaks } from './facts'
import { exampleShowsAnswer, IB_MISTAKE_IDS } from './grade'
import { IB_RULES } from './rules'

/** The ids this module minted: their catalog examples must never show a generable answer. */
const IB_OWN = new Set<string>(IB_MISTAKE_IDS)

const HEAVY = 120_000
const TEMPLATES = ['ib.valence', 'ib.dots', 'ib.transfer', 'ib.props', 'mb.sea'] as const

function answerOf(templateId: string, seed: number): IonicBondingAnswer {
  const p = generateProblem('ionicBonding', templateId, seed)
  if (p.answer.type !== 'ionicBonding') throw new Error(`${templateId}/${seed} is ${p.answer.type}`)
  return p.answer
}

function tail(example: string): string {
  return example.split(/=|→/).pop()!.trim()
}

describe('examples on the cards never coincide with a generated answer', () => {
  it(
    'no hint, nudge, witness, catalog card or rule card contains the part’s answer, over 1000 seeds',
    () => {
      const clashes: string[] = []
      for (const templateId of TEMPLATES) {
        for (let seed = 1; seed <= 1000; seed++) {
          const answer = answerOf(templateId, seed)
          for (const stage of answer.stages) {
            const answers = [stage.answerText, ...(stage.accept ?? [])]
            const surfaces: [string, string][] = [
              ['hint', stage.hint],
              ['nudge', stage.nudge],
              ['prompt', typed(answer.prompt)],
            ]
            for (const trap of stage.traps) {
              const info = ERROR_PATTERNS[trap.id]
              surfaces.push([`${trap.id} witness`, trap.witness])
              // Title and lesson are always shown, so they must be clean. The wrong → right example is
              // not: the flow's GradeNote blanks an example that contains this part's answer (the reused
              // ec_/nm_ entries print [Ar] and MgO, which ARE answers here — same as the electrons module).
              surfaces.push([`${trap.id} catalog`, `${info.title} ${info.lesson}`])
              if (IB_OWN.has(trap.id)) {
                for (const piece of [info.example, tail(info.example)]) {
                  for (const text of answers) {
                    if (exampleShowsAnswer(piece, text)) clashes.push(`${templateId}/${seed} ${stage.id}=${text}: ${trap.id} "${piece}"`)
                  }
                }
              }
            }
            for (const id of new Set([stage.ruleCard, ...answer.ruleCards])) {
              const card = IB_RULES.find((item) => item.id === id)
              const blob = `${card?.title ?? ''} ${card?.body ?? ''} ${card?.example ?? ''}`
              surfaces.push([id, blob])
              const example = card?.example ?? ''
              for (const piece of [example, tail(example)]) {
                for (const text of answers) {
                  if (piece && exampleShowsAnswer(piece, text)) clashes.push(`${templateId}/${seed} ${stage.id}=${text}: rule ${id} "${piece}"`)
                }
              }
            }
            for (const [name, text] of surfaces) {
              for (const value of answers) {
                if (answerLeaks(text, value)) clashes.push(`${templateId}/${seed} ${stage.id}=${value}: ${name}`)
              }
            }
          }
        }
      }
      expect(clashes.slice(0, 12)).toEqual([])
    },
    HEAVY,
  )
})
