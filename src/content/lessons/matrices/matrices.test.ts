/** Matrices: the kit's standard tests, every case worked by hand, and each template solved again from its words. */
import { describe, expect, it } from 'vitest'
import { gradePart } from '@/content/parts/grade'
import { entriesFor, expectDraft, lessonContract, readPlain, solveAgain } from '@/content/parts/testing'
import type { Part, PartsAnswer, PartsDraft } from '@/content/parts/types'
import { makeRng, mixSeed } from '@/content/rng'
import { ERROR_PATTERNS } from '@/engine'
import { q } from '@/engine/trig/rational'
// Two of its mistakes are reused here.
import '../linearSystems'
import { MATRICES } from '.'
import { combineDraft, equationDraft } from './combine'
import { threeDraft, twoDraft } from './det'
import { inverseDraft } from './inverse'
import { multiplyDraft, SIZES } from './multiply'
import { mxAdd, mxDet, mxInv, mxMul, mxOf, mxRref, mxSame, mxScale, type Mx } from './mx'
import { cramerDraft, systemDraft, type Row } from './solve'

lessonContract(MATRICES, {
  repeats: {
    'mx.det/a': { max: 0.3, reason: 'one problem in five is a 2 × 2 matrix with determinant zero, on purpose' },
    'mx.inverse/a': { max: 0.3, reason: 'one matrix in five has determinant zero, on purpose' },
    'mx.inverse/b': { max: 0.88, reason: 'only a problem that has an inverse goes on to finding it, so four in five do' },
  },
})

// --- the arithmetic, against plain floating point ------------------------------------------------------------------

describe('the matrix arithmetic', () => {
  const floats = (M: Mx): number[][] => M.map((r) => r.map((v) => v.n / v.d))
  const near = (a: number[][], b: number[][]) => a.forEach((r, i) => r.forEach((v, j) => expect(v).toBeCloseTo(b[i]![j]!, 9)))
  const values = [-3, 2, 5, -1, 4, 0, 7, -6, 1, 3, -2, 6, 8, -5, 9]
  const make = (rows: number, columns: number, from: number) => Array.from({ length: rows }, (_, i) => Array.from({ length: columns }, (_, j) => values[(from + 3 * i + 5 * j) % values.length]!))

  it('adds, scales, multiplies, and finds determinants, inverses and reduced forms', () => {
    for (let from = 0; from < 40; from++) {
      const [a, b] = [make(2, 3, from), make(3, 2, from * 7 + 1)]
      near(floats(mxAdd(mxOf(a), mxOf(a))), a.map((r) => r.map((v) => v + v)))
      near(floats(mxScale(q(-3, 2), mxOf(a))), a.map((r) => r.map((v) => v * -1.5)))
      near(floats(mxMul(mxOf(a), mxOf(b))), a.map((r) => b[0]!.map((_, j) => r.reduce((t, v, k) => t + v * b[k]![j]!, 0))))
      const [[p, r], [s, t]] = make(2, 2, from) as [[number, number], [number, number]]
      const M = mxOf([[p, r], [s, t]])
      expect(mxDet(M).n / mxDet(M).d).toBeCloseTo(p * t - r * s, 9)
      const inverse = mxInv(M)
      if (p * t - r * s === 0) expect(inverse).toBeNull()
      else expect(mxSame(mxMul(M, inverse!), mxOf([[1, 0], [0, 1]]))).toBe(true)
      // The rule of Sarrus is another way to a 3 × 3 determinant.
      const c = make(3, 3, from * 2)
      const at = (i: number, j: number) => c[i % 3]![j % 3]!
      const sarrus = [0, 1, 2].reduce((sum, k) => sum + at(0, k) * at(1, k + 1) * at(2, k + 2) - at(0, k + 2) * at(1, k + 1) * at(2, k), 0)
      expect(mxDet(mxOf(c)).n).toBe(sarrus)
      // Reducing keeps the solution.
      const [x, y, z] = [2, -1, 3]
      const reduced = floats(mxRref(mxOf(c.map((row) => [...row, row[0]! * x + row[1]! * y + row[2]! * z]))))
      if (sarrus !== 0) near(reduced, [[1, 0, 0, x], [0, 1, 0, y], [0, 0, 1, z]])
      for (const row of reduced) expect(row[0]! * x + row[1]! * y + row[2]! * z).toBeCloseTo(row[3]!, 9)
    }
  })
})

