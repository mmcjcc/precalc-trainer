/** The limits lesson: the kit's standard tests, every case worked by hand, and each template solved again from what is printed. */
import { describe, expect, it } from 'vitest'
import { drawLesson } from '@/content/parts/define'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, readPlain, solveAgain } from '@/content/parts/testing'
import type { Part, PartsAnswer, PartsDraft } from '@/content/parts/types'
import type { XY } from '@/shared/plot'
import { LIMITS } from '.'
import { conjugateDraft, directDraft, factorDraft, fractionDraft, poleDraft, squareDraft } from './algebra'
import { betweenDraft, breakDraft, holeDraft, piecesDraft } from './continuity'
import { graphDraft } from './graph'
import { asymptoteDraft, endsDraft } from './infinite'
import { MISTAKES } from './mistakes'

const RARE = 'half of the answers are "does not exist", ∞ or −∞ by design, and a button offers those words on every problem'

lessonContract(LIMITS, {
  repeats: {
    'lm.graph/a': { max: 0.2, reason: RARE },
    'lm.graph/b': { max: 0.2, reason: RARE },
    'lm.graph/c': { max: 0.45, reason: RARE },
    'lm.graph/d': { max: 0.6, reason: RARE },
    'lm.algebra/a': { max: 0.9, reason: 'zero over zero is what this type is about; one problem in five has another form' },
    'lm.infinite/a': { max: 0.4, reason: 'a lower degree on top always gives zero, and a higher one ∞ or −∞' },
    'lm.infinite/b': { max: 0.6, reason: RARE },
    'lm.infinite/c': { max: 0.6, reason: RARE },
    'lm.continuity/a': { max: 0.35, reason: RARE },
    'lm.continuity/b': { max: 0.65, reason: RARE + '; as a choice it comes only where f(a) is printed, most often for a hole' },
    'lm.continuity/c': { max: 0.6, reason: RARE },
    'lm.continuity/d': { max: 0.2, reason: 'only one problem in seven has this part, so a few seeds decide the share' },
  },
})

const DNE = 'does not exist'
const SEEDS = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.SWEEP === '1' ? 400 : 60

describe('lm.graph, by hand', () => {
  it('a hole at (2, 3) and a dot at (2, 1)', () => expectDraft(graphDraft({ kind: 'hole', a: 2, height: 3, value: 1, twoFirst: false, bend: [1, 0] }), { a: '3', b: '3', c: '1', d: '3' }, { a: { lm_x_for_height: '2' }, d: { lm_value_for_limit: '1' } }))
  it('a jump with the dot on the left', () => expectDraft(graphDraft({ kind: 'jump', a: 1, left: -1, right: 4, filled: 'left', bends: [[1, 0], [-1, 0]] }), { a: '-1', b: '4', c: '-1', d: DNE }, { c: { pw_piecewise_boundary: '4' }, d: { lm_one_side_taken: '-1' } }))
  it('a hole without a dot', () => expectDraft(graphDraft({ kind: 'hole', a: -3, height: 2, value: null, twoFirst: false, bend: [1, 0] }), { a: '2', b: '2', c: 'undefined', d: '2' }, { d: { lm_hole_means_no_limit: DNE } }))
  it('an asymptote', () => expectDraft(graphDraft({ kind: 'asymptote', a: 1, left: -1, right: 1, level: 0 }), { a: '-∞', b: '∞', c: 'undefined', d: DNE }, { b: { lm_sides_swapped: '-∞' }, d: { lm_one_side_taken: '-∞' } }))
  it('a jump with the dot on the right', () =>
    expectDraft(graphDraft({ kind: 'jump', a: -2, left: 4, right: -3, filled: 'right', bends: [[1, 0], [1, 0]] }), { a: '4', b: '-3', c: '-3', d: DNE }, { b: { lm_sides_swapped: '4' }, c: { pw_piecewise_boundary: '4' }, d: { lm_one_side_taken: '4' } }))
  it('a hole, the limit asked before the value', () => expectDraft(graphDraft({ kind: 'hole', a: -1, height: 5, value: 2, twoFirst: true, bend: [1, 0] }), { a: '5', b: '5', c: '5', d: '2' }, { d: { lm_limit_for_value: '5' } }))
})

