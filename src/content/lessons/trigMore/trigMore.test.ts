/** trigMore: the kit's standard tests, every case worked by hand, and each problem solved again from its words. */
import { describe, expect, it } from 'vitest'
import { gradePart } from '@/content/parts/grade'
import { entriesFor, expectDraft, lessonContract, readPlain, solveAgain, sweep } from '@/content/parts/testing'
import { lessonOf } from '@/content/parts/define'
import type { Part, PartGrade, PartsAnswer, PartsDraft } from '@/content/parts/types'
import { makeRng } from '@/content/rng'
import { EQUATIONS, FORMULAS } from '.'
import { GIVEN, givenDraft, type Given } from './given'
import { IDENTITY, productDraft, quadraticDraft, zeroAt } from './identity'
import { MULTIPLE, multipleDraft } from './multiple'
import { whole } from './write'

lessonContract(EQUATIONS, {
  repeats: { 'tm.multiple/a': { max: 0.2, reason: 'sine and cosine have six special values besides 0, 1 and −1, and they share four problems in five' } },
})
lessonContract(FORMULAS)

type Choice = Extract<Part, { kind: 'choice' }>
const flat = (t: string): string => readPlain(t).replace(/\s+/g, '')
const shown = (d: PartsDraft): string => flat(d.display![0]!)

/** The choice that reads like this, so that a hand case names the equation and not the id. */
function choose(draft: PartsDraft, text: string): string {
  const { choices } = draft.parts.find((p): p is Choice => p.kind === 'choice')!
  const hit = choices.find((c) => flat(c.text) === flat(text))
  if (!hit) throw new Error(`no choice reads ${text}: ${choices.map((c) => flat(c.text)).join(' | ')}`)
  return hit.id
}

