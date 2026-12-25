/**
 * Catalog examples, rule cards, hints and nudges stay on screen while she can still answer.
 * None of them may contain an answer this template can generate for that part.
 */
import { describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import { typed } from '@/content/explain.testkit'
import { ERROR_PATTERNS } from '@/engine'
import type { PeriodicAnswer, PtCheck } from '@/content/types'
import { elementBySymbol, ELEMENTS } from '@/engine/chem/elements'
import { answerLeaks, blockOf, classOf, familyOf } from './facts'
import { cardLeaks, exampleShowsAnswer } from './grade'
import { PT_RULES, ptRule } from './rules'

const HEAVY = 120_000
const TEMPLATES = ['pt.locate', 'pt.valence', 'pt.trends', 'pt.ions', 'pt.why'] as const

function answerOf(templateId: string, seed: number): PeriodicAnswer {
  const p = generateProblem('periodic', templateId, seed)
  if (p.answer.type !== 'periodic') throw new Error(`${templateId}/${seed} is ${p.answer.type}`)
  return p.answer
}

function tail(example: string): string {
  return example.split(/=|→/).pop()!.trim()
}

const blobOf = (id: string) => {
  const card = ptRule(id)
  return `${card.title} ${card.body} ${card.example ?? ''}`
}

describe('the cards teach the words, and a leak is still caught', () => {
  it('names every family, every class and every block letter', () => {
    for (const word of ['alkali metals', 'alkaline earth metals', 'transition metals', 'halogens', 'noble gases']) expect(ptRule('pt.family').body).toContain(word)
    for (const word of ['Metals', 'Nonmetals', 'metalloids']) expect(ptRule('pt.class').body).toContain(word)
    for (const letter of ['s', 'p', 'd', 'f']) expect(ptRule('pt.block').body).toMatch(new RegExp(` ${letter} (?:block|subshell)`))
    for (const id of ['pt.family', 'pt.class', 'pt.block']) expect(blobOf(id)).not.toMatch(/\bloser|in-between/i)
  })

  it('says which staircase elements are metalloids, as the grader does, and that aluminum is a metal', () => {
    const six = ELEMENTS.filter((el) => classOf(el) === 'metalloid').map((el) => el.name)
    expect(six).toHaveLength(6)
    for (const name of six) expect(ptRule('pt.class').body).toContain(name)
    expect(classOf(elementBySymbol('Al')!)).toBe('metal')
    expect(ptRule('pt.class').body).toMatch(/Aluminum touches the staircase as well, but it is a metal/)
  })

  it('catches a planted leak: one word alone, or the element asked about beside its answer', () => {
    const z = (symbol: string) => elementBySymbol(symbol)!.z
    expect(cardLeaks('Look at the halogens.', { kind: 'family', z: z('Cl') }, 'halogens')).toBe(true)
    expect(cardLeaks(`${blobOf('pt.family')} Chlorine is one of the halogens.`, { kind: 'family', z: z('Cl') }, 'halogens')).toBe(true)
    expect(cardLeaks(`${blobOf('pt.class')} Calcium is a metal.`, { kind: 'class', z: z('Ca') }, 'metal')).toBe(true)
    expect(cardLeaks('This is a metal.', { kind: 'class', z: z('Ca') }, 'metal')).toBe(true)
    expect(cardLeaks(`${blobOf('pt.block')} Sulfur is in the p block.`, { kind: 'block', z: z('S') }, 'p')).toBe(true)
    expect(cardLeaks('It is the d block.', { kind: 'block', z: z('Fe') }, 'd')).toBe(true)
    // The symbol, the sentence before, and the ending of the configuration on screen are the same leak.
    expect(cardLeaks(`${blobOf('pt.family')} Cl is one of the halogens.`, { kind: 'family', z: z('Cl') }, 'halogens')).toBe(true)
    expect(cardLeaks(`${blobOf('pt.family')} Look at chlorine. It is one of the halogens.`, { kind: 'family', z: z('Cl') }, 'halogens')).toBe(true)
    expect(cardLeaks(`${blobOf('pt.class')} Ca is a metal.`, { kind: 'class', z: z('Ca') }, 'metal')).toBe(true)
    expect(cardLeaks(`${blobOf('pt.block')} S is in the p block.`, { kind: 'block', z: z('S') }, 'p')).toBe(true)
    const sulfur = { kind: 'config-block', config: '1s2 2s2 2p6 3s2 3p4' } as const
    for (const said of ['A configuration ending in 3p4 is in the p block.', 'It ends in 3p⁴. That is the p block.', 'S is in the p block.']) {
      expect(cardLeaks(`${blobOf('pt.block')} ${said}`, sulfur, 'p'), said).toBe(true)
    }
    expect(cardLeaks(blobOf('pt.block'), sulfur, 'p')).toBe(false)
    // A number is never on a card.
    expect(cardLeaks('The period is 3.', { kind: 'period', z: z('S') }, '3')).toBe(true)
    // The cards as they are pass for the same questions.
    expect(cardLeaks(blobOf('pt.family'), { kind: 'family', z: z('Cl') }, 'halogens')).toBe(false)
    expect(cardLeaks(blobOf('pt.class'), { kind: 'class', z: z('Ca') }, 'metal')).toBe(false)
    expect(cardLeaks(blobOf('pt.block'), { kind: 'block', z: z('S') }, 'p')).toBe(false)
  })

  it('no card gives away the class, the family or the block of any element', () => {
    const leaks: string[] = []
    for (const el of ELEMENTS) {
      const asked: [PtCheck, string | null, string][] = [
        [{ kind: 'class', z: el.z }, classOf(el), 'pt.class'],
        [{ kind: 'family', z: el.z }, familyOf(el), 'pt.family'],
        [{ kind: 'block', z: el.z }, blockOf(el), 'pt.block'],
      ]
      for (const [check, answer, id] of asked) if (answer && cardLeaks(blobOf(id), check, answer)) leaks.push(`${el.symbol} ${id}`)
    }
    expect(leaks).toEqual([])
  })
})

describe('examples on the cards never coincide with a generated answer', () => {
  it(
    'no hint, nudge, witness, catalog card or rule card contains the part’s answer, over 2000 seeds',
    () => {
      const clashes: string[] = []
      for (const templateId of TEMPLATES) {
        for (let seed = 1; seed <= 2000; seed++) {
          const answer = answerOf(templateId, seed)
          for (const stage of answer.stages) {
            const answers = [stage.answerText, ...(stage.accept ?? [])]
            const surfaces: [string, string][] = [
              ['hint', stage.hint],
              ['nudge', stage.nudge],
            ]
            if (!answer.prompt.startsWith('Which is larger')) surfaces.push(['prompt', typed(answer.prompt)])
            for (const trap of stage.traps) {
              const info = ERROR_PATTERNS[trap.id]
              surfaces.push([`${trap.id} witness`, trap.witness])
              surfaces.push([`${trap.id} catalog`, `${info.title} ${info.lesson} ${info.example}`])
              for (const piece of [info.example, tail(info.example)]) {
                for (const text of answers) {
                  if (exampleShowsAnswer(piece, text)) clashes.push(`${templateId}/${seed} ${stage.id}=${text}: ${trap.id} "${piece}"`)
                }
              }
            }
            for (const id of new Set([stage.ruleCard, ...answer.ruleCards])) {
              const card = PT_RULES.find((item) => item.id === id)
              const blob = `${card?.title ?? ''} ${card?.body ?? ''} ${card?.example ?? ''}`
              for (const text of answers) if (cardLeaks(blob, stage.check, text)) clashes.push(`${templateId}/${seed} ${stage.id}=${text}: ${id}`)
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