describe('lm.algebra, by hand', () => {
  const stopped = { lm_zero_over_zero_dne: DNE, lm_zero_over_zero_zero: '0' }
  const form = { lm_form_missed: 'nonzero' }
  it('(x² + x − 6)/(x − 2)', () => expectDraft(factorDraft([1, 1, -6], [1, -2], 2), { a: 'zero', b: 'x + 3', c: '5' }, { a: form, b: { lm_factor_sign: 'x - 3' }, c: { ...stopped, lm_factor_sign: '-1' } }))
  it('(x² + x − 6)/(x² − 4)', () => expectDraft(factorDraft([1, 1, -6], [1, 0, -4], 2), { a: 'zero', b: '(x + 3)/(x + 2)', c: '5/4' }, { a: form, c: { ...stopped, cancel_term: '1' } }))
  it('(√(x + 4) − 2)/x', () => expectDraft(conjugateDraft(4, 2), { a: 'zero', b: '1/(√(x + 4) + 2)', c: '1/4' }, { a: form, c: { ...stopped, lm_conjugate_upside: '4' } }))
  it('(1/(x + 3) − 1/3)/x', () => expectDraft(fractionDraft(1, 3, 3), { a: 'zero', b: '-1/(3(x + 3))', c: '-1/9' }, { a: form, b: { lm_fraction_sign: '1/(3(x + 3))' }, c: { ...stopped, lm_fraction_sign: '1/9' } }))
  it('((3 + h)² − 9)/h', () => expectDraft(squareDraft(3), { a: 'zero', b: 'h + 6', c: '6' }, { a: form, b: { power_over_sum: 'h' }, c: stopped }))
  it('(x² + 5)/(x − 1)', () => expectDraft(directDraft([1, 0, 5], [1, -1], 3), { a: 'number', b: '7' }))
  // Worked by hand for this lesson, beyond the table of the spec.
  it('(x³ + 8)/(x + 2)', () => expectDraft(factorDraft([1, 0, 0, 8], [1, 2], -2), { a: 'zero', b: 'x^2 - 2x + 4', c: '12' }, { b: { lm_factor_sign: 'x^2 + 2x + 4', cancel_term: 'x^2 + 4' }, c: { lm_factor_sign: '4', cancel_term: '8' } }))
  it('(x − 5)/(√(x + 4) − 3)', () => expectDraft(conjugateDraft(4, 3, true), { a: 'zero', b: '√(x + 4) + 3', c: '6' }, { b: { lm_conjugate_upside: '1/(√(x + 4) + 3)' }, c: { lm_conjugate_upside: '1/6' } }))
  it('(2/(x − 4) + 2/3)/(x − 1)', () => expectDraft(fractionDraft(2, -4, -3), { a: 'zero', b: '2/(3(x − 4))', c: '-2/9' }, { c: { lm_fraction_sign: '2/9' } }))
  it('(x + 5)/(x − 2)', () => expectDraft(poleDraft([1, 5], 2, [1]), { a: 'nonzero', b: DNE }, { a: { lm_zero_bottom: 'number', lm_form_guessed: 'zero' }, b: { lm_one_side_taken: '∞', lm_zero_bottom: '7' } }))
  it('(x − 5)/(x − 2)²', () => expectDraft(poleDraft([1, -5], 2, 'squared'), { a: 'nonzero', b: '-∞' }, { b: { lm_zero_bottom: '0' } }))
  it('(x² − 1)/(x + 5) at −3', () => expectDraft(directDraft([1, 0, -1], [1, 5], -3), { a: 'number', b: '4' }, { a: { lm_form_guessed: 'zero' }, b: { neg_power_sign: '-5' } }))
})

describe('lm.infinite, by hand', () => {
  it('(x + 1)/(x − 2)', () => expectDraft(asymptoteDraft({ top: [1, 1], factors: [[1, -2]] }, 2), { a: '1', b: '-∞', c: '∞' }, { a: { rf_ratio_not_leading: '-1/2', rf_degree_rule: '0' }, c: { lm_sides_swapped: '-∞' } }))
  it('(3x² − 1)/((x − 1)(2x + 3))', () => expectDraft(asymptoteDraft({ top: [3, 0, -1], factors: [[1, -1], [2, 3]] }, 1), { a: '3/2', b: '-∞', c: '∞' }, { a: { rf_ratio_not_leading: '1/3', rf_degree_rule: '0' }, c: { lm_sides_swapped: '-∞' } }))
  // The spec calls −1 here `rf_degree_rule`. Its catalog entry prints "y = 0", the answer, so a new id says it.
  it('(5 − x)/(x − 3)²', () => expectDraft(asymptoteDraft({ top: [-1, 5], factors: [[1, -3]], squared: true }, 3), { a: '0', b: '∞', c: '∞' }, { a: { lm_ratio_unequal: '-1' }, b: { lm_square_sign: '-∞' } }))
  it('(2 − x³)/(x² + 4)', () => expectDraft(endsDraft({ top: [-1, 0, 0, 2], factors: [[1, 0, 4]] }), { a: '-∞', b: '∞' }, { a: { lm_ratio_unequal: '-1' }, b: { lm_ends_same: '-∞' } }))
  it('(3x² + x)/(2x² + 5), both ends', () => expectDraft(endsDraft({ top: [3, 1, -4], factors: [[2, 0, 5]] }), { a: '3/2', b: '3/2' }, { b: { lm_end_sign: '-3/2', lm_end_one_part: '∞' } }))
  it('(x³ − 5)/(2x + 7), both ends', () => expectDraft(endsDraft({ top: [1, 0, 0, -5], factors: [[2, 7]] }), { a: '∞', b: '∞' }, { b: { lm_end_sign: '-∞', lm_ratio_unequal: '1/2' } }))
})

