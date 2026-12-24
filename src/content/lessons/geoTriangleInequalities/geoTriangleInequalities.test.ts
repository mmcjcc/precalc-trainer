/** Inequalities in triangles: the kit's standard tests, every case worked by hand, and each problem solved again from its words. */
import { describe, expect, it } from 'vitest'
import { gradePart } from '@/content/parts/grade'
import { expectDraft, lessonContract, readNumbers, readPlain, solveAgain, sweep } from '@/content/parts/testing'
import { lessonOf } from '@/content/parts/define'
import type { Part, PartsDraft, PartsFigure, PartsTemplate } from '@/content/parts/types'
import { makeRng } from '@/content/rng'
import { TRIANGLE_INEQUALITIES } from '.'
import { compareAnglesDraft, compareSidesDraft, rangeDraft as hingeRangeDraft } from './hinge'
import { algebraDraft as proofAlgebra, angleSumDraft, bisectorDraft, isoscelesDraft as proofIsosceles, lengthDraft, parallelDraft } from './indirect'
import { algebraDraft, anglesDraft, sharedDraft, sidesDraft } from './order'
import { MISTAKES } from './mistakes'
import { countDraft, isoscelesDraft, rangeDraft, setDraft } from './sides'
import { lin, type Tri } from './write'

lessonContract(TRIANGLE_INEQUALITIES)

const ABC: Tri = ['A', 'B', 'C']
const DEF: Tri = ['D', 'E', 'F']

describe('gti.sides, by hand', () => {
  const T = { opening: 0, shape: [55, 60, 65], look: 0 } as const
  it('the range of the third side', () =>
    expectDraft(rangeDraft(7, 12, T), { a: '5', b: '19' }, { a: { gti_from_zero: '0', gti_side_as_limit: '12', gti_next_whole: '6' }, b: { gti_right_triangle_upper: '√193', gti_side_as_limit: '12', gti_next_whole: '18' } }))
  it('the two other wrong lower limits', () => expectDraft(rangeDraft(7, 12, T), {}, { a: { gti_from_zero: '-5', gti_side_as_limit: '7' } }))
  it('counting whole lengths', () => {
    expectDraft(countDraft(6, 9, T), { a: '11' }, { a: { gti_ends_counted: '13', gti_from_zero: '14' } })
    expectDraft(countDraft(9, 6, T), { a: '11' }, { a: { gti_ends_counted: '12' } })
  })
  it('isosceles', () => {
    expectDraft(isoscelesDraft(6, 15, 0), { a: '36' }, { a: { gti_impossible_isosceles: '27', gti_third_side_missing: '21' } })
    expectDraft(isoscelesDraft(10, 5, 1), { a: '25' }, { a: { gti_impossible_isosceles: '20', gti_third_side_missing: '15' } })
  })
  it('four sets', () => {
    const draft = setDraft([[4, 7, 11], [13, 5, 9], [3, 14, 8], [6, 6, 13]], 0)
    expectDraft(draft, { a: 'q' }, { a: { gti_equal_sum: 'p', gti_one_pair_checked: 'r' } })
    expectDraft(draft, {}, { a: { gti_one_pair_checked: 's' } })
  })
})

describe('gti.order, by hand', () => {
  const T = { names: ABC }
  it('sides from two angles', () =>
    expectDraft(sidesDraft(T, [48, 71, 61], [0, 1]), { a: '61', b: 'BC-AB-AC' }, { a: { gti_angles_only_added: '119' }, b: { gti_side_beside_angle: 'AB-AC-BC', gti_order_reversed: 'AC-AB-BC' } }))
  it('the same from longest to shortest', () => expectDraft(sidesDraft({ ...T, down: true }, [48, 71, 61], [0, 1]), { b: 'AC-AB-BC' }, { b: { gti_side_beside_angle: 'BC-AC-AB', gti_order_reversed: 'BC-AB-AC' } }))
  // sides[0] is across from A: BC = 14, AC = 11, AB = 9.
  it('angles from three sides', () => expectDraft(anglesDraft(T, [14, 11, 9]), { a: 'C-B-A' }, { a: { gti_side_beside_angle: 'A-C-B', gti_order_reversed: 'A-B-C' } }))
  it('angles in x', () => expectDraft(algebraDraft(T, [lin(5, -5), lin(3, -1), lin(4, 6)]), { a: '15', b: 'BC' }, { a: { geo_interior_sum_n180: '45' }, b: { gti_side_beside_angle: 'AB', gti_order_reversed: 'AC' } }))
  it('two triangles on one side', () => expectDraft(sharedDraft({ names: ['A', 'B', 'C', 'D'] }, [50, 62, 68], [75, 55, 50]), { a: 'AB' }, { a: { gti_across_triangles: 'BD', gti_side_beside_angle: 'CD' } }))
  it('names a side beside the widest angle as that, even when it is the shortest of all', () => expectDraft(sharedDraft({ names: ['A', 'B', 'C', 'D'] }, [50, 62, 68], [75, 55, 50]), {}, { a: { gti_side_beside_angle: 'BC' } }))
})

