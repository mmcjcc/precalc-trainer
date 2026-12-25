/** The ways a right set or value is typed, with the near misses that must not pass beside them. */
import { describe, expect, it } from 'vitest'
import { parseInterval, parseSetBuilder, setToInterval } from '@/notation'
import { plainSetForms } from '@/notation/sets/forms'
import { parseSetAnswer, parseValueAnswer } from './answer'
import { checkDecomposition } from './compose'
import { gradeDomain, gradeRange } from './index'

const read = (text: string) => {
  const r = parseSetAnswer(text)
  return r.ok ? setToInterval(r.set) : `back: ${r.error.message}`
}

const SAME: [set: string, typed: string[]][] = [
  ['(-inf, 3]', ['(-inf, 3].', 'x =< 3', 'x < = 3', 'x ≤ 3.', '{x | x ⩽ 3}', '{x ∈ ℝ | x <= 3}', '{x in R | x <= 3}', '{x such that x <= 3}', 'x ∈ (-inf, 3]', 'Domain: (-inf, 3]', 'Domain: x <= 3', 'D = (-inf, 3]', '(-infinite, 3]', '(-inf; 3]', '3 => x', 'x is less than or equal to 3', 'all real numbers less than or equal to 3', '{x <= 3}']],
  ['[3, inf)', ['x => 3', 'y ≥ 3', 'f(x) >= 3', '3 <= f(x)', '{f(x) | f(x) >= 3}', 'Range: [3, inf)']],
  ['(-8, -5] U [2, inf)', ['{x | x > -8, x <= -5 or x >= 2}', '(-8 < x <= -5) or x >= 2', '{x | -8 < x <= -5} U {x | x >= 2}', '(-8, -5] or [2, ∞)']],
  ['(-inf, -3) U (2, inf)', ['x>2orx<-3', '{x | (x > 2) or x < -3}', 'x < -3 ∨ x > 2']],
  ['(2, 5)', ['x > 2, x < 5', 'x > 2 & x < 5', '2 < x < 5', '((2), (5))']],
  ['(7/2, inf)', ['(3 1/2, inf)', 'x > 3 1/2', '((7/2), inf)', 'x > (7/2)', '(3½, inf)']],
  ['[-5/2, 1)', ['[-2 1/2, 1)', '[-(5/2), 1)', '[-2½, 1)']],
  ['{-3, 2}', ['{2, -3}', 'x = 2, x = -3', 'x = 2 or x = -3', '{x | x = 2, x = -3}']],
  ['(-inf, inf)', ['any real number', 'All reals', 'x ∈ ℝ', 'R', 'everything', 'x can be any real number', '{all real numbers}', '{x | x ∈ ℝ}']],
  ['{}', ['none', 'no solution', 'DNE', 'empty set', '∅']],
  ['(-inf, -5) U (-5, -3) U (-3, inf)', ['x ≠ -5, -3', 'x ≠ -5 and -3', 'x ≠ -5; x ≠ -3', 'x≠-5andx≠-3', '{x | x ≠ -5, -3}', 'x ≠ {-5, -3}', 'all real numbers except x = -5 and x = -3', 'all real numbers except for -5 or -3', "x can't be -5 or -3"]],
  ['(-inf, 3) U (3, inf)', ['all real numbers, x ≠ 3', 'ℝ \\ {3}', 'ℝ - {3}', '(-inf, inf) except 3', 'all x except 3', 'x =/= 3', 'x <> 3', '{x ∈ ℝ | x ≠ 3}', '{x | x ∈ ℝ, x ≠ 3}', 'x is not 3']],
  ['(2, 3) U (3, inf)', ['{x|x>2, x≠3}', '{x | x > 2 and x ≠ 3}']],
]

describe('one set, many ways to type it', () => {
  it.each(SAME.flatMap(([set, typed]) => typed.map((t) => [t, set] as const)))('%s is %s', (typed, set) => {
    expect(read(typed)).toBe(set)
  })

  // The other bracket, the other sign, one number missing: another set, never the same one.
  it.each([
    ['(-inf, 3).', '(-inf, 3)'],
    ['x < 3.', '(-inf, 3)'],
    ['x => -3', '[-3, inf)'],
    ['x ≠ 5, 3', '(-inf, 3) U (3, 5) U (5, inf)'],
    ['all real numbers except -5', '(-inf, -5) U (-5, inf)'],
    ['(3 1/3, inf)', '(10/3, inf)'],
    ['x = 2', '{2}'],
    ['x < 2 and x > 5', '{}'],
  ])('%s stays %s', (typed, set) => {
    expect(read(typed)).toBe(set)
  })
})