describe('lm.continuity, by hand', () => {
  it('(x² − 4)/(x − 2) with f(2) = 5', () => expectDraft(holeDraft([1, 0, -4], 2, 5), { a: '4', b: 'removable', c: '4' }, { a: { lm_value_for_limit: '5' }, b: { lm_removable_as_jump: 'jump' } }))
  it('x + 1 and 3 − x at 1', () => expectDraft(piecesDraft([1, 1], [-1, 3], 1, 'right'), { a: '2', b: '2', c: 'continuous' }, { b: { lm_piecewise_breaks: DNE }, c: { lm_piecewise_breaks: 'jump' } }))
  it('x² and 3x + 1 at 2', () => expectDraft(piecesDraft([1, 0, 0], [3, 1], 2, 'left'), { a: '4', b: DNE, c: 'jump' }, { b: { lm_one_side_taken: '4' }, c: { lm_jump_as_removable: 'removable' } }))
  it('1/(x − 3)²', () => expectDraft(breakDraft([1], 3, true), { a: '∞', b: 'undefined', c: 'infinite' }, { a: { lm_top_alone: '1' }, b: { lm_infinity_as_value: '∞' }, c: { lm_infinite_as_removable: 'removable' } }))
  it('x³ − 3x − 1 on [1, 2]', () => expectDraft(betweenDraft([1, 0, -3, -1], 1, 2), { a: '-3', b: '1', c: 'zero' }))
  it('x² − 5x + 5 on [1, 4]', () => expectDraft(betweenDraft([1, -5, 5], 1, 4), { a: '1', b: '1', c: 'open' }, { c: { lm_ivt_same_sign: 'zero', lm_ivt_no_zero: 'none' } }))
  it('a hole without a value', () => expectDraft(holeDraft([1, 1, -6], 2, null), { a: 'undefined', b: '5', c: 'removable', d: '5' }, { a: { lm_zero_over_zero_value: '0' }, b: { lm_factor_sign: '-1' }, c: { lm_zero_as_asymptote: 'infinite', lm_called_continuous: 'continuous' } }))
  it('(x² − 4)/(x − 2) with f(2) = 4', () => expectDraft(holeDraft([1, 0, -4], 2, 4), { a: '4', b: 'continuous' }, { b: { lm_printed_breaks: 'removable', lm_zero_as_asymptote: 'infinite' } }))
  it('6/(x + 1) with f(−1) = 2', () => expectDraft(breakDraft([6], -1, false, 2), { a: DNE, b: 'infinite' }, { a: { lm_value_for_limit: '2', lm_one_side_taken: '-∞' }, b: { lm_called_continuous: 'continuous' } }))
  it('6/(x + 1)', () => expectDraft(breakDraft([6], -1, false), { a: 'undefined', b: DNE, c: 'infinite' }, { a: { lm_infinity_as_value: '∞', lm_zero_bottom: '6' }, c: { lm_infinite_as_jump: 'jump' } }))
})

describe('other ways to write it', () => {
  const says = (d: PartsDraft, id: string, typed: string) => gradePart(d.parts.find((p) => p.id === id)!, { [id]: typed })
  it('undefined, DNE and does not exist are one answer', () => {
    const hole = graphDraft({ kind: 'hole', a: -3, height: 2, value: null, twoFirst: false, bend: [1, 0] })
    for (const t of ['undefined', 'DNE', 'does not exist', 'no value']) expect(says(hole, 'c', t).verdict, t).toBe('correct')
    const jump = piecesDraft([1, 0, 0], [3, 1], 2, 'left')
    for (const t of ['DNE', 'dne', 'does not exist', 'undefined', 'no limit']) expect(says(jump, 'b', t).verdict, t).toBe('correct')
  })
  it('"does not exist" for ∞ is a note', () => {
    const g = says(breakDraft([1], 3, true), 'a', 'DNE')
    expect(g.verdict).toBe('invalid')
    expect(g.message).toMatch(/which infinity/)
    expect(says(breakDraft([1], 3, true), 'a', 'infinity').verdict).toBe('correct')
  })
  it('infinity in her own writing', () => {
    for (const t of ['∞', '+∞', 'infinity', '+infinity', 'inf']) expect(says(breakDraft([1], 3, true), 'a', t).verdict, t).toBe('correct')
    for (const t of ['-∞', '−∞', '- infinity', '-infinity', '-inf', 'negative infinity']) expect(says(breakDraft([-1], 3, true), 'a', t).verdict, t).toBe('correct')
  })
  it('the fraction of the prompt typed again is a note', () => {
    expect(says(factorDraft([1, 1, -6], [1, -2], 2), 'b', '(x^2+x-6)/(x-2)').verdict).toBe('invalid')
    expect(says(conjugateDraft(4, 2), 'b', '(sqrt(x+4)-2)/x').verdict).toBe('invalid')
    expect(says(fractionDraft(1, 3, 3), 'b', '(1/(x+3)-1/3)/x').verdict).toBe('invalid')
    expect(says(squareDraft(3), 'b', '((3+h)^2-9)/h').verdict).toBe('invalid')
  })
  it('other correct forms', () => {
    for (const t of ['3+x', 'f(x) = x+3', '(x+3)']) expect(says(factorDraft([1, 1, -6], [1, -2], 2), 'b', t).verdict, t).toBe('correct')
    for (const t of ['-1/(3x+9)', '1/(-3(x+3))', '-(1/3)/(x+3)']) expect(says(fractionDraft(1, 3, 3), 'b', t).verdict, t).toBe('correct')
    for (const t of ['1/(2+sqrt(x+4))', '1/(√(x+4)+2)']) expect(says(conjugateDraft(4, 2), 'b', t).verdict, t).toBe('correct')
    for (const t of ['1/4', '0.25', '.25']) expect(says(conjugateDraft(4, 2), 'c', t).verdict, t).toBe('correct')
  })
})