/** What she is told after typing this. */
const reply = (part: Part, typed: string) => gradePart(part, entriesFor(part, typed))

// --- worked by hand ------------------------------------------------------------------------------------------------

describe('mx.combine, by hand', () => {
  it('3A − 2B', () =>
    expectDraft(combineDraft([[2, -1], [3, 4]], [[1, 5], [-2, 0]], 3, -2), { a: '4; −13; 13; 12' }, { a: { mx_scalar_one_row: '4; −13; 7; 4', mx_minus_one_entry: '4; 7; 5; 12', mx_scalars_dropped: '1; −6; 5; 4' } }))
  it('2A + 3B', () =>
    expectDraft(combineDraft([[1, 0, -2], [4, 3, 1]], [[-1, 2, 5], [0, -3, 2]], 2, 3), { a: '−1; 6; 11; 8; −3; 8' }, { a: { mx_scalar_one_row: '−1; 6; 11; 4; −6; 7', mx_scalars_dropped: '0; 2; 3; 4; 0; 3' } }))
  it('−A + 4B', () => expectDraft(combineDraft([[5, 2], [-3, 1]], [[1, 0], [2, -1]], -1, 4), { a: '−1; −2; 11; −5' }, { a: { mx_scalar_one_row: '−1; −2; 5; −3', mx_scalars_dropped: '−4; −2; 5; −2' } }))
  it('names the one number that was left out', () => expect(combineDraft([[2, 1], [5, 4]], [[1, 2], [3, -1]], 1, -3).parts[0]!.traps.find((t) => t.id === 'mx_scalars_dropped')!.witness).toBe('You worked out A − B and left out the number in front of B.'))
  it('both numbers stop after the first row: below it stands A − B, or −A + B', () => {
    const said = { verdict: 'mistake', mistake: 'mx_scalar_one_row', message: expect.stringContaining('both matrices without the numbers') }
    expect(reply(combineDraft([[2, -1], [3, 4]], [[1, 5], [-2, 0]], 3, -2).parts[0]!, '4; −13; 5; 4')).toMatchObject(said)
    expect(reply(combineDraft([[2, -1], [3, 4]], [[1, 5], [-2, 0]], -3, 2).parts[0]!, '−4; 13; −5; −4')).toMatchObject(said)
    // With one number only, "both" would be false.
    expect(combineDraft([[2, 1], [5, 4]], [[1, 2], [3, -1]], 1, -3).parts[0]!.traps.filter((t) => t.id === 'mx_scalar_one_row')).toHaveLength(1)
  })
  it('the hint of an equation does not announce fractions: X is always whole', () => expect(equationDraft([[1, 4], [-3, 5]], [[7, 0], [1, -1]], 2).parts[0]!.hint).not.toMatch(/fraction/i))
  it('names the places in a list that can be read', () => {
    const { message } = reply(combineDraft([[2, -1], [3, 4]], [[1, 5], [-2, 0]], 3, -2).parts[0]!, '4; 1; 1; 12') as { message: string }
    expect(message).toMatch(/Look again at row one column two and row two column one\.$/)
  })
  it('A − 3B: with nothing in front of A, it is the 3 that stops after the first row', () =>
    expectDraft(combineDraft([[2, 1], [5, 4]], [[1, 2], [3, -1]], 1, -3), { a: '−1; −5; −4; 7' }, { a: { mx_scalar_one_row: '−1; −5; 2; 5', mx_minus_one_entry: '−1; 7; 14; 1', mx_scalars_dropped: '1; −1; 2; 5' } }))
  it('2X + A = B', () =>
    expectDraft(equationDraft([[1, 4], [-3, 5]], [[7, 0], [1, -1]], 2), { a: '3; −2; 2; −3' }, { a: { mx_equation_not_divided: '6; −4; 4; −6', mx_equation_reversed: '−3; 2; −2; 3', term_across_sign: '4; 2; −1; 2' } }))
})