describe('gti.hinge, by hand', () => {
  const T = { names: [ABC, DEF] as const }
  it('third sides', () => expectDraft(compareSidesDraft(T, 71, 64), { a: 'more' }, { a: { gti_hinge_reversed: 'less', gti_hinge_congruent: 'equal' } }))
  it('angles', () => expectDraft(compareAnglesDraft(T, 12, 15), { a: 'less' }, { a: { gti_hinge_reversed: 'more', gti_hinge_congruent: 'equal' } }))
  it('third sides, with the angle between still to find', () => {
    // 180 − 47 − 62 = 71
    expectDraft(compareSidesDraft(T, 71, 71, [47, 62]), { a: 'equal' }, { a: { gti_hinge_other_part: 'less' } })
    expectDraft(compareSidesDraft(T, 71, 66, [47, 62]), { a: 'more' }, { a: { gti_hinge_other_part: 'less', gti_hinge_congruent: 'equal' } })
    expectDraft(compareSidesDraft(T, 71, 55, [47, 62]), { a: 'more' }, { a: { gti_hinge_reversed: 'less', gti_hinge_congruent: 'equal' } })
  })
  it('angles, with a third side still to find', () => {
    // 28 − 9 − 7 = 12
    expectDraft(compareAnglesDraft(T, 12, 12, [9, 7]), { a: 'equal' }, { a: { gti_hinge_other_part: 'more' } })
    expectDraft(compareAnglesDraft(T, 12, 14, [9, 7]), { a: 'less' }, { a: { gti_hinge_reversed: 'more', gti_hinge_congruent: 'equal' } })
    expectDraft(compareAnglesDraft(T, 12, 10, [9, 7]), { a: 'more' }, { a: { gti_hinge_reversed: 'less', gti_hinge_congruent: 'equal' } })
  })
  it('x in the narrower angle', () =>
    expectDraft(hingeRangeDraft(T, 48, lin(3, -15), 14, 10), { a: '5', b: '21' }, { a: { gti_angle_not_positive: '0', term_across_sign: '-5', gti_next_whole: '6' }, b: { gti_hinge_reversed: '65', term_across_sign: '11', gti_limit_for_angle: '48', gti_next_whole: '20' } }))
  it('x in the wider angle', () =>
    expectDraft(hingeRangeDraft(T, 50, lin(5, 10), 9, 13), { a: '8', b: '34' }, { a: { gti_hinge_reversed: '-2', term_across_sign: '12', gti_limit_for_angle: '50', gti_next_whole: '9' }, b: { gti_hinge_reversed: '8', term_across_sign: '38', gti_limit_for_angle: '180', gti_next_whole: '33' } }))
})

