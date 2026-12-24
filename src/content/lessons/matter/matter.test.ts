/** Classifying matter and changes: the kit's standard tests, the cases worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { expectDraft, lessonContract, readPlain, solveAgain, sweep } from '@/content/parts/testing'
import type { PartsAnswer, PartsDraft } from '@/content/parts/types'
import { MATTER } from '.'
import { changeDraft } from './change'
import { classifyDraft } from './classify'
import { CHANGES, PROPERTIES, SAMPLES, SEPARATIONS, type Method } from './facts'

lessonContract(MATTER)

const one = <T>(list: readonly T[], found: (x: T) => boolean): T => {
  const hits = list.filter(found)
  if (hits.length !== 1) throw new Error(`expected one row, found ${hits.length}`)
  return hits[0]!
}
const sample = (name: string) => one(SAMPLES, (s) => s.name === name)
const apart = (name: string, ...offered: Method[]) => ({ separate: one(SEPARATIONS, (s) => s.name === name), offered })
const change = (text: string) => one(CHANGES, (c) => c.text === text)
const property = (text: string) => one(PROPERTIES, (p) => p.text === text)

/** The slips of a part, so that a case can say that a wrong answer has no name. */
const slipsOf = (draft: PartsDraft, id: string) => draft.parts.find((p) => p.id === id)!.traps.map((t) => t.id)

describe('mt.classify, by hand', () => {
  it('sugar; brass; iron filings in sand', () =>
    expectDraft(
      classifyDraft(sample('table sugar'), sample('brass'), apart('iron filings stirred into sand', 'filtration', 'evaporation', 'magnet', 'chromatography')),
      { a: 'pure', b: 'homogeneous', c: 'magnet' },
      { a: { mt_compound_as_mixture: 'mixture' }, b: { mt_uniform_is_pure: 'compound' } },
    ))
  it('air; ammonia; the salt in salt water', () => {
    const draft = classifyDraft(sample('clean, dry air'), sample('ammonia gas'), apart('table salt dissolved in water', 'filtration', 'evaporation', 'magnet', 'chromatography'))
    expectDraft(draft, { a: 'mixture', b: 'compound', c: 'evaporation' }, { a: { mt_uniform_is_pure: 'pure' }, b: { mt_compound_as_mixture: 'homogeneous', mt_element_compound: 'element' }, c: { mt_filter_dissolved: 'filtration' } })
  })
  it('baking soda; granite; sand in water', () => {
    const draft = classifyDraft(sample('baking soda'), sample('granite'), apart('sand stirred into water', 'filtration', 'evaporation', 'magnet', 'chromatography'))
    expectDraft(draft, { a: 'pure', b: 'heterogeneous', c: 'filtration' }, { a: { mt_compound_as_mixture: 'mixture' } })
    expect(slipsOf(draft, 'b')).toEqual([])
    expect(slipsOf(draft, 'c')).toEqual([])
  })
  it('water; sulfur; the ethanol in ethanol and water', () =>
    expectDraft(
      classifyDraft(sample('distilled water'), sample('sulfur'), apart('ethanol dissolved in water', 'filtration', 'evaporation', 'distillation', 'magnet')),
      { a: 'pure', b: 'element', c: 'distillation' },
      { a: { mt_compound_as_mixture: 'mixture' }, b: { mt_element_compound: 'compound' }, c: { mt_filter_dissolved: 'filtration' } },
    ))
})