describe('tm.multiple, by hand', () => {
  it('2 sin 2x − 1 = 0', () => {
    const d = multipleDraft({ fn: 'sin', k: 2, a: whole(2), b: whole(-1) })
    expect(shown(d)).toBe('2sin2x-1=0')
    expectDraft(d, { a: '1/2', b: choose(d, '$[0, 4\\pi)$'), c: 'π/6, 5π/6, 13π/6, 17π/6', d: 'π/12, 5π/12, 13π/12, 17π/12' }, {
      a: { term_across_sign: '-1/2' },
      b: { tm_turn_not_stretched: choose(d, '$[0, 2\\pi)$') },
      c: { tm_turn_not_stretched: 'π/6, 5π/6', te_one_quadrant: 'π/6, 13π/6' },
      d: { tm_turn_not_stretched: 'π/12, 5π/12', te_one_quadrant: 'π/12, 13π/12', tm_k_not_divided: 'π/6, 5π/6, 13π/6, 17π/6' },
    })
  })
  it('2 tan 3x − 2 = 0', () => {
    const d = multipleDraft({ fn: 'tan', k: 3, a: whole(2), b: whole(-2) })
    expect(shown(d)).toBe('2tan3x-2=0')
    expectDraft(d, { a: '1', b: choose(d, '$[0, 6\\pi)$'), c: 'π/4, 5π/4, 9π/4, 13π/4, 17π/4, 21π/4', d: 'π/12, 5π/12, 3π/4, 13π/12, 17π/12, 7π/4' }, {
      a: { term_across_sign: '-1' },
      b: { tm_turn_not_stretched: choose(d, '$[0, 2\\pi)$') },
      c: { tm_turn_not_stretched: 'π/4, 5π/4', te_one_quadrant: 'π/4, 9π/4, 17π/4' },
      d: { tm_turn_not_stretched: 'π/12, 5π/12', te_one_quadrant: 'π/12, 3π/4, 17π/12', tm_k_not_divided: 'π/4, 5π/4, 9π/4, 13π/4, 17π/4, 21π/4' },
    })
  })
  it('2 cos(x/2) − √3 = 0', () => {
    const d = multipleDraft({ fn: 'cos', k: 0.5, a: whole(2), b: [-1, 3] })
    expectDraft(d, { a: '√3/2', b: choose(d, '$[0, \\pi)$'), c: 'π/6', d: 'π/3' }, {
      a: { term_across_sign: '-√3/2' },
      b: { tm_turn_not_stretched: choose(d, '$[0, 2\\pi)$') },
      c: { tm_turn_not_stretched: 'π/6, 11π/6' },
      d: { tm_turn_not_stretched: 'π/3, 11π/3', tm_k_wrong_way: 'π/12', tm_k_not_divided: 'π/6' },
    })
  })
  it('√2 cos 2x + 1 = 0', () => {
    const d = multipleDraft({ fn: 'cos', k: 2, a: [1, 2], b: whole(1) })
    expect(shown(d)).toBe('√2cos2x+1=0')
    expectDraft(d, { a: '-√2/2', b: choose(d, '$[0, 4\\pi)$'), c: '3π/4, 5π/4, 11π/4, 13π/4', d: '3π/8, 5π/8, 11π/8, 13π/8' }, {
      a: { term_across_sign: '√2/2' },
      b: { tm_turn_not_stretched: choose(d, '$[0, 2\\pi)$') },
      c: { tm_turn_not_stretched: '3π/4, 5π/4', te_one_quadrant: '3π/4, 11π/4' },
      d: { tm_turn_not_stretched: '3π/8, 5π/8', te_one_quadrant: '3π/8, 11π/8', tm_k_not_divided: '3π/4, 5π/4, 11π/4, 13π/4' },
    })
  })
  it('sine of x/2 fits twice into half a turn, so stopping at one turn is no slip there', () => {
    const d = multipleDraft({ fn: 'sin', k: 0.5, a: whole(2), b: whole(-1) })
    expectDraft(d, { a: '1/2', c: 'π/6, 5π/6', d: 'π/3, 5π/3' }, { c: { te_one_quadrant: 'π/6' }, d: { te_one_quadrant: 'π/3', tm_k_wrong_way: 'π/12, 5π/12', tm_k_not_divided: 'π/6, 5π/6' } })
    expect(d.parts.slice(2).flatMap((p) => p.traps.map((t) => t.id))).not.toContain('tm_turn_not_stretched')
  })
  it('says so when the list is right but not finished', () => {
    const d = multipleDraft({ fn: 'sin', k: 2, a: whole(2), b: whole(-1) })
    const grade = gradePart(d.parts[3]!, entriesFor(d.parts[3]!, 'π/12, 5π/12, 13π/12'))
    expect(grade.message).toMatch(/Right so far/)
  })
})