describe('gti.indirect, by hand', () => {
  const T = {}
  /** The text behind a choice, so that an id cannot hide a wrong sentence. */
  const said = (d: { parts: Part[] }, part: number, id: string): string => {
    const p = d.parts[part]!
    return p.kind === 'choice' ? readPlain(p.choices.find((c) => c.id === id)!.text) : ''
  }
  it('an inequality', () => {
    const d = proofAlgebra(T, { p: 4, q: -3, n: 7, goal: '>', extra: 'opposite', denied: true })
    expectDraft(d, { a: '≤', b: '≤', c: 'given' }, { a: { gti_assumed_goal: '>', gti_not_exact_opposite: '<', gti_denied_given: 'given' }, b: { gti_not_from_assumption: '>', gti_sign_changed: '<' }, c: { gti_contradicts_itself: 'itself' } })
    expect(readPlain(d.prompt)).toContain('Given: 4x-3 > 25. Prove: x > 7.')
    expect([said(d, 0, '≤'), said(d, 0, '<'), said(d, 0, 'given'), said(d, 1, '≤')]).toEqual(['Assume temporarily that x ≤ 7.', 'Assume temporarily that x < 7.', 'Assume temporarily that 4x-3 ≤ 25.', 'Then 4x-3 ≤ 25.'])
    const turned = proofAlgebra(T, { p: 4, q: -3, n: 7, goal: '≥', extra: 'goal', denied: false })
    expectDraft(turned, { a: '<', b: '<', c: 'given' }, { a: { gti_assumed_goal: '>', gti_denied_given: 'given' }, b: { gti_not_from_assumption: '≥', gti_sign_changed: '≤' } })
    // x ≥ 7 is no case of x > 7: it takes in one number more.
    expectDraft(proofAlgebra(T, { p: 4, q: -3, n: 7, goal: '>', extra: 'goal', denied: true }), { a: '≤' }, { a: { gti_assumed_goal: '>', gti_not_exact_opposite: '≥' } })
  })
  it('two angles of a triangle', () => {
    const d = proofIsosceles(T, { names: ABC, ab: 9, ac: 12, more: true, denied: true })
    expectDraft(d, { a: 'opposite', b: 'opposite', c: 'given' }, { a: { gti_assumed_goal: 'goal', gti_denied_given: 'given' }, b: { gti_side_beside_angle: 'beside', gti_not_from_assumption: 'given' }, c: { gti_contradicts_itself: 'itself' } })
    expectDraft(d, {}, { a: { gti_assumed_goal: 'uneven' } })
    expect([said(d, 0, 'opposite'), said(d, 0, 'uneven'), said(d, 1, 'opposite'), said(d, 1, 'beside')]).toEqual(['Assume temporarily that m B = m C.', 'Assume temporarily that m B > m C.', 'Then AB = AC.', 'Then AB = BC.'])
    const turned = proofIsosceles(T, { names: ABC, ab: 9, ac: 9, more: true, denied: true })
    expectDraft(turned, { a: 'opposite', b: 'opposite', c: 'given' }, { a: { gti_assumed_goal: 'goal', gti_not_exact_opposite: 'uneven' } })
    expect([said(turned, 0, 'opposite'), said(turned, 1, 'opposite')]).toEqual(['Assume temporarily that m B ≠ m C.', 'Then AB ≠ AC.'])
  })
  it('two lines', () => {
    const d = parallelDraft(T, { lines: ['m', 'n', 't'], angles: [64, 71], mirror: false, denied: true })
    expectDraft(d, { a: 'opposite', b: 'opposite', c: 'given' }, { a: { gti_assumed_goal: 'goal', gti_denied_given: 'given' }, b: { gti_not_from_assumption: 'given', geo_congruent_as_same_side: 'supplementary' }, c: { gti_contradicts_itself: 'itself' } })
    expectDraft(d, {}, { a: { gti_assumed_goal: 'square' } })
    expect(said(d, 0, 'opposite')).toBe('Assume temporarily that line m is parallel to line n.')
    expectDraft(parallelDraft(T, { lines: ['m', 'n', 't'], angles: [64, 64], mirror: true, denied: false }), { a: 'opposite', b: 'opposite', c: 'given' }, { a: { gti_not_exact_opposite: 'square' } })
  })
  it('the sum of the angles', () => {
    const d = angleSumDraft(T, { names: ABC, at: 0, angle: 94, goal: 'notRight' })
    expectDraft(d, { a: 'right', b: 'right', c: 'angles' }, { a: { gti_assumed_goal: 'notRight', gti_not_exact_opposite: 'notAcute' }, c: { gti_contradicts_itself: 'itself' } })
    expectDraft(d, {}, { a: { gti_assumed_goal: 'acute' }, b: { gti_not_from_assumption: 'notRight', gti_sign_changed: 'acute' } })
    expect(said(d, 1, 'right')).toBe('Then m A + m B = 184°.')
    expectDraft(angleSumDraft(T, { names: ABC, at: 0, angle: 94, goal: 'acute' }), { a: 'notAcute', b: 'notAcute', c: 'angles' }, { a: { gti_assumed_goal: 'acute', gti_not_exact_opposite: 'right' } })
  })
  it('the perpendicular bisector', () => {
    const o = { point: 'P', ends: ['A', 'B'] as const, base: 14, look: 0, denied: true }
    const d = bisectorDraft(T, { ...o, lengths: [9, 12] })
    expectDraft(d, { a: 'opposite', b: 'opposite', c: 'given' }, { a: { gti_assumed_goal: 'goal', gti_denied_given: 'given', gti_not_exact_opposite: 'middle' }, b: { gti_not_from_assumption: 'given' }, c: { gti_contradicts_itself: 'itself' } })
    expect([said(d, 0, 'opposite'), said(d, 1, 'opposite')]).toEqual(['Assume temporarily that P is on the perpendicular bisector of AB.', 'Then PA = PB.'])
    expectDraft(bisectorDraft(T, { ...o, lengths: [9, 9] }), { a: 'opposite', b: 'opposite', c: 'given' }, { a: { gti_assumed_goal: 'middle' } })
  })
  it('the third side', () => {
    // 7 + 12 = 19 and 12 − 7 = 5
    const d = lengthDraft(T, { names: ABC, ab: 7, bc: 12, limit: 'upper' })
    expectDraft(d, { a: '≥', b: '≥', c: 'sides' }, { a: { gti_assumed_goal: '<', gti_not_exact_opposite: '>' }, b: { gti_not_from_assumption: '<', gti_sign_changed: '>' }, c: { gti_contradicts_itself: 'itself' } })
    expect([said(d, 0, '≥'), said(d, 1, '≥')]).toEqual(['Assume temporarily that AC ≥ 19.', 'Then AC ≥ AB + BC.'])
    expectDraft(d, {}, { a: { gti_not_exact_opposite: '≤' }, b: { gti_sign_changed: '≤' } })
    const low = lengthDraft(T, { names: ABC, ab: 7, bc: 12, limit: 'lower' })
    expectDraft(low, { a: '≤', b: '≤', c: 'sides' }, { a: { gti_assumed_goal: '>', gti_not_exact_opposite: '<' } })
    expectDraft(low, {}, { a: { gti_not_exact_opposite: '≥' } })
    expect([said(low, 0, '≤'), said(low, 1, '≤')]).toEqual(['Assume temporarily that AC ≤ 5.', 'Then AC + AB ≤ BC.'])
  })
})

// --- solved again from the words ----------------------------------------------------------------------------------

