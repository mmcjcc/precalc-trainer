import { describe, expect, it } from 'vitest'
import { choiceValue, richToPlain } from '../../rich'
import { testGolden, testSatItems } from '../../testkit'
import { testWritten } from './data.checks'
import golden from './golden/geo.area-volume.json'
import def from './geo.area-volume.items'
import { near, numbersIn, templateOf, testFirst, testPlaces, testSolved } from './geometry.testkit'

testSatItems(def)
testGolden(def, golden)
testFirst(def)
testWritten(def)
testPlaces(def)

const values = (id: string, params: Record<string, unknown>) =>
  templateOf(def, id)
    .build(params)!
    .pool.map((w) => (typeof w.value === 'string' ? choiceValue(w.value)! / Math.PI : typeof w.value === 'number' ? w.value : w.value.n / w.value.d))

describe('worked by hand', () => {
  it('a 10 by 8 garden with a 2-foot path: 14 by 12 is 168, less 80 is 88', () => {
    const built = templateOf(def, 'st.av-path').build({ L: 10, W: 8, w: 2, c: 2 })!
    expect(built.answer).toBe(88)
    // One side only: 12 · 10 − 80. No corners: 2 · 18 · 2. The whole: 168. The garden: 80. Corners twice: 28 + 28 + 24 + 24.
    expect(values('st.av-path', { L: 10, W: 8, w: 2, c: 2 })).toEqual([40, 72, 168, 80, 104])
  })

  it('a can 10 across and 7 high: 25 · 7 = 175', () => {
    expect(richToPlain(templateOf(def, 'st.av-cylinder').build({ r: 5, h: 7, c: 0 })!.answer as string)).toBe('175π')
    // d² · 7, d · 7, 5 · 7, both bases, and all of the surface: 50 + 70.
    expect(values('st.av-cylinder', { r: 5, h: 7, c: 0 }).map(Math.round)).toEqual([700, 70, 35, 350, 120])
  })

  it('a silo of radius 3 and height 10: 90 and 18 make 108', () => {
    expect(richToPlain(templateOf(def, 'st.av-silo').build({ r: 3, h: 10, c: 0 })!.answer as string)).toBe('108π')
    // A whole sphere 36, none, 2/3 of 9, a cylinder 27, a cone 9.
    expect(values('st.av-silo', { r: 3, h: 10, c: 0 }).map(Math.round)).toEqual([126, 90, 96, 117, 99])
  })

  it('areas 4 to 9, volume 16: lengths 2 to 3, volumes 8 to 27, so 54', () => {
    expect(templateOf(def, 'st.av-similar').build({ p: 2, q: 3, k: 2, s: ['cones', 'cone'] })!.answer).toBe(54)
    // 16 · 9/4, 16 · 3/2, 16 · 729/64, 16 + 5, 16 · 9/2, 16 · 81/16, 16 · 27.
    expect(values('st.av-similar', { p: 2, q: 3, k: 2, s: ['cones', 'cone'] })).toEqual([36, 24, 182.25, 21, 72, 81, 432])
  })
})

describe('by another way than the template took', () => {
  testSolved(def, 'st.av-path', ({ value }, plain) => {
    const [L, W, w] = numbersIn(plain) as [number, number, number]
    let squares = 0
    for (let x = -w; x < L + w; x++) for (let y = -w; y < W + w; y++) if (x < 0 || x >= L || y < 0 || y >= W) squares += 1
    return squares === value
  })

  testSolved(def, 'st.av-rect', ({ value }, plain) => {
    const times = ['twice', 'three', 'four', 'five', 'six'].findIndex((t) => plain.includes(t)) + 2
    const P = numbersIn(plain)[0]!
    for (let w = 1; w < P; w++) if (w + w + times * w + times * w === P) return value === w * times * w
    return false
  })

  /** Thin slices, stacked. */
  const stacked = (height: number, radiusSquared: (z: number) => number) => {
    const n = 2000
    let sum = 0
    for (let i = 0; i < n; i++) sum += Math.PI * radiusSquared(((i + 0.5) * height) / n) * (height / n)
    return sum
  }

  testSolved(def, 'st.av-cylinder', ({ value }, plain) => {
    const [d, h] = numbersIn(plain) as [number, number]
    return near(value, stacked(h, () => (d / 2) ** 2))
  })

  testSolved(def, 'st.av-silo', ({ value }, plain) => {
    const [r, h] = numbersIn(plain) as [number, number]
    return Math.abs(value - stacked(h, () => r * r) - stacked(r, (z) => r * r - z * z)) < 0.01
  })

  testSolved(def, 'st.av-similar', ({ value }, plain) => {
    const [small, large, V] = numbersIn(plain) as [number, number, number]
    // Two similar boxes with these volumes: their surfaces are in the ratio of the printed areas.
    return near(Math.cbrt(value) ** 2 / Math.cbrt(V) ** 2, large / small)
  })

  testSolved(def, 'st.av-cube', ({ value }, plain) => near(6 * Math.cbrt(value) ** 2, numbersIn(plain)[0]!))
})
