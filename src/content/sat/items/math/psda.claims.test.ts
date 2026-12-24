import { describe, expect, it } from 'vitest'
import { richToPlain } from '../../rich'
import { testGolden, testSatItems } from '../../testkit'
import { itemsOf, testSolved } from './data.checks'
import golden from './golden/psda.claims.json'
import def from './psda.claims.items'

testSatItems(def)
testGolden(def, golden)

const part = (re: RegExp, q: string) => {
  const m = re.exec(q)
  if (!m) throw new Error(`${re} is not in: ${q}`)
  return m[1]!
}

const NOW: Record<string, string> = {
  slept: 'sleep', spent: 'spend', had: 'have', walked: 'walk', drank: 'drink', practiced: 'practice', used: 'use', ate: 'eat', lived: 'live', stretched: 'stretch', rested: 'rest', read: 'read',
}

describe('the reason for the right choice is the reason for that choice', () => {
  const reasons = (id: string) => itemsOf(def, id, 400).map((item) => ({ q: richToPlain(item.question), text: richToPlain(item.choices.find((c) => c.right)!.text), why: richToPlain(item.choices.find((c) => c.right)!.why) }))

  it('st.cl-experiment: how the groups were made, and how far it reaches', () => {
    for (const { text, why } of reasons('st.cl-experiment')) {
      if (/^There is a link/.test(text)) expect(why).toMatch(/^They chose for themselves, .* no cause\.$/)
      else {
        expect(why).toMatch(/groups were made at random, .* cause/)
        expect(why).toMatch(/for all /.test(text) ? /random sample/ : /volunteer/)
      }
    }
  })
  it('st.cl-observe: the sample for the one about the sample, the groups for the others', () => {
    for (const { text, why } of reasons('st.cl-observe')) expect(why).toMatch(/^The pattern holds/.test(text) ? /answered an advertisement/ : /^If/.test(text) ? /at random/ : /no cause|not a proven cause/)
  })
  it('st.cl-design: both halves', () => {
    for (const { text, why } of reasons('st.cl-design')) {
      expect(why).toMatch(/^A cause/.test(text) ? /groups were made at random/ : /chose for themselves/)
      expect(why).toMatch(/for all /.test(text) ? /were a random sample/ : /not a random sample/)
    }
  })
  it('st.cl-general: no "it" that points to a step', () => {
    for (const { why } of reasons('st.cl-general')) expect(why).toMatch(/at random/)
  })
})

describe('by another way than the template took: read off the words of the question', () => {
  testSolved(def, 'st.cl-general', (q) => {
    // Chosen at random: the group after "from". Otherwise nobody but the sample.
    const from = /at random from (all .+?) and measured the average/.exec(q)
    if (from) return from[1]!.replace(/^all/, 'All')
    const [, k, them] = /chose the (?:first )?(\d+) (.+?) (?:at|they met at|who signed up)/.exec(q)!
    return `Only the ${k} ${them} ${/easiest to handle/.test(q) ? 'that' : 'who'} were chosen`
  })

  testSolved(def, 'st.cl-experiment', (q) => {
    const thing = part(/^To test (.+?), researchers/, q)
    const measure = part(/average improvement in (.+?) was clearly/, q)
    const them = part(/(?:found|chose) \d+ (.+?) (?:in the region|at random)/, q)
    if (!/were assigned at random/.test(q)) return `There is a link between ${thing} and ${measure}, but the study does not show a cause.`
    const who = /chose \d+ .+ at random from all/.test(q) ? `all ${them} in the region` : `${them} like those in the study`
    return `${thing[0]!.toUpperCase()}${thing.slice(1)} caused an improvement in ${measure}, on average, for ${who}.`
  })

  testSolved(def, 'st.cl-observe', (q) => {
    const n = part(/(\d+)/, q)
    const them = part(/(?:sample of \d+|advertisement asked) (.+?) (?:recorded|to record|took part)/, q).replace(' a ', ' the ')
    if (/assigned at random/.test(q)) return `If ${them} ${part(/at random to (.+?)\./, q)}, that will cause them to ${part(/clearly tended to (.+?) than the other half/, q)}, on average.`
    if (!/random/.test(q)) return `The pattern holds for the ${n} in the sample, and nothing can be said about other ${them}.`
    // The study says what they did, the conclusion what they do.
    const did = part(/those who (.+?) tended to/, q)
    const [first, ...rest] = did.split(' ')
    expect(Object.keys(NOW), q).toContain(first)
    return `Among ${them}, those who ${[NOW[first!], ...rest].join(' ')} tend to ${part(/ tended to (.+?)\./, q)}, but the study does not show the cause.`
  })

  testSolved(def, 'st.cl-design', (q) => {
    const them = part(/ used \d+ (.+?)\./, q)
    const sample = /at random from (?:a list of )?all/.test(q)
    const cause = /assigned at random|toss of a coin|split them at random/.test(q)
    return `${cause ? 'A cause' : 'A link, but not a cause'}, for ${sample ? `all ${them} in the region` : `${them} like those in the study`}`
  })
})

describe('the right choice cannot be told by its shape', () => {
  /** The kinds of choice each template offers, and how many of them are right in a fair share of the questions. */
  const kinds: Record<string, { of: readonly RegExp[]; right: number }> = {
    'st.cl-general': { of: [/^All the .+ at /, /^All (?!the )/, /^Only the /], right: 3 },
    'st.cl-experiment': { of: [/for all .+ in the region\.$/, /like those in the study\.$/, /^There is a link/, /for everyone/], right: 3 },
    'st.cl-observe': { of: [/^Among/, /^The pattern holds/, /^If /], right: 3 },
    'st.cl-design': { of: [/^A cause, for all/, /^A cause, for (?!all)/, /^A link.* for all/, /^A link.* for (?!all)/], right: 4 },
  }
  for (const [id, { of, right }] of Object.entries(kinds)) {
    it(id, () => {
      const count = of.map(() => 0)
      let longest = 0
      const items = itemsOf(def, id, 500)
      for (const item of items) {
        const text = (t: string) => richToPlain(t)
        const answer = text(item.choices.find((c) => c.right)!.text)
        of.forEach((re, k) => (count[k]! += re.test(answer) ? 1 : 0))
        if (item.choices.every((c) => c.right || text(c.text).length < answer.length)) longest++
      }
      if (process.env.SAT_SHOW) console.log(`${id} kinds ${count.join(' / ')}, longest ${longest}`)
      expect(count.filter((n) => n >= 90)).toHaveLength(right)
      expect(Math.max(...count)).toBeLessThanOrEqual(300)
      // The right choice is the longest one in about a quarter of the questions if its length says nothing.
      expect(longest).toBeLessThanOrEqual(250)
    })
  }
})