describe('tm.identity, by hand', () => {
  it('2 cos²x + sin x − 1 = 0', () => {
    const d = quadraticDraft({ trade: 'square', fn: 'sin', factors: [zeroAt(1), zeroAt(-1, 2)], layout: 'zero' })
    expect(shown(d)).toBe(flat('$2\\cos^2 x + \\sin x - 1 = 0$'))
    expectDraft(d, { a: choose(d, '$2\\sin^2 x - \\sin x - 1 = 0$'), b: '1, -1/2', c: 'π/2, 7π/6, 11π/6' }, {
      a: { trig_pythag_sign: choose(d, '$2\\sin^2 x + \\sin x - 3 = 0$') },
      b: { poly_zero_sign_reversed: '-1, 1/2' },
      c: { te_one_quadrant: 'π/2, 7π/6' },
    })
  })
  it('sin 2x = cos x', () => {
    const d = productDraft({ a: whole(1), b: whole(1), fn: 'cos' })
    expect(shown(d)).toBe('sin2x=cosx')
    expectDraft(d, { a: choose(d, '$2\\sin x\\cos x - \\cos x = 0$'), b: 'π/6, π/2, 5π/6, 3π/2' }, {
      a: { ta_double_linear: choose(d, '$2\\sin x - \\cos x = 0$') },
      b: { te_lost_solution: 'π/6, 5π/6', te_one_quadrant: 'π/6, π/2' },
    })
  })
  it('cos 2x = sin x', () => {
    const d = quadraticDraft({ trade: 'double', fn: 'sin', factors: [zeroAt(1, 2), zeroAt(-1)] })
    expect(shown(d)).toBe('cos2x=sinx')
    expectDraft(d, { a: choose(d, '$2\\sin^2 x + \\sin x - 1 = 0$'), b: '1/2, -1', c: 'π/6, 5π/6, 3π/2' }, {
      a: { ta_double_mix: choose(d, '$2\\sin^2 x - \\sin x - 1 = 0$') },
      b: { poly_zero_sign_reversed: '-1/2, 1' },
      c: { te_one_quadrant: 'π/6, 3π/2' },
    })
  })
  it('sec²x = 2 tan x', () => {
    const d = quadraticDraft({ trade: 'secant', fn: 'tan', factors: [zeroAt(1), zeroAt(1)] })
    expect(shown(d)).toBe(flat('$\\sec^2 x = 2\\tan x$'))
    expectDraft(d, { a: choose(d, '$\\tan^2 x - 2\\tan x + 1 = 0$'), b: '1', c: 'π/4, 5π/4' }, {
      a: { trig_pythag_sign: choose(d, '$\\tan^2 x - 2\\tan x - 1 = 0$') },
      b: { poly_zero_sign_reversed: '-1' },
      c: { te_one_quadrant: 'π/4' },
    })
  })
  it('a value past one is no value', () => {
    // 2 sin²x + 5 sin x + 2 = (2 sin x + 1)(sin x + 2)
    const d = quadraticDraft({ trade: 'square', fn: 'sin', factors: [zeroAt(-1, 2), zeroAt(-2)] })
    expect(shown(d)).toBe(flat('$2\\cos^2 x = 5\\sin x + 4$'))
    expectDraft(d, { b: '-1/2', c: '7π/6, 11π/6' }, { b: { te_no_solution: '-1/2, -2', poly_zero_sign_reversed: '1/2' } })
  })
  it('dividing by sin x loses the value zero', () => {
    const d = quadraticDraft({ trade: 'double', fn: 'sin', factors: [zeroAt(0), zeroAt(1, 2, 3)] })
    expect(shown(d)).toBe(flat('$\\cos 2x = 1 - \\sqrt{3}\\sin x$'))
    expectDraft(d, { b: '0, √3/2', c: '0, π/3, 2π/3, π' }, { b: { te_lost_solution: '√3/2' }, c: { te_one_quadrant: '0, π/3' } })
  })
  it('sin 2x = sin x: the product without its 2', () => {
    const d = productDraft({ a: whole(1), b: whole(1), fn: 'sin' })
    expect(shown(d)).toBe('sin2x=sinx')
    expectDraft(d, { a: choose(d, '$2\\sin x\\cos x - \\sin x = 0$'), b: '0, π/3, π, 5π/3' }, {
      a: { tm_double_two_lost: choose(d, '$\\sin x\\cos x - \\sin x = 0$'), term_across_sign: choose(d, '$2\\sin x\\cos x + \\sin x = 0$') },
      b: { te_lost_solution: 'π/3, 5π/3', te_one_quadrant: '0, π/3', tm_end_counted: '0, π/3, π, 5π/3, 2π' },
    })
  })
  it('2π is a solution of the equation but not in the interval', () => {
    const d = quadraticDraft({ trade: 'square', fn: 'sin', factors: [zeroAt(0), zeroAt(-1)], layout: 'mixed' })
    expect(shown(d)).toBe(flat('$\\cos^2 x - \\sin x = 1$'))
    for (const list of ['0, π, 3π/2, 2π', 'π, 3π/2, 2π']) expectDraft(d, { c: '0, π, 3π/2' }, { c: { tm_end_counted: list } })
  })
})