describe('mx.multiply, by hand', () => {
  it('2 × 2 by 2 × 2', () =>
    expectDraft(multiplyDraft([[1, 2], [3, 4]], [[0, -1], [5, 2]], 'wide'), { a: '2 × 2', b: '10; 3; 20; 5' }, { b: { mx_elementwise: '0; −2; 15; 8', mx_order_reversed: '−3; −4; 11; 18', mx_row_by_row: '−2; 9; −4; 23', mx_columns_used: '15; 5; 20; 6' } }))
  it('2 × 3 by 3 × 2', () => expectDraft(multiplyDraft([[1, 0, 2], [-1, 3, 1]], [[3, 1], [2, 1], [1, 0]], 'wide'), { a: '2 × 2', b: '5; 1; 4; 2' }, { a: { mx_size_inner: '3 × 3', mx_size_same_shape: 'Not defined' } }))
  it('2 × 3 by 2 × 3 has no product, and nothing more is asked', () => {
    const d = multiplyDraft([[1, 0, 2], [-1, 3, 1]], [[3, 1, 4], [2, 1, 5]], 'wide')
    expectDraft(d, { a: 'not defined' }, { a: { mx_size_same_shape: '2 × 3' } })
    expect(d.parts).toHaveLength(1)
  })
  it('2 × 2 by 2 × 1', () => expectDraft(multiplyDraft([[2, -3], [1, 4]], [[5], [2]], 'narrow'), { a: '2 × 1', b: '4; 13' }, { a: { mx_size_inner: '2 × 2' }, b: { mx_columns_used: '12; −7' } }))
  it('3 × 2 by 2 × 3', () =>
    expectDraft(multiplyDraft([[2, 1], [0, 3], [1, -1]], [[1, 4, 0], [2, -1, 3]], 'wide'), { a: '3 × 3', b: '4; 7; 3; 6; −3; 9; −1; 5; −3' }, { a: { mx_size_inner: '2 × 2' } }))
  it('2 × 2 by 2 × 3', () =>
    expectDraft(multiplyDraft([[1, 2], [3, -1]], [[2, 0, 1], [1, 4, -3]], 'wide'), { a: '2 × 3', b: '4; 8; −5; 5; −4; 6' }, { a: { mx_size_inner: '2 × 2', mx_size_same_shape: 'Not defined' }, b: { mx_columns_used: '5; 12; −8; 3; −4; 5' } }))
  it('1 × 2 by 2 × 2', () =>
    expectDraft(multiplyDraft([[3, -2]], [[1, 4], [5, 2]], 'narrow'), { a: '1 × 2', b: '−7; 8' }, { a: { mx_size_inner: '2 × 2', mx_size_same_shape: 'Not defined' }, b: { mx_row_by_row: '−5; 11' } }))
  it('no product: the outer numbers taken without looking at the inner ones', () => {
    expectDraft(multiplyDraft([[1, 0, 2], [-1, 3, 1]], [[3, 1], [2, 5]], 'wide'), { a: 'not defined' }, { a: { mx_size_unchecked: '2 × 2' } })
    expectDraft(multiplyDraft([[4], [2]], [[3, 1], [2, 5]], 'narrow'), { a: 'not defined' }, { a: { mx_size_unchecked: '2 × 2', mx_size_inner: '1 × 2' } })
  })
  it('nothing says how many parts there are before the size is right', () => {
    for (const b of [[[3, 1], [2, 5]], [[3, 1, 1], [2, 5, 1]]]) expect(multiplyDraft([[1, 2], [3, 4], [5, 1]], b, 'wide').countAfter).toBe('a')
  })
})

