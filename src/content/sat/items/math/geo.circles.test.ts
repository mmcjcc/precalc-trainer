import { describe, expect, it } from 'vitest'
import { choiceValue, richToPlain } from '../../rich'
import { testGolden, testSatItems } from '../../testkit'
import { testWritten } from './data.checks'
import golden from './golden/geo.circles.json'
import def from './geo.circles.items'
import { angleAt, figureOf, near, numbersIn, templateOf, testFigures, testFirst, testPlaces, testSolved } from './geometry.testkit'

testSatItems(def)
testGolden(def, golden)
testFirst(def)
testWritten(def)
testPlaces(def, ['st.ci-read', 'st.ci-radians'])

const values = (id: string, params: Record<string, unknown>) =>
  templateOf(def, id)
    .build(params)!
    .pool.map((w) => (typeof w.value === 'string' ? choiceValue(w.value)! / Math.PI : typeof w.value === 'number' ? w.value : w.value.n / w.value.d))

describe('worked by hand', () => {
  it('x² + y² − 6x + 8y − 11 = 0: add 9 and 16, radius √36 = 6', () => {
    const built = templateOf(def, 'st.ci-complete').build({ h: 3, k: -4, r: 6 })!
    expect(richToPlain(built.question)).toBe('What is the radius of the circle x² + y² − 6x + 8y − 11 = 0 in the xy-plane?')
    expect(built.answer).toBe(6)
    expect(values('st.ci-complete', { h: 3, k: -4, r: 6 })).toEqual([36, 12, 7, 11, 3, 4, 3])
  })

  it('150° of a circumference of 48: 5/12 of it is 20', () => {
    const built = templateOf(def, 'st.ci-arc').build({ t: 150, k: 4 })!
    expect(built.answer).toBe(20)
    expect(values('st.ci-arc', { t: 150, k: 4 })).toEqual([28, 40, 150, 10, 4, 8])
    // 60° of 48: six arcs of 8. The radius, 48 ÷ 2π, is about 8 too, so the kit drops it here.
    expect(values('st.ci-arc', { t: 60, k: 8 })).toEqual([40, 16, 60, 4, 8, 6])
  })

  it('120° with radius 6: a third of 36π is 12π', () => {
    expect(richToPlain(templateOf(def, 'st.ci-sector').build({ r: 6, t: 120 })!.answer as string)).toBe('12π')
    values('st.ci-sector', { r: 6, t: 120 }).forEach((v, i) => expect(v).toBeCloseTo([4, 36, 24, 2, 24][i]!, 9))
  })

  it('the upside-down factor is printed so that π cannot be read as a factor on top', () => {
    const built = templateOf(def, 'st.ci-radians').build({ t: 175 })!
    expect(richToPlain(built.answer as string)).toBe('35π/36')
    expect(richToPlain(built.pool[2]!.value as string)).toBe('36/(35 π)')
  })
})

describe('the figures', () => {
  for (const id of ['st.ci-arc', 'st.ci-sector']) testFigures(def, id)
})

describe('by another way than the template took', () => {
  testSolved(def, 'st.ci-read', ({ text }, plain) => {
    const m = /\(x ([+−]) (\d+)\)² \+ \(y ([+−]) (\d+)\)² = (\d+)/.exec(plain)!
    const [, a, b, r] = /Center \((−?\d+), (−?\d+)\), radius (\d+)/.exec(text)!.map((v) => Number(v.replace('−', '-'))) as [number, number, number, number]
    // Four points of the circle the choice describes, put into the equation.
    return [[a + r, b], [a - r, b], [a, b + r], [a, b - r]].every(([x, y]) => (x! + Number(m[1] === '+' ? m[2] : -m[2]!)) ** 2 + (y! + Number(m[3] === '+' ? m[4] : -m[4]!)) ** 2 === Number(m[5]))
  })

  testSolved(def, 'st.ci-complete', ({ value }, plain) => {
    const left = /circle (.+) = 0/.exec(plain)![1]!.replace(/ /g, '').replace(/−/g, '-')
    const m = /^x²\+y²([+-]\d+)x([+-]\d+)y([+-]\d+)$/.exec(left)!.slice(1).map(Number) as [number, number, number]
    // The left side is smallest at the center, where it is minus the square of the radius.
    let least = Infinity
    for (let x = -9; x <= 9; x++) for (let y = -9; y <= 9; y++) least = Math.min(least, x * x + y * y + m[0] * x + m[1] * y + m[2])
    return near(value * value, -least)
  })

  testSolved(def, 'st.ci-arc', ({ value }, plain, item) => {
    const spec = figureOf(item)
    return Math.abs(value - (numbersIn(plain)[0]! * angleAt(spec, 'A', 'O', 'B')) / 360) < 0.01
  })

  testSolved(def, 'st.ci-sector', ({ value }, plain, item) => {
    const spec = figureOf(item)
    const [r, t] = numbersIn(plain) as [number, number]
    const small = angleAt(spec, 'A', 'O', 'B')
    // The shaded sector runs counterclockwise from B to A.
    const shaded = t < 180 ? small : 360 - small
    expect(Math.abs(shaded - t) < 0.01, item.ref).toBe(true)
    return near(value / (Math.PI * r * r), t / 360)
  })

  testSolved(def, 'st.ci-radians', ({ text }, plain) => {
    const m = /^(\d*)(π)?(?:\/(?:\((\d+) π\)|(\d+)|(π)))?$/.exec(text)!
    const v = (Number(m[1] || 1) * (m[2] ? Math.PI : 1)) / (m[3] ? Number(m[3]) * Math.PI : m[5] ? Math.PI : Number(m[4] ?? 1))
    return near((v * 180) / Math.PI, numbersIn(plain)[0]!)
  })

  testSolved(def, 'st.ci-tangent', ({ value }, plain) => {
    const [h, k, p, q] = plain.match(/−?\d+/g)!.map((v) => Number(v.replace('−', '-'))) as [number, number, number, number]
    // The line through (p, q) with this slope keeps the whole radius away from the center.
    return near(Math.abs(value * (h - p) - (k - q)) / Math.hypot(value, 1), Math.hypot(h - p, k - q))
  })
})