describe('tm.given, by hand', () => {
  const at = (known: Given['known'], quadrant: Given['quadrant'], ...triangle: [number, number, number]): Given => ({ known, quadrant, triangle })
  it('sin A = 3/5 in II, cos B = 5/13 in I: sin(A + B)', () =>
    expectDraft(givenDraft({ asked: 'sin', sign: 1, A: at('sin', 2, 3, 4, 5), B: at('cos', 1, 12, 5, 13) }), { a: '-4/5', b: '12/13', c: '-33/65' }, {
      a: { ta_quadrant_sign: '4/5' },
      c: { ta_quadrant_sign: '63/65', ta_formula_mix: '-56/65', tm_sum_split: '99/65' },
    }))
  it('cos A = −8/17 in III, sin B = 4/5 in II: cos(A − B)', () =>
    expectDraft(givenDraft({ asked: 'cos', sign: -1, A: at('cos', 3, 15, 8, 17), B: at('sin', 2, 4, 3, 5) }), { a: '-15/17', b: '-3/5', c: '-36/85' }, {
      a: { ta_quadrant_sign: '15/17' },
      b: { ta_quadrant_sign: '3/5' },
      c: { ta_quadrant_sign: '36/85', ta_cos_sign: '84/85', ta_formula_mix: '77/85', tm_sum_split: '11/85' },
    }))
  it('sin A = 3/5 in I, cos B = 12/13 in I: tan(A + B)', () =>
    expectDraft(givenDraft({ asked: 'tan', sign: 1, A: at('sin', 1, 3, 4, 5), B: at('cos', 1, 5, 12, 13) }), { a: '3/4', b: '5/12', c: '56/33' }, { c: { tm_tan_sign: '8/9', tm_sum_split: '7/6' } }))
  it('sin A = −5/13 in III, cos B = 4/5 in IV: sin(A − B)', () =>
    expectDraft(givenDraft({ asked: 'sin', sign: -1, A: at('sin', 3, 5, 12, 13), B: at('cos', 4, 3, 4, 5) }), { a: '-12/13', b: '-3/5', c: '-56/65' }, {
      a: { ta_quadrant_sign: '12/13' },
      b: { ta_quadrant_sign: '3/5' },
      c: { ta_quadrant_sign: '16/65', ta_formula_mix: '-33/65', tm_sum_split: '14/65' },
    }))
  it('cos A = −7/25 in III, sin B = 5/13 in I: cos(A + B) with a plus in the middle is the formula’s sign, not the quadrant’s', () =>
    expectDraft(givenDraft({ asked: 'cos', sign: 1, A: at('cos', 3, 24, 7, 25), B: at('sin', 1, 5, 12, 13) }), { a: '-24/25', b: '12/13', c: '36/325' }, { c: { ta_cos_sign: '-204/325' } }))

  // All quadrants, both signs and every choice of given ratios, on 3-4-5 and 5-12-13: every product is over 65.
  const typed = (n: number): string => {
    const g = [65, 13, 5].find((d) => n % d === 0) ?? 1
    return g === 65 ? String(n / 65) : `${n / g}/${65 / g}`
  }
  const say = (part: Part, text: string): PartGrade => gradePart(part, entriesFor(part, text))
  const QUADRANTS = [1, 2, 3, 4] as const
  const pairs = QUADRANTS.flatMap((qa) => QUADRANTS.flatMap((qb) => (['sin', 'cos'] as const).flatMap((ka) => (['sin', 'cos'] as const).flatMap((kb) => ([1, -1] as const).map((sign) => ({ sign, A: at(ka, qa, 3, 4, 5), B: at(kb, qb, 5, 12, 13) }))))))
  const signs = (quadrant: number): [number, number] => [quadrant < 3 ? 1 : -1, quadrant === 1 || quadrant === 4 ? 1 : -1]

  it('names a wrong sign in the middle for what it is', () => {
    let covered = 0
    for (const { sign, A, B } of pairs) {
      const [[sa, ca], [sb, cb]] = [signs(A.quadrant), signs(B.quadrant)]
      const where = JSON.stringify({ sign, A, B })
      const cosine = say(givenDraft({ asked: 'cos', sign, A, B })!.parts[2]!, typed(48 * ca * cb + sign * 15 * sa * sb))
      expect(cosine.verdict === 'mistake' && cosine.mistake, where).toBe('ta_cos_sign')
      const sine = say(givenDraft({ asked: 'sin', sign, A, B })!.parts[2]!, typed(36 * sa * cb - sign * 20 * ca * sb))
      if (sine.verdict === 'mistake') {
        covered++
        expect(sine.witness, where).toMatch(/in the middle of the formula/)
      } else expect(sine.verdict, where).toBe('wrong')
    }
    expect(covered).toBeGreaterThan(20)
  })
  it('does not claim to know which sign got lost when only the sign of the result is wrong', () => {
    let named = 0
    for (const { sign, A, B } of pairs)
      for (const asked of ['sin', 'cos', 'tan'] as const) {
        const part = givenDraft({ asked, sign, A, B })!.parts[2]!
        const answer = part.answer as string
        const grade = say(part, answer.startsWith('-') ? answer.slice(1) : `-${answer}`)
        if (grade.verdict !== 'mistake') continue
        named++
        expect(grade.witness).toMatch(/^The size is right, but a sign got lost\./)
      }
    expect(named).toBeGreaterThan(20)
  })
  it('tan(A − B) for tan(A + B) may be a tangent’s sign or both signs of the formula', () => {
    // tan A = 3/4, tan B = −5/12: the sum is 16/63, and with +5/12 it is 56/33.
    const c = givenDraft({ asked: 'tan', sign: 1, A: at('sin', 1, 3, 4, 5), B: at('cos', 4, 5, 12, 13) })!.parts[2]!
    const grade = say(c, '56/33')
    expect(grade.verdict === 'mistake' && grade.witness).toMatch(/tan B.*both signs in the formula/)
  })
  it('turns down a result that is zero or does not exist', () => {
    // A and B are complementary: cos(A + B) = 0 and tan(A + B) does not exist.
    const [A, B] = [at('sin', 1, 3, 4, 5), at('sin', 1, 4, 3, 5)]
    expect(givenDraft({ asked: 'cos', sign: 1, A, B })).toBeNull()
    expect(givenDraft({ asked: 'tan', sign: 1, A, B })).toBeNull()
  })
})

