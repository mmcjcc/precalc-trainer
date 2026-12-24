/**
 * Rhetorical synthesis: a student's notes, a goal, and four sentences that are all true to the notes. The generator picks a
 * card of the pool and level, one of its goals, and three sentences that miss the goal (sat-rw.md 3.5). The cards are in
 * rw.rs.cards.ts; the sources of their facts and their reviews are in review/rw.rs.frames.json, outside the app.
 */
import { bankText } from '../../bankJson'
import { defineSatItems } from '../../define'
import type { SatDraft, SatTemplate, SatWrong } from '../../types'
import { pickByKey } from './language'
import { RS_CARDS, type RsCard, type RsGoal } from './rw.rs.cards'

export const RS_LEAD = 'A student made these notes for a project:'
export const rsQuestion = (goal: RsGoal) => `The student wants to ${goal.ask}. Which sentence does that best, using the notes?`

/** The longest of the four sentences is at most this many times the shortest. */
export const RS_LENGTH_RATIO = 1.45
/** How many of the three wrong sentences have to come close to the goal, by level. */
export const RS_TEMPTING = { 1: 0, 2: 1, 3: 2 } as const

/** Every set of three wrong sentences that may stand beside the right one. A sentence that also meets the goal is never in one. */
export function rsSets(card: RsCard, goal: RsGoal): string[][] {
  const keys = Object.keys(goal.wrong)
  const out: string[][] = []
  for (let a = 0; a < keys.length; a++) {
    for (let b = a + 1; b < keys.length; b++) {
      for (let c = b + 1; c < keys.length; c++) {
        const set = [keys[a]!, keys[b]!, keys[c]!]
        const lengths = [goal.right, ...set].map((k) => card.sentences[k]!.length)
        if (Math.max(...lengths) > RS_LENGTH_RATIO * Math.min(...lengths)) continue
        const wrong = set.map((k) => goal.wrong[k]!)
        if (new Set(wrong.map((w) => w.slip)).size < 2) continue
        if (wrong.filter((w) => w.close).length < RS_TEMPTING[card.level]) continue
        out.push(set)
      }
    }
  }
  return out
}

export function rsDraft(card: RsCard, goal: RsGoal, set: readonly string[]): SatDraft {
  const solution = goal.solution.map(bankText)
  return {
    format: 'mc',
    family: card.key,
    stimulus: [{ kind: 'notes', intro: RS_LEAD, bullets: card.notes.map(bankText) }],
    question: bankText(rsQuestion(goal)),
    right: { text: bankText(card.sentences[goal.right]!), why: solution[solution.length - 1]! },
    wrong: set.map((k): SatWrong => ({ text: bankText(card.sentences[k]!), slip: goal.wrong[k]!.slip, why: bankText(goal.wrong[k]!.why) })) as [SatWrong, SatWrong, SatWrong],
    solution,
  }
}

const card: SatTemplate = {
  id: 'rw.rs.card',
  version: 2,
  title: 'The sentence that fits the goal',
  levels: [1, 2, 3],
  formats: ['mc'],
  make: (rng, level, _format, pool) => {
    const from = pickByKey(RS_CARDS.filter((c) => c.pool === pool && c.level === level), rng)
    const goal = rng.pick(from.goals)
    const sets = rsSets(from, goal)
    if (sets.length === 0) throw new Error(`${from.key}: no set of sentences fits the goal "${goal.ask}"`)
    return rsDraft(from, goal, rng.pick(sets))
  },
}

export default defineSatItems({ skill: 'rw.rs', templates: [card] })
