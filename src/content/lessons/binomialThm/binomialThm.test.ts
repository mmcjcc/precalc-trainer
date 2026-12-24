/** The binomial theorem: the kit's standard tests, every case worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, readPlain, solveAgain } from '@/content/parts/testing'
import { makeRng } from '@/content/rng'
import { BINOMIAL } from '.'
import { expandDraft } from './expand'
import { TERM, termDraft } from './term'

lessonContract(BINOMIAL, {
  repeats: {
    'bn.expand/a': { max: 0.5, reason: 'the powers are 3, 4 and 5, so there are only three rows to ask for' },
    'bn.term/a': { max: 0.35, reason: 'r is a whole number from 2 to 7, and the small ones fit every power' },
    'bn.term/b': { max: 0.2, reason: 'the rows of Pascal’s triangle for 5 to 9 hold few numbers, and most of them twice' },
  },
})

describe('bn.expand, by hand', () => {
  it('(x + 2)⁴', () =>
    expectDraft(expandDraft({ a: 1, b: 2, n: 4 }), { a: '1, 4, 6, 4, 1', b: 'x^4 + 8x^3 + 24x^2 + 32x + 16' }, {
      a: { bn_row_off: '1, 3, 3, 1' },
      b: { power_over_sum: 'x^4 + 16', bn_coefficients_missing: 'x^4 + 2x^3 + 4x^2 + 8x + 16', bn_inner_not_raised: 'x^4 + 8x^3 + 12x^2 + 8x + 2' },
    }))
  it('(2x − 1)³', () =>
    expectDraft(expandDraft({ a: 2, b: -1, n: 3 }), { a: '1, 3, 3, 1', b: '8x^3 - 12x^2 + 6x - 1' }, {
      a: { bn_row_off: '1, 2, 1' },
      b: { power_over_sum: '8x^3 - 1', bn_coefficients_missing: '8x^3 - 4x^2 + 2x - 1', bn_inner_not_raised: '2x^3 - 6x^2 + 6x - 1', bn_signs_lost: '8x^3 + 12x^2 + 6x + 1' },
    }))
  it('(x − 3)⁵', () =>
    expectDraft(expandDraft({ a: 1, b: -3, n: 5 }), { a: '1, 5, 10, 10, 5, 1', b: 'x^5 - 15x^4 + 90x^3 - 270x^2 + 405x - 243' }, {
      a: { bn_row_off: '1, 4, 6, 4, 1' },
      b: {
        power_over_sum: 'x^5 - 243',
        bn_coefficients_missing: 'x^5 - 3x^4 + 9x^3 - 27x^2 + 81x - 243',
        bn_inner_not_raised: 'x^5 - 15x^4 + 30x^3 - 30x^2 + 15x - 3',
        bn_signs_lost: 'x^5 + 15x^4 + 90x^3 + 270x^2 + 405x + 243',
      },
    }))
  it('(x + 2y)³', () =>
    expectDraft(expandDraft({ a: 1, b: 2, n: 3, y: true }), { a: '1, 3, 3, 1', b: 'x^3 + 6x^2 y + 12x y^2 + 8y^3' }, {
      a: { bn_row_off: '1, 2, 1' },
      b: { power_over_sum: 'x^3 + 8y^3', bn_coefficients_missing: 'x^3 + 2x^2 y + 4x y^2 + 8y^3', bn_inner_not_raised: 'x^3 + 6x^2 y + 6x y^2 + 2y^3' },
    }))
  it('turns the power typed again back without counting it', () => {
    const part = expandDraft({ a: 1, b: 2, n: 4 }).parts[1]!
    expect(gradePart(part, { b: '(x + 2)^4' }).verdict).toBe('invalid')
    expect(gradePart(part, { b: 'x^4 + 4*2x^3 + 24x^2 + 32x + 16' }).verdict).toBe('invalid')
  })
})

describe('bn.term, by hand', () => {
  it('x³ in (x + 2)⁷', () =>
    expectDraft(termDraft({ a: 1, b: 2, n: 7 }, 4, 'power'), { a: '4', b: '35', c: '560' }, { a: { bn_r_is_power: '3' }, b: { bn_permutation: '840' }, c: { bn_wrong_r: '280', bn_power_dropped: '35', bn_inner_not_raised: '70' } }))
  it('x² in (2x − 3)⁵', () =>
    expectDraft(termDraft({ a: 2, b: -3, n: 5 }, 3, 'power'), { a: '3', b: '10', c: '-1080' }, { a: { bn_r_is_power: '2' }, b: { bn_permutation: '60' }, c: { bn_wrong_r: '720', bn_power_dropped: '10', bn_inner_not_raised: '-60', bn_signs_lost: '1080' } }))
  it('the fourth term of (x − 2)⁸', () =>
    expectDraft(termDraft({ a: 1, b: -2, n: 8 }, 3, 'place'), { a: '3', b: '56', c: '-448' }, { a: { bn_term_number_as_r: '4' }, b: { bn_permutation: '336' }, c: { bn_wrong_r: '1120', bn_power_dropped: '56', bn_inner_not_raised: '-112', bn_signs_lost: '448' } }))
  it('x⁴ in (3x + 1)⁶', () =>
    expectDraft(termDraft({ a: 3, b: 1, n: 6 }, 2, 'power'), { a: '2', b: '15', c: '1215' }, { a: { bn_r_is_power: '4' }, b: { bn_permutation: '30' }, c: { bn_wrong_r: '135', bn_power_dropped: '15', bn_inner_not_raised: '45' } }))
})

describe('inner numbers that were not raised', () => {
  const [b, c] = [(text: string) => ({ b: { bn_inner_not_raised: text } }), (text: string) => ({ c: { bn_inner_not_raised: text } })]
  it('with the minus sign left on every term', () => {
    expectDraft(expandDraft({ a: 1, b: -4, n: 4 }), {}, b('x^4 - 16x^3 - 24x^2 - 16x - 4'))
    expectDraft(expandDraft({ a: 1, b: -4, n: 4 }), {}, b('x^4 - 16x^3 + 24x^2 - 16x + 4'))
    expectDraft(expandDraft({ a: 2, b: -1, n: 3 }), {}, b('2x^3 - 6x^2 - 6x - 1'))
    // 10 · 3 · (−4)
    expectDraft(termDraft({ a: 3, b: -4, n: 5 }, 2, 'place'), {}, c('-120'))
  })
  it('only the number in front of x', () => {
    expectDraft(expandDraft({ a: 3, b: 4, n: 3 }), {}, b('3x^3 + 36x^2 + 144x + 64'))
    expectDraft(expandDraft({ a: 3, b: -2, n: 3 }), {}, b('3x^3 - 18x^2 + 36x - 8'))
    // 10 · 3 · 16
    expectDraft(termDraft({ a: 3, b: -4, n: 5 }, 2, 'place'), {}, c('480'))
  })
})

it('names the term by its place only when the next term has a number of another size', () => {
  const drawn = Array.from({ length: 2000 }, (_, seed) => TERM.draw(makeRng(seed), seed)).flatMap((d) => (d?.params!.variant === 'by its place' ? [d] : []))
  expect(drawn.length).toBeGreaterThan(300)
  const same = drawn.filter((draft) => {
    const { a, b, n, r } = draft.params as { a: number; b: number; n: number; r: number }
    const c = multiplied(a, b, n)
    return Math.abs(c[r]!) === Math.abs(c[r + 1]!)
  })
  expect(same.map((d) => d.prompt)).toEqual([])
})

it('finds nCr from MATH with three presses to the right: on the TI-84 Plus CE, one to the left is FRAC', () => {
  for (const { calc } of [expandDraft({ a: 1, b: 2, n: 4 }), termDraft({ a: 1, b: 2, n: 7 }, 4, 'power')]) {
    expect(calc!.ti84[0]!.keys).toMatch(/MATH → ►►► PROB → 3:nCr/)
    expect(calc!.ti84[0]!.keys).not.toMatch(/◄/)
  }
})

// --- solved again from the printed words, by multiplying brackets and none of the lesson's code ----------------------

/** The two inner numbers and the power of the printed binomial. */
function printed(prompt: string): { a: number; b: number; n: number; y: boolean } {
  const m = /\((\d*)x ?([+-]) ?(\d*)(y?)\)\^(\d)/.exec(readPlain(prompt))!
  return { a: Number(m[1] || 1), b: (m[2] === '-' ? -1 : 1) * Number(m[3] || 1), n: Number(m[5]), y: m[4] === 'y' }
}

/** The coefficients from the highest power down, one bracket multiplied in at a time. */
function multiplied(a: number, b: number, n: number): number[] {
  let out = [1]
  for (let k = 0; k < n; k++) out = [...out, 0].map((c, i) => c * a + (i > 0 ? out[i - 1]! * b : 0))
  return out
}

solveAgain(BINOMIAL, 'bn.expand', (p) => {
  const { a, b, n, y } = printed(p.prompt)
  return { a: multiplied(1, 1, n), b: multiplied(a, b, n).map((c, r) => `(${c})x^${n - r}${y ? `*y^${r}` : ''}`).join(' + ').replace(/\*?[xy]\^0/g, '') }
})

const PLACES = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth']

solveAgain(BINOMIAL, 'bn.term', (p) => {
  const { a, b, n } = printed(p.prompt)
  const s = readPlain(p.prompt)
  const power = /coefficient of x(?:\^(\d))? /.exec(s)
  const r = power ? n - Number(power[1] ?? 1) : PLACES.findIndex((w) => new RegExp(`the ${w} term`).test(s))
  return { a: r, b: multiplied(1, 1, n)[r]!, c: multiplied(a, b, n)[r]! }
})