const DEG = 180 / Math.PI
/** The two shorter ones together against the longest. */
const closes = (sides: readonly number[]): boolean => {
  const [a, b, c] = [...sides].sort((x, y) => x - y) as [number, number, number]
  return a + b > c
}
/** The one choice that passes, by its id. None or several: a text that no choice has. */
const only = (part: Part, test: (text: string) => boolean): string => {
  const found = part.kind === 'choice' ? part.choices.filter((c) => test(readPlain(c.text))) : []
  return found.length === 1 ? found[0]!.id : `${found.length} choices fit`
}
const steps = (from: number, to: number, by: number): number[] => Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => from + i * by)
/** The limits of the values that work, seen from a quarter inside. */
const limits = (works: (x: number) => boolean): { a: number; b: number } => {
  const good = steps(-60, 240, 0.25).filter(works)
  return { a: good[0]! - 0.25, b: good.at(-1)! + 0.25 }
}

solveAgain(TRIANGLE_INEQUALITIES, 'gti.sides', (p) => {
  const [first] = p.parts as [Part]
  if (first.kind === 'choice') return { a: only(first, (text) => closes(readNumbers(text))) }
  const [m, n] = readNumbers(p.prompt) as [number, number]
  if (/perimeter/.test(first.ask!)) return { a: [[m, m, n], [m, n, n]].filter(closes).map((s) => s[0]! + s[1]! + s[2]!) }
  if (/How many/.test(first.ask!)) return { a: steps(1, 200, 1).filter((x) => closes([m, n, x])).length }
  return limits((x) => x > 0 && closes([m, n, x]))
})

/** "m A = 48°" and "m ABD = 48°": every angle that the words give, by its letters. */
const anglesOf = (text: string): Record<string, number> => Object.fromEntries([...text.matchAll(/m ([A-Z]{1,3}) = (\d+)°/g)].map((m) => [m[1]!, Number(m[2])]))
const lengthsOf = (text: string): Record<string, number> => Object.fromEntries([...text.matchAll(/\b([A-Z]{2}) = (\d+)/g)].map((m) => [m[1]!, Number(m[2])]))
const letters = (name: string): string => [...name].sort().join('')
/** Each side of a triangle with its length, from the law of sines. */
const sidesFrom = (angles: Record<string, number>): Record<string, number> => {
  const names = Object.keys(angles)
  return Object.fromEntries(names.map((v) => [letters(names.filter((w) => w !== v).join('')), Math.sin(angles[v]! / DEG)]))
}
const inOrder = (size: (name: string) => number, down: boolean) => (text: string): boolean => {
  const sizes = text.split(',').map((s) => size(s.trim()))
  return sizes.every((s, i) => i === 0 || (down ? s < sizes[i - 1]! : s > sizes[i - 1]!))
}

solveAgain(TRIANGLE_INEQUALITIES, 'gti.order', (p) => {
  const words = readPlain(p.prompt)
  const last = p.parts.at(-1)!
  const ask = readPlain(last.ask!)
  if (/five segments/.test(ask)) {
    const all = anglesOf(words)
    const sizes: Record<string, number> = {}
    // Each triangle on its own, with the shared side 1 long.
    for (const [, name] of words.matchAll(/In ([A-Z]{3}),/g)) {
      const [tip, u, v] = [...name!] as [string, string, string]
      const at = (vertex: string, other: string) => all[`${tip}${vertex}${other}`]!
      expect(all[tip]! + at(u, v) + at(v, u)).toBe(180)
      const unit = Math.sin(all[tip]! / DEG)
      sizes[letters(u + v)] = 1
      sizes[letters(tip + v)] = Math.sin(at(u, v) / DEG) / unit
      sizes[letters(tip + u)] = Math.sin(at(v, u) / DEG) / unit
    }
    expect(Object.keys(sizes)).toHaveLength(5)
    return { a: only(last, (text) => Object.entries(sizes).every(([k, s]) => k === letters(text) || s < sizes[letters(text)]!)) }
  }
  if (/angles/.test(ask)) {
    const sides = lengthsOf(words)
    // The law of cosines, in full.
    const size = (v: string) => {
      const vertex = v.replace(/[^A-Z]/g, '')
      const far = Object.entries(sides).find(([k]) => !k.includes(vertex))![1]
      const [s, t] = Object.entries(sides).filter(([k]) => k.includes(vertex)).map(([, l]) => l) as [number, number]
      return Math.acos((s * s + t * t - far * far) / (2 * s * t))
    }
    return { a: only(last, inOrder(size, /largest to/.test(ask))) }
  }
  if (/=\s*\(/.test(words)) {
    const lines = [...words.matchAll(/m ([A-Z]) = \((\d*)x([+-]\d+)?\)/g)].map((m) => [m[1]!, m[2] ? Number(m[2]) : 1, Number(m[3] ?? 0)] as const)
    expect(lines).toHaveLength(3)
    const [x] = steps(0, 100, 0.5).filter((t) => lines.reduce((s, [, k, c]) => s + k * t + c, 0) === 180)
    const sides = sidesFrom(Object.fromEntries(lines.map(([v, k, c]) => [v, k * x! + c])))
    const wanted = (/longest/.test(ask) ? Math.max : Math.min)(...Object.values(sides))
    return { a: x!, b: only(last, (text) => sides[letters(text)] === wanted) }
  }
  const two = anglesOf(words)
  const missing = /m ([A-Z])/.exec(readPlain(p.parts[0]!.ask!))![1]!
  const third = 180 - Object.values(two).reduce((s, v) => s + v, 0)
  const sides = sidesFrom({ ...two, [missing]: third })
  return { a: third, b: only(last, inOrder((s) => sides[letters(s)]!, /longest to/.test(ask))) }
})

const sign = (d: number): string => (Math.abs(d) < 1e-9 ? '=' : d > 0 ? '>' : '<')
const cosineSide = (a: number, b: number, angle: number): number => Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(angle / DEG))
const cosineAngle = (a: number, b: number, c: number): number => Math.acos((a * a + b * b - c * c) / (2 * a * b)) * DEG

