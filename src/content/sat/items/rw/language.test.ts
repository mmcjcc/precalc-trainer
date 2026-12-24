/**
 * The writing rules for the sentences behind the generated language questions (sat-rw.md 5.6 and 6, step 1): what the
 * tests of one item file cannot see, because it is about all the sentences together. `SAT_FRAMES=1` prints every sentence
 * with each of its four choices in place, to be read.
 */
import { describe, expect, it } from 'vitest'
import { makeRng } from '../../../rng'
import type { FrameReviews } from '../../testkit'
import { pickByKey, type LanguageFrame } from './language'
import boundaryReviews from './review/rw.boundaries.frames.json'
import formReviews from './review/rw.form.frames.json'
import transitionReviews from './review/rw.trans.frames.json'
import { BOUNDARY_FRAMES } from './rw.boundaries.frames'
import { FORM_FRAMES } from './rw.form.frames'
import { SCENARIOS } from './rw.coe-data.scenarios'
import { RS_CARDS } from './rw.rs.cards'
import { TRANSITION_FRAMES, transitionQuestion, wrongWords } from './rw.trans.frames'

/** One question for each passage and draw: the transitions change their words with the seed. `first` starts another set of seeds. */
const drawn = (n: number, first = 0) => TRANSITION_FRAMES.flatMap((f) => Array.from({ length: n }, (_, i) => transitionQuestion(f, makeRng((first + i) * 7919 + 1))))
const written: readonly LanguageFrame[] = [...BOUNDARY_FRAMES, ...FORM_FRAMES]
const everything: readonly LanguageFrame[] = [...written, ...drawn(1)]
const reviews: FrameReviews = { ...boundaryReviews, ...formReviews, ...transitionReviews }

const inPlace = (f: LanguageFrame, choice: string) => f.text.replace('______', choice)
const whole = (f: LanguageFrame) => inPlace(f, f.right)

if (process.env.SAT_FRAMES) {
  for (const f of everything) {
    console.log([`\n=== ${f.key} (${f.kind}, ${f.pool}, level ${f.level})`, whole(f), ...f.wrong.map((w) => `  x ${inPlace(f, w.text)}\n      [${w.slip}] ${w.why}`), ...f.solution.map((s, i) => `  (${i + 1}) ${s}`)].join('\n'))
  }
}

