import { describe, expect, it } from 'vitest'
import { choiceValue, richToPlain } from '../../rich'
import { testGolden, testSatItems } from '../../testkit'
import { testWritten } from './data.checks'
import golden from './golden/geo.right-triangles-trig.json'
import def from './geo.right-triangles-trig.items'
import { figureOf, itemsOf, lengthOf, near, numbersIn, templateOf, testFigures, testFirst, testPlaces, testSolved } from './geometry.testkit'

testSatItems(def)
testGolden(def, golden)
testFirst(def)
testWritten(def)
testPlaces(def)

const values = (id: string, params: Record<string, unknown>) =>
  templateOf(def, id)
    .build(params)!
    .pool.map((w) => (typeof w.value === 'string' ? choiceValue(w.value)! : typeof w.value === 'number' ? w.value : w.value.n / w.value.d))

describe('worked by hand', () => {
  it('hypotenuse 10, leg 6: 100 − 36 = 64, so 8', () => {
    expect(templateOf(def, 'st.rt-side').build({ t: 0, k: 2, f: 0, c: 2 })!.answer).toBe(8)
    // √136 = 11.66...
    expect(values('st.rt-side', { t: 0, k: 2, f: 0, c: 2 })).toEqual([4, 64, 32, 11.7, 6, 5])
  })

  it('sin(2x + 10)° = cos(3x + 5)°: 5x + 15 = 90, x = 15', () => {
    const built = templateOf(def, 'st.rt-cofunction').build({ a: 2, b: 10, c: 3, d: 5, x: 15 })!
    expect(built.answer).toBe(15)
    // 165/5, 5x, the angle 40°, 75, 35/2 for two 45° angles, 105/5.
    expect(values('st.rt-cofunction', { a: 2, b: 10, c: 3, d: 5, x: 15 })).toEqual([33, 5, 40, 75, 17.5, 21])
  })

  it('side 8: height 4√3, area 16√3', () => {
    expect(richToPlain(templateOf(def, 'st.rt-equilateral').build({ s: 8, u: 'feet' })!.answer as string)).toBe('16√3')
    const root = Math.sqrt(3)
    values('st.rt-equilateral', { s: 8, u: 'feet' }).forEach((v, i) => expect(v).toBeCloseTo([32 * root, 32, 4 * root, 8 * root, 16, 24][i]!, 9))
  })

  it('tan 3/4 with hypotenuse 20: 3-4-5 times 4, so 12', () => {
    const p = { t: 0, f: 0, m: 4, n: ['A', 'B', 'C', 'D', 'E', 'F'] }
    expect(templateOf(def, 'st.rt-similar').build(p)!.answer).toBe(12)
    // The other leg 16, 3 unscaled, 20 · 3/4, 3 + 15, 20 − 16.
    expect(values('st.rt-similar', p)).toEqual([16, 3, 15, 18, 4])
  })
})

describe('the figures', () => {
  for (const id of ['st.rt-ratio', 'st.rt-equilateral']) testFigures(def, id)
})

describe('by another way than the template took', () => {
  testSolved(def, 'st.rt-side', ({ value }, plain) => {
    const [h, a] = numbersIn(plain) as [number, number]
    return near(Math.hypot(a, value), h)
  })

  testSolved(def, 'st.rt-ratio', ({ value }, plain, item) => {
    const spec = figureOf(item)
    const [A, B, C] = spec.points.map((p) => p.id) as [string, string, string]
    const [bc, ac, ab] = numbersIn(plain) as [number, number, number]
    expect([lengthOf(spec, B, C), lengthOf(spec, A, C), lengthOf(spec, A, B)].map((v) => Math.round(v * 1e3) / 1e3), item.ref).toEqual([bc, ac, ab])
    const angle = Math.acos((ab * ab + ac * ac - bc * bc) / (2 * ab * ac))
    return near(value, plain.includes('sin') ? Math.sin(angle) : plain.includes('cos') ? Math.cos(angle) : Math.tan(angle))
  })

  testSolved(def, 'st.rt-cofunction', ({ value }, plain) => {
    const m = /sin\((\d*)x ([+−]) (\d+)\)° = cos\((\d*)x ([+−]) (\d+)\)°/.exec(plain)!
    const angle = (i: number) => Number(m[i] || 1) * value + Number(m[i + 2]) * (m[i + 1] === '+' ? 1 : -1)
    const [one, two] = [angle(1), angle(4)]
    const rad = Math.PI / 180
    return one > 0 && one < 90 && two > 0 && two < 90 && near(Math.sin(one * rad), Math.cos(two * rad))
  })

  testSolved(def, 'st.rt-equilateral', ({ value }, plain) => {
    const s = numbersIn(plain)[0]!
    // Heron.
    return near(value, Math.sqrt(1.5 * s * (0.5 * s) ** 3))
  })

  testSolved(def, 'st.rt-similar', ({ value }, plain) => {
    const [p, q, long] = numbersIn(plain) as [number, number, number]
    return near(value, long * Math.sin(Math.atan2(p, q)))
  })

  it('st.rt-cofunction: the draw finds new numbers, not the ones it falls back on', () => {
    const questions = new Set(itemsOf(def, 'st.rt-cofunction', 300).map((i) => i.question))
    expect(questions.size).toBeGreaterThan(200)
  })
})