describe('mt.change, by hand', () => {
  it('sugar in tea; rust; density', () =>
    expectDraft(
      changeDraft(change('sugar dissolves in hot tea'), change('an iron gate rusts'), property('the density of a copper pipe')),
      { a: 'physical', b: 'chemical', c: 'intensive' },
      { a: { mt_dissolving_chemical: 'chemical' }, b: { mt_new_substance_missed: 'physical' }, c: { mt_intensive_extensive: 'extensive' } },
    ))
  it('a fried egg; boiling water; mass', () =>
    expectDraft(
      changeDraft(change('an egg is fried'), change('water boils in a kettle'), property('the mass of a gold ring')),
      { a: 'chemical', b: 'physical', c: 'extensive' },
      { a: { mt_new_substance_missed: 'physical' }, b: { mt_dissolving_chemical: 'chemical' }, c: { mt_intensive_extensive: 'intensive' } },
    ))
  it('cut wood; tarnished silver; burning', () => {
    const draft = changeDraft(change('a log is cut into boards'), change('a silver spoon tarnishes'), property('how easily gasoline burns'))
    expectDraft(draft, { a: 'physical', b: 'chemical', c: 'chemical' }, { b: { mt_new_substance_missed: 'physical' } })
    expect(slipsOf(draft, 'a')).toEqual([])
    expect(slipsOf(draft, 'c')).toEqual([])
  })
  it('melting butter; sour milk; melting point', () =>
    expectDraft(
      changeDraft(change('butter melts in a pan'), change('milk turns sour'), property('the melting point of lead')),
      { a: 'physical', b: 'chemical', c: 'intensive' },
      { a: { mt_dissolving_chemical: 'chemical' }, b: { mt_new_substance_missed: 'physical' }, c: { mt_intensive_extensive: 'extensive' } },
    ))
})

const def = { cards: MATTER.cards, mistakes: MATTER.mistakes }
const [CLASSIFY, CHANGE] = MATTER.templates
const sorted = sweep(def, CLASSIFY!, 300).seen

describe('the methods on offer', () => {
  const offers = sorted.flatMap(({ draft }) => {
    const c = draft.parts[2]!
    return c.kind === 'choice' && c.ruleCard === 'mt-separate' ? [{ name: String(draft.params!.third), right: c.answer, ids: c.choices.map((x) => x.id) }] : []
  })
  it('are always four, and never two that would both do', () => {
    expect(offers.length).toBeGreaterThan(100)
    for (const { name, right, ids } of offers) {
      expect(ids, name).toHaveLength(4)
      expect(ids, name).toContain(right)
      // A still also gives back the solid, and also takes the water off sand.
      if (right === 'evaporation' || right === 'filtration') expect(ids, name).not.toContain('distillation')
    }
  })
  it('do not give the answer away by the one that is missing', () => {
    // No distillation: it can be any of the other four. Distillation is there: it can be the answer or not.
    const rightWith = (has: boolean) => new Set(offers.filter((o) => o.ids.includes('distillation') === has).map((o) => o.right))
    expect(rightWith(false).size).toBeGreaterThanOrEqual(4)
    expect(rightWith(true).size).toBeGreaterThanOrEqual(3)
  })
})

describe('one part does not settle another', () => {
  it('two changes are never of the same kind of event', () => {
    const alike = [/dissolves|boils|melts|turns into a gas/, /rusts|tarnishes/, /fizzes/]
    for (const { seed, draft } of sweep(def, CHANGE!, 120).seen) {
      const { first, second } = draft.params as { first: string; second: string }
      for (const event of alike) expect(event.test(first) && event.test(second), `seed ${seed}: ${first}; ${second}`).toBe(false)
    }
  })
  it('the note on dissolving, melting or boiling names only what happened here', () => {
    const words = { dissolves: 'Dissolving', boils: 'Boiling', melts: 'Melting', 'turns into a gas': 'Turning into a gas' }
    const state = CHANGES.filter((c) => c.state)
    expect(state).toHaveLength(6)
    for (const c of state) {
      const { witness } = changeDraft(c, change('an egg is fried'), property('the mass of a gold ring')).parts[0]!.traps[0]!
      for (const [verb, noun] of Object.entries(words)) expect(witness.toLowerCase().includes(noun.toLowerCase()), `${c.text}: ${witness}`).toBe(c.text.includes(verb))
    }
  })
  it('no sample has the name of the method in it', () => {
    for (const { seed, draft } of sorted) {
      const c = draft.parts[2]!
      const word = { distillation: /distill/i, filtration: /filter/i }[c.kind === 'choice' ? c.answer : '']
      if (word) expect(draft.prompt, `seed ${seed}`).not.toMatch(word)
    }
  })
  it('a note about something dissolved belongs to a mixture with a liquid in it', () => {
    for (const s of SEPARATIONS.filter((x) => x.dissolved)) expect(s.name).toMatch(/water|ink/)
  })
})

