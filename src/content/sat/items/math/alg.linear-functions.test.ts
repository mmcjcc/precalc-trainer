import { describe, expect, it } from 'vitest'
import { choiceValue, richToPlain } from '../../rich'
import { testGolden, testSatItems } from '../../testkit'
import golden from './golden/alg.linear-functions.json'
import def from './alg.linear-functions.items'
import { mcItems, read, template, testPlaces } from './algebra.testkit'

testSatItems(def)
testGolden(def, golden)

describe('worked by hand', () => {
  it('f(2) = 3 and f(4) = 7: 2 for each unit, so f(9) = 3 + 7 · 2 = 17', () => {
    const built = template(def, 'st.lf-twopoints').build({ p: 2, run: 2, m: 2, q: 3, j: 5 })!
    expect(richToPlain(built.question)).toBe('The function f is linear, with f(2) = 3 and f(4) = 7. What is the value of f(9)?')
    expect(built.answer).toEqual({ n: 17, d: 1 })
    // 4 for each unit: 3 + 28. Down: 3 − 14. Only 2 · 9. From f(4) but 7 units: 7 + 14. From f(2) but 5 units: 3 + 10.
    expect(built.pool.map((w) => choiceValue(typeof w.value === 'object' ? String(w.value.n) : String(w.value)))).toEqual([31, -11, 18, 21, 13])
  })

  it('f(x + 5) = f(x) − 4, f(3) = 10: 3, 8, 13 is two steps, so f(13) = 2', () => {
    const built = template(def, 'st.lf-step').build({ k: 5, d: -4, p: 3, q: 10, j: 2 })!
    expect(richToPlain(built.question)).toBe('For the linear function f, f(x + 5) = f(x) − 4 for every value of x, and f(3) = 10. What is the value of f(13)?')
    expect(built.answer).toBe(2)
    expect(richToPlain(built.pool[3]!.why)).toBe('3, 8 and 13 are 3 numbers, but there are only 2 steps between them.')
  })

  it('240 liters, 5 lost every 3 minutes', () => {
    const built = template(def, 'st.lf-model').build({ V: 240, w: 5, n: 3, c: 0 })!
    expect(richToPlain(built.answer as string)).toBe('f(t) = 240 − (5/3)t')
  })
})

it('st.lf-meaning: nobody rides a bicycle at 3 kilometers an hour', () => {
  expect(mcItems(def, 'st.lf-meaning', 300).filter((i) => /cyclist/.test(richToPlain(i.question)))).toEqual([])
})

describe('by another way than the template took', () => {
  const rule = (text: string) => {
    const m = /= (−?\d*)x(?: ([+−]) (\d+))?$/.exec(text)!
    const slope = m[1] === '' ? 1 : m[1] === '−' ? -1 : read(m[1]!)
    return (x: number) => slope * x + (m[2] ? read((m[2] === '−' ? '−' : '') + m[3]!) : 0)
  }

  it('st.lf-table: only the right equation gives every column of the printed table', () => {
    for (const item of mcItems(def, 'st.lf-table')) {
      const s = item.stimulus[0]!
      if (s.kind !== 'figure' || s.figure.kind !== 'table') throw new Error('no table')
      const [xs, ys] = [s.figure.spec.head.slice(1).map(read), s.figure.spec.rows[0]!.slice(1).map(read)]
      for (const c of item.choices) expect(xs.every((x, i) => rule(richToPlain(c.text))(x) === ys[i]), `${item.ref}: ${c.text}`).toBe(c.right)
    }
  })

  it('st.lf-twopoints: the three points stand on one line', () => {
    for (const item of mcItems(def, 'st.lf-twopoints')) {
      const m = /f\((\d+)\) = (−?\d+) and f\((\d+)\) = (−?\d+)\..*f\((\d+)\)/.exec(richToPlain(item.question))!
      const [p, q, r, s, u] = m.slice(1).map(read) as [number, number, number, number, number]
      for (const c of item.choices) expect((choiceValue(c.text)! - q) * (r - p) === (s - q) * (u - p), item.ref).toBe(c.right)
    }
  })

  it('st.lf-step: counted up one step at a time', () => {
    for (const item of mcItems(def, 'st.lf-step')) {
      const m = /f\(x \+ (\d+)\) = f\(x\) ([+−]) (\d+) .*f\((\d+)\) = (−?\d+)\..*f\((\d+)\)/.exec(richToPlain(item.question))!
      let [x, y] = [read(m[4]!), read(m[5]!)]
      for (; x < read(m[6]!); x += read(m[1]!)) y += (m[2] === '+' ? 1 : -1) * read(m[3]!)
      expect(choiceValue(item.choices.find((c) => c.right)!.text), item.ref).toBe(y)
    }
  })

  it('st.lf-model: at the end of the first stretch exactly the stated amount is gone, for the right function only', () => {
    for (const item of mcItems(def, 'st.lf-model')) {
      const [V, w, n] = [...richToPlain(item.question).matchAll(/\d+/g)].map((m) => Number(m[0])) as [number, number, number]
      for (const c of item.choices) {
        const m = /= (\d+) ([+−]) (.*)t$/.exec(richToPlain(c.text))!
        const at = read(m[1]!) + ((m[2] === '−' ? -1 : 1) * (m[3] === '' ? 1 : read(m[3]!)) * n)
        expect(Math.abs(at - (V - w)) < 1e-9, `${item.ref}: ${c.text}`).toBe(c.right)
      }
    }
  })
})

testPlaces(def)