solveAgain(TRIANGLE_INEQUALITIES, 'gti.hinge', (p) => {
  const words = readPlain(p.prompt)
  // "GH = KL and HJ = LM": the letter that two sides of one triangle share is the hinge.
  const [, s1, t1, , s2, t2, , more] = /([A-Z]{2}) = ([A-Z]{2})( = \d+)? and ([A-Z]{2}) = ([A-Z]{2})( = \d+)?\.(.*)$/.exec(words) as unknown as string[]
  const hinge = (u: string, v: string) => [...u].find((x) => v.includes(x))!
  const [B, E] = [hinge(s1!, s2!), hinge(t1!, t2!)]
  const across = (u: string, v: string) => letters([...(u + v)].filter((x) => !(u.includes(x) && v.includes(x))).join(''))
  const [AC, DF] = [across(s1!, s2!), across(t1!, t2!)]
  const angles = anglesOf(more!)
  const lengths = lengthsOf(more!)
  if (p.parts.length === 2) {
    const [, k, c] = /\((\d+)x([+-]\d+)?\)/.exec(more!)!
    const [b, ac, df] = [angles[B]!, lengths[AC]!, lengths[DF]!]
    return limits((x) => {
      const e = Number(k) * x + Number(c ?? 0)
      return e > 0 && e < 180 && Math.sign(e - b) === Math.sign(df - ac)
    })
  }
  const verdict = (d: number) => only(p.parts[0]!, (text) => text.includes(sign(d)))
  if (/third sides/i.test(p.parts[0]!.label)) {
    const b = angles[B] ?? 180 - Object.entries(angles).filter(([v]) => v !== E).reduce((s, [, v]) => s + v, 0)
    // Any two lengths for the marked sides will do.
    return { a: verdict(cosineSide(7, 5, b) - cosineSide(7, 5, angles[E]!)) }
  }
  const df = lengths[DF]!
  if (lengths[AC] !== undefined) {
    const leg = 0.8 * Math.max(lengths[AC]!, df)
    return { a: verdict(cosineAngle(leg, leg, lengths[AC]!) - cosineAngle(leg, leg, df)) }
  }
  const [m, n] = [...words.matchAll(/= (\d+)(?= and|\.)/g)].map((x) => Number(x[1])) as [number, number]
  const around = Number(/perimeter of [A-Z]{3} is (\d+)/.exec(words)![1])
  const ac = around - m - n
  expect([closes([m, n, ac]), closes([m, n, df])]).toEqual([true, true])
  return { a: verdict(cosineAngle(m, n, ac) - cosineAngle(m, n, df)) }
})

/** One state of affairs: what each quantity in the sentences is worth, and which sentences in words are true. */
interface World {
  value: (name: string) => number
  says?: (sentence: string) => boolean | undefined
}

/** Is a printed sentence true there? Both sides of a relation are worked out term by term. */
function holds(sentence: string, w: World): boolean {
  const s = sentence.replace(/^(Assume temporarily that|Then) /, '').replace(/\.$/, '').trim()
  const told = w.says?.(s)
  if (told !== undefined) return told
  const m = /^(.*?)\s*(≤|≥|≠|<|>|=)\s*(.*)$/.exec(s)
  if (!m) throw new Error(`cannot read “${s}”`)
  const side = (text: string): number =>
    [...text.replace(/°/g, '').replace(/−/g, '-').matchAll(/([+-]?)\s*(\d+(?!\d*x)|\d*x|m [A-Z]|[A-Z]{2})/g)].reduce((sum, [, plus, term]) => {
      const x = /^(\d*)x$/.exec(term!)
      const v = x ? (x[1] ? Number(x[1]) : 1) * w.value('x') : /^\d+$/.test(term!) ? Number(term) : w.value(term!)
      return sum + (plus === '-' ? -v : v)
    }, 0)
  const d = side(m[1]!) - side(m[3]!)
  const same = Math.abs(d) < 1e-9
  return { '≤': same || d < 0, '≥': same || d > 0, '≠': !same, '<': !same && d < 0, '>': !same && d > 0, '=': same }[m[2] as '=']
}