// --- solved again from the printed words, with tables of the test's own ----------------------------------------------

/** What each sample is made of, written down again from a textbook's lists. */
const MADE_OF: [name: RegExp, kind: 'element' | 'compound' | 'homogeneous' | 'heterogeneous'][] = [
  [/^(copper wire|helium|sulfur|liquid mercury|a bar of pure iron|oxygen gas)$/, 'element'],
  [/^(distilled water|table salt|table sugar|carbon dioxide|ammonia gas|baking soda)$/, 'compound'],
  [/^(clean, dry air|brass|sea water that was filtered clear|white vinegar|gasoline|sugar water)$/, 'homogeneous'],
  [/^(granite|sand in water|oil and vinegar dressing|garden soil|concrete|cereal in milk)$/, 'heterogeneous'],
]
const kindOf = (name: string) => one(MADE_OF, ([names]) => names.test(name))[1]

/** What is wanted in the end decides the method. */
const WANTED: [ask: RegExp, method: string][] = [
  [/keep both the (sand|chalk) and the water/, 'filtration'],
  [/only the (salt|sugar), and the water may be lost/, 'evaporation'],
  [/collect the ethanol as a liquid|collect pure drinking water/, 'distillation'],
  [/the dry (iron|pins) and the dry (sand|sawdust) apart/, 'magnet'],
  [/single (dyes|colors) next to each other/, 'chromatography'],
]

/** The numbered lines of the prompt, as they stand there. */
const numbered = (p: PartsAnswer): string[] => p.prompt.split('\n').flatMap((line) => /^\d\. (.*)$/.exec(line)?.[1] ?? [])

const named = (ask: string): string => /: (.*)\?$/.exec(readPlain(ask))![1]!

solveAgain(MATTER, 'mt.classify', (p) => {
  const [a, b, c] = p.parts.map((x) => readPlain(x.ask!)) as [string, string, string]
  // The list on top and the questions speak about the same three samples, in the same order.
  const lines = numbered(p).map((s) => s.toLowerCase())
  expect(lines).toHaveLength(3)
  expect([named(a), named(b)].map((s) => s.toLowerCase())).toEqual(lines.slice(0, 2))
  const first = kindOf(named(a))
  return {
    a: first === 'element' || first === 'compound' ? 'pure' : 'mixture',
    b: kindOf(named(b)),
    c: c.startsWith('You want') ? one(WANTED, ([ask]) => ask.test(c))[1] : kindOf(named(c)),
  }
})

const STAYS_THE_SAME = /dissolves|boils|melts|turns into a gas|is cut|shatters|is hammered/
const BECOMES_NEW = /rusts|tarnishes|is fried|turns sour|burns|turns brown|fizzes|rot/

solveAgain(MATTER, 'mt.change', (p) => {
  const change = (text: string) => {
    const [same, other] = [STAYS_THE_SAME.test(text), BECOMES_NEW.test(text)]
    expect(same !== other, text).toBe(true)
    return same ? 'physical' : 'chemical'
  }
  const kind = (text: string) => {
    if (/ (burns|to rust|reacts with an acid|to tarnish|turns sour)$/.test(text)) return 'chemical'
    return /^the (mass|length|energy) |takes up$|weighs$/.test(text) ? 'extensive' : /^the (density|color|melting point|boiling point) |^how hard /.test(text) ? 'intensive' : 'none'
  }
  const [a, b, c] = p.parts.map((x) => named(x.ask!)) as [string, string, string]
  expect(numbered(p).map((s) => s.toLowerCase())).toEqual([`${a}.`, `${b}.`, `the property: ${c}.`].map((s) => s.toLowerCase()))
  return { a: change(a), b: change(b), c: kind(c) }
})