describe('what cannot be taken says what to write', () => {
  it.each([
    ['hello', /not something I can read here/],
    ['?', /interval notation/],
    ['real', /not something I can read here/],
    ['3', /isn't a set/],
    ['-2, 3', /parentheses or brackets/],
    ['1 to 5', /parentheses or brackets/],
    ['(3, -2)', /smaller number goes first/],
    ['(-2, 3', /Close the interval/],
    ['[3, ∞[', /not \[/],
    [']3, ∞[', /gets a parenthesis/],
    ['(-inf, 2) and (5, inf)', /Write U between the pieces/],
    ['x < 2 U x > 5', /write "or"/],
    ['x < 2, x > 5', /write "or" between them/],
    ['x < -2 or > 5', /Write the letter again/],
    ['x != -5 or x != -3', /With ≠/],
    ['(-inf, 3]..', /Unexpected/],
    ['12345678901234567890', /Couldn't read the number/],
    ['|x| < 3', /./],
    ['{x | }', /./],
  ])('%s', (typed, message) => {
    expect(read(typed)).toMatch(/^back: /)
    expect(read(typed)).toMatch(message)
  })

  it('never names a box that is not on the screen', () => {
    for (const t of ['x <= 2', 'hello', '{x | x <= 2}', 't > 5', 'any']) {
      const r = parseInterval(t)
      expect(r.ok ? '' : r.error.message).not.toMatch(/box/)
    }
  })

  it('the interval box still asks for an interval, and the set-builder box for a set', () => {
    expect(parseInterval('x <= 2').ok).toBe(false)
    expect(parseInterval('{x | x <= 2}').ok).toBe(false)
    expect(parseSetBuilder('x <= 2').ok).toBe(false)
    expect(parseSetBuilder('(-inf, 2]').ok).toBe(false)
    expect(parseSetBuilder('{x | x ≠ 2}').ok).toBe(false)
  })
})

it('keeps every character in its place, so an error points at what she typed', () => {
  for (const t of ['Domain: x =< 3.', '{x ∈ ℝ | x > 2}', 'f(x) >= 2', '{x such that x > 1}', 'x ∈ (1, 2)', 'x < = 2']) {
    expect(plainSetForms(t)).toHaveLength(t.length)
  }
})

it('a domain is about x and a range about the outputs', () => {
  expect(gradeDomain('sqrt(x - 3)', 'f(x) >= 3')).toMatchObject({ verdict: 'invalid', message: expect.stringMatching(/inputs/) as string })
  expect(gradeDomain('sqrt(x - 3)', 'x => 3').verdict).toBe('correct')
  expect(gradeRange('sqrt(x - 3)', 'f(x) >= 0').verdict).toBe('correct')
  expect(gradeRange('sqrt(x - 3)', 'f(x) > 0').verdict).not.toBe('correct')
})

describe('values', () => {
  it.each(['undefined.', 'D.N.E.', 'dne', "doesn't exist", 'doesn’t exist', 'it is undefined', "it's undefined", '= undefined', 'f(3) is undefined', '(f o g)(-1) = undefined', 'there is none', 'not defined'])('%s means undefined', (typed) => {
    expect(parseValueAnswer(typed)).toEqual({ ok: true, undefined: true })
  })
  it.each(['7', '= 7', 'y = 7', 'f(3) = 7', '(f o g)(2) = 7', '7.', '(7)'])('%s is seven', (typed) => {
    const r = parseValueAnswer(typed)
    expect(r.ok && !r.undefined && r.text.replace(/[()]/g, '')).toMatch(/^7\.?$/)
  })
  it.each(['', '?', 'hello', 'x + 1', 'x = 7', 'undefined 3', 'not undefined'])('%s is sent back', (typed) => {
    expect(parseValueAnswer(typed).ok).toBe(false)
  })
})

describe('decomposition', () => {
  it.each([
    ['1/u^2', '-4x'],
    ['1/g^2', '-4x'],
    ['f(u) = 1/u^2', 'u = -4x'],
    ['y = 1/x^2', 'g(x) = -4x'],
  ])('f = %s with g = %s gives 1/(-4x)^2', (f, g) => {
    expect(checkDecomposition('1/(-4x)^2', f, g).ok).toBe(true)
  })
  it('two letters, a word and the wrong order are not taken', () => {
    expect(checkDecomposition('1/(-4x)^2', '1/(ux)', '-4x').ok).toBe(false)
    expect(checkDecomposition('1/(-4x)^2', 'hello', '-4x').ok).toBe(false)
    expect(checkDecomposition('1/(-4x)^2', '-4u', '1/x^2').ok).toBe(false)
  })
  it('says that f and g are the other way round, never that they match, when the two share no x', () => {
    const r = checkDecomposition('sqrt(-2x - 3)', '-2x - 3', 'sqrt(x)')
    expect(r).toMatchObject({ ok: false, reason: 'not_equal' })
    expect(r.message).toMatch(/other way round/)
    expect(r.message).not.toMatch(/matches/)
  })
})