describe('mx.det, by hand', () => {
  it('[3, −2; 4, 5]', () => expectDraft(twoDraft([[3, -2], [4, 5]]), { a: '23', b: 'yes' }, { a: { mx_det_added: '7', mx_det_reversed: '−23' } }))
  it('[−6, 3; 8, −4]', () => expectDraft(twoDraft([[-6, 3], [8, -4]]), { a: '0', b: 'no' }, { a: { mx_det_added: '48' }, b: { mx_zero_det_invertible: 'yes' } }))
  it('[2, 1, 3; 0, 4, −1; 5, 2, 1]', () => expectDraft(threeDraft([[2, 1, 3], [0, 4, -1], [5, 2, 1]]), { a: '6; 5; −20', b: '−53' }, { a: { mx_det_added: '2; −5; 20', mx_det_reversed: '−6; −5; 20' }, b: { mx_minor_sign: '−43' } }))
  it('[1, −2, 3; 4, 0, 1; −1, 2, 5]', () => expectDraft(threeDraft([[1, -2, 3], [4, 0, 1], [-1, 2, 5]]), { a: '−2; 21; 8', b: '64' }, { b: { mx_minor_sign: '−20' } }))
  it('a middle minor that already carries its minus sign is not taken, and she is told where the sign goes', () => {
    const part = threeDraft([[2, 1, 3], [0, 4, -1], [5, 2, 1]]).parts[0]!
    const grade = gradePart(part, entriesFor(part, '6; -5; -20'))
    expect(grade).toMatchObject({ verdict: 'wrong', message: expect.stringMatching(/next step.*M₁₂/) })
  })
})

describe('mx.inverse, by hand', () => {
  it('[2, 1; 5, 3]', () =>
    expectDraft(inverseDraft([[2, 1], [5, 3]]), { a: '1', b: 'yes', c: '3; −1; −5; 2' }, { a: { mx_det_added: '11' }, c: { mx_inverse_not_swapped: '2; −1; −5; 3', mx_inverse_wrong_signs: '−3; 1; 5; −2', mx_inverse_entries: '1/2; 1; 1/5; 1/3' } }))
  it('[4, 2; 3, 2]', () =>
    expectDraft(
      inverseDraft([[4, 2], [3, 2]]),
      { a: '2', b: 'yes', c: '1; −1; −3/2; 2' },
      { a: { mx_det_added: '14' }, c: { mx_inverse_no_det: '2; −2; −3; 4', mx_inverse_times_det: '4; −4; −6; 8', mx_inverse_not_swapped: '2; −1; −3/2; 1', mx_inverse_wrong_signs: '−1; 1; 3/2; −2', mx_inverse_entries: '1/4; 1/2; 1/3; 1/2' } },
    ))
  it('[1, −2; 3, 4]', () =>
    expectDraft(
      inverseDraft([[1, -2], [3, 4]]),
      { a: '10', b: 'yes', c: '2/5; 1/5; −3/10; 1/10' },
      { a: { mx_det_added: '−2' }, c: { mx_inverse_no_det: '4; 2; −3; 1', mx_inverse_times_det: '40; 20; −30; 10', mx_inverse_not_swapped: '1/10; 1/5; −3/10; 2/5', mx_inverse_wrong_signs: '−2/5; −1/5; 3/10; −1/10', mx_inverse_entries: '1; −1/2; 1/3; 1/4' } },
    ))
  it('[3, 6; 2, 4] has none', () => {
    const d = inverseDraft([[3, 6], [2, 4]])
    expectDraft(d, { a: '0', b: 'no' }, { a: { mx_det_added: '24' }, b: { mx_zero_det_invertible: 'yes' } })
    expect(d.parts).toHaveLength(2)
    expect(d.countAfter).toBe('b')
  })
  it('[2, 3; 3, 4] has determinant −1: leaving it out shows', () => expectDraft(inverseDraft([[2, 3], [3, 4]]), { a: '−1', c: '−4; 3; 3; −2' }, { c: { mx_inverse_no_det: '4; −3; −3; 2' } }))
  it('[1, −2; 1, −6] has determinant −4: wrong signs and a lost minus give one matrix, and the note is true of both', () => {
    // Swapped and changed correctly, then divided by 4.
    const lostMinus = [-6, 2, -1, 1].map((v) => v / 4)
    expect(lostMinus).toEqual([-3 / 2, 1 / 2, -1 / 4, 1 / 4])
    const part = inverseDraft([[1, -2], [1, -6]]).parts[2]!
    expect(reply(part, '−3/2; 1/2; −1/4; 1/4')).toMatchObject({ verdict: 'mistake', mistake: 'mx_inverse_wrong_signs', witness: expect.stringMatching(/, or you divided by the determinant without its minus sign/) })
    // With a positive determinant only one of them is possible.
    const other = inverseDraft([[4, 2], [3, 2]]).parts[2]!
    expect(reply(other, '−1; 1; 3/2; −2')).toMatchObject({ mistake: 'mx_inverse_wrong_signs', witness: expect.not.stringContaining('determinant') })
  })
  it('no catalog entry shows as right what another one marks as wrong', () => {
    const examples = Object.keys(MATRICES.mistakes).map((id) => ERROR_PATTERNS[id as keyof typeof ERROR_PATTERNS].example)
    const [wrong, right] = [0, 1].map((side) => examples.map((e) => (e.split(' ✗ → ')[side] ?? '').replace(/^A⁻¹ = /, '')))
    for (const r of right!) if (r) expect(wrong).not.toContain(r)
  })
  it('the calculator steps name no key that the Nspire line does not use', () => expect(inverseDraft([[4, 2], [3, 2]]).calc!.nspire.map((s) => s.why).join(' ')).not.toContain('x⁻¹'))
})