describe('the sentences of the language skills', () => {
  it('have the fields and the marks they need', () => {
    const wrong: string[] = []
    for (const f of [...written, ...drawn(40)]) {
      const say = (what: string) => wrong.push(`${f.key}: ${what}`)
      if (f.text.split('______').length !== 2) say('exactly one gap')
      if (new Set([f.right, ...f.wrong.map((w) => w.text)]).size !== 4) say('four different choices')
      if (/ - |--|[“”‘’]| {2}|[{}]/.test([f.text, f.right, ...f.solution, ...f.wrong.flatMap((w) => [w.text, w.why])].join('\n'))) say('a hyphen for a dash, a curly quote, two spaces or a brace')
      const units = whole(f).length / 6
      if (units < 39 || units > 90) say(`${units.toFixed(0)} units: 40 to 90 is the aim`)
      for (const w of f.wrong) {
        if (!w.why.endsWith('.') || (w.why.replace(/"[^"]*"/g, '').match(/[.!?](?=\s+\S)/g) ?? []).length > 0) say(`one sentence each: ${w.why}`)
      }
      // Style guides differ on "so" with no comma before it, so that is never what makes a choice wrong (sat-rw.md 5.7).
      // A missing comma before "and" can be, when "and" joins two complete sentences that are not both very short.
      if (f.wrong.some((w) => / so /.test(w.text) && !/, so /.test(w.text))) say('"so" without a comma is not a wrong choice')
    }
    expect([...new Set(wrong)]).toEqual([])
  })

  it('do not repeat one another: no key twice, no eight words in a row twice', () => {
    expect(new Set(everything.map((f) => f.key)).size).toBe(everything.length)
    const seen = new Map<string, string>()
    const wrong: string[] = []
    for (const f of everything) {
      const words = whole(f).toLowerCase().replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(Boolean)
      for (let i = 0; i + 8 <= words.length; i++) {
        const run = words.slice(i, i + 8).join(' ')
        const other = seen.get(run)
        if (other && other !== f.key) wrong.push(`${f.key} and ${other}: "${run}"`)
        seen.set(run, f.key)
      }
    }
    expect(wrong).toEqual([])
  })

  it('have a record each, with its topic, its truth and the sources of its facts', () => {
    const wrong: string[] = []
    for (const f of everything) {
      const r = reviews[f.key] as { topic?: string; truth?: string; facts?: { claim: string; source: string; status: string }[] } | undefined
      if (!r) wrong.push(`${f.key}: no record`)
      else {
        if (!['literature', 'history', 'humanities', 'science'].includes(r.topic ?? '')) wrong.push(`${f.key}: topic ${r.topic}`)
        if (!['fact', 'invented-study'].includes(r.truth ?? '')) wrong.push(`${f.key}: truth ${r.truth}`)
        if (r.truth === 'fact' && !r.facts?.length) wrong.push(`${f.key}: a fact without a source`)
        if (r.facts?.some((x) => !x.claim || !x.source || !x.status)) wrong.push(`${f.key}: claim, source and status`)
      }
    }
    expect(wrong).toEqual([])
  })

  it('leave three families of wrong transitions, and never one that a reader could defend', () => {
    for (const f of TRANSITION_FRAMES) {
      const words = wrongWords(f)
      expect(words.length, f.key).toBeGreaterThanOrEqual(3)
      const offered = words.flatMap((g) => g.words)
      expect(offered.filter((w) => f.right.includes(w) || f.never?.includes(w)), f.key).toEqual([])
      const against = ['contrast', 'concession']
      if (against.includes(f.relation)) expect(words.filter((g) => against.includes(g.relation)), f.key).toEqual([])
      expect(words.map((g) => g.relation), f.key).not.toContain(f.relation)
    }
  })
})

describe('a list that grows', () => {
  const keys = (list: readonly { key: string }[], seeds: number) => Array.from({ length: seeds }, (_, i) => pickByKey(list, makeRng(i + 1)).key)

  it('is drawn from evenly', () => {
    for (const list of [RS_CARDS, SCENARIOS, TRANSITION_FRAMES]) {
      const got = keys(list, 6000).reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>())
      expect(got.size).toBe(list.length)
      // Five standard deviations either way: one entry in thousands of lists would leave this by chance.
      const mean = 6000 / list.length
      for (const [key, n] of got) expect(Math.abs(n - mean), key).toBeLessThan(5 * Math.sqrt(mean))
    }
  })

  it('keeps every old draw that a new entry does not win', () => {
    const list = RS_CARDS.slice(0, 8)
    const [before, after] = [keys(list, 500), keys([{ key: 'a-new-card' }, ...list], 500)]
    const moved = before.filter((k, i) => k !== after[i])
    expect(before.filter((k, i) => k !== after[i] && after[i] !== 'a-new-card')).toEqual([])
    expect(moved.length).toBeLessThan(100)
  })
})

describe('the choices give nothing away', () => {
  it('the right one is the longest in at most a third of a skill', () => {
    for (const frames of [BOUNDARY_FRAMES, FORM_FRAMES, drawn(20)]) {
      const longest = frames.filter((f) => f.wrong.every((w) => w.text.length < f.right.length))
      expect(longest.length / frames.length, [...new Set(longest.map((f) => f.key))].join(', ')).toBeLessThanOrEqual(0.35)
    }
  })

  /** The kinds of the four choices, without their words. */
  const setOf = (f: LanguageFrame) => [...f.shape.all].sort().join(' | ')
  const count = (list: readonly string[]) => list.reduce((m, r) => m.set(r, (m.get(r) ?? 0) + 1), new Map<string, number>())

  it('no set of four that comes back often has the same right answer every time', () => {
    const sets = new Map<string, string[]>()
    for (const f of written) if (f.shape.all.length > 0) sets.set(setOf(f), [...(sets.get(setOf(f)) ?? []), f.shape.right])
    if (process.env.SAT_FRAMES) console.log([...sets].map(([set, rights]) => `${set}  ->  ${[...count(rights)].map(([k, v]) => `${k}: ${v}`).join(', ')}`).join('\n'))
    const always = [...sets].filter(([, rights]) => rights.length >= 5 && Math.max(...count(rights).values()) / rights.length > 0.75)
    expect(always.map(([set]) => set)).toEqual([])
  })

  /**
   * Someone who never reads the text, but remembers from all the practice questions which answer was right for each set of
   * four choices, takes the test questions. Chance is 25 in 100. Modifiers stay out: the opening phrase settles them.
   */
  it('a guesser who has seen all of the practice and reads only the choices gets at most 45 in 100 on the test (boundaries, form)', () => {
    const rates: Record<string, number> = {}
    for (const [name, frames] of Object.entries({ boundaries: BOUNDARY_FRAMES, form: FORM_FRAMES })) {
      const shaped = frames.filter((f) => f.shape.all.length > 0)
      const scores = shaped.filter((f) => f.pool === 'test').map((f) => {
        const learned = count(shaped.filter((p) => p.pool === 'practice' && setOf(p) === setOf(f)).map((p) => p.shape.right))
        if (learned.size === 0) return 1 / 4
        const best = Math.max(...learned.values())
        const guesses = [...learned].filter(([, n]) => n === best).map(([r]) => r)
        return guesses.includes(f.shape.right) ? 1 / guesses.length : 0
      })
      rates[name] = scores.reduce((a, b) => a + b, 0) / scores.length
    }
    if (process.env.SAT_FRAMES) console.log(rates)
    expect(Object.entries(rates).filter(([, r]) => r > 0.45)).toEqual([])
  })

  /**
   * Transitions: the guesser takes the relation that was right most often when it was offered. Two sets of seeds, because
   * one alone can hide the fault: two relations with nearly the same rate change places from one set to the next.
   */
  for (const first of [0, 5000]) {
    it(`a guesser who knows how often each relation is right gets at most 42 in 100 of the transitions (seeds from ${first})`, () => {
      const questions = drawn(100, first)
      const rates = (pool: string) => {
        const mine = questions.filter((q) => q.pool === pool)
        const right = count(mine.map((q) => q.shape.right))
        return new Map([...count(mine.flatMap((q) => q.shape.all))].map(([r, offered]) => [r, (right.get(r) ?? 0) / offered]))
      }
      const learned = rates('practice')
      const test = questions.filter((q) => q.pool === 'test')
      const got = test.filter((q) => [...q.shape.all].sort((a, b) => learned.get(b)! - learned.get(a)!)[0] === q.shape.right).length / test.length
      if (process.env.SAT_FRAMES) console.log(got, learned, rates('test'))
      expect(got).toBeLessThanOrEqual(0.42)
      // No relation that is nearly always right when it is offered, and none that is hardly ever right.
      for (const pool of ['practice', 'test']) expect([...rates(pool)].filter(([, r]) => r > 0.6 || r < 0.12), pool).toEqual([])
    })
  }
})