/** The states to try for a problem, the state its given facts describe, and what the last line clashes with. */
function worldsOf(words: string): { worlds: World[]; given?: World; clash: string } {
  const facts = /Given: (.*) Prove: /.exec(words)![1]!
  const measures = facts.match(/\d+(?=°)/g)?.map(Number) ?? []
  if (/lines/.test(facts)) {
    // The lines as directions: the angle each makes with the third line.
    const at = (u: number, v: number): World => ({
      value: () => NaN,
      says: (s) => {
        const of = /^line . is (not )?(parallel|perpendicular) to line .$/.exec(s)
        if (of) return ((of[2] === 'parallel' ? u === v : Math.abs(u - v) === 90) as boolean) !== Boolean(of[1])
        const pair = /^the two corresponding angles are (not )?(congruent|supplementary|complementary)$/.exec(s)
        return pair ? { congruent: u === v, supplementary: u + v === 180, complementary: u + v === 90 }[pair[2] as 'congruent'] !== Boolean(pair[1]) : undefined
      },
    })
    const all = steps(10, 170, 10)
    return { worlds: all.flatMap((u) => all.map((v) => at(u, v))), given: at(measures[0]!, measures[1] ?? measures[0]!), clash: 'What the problem gives' }
  }
  if (/perpendicular bisector/.test(words)) {
    const [, P, A, , B] = /([A-Z])([A-Z]) = (\d+) and [A-Z]([A-Z]) = \d+/.exec(facts)!
    const place = (x: number, y: number, pa: number, pb: number): World => ({
      value: (n) => (n === P! + A! ? pa : n === P! + B! ? pb : 6),
      says: (s) => {
        const of = / is (not )?(on the perpendicular bisector|the midpoint) of /.exec(s)
        return of ? (of[2] === 'the midpoint' ? x === 3 && y === 0 : x === 3) !== Boolean(of[1]) : undefined
      },
    })
    const spots = steps(-3, 9, 1).flatMap((x) => steps(-2, 6, 2).map((y) => place(x, y, Math.hypot(x, y), Math.hypot(x - 6, y))))
    const l = lengthsOf(facts)
    const [pa, pb] = [l[P! + A!]!, l[P! + B!]!]
    // Only the distances are known, so the place is any with these: on the bisector exactly when they are equal.
    return { worlds: spots, given: place(pa === pb ? 3 : 4, 1, pa, pb), clash: 'What the problem gives' }
  }
  const x = /x/.test(facts)
  if (x) return { worlds: steps(-10, 40, 0.5).map((v) => ({ value: () => v })), clash: 'What the problem gives' }
  const [, tri] = /^([A-Z]{3}) with/.exec(facts)!
  if (measures.length > 0) {
    const known = anglesOf(facts)
    return { worlds: steps(2.5, 177.5, 2.5).map((v) => ({ value: (n) => known[n.slice(-1)] ?? v, says: (s) => says(s, v) })), clash: 'The angle sum of a triangle' }
  }
  const l = lengthsOf(facts)
  const goal = words.split('Prove: ')[1]!
  if (/^m /.test(goal)) {
    const triangles = steps(20, 140, 10).flatMap((a) => steps(20, 160 - a, 10).map((b) => [a, b, 180 - a - b] as const))
    const world = (t: readonly number[]): World => {
      const size = (v: string) => t[tri!.indexOf(v)]!
      return { value: (n) => (/^m /.test(n) ? size(n.slice(-1)) : Math.sin(size([...tri!].find((v) => !n.includes(v))!) / DEG)) }
    }
    const pair = Object.entries(l)
    const named = goal.match(/m ([A-Z])/g)!.map((t) => t.slice(-1))
    const real: World = {
      value: (n) => (/^m /.test(n) ? l[letters([...tri!].filter((v) => v !== n.slice(-1)).join(''))]! : l[n]!),
    }
    // The angles compare as the sides across from them do; the two given sides are across from the two named angles.
    expect(pair.every(([side]) => named.filter((v) => side.includes(v)).length === 1)).toBe(true)
    return { worlds: triangles.map(world), given: real, clash: 'What the problem gives' }
  }
  const third = letters([goal[0]!, goal[1]!].join(''))
  return { worlds: steps(1, 120, 1).map((v) => ({ value: (n) => (letters(n) === third ? v : l[n]!) })), clash: 'The Triangle Inequality' }
}

function says(s: string, angle: number): boolean | undefined {
  const m = /^[A-Z] is (not )?(acute|a right angle)$/.exec(s)
  return m ? (m[2] === 'acute' ? angle < 90 : angle === 90) !== Boolean(m[1]) : undefined
}

solveAgain(TRIANGLE_INEQUALITIES, 'gti.indirect', (p) => {
  const words = readPlain(p.prompt)
  const facts = /Given: (.*)\. Prove: /.exec(words)![1]!
  const goal = words.split('Prove: ')[1]!
  const { worlds, given, clash } = worldsOf(words)
  // What it is about: the first line speaks of the same thing as the goal, not of the given.
  const topic = (s: string) => s.replace(/^Assume temporarily that /, '').replace(/ is not /, ' is ').replace(/\s*(≤|≥|≠|<|>|=).*$/, '').replace(/ (perpendicular|acute|a right angle|the midpoint).*$/, '').replace(/ (parallel|on the).*$/, '')
  const opposite = (text: string) => topic(text) === topic(goal) && worlds.every((w) => holds(text, w) !== holds(goal, w))
  const [a, b, c] = p.parts as [Part, Part, Part]
  const first = a.kind === 'choice' ? readPlain(a.choices.find((x) => opposite(readPlain(x.text)))?.text ?? '') : ''
  const follows = (text: string) => worlds.every((w) => holds(text, w) === holds(first, w))
  const next = b.kind === 'choice' ? readPlain(b.choices.find((x) => follows(readPlain(x.text)))?.text ?? '') : ''
  // The goal has to be true, and the new line has to be impossible.
  if (given) expect([holds(goal, given), holds(next, given)]).toEqual([true, false])
  else if (/x/.test(facts)) for (const w of worlds) if (holds(facts, w)) expect([holds(goal, w), holds(next, w)]).toEqual([true, false])
  if (clash === 'The angle sum of a triangle') {
    const [known] = Object.values(anglesOf(facts))
    for (const w of worlds) if (known! + w.value('m ?') < 180) expect(holds(goal, w)).toBe(true)
  }
  if (clash === 'The Triangle Inequality') {
    const l = Object.values(lengthsOf(facts)) as [number, number]
    const third = goal.slice(0, 2)
    for (const w of worlds) if (closes([...l, w.value(third)])) expect([holds(goal, w), holds(next, w)]).toEqual([true, false])
  }
  return { a: only(a, opposite), b: only(b, follows), c: only(c, (text) => text === clash) }
})