describe('mx.solve, by hand', () => {
  it('2x − 3y = 13; 4x + y = 19', () =>
    expectDraft(cramerDraft([2, -3, 13], [4, 1, 19]), { a: '14', b: '70; −14', c: '(5, −1)' }, { a: { mx_det_added: '−10', mx_det_reversed: '−14' }, b: { mx_cramer_column: '−14; 70' }, c: { mx_cramer_column: '(−1, 5)', mx_cramer_upside: '(1/5, −1)' } }))
  it('5x + 2y = 4; 3x + 4y = −6', () =>
    expectDraft(cramerDraft([5, 2, 4], [3, 4, -6]), { a: '14', b: '28; −42', c: '(2, −3)' }, { a: { mx_det_added: '26' }, b: { mx_cramer_column: '−42; 28' }, c: { mx_cramer_column: '(−3, 2)', mx_cramer_upside: '(1/2, −1/3)' } }))

  const third: readonly [Row, Row, Row] = [[2, -1, -1, 3], [1, 0, 3, -5], [-1, 1, 1, -2]]
  it('2x − y = 3 + z; x + 3z = −5; −x + y + z = −2', () => {
    const d = systemDraft(third, [['z'], [], []])
    expect(d.display!.map(readPlain)).toEqual(['2x-y=3+z', 'x+3z=-5', '-x+y+z=-2'])
    expectDraft(
      d,
      { a: '2; −1; −1; 3; 1; 0; 3; −5; −1; 1; 1; −2', b: 'exactly one solution', c: '(1, 1, −2)' },
      { a: { term_across_sign: '2; −1; 1; 3; 1; 0; 3; −5; −1; 1; 1; −2', mx_missing_zero: '2; −1; −1; 3; 1; 3; 0; −5; −1; 1; 1; −2' } },
    )
  })
  const fourth: readonly [Row, Row, Row] = [[1, 0, 2, 5], [0, 1, -1, 3], [1, 1, 1, 8]]
  it('x + 2z = 5; y = 3 + z; x + y + z = 8', () => {
    const d = systemDraft(fourth, [[], ['z'], []])
    expect(d.display!.map(readPlain)).toEqual(['x+2z=5', 'y=3+z', 'x+y+z=8'])
    expectDraft(
      d,
      { a: '1; 0; 2; 5; 0; 1; −1; 3; 1; 1; 1; 8', b: 'infinitely many solutions', c: '5 − 2z', d: '3 + z' },
      {
        a: { mx_missing_zero: '1; 2; 0; 5; 0; 1; −1; 3; 1; 1; 1; 8', term_across_sign: '1; 0; 2; 5; 0; 1; 1; 3; 1; 1; 1; 8' },
        b: { sy_infinite_as_none: 'no solution' },
        c: { mx_free_sign: '5 + 2z' },
        d: { mx_free_sign: '3 − z' },
      },
    )
  })
  it('the same three equations with 9 in place of 8 contradict each other', () => {
    const d = systemDraft([fourth[0], fourth[1], [1, 1, 1, 9]], [[], ['z'], []])
    expectDraft(d, { b: 'no solution' }, { b: { sy_none_as_infinite: 'infinitely many solutions' } })
    expect(d.parts).toHaveLength(2)
  })
  it('one row with the slip is enough, whatever the others hold', () => {
    const part = systemDraft(third, [['z'], [], []]).parts[0]!
    expect(gradePart(part, entriesFor(part, '2; −1; −1; 3; 1; 3; 0; −5; 1; 1; 1; −2'))).toMatchObject({ verdict: 'mistake', mistake: 'mx_missing_zero' })
    expect(gradePart(part, entriesFor(part, '2; −1; 1; 3; 1; 0; 3; 5; −1; 1; 1; −2'))).toMatchObject({ verdict: 'mistake', mistake: 'term_across_sign' })
  })
  it('one opposite sign is not enough for the slip: the rest of that row has to be right', () => {
    // 2x + y = 9 + z; 3x − 2z = 18; 2y + z = −6.
    const part = systemDraft([[2, 1, -1, 9], [3, 0, -2, 18], [0, 2, 1, -6]], [['z'], [], []]).parts[0]!
    const rest = '3; 0; −2; 18; 0; 2; 1; −6'
    expect(reply(part, `2; 1; 1; 9; ${rest}`)).toMatchObject({ verdict: 'mistake', mistake: 'term_across_sign' })
    const general = { verdict: 'wrong', message: expect.stringContaining(part.wrongNote) }
    // The whole equation turned around, y and z exchanged, and the right rows in another order.
    expect(reply(part, `−2; −1; 1; −9; ${rest}`)).toMatchObject(general)
    expect(reply(part, `2; −1; 1; 9; ${rest}`)).toMatchObject(general)
    expect(reply(part, '0; 2; 1; −6; 2; 1; −1; 9; 3; 0; −2; 18')).toMatchObject(general)
    // And the note speaks to the first and the last of these.
    expect(part.wrongNote).toMatch(/order they are printed.*turning all of its signs around/)
  })
})