describe('a note is true of the student who typed that value', () => {
  const part = (d: PartsDraft, label: RegExp): Part => d.parts.find((p) => label.test(p.label))!
  const says = (d: PartsDraft, label: RegExp, typed: string): { verdict: string; mistake?: string; witness?: string } => {
    const p = part(d, label)
    return gradePart(p, { [p.id]: typed })
  }
  const drafts = (id: string): PartsDraft[] => LIMITS.templates.filter((t) => t.id === id).flatMap((t) => Array.from({ length: SEEDS }, (_, i) => drawLesson(t, LIMITS, 5001 + i).drawn!.draft))
  const labels = (d: PartsDraft): string[] => d.parts.map((p) => p.label)

  it('f(a) = ∞ is named with the sign the graph has, and only with that one', () => {
    for (const s of [1, -1]) {
      const d = breakDraft([6 * s], -3, true)
      expect(labels(d)).toEqual(['Limit', 'Value of the function', 'What happens there'])
      expect(says(d, /Value/, s > 0 ? '∞' : '-∞').mistake).toBe('lm_infinity_as_value')
      expect(says(d, /Value/, s > 0 ? '-∞' : '∞').mistake).toBeUndefined()
      // The limit comes first here, so nothing said about it may tell that f(a) is missing.
      const limit = part(d, /^Limit$/)
      expect(limit.traps.map((t) => t.id)).not.toContain('lm_zero_bottom')
      expect([limit.nudge, limit.wrongNote, ...limit.reveal].join(' ')).not.toMatch(/undefined|divided by zero|bottom is zero|bottom is\./)
    }
  })

  it('"does not exist" where substituting is enough says nothing about zero over zero', () => {
    const g = says(directDraft([1, 0, 8], [1, -2], -3), /^Limit$/, 'DNE')
    expect(g.mistake).toBe('lm_number_refused')
  })

  it('a printed value that fits: no word about two formulas or a boundary', () => {
    const d = holeDraft([3, 16, 21], -3, -2)
    for (const kind of ['jump', 'removable', 'infinite']) {
      const g = says(d, /What happens/, kind)
      expect(g.mistake, kind).toBe(kind === 'infinite' ? 'lm_zero_as_asymptote' : 'lm_printed_breaks')
      expect(g.witness).not.toMatch(/formulas|boundary/)
    }
  })

  it('at an asymptote nobody is sent to read a height', () => {
    for (const [left, right] of [[1, 1], [-1, -1], [1, -1], [-1, 1]] as const) {
      const d = graphDraft({ kind: 'asymptote', a: 1, left, right, level: 0 })
      for (const [label, sign] of [[/from the left/, left], [/from the right/, right]] as const) {
        const p = part(d, label)
        expect(p.wrongNote).toMatch(/dashed line/)
        expect([p.wrongNote, p.nudge, ...p.traps.map((t) => t.witness)].join(' ')).not.toMatch(/y\$?-axis/)
        expect(says(d, label, String(6 * sign)).mistake).toBe('lm_edge_of_picture')
      }
    }
  })

  it('"infinite" at a hole is not answered with "that is a hole"', () => {
    for (const d of [holeDraft([1, 1, -6], 2, null), holeDraft([1, 0, -4], 2, 5)]) {
      const { mistake, witness } = says(d, /What happens/, 'infinite')
      expect(mistake).toBe('lm_zero_as_asymptote')
      const { title, lesson, example } = MISTAKES[mistake!]!
      expect([witness, title, lesson, example].join(' ')).not.toMatch(/\bhole\b|removable|cancel/i)
    }
  })

  it('two formulas, "undefined": the note is about the conditions, not about a dot', () => {
    const { mistake } = says(piecesDraft([1, 1], [-1, 3], 1, 'right'), /Value/, 'undefined')
    expect(mistake).toBe('lm_condition_missed')
    const { title, lesson, example } = MISTAKES[mistake!]!
    expect([title, lesson, example].join(' ')).not.toMatch(/\bdot|curve/)
  })

  it('a row of the formula is never called a line', () => {
    const p = part(piecesDraft([1, 2], [1, 0, -2], 4, 'right'), /Value/)
    expect([p.nudge, p.wrongNote, ...p.reveal].join(' ')).not.toMatch(/\bline\b/)
    expect(p.reveal[0]).toContain('includes $x = 4$')
  })

  it('a bottom that falls is not said to grow', () => {
    const d = endsDraft({ top: [-4, 1], factors: [[3, 0, 5]] })
    for (const p of d.parts) expect(p.reveal.join(' ')).toMatch(/whose size grows without end/)
  })

  it('an entry that opens while f(a) is still asked does not say that f(a) is missing', () => {
    const open = [holeDraft([1, 1, -6], 2, null), breakDraft([6], -1, false), breakDraft([6], -1, true)].flatMap((d) => part(d, /Value/).traps.map((t) => t.id))
    expect(new Set(open)).toEqual(new Set(['lm_zero_over_zero_value', 'lm_zero_bottom', 'lm_infinity_as_value']))
    for (const id of open) {
      const { title, lesson, example } = MISTAKES[id]!
      expect([title, lesson, example].join(' '), id).not.toMatch(/no value|undefined|does not exist|cancel the/)
    }
  })

  it('the conjugate note is plain English', () => {
    for (const turned of [false, true]) expect(says(conjugateDraft(4, 3, turned), /Simplified/, turned ? '1/(√(x+4)+3)' : '√(x+4)+3').witness).toMatch(/multiplies out/)
  })

  it('the standard names stand on the cards', () => {
    const card = (id: string): string => LIMITS.cards.filter((c) => c.id === id).map((c) => c.title + ' ' + c.body)[0]!
    expect(card('lm-meaning')).toMatch(/approach/)
    expect(card('lm-zero-over-zero')).toMatch(/indeterminate form/)
    expect(card('lm-end')).toMatch(/end behavior.*horizontal asymptote/i)
    expect(card('lm-ivt')).toMatch(/Intermediate Value Theorem/)
  })

  it('the name typed with a negative x', () => {
    for (const t of ['f(-2) = -3', 'f(−2)=−3', '-3']) expect(says(betweenDraft([1, 0, -3, -1], -2, 1), /Value at −2/, t).verdict, t).toBe('correct')
  })

  it('the order of the parts does not tell whether there is a limit', () => {
    const third = { yes: 0, no: 0 }
    let value = 0
    let missing = 0
    for (const d of drafts('lm.graph')) {
      const [two, at] = [d.parts.findIndex((p) => /both sides/.test(p.label)), d.parts.findIndex((p) => /Value/.test(p.label))]
      const none = d.parts[two]!.answer === 'does not exist'
      if (two < at) third[none ? 'no' : 'yes']++
      else value++, none && missing++
    }
    const n = third.yes + third.no
    expect(n + value).toBe(SEEDS)
    for (const share of [third.no / n, missing / value]) {
      expect(share).toBeGreaterThan(0.25)
      expect(share).toBeLessThan(0.75)
    }
  })

  it('whatever comes first gives nothing of what comes later', () => {
    for (const s of [graphDraft({ kind: 'jump', a: 1, left: -1, right: 4, filled: 'left', twoFirst: true, bends: [[1, 0], [-1, 0]] }), graphDraft({ kind: 'asymptote', a: 1, left: -1, right: 1, level: 0, twoFirst: true })]) {
      expect(labels(s)[2]).toBe('Limit from both sides')
      expect(part(s, /both sides/).reveal.join(' ')).not.toMatch(/\d/)
    }
    const jump = graphDraft({ kind: 'jump', a: 1, left: -1, right: 4, filled: 'left', twoFirst: true, bends: [[1, 0], [-1, 0]] })
    expect(says(jump, /both sides/, '4').mistake).toBe('lm_one_side_taken')
    // −1 is also f(1), which is still to come.
    expect(says(jump, /both sides/, '-1').mistake).toBeUndefined()
  })
})

