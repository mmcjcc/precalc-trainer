import { describe, expect, it } from 'vitest'
import type { BankRow } from '../../bankJson'
import { bankRowProblems, testSatFrames, testSatItems } from '../../testkit'
import reviews from './review/rw.rs.frames.json'
import { RS_CARDS, RS_CARDS_WAITING, type RsCard, type RsGoal } from './rw.rs.cards'
import def, { RS_LEAD, rsDraft, rsQuestion, rsSets } from './rw.rs.items'

testSatItems(def)

/** The cards in use and the ones that wait for a reader: the rules hold for both. */
const ALL = [...RS_CARDS, ...RS_CARDS_WAITING]
const goals = ALL.flatMap((card) => card.goals.map((goal) => ({ card, goal, name: `${card.key}, ${goal.ask}` })))
const units = (texts: readonly string[]) => texts.join('').replace(/\*/g, '').length / 6
type Record_ = { status: string; v: number; topic: BankRow['topic']; truth: BankRow['truth']; facts: BankRow['facts'] }
const records = reviews as Record<string, Record_>

/** The question as a bank row, so that it goes through the rules for authored items. */
const rowOf = (card: RsCard, goal: RsGoal, set: readonly string[]): BankRow => ({
  id: card.id,
  v: card.v,
  section: 'rw',
  domain: 'expression',
  skill: 'rw.rs',
  difficulty: card.level,
  format: 'mc',
  pool: card.pool,
  topic: records[card.key]!.topic,
  topicKey: card.key,
  truth: records[card.key]!.truth,
  stimulus: { kind: 'notes', lead: RS_LEAD, notes: card.notes },
  question: rsQuestion(goal),
  choices: [{ text: card.sentences[goal.right]!, right: true }, ...set.map((k) => ({ text: card.sentences[k]!, slip: goal.wrong[k]!.slip, why: goal.wrong[k]!.why }))],
  solution: goal.solution,
  facts: records[card.key]!.facts,
})

describe('the fact cards', () => {
  it('are as many as the launch and the second batch need, by pool and level', () => {
    const count = (pool: string, level: number) => RS_CARDS.filter((c) => c.pool === pool && c.level === level).length
    // The second batch wrote one more hard card for the test pool; it waits for its second reader.
    expect([1, 2, 3].map((l) => count('test', l))).toEqual([5, 7, 4])
    expect([1, 2, 3].map((l) => count('practice', l))).toEqual([4, 4, 2])
    expect(new Set(ALL.map((c) => c.id)).size).toBe(ALL.length)
  })

  it('have four or five notes of 50 to 110 units, and at least three goals', () => {
    const bad = ALL.filter((c) => c.notes.length < 4 || c.notes.length > 5 || c.goals.length < 3 || units([RS_LEAD, ...c.notes]) < 50 || units([RS_LEAD, ...c.notes]) > 110)
    expect(bad.map((c) => `${c.key}: ${c.notes.length} notes, ${units([RS_LEAD, ...c.notes]).toFixed(0)} units, ${c.goals.length} goals`)).toEqual([])
  })

  it('say of every sentence what it does for every goal: meets it, comes too near to be shown, or misses it', () => {
    const bad = goals.filter(({ card, goal }) => {
      const placed = [goal.right, ...(goal.near ?? []), ...Object.keys(goal.wrong)].sort()
      return JSON.stringify(placed) !== JSON.stringify(Object.keys(card.sentences).sort())
    })
    const missing = bad.map(({ card, goal, name }) => `${name}: ${Object.keys(card.sentences).filter((k) => k !== goal.right && !goal.near?.includes(k) && !goal.wrong[k]).join(', ')}`)
    expect(missing).toEqual([])
  })

  it('give at least one set of sentences for every goal, and no set holds a sentence that meets the goal', () => {
    expect(goals.filter(({ card, goal }) => rsSets(card, goal).length === 0).map((g) => g.name)).toEqual([])
    for (const { card, goal, name } of goals) {
      for (const set of rsSets(card, goal)) {
        expect(set.some((k) => k === goal.right || goal.near?.includes(k)), name).toBe(false)
        expect(rsDraft(card, goal, set).family).toBe(card.key)
      }
    }
  })

  it('follow the rules for authored items', () => {
    const problems = goals.flatMap(({ card, goal, name }) => rsSets(card, goal).flatMap((set) => bankRowProblems(rowOf(card, goal, set)).map((p) => `${name}: ${p}`)))
    expect([...new Set(problems)]).toEqual([])
  })

  it('do not make the right sentence the longest in more than a third of the questions', () => {
    let share = 0
    for (const { card, goal } of goals) {
      const sets = rsSets(card, goal)
      const right = card.sentences[goal.right]!.length
      share += sets.filter((set) => set.every((k) => card.sentences[k]!.length < right)).length / sets.length
    }
    expect(share / goals.length).toBeLessThanOrEqual(0.35)
  })

  it('have a record with their topic, and sources when they are about real things', () => {
    for (const card of ALL) {
      const r = records[card.key]
      expect(r, card.key).toBeDefined()
      expect(r!.v, card.key).toBe(card.v)
      if (r!.truth === 'fact') expect(r!.facts.length, card.key).toBeGreaterThan(0)
    }
  })
})

const waiting = new Set(RS_CARDS_WAITING.map((c) => c.key))
testSatFrames('rw.rs', RS_CARDS, Object.fromEntries(Object.entries(records).filter(([key]) => !waiting.has(key))))

it('keep out of the app what too few readers have passed', () => {
  expect(RS_CARDS_WAITING.filter((x) => records[x.key]?.status === 'passed' && records[x.key]?.v === x.v).map((x) => `${x.key} has passed: move it up`)).toEqual([])
})
