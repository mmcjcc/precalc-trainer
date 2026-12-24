import { describe, expect, it } from 'vitest'
import { richToPlain } from '../../rich'
import { testGolden, testSatItems } from '../../testkit'
import { testWritten } from './data.checks'
import golden from './golden/geo.lines-angles-triangles.json'
import def from './geo.lines-angles-triangles.items'
import { angleAt, areaOf, figureOf, lengthOf, near, numbersIn, templateOf, testFigures, testFirst, testPlaces, testSolved } from './geometry.testkit'

testSatItems(def)
testGolden(def, golden)
testFirst(def)
testWritten(def)
testPlaces(def)

const values = (id: string, params: Record<string, unknown>) =>
  templateOf(def, id)
    .build(params)!
    .pool.map((w) => (typeof w.value === 'object' ? w.value.n / w.value.d : (w.value as number)))

describe('worked by hand', () => {
  it('(5x + 10)° and 110° at corresponding places: 5x = 100, x = 20', () => {
    const built = templateOf(def, 'st.la-parallel').build({ t: 0, a: 5, b: 10, x: 20 })!
    expect(built.answer).toBe(20)
    // 70 − 10 over 5; the angle; 120 over 5; 5x; 110/5 − 10; 110/5.
    expect(values('st.la-parallel', { t: 0, a: 5, b: 10, x: 20 })).toEqual([12, 110, 24, 100, 12, 22])
  })

  it('AD = 4, DB = 8, DE = 5: ABC is 3 times as large, so BC = 15', () => {
    expect(templateOf(def, 'st.la-similar').build({ ad: 4, db: 8, de: 5 })!.answer).toBe(15)
    // 5 · 8/4, 5 + 8, 5/3, 5 · 12/8, 5 · 12, 5 · 9.
    expect(values('st.la-similar', { ad: 4, db: 8, de: 5 })).toEqual([10, 13, 1.7, 7.5, 60, 45])
  })

  it('apex 40°: base angles 70°, so 110°', () => {
    expect(templateOf(def, 'st.la-isosceles').build({ a: 40, w: ['ABC', 'A', 'B', 'C', 'D'] })!.answer).toBe(110)
    expect(values('st.la-isosceles', { a: 40, w: ['ABC', 'A', 'B', 'C', 'D'] })).toEqual([70, 140, 40, 160, 145, 80])
  })

  it('sides 6 and 9, perimeter 20: 20 · 3/2 = 30', () => {
    const p = { p: 2, q: 3, k: 7, s: 3 }
    expect(templateOf(def, 'st.la-perimeter').build(p)!.answer).toBe(30)
    // 20 + 3, 20 · 9/4, 20 · 2/3, 20 + 9, 20 · 9, 20 · 3, 9 · 3.
    expect(values('st.la-perimeter', p)).toEqual([23, 45, 40 / 3, 29, 180, 60, 27])
  })

  it('AD to DB is 1 to 2 and ADE is 5: ABC is 45, so 40 is left', () => {
    expect(templateOf(def, 'st.la-area').build({ p: 1, q: 2, k: 5 })!.answer).toBe(40)
    expect(values('st.la-area', { p: 1, q: 2, k: 5 })).toEqual([45, 10, 20, 15, 50])
  })
})

describe('the figures', () => {
  for (const id of ['st.la-parallel', 'st.la-exterior', 'st.la-similar', 'st.la-isosceles', 'st.la-area']) testFigures(def, id)
})

/** Measured in a drawing whose points are kept to four decimal places. */
const close = (a: number, b: number) => Math.abs(a - b) < 0.02

describe('measured in the figure', () => {
  testSolved(def, 'st.la-parallel', ({ value }, plain, item) => {
    const spec = figureOf(item)
    const [, a, sign, b, other] = /\((\d+)x ([+−]) (\d+)\)° and (\d+)°/.exec(plain)!
    const [one, two] = spec.angles!.map((m) => angleAt(spec, m.from, m.vertex, m.to)) as [number, number]
    expect(close(two, Number(other)), item.ref).toBe(true)
    expect(plain.includes('same-side') ? close(one + two, 180) : close(one, two), item.ref).toBe(true)
    return close(Number(a) * value + Number(b) * (sign === '+' ? 1 : -1), one)
  })

  testSolved(def, 'st.la-exterior', ({ value }, plain, item) => {
    const spec = figureOf(item)
    const [e, a] = numbersIn(plain) as [number, number]
    expect(close(angleAt(spec, 'A', 'C', 'D'), e) && close(angleAt(spec, 'B', 'A', 'C'), a), item.ref).toBe(true)
    return close(angleAt(spec, 'A', 'B', 'C'), value)
  })

  testSolved(def, 'st.la-similar', ({ value }, plain, item) => {
    const spec = figureOf(item)
    const [ad, db, de] = numbersIn(plain) as [number, number, number]
    expect(close(lengthOf(spec, 'A', 'D'), ad) && close(lengthOf(spec, 'D', 'B'), db) && close(lengthOf(spec, 'D', 'E'), de), item.ref).toBe(true)
    return close(lengthOf(spec, 'B', 'C'), value)
  })

  testSolved(def, 'st.la-isosceles', ({ value }, _plain, item) => {
    const spec = figureOf(item)
    const [A, B, C, D] = spec.points.map((p) => p.id) as [string, string, string, string]
    expect(near(lengthOf(spec, A, B), lengthOf(spec, A, C)), item.ref).toBe(true)
    return close(angleAt(spec, A, C, D), value)
  })

  testSolved(def, 'st.la-area', ({ value }, plain, item) => {
    const spec = figureOf(item)
    const [p, q, T] = numbersIn(plain) as [number, number, number]
    expect(close(lengthOf(spec, 'A', 'D') * q, lengthOf(spec, 'D', 'B') * p), item.ref).toBe(true)
    return Math.abs((T * areaOf(spec, ['D', 'B', 'C', 'E'])) / areaOf(spec, ['A', 'D', 'E']) - value) < 0.1
  })

  testSolved(def, 'st.la-perimeter', ({ value }, plain) => {
    const [ab, de, P] = numbersIn(plain) as [number, number, number]
    // A triangle with these numbers, side by side with its copy.
    const sides = [ab, (P - ab) * 0.45, (P - ab) * 0.55]
    return near(sides.reduce((sum, s) => sum + (s / ab) * de, 0), value)
  })
})

describe('words', () => {
  it('st.la-parallel: a negative constant is undone by adding', () => {
    const texts = (b: number) => templateOf(def, 'st.la-parallel').build({ t: 0, a: 4, b, x: 20 })!.pool.map((w) => richToPlain(w.why)).join(' ')
    expect(texts(-8)).toContain('4x − 8 = 72: add 8 to both sides.')
    expect(texts(-8)).toContain('Add 8 to both sides first.')
    expect(texts(-8)).not.toMatch(/take \(/i)
    expect(texts(8)).toContain('4x + 8 = 88: take 8 from both sides.')
  })
})
