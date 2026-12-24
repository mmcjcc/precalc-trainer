import { describe, expect, it } from 'vitest'
import { testGolden, testSatItems } from '../../testkit'
import { disagreements, mcItems, near, places, plain, read, templateOf, valueOf } from './advanced.checks'
import type { MathTemplate } from '../../math/kit'
import golden from './golden/adv.equivalent-expressions.json'
import def from './adv.equivalent-expressions.items'

testSatItems(def)
testGolden(def, golden)

describe('worked by hand', () => {
  it('4/(x + 2) - 1/(x - 5) is (4x - 20 - x - 2) over the product, 3x - 22', () => {
    const built = (templateOf(def, 'st.ee-combine') as MathTemplate).build({ a: 4, b: 2, c: 1, d: -5 })!
    expect(plain(String(built.answer))).toBe('(3x − 22)/((x + 2)(x − 5))')
    expect(plain(built.solution[1]!)).toBe('Top: 4(x − 5) − (x + 2) = 4x − 20 − x − 2.')
  })

  it('the fourth root of x^6 y^3 is x^(3/2) y^(3/4)', () => {
    const built = (templateOf(def, 'st.ee-root') as MathTemplate).build({ n: 4, a: 6, b: 3 })!
    expect(plain(String(built.answer))).toBe('x^(3/2) · y^(3/4)')
  })
})

describe('solved again from the printed question', () => {
  const POINTS = [-11, -10, 9, 12, 13]

  for (const id of ['st.ee-expand', 'st.ee-subtract', 'st.ee-combine']) {
    it(`${id}: the right choice, and no other, has the same value at five points`, () => {
      expect(
        disagreements(def, id, (choice, item) => {
          const [given] = read(item, /equivalent to (.+?)(?:, where .+)?\?$/)
          return POINTS.every((x) => near(valueOf(given!, { x }), valueOf(choice, { x })))
        }),
      ).toEqual([])
    })
  }

  it('st.ee-root: the same value for x = 2, y = 3 and x = 5, y = 1.7', () => {
    const roots: Record<string, number> = { '': 2, '∛': 3, '⁴': 4, '⁵': 5 }
    expect(
      disagreements(def, 'st.ee-root', (choice, item) => {
        const [index, a, b] = read(item, /equivalent to (∛|⁴|⁵|)√?\(x([⁰¹²³⁴-⁹]*)y([⁰¹²³⁴-⁹]*)\)/)
        const digits = (s: string) => (s === '' ? 1 : Number([...s].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(d)).join('')))
        const written = choice.replace(/⁻?[⁰¹²³⁴-⁹]+/g, (s) => `^(${s.startsWith('⁻') ? '0 - ' : ''}${digits(s.replace('⁻', ''))})`).replace(/y/g, ' · y')
        return [[2, 3], [5, 1.7]].every(([x, y]) =>
          near((x! ** digits(a!) * y! ** digits(b!)) ** (1 / roots[index!]!), valueOf(written.replace(/· +· /g, '· '), { x: x!, y: y! })),
        )
      }),
    ).toEqual([])
  })

  it('st.ee-factor: only the right choice is 0 at a zero of the polynomial', () => {
    expect(
      disagreements(def, 'st.ee-factor', (choice, item) => {
        const [given] = read(item, /a factor of (.+)\?$/)
        const start = valueOf(choice, { x: 0 })
        const zero = -start / (valueOf(choice, { x: 1 }) - start)
        return Math.abs(valueOf(given!, { x: zero })) < 1e-9
      }),
    ).toEqual([])
  })

  it('st.ee-factor: with p and q exchanged, the reason is one that the choice really fails', () => {
    const lead = (f: string) => valueOf(f, { x: 1 }) - valueOf(f, { x: 0 })
    const kinds = { whole: 0, middle: 0 }
    for (const item of mcItems(def, 'st.ee-factor', 400)) {
      const given = read(item, /a factor of (.+)\?$/)[0]!
      const c0 = valueOf(given, { x: 0 })
      const [up, down] = [valueOf(given, { x: 1 }), valueOf(given, { x: -1 })]
      const [a, b] = [(up + down) / 2 - c0, (up - down) / 2]
      for (const c of item.choices.filter((c) => c.slip === 'st_product_terms')) {
        const [choice, why] = [plain(c.text), plain(c.why)]
        const [u, v] = [lead(choice), valueOf(choice, { x: 0 })]
        if (a % u === 0 && c0 % v === 0) {
          // A partner makes both ends right, so only the middle can be the reason.
          const m = /^With .+, the other factor would have to be (.+)\. The middle term is then (.+), not (.+)\.$/.exec(why)
          expect(m, `${item.ref}: ${why}`).not.toBeNull()
          const partner = m![1]!
          for (const x of [2, 5, -3]) {
            const middle = a * x * x + valueOf(m![2]!, { x }) + c0
            expect(near(valueOf(choice, { x }) * valueOf(partner, { x }), middle), item.ref).toBe(true)
          }
          expect(near(valueOf(m![3]!, { x: 1 }), b), item.ref).toBe(true)
          kinds.middle += 1
        } else {
          expect(why, item.ref).toMatch(/^The x-terms have to multiply to .* and the constants to /)
          kinds.whole += 1
        }
      }
    }
    expect(Math.min(kinds.whole, kinds.middle)).toBeGreaterThan(5)
  })

  it('st.ee-identity: with the right k, and no other, the two sides agree', () => {
    expect(
      disagreements(def, 'st.ee-identity', (choice, item) => {
        const [left, right, a, b] = read(item, /equation (.+) = (.+) is true/).flatMap((s, i, all) => {
          if (i === 0) return [s]
          const [, q, r] = /\(ax (. \d+)\)\((\d+)x \+ b\)/.exec(all[0]!)!
          const [, first, last] = /^(\d+)x² \+ kx (. \d+)$/.exec(s)!
          return [s, String(Number(first) / Number(r)), String(valueOf(`0 ${last}`) / valueOf(`0 ${q}`))]
        })
        // Letters side by side are no single letter to the reader: a·x and k·x.
        const spaced = (s: string) => s.replace(/([ak])x/g, '$1 · x')
        return [2, 3, -4].every((x) => {
          const env = { x, a: Number(a), b: Number(b), k: valueOf(choice) }
          return near(valueOf(spaced(left!), env), valueOf(spaced(right!), env))
        })
      }),
    ).toEqual([])
  })
})

it('st.ee-identity: the right answer stands in no place more than 45% of the time', () => {
  expect(Math.max(...places(def, 'st.ee-identity'))).toBeLessThanOrEqual(45)
})