const templateOf = (id: string): PartsTemplate => TRIANGLE_INEQUALITIES.templates.find((t) => t.id === id)!
/** Many problems without the kit's gate: quick, for what holds of every draft. */
const drafts = (id: string, seeds: number): PartsDraft[] => Array.from({ length: seeds }, (_, i) => templateOf(id).draw(makeRng(i + 1), i + 1)).filter((d) => d !== null)

describe('the notes are true', () => {
  it('indirect proof: what a first line takes in is what its note says', () => {
    const counted = { case: 0, wide: 0 }
    for (const d of drafts('gti.indirect', 400)) {
      const words = readPlain(d.prompt)
      const goal = words.split('Prove: ')[1]!
      const { worlds } = worldsOf(words)
      const part = d.parts[0]!
      if (part.kind !== 'choice') continue
      for (const trap of part.traps) {
        const line = readPlain(part.choices.find((c) => c.id === trap.answer)!.text)
        const [implies, implied] = [worlds.every((w) => !holds(line, w) || holds(goal, w)), worlds.every((w) => !holds(goal, w) || holds(line, w))]
        if (/what you want to prove is true as well/.test(trap.witness)) {
          counted.case++
          expect(implies, `${goal} / ${line}`).toBe(true)
        }
        if (trap.id === 'gti_assumed_goal') expect(implies, `${goal} / ${line}`).toBe(true)
        if (/every case where the statement to prove is true/.test(trap.witness)) {
          counted.wide++
          expect([implied, implies], `${goal} / ${line}`).toEqual([true, false])
        }
      }
    }
    expect(Math.min(counted.case, counted.wide)).toBeGreaterThan(40)
  })

  it('indirect proof: a line that only has another sign is not called a line from the given or the goal', () => {
    for (const d of drafts('gti.indirect', 200))
      for (const trap of d.parts[1]!.traps) expect(/sign/.test(trap.witness), trap.witness).toBe(trap.id === 'gti_sign_changed')
  })

  it('hinge: nothing says that a whole number works, because the printed lengths can rule it out', () => {
    // m∠Q = 60°, SU = 22, PR = 13: any marked sides that fit leave x > 44.8, so 18 does not work, although x > 17.
    for (const d of drafts('gti.hinge', 200)) for (const part of d.parts) for (const text of [part.ask!, part.wrongNote, ...part.traps.map((t) => t.witness)]) expect(text).not.toMatch(/that works?\b|still work|values that/)
  })

  it('sides: a whole number that is called the first or the last to work does close up, and the next one does not', () => {
    for (const d of drafts('gti.sides', 200)) {
      const [m, n] = readNumbers(d.prompt) as [number, number]
      d.parts.forEach((part, i) => part.traps.filter((t) => t.id === 'gti_next_whole').forEach((t) => expect([closes([m, n, Number(t.answer)]), closes([m, n, Number(t.answer) + (i === 0 ? -1 : 1)])]).toEqual([true, false])))
    }
  })

  it('sides: a count that two thoughts lead to is never drawn', () => {
    for (const d of drafts('gti.sides', 600)) {
      if (d.params!.variant !== 'count') continue
      const [m, n] = readNumbers(d.prompt) as [number, number]
      // Every whole length below the sum, against every one between the limits with the limits themselves.
      expect(m + n - 1).not.toBe(m + n - Math.abs(m - n) + 1)
    }
  })

  it('sides: a slip on the lower limit does not show the rule for the upper one', () => {
    const [low] = rangeDraft(20, 29, { opening: 0, shape: [55, 60, 65], look: 0 })!.parts as [Part]
    for (const { id } of low.traps) for (const text of Object.values(MISTAKES[id]!)) expect(text, id).not.toMatch(/p \+ q|q \+ p/)
  })
})

describe('every story of gti.sides can appear', () => {
  const T = { shape: [55, 60, 65], look: 0 } as const
  const passes = (draft: PartsDraft | null) => sweep(lessonOf('gti.sides')!, { ...templateOf('gti.sides'), draw: () => draft }, 1).empty
  it('also with a number that takes “an”', () => {
    for (let opening = 0; opening < 5; opening++) {
      expect(passes(rangeDraft(8, 19, { ...T, opening }))).toEqual([])
      expect(passes(countDraft(5, 12, { ...T, opening }))).toEqual([])
      expect(passes(countDraft(18, 11, { ...T, opening }))).toEqual([])
      expect(passes(isoscelesDraft(8, 18, opening))).toEqual([])
      expect(passes(setDraft([[4, 7, 11], [13, 5, 9], [3, 14, 8], [6, 6, 13]], opening))).toEqual([])
    }
  })
})