// --- what a problem type is made of ---------------------------------------------------------------------------------

const drawn = new Map<string, PartsDraft[]>()
/**
 * The first draw that the template itself takes, for each of the first seeds. The gate is left out, since the contract has asked
 * it about 300 seeds already and it is what takes the time; the plan comes from the seed, so the shares are the same.
 */
function drafts(template: string, seeds: number): PartsDraft[] {
  const t = MATRICES.templates.find((x) => x.id === template)!
  const list = drawn.get(template) ?? []
  drawn.set(template, list)
  for (let k = 0; list.length < seeds; k++) {
    const draft = t.draw(makeRng(mixSeed(list.length + 1, k)), list.length + 1)
    if (!draft) continue
    list.push(draft)
    k = -1
  }
  return list.slice(0, seeds)
}
const share = (all: readonly PartsDraft[], is: (d: PartsDraft) => boolean): number => all.filter(is).length / all.length

it('hints, notes and slip messages are plain words: only the prompt, the questions and the worked lines draw formulas', () => {
  for (const { id } of MATRICES.templates) for (const d of drafts(id, 100)) for (const p of d.parts) for (const text of [p.label, p.nudge, p.hint, p.wrongNote, ...p.traps.map((x) => x.witness)]) expect(text).not.toContain('$')
})