// --- solved again from the words --------------------------------------------------------------------------------------
// Nothing below uses the lesson's formulas: the printed line is read as a student would type it, and the limits come from
// putting in numbers closer and closer to the point, or further and further out.

type F = (x: number) => number

/** Reads "(x^2-4)/(√(x+5)-3)" as a function of its one letter. */
function read(text: string): F {
  const s = text.replace(/\s+/g, '').replace(/−/g, '-')
  let i = 0
  const need = (c: string): void => {
    if (s[i] !== c) throw new Error('“' + c + '” expected at ' + i + ' in ' + s)
    i++
  }
  const atom = (): F => {
    if (s[i] === '(') {
      i++
      const f = whole()
      need(')')
      return f
    }
    if (s[i] === '√') {
      i++
      const f = atom()
      return (x) => Math.sqrt(f(x))
    }
    if (s[i] === 'x' || s[i] === 'h') {
      i++
      return (x) => x
    }
    const n = /^\d+(\.\d+)?/.exec(s.slice(i))
    if (!n) throw new Error('nothing to read at ' + i + ' in ' + s)
    i += n[0].length
    return () => Number(n[0])
  }
  const raised = (): F => {
    const f = atom()
    if (s[i] !== '^') return f
    i++
    const g = atom()
    return (x) => f(x) ** g(x)
  }
  const product = (): F => {
    let f = raised()
    for (;;) {
      const g = f
      if (s[i] === '/') {
        i++
        const h = raised()
        f = (x) => g(x) / h(x)
      } else if (s[i] !== undefined && /[\d(√xh]/.test(s[i]!)) {
        const h = raised()
        f = (x) => g(x) * h(x)
      } else return f
    }
  }
  const whole = (): F => {
    let f: F
    if (s[i] === '-') {
      i++
      const g = product()
      f = (x) => -g(x)
    } else f = product()
    while (s[i] === '+' || s[i] === '-') {
      const sign = s[i++] === '+' ? 1 : -1
      const [g, h] = [f, product()]
      f = (x) => g(x) + sign * h(x)
    }
    return f
  }
  const f = whole()
  if (i !== s.length) throw new Error('stopped at ' + i + ' in ' + s)
  return f
}

/** Top and bottom of the outer fraction. */
function halves(text: string): [string, string] {
  let depth = 0
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') depth++
    else if (text[i] === ')') depth--
    else if (text[i] === '/' && depth === 0) return [text.slice(0, i).trim(), text.slice(i + 1).trim()]
  }
  throw new Error('no fraction in ' + text)
}

