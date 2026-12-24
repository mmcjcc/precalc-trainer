import { describe, expect, it } from 'vitest'
import { rat } from '../../math/kit'
import type { SatItem } from '../../types'
import { testGolden, testSatItems } from '../../testkit'
import { numbersIn, tableOf, templateOf, testPlaces, testSolved, testWritten } from './data.checks'
import golden from './golden/psda.probability.json'
import def from './psda.probability.items'

testSatItems(def)
testGolden(def, golden)
testPlaces(def)
testWritten(def)

describe('worked by hand', () => {
  it('36 under one heading are 3/5 of the row: a fifth is 12, the row is 60, the rest is 24', () => {
    const built = templateOf(def, 'st.pr-missing').build({ q: 5, p: 2, k: 12, c: 0 })!
    expect(built.answer).toBe(24)
    // 36 · 2/5 = 14.4; the row; 36 · 3/2; one fifth; the 36; one less
    expect(built.pool.map((w) => w.value)).toEqual([rat(72, 5), 60, rat(54), 12, 36, 35])
  })

  it('15 red, 6 green, 13 blue: 19 of 34 are not red, 21 of 34 are not blue', () => {
    const built = templateOf(def, 'st.pr-not').build({ a: 15, b: 6, d: 13, c: 0 })!
    expect(built.answer).toEqual(rat(19, 34))
    expect(built.pool[3]!.value).toEqual(rat(21, 34))
  })
})

/** The four counts, read by their headings; the printed totals are added up again. */
function cells(item: SatItem) {
  const { head, rows } = tableOf(item)
  const at = (row: string, col: string) => Number(rows.find((r) => r[0] === row)![head.indexOf(col)])
  const [r1, r2] = [rows[0]![0]!, rows[1]![0]!]
  const [c1, c2] = [head[1]!, head[2]!]
  for (const r of [r1, r2, 'Total']) expect(at(r, 'Total')).toBe(at(r, c1) + at(r, c2))
  for (const c of [c1, c2, 'Total']) expect(at('Total', c)).toBe(at(r1, c) + at(r2, c))
  return { at, r1, r2 }
}

describe('by another way than the template took', () => {
  testSolved(def, 'st.pr-table', (q, item) => {
    const { at, r1, r2 } = cells(item)
    const col = /in the “([^”]+)” column\?/.exec(q)![1]!
    return (at(r1, col) + at(r2, col)) / at('Total', 'Total')
  })
  testSolved(def, 'st.pr-cond', (q, item) => {
    const { at } = cells(item)
    const [, row, col] = /from the “([^”]+)” row\. .* in the “([^”]+)” column\?/.exec(q)!
    return at(row!, col!) / at(row!, 'Total')
  })
  testSolved(def, 'st.pr-missing', (q) => {
    const [, others, p, whole] = /, and (\d+) of them .* is (\d+)\/(\d+)\./.exec(q)!.map(Number)
    // The count x with x / (x + others) = p / whole, found by trying.
    for (let x = 1; x < 1000; x++) if (x * whole! === p! * (x + others!)) return x
    return -1
  })
  testSolved(def, 'st.pr-not', (q) => {
    const [a, b, d] = numbersIn(q)
    return 1 - a! / (a! + b! + d!)
  })
})