// --- solved again from the printed words, with plain Math and none of the lesson's code ------------------------------

type Fn = (x: number) => number
const TAU = 2 * Math.PI

/** One side of a printed equation, "2√3 sin x/2 - 3" or "4 cos^2 x", as a function of x. */
function side(text: string): Fn {
  const s = text.replace(/\s+/g, '')
  const terms = s.match(/[+-]?[^+-]+/g)!
  const parts = terms.map((term): Fn => {
    const m = /^([+-]?)(\d*)(?:√(\d+))?((?:(?:sin|cos|tan|sec)(?:\^2)?(?:\dx|x\/2|x))*)$/.exec(term)
    if (!m) throw new Error(`cannot read the term ${term} of ${text}`)
    const c = (m[1] === '-' ? -1 : 1) * (m[2] ? Number(m[2]) : 1) * Math.sqrt(Number(m[3] ?? 1))
    const factors = [...m[4]!.matchAll(/(sin|cos|tan|sec)(\^2)?(\dx|x\/2|x)/g)].map(([, fn, squared, inside]): Fn => {
      const k = inside === 'x/2' ? 0.5 : inside === 'x' ? 1 : Number(inside![0])
      return (x) => (fn === 'sec' ? 1 / Math.cos(k * x) : Math[fn as 'sin'](k * x)) ** (squared ? 2 : 1)
    })
    return (x) => factors.reduce((v, f) => v * f(x), c)
  })
  return (x) => parts.reduce((v, f) => v + f(x), 0)
}
/** Left side minus right side. */
function difference(equation: string): Fn {
  const [left, right] = readPlain(equation).split('=').map(side) as [Fn, Fn]
  return (x) => left(x) - right(x)
}

/** Every multiple of π/72 in one full turn that makes the two sides equal: all the special angles, halved or cut in three, are among them. */
function solutionsOf(f: Fn): number[] {
  const at = Array.from({ length: 144 }, (_, i) => (i * Math.PI) / 72)
  // Tangent and secant blow up at some of these; a value there is huge, never zero.
  const found = at.filter((x) => Math.abs(f(x)) < 1e-9)
  // Nothing in between: the sign of f never changes elsewhere without a jump.
  for (let i = 0; i < 1440; i++) {
    const [x, y] = [((i + 0.5) * TAU) / 1440, ((i + 1.5) * TAU) / 1440]
    if (f(x) * f(y) < 0 && Math.abs(f(x)) + Math.abs(f(y)) < 1) {
      const near = found.some((s) => Math.abs(s - x) < 0.01 || Math.abs(s - x + TAU) < 0.01)
      if (!near) throw new Error(`a solution near ${x} is no special angle`)
    }
  }
  return found
}