/** The fraction with a small bottom that this number is. */
function snap(v: number): number {
  for (let d = 1; d <= 500; d++) if (Math.abs(v * d - Math.round(v * d)) < 1e-6) return Math.round(v * d) / d + 0
  throw new Error('not a tidy number: ' + v)
}

type End = number | '∞' | '-∞'

/** Where f heads on one side of a. */
function beside(f: F, a: number, side: 1 | -1): End {
  const [near, nearer] = [f(a + side * 1e-3), f(a + side * 1e-5)]
  if (Math.abs(nearer) > 1e3 && Math.abs(nearer) > 10 * Math.abs(near)) return nearer > 0 ? '∞' : '-∞'
  // The straight part, then the bent part, taken out.
  const [p, q, r] = [f(a + side * 4e-3), f(a + side * 2e-3), near]
  const [u, v] = [2 * q - p, 2 * r - q]
  return snap(Number(((4 * v - u) / 3).toFixed(7)))
}

/** Where f heads far out. */
function farOut(f: F, side: 1 | -1): End {
  const [far, further] = [f(side * 1e6), f(side * 1e7)]
  if (Math.abs(further) > 5 * Math.abs(far) && Math.abs(further) > 1e4) return further > 0 ? '∞' : '-∞'
  if (Math.abs(further) < 1e-4) return 0
  const v = Number(((10 * further - far) / 9).toFixed(9))
  return snap(v)
}

const agree = (left: End, right: End): End | 'does not exist' => (left === right ? left : 'does not exist')

/** What a part asks for: "lim x→ -3^(-)", "lim x→ ∞", "f(4)". */
function asked(ask: string): { to?: number; side?: 1 | -1 | 0; far?: 1 | -1; value?: number; two?: number[] } {
  const s = readPlain(ask).replace(/−/g, '-')
  const limit = /lim _x→ (-?∞|-?\d+)(\^\(([+-])\))?/.exec(s)
  if (limit) return limit[1]!.includes('∞') ? { far: limit[1] === '∞' ? 1 : -1 } : { to: Number(limit[1]), side: limit[3] === '+' ? 1 : limit[3] === '-' ? -1 : 0 }
  const values = [...s.matchAll(/f\((-?\d+)\)/g)].map((m) => Number(m[1]))
  if (values.length === 0) throw new Error('what is asked? ' + s)
  return { value: values[0]!, two: values }
}

/** The formula or formulas, and which of them holds where. */
function formulas(p: PartsAnswer): { left: F; right: F; at: F; parts: string[] } {
  const s = readPlain(p.display![0]!).replace(/−/g, '-').replace(/^\s*f\(x\)\s*=\s*/, '')
  if (!s.includes('if')) return { left: read(s), right: read(s), at: read(s), parts: [s] }
  const rows = s.split(';').map((row) => {
    const m = /^(.*?),?\s*if\s*x\s*(≠|=|<|>|≤|≥)\s*(-?\d+)\s*$/.exec(row.trim())
    if (!m) throw new Error('not a line of cases: ' + row)
    return { f: read(m[1]!.replace(/,\s*$/, '')), text: m[1]!, sign: m[2]! }
  })
  const on = (signs: string): F => rows.find((r) => signs.includes(r.sign))!.f
  return { left: on('≠<≤'), right: on('≠>≥'), at: on('=≤≥'), parts: rows.map((r) => r.text) }
}

const typedEnd = (e: End | 'does not exist'): End | string => e

