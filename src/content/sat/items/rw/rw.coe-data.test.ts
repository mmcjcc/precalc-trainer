import { describe, expect, it } from 'vitest'
import { makeRng } from '../../../rng'
import { bankRowProblems, testSatFrames, testSatItems } from '../../testkit'
import bank from './bank/rw.coe-data.1.json'
import reviews from './review/rw.coe-data.frames.json'
import { SCENARIOS, SCENARIOS_WAITING } from './rw.coe-data.scenarios'
import def, { drawCells, scenarioProblems, scenarioRow } from './rw.coe-data.items'

testSatItems(def)

const SEEDS = Array.from({ length: 300 }, (_, k) => 7919 * (k + 1))
/** Every scenario on every seed, the ones in use and the ones that wait for a reader. */
const ALL = [...SCENARIOS, ...SCENARIOS_WAITING]
const all = ALL.flatMap((s) => SEEDS.map((seed) => ({ s, seed, c: drawCells(s, makeRng(seed)) })))
const unique = (list: string[]) => [...new Set(list)]

describe('the scenarios', () => {
  it('make up the launch set together with the rows of the bank', () => {
    const levels = [...SCENARIOS.map((s) => `${s.pool} ${s.level}`), ...bank.map((r) => `${r.pool} ${r.difficulty}`)]
    const count = (key: string) => levels.filter((l) => l === key).length
    // The launch had 3, 3 and 3; the second batch adds one of each.
    expect([1, 2, 3].map((l) => count(`test ${l}`))).toEqual([4, 4, 4])
    // The launch asks for 2, 2 and 1. The generator needs a medium one of its own in practice, beside the two rows. The second batch adds 2 and 2;
    // its hard one waits for a second reader.
    expect([1, 2, 3].map((l) => count(`practice ${l}`))).toEqual([4, 5, 1])
    const ids = [...ALL.map((s) => s.id), ...bank.map((r) => r.id)]
    const keys = [...ALL.map((s) => s.key), ...bank.map((r) => r.topicKey)]
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('give right choices that hold and wrong ones that fail in the way they say, on 300 seeds', () => {
    expect(unique(all.flatMap(({ s, c }) => scenarioProblems(s, c).map((p) => `${s.key}: ${p}`))).slice(0, 10)).toEqual([])
  })

  it('quote no number in a choice that is not checked against the picture', () => {
    const loose = all.flatMap(({ s, c }) => {
      // Years and hours are names of rows and columns.
      const names = [...s.picture.rows, ...s.picture.columns].flatMap((n) => n.match(/\d+/g) ?? [])
      return [s.right(c), ...s.wrong(c)].flatMap((r) => {
        const known = new Set([...r.cites.map(([, , v]) => String(v)), ...(r.other ?? []).map(String), ...names])
        return (r.text.match(/\d+/g) ?? []).filter((n) => !known.has(n)).map((n) => `${s.key}: ${n} in "${r.text}"`)
      })
    })
    expect(loose.slice(0, 5)).toEqual([])
  })

  it('draw graphs that can be read: every value on a line of the grid or halfway between two', () => {
    const off = all.flatMap(({ s, c }) => {
      const p = s.picture
      if (p.kind === 'table') return []
      return c.flat().filter((v) => v < p.y.min || v > p.y.max || (2 * (v - p.y.min)) % p.y.step !== 0).map((v) => `${s.key}: ${v}`)
    })
    expect(unique(off)).toEqual([])
  })

  it('follow the rules for authored items, with a passage of 50 to 120 units', () => {
    const problems = all.flatMap(({ s, c }) => {
      const row = scenarioRow(s, c)
      const length = s.text.replace('______', s.right(c).text).length / 6
      return [...bankRowProblems(row), ...(length < 50 || length > 120 ? [`${length.toFixed(0)} units`] : [])].map((p) => `${s.key}: ${p}`)
    })
    expect(unique(problems)).toEqual([])
  })

  it('do not make the right choice the longest in more than a third of the questions', () => {
    const longest = all.filter(({ s, c }) => s.wrong(c).every((w) => w.text.length < s.right(c).text.length))
    expect(longest.length / all.length).toBeLessThanOrEqual(0.35)
  })

  it('give each scenario many sets of numbers', () => {
    const few = ALL.filter((s) => new Set(all.filter((x) => x.s === s).map((x) => JSON.stringify(x.c))).size < 4)
    expect(few.map((s) => s.key)).toEqual([])
  })
})

const records = reviews as Record<string, { status: string; v: number }>
const waiting = new Set(SCENARIOS_WAITING.map((s) => s.key))
testSatFrames('rw.coe-data', SCENARIOS, Object.fromEntries(Object.entries(records).filter(([key]) => !waiting.has(key))))

it('keep out of the app what too few readers have passed', () => {
  expect(SCENARIOS_WAITING.filter((x) => records[x.key]?.status === 'passed' && records[x.key]?.v === x.v).map((x) => `${x.key} has passed: move it up`)).toEqual([])
})