it('the size choices never give the answer away: two fixed lists, and every size in them is the right one for some problem', () => {
  const byList = new Map<string, Set<string>>()
  for (const d of drafts('mx.multiply', 300)) {
    const part = d.parts[0]!
    if (part.kind !== 'choice') throw new Error('expected a choice')
    const list = part.choices.map((c) => c.text).join(' | ')
    byList.set(list, (byList.get(list) ?? new Set()).add(part.answer))
  }
  expect([...byList.keys()].sort()).toEqual(Object.values(SIZES).map((s) => [...s.map(([i, j]) => `${i} × ${j}`), 'Not defined'].join(' | ')).sort())
  for (const [list, right] of byList) expect(right.size, list).toBe(4)
})

it('the planned shares: determinant zero, and the three outcomes of a system', () => {
  const small = drafts('mx.det', 300).filter((d) => d.params!.variant === 'two by two')
  expect(share(small, (d) => d.params!.D === 0)).toBeGreaterThan(0.3)
  const systems = drafts('mx.solve', 300).filter((d) => d.params!.variant === 'row reduction')
  expect(share(systems, (d) => d.params!.outcome === 'one')).toBeLessThan(0.65)
  for (const outcome of ['one', 'none', 'many']) expect(share(systems, (d) => d.params!.outcome === outcome), outcome).toBeGreaterThan(0.08)
  // Both slips of writing the matrix are possible in every one of them.
  for (const d of systems) for (const id of ['mx_missing_zero', 'term_across_sign']) expect(d.parts[0]!.traps.some((t) => t.id === id), `${id}: ${d.display!.join(' ')}`).toBe(true)
})

// --- solved again from the printed words, with plain Math and none of the lesson's code ------------------------------

/** The matrices printed in a problem, by name. */
function printed(p: PartsAnswer): Record<string, number[][]> {
  const all = readPlain(p.display!.join(' '))
  return Object.fromEntries([...all.matchAll(/([A-Z]) ?= ?\[([^\]]*)\]/g)].map((m) => [m[1]!, m[2]!.split(';').map((r) => r.split(',').map(Number))]))
}

solveAgain(MATRICES, 'mx.combine', (p) => {
  const { A, B } = printed(p) as { A: number[][]; B: number[][] }
  const words = readPlain(p.prompt).replace(/\s/g, '')
  const equation = /(\d+)X\+A=B/.exec(words)
  if (equation) return { a: B.flatMap((row, i) => row.map((v, j) => (v - A[i]![j]!) / Number(equation[1]))) }
  const [, sm, m, sn, n] = /Find(-?)(\d*)A([+-])(\d*)Bfor/.exec(words)!
  const size = (t: string) => (t === '' ? 1 : Number(t))
  return { a: A.flatMap((row, i) => row.map((v, j) => (sm ? -1 : 1) * size(m!) * v + (sn === '-' ? -1 : 1) * size(n!) * B[i]![j]!)) }
})

solveAgain(MATRICES, 'mx.multiply', (p) => {
  const { A, B } = printed(p) as { A: number[][]; B: number[][] }
  if (A[0]!.length !== B.length) return { a: 'Not defined' }
  // Column by column: AB holds the columns of A, combined with the numbers of each column of B.
  const product = A.map(() => B[0]!.map(() => 0))
  B.forEach((row, k) => row.forEach((v, j) => A.forEach((r, i) => (product[i]![j]! += r[k]! * v))))
  return { a: `${A.length} × ${B[0]!.length}`, b: product.flat() }
})

solveAgain(MATRICES, 'mx.det', (p) => {
  const { A } = printed(p) as { A: number[][] }
  if (A.length === 2) {
    const [[a, b], [c, d]] = A as [[number, number], [number, number]]
    // The rows are proportional exactly when there is no inverse.
    const det = a * (d - (c / a) * b)
    return { a: Math.round(det * 1e6) / 1e6 + 0, b: Math.abs(c / a - d / b) < 1e-9 ? 'no' : 'yes' }
  }
  const [r1, r2, r3] = A as [number[], number[], number[]]
  // The cross product of the last two rows holds the minors, the middle one with its sign turned.
  const cross = [r2[1]! * r3[2]! - r2[2]! * r3[1]!, r2[2]! * r3[0]! - r2[0]! * r3[2]!, r2[0]! * r3[1]! - r2[1]! * r3[0]!] as const
  return { a: [cross[0], -cross[1], cross[2]], b: r1.reduce((t, v, i) => t + v * cross[i]!, 0) }
})