describe('lm.graph again, from the picture', () => {
  /** The curve on one side of a: its height at a, or the way it runs off the picture. */
  const follow = (points: XY[], a: number, side: 1 | -1, y: [number, number], runsOff: boolean): End => {
    const near = points.filter(([x]) => side * (x - a) > 1e-4).sort((m, n) => side * (m[0] - n[0]))
    const [first, second] = [near[0]!, near.find(([x]) => Math.abs(x - near[0]![0]) > 1e-6)!]
    const height = first[1] - ((first[0] - a) * (second[1] - first[1])) / (second[0] - first[0])
    const out = [y[1], y[0]].map((edge) => Math.abs(first[1] - edge) < 0.05 * (y[1] - y[0]))
    if (runsOff && (out[0] || out[1])) return out[0] ? '∞' : '-∞'
    if (Math.abs(height - Math.round(height)) > 0.1) throw new Error('nobody can read the height ' + height)
    return Math.round(height) + 0
  }
  solveAgain(LIMITS, 'lm.graph', (p) => {
    const f = p.figures![0]!
    if (f.kind !== 'plot') throw new Error('no graph')
    const { items, y } = f.spec
    // A straight piece is drawn from two points, so the points in between are filled in.
    const between = ([x1, y1]: XY, [x2, y2]: XY): XY[] => Array.from({ length: Math.ceil((x2 - x1) / 0.05) }, (_, i, all = Math.ceil((x2 - x1) / 0.05)) => [x1 + ((x2 - x1) * (i + 1)) / all, y1 + ((y2 - y1) * (i + 1)) / all])
    const points = items.flatMap((i) => (i.kind === 'curve' ? i.pieces.flatMap((piece) => [piece[0]!, ...piece.slice(1).flatMap((q, k) => between(piece[k]!, q))]) : []))
    return Object.fromEntries(
      p.parts.map((part) => {
        const q = asked(part.ask!)
        if (q.value !== undefined) {
          const dots = items.flatMap((i) => (i.kind === 'point' && !i.open && i.at[0] === q.value ? [i.at[1]] : []))
          expect(dots.length).toBeLessThanOrEqual(1)
          return [part.id, dots[0] ?? 'undefined']
        }
        const dashed = items.some((i) => i.kind === 'line')
        const [left, right] = [follow(points, q.to!, -1, y, dashed), follow(points, q.to!, 1, y, dashed)]
        return [part.id, typedEnd(q.side === -1 ? left : q.side === 1 ? right : agree(left, right))]
      }),
    )
  })
})

describe('lm.algebra again, from the printed fraction', () => {
  /** The coefficients, highest first, of a polynomial that is only known by its values. */
  const coefficients = (f: F): number[] => {
    const [a, b, c, d] = [0, 1, -1, 2].map(f) as [number, number, number, number]
    const second = (b + c) / 2 - a
    const third = (d - a - 4 * second - (b - c)) / 6
    const all = [third, second, (b - c) / 2 - third, a].map((v) => Math.round(v) + 0)
    while (all.length > 1 && all[0] === 0) all.shift()
    return all
  }
  /** Long division by x − a. */
  const without = (p: number[], a: number): number[] => p.slice(1).reduce<number[]>((q, c) => [...q, c + a * q[q.length - 1]!], [p[0]!]).slice(0, -1)
  const typed = (p: number[], v: string): string => p.map((c, i) => '(' + c + ')' + v + '^' + (p.length - 1 - i)).join('+')
  const tidy = (p: number[], v: string): string => {
    const words = p.map((c, i) => [c, p.length - 1 - i] as const).filter(([c]) => c !== 0)
    return words.map(([c, e], i) => (c < 0 ? '-' : i > 0 ? '+' : '') + (Math.abs(c) === 1 && e > 0 ? '' : Math.abs(c)) + (e === 0 ? '' : e === 1 ? v : v + '^' + e)).join('')
  }
  it('reads a cubic back from its values', () => {
    expect(coefficients(read('2x^3-5x+7'))).toEqual([2, 0, -5, 7])
    expect(without([1, 0, 0, 8], -2)).toEqual([1, -2, 4])
    expect(typed([1, -2], 'x')).toBe('(1)x^1+(-2)x^0')
  })

  const simplified = (top: string, bottom: string, a: number, v: string): string => {
    const root = /^\(?√\(([^()]+)\)\s*-\s*(\d+)\)?$/
    const [up, down] = [root.exec(top), root.exec(bottom)]
    if (up) return '1/(√(' + up[1] + ')+' + up[2] + ')'
    if (down) return '√(' + down[1] + ')+' + down[2]
    // k/(x + b) ± k/m over x − a: one bottom gives k(m ± (x + b)) = ±k(x − a) on top.
    const small = /^\(?(\d+)\/(\([^()]+\)|x)\s*([+-])\s*(\d+)\/(\d+)\)?$/.exec(top)
    if (small) {
      expect(small[1]).toBe(small[4])
      return (small[3] === '-' ? '-' : '') + small[1] + '/(' + small[5] + '(' + small[2] + '))'
    }
    const [p, q] = [top, bottom].map((t) => without(coefficients(read(t)), a)) as [number[], number[]]
    if (q.length === 1) {
      return tidy(p.map((c) => c / q[0]!), v)
    }
    return '(' + tidy(p, v) + ')/(' + tidy(q, v) + ')'
  }

  solveAgain(LIMITS, 'lm.algebra', (p) => {
    const m = /^lim _([xh])→ (-?\d+) (.*)$/.exec(readPlain(p.display![0]!).replace(/−/g, '-').trim())!
    const [v, a, text] = [m[1]!, Number(m[2]), m[3]!]
    const [top, bottom] = halves(text)
    const [n, d] = [read(top)(a), read(bottom)(a)].map((x) => Math.abs(x) < 1e-9)
    const f = read(text)
    const limit = typedEnd(agree(beside(f, a, -1), beside(f, a, 1)))
    const form = !d ? 'number' : n ? 'zero' : 'nonzero'
    return form === 'zero' ? { a: form, b: simplified(top, bottom, a, v), c: limit } : { a: form, b: limit }
  })
})