const pick = (p: PartsAnswer, right: (text: string) => boolean): string => {
  const hits = p.parts.find((part): part is Choice => part.kind === 'choice')!.choices.filter((c) => right(c.text))
  expect(hits.map((c) => c.id), p.display![0]).toHaveLength(1)
  return hits[0]!.id
}
const distinct = (values: readonly number[]): number[] => values.filter((v, i) => values.findIndex((w) => Math.abs(w - v) < 1e-9) === i)

solveAgain(EQUATIONS, 'tm.multiple', (p) => {
  const text = readPlain(p.display![0]!)
  const [, fn, inside] = /(sin|cos|tan) ?(\dx|x\/2)/.exec(text)!
  const k = inside === 'x/2' ? 0.5 : Number(inside![0])
  const xs = solutionsOf(difference(p.display![0]!))
  const kx = xs.map((x) => k * x)
  return {
    a: Math[fn as 'sin'](kx[0]!),
    // The interval has to end where kx ends when x reaches 2π.
    b: pick(p, (t) => Math.abs(Number(/, (\d*)π\)|, (\d*)π\/(\d)/.exec(readPlain(t))!.slice(1).reduce<number>((v, n, i) => (n === undefined ? v : n === '' ? v : i === 2 ? v / Number(n) : Number(n)), 1)) - 2 * k) < 1e-9),
    c: kx,
    d: xs,
  }
})

/** Whether two equations say the same thing: one side is always the same multiple of the other. */
function sameEquation(f: Fn, g: Fn): boolean {
  const ratios = [0.3, 0.9, 1.4, 2.2, 3.7, 4.4, 5.9].map((x) => f(x) / g(x))
  return ratios.every((r) => Math.abs(r - ratios[0]!) < 1e-7 * Math.abs(r))
}

solveAgain(EQUATIONS, 'tm.identity', (p) => {
  const given = difference(p.display![0]!)
  const xs = solutionsOf(given)
  const a = pick(p, (t) => sameEquation(given, difference(t)))
  if (p.parts.length === 2) return { a, b: xs }
  const [, fn] = /Values of (sin|cos|tan) x/.exec(p.parts[1]!.label)!
  return { a, b: distinct(xs.map((x) => Math[fn as 'sin'](x))), c: xs }
})

solveAgain(FORMULAS, 'tm.given', (p) => {
  const s = readPlain(p.prompt)
  // The angle itself, from the inverse sine or cosine and the quadrant.
  const angleOf = (letter: string): number => {
    const [, numeral, fn, top, bottom] = new RegExp(`ngle ${letter} is in Quadrant (IV|I{1,3}) with (sin|cos) ${letter} = (-?\\d+)/(\\d+)`).exec(s)!
    const value = Number(top) / Number(bottom)
    const both = fn === 'sin' ? [Math.asin(value), Math.PI - Math.asin(value)] : [Math.acos(value), -Math.acos(value)]
    const quadrant = ['I', 'II', 'III', 'IV'].indexOf(numeral!)
    const fits = both.map((t) => ((t % TAU) + TAU) % TAU).filter((t) => Math.floor(t / (Math.PI / 2)) === quadrant)
    expect(fits, s).toHaveLength(1)
    return fits[0]!
  }
  const [A, B] = [angleOf('A'), angleOf('B')]
  const [, asked, op] = /exact value of (sin|cos|tan) ?\(A ([+-]) B\)/.exec(s)!
  const missing = (letter: string): 'sin' | 'cos' => (new RegExp(`sin ${letter} =`).test(s) ? 'cos' : 'sin')
  const own = (letter: string, t: number): number => (asked === 'tan' ? Math.tan(t) : Math[missing(letter)](t))
  return { a: own('A', A), b: own('B', B), c: Math[asked as 'sin'](op === '+' ? A + B : A - B) }
})