solveAgain(MATRICES, 'mx.inverse', (p) => {
  const [[a, b], [c, d]] = printed(p).A as [[number, number], [number, number]]
  const det = Math.round((a * d - b * c) * 1e6) / 1e6
  if (Math.abs(c / a - d / b) < 1e-9) return { a: 0, b: 'no' }
  // A·X = I, one column of X at a time, by elimination.
  const column = (e: number, f: number): [number, number] => {
    const y = (f - (c / a) * e) / (d - (c / a) * b)
    return [(e - b * y) / a, y]
  }
  const [[x1, x3], [x2, x4]] = [column(1, 0), column(0, 1)]
  return { a: det, b: 'yes', c: [x1, x2, x3, x4] }
})

/** The numbers of an equation in x, y, z, found by trying values: left minus right is zero on it. */
function measured(line: string): [number, number, number, number] {
  const [left, right] = readPlain(line).replace(/\s/g, '').split('=') as [string, string]
  const side = (text: string, at: Record<string, number>): number =>
    [...text.matchAll(/([+-]?)(\d*)([xyz]?)/g)].reduce((t, [whole, sign, size, letter]) => (whole === '' ? t : t + (sign === '-' ? -1 : 1) * (size === '' ? 1 : Number(size)) * (letter ? at[letter]! : 1)), 0)
  const f = (x: number, y: number, z: number): number => side(left, { x, y, z }) - side(right, { x, y, z })
  const zero = f(0, 0, 0)
  return [f(1, 0, 0) - zero, f(0, 1, 0) - zero, f(0, 0, 1) - zero, 0 - zero]
}

solveAgain(MATRICES, 'mx.solve', (p) => {
  const rows = p.display!.map(measured)
  if (rows.length === 2) {
    const [[a, b, , e], [c, d, , f]] = rows as [Line3, Line3]
    // By substitution: y from the first equation goes into the second.
    const x = (f - (d * e) / b) / (c - (d * a) / b)
    const y = (e - a * x) / b
    const D = Math.round((a * d - b * c) * 1e6) / 1e6
    return { a: D, b: [Math.round(D * x * 1e6) / 1e6, Math.round(D * y * 1e6) / 1e6], c: [x, y] }
  }
  // Eliminate with whole numbers only, choosing pivots anywhere, and see what is left.
  const work = rows.map((r) => [...r])
  const pivots: number[] = []
  for (let i = 0; i < 3; i++) {
    const j = [0, 1, 2].find((k) => !pivots.includes(k) && work.slice(i).some((r) => r[k] !== 0))
    if (j === undefined) break
    const at = i + work.slice(i).findIndex((r) => r[j] !== 0)
    ;[work[i], work[at]] = [work[at]!, work[i]!]
    pivots.push(j)
    for (let k = 0; k < 3; k++) {
      if (k === i) continue
      const [u, v] = [work[i]![j]!, work[k]![j]!]
      work[k] = work[k]!.map((w, c) => w * u - work[i]![c]! * v)
    }
  }
  const at = (letter: number): number => pivots.indexOf(letter)
  const matrix = rows.flat()
  if (pivots.length === 3) return { a: matrix, b: 'one', c: [0, 1, 2].map((v) => work[at(v)]![3]! / work[at(v)]![v]!) }
  const over = work.slice(pivots.length)
  if (over.some((r) => r[3] !== 0)) return { a: matrix, b: 'none' }
  const inZ = (v: number): string => `(${work[at(v)]![3]!} - (${work[at(v)]![2]!})*z)/(${work[at(v)]![v]!})`
  return { a: matrix, b: 'many', c: inZ(0), d: inZ(1) }
})
type Line3 = [number, number, number, number]