describe('lm.infinite again, by putting numbers in', () => {
  solveAgain(LIMITS, 'lm.infinite', (p) => {
    const { at: f } = formulas(p)
    return Object.fromEntries(
      p.parts.map((part) => {
        const q = asked(part.ask!)
        return [part.id, typedEnd(q.far !== undefined ? farOut(f, q.far) : beside(f, q.to!, q.side as 1 | -1))]
      }),
    )
  })
})

describe('lm.continuity again, from the printed formulas', () => {
  solveAgain(LIMITS, 'lm.continuity', (p) => {
    const { left, right, at } = formulas(p)
    const valueOf = (x: number): number | 'undefined' => (Number.isFinite(at(x)) ? snap(at(x)) : 'undefined')
    return Object.fromEntries(
      p.parts.map((part) => {
        if (part.kind === 'choice') {
          const q = asked(part.ask!.includes('lim') ? part.ask! : part.ask!.includes('f(') ? part.ask! : 'f(' + /x = (-?\d+)/.exec(readPlain(part.ask!))![1] + ')')
          if (q.two!.length > 1) return [part.id, at(q.two![0]!) * at(q.two![1]!) < 0 ? 'zero' : 'open']
          const x = q.value!
          const [l, r, v] = [beside(left, x, -1), beside(right, x, 1), valueOf(x)]
          if (typeof l === 'string' || typeof r === 'string') return [part.id, 'infinite']
          return [part.id, l !== r ? 'jump' : l === v ? 'continuous' : 'removable']
        }
        const q = asked(part.ask!)
        const x = (q.to ?? q.value)!
        // "Which value should f(a) have" asks for the height of the hole.
        if (q.value !== undefined && !/^Which/.test(part.ask!)) return [part.id, valueOf(x)]
        return [part.id, typedEnd(agree(beside(left, x, -1), beside(right, x, 1)))]
      }),
    )
  })
})

describe('the slips again', () => {
  const answers = (id: string): PartsAnswer[] => LIMITS.templates.filter((t) => t.id === id).flatMap((t) => Array.from({ length: 40 }, (_, i) => drawLesson(t, LIMITS, i + 1).drawn!.answer))
  const given = (p: PartsAnswer, slip: string): { part: string; ask: string; answer: string }[] => p.parts.flatMap((part) => part.traps.filter((t) => t.id === slip).map((t) => ({ part: part.id, ask: part.ask!, answer: t.answer })))
  const number = (t: string): number => {
    const [n, d] = t.replace('−', '-').split('/').map(Number)
    return n! / (d ?? 1)
  }

  it('the two constant terms, and the two leading coefficients', () => {
    let seen = 0
    for (const p of answers('lm.infinite')) {
      const { at: f, parts } = formulas(p)
      for (const s of given(p, 'rf_ratio_not_leading')) expect(number(s.answer), parts[0]).toBeCloseTo(f(0), 9)
      const [top, bottom] = halves(parts[0]!).map(read) as [F, F]
      // Far out a polynomial is its leading term: its size there gives the power, and what is left the coefficient.
      const lead = (g: F): number => g(1e7) / 1e7 ** Math.round(Math.log10(Math.abs(g(1e7)) + 1) / 7 - 0.05)
      for (const s of given(p, 'lm_ratio_unequal')) {
        expect(number(s.answer), parts[0]).toBeCloseTo(lead(top) / lead(bottom), 4)
        seen++
      }
    }
    expect(seen).toBeGreaterThan(10)
  })

  it('one side taken, the other formula, and the top alone', () => {
    let seen = 0
    for (const p of answers('lm.continuity')) {
      if (!/x = /.test(p.prompt) || given(p, 'lm_ivt_missed').length + given(p, 'lm_ivt_same_sign').length > 0) continue
      const a = Number(/x = (-?\d+)/.exec(readPlain(p.prompt).replace(/−/g, '-'))![1])
      const { left, right, at, parts } = formulas(p)
      const sides = [beside(left, a, -1), beside(right, a, 1)].map(String)
      const taken = given(p, 'lm_one_side_taken').map((s) => s.answer)
      if (taken.length > 0) expect(taken, parts.join(' | ')).toEqual(sides)
      for (const s of given(p, 'pw_piecewise_boundary')) expect(s.answer).toBe(sides.find((v) => v !== String(at(a))))
      for (const s of given(p, 'lm_value_for_limit')) expect(number(s.answer)).toBe(at(a))
      for (const s of given(p, 'lm_zero_bottom').filter((t) => t.answer !== '0')) expect(number(s.answer)).toBe(read(halves(parts[0]!)[0])(a))
      seen += taken.length
    }
    expect(seen).toBeGreaterThan(10)
  })
})