// --- what the kit does not look at ------------------------------------------------------------------------------------

const drawn = new Map<string, ReturnType<typeof sweep>['seen']>()
/** Some problems of a type, drawn once. */
function some(t: typeof MULTIPLE): ReturnType<typeof sweep>['seen'] {
  const seen = drawn.get(t.id) ?? sweep(lessonOf(t.id)!, t, 24).seen
  drawn.set(t.id, seen)
  return seen
}

it('hints and messages are plain text: no dollar sign and no TeX, which the screen would show as they are', () => {
  for (const t of [MULTIPLE, IDENTITY, GIVEN])
    for (const { seed, answer } of some(t))
      for (const p of answer.parts) for (const text of [p.label, p.hint, p.nudge, p.wrongNote, ...p.traps.map((x) => x.witness)]) expect(text, `${t.id}, seed ${seed}`).not.toMatch(/[$\\^]/)
}, 600_000)

it('the four equations differ in two ways, each of them twice, so none of them stands out', () => {
  let first = 0
  const seen = some(IDENTITY)
  for (const { seed, answer } of seen) {
    const { choices } = answer.parts[0] as Choice
    // What a reader could compare without the problem: the equation with its signs taken out, and its signs alone.
    const bare = choices.map((c) => flat(c.text).replace(/[+-]/g, ''))
    const signs = choices.map((c) => flat(c.text).replace(/[^+-]/g, ''))
    const at = choices.findIndex((c) => c.id === 'right')
    expect(bare.filter((b) => b === bare[at]).length, `seed ${seed}`).toBeGreaterThanOrEqual(2)
    expect(signs.length - signs.filter((s) => s === signs[at]).length, `seed ${seed}`).toBeGreaterThan(0)
    if (at === 0) first++
  }
  expect(first / seen.length).toBeLessThan(0.45)
}, 600_000)

it('a list that starts at zero is asked for in words, on every problem alike', () => {
  for (const { seed, answer } of some(IDENTITY)) {
    expect(answer.prompt, `seed ${seed}`).toMatch(/starting at zero and stopping just before/)
    expect(readPlain(answer.prompt)).not.toMatch(/0/)
  }
}, 600_000)

/** Many problems without the kit's gate, which is what takes the time. */
const ungated = Array.from({ length: 400 }, (_, seed) => ({ seed, draft: IDENTITY.draw(makeRng(seed), seed)! }))

it('the note on a wrong list of angles tells where the interval ends, on every problem alike', () => {
  for (const { seed, draft } of ungated) expect(draft.parts.at(-1)!.wrongNote, `seed ${seed}`).toMatch(/starts at zero and stops just before 2π/)
})

it('every crossing lies well inside the window the calculator steps ask for', () => {
  for (const { seed, draft } of ungated) {
    const [left] = readPlain(draft.display![0]!).split('=').map(side) as [Fn, Fn]
    const keys = draft.calc!.ti84.map((s) => s.keys).join(' ')
    // ZTrig alone shows −4 to 4; the Nspire opens at a little over 6.
    const [low, high] = [/Ymin = −(\d+)/, /Ymax = (\d+)/].map((r) => Number(r.exec(keys)?.[1] ?? 4)) as [number, number]
    for (const x of solutionsOf(difference(draft.display![0]!))) expect(Math.abs(left(x)), `seed ${seed}: ${draft.display![0]!}`).toBeLessThan(Math.min(low - 1, high - 1, 6))
  }
})

it('no choice for the rewritten equation leaves like terms to add up', () => {
  for (const { seed, draft } of ungated)
    for (const c of (draft.parts[0] as Choice).choices) {
      const names = flat(c.text).split('=')[0]!.split(/[+-]/).filter(Boolean).map((t) => t.replace(/^\d*(?:√\d+)?/, ''))
      expect(new Set(names).size, `seed ${seed}: ${c.text}`).toBe(names.length)
    }
})