describe('the figures', () => {
  const words = lessonOf('gti.sides')!
  const seen = (id: string) => sweep(words, templateOf(id), 40).seen
  type P = { x: number; y: number }
  const pointsOf = (f: PartsFigure | undefined): Record<string, P> | null => (f?.kind === 'geo' ? Object.fromEntries(f.spec.points.map((q) => [q.id, q])) : null)
  const gap = (u: P, v: P) => Math.hypot(u.x - v.x, u.y - v.y)
  const opening = (pts: Record<string, P>, v: string, u: string, w: string) => cosineAngle(gap(pts[v]!, pts[u]!), gap(pts[v]!, pts[w]!), gap(pts[u]!, pts[w]!))

  it('order: the first picture of a single triangle has one shape for every answer, and the true one comes after the answer', () => {
    let looked = 0
    for (const { answer, draft } of seen('gti.order')) {
      const { variant, a, b, c } = draft.params!
      if (variant === 'shared' || !answer.figures) continue
      const names = Object.keys(pointsOf(answer.figures[0])!)
      const corners = (f: PartsFigure | undefined) => names.map((v) => opening(pointsOf(f)!, v, ...(names.filter((n) => n !== v) as [string, string])))
      for (const drawn of corners(answer.figures[0])) expect(Math.abs(drawn - 60)).toBeLessThan(17)
      expect(answer.givens?.join()).toContain('not drawn to scale')
      // Nothing changes before the last answer is in.
      expect(answer.parts.slice(0, -1).some((part) => part.figureAfter)).toBe(false)
      const sizes = [a, b, c].map(Number) as [number, number, number]
      const wanted = variant === 'angles' ? sizes.map((far, i) => cosineAngle(sizes[(i + 1) % 3]!, sizes[(i + 2) % 3]!, far)) : sizes
      corners(answer.parts.at(-1)!.figureAfter).forEach((drawn, i) => expect(drawn).toBeCloseTo(wanted[i]!, 0))
      looked++
    }
    expect(looked).toBeGreaterThan(20)
  })

  it('hinge: the first picture shows two equal triangles, and the one after the answer shows the answer', () => {
    let after = 0
    for (const { answer } of seen('gti.hinge')) {
      const thirds = (f: PartsFigure | undefined) => {
        const pts = pointsOf(f)!
        const [a, , c, d, , e] = Object.keys(pts) as string[]
        return gap(pts[a!]!, pts[c!]!) - gap(pts[d!]!, pts[e!]!)
      }
      expect(Math.abs(thirds(answer.figures![0]))).toBeLessThan(1e-4)
      const part = answer.parts[0]!
      if (!part.figureAfter || part.kind !== 'choice') continue
      const right = readPlain(part.choices.find((c) => c.id === part.answer)!.text)
      const d = thirds(part.figureAfter)
      expect(right).toContain(Math.abs(d) < 1e-4 ? '=' : d > 0 ? '>' : '<')
      after++
    }
    expect(after).toBeGreaterThan(10)
  })
})

it('takes the limits as she may type them', () => {
  const part = rangeDraft(7, 12, { opening: 0, shape: [55, 60, 65], look: 0 })!.parts[1]!
  for (const typed of ['19', '19.0', ' 19 ']) expect(gradePart(part, { b: typed }).verdict, typed).toBe('correct')
  // The whole inequality or a unit is a matter of writing, not a mistake.
  for (const typed of ['x < 19', 'x<19', '19 cm']) expect(gradePart(part, { b: typed }).verdict, typed).not.toBe('wrong')
})

it('takes a length with the unit of its story', () => {
  const T = { shape: [55, 60, 65], look: 0 } as const
  const units = [
    { opening: 2, typed: ['ft', 'ft.', 'feet'] },
    { opening: 3, typed: ['m', 'meters'] },
    { opening: 4, typed: ['cm', 'centimeters'] },
  ]
  for (const { opening, typed } of units) {
    const [a, b] = rangeDraft(19, 30, { ...T, opening })!.parts as [Part, Part]
    for (const u of typed) {
      expect(gradePart(a, { a: `11 ${u}` }).verdict, u).toBe('correct')
      expect(gradePart(b, { b: `49${u}` }).verdict, u).toBe('correct')
      expect(gradePart(a, { a: `30 ${u}` }).verdict, u).toBe('mistake')
    }
  }
  for (const [opening, typed] of [[1, ['36 cm', '36cm']], [2, ['36 in.', '36 in', '36 inches']], [3, ['36 m', '36 meters']]] as const) for (const t of typed) expect(gradePart(isoscelesDraft(6, 15, opening).parts[0]!, { a: t }).verdict, t).toBe('correct')
})

it('takes an angle with and without its sign', () => {
  const part = sidesDraft({ names: ABC }, [48, 71, 61], [0, 1]).parts[0]!
  for (const typed of ['61', '61°', '61 degrees']) expect(gradePart(part, { a: typed }).verdict, typed).toBe('correct')
})
