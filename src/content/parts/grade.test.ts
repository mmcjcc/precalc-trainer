import { describe, expect, it } from 'vitest'
import type { ErrorPatternId, SigFigTask } from '@/shared/types'
import { registerChecker } from './checkers'
import { agreeing, answerEntries, answerText, entriesOf, gradePart, measuredPart, trapEntries } from './grade'
import type { Part, PartBox, PartChoice, PartGrade, PartTrap } from './types'

/**
 * Every row of the three course specs' case tables is here (pre-kit section 7, chem-kit section 7, chem-kit-2 section 7), marked by
 * name, with more around each one: accepted spellings, near misses, slips, and what a phone types.
 */

const WRONG_NOTE = 'Look again at the setup.'
const base = { id: 'a', label: 'Answer', hint: '', nudge: '', ruleCard: 'any.card', reveal: [], wrongNote: WRONG_NOTE, traps: [] as PartTrap[] }
const id = (s: string) => s as ErrorPatternId
const trap = (name: string, answer: string, value?: number): PartTrap => ({ id: id(name), answer, witness: `You did ${name}.`, ...(value === undefined ? {} : { value }) })

type Kinds = Part extends infer P ? (P extends { kind: infer K } ? { [Q in keyof P as Q extends keyof typeof base ? never : Q]: P[Q] } & { kind: K } : never) : never
type Loose = Kinds & Partial<Pick<Part, 'traps' | 'unit' | 'wrongNote' | 'label'>>
const part = (p: Loose): Part => ({ ...base, ...p }) as Part

const grade = (p: Part, text: string): PartGrade => gradePart(p, entriesOf(p, text))

/** "right", "note" (not an attempt), "wrong", or the slip's id. */
function verdict(p: Part, text: string): string {
  const g = grade(p, text)
  return g.verdict === 'correct' ? 'right' : g.verdict === 'invalid' ? 'note' : g.verdict === 'mistake' ? g.mistake : 'wrong'
}

type Row = readonly [text: string, verdict: string, message?: RegExp]

function table(name: string, p: Part, rows: readonly Row[]): void {
  describe(name, () => {
    it.each(rows.map((r) => [r[0], r[1], r[2]] as const))('%s is %s', (text, want, message) => {
      const g = grade(p, text)
      expect(verdict(p, text), JSON.stringify(g)).toBe(want)
      if (message) expect(g.verdict === 'correct' ? (g.note ?? '') : g.message).toMatch(message)
      if (g.verdict === 'invalid') expect(g.message.length).toBeGreaterThan(5)
    })
    it('takes its own answer, and refuses nothing at all', () => {
      expect(gradePart(p, answerEntries(p))).toMatchObject({ verdict: 'correct' })
      expect(gradePart(p, {})).toMatchObject({ verdict: 'invalid' })
      expect(grade(p, '   ')).toMatchObject({ verdict: 'invalid' })
      for (const t of p.traps) expect(gradePart(p, trapEntries(p, t)), t.answer).toMatchObject({ verdict: 'mistake', mistake: t.id })
    })
  })
}

// ---------------------------------------------------------------------------
// exact
// ---------------------------------------------------------------------------

table('exact -9/2: one-key fractions and the period of a sentence', part({ kind: 'exact', answer: '-9/2' }), [
  ['-4½', 'right'],
  ['-4 ½', 'right'],
  ['-9⁄2', 'right'],
  ['-9/2.', 'right'],
  ['-4 1/2.', 'right'],
  ['4½', 'wrong'],
  ['-4¼', 'wrong'],
  ['-9½', 'wrong'],
  ['-9/4.', 'wrong'],
])

// 4½ is not 4 times 1/2.
table('exact 2', part({ kind: 'exact', answer: '2' }), [
  ['4½', 'wrong'],
  ['8¼', 'wrong'],
  ['2.', 'right'],
])

table('values -2, 1/2: a space that can mean two things', part({ kind: 'values', what: 'zeros', answer: ['-2', '1/2'] }), [
  ['-2 1/2', 'right'],
  ['1/2 -2', 'right'],
  ['-2, 1/2.', 'right'],
  ['1/2 - 2', 'wrong'],
  ['1/2 -3', 'wrong'],
  ['1 200', 'note', /comma/],
  ['-2 1/3', 'note', /one number or two/],
  ['-5/2', 'wrong'],
  ['2, 1/2', 'wrong'],
])

table('exact 3√2 (pre-kit)', part({ kind: 'exact', answer: '3√2', traps: [trap('t_root3', '3√3'), trap('t_18', '18')] }), [
  ['3sqrt(2)', 'right'],
  ['3√2', 'right'],
  ['3 √ 2', 'right'],
  ['3*sqrt 2', 'right'],
  ['x = 3√2', 'right'],
  ['|v| = 3√2', 'right'],
  ['f(3) = 3√2', 'right'],
  ['f(-2) = 3√2', 'right'],
  ['f(−2)=3√2', 'right'],
  ['f( –2 ) ≈ 3√2', 'right'],
  ['f(3-2) = 3√2', 'note'],
  ['2(-2) = 3√2', 'note'],
  ['sqrt(18)', 'note', /square/],
  ['√18', 'note'],
  ['6/√2', 'note', /denominator/],
  ['4.24', 'note', /exact/],
  ['4.243', 'note', /exact/],
  ['4.242640687', 'note', /exact/],
  ['4.2426406871193', 'note', /exact/],
  ['4.3', 'note'],
  ['4.5', 'wrong'],
  ['3sqrt(3)', 't_root3'],
  ['√27', 't_root3'],
  ['5.196', 't_root3'],
  ['3sqrt(5)', 'wrong'],
  ['-3√2', 'wrong'],
  ['18', 't_18'],
  ['three', 'note'],
  ['3√', 'note'],
  ['?', 'note'],
  ['2x = 6', 'note'],
])

table('exact 5/2', part({ kind: 'exact', answer: '5/2' }), [
  ['5/2', 'right'],
  ['2.5', 'right'],
  ['2.50', 'right'],
  ['2 1/2', 'right'],
  ['+5/2', 'right'],
  ['5⁄2', 'right'],
  ['5÷2', 'right'],
  ['$2.50', 'right'],
  ['2.5%', 'right'],
  ['-5/-2', 'note'],
  ['10/4', 'note', /Reduce/],
  ['2 2/4', 'note', /mixed/],
  ['2 + 1/2', 'note'],
  ['2.6', 'wrong'],
  ['2.4', 'wrong'],
  ['-5/2', 'wrong'],
  ['2/5', 'wrong'],
  ['5/0', 'note'],
  ['2 5', 'note', /space/],
  ['no solution', 'note', /asks for a number/],
])

table('exact -7/3', part({ kind: 'exact', answer: '-7/3', traps: [trap('t_sign', '7/3')] }), [
  ['-7/3', 'right'],
  ['−7/3', 'right'],
  ['–7/3', 'right'],
  ['-(7/3)', 'right'],
  ['7/-3', 'right'],
  ['-2 1/3', 'right'],
  ['m = -7/3', 'right'],
  ['-2.33', 'note', /exact/],
  ['-2.3333333333', 'note', /exact/],
  ['2.33', 't_sign'],
  ['7/3', 't_sign'],
])

// Two spaces on a phone type a full stop.
table('exact 5/2 with a full stop', part({ kind: 'exact', answer: '5/2' }), [
  ['5/2.', 'right'],
  ['x = 5/2.', 'right'],
  ['5 / 2 .', 'right'],
  ['2.5.', 'right'],
  ['5∕2', 'right'],
  ['5/2..', 'note'],
])
table('decimal 12.3 with a full stop', part({ kind: 'decimal', answer: '12.3', value: 12.287, places: 1, unit: 'cm' }), [
  ['12.3.', 'right'],
  ['12.3 cm.', 'right'],
  ['x ~ 12.3', 'right'],
  ['12.', 'note'],
  ['13.', 'wrong'],
])
table('decimal 10 with two figures, where the point counts', part({ kind: 'decimal', answer: '10.', value: 9.96, figs: 2 }), [
  ['10.', 'right'],
  ['x = 10.', 'right'],
])
table('formula with a full stop', part({ kind: 'formula', answer: 'Ca(OH)2' }), [
  ['Ca(OH)2.', 'right'],
  ['CaOH2.', 'wrong'],
])
table('interval with a full stop', part({ kind: 'interval', answer: '(-2, 5]' }), [
  ['(-2, 5].', 'right'],
  ['(-2, 5).', 'wrong'],
])
table('complex with a full stop', part({ kind: 'complex', answer: ['3 - 2i'] }), [
  ['3 − 2i.', 'right'],
])

// A power typed as a plain digit is a slip of the keyboard.
table('expression, powers without ^', part({ kind: 'expression', answer: '(x + 3)^2', vars: ['x'] }), [
  ['(x + 3)2', 'note', /\^/],
  ['(x + 3)3', 'wrong'],
  ['(x + 3)^2.', 'right'],
])
table('expression, a number that does multiply', part({ kind: 'expression', answer: '2(x + 3)', vars: ['x'] }), [
  ['(x + 3)2', 'right'],
])
table('equation of a circle, powers without ^', part({ kind: 'equation', answer: '(x - 2)^2 + (y + 3)^2 = 25', vars: ['x', 'y'] }), [
  ['(x-2)2+(y+3)2=25', 'note', /\^/],
  ['(x-2)2+(y+3)2=5', 'wrong'],
  ['(x-2)²+(y+3)²=25.', 'right'],
])

// The fraction a phone writes as one character. 4½ is one number, never 4 times ½.
table('exact 9/2, typed with ½', part({ kind: 'exact', answer: '9/2', unit: 'cm', traps: [trap('t_double', '9')] }), [
  ['4½', 'right'],
  ['4 ½', 'right'],
  ['x = 4½', 'right'],
  ['4½ cm', 'right'],
  ['(4½)', 'right'],
  ['5½', 'wrong'],
  ['-4½', 'wrong'],
  ['½', 'wrong'],
])
table('exact 50/3, typed with ⅔', part({ kind: 'exact', answer: '50/3' }), [
  ['16⅔', 'right'],
  ['16 2/3', 'right'],
  ['16⅓', 'wrong'],
])
table('exact -5/8, typed with ⅝', part({ kind: 'exact', answer: '-5/8', traps: [trap('t_sign', '5/8')] }), [
  ['-⅝', 'right'],
  ['−⅝', 'right'],
  ['⅝', 't_sign'],
])
table('vector with ½', part({ kind: 'point', answer: ['-3/2', '1/2'], as: 'vector' }), [
  ['⟨-1½, ½⟩', 'right'],
  ['<-1½, ½>', 'right'],
  ['⟨1½, ½⟩', 'wrong'],
])
table('list with ½', part({ kind: 'values', answer: ['1/2', '3/2', '5/2'], what: 'terms', ordered: true }), [
  ['½, 1½, 2½', 'right'],
  ['½, 1½, 3½', 'wrong'],
])
table('interval with ½', part({ kind: 'interval', answer: '[-5/2, 7/2)' }), [
  ['[-2½, 3½)', 'right'],
  ['[-2½, 3½]', 'wrong'],
])
table('expression with ½', part({ kind: 'expression', answer: '(9/2)x + 1/2', vars: ['x'] }), [
  ['4½x + ½', 'right'],
  ['4½ x + ½', 'right'],
  ['2x + ½', 'wrong'],
])

table('exact, whole numbers and units', part({ kind: 'exact', answer: '1200', unit: 'cm²' }), [
  ['1200', 'right'],
  ['1,200', 'right'],
  ['1200 cm²', 'right'],
  ['1200cm^2', 'right'],
  ['1,200 cm2', 'right'],
  ['1200.0', 'right'],
  ['2400/2', 'note'],
  ['1200 kg', 'note'],
  ['12,00', 'note'],
])

table('exact zero', part({ kind: 'exact', answer: '0', traps: [trap('t_one', '1')] }), [
  ['0', 'right'],
  ['-0', 'right'],
  ['−0', 'right'],
  ['0.0', 'right'],
  ['1', 't_one'],
  ['0.001', 'wrong'],
])

table('exact multiples of π', part({ kind: 'exact', answer: '10π', unit: 'cm' }), [
  ['10π', 'right'],
  ['10pi', 'right'],
  ['10 π cm', 'right'],
  ['π*10', 'right'],
  ['31.4', 'note', /exact/],
  ['31.416', 'note', /exact/],
  ['10', 'wrong'],
  ['20π/2', 'note'],
])

table('exact sums', part({ kind: 'exact', answer: '4π - 8', sum: true }), [
  ['4π - 8', 'right'],
  ['-8 + 4π', 'right'],
  ['4pi−8', 'right'],
  ['4(π - 2)', 'right'],
  ['4π - 4 - 4', 'note'],
  ['4π + 8', 'wrong'],
  ['4.57', 'note', /exact/],
])

table('exact without sum', part({ kind: 'exact', answer: '12' }), [
  ['4π - 8', 'note', /single number/],
  ['6 + 6', 'note'],
  ['12.', 'right'],
])

table('exact ratio', part({ kind: 'exact', answer: '2/3', ratio: true }), [
  ['2:3', 'right'],
  ['2 to 3', 'right'],
  ['2/3', 'right'],
  ['3:2', 'wrong'],
])

table('exact deg oneTurn 210 (pre-kit)', part({ kind: 'exact', answer: '210', angle: 'deg', oneTurn: true, unit: '°', traps: [trap('t_calc', '30')] }), [
  ['210°', 'right'],
  ['210', 'right'],
  ['210 degrees', 'right'],
  ['θ = 210°', 'right'],
  ['-150', 'note', /range/],
  ['570°', 'note', /range/],
  ['7π/6', 'note', /degrees/],
  ['-5π/6', 'note', /degrees/],
  ['3.67', 'note', /degrees/],
  ['30', 't_calc'],
  ['150', 'wrong'],
])

table('decimal deg oneTurn, places 1 (pre-kit)', part({ kind: 'decimal', answer: '338.2', value: 338.1986, places: 1, angle: 'deg', oneTurn: true, unit: '°', traps: [trap('t_half', '158.2', 158.1986)] }), [
  ['338.2', 'right'],
  ['-21.8', 'note', /range/],
  ['-21.80°', 'note', /range/],
  ['698.2', 'note', /range/],
  ['158.2', 't_half'],
  ['-22.5', 'wrong'],
  ['21.8', 'wrong'],
])

table('decimal, places 4 (pre-kit)', part({ kind: 'decimal', answer: '0.0575', value: 0.05754, places: 4, early: [0.0579] }), [
  ['0.0575', 'right'],
  ['0.0579', 'note', /partway/],
  ['0.08', 'wrong', /^Look again/],
  ['0.06', 'note', /too far/],
])

table('integer 200 (chem-kit)', part({ kind: 'decimal', answer: '200', value: 200, places: 0, traps: [trap('t_first', '63.5', 63.5), trap('t_second', '336.5', 336.5)] }), [
  ['200', 'right'],
  ['200.', 'right'],
  ['200.0', 'right'],
  ['63.5', 't_first'],
  ['64', 't_first'],
  ['337', 't_second'],
  ['200.5', 'wrong'],
  ['200.3', 'wrong'],
  ['201', 'wrong'],
  ['199', 'wrong'],
])

table('integer −20, signed (chem-kit)', part({ kind: 'decimal', answer: '-20', value: -20, places: 0 }), [
  ['-20', 'right'],
  ['−20', 'right'],
  ['20', 'wrong'],
])

table('integer 1419, with a slip that has decimals (chem-kit)', part({ kind: 'decimal', answer: '1419', value: 1419, places: 0, traps: [trap('t_third', '20.8', 20.7777777)] }), [
  ['1419', 'right'],
  ['1,419', 'right'],
  ['20.8', 't_third'],
  ['20.78', 't_third'],
  ['21', 't_third'],
])

table('exact rad oneTurn 7π/6', part({ kind: 'exact', answer: '7π/6', angle: 'rad', oneTurn: true }), [
  ['7π/6', 'right'],
  ['(7π)/6', 'right'],
  ['7/6 π', 'right'],
  ['210', 'note', /radians/],
  ['210°', 'note', /radians/],
  ['-5π/6', 'note', /range/],
  ['7π/6°', 'note', /degree sign/],
  ['3.67', 'note', /exact/],
  ['π/6', 'wrong'],
])

table('exact deg, a coterminal angle is simply wrong without oneTurn', part({ kind: 'exact', answer: '210', angle: 'deg' }), [
  ['-150', 'wrong'],
  ['210', 'right'],
])

const LIMIT_WORDS = { words: ['∞', '-∞', 'does not exist'] } as { words: ('∞' | '-∞' | 'does not exist')[] }

table('limit −∞ (pre-kit)', part({ kind: 'exact', answer: '-∞', ...LIMIT_WORDS, traps: [trap('t_plus', '∞'), trap('t_dne', 'does not exist'), trap('t_zero', '0')] }), [
  ['-inf', 'right'],
  ['−∞', 'right'],
  ['-∞', 'right'],
  ['negative infinity', 'right'],
  ['- infinity', 'right'],
  ['∞', 't_plus'],
  ['DNE', 't_dne'],
  ['0', 't_zero'],
  ['7', 'wrong'],
])

table('limit ∞, and "does not exist" (pre-kit)', part({ kind: 'exact', answer: '∞', ...LIMIT_WORDS, traps: [trap('t_minus', '-∞')] }), [
  ['∞', 'right'],
  ['DNE', 'note', /which infinity/],
  ['undefined', 'note', /which infinity/],
  ['-∞', 't_minus'],
  ['0', 'wrong'],
])

table('a value that is undefined, both words offered', part({ kind: 'exact', answer: 'undefined', words: ['undefined', 'does not exist', '∞'] }), [
  ['undefined', 'right'],
  ['DNE', 'right'],
  ['∞', 'wrong'],
])

table('limit DNE (pre-kit)', part({ kind: 'exact', answer: 'does not exist', ...LIMIT_WORDS }), [
  ['DNE', 'right'],
  ['dne', 'right'],
  ['D.N.E.', 'right'],
  ['does not exist', 'right'],
  ["doesn't exist", 'right'],
  ['doesn’t exist', 'right'],
  ['no limit', 'right'],
  ['undefined', 'right'],
  ['none', 'right'],
  ['∞', 'wrong'],
  ['3', 'wrong'],
  ['infinitely many', 'note'],
])

table('limit 5/2 (pre-kit)', part({ kind: 'exact', answer: '5/2', ...LIMIT_WORDS, traps: [trap('t_dne', 'does not exist')] }), [
  ['2.5', 'right'],
  ['5/2', 'right'],
  ['does not exist', 't_dne'],
  ['∞', 'wrong'],
])

table('exact, a percent sign where none was asked', part({ kind: 'exact', answer: '1/4' }), [
  ['25%', 'note', /percent/],
  ['0.25', 'right'],
  ['30%', 'wrong'],
])

table('exact, a percent', part({ kind: 'exact', answer: '25', unit: '%' }), [
  ['25%', 'right'],
  ['25', 'right'],
])

table('exact, how phones and calculators write it', part({ kind: 'exact', answer: '1200000', unit: 'm' }), [
  ['1.2 x 10^6', 'right'],
  ['1.2e6', 'right'],
  ['1.2×10⁶ m', 'right'],
  ['1200000 meters', 'right'],
  ['1200000 miles', 'note', /only the number/],
])

table('exact degrees in three look-alike signs', part({ kind: 'exact', answer: '45', angle: 'deg', unit: '°' }), [
  ['45°', 'right'],
  ['45º', 'right'],
  ['45˚', 'right'],
])

// ---------------------------------------------------------------------------
// decimal and reading
// ---------------------------------------------------------------------------

table('decimal 0.0799, figs 2 (chem-kit-2 1)', part({ kind: 'decimal', answer: '0.080', value: 0.0799, figs: 2 }), [
  ['0.080', 'right', /^$/],
  ['.080', 'right'],
  ['8.0e-2', 'right'],
  ['8.0 x 10^-2', 'right'],
  ['8.0×10⁻²', 'right'],
  ['0.08', 'right', /zero/],
  ['0.0799', 'right', /More digits/],
  ['0.80', 'wrong', /power of ten/],
  ['8.0', 'wrong', /power of ten/],
  ['-0.080', 'wrong', /sign/],
  ['0.1', 'note', /rounded too far/],
  ['0.082', 'note', /Very close/],
  ['0.050', 'wrong'],
  ['0', 'wrong'],
])

table('decimal −32.7662, places 1 (chem-kit-2 2)', part({ kind: 'decimal', answer: '-32.8', value: -32.7662, places: 1 }), [
  ['-32.8', 'right', /^$/],
  ['−32.8', 'right'],
  ['32.8', 'wrong', /sign/],
  ['-33', 'note', /rounded too far/],
  ['-32.77', 'right', /More digits/],
  ['-32.7662', 'right'],
  ['-32.7', 'note', /Very close/],
  ['-327.7', 'wrong'],
  ['-328', 'wrong', /power of ten/],
])

// A sum of tabulated tenths is exact: a last digit that is off comes from the arithmetic, never from rounding.
table('decimal −2057.6 with nothing to round', part({ kind: 'decimal', answer: '-2057.6', value: -2057.6, places: 1, exact: true }), [
  ['-2057.6', 'right', /^$/],
  ['-2057.5', 'wrong', /^Very close.*arithmetic/],
  ['-2057.7', 'wrong', /^Very close.*arithmetic/],
  ['-2058', 'note', /rounded too far/],
  ['2057.6', 'wrong', /sign/],
  ['-2050.0', 'wrong', /^Look again at the setup/],
])

table('decimal −877.1 with nothing to round', part({ kind: 'decimal', answer: '-877.1', value: -877.1, places: 1, exact: true }), [
  ['-877.0', 'wrong', /^Very close.*arithmetic/],
  ['-877', 'note', /rounded too far/],
])

table('decimal 3.49485, places 2 (chem-kit-2 3)', part({ kind: 'decimal', answer: '3.49', value: 3.49485, places: 2 }), [
  ['3.49', 'right'],
  ['3.495', 'right'],
  ['3.50', 'wrong'],
  ['3.5', 'note', /rounded too far/],
  ['3.51', 'note', /Very close/],
])

table('decimal, a difference of table values that is exact as it stands', part({ kind: 'decimal', answer: '1.94', value: 1.94, places: 2, exact: true }), [
  ['1.94', 'right', /^$/],
  ['1.940', 'right'],
  ...['1.90', '1.92', '1.93', '1.95', '1.96'].map((t): [string, string, RegExp] => [t, 'wrong', /^Very close.*arithmetic/]),
  ...['1.941', '1.936'].map((t): [string, string, RegExp] => [t, 'wrong', new RegExp(WRONG_NOTE)]),
  ['1.9', 'note', /rounded too far/],
  ['-1.94', 'wrong', /sign/],
  ['19.4', 'wrong', /power of ten/],
])

table('decimal, an exact value that ends in zeros', part({ kind: 'decimal', answer: '2.00', value: 2, places: 2, exact: true }), [
  ['2', 'right', /^$|zero/],
  ['2.00', 'right', /^$/],
  ['2.01', 'wrong', /^Very close.*arithmetic/],
])

table('decimal 3.49485, places 2, slack 1 (chem-kit-2 3)', part({ kind: 'decimal', answer: '3.49', value: 3.49485, places: 2, slack: 1 }), [
  ['3.49', 'right'],
  ['3.50', 'right'],
  ['3.48', 'right'],
  ['3.5', 'note', /rounded too far/],
  ['3.47', 'note'],
  ['3.60', 'wrong'],
])

// 2.4e-6 is nothing at all to the nearest 0.00001, and so is every smaller number: only the slip itself is the slip.
table('decimal 1.1187e-4, figs 2, with two slips far below it', part({ kind: 'decimal', answer: '0.00011', value: 1.1187e-4, figs: 2, traps: [trap('t_root', '2.4e-6', 2.36643e-6), trap('t_third', '1.9e-12', 1.86667e-12)] }), [
  ['1.1e-4', 'right'],
  ['2.4e-6', 't_root'],
  ['2.366e-6', 't_root'],
  ['0.0000023664', 't_root'],
  ['1.9e-12', 't_third'],
  ['1.8667e-12', 't_third'],
  ['5.6e-12', 'wrong'],
  ['1.2e-6', 'wrong'],
])

// The slip keeps one figure at the answer's last place. One figure agrees with too much: 1.2e-4 is the answer with its point moved.
table('decimal 1.2108e-3, figs 2, with a slip of 8.4e-5', part({ kind: 'decimal', answer: '0.0012', value: 1.21078e-3, figs: 2, traps: [trap('t_root', '8.4e-5', 8.42615e-5)] }), [
  ['0.0012', 'right'],
  ['1.2e-4', 'wrong', /power of ten/],
  ['0.00012', 'wrong', /power of ten/],
  ['0.0001', 'wrong'],
  ['8.4e-5', 't_root'],
  ['0.0000843', 't_root'],
  ['8.426e-5', 't_root'],
  ['8.6e-5', 'wrong'],
])
table('decimal 6.5030e-5, figs 2, with a slip of 1.0e-6', part({ kind: 'decimal', answer: '6.5e-5', value: 6.50296e-5, figs: 2, traps: [trap('t_root', '1.0e-6', 1.04881e-6)] }), [
  ['6.5e-7', 'wrong', /power of ten/],
  ['6.5e-6', 'wrong', /power of ten/],
  ['1.0e-6', 't_root'],
  ['1.05e-6', 't_root'],
  ['1.0488e-6', 't_root'],
  ['9.6e-7', 'wrong'],
])
table('decimal 278.4, whole number, with a slip of 3.4', part({ kind: 'decimal', answer: '278', value: 278.4, places: 0, slack: 1, traps: [trap('t_small', '3', 3.43)] }), [
  ['277', 'right'],
  ['3', 't_small'],
  ['3.4', 't_small'],
  ['3.43', 't_small'],
  ['2.9', 'wrong'],
])

// Two figures of a number just below a power of ten lie one place further down.
table('decimal 1.0488e-5, figs 2', part({ kind: 'decimal', answer: '1.0e-5', value: 1.04881e-5, figs: 2 }), [
  ['1.0e-5', 'right', /^$/],
  ['1.05e-5', 'right', /More digits/],
  ['1.049e-5', 'right', /More digits/],
  ['1e-5', 'right', /zero/],
  ['9.5e-6', 'wrong'],
  ['9.8e-6', 'wrong'],
  ['0.0000098', 'wrong'],
  ['1.1e-5', 'note', /Very close/],
])
table('decimal 9.96, figs 2', part({ kind: 'decimal', answer: '10', value: 9.96, figs: 2 }), [
  ['10', 'right', /^$/],
  ['9.96', 'right', /More digits/],
  ['9.5', 'wrong'],
])
table('decimal 100.2, figs 3, slack 1', part({ kind: 'decimal', answer: '100', value: 100.2, figs: 3, slack: 1 }), [
  ['100', 'right'],
  ['101', 'right'],
  ['99', 'right'],
  ['99.5', 'right'],
  ['98.9', 'note', /Very close/],
])

table('decimal 1.8446e-5, figs 2, with a slip (chem-kit-2 4)', part({ kind: 'decimal', answer: '1.8e-5', value: 1.8446e-5, figs: 2, traps: [trap('t_root', '0.013', 1.349e-2)] }), [
  ['1.8e-5', 'right'],
  ['1.8E-5', 'right'],
  ['1.8 x 10^-5', 'right'],
  ['1.8*10^(-5)', 'right'],
  ['0.000018', 'right'],
  ['0.013', 't_root'],
  ['0.0135', 't_root'],
  ['1.3e-2', 't_root'],
  ['0.01349', 't_root'],
  ['0.01', 'wrong'],
  ['1.8e-4', 'wrong', /power of ten/],
  ['1.8e5', 'wrong', /power of ten/],
])

table('decimal with slips, early rounding and another method', part({ kind: 'decimal', answer: '12.3', value: 12.287, places: 1, alt: [12.44], early: [12.6], unit: 'cm', traps: [trap('t_double', '24.6', 24.574), trap('t_minus', '8.1', 8.14)] }), [
  ['12.3', 'right'],
  ['12.29', 'right', /and they are right/],
  ['12.31', 'right', /^Rounded the way/],
  ['12.287 cm', 'right'],
  ['x = 12.3', 'right'],
  ['12.4', 'right'],
  ['12.6', 'note', /rounded partway/],
  ['12.7', 'wrong'],
  ['12', 'note', /too far/],
  ['24.6', 't_double'],
  ['24.57', 't_double'],
  ['24.574', 't_double'],
  ['25', 't_double'],
  ['8.1', 't_minus'],
  ['8.14', 't_minus'],
  ['100', 'wrong'],
  ['12 1/2', 'note', /decimal/],
  ['5√6', 'note', /decimal/],
  ['12.3 kg', 'note'],
  ['twelve', 'note'],
])

table('decimal, exact at the place asked: a sum of tenths', part({ kind: 'decimal', answer: '216.6', value: 216.6, places: 1, exact: true, wrongNote: 'Check the adding.' }), [
  ['216.6', 'right', /^$/],
  ['216.60', 'right'],
  ['216.7', 'wrong', /^Very close.*arithmetic/],
  ['216.4', 'wrong', /^Very close.*arithmetic/],
  ['217', 'note', /rounded too far/],
  ['-216.6', 'wrong', /sign/],
])

table('decimal, exact at the place asked, beside another constant', part({ kind: 'decimal', answer: '673', value: 673, places: 0, alt: [673.15], exact: true, wrongNote: 'Check the adding.' }), [
  ['673', 'right', /^$/],
  ['673.15', 'right'],
  ['672', 'wrong', /^Very close.*arithmetic/],
  ['674', 'wrong', /^Very close.*arithmetic/],
  ['675', 'wrong', /^Very close.*arithmetic/],
])

table('decimal, whole numbers', part({ kind: 'decimal', answer: '3', value: 3.2, places: 0 }), [
  ['3', 'right'],
  ['3.2', 'right'],
  ['4', 'wrong'],
  ['2', 'wrong'],
  ['30', 'wrong', /power of ten/],
])

table('decimal, whole numbers that were rounded', part({ kind: 'decimal', answer: '183', value: 183.4, places: 0, alt: [185] }), [
  ['183', 'right'],
  ['183.4', 'right'],
  ['185', 'right'],
  ['184', 'note', /Very close/],
  ['195', 'wrong'],
])

table('decimal, a slip that ends in zeros is not the answer rounded too far', part({ kind: 'decimal', answer: '278.4', value: 278.3626, places: 1, traps: [trap('t_added', '280.0', 280)] }), [
  ['280', 't_added'],
  ['280.0', 't_added'],
  ['278', 'note'],
  ['300', 'note'],
])

table('decimal, a slip far smaller than the asked place takes no other small number with it', part({ kind: 'decimal', answer: '1.3', value: 1.349, figs: 2, traps: [trap('t_share', '0.013', 0.01349), trap('t_other', '0.018', 0.01845)] }), [
  ['0.013', 't_share'],
  ['0.0135', 't_share'],
  ['0.018', 't_other'],
  ['0.0002', 'wrong'],
])
table('decimal, a slip that rounds like the answer is no slip', part({ kind: 'decimal', answer: '38.24', value: 38.24, places: 2, traps: [trap('t_near', '38.04', 38.04)] }), [
  ['38', 'note', /too far/],
  ['38.0', 't_near'],
  ['38.04', 't_near'],
  ['38.2', 'note', /too far/],
])

table('decimal, money', part({ kind: 'decimal', answer: '1234.50', value: 1234.5, places: 2, money: true }), [
  ['$1,234.50', 'right'],
  ['1234.5', 'right', /zero/],
  ['1234.50', 'right'],
  ['$1234.50', 'right'],
  ['1,234.50', 'right'],
  ['1234', 'note', /too far/],
  ['1235', 'note', /too far/],
])

table('decimal, angles', part({ kind: 'decimal', answer: '53.1', value: 53.1301, places: 1, angle: 'deg', unit: '°' }), [
  ['53.1°', 'right'],
  ['53.1', 'right'],
  ['0.927', 'note', /radians/],
  ['0.93', 'note', /radians/],
  ['36.9', 'wrong'],
])

table('decimal, a percent sign where none was asked', part({ kind: 'decimal', answer: '0.050', value: 0.0499, figs: 2 }), [
  ['5.0%', 'note', /percent/],
  ['4.99%', 'note', /percent/],
])

table('decimal, a rounding that carries', part({ kind: 'decimal', answer: '10.', value: 9.96, figs: 2 }), [
  ['10', 'right', /^$/],
  ['10.', 'right', /^$/],
  ['9.96', 'right'],
  ['10.0', 'right'],
  ['9.9', 'note'],
])

table('decimal, huge and tiny', part({ kind: 'decimal', answer: '6.0e23', value: 6.02214e23, figs: 2 }), [
  ['6.0e23', 'right'],
  ['6.0 × 10^23', 'right'],
  ['6e23', 'right', /zero/],
  ['6.022e23', 'right'],
  ['6.0e-23', 'wrong', /power of ten/],
  ['602214000000000000000000', 'right'],
])

table('reading 64 ± 2 with a slip at 32 (chem-kit)', part({ kind: 'reading', answer: '64', value: 64, tol: 2, unit: 'g', traps: [trap('t_other', '32')] }), [
  ['62', 'right'],
  ['64', 'right'],
  ['66', 'right'],
  ['61', 'wrong'],
  ['33', 't_other'],
  ['sixty', 'note'],
  ['about 64', 'right'],
  ['about 60', 'wrong'],
  ['~64.5 g', 'right'],
  ['≈ 63', 'right'],
  ['approximately 65 g', 'right'],
  ['128/2', 'right'],
  ['-64', 'wrong'],
])

// ---------------------------------------------------------------------------
// measured
// ---------------------------------------------------------------------------

const heat: SigFigTask = { kind: 'muldiv', terms: [{ text: '12.5' }, { text: '4.18' }, { text: '63.6' }], ops: ['*', '*'] }
const measured = measuredPart({ ...base, unit: 'J' }, heat, [
  { id: id('t_no_c'), task: { kind: 'muldiv', terms: [{ text: '12.5' }, { text: '63.6' }], ops: ['*'] }, witness: 'You left out the specific heat.' },
  { id: id('t_same'), value: 3323.4, witness: 'Never listed: it is the answer.' },
  { id: id('t_half'), value: 1662.1, witness: 'You took half.' },
])

describe('measured parts', () => {
  it('are built by the engine, with the slips these numbers can tell apart', () => {
    expect(measured.answer).toBe('3320')
    expect(measured.traps.map((t) => [t.id, t.answer])).toEqual([
      ['t_no_c', '795'],
      ['t_half', '1660'],
    ])
  })
  it.each([
    ['3320', 'right'],
    ['3.32e3', 'right'],
    ['3.32 x 10^3', 'right'],
    ['3320 J', 'right'],
    ['795', 't_no_c'],
    ['800', 't_no_c'],
    ['7.95e2', 't_no_c'],
    ['1660', 't_half'],
    ['1662', 't_half'],
    ['5000', 'wrong'],
    ['', 'note'],
    ['3,320', 'note'],
    ['hot', 'note'],
  ])('%s is %s', (text, want) => {
    expect(verdict(measured, text)).toBe(want)
  })
  it('keeps the engine’s own notes about figures', () => {
    expect(verdict(measured, '3323')).toMatch(/^wrong$|^sf_/)
    expect(verdict(measured, '3323.1')).toBe('sf_unrounded')
    expect(grade(measured, '33.2').message).toMatch(/power of ten/)
    expect(grade(measured, '4444').message).toBe(WRONG_NOTE)
  })
  it('a power of ten lost in a calculation is not called a rounding mistake', () => {
    // 385 cm in mm: nothing was rounded, so 385 has not lost any placeholder zeros.
    const change = measuredPart(base, { kind: 'muldiv', terms: [{ text: '385' }, { text: '10', exact: true, note: 'defined by the prefix' }], ops: ['*'] }, [])
    expect(change.answer).toBe('3850')
    for (const [p, text] of [[change, '385'], [measured, '332']] as const) {
      expect(verdict(p, text), text).toBe('wrong')
      expect(grade(p, text).message).toMatch(/off by a power of ten/)
      expect(grade(p, text).message).not.toMatch(/started from|Rounding/)
    }
    // In a rounding task it is just that.
    const round = measuredPart(base, { kind: 'round', text: '12345', sigFigs: 2 }, [])
    expect(verdict(round, '12')).toBe('sf_lost_placeholders')
  })

  it('takes °C typed after the number, in every spelling', () => {
    const point: SigFigTask = { kind: 'muldiv', terms: [{ text: '3', exact: true }, { text: '1.86' }, { text: '0.271' }], ops: ['*', '*'] }
    const p = measuredPart({ ...base, unit: '°C' }, point, [])
    for (const text of ['1.51', '1.51°C', '1.51 °C', '1.51 ° C', '1.51 C', '1.51 ºC', '1.51 degrees C', '1.51 deg C', '1.51 degrees Celsius', '1.51°']) expect(verdict(p, text), text).toBe('right')
    const below = measuredPart({ ...base, unit: '°C', signed: true }, { kind: 'mixed', operands: [{ text: '0', exact: true }, { terms: point.terms, ops: point.ops }], ops: ['-'] }, [])
    for (const text of ['-1.51 °C', '−1.51°C', '-1.51 C']) expect(verdict(below, text), text).toBe('right')
    expect(verdict(p, '1.51 °F')).toBe('note')
    const rounded = part({ kind: 'decimal', answer: '21.4', value: 21.4, places: 1, unit: '°C' })
    for (const text of ['21.4°C', '21.4 °C', '21.4 C']) expect(verdict(rounded, text), text).toBe('right')
  })
  it('a minus sign on a part that has none is about the sign, not about the method', () => {
    expect(grade(measured, '-3320')).toMatchObject({ verdict: 'invalid', message: expect.stringMatching(/without a minus sign/) })
    expect(verdict(measured, '−3320 J')).toBe('note')
    expect(verdict(measured, '-795')).toBe('t_no_c')
    expect(grade(measured, '-4444')).toMatchObject({ verdict: 'wrong', message: WRONG_NOTE })
    // Where the sign is part of the question, it counts.
    expect(grade({ ...measured, signed: true } as Part, '-3320')).toMatchObject({ verdict: 'wrong', message: WRONG_NOTE })
  })
  it('too many digits, worked out from rounded numbers, is about the digits and not about the method', () => {
    // 12.5 × 4.18 is 52.25; she goes on with 52.2 or 52.3 and types all that the calculator shows.
    for (const text of ['3319.9', '3323.9', '3324', '-3324']) expect(grade(measured, text), text).toMatchObject({ verdict: 'wrong', message: expect.stringMatching(/too many digits/) })
    // A slip with too many digits is still that slip, and another number is not.
    expect(verdict(measured, '1662.1')).toBe('t_half')
    for (const text of ['3326', '3314.9', '3300', '3310']) expect(grade(measured, text).message, text).not.toMatch(/too many digits/)
  })
  it('a slip with a 5 next is named too, but kept apart from the traps the lessons draw by', () => {
    // 654 ÷ 760 = 0.86053 is 0.861 for everybody. 0.8605 is an exact half: 0.860 for one book, 0.861 for another.
    const kpa = measuredPart(base, { kind: 'muldiv', terms: [{ text: '654' }, { text: '101.3' }, { text: '760', exact: true }], ops: ['*', '/'] }, [
      { id: id('t_atm'), task: { kind: 'muldiv', terms: [{ text: '654' }, { text: '760', exact: true }], ops: ['/'] }, witness: 'You stopped at atmospheres.' },
      { id: id('t_again'), value: 0.8606, witness: 'The same number once more.' },
      { id: id('t_tie'), value: 0.7605, witness: 'Never listed: an exact half.' },
    ])
    expect(kpa.traps.map((t) => [t.id, t.answer])).toEqual([['t_again', '0.861']])
    const alone = measuredPart(base, kpa.task, [
      { id: id('t_atm'), value: 654 / 760, witness: 'You stopped at atmospheres.' },
      { id: id('t_tie'), value: 0.7605, witness: 'Never listed: an exact half.' },
    ])
    expect(alone.traps).toEqual([])
    expect(alone.moreTraps?.map((t) => [t.id, t.answer])).toEqual([['t_atm', '0.861']])
    for (const text of ['0.861', '0.8605', '8.61e-1']) expect(verdict(alone, text), text).toBe('t_atm')
    for (const text of ['0.760', '0.761', '0.862', '0.851']) expect(verdict(alone, text), text).toBe('wrong')
    expect(measured).not.toHaveProperty('moreTraps')
  })
  it('agreeing compares other honest routes at the answer’s figures', () => {
    const with4184: SigFigTask = { ...heat, terms: [{ text: '12.5' }, { text: '4.184' }, { text: '63.6' }] } as SigFigTask
    expect(agreeing(heat, [])).toBe(true)
    expect(agreeing(heat, [with4184])).toBe(false)
    expect(agreeing(heat, [{ ...heat, terms: [{ text: '12.5' }, { text: '4.181' }, { text: '63.6' }] } as SigFigTask])).toBe(true)
  })
  it('a rounding task is held to its place or figures', () => {
    const p = measuredPart(base, { kind: 'round', text: '1.2532', sigFigs: 3 }, [])
    expect(p.answer).toBe('1.25')
    expect(verdict(p, '1.25')).toBe('right')
  })
})

// ---------------------------------------------------------------------------
// point
// ---------------------------------------------------------------------------

table('tuple (3, −1, 2) (pre-kit)', part({ kind: 'point', answer: ['3', '-1', '2'], as: 'point' }), [
  ['(3, -1, 2)', 'right'],
  ['3, -1, 2', 'right'],
  ['(3; −1; 2)', 'right'],
  ['P(3, -1, 2)', 'right'],
  ['(x, y, z) = (3, -1, 2)', 'right'],
  ['x = 3, y = -1, z = 2', 'right'],
  ['z = 2, x = 3, y = -1', 'right'],
  ['(3, 2, -1)', 'wrong'],
  ['(3, -1)', 'note', /three numbers/],
  ['(3, -1, )', 'note'],
  ['⟨3, -1, 2⟩', 'note', /vector/],
  ['(3, -1, 2', 'note', /parenthesis/],
  ['(3, -1, two)', 'note'],
])

table('vector ⟨4, −3⟩ (pre-kit)', part({ kind: 'point', answer: ['4', '-3'], as: 'vector', traps: [trap('t_flip', '⟨-3, 4⟩'), trap('t_add', '⟨4, 3⟩')] }), [
  ['<4, -3>', 'right'],
  ['(4, -3)', 'right'],
  ['⟨4, −3⟩', 'right'],
  ['4, -3', 'right'],
  ['4i - 3j', 'right'],
  ['4i−3j', 'right'],
  ['-3j + 4i', 'right'],
  ['4î − 3ĵ', 'right'],
  ['v = <4, -3>', 'right'],
  ['v = 4i - 3j', 'right'],
  ['[4, -3]', 'right'],
  ['<4; -3>', 'right'],
  ['8/2 i - 3j', 'note'],
  ['4i + 3j', 't_add'],
  ['-3i + 4j', 't_flip'],
  ['4i', 'wrong'],
  ['4i - 3', 'note'],
  ['4i - 3k', 'note', /no k/],
  ['4i - 3j + 2i', 'note', /Combine/],
])

table('unit vectors with fractions and roots', part({ kind: 'point', answer: ['-(3√11)/2', '1/2'], as: 'vector' }), [
  ['⟨-(3√11)/2, 1/2⟩', 'right'],
  ['-3√11/2 i + 1/2 j', 'right'],
  ['-(3√11)/2 i + j/2', 'right'],
  ['⟨-3sqrt(11)/2, 0.5⟩', 'right'],
  ['<-4.97, 0.5>', 'note', /exact/],
  ['i - j', 'wrong'],
])

table('three components with a zero', part({ kind: 'point', answer: ['0', '-1', '1'], as: 'vector' }), [
  ['-j + k', 'right'],
  ['<0, -1, 1>', 'right'],
  ['0i - j + k', 'right'],
])

table('tuple places 1 (pre-kit)', part({ kind: 'point', answer: ['12.3', '8.6'], as: 'vector', places: 1, values: [12.287, 8.604], traps: [trap('t_swap', '⟨8.6, 12.3⟩')] }), [
  ['(12.29, 8.60)', 'right'],
  ['⟨12.3, 8.6⟩', 'right'],
  ['12.3i + 8.6j', 'right'],
  ['(8.6, 12.3)', 't_swap'],
  ['(12, 9)', 'note', /too far/],
  ['(12.3, 5)', 'wrong'],
  ['(12.3, x)', 'note'],
])

const polar = part({ kind: 'point', answer: ['4', '7π/6'], as: 'polar', traps: [trap('t_ref', '(4, π/6)')] })
table('polar, every name of the point', polar, [
  ['(4, 7π/6)', 'right'],
  ['(4, 210°)', 'right'],
  ['(4, -5π/6)', 'right'],
  ['(-4, π/6)', 'right'],
  ['(-4, 30°)', 'right'],
  ['(4, 19π/6)', 'right'],
  ['r = 4, θ = 7π/6', 'right'],
  ['(4, 210)', 'note', /degree/],
  ['(4, π/6)', 't_ref'],
  ['(-4, 7π/6)', 't_ref'],
  ['(4, 5π/6)', 'wrong'],
  ['(4, 3.67)', 'note', /exact/],
  ['4', 'note', /two numbers/],
  ['(4, 7π/6).', 'right'],
])

table('polar in degrees, rounded', part({ kind: 'point', answer: ['5.0', '233.1'], as: 'polar', angle: 'deg', places: 1, values: [5, 233.1301] }), [
  ['(5.0, 233.1°)', 'right'],
  ['(5, 233.1)', 'right'],
  ['(5, -126.9)', 'right'],
  ['(-5, 53.1)', 'right'],
  ['(5, 53.1)', 'wrong'],
  ['(5, 4.07)', 'note', /degrees/],
  ['(5; 233.1)', 'right'],
])

// ---------------------------------------------------------------------------
// expression and equation
// ---------------------------------------------------------------------------

table('expr n: 3n + 2 (pre-kit)', part({ kind: 'expression', answer: '3n + 2', vars: ['n'], integers: true, traps: [trap('t_no_shift', '3n + 5')] }), [
  ['5 + 3(n - 1)', 'right'],
  ['a_n = 3n + 2', 'right'],
  ['aₙ = 3n + 2', 'right'],
  ['a_n = 5 + (n−1)·3', 'right'],
  ['3N + 2', 'right'],
  ['2 + 3n', 'right'],
  ['3n + 5', 't_no_shift'],
  ['5 + 3n', 't_no_shift'],
  ['3n + 1', 'wrong'],
  ['3x + 2', 'note', /letter n/],
  ['3n +', 'note'],
  ['a_n =', 'note'],
  ['', 'note'],
  ['3n + 2 = 5', 'note'],
])

table('expr expanded (pre-kit)', part({ kind: 'expression', answer: 'x^2 + 6x + 9', vars: ['x'], form: 'expanded' }), [
  ['(x + 3)^2', 'note', /multiply it out/],
  ['(x+3)²', 'note', /multiply it out/],
  ['(x+3)(x+3)', 'note', /multiply it out/],
  ['x(x+6) + 9', 'note', /multiply it out/],
  ['x² + 6x + 9', 'right'],
  ['9 + 6x + x^2', 'right'],
  ['y = x^2+6x+9', 'right'],
  ['x^2 + 3x + 3x + 9', 'note', /like terms/],
  ['x*x + 6x + 9', 'note'],
  ['x^2 + 3*2x + 9', 'note', /arithmetic/],
  ['x^2 + 9', 'wrong'],
])

table('expr r, θ (pre-kit)', part({ kind: 'expression', answer: '4cos(θ)', vars: ['θ'] }), [
  ['4cos θ', 'right'],
  ['r = 4cos(θ)', 'right'],
  ['4 cos theta', 'right'],
  ['4cosθ', 'right'],
  ['4/sec(θ)', 'right'],
  ['4sin(θ + π/2)', 'right'],
  ['4sin θ', 'wrong'],
  ['4cos x', 'note', /θ/],
])

// "rsin θ" is r times a sine, not the name of a formula.
table('expr r = 3csc θ, equations not solved for r', part({ kind: 'expression', answer: 'r = 3csc(θ)', vars: ['θ'], traps: [trap('t_sine', 'r = 3sin(θ)')] }), [
  ['r = 3/sin θ', 'right'],
  ['r(θ) = 3 csc θ', 'right'],
  ['r(theta) = 3 csc theta', 'right'],
  ['3 csc θ = r', 'right'],
  ['3 csc θ', 'right'],
  ['r = 3 sin θ', 't_sine'],
  ['rsinθ=3', 'note', /solved for r/],
  ['rsin(θ)=3', 'note', /solved for r/],
  ['r sin(θ) = 3', 'note', /solved for r/],
  ['rsintheta=3', 'note', /solved for r/],
  ['3=rsinθ', 'note', /solved for r/],
  ['rsinθ=3cscθ', 'note', /solved for r/],
  ['r(sinθ)=3', 'note', /solved for r/],
  ['r^2 = 3r csc θ', 'note', /solved for r/],
  ['r^-1 = sin(θ)/3', 'note', /solved for r/],
])

table('expr r of a slanted line, not solved for r', part({ kind: 'expression', answer: 'r = -3/(cos(θ) + 3sin(θ))', vars: ['θ'] }), [
  ['r = -3/(cosθ+3sinθ)', 'right'],
  ['r(cosθ+3sinθ)=-3', 'note', /solved for r/],
  ['r (cosθ+3sinθ) = -3', 'note', /solved for r/],
  ['rcosθ+3rsinθ=-3', 'note', /solved for r/],
])

table('expr whose answer has no name, with a product on the left', part({ kind: 'expression', answer: '6sec(θ)', vars: ['θ'] }), [
  ['rcos(θ)=6', 'note'],
  ['rcosθ=6secθ', 'note'],
  ['r = 6 sec θ', 'right'],
])

table('expr with a longer name in front', part({ kind: 'expression', answer: '5t', vars: ['t'] }), [
  ['distance(t) = 5t', 'right'],
  ['cost = 5t', 'right'],
  ['f(g(t)) = 5t', 'right'],
])

table('expr factored', part({ kind: 'expression', answer: '(x - 3)(x + 3)', vars: ['x'], form: 'factored' }), [
  ['(x+3)(x-3)', 'right'],
  ['x^2 - 9', 'note', /factor/],
  ['-(3 - x)(x + 3)', 'right'],
  ['(x-3)^2', 'wrong'],
])

table('expr factored with a common number', part({ kind: 'expression', answer: '2(x + 2)(x - 3)', vars: ['x'], form: 'factored' }), [
  ['2(x+2)(x-3)', 'right'],
  ['(2x+4)(x-3)', 'note', /still be factored/],
  ['2(x^2 - x - 6)', 'note', /still be factored/],
])

table('expr simplified', part({ kind: 'expression', answer: '2x + h', vars: ['x', 'h'], form: 'simplified' }), [
  ['2x + h', 'right'],
  ['h + 2x', 'right'],
  ['(2xh + h^2)/h', 'note', /cancels/],
  ['x + x + h', 'note', /like terms/],
  ['2x', 'wrong'],
])

table('expr typed without the brackets it needs', part({ kind: 'expression', answer: '(x + 1)/(x - 2)', vars: ['x'] }), [
  ['x+1/x-2', 'note', /two ways/],
  ['(x+1)/x-2', 'note', /two ways/],
  ['(x-1)/(x+2)', 'wrong'],
])

table('expr with a long exponent', part({ kind: 'expression', answer: '3·2^(n-1)', vars: ['n'], integers: true }), [
  ['3·2^n-1', 'note', /two ways/],
  ['3×2ⁿ⁻¹', 'right'],
  ['6^(n-1)', 'wrong'],
])

table('expr that must have a value at x = 0 (pre-kit)', part({ kind: 'expression', answer: '1/(sqrt(x + 4) + 2)', vars: ['x'], at: { x: 0 }, sample: { x: [-3, 9] } }), [
  ['1/(√(x + 4) + 2)', 'right'],
  ['(√(x + 4) - 2)/x', 'note', /zero over zero/],
  ['1/(√(x + 4) - 2)', 'wrong'],
])

table('expr where brackets are missing', part({ kind: 'expression', answer: '1/(2x)', vars: ['x'] }), [
  ['1/(2x)', 'right'],
  ['0.5/x', 'right'],
  ['1/2x', 'note', /two ways/],
  ['x/2', 'wrong'],
])

table('expr with e', part({ kind: 'expression', answer: '500e^(-0.03t)', vars: ['t'], traps: [trap('t_growth', '500e^(0.03t)')] }), [
  ['500e^(-0.03t)', 'right'],
  ['A(t) = 500 e^{-0.03t}', 'right'],
  ['500*exp(-0.03t)', 'right'],
  ['500/e^(0.03t)', 'right'],
  ['500e^-0.03t', 'note', /two ways/],
  ['500e^(.03t)', 't_growth'],
])

table('expr defined on part of the line', part({ kind: 'expression', answer: 'ln(x - 7) + sqrt(x)', vars: ['x'] }), [
  ['√x + ln(x-7)', 'right'],
  ['ln(x) - 7 + √x', 'wrong'],
])

table('expr whose own numbers are decimals', part({ kind: 'expression', answer: '500e^(-0.03t)', vars: ['t'] }), [
  ['500e^(-0.0301t)', 'wrong'],
  ['500.00e^(-0.030t)', 'right'],
])

table('expr with exact numbers', part({ kind: 'expression', answer: 'x/3 + 1', vars: ['x'] }), [
  ['(1/3)x + 1', 'right'],
  ['0.333x + 1', 'note', /rounded decimal/],
  ['0.4x + 1', 'wrong'],
])

table('equation x² + y² = 4x (pre-kit)', part({ kind: 'equation', answer: 'x^2 + y^2 = 4x', vars: ['x', 'y'], traps: [trap('t_r', 'x^2 + y^2 = 4')] }), [
  ['(x - 2)^2 + y^2 = 4', 'right'],
  ['x² + y² − 4x = 0', 'right'],
  ['4x = x^2 + y^2', 'right'],
  ['2x^2 + 2y^2 = 8x', 'right'],
  ['x^2 + y^2 = 4', 't_r'],
  ['x^2 + y^2 = 4y', 'wrong'],
  ['x^2 + y^2', 'note', /equals sign/],
  ['x^2 + y^2 < 4x', 'note'],
  ['x^2 + z^2 = 4x', 'note', /not z/],
])

table('equation y² = 8x (pre-kit)', part({ kind: 'equation', answer: 'y^2 = 8x', vars: ['x', 'y'] }), [
  ['8x = y²', 'right'],
  ['y^2/8 = x', 'right'],
  ['x = (1/8)y^2', 'right'],
  ['y^2 = 8x + 1', 'wrong'],
  ['y = √(8x)', 'wrong'],
  ['x^2 = 8y', 'wrong'],
  ['0 = 0', 'wrong'],
])

table('equation with the same solutions but no constant multiple', part({ kind: 'equation', answer: 'xy = 4', vars: ['x', 'y'] }), [
  ['y = 4/x', 'right'],
  ['x = 4/y', 'right'],
  ['y = -4/x', 'wrong'],
  ['x^2 y = 4x', 'wrong'],
])

table('equation in standard form', part({ kind: 'equation', answer: 'x^2/9 + y^2/4 = 1', vars: ['x', 'y'], form: 'standard' }), [
  ['y^2/4 + x^2/9 = 1', 'right'],
  ['1 = x²/9 + y²/4', 'right'],
  ['4x^2 + 9y^2 = 36', 'note', /form/],
  ['x^2/9 + y^2/4 - 1 = 0', 'note', /form/],
  ['x^2/4 + y^2/9 = 1', 'wrong'],
])

table('polar equation r = 4cos θ', part({ kind: 'equation', answer: 'r = 4cos(θ)', vars: ['r', 'θ'] }), [
  ['r = 4 cos θ', 'right'],
  ['r^2 = 4r cos θ', 'note', /divide out/],
  ['r = 4 sin θ', 'wrong'],
  ['r^2 = 4cos θ', 'wrong'],
])

table('equation of a line, named as a function', part({ kind: 'equation', answer: 'y = 2x + 1', vars: ['x', 'y'] }), [
  ['f(x) = 2x + 1', 'right'],
  ['y - 1 = 2x', 'right'],
  ['y - 3 = 2(x - 1)', 'right'],
  ['2x + 1', 'note', /whole equation/],
])

// ---------------------------------------------------------------------------
// interval, values, complex
// ---------------------------------------------------------------------------

table('interval [0, ∞) (pre-kit)', part({ kind: 'interval', answer: '[0, ∞)', traps: [trap('t_open', '(0, ∞)')] }), [
  ['x >= 0', 'right'],
  ['x ≥ 0', 'right'],
  ['[0, inf)', 'right'],
  ['[0,∞)', 'right'],
  ['0 <= x', 'right'],
  ['{x | x >= 0}', 'right'],
  ['Domain: [0, ∞)', 'right'],
  ['x ∈ [0, ∞)', 'right'],
  ['(0, ∞)', 't_open'],
  ['x > 0', 't_open'],
  ['(-∞, 0]', 'wrong'],
  ['[0, ∞', 'note'],
  ['zero and up', 'note'],
])

// She copies the interval of the angle, π and all: a set like any other.
table('interval [-6, 6], with a slip that has π in it', part({ kind: 'interval', answer: '[-6, 6]', traps: [trap('t_turn', '[0, 2π]')] }), [
  ['[-6, 6]', 'right'],
  ['|x| <= 6', 'right'],
  ['|x| ≤ 6', 'right'],
  ['|x| < 6', 'wrong'],
  ['|x| <= 2', 'wrong'],
  ['|x - 1| <= 6', 'note', /Write it like/],
  ['[0,2π]', 't_turn'],
  ['[0, 2pi]', 't_turn'],
  ['[0, 2 π]', 't_turn'],
  ['[0, 2*pi]', 't_turn'],
  ['0≤t≤2π', 't_turn'],
  ['0 <= x <= 2pi', 't_turn'],
  ['[-π, π]', 'wrong'],
  ['[0, 3π/2]', 'wrong'],
  ['[0, 2π)', 'wrong'],
])

table('list ordered 2, 5, 8, 11 (pre-kit)', part({ kind: 'values', answer: ['2', '5', '8', '11'], what: 'terms', ordered: true }), [
  ['2, 5, 8, 11', 'right'],
  ['2 , 5 , 8 , 11 ,', 'right'],
  ['2, 5, 8, 11, ...', 'right'],
  ['2, 8, 5, 11', 'wrong', /order/],
  ['2, 5, 8', 'wrong', /more terms/],
  ['2, 5, 8, 12', 'wrong'],
  ['2 5 8 11', 'note', /comma/],
])

table('an ordered list may repeat a number', part({ kind: 'values', answer: ['1', '1', '2'], what: 'terms', ordered: true }), [
  ['1, 1, 2', 'right'],
  ['1, 2', 'wrong'],
])

table('list rad π/6, 5π/6 (pre-kit)', part({ kind: 'values', answer: ['π/6', '5π/6'], what: 'solutions', angle: 'rad', traps: [trap('t_half', 'π/6')] }), [
  ['5π/6, π/6', 'right'],
  ['x = π/6 or x = 5π/6', 'right'],
  ['π/6 and 5π/6', 'right'],
  ['30, 150', 'note', /radians/],
  ['30°, 150°', 'note', /radians/],
  ['π/6', 't_half'],
  ['5π/6', 'wrong', /more solutions/],
  ['π/6, 7π/6', 'wrong'],
  ['0.52, 2.62', 'note', /exact/],
])

table('list deg 45, 135, 225, 315: the degree sign ends a number', part({ kind: 'values', answer: ['45', '135', '225', '315'], what: 'arguments', angle: 'deg' }), [
  ['45°, 135°, 225°, 315°', 'right'],
  ['45 135 225 315', 'note', /comma/],
  ['45° 135° 225° 315°', 'note', /comma/],
  ['45°\n135°\n225°\n315°', 'note', /comma/],
  ['45°135°225°315°', 'note', /comma/],
  ['45 deg 135 deg 225 deg 315 deg', 'note', /comma/],
  ['45º, 135º 225º, 315º', 'note', /comma/],
  ['45° -45°', 'note', /comma/],
  ['45°, 135°, -135°, -45°', 'wrong'],
])

table('list deg oneTurn 30, 150, 270', part({ kind: 'values', answer: ['30', '150', '270'], what: 'arguments', angle: 'deg', oneTurn: true, traps: [trap('t_one', '30'), trap('t_half', '30, 90, 150')] }), [
  ['270, 30, 150', 'right'],
  ['30, 150, -90', 'note', /range/],
  ['30°, 150°, -90°', 'note', /range/],
  ['390, 510, 630', 'note', /range/],
  ['30, -90', 'note', /range/],
  ['-330', 'note', /range/],
  // The same direction twice, or a direction that is none of them.
  ['30, 390, 150', 'wrong', /setup/],
  ['30, 150, 270, -90', 'wrong', /setup/],
  ['30, 150, -80', 'wrong', /setup/],
  ['30, 150', 'wrong', /more arguments/],
  ['30', 't_one'],
  ['30, 90, 150', 't_half'],
  ['π/6, 5π/6, 3π/2', 'note', /radians/],
  ['π/6, 5π/6, -π/2', 'note', /radians/],
])

table('list rad oneTurn π/6, 5π/6', part({ kind: 'values', answer: ['π/6', '5π/6'], what: 'solutions', angle: 'rad', oneTurn: true }), [
  ['π/6, -7π/6', 'note', /range/],
  ['30, 150', 'note', /radians/],
  ['π/6, 7π/6', 'wrong'],
])

table('points (3 ± √5, −2) (pre-kit)', part({ kind: 'values', answer: ['(3 + √5, -2)', '(3 - √5, -2)'], what: 'points' }), [
  ['(3 ± √5, -2)', 'right'],
  ['(3 +- sqrt(5), -2)', 'right'],
  ['(3 + √5, -2), (3 - √5, -2)', 'right'],
  ['(3 - √5, -2), (3 + √5, -2)', 'right'],
  ['(3 - √5, −2) (3 + √5, −2)', 'right'],
  ['(3 + √5, -2)', 'wrong', /there are more/],
  ['(3 + √5, 2)', 'wrong'],
  ['(5.24, -2), (0.76, -2)', 'note', /exact/],
  ['3 + √5, 3 - √5, -2', 'note', /\(a, b\)/],
])

table('one point', part({ kind: 'values', answer: ['(3, 4)'], what: 'points', words: ['no solution'] }), [
  ['(3, 4)', 'right'],
  ['3, 4', 'right'],
  ['(4, 3)', 'wrong'],
  ['no solution', 'wrong'],
])

table('values ±', part({ kind: 'values', answer: ['3', '-3'], what: 'solutions', traps: [trap('t_plus', '3'), trap('t_none', 'no solution')] }), [
  ['±3', 'right'],
  ['x = ±3', 'right'],
  ['+-3', 'right'],
  ['{-3, 3}', 'right'],
  ['[-3, 3]', 'right'],
  ['x = 3, -3', 'right'],
  ['3', 't_plus'],
  ['-3', 'wrong', /more solutions/],
  ['3, 3', 'note', /twice/],
  ['3, -3, 9', 'wrong'],
  ['no solution', 't_none'],
  ['none', 't_none'],
  ['6/2, -3', 'note'],
])

table('values, none', part({ kind: 'values', answer: [], what: 'solutions', words: ['no real solution'], traps: [trap('t_extra', '4')] }), [
  ['no real solution', 'right'],
  ['no solution', 'right'],
  ['None', 'right'],
  ['∅', 'right'],
  ['4', 't_extra'],
  ['5', 'wrong'],
])

table('values, infinitely many', part({ kind: 'values', answer: ['infinitely many'], what: 'solutions', words: ['no solution', 'infinitely many'] }), [
  ['infinitely many', 'right'],
  ['infinitely many solutions', 'right'],
  ['no solution', 'wrong'],
  ['2', 'wrong'],
])

table('values with a fraction in brackets is not a point', part({ kind: 'values', answer: ['(3√11)/2', '-(3√11)/2'], what: 'solutions' }), [
  ['±(3√11)/2', 'right'],
  ['3√11/2, -3√11/2', 'right'],
  ['(1, 2)', 'note', /not points/],
])

table('complex 2√3 + 2i (pre-kit)', part({ kind: 'complex', answer: ['2√3 + 2i'], traps: [trap('t_conj', '2√3 - 2i')] }), [
  ['2sqrt(3) + 2i', 'right'],
  ['2i + 2√3', 'right'],
  ['z = 2√3 + 2i', 'right'],
  ['√12 + 2i', 'note'],
  ['2√3 − 2i', 't_conj'],
  ['3.46 + 2i', 'note', /exact/],
  ['2√3', 'wrong'],
  ['i am stuck', 'note'],
])

table('complex −8 (pre-kit)', part({ kind: 'complex', answer: ['-8'] }), [
  ['8i^2', 'note', /i²/],
  ['8i²', 'note', /i²/],
  ['-8', 'right'],
  ['−8 + 0i', 'right'],
  ['8', 'wrong'],
])

table('complex with a fraction', part({ kind: 'complex', answer: ['5/2 - i/2'] }), [
  ['2.5 - 0.5i', 'right'],
  ['5/2 - (1/2)i', 'right'],
  ['(5 - i)/2', 'right'],
  ['2.4 - 0.5i', 'wrong'],
])

table('complex pair', part({ kind: 'complex', answer: ['2 + 3i', '2 - 3i'] }), [
  ['2 ± 3i', 'right'],
  ['2 - 3i, 2 + 3i', 'right'],
  ['x = 2 + 3i or x = 2 - 3i', 'right'],
  ['2 + 3i', 'wrong', /more/],
  ['3 ± 2i', 'wrong'],
  ['2 ± √-9', 'note', /not finished/],
])

// ---------------------------------------------------------------------------
// choices and cards
// ---------------------------------------------------------------------------

const choices: PartChoice[] = [
  { id: 'up', text: 'opens up' },
  { id: 'down', text: 'opens $x^2$ down' },
  { id: 'left', text: 'opens left' },
]

table('choice', part({ kind: 'choice', answer: 'up', choices, traps: [trap('t_down', 'down')] }), [
  ['up', 'right'],
  ['opens up', 'right'],
  ['down', 't_down'],
  ['left', 'wrong'],
  ['sideways', 'note'],
])

table('choice with more than one honest answer', part({ kind: 'choice', answer: 'up', accept: ['left'], choices, traps: [trap('t_down', 'down')] }), [
  ['up', 'right'],
  ['left', 'right'],
  ['down', 't_down'],
])

table('multi', part({ kind: 'multi', answer: ['up', 'left'], choices, traps: [trap('t_all', 'up,down,left')] }), [
  ['up,left', 'right'],
  ['left,up', 'right'],
  ['up', 'wrong', /more to choose/],
  ['up,down,left', 't_all'],
  ['down', 'wrong'],
])

table('order', part({ kind: 'order', answer: ['left', 'up', 'down'], items: choices, traps: [trap('t_rev', 'down,up,left')] }), [
  ['left,up,down', 'right'],
  ['down,up,left', 't_rev'],
  ['up,left,down', 'wrong'],
  ['left,up', 'note', /every card/],
])

// ---------------------------------------------------------------------------
// boxes
// ---------------------------------------------------------------------------

const matrixBoxes: PartBox[] = ['1', '2'].flatMap((r) => ['1', '2'].map((c) => ({ id: `r${r}c${c}`, label: `row ${r}, column ${c}` })))
const grid = part({ kind: 'boxes', answer: '1; 2; 3; 4', boxes: matrixBoxes, layout: 'matrix', matrix: [2, 2], traps: [trap('t_transpose', '1; 3; 2; 4')] })

table('grid 1, 2; 3, 4 (pre-kit)', grid, [
  ['1; 2; 3; 4', 'right'],
  ['1; ; 3; 4', 'note', /row 1, column 2/],
  ['1; 2; x; 4', 'note', /row 2, column 1/],
  ['1; 3; 2; 4', 't_transpose'],
  ['1; 2; 3; 5', 'wrong', /row 2, column 2/],
  ['2; 4; 6; 8', 'wrong'],
  ['2/2; 2; 3; 4', 'note', /row 1, column 1/],
])

const three: PartBox[] = [
  { id: 'a', label: 'H₂' },
  { id: 'b', label: 'O₂' },
  { id: 'c', label: 'H₂O' },
]
const coeffs = (answer: string, more: Partial<Extract<Part, { kind: 'boxes' }>> = {}) => part({ kind: 'boxes', answer, boxes: three, layout: 'inline', ...more })

table('coefficients 1, 2, 1 lowest (chem-kit)', coeffs('1; 2; 1', { multiples: 'lowest' }), [
  ['1; 2; 1', 'right'],
  ['2; 4; 2', 'rx_not_lowest', /divides by 2/],
  ['1; 1; 1', 'wrong'],
  ['; 2; 1', 'note', /H₂/],
  ['0; 2; 1', 'note', /1 or more/],
  ['1; 2.5; 1', 'note'],
  ['1/2; 1; 1/2', 'note', /whole number/],
  ['-1; -2; -1', 'note'],
])

table('boxes 2, 1, 2 lowest (chem-kit-2 1)', coeffs('2; 1; 2', { multiples: 'lowest' }), [
  ['2; 1; 2', 'right'],
  ['4; 2; 4', 'rx_not_lowest'],
  ['2; 2; 2', 'wrong'],
  ['2; ; 2', 'note', /O₂/],
])

table('boxes signed 1, 7, −2 (chem-kit-2 2 and 3)', coeffs('1; 7; -2', { traps: [trap('t_five', '*; 5; *')] }), [
  ['+1; +7; -2', 'right'],
  ['1; 7; −2', 'right'],
  ['0; 5; 9', 't_five'],
  ['1; 7; 2', 'wrong', /H₂O/],
])

table('boxes 2, 1 without lowest (chem-kit-2 4)', part({ kind: 'boxes', answer: '2; 1', boxes: three.slice(0, 2), layout: 'row' }), [
  ['4; 2', 'wrong'],
  ['2; 1', 'right'],
])

const two = (answer: string, multiples: 'right' | 'wrong', traps: PartTrap[] = []) => part({ kind: 'boxes', answer, boxes: three.slice(0, 2), layout: 'row', multiples, traps })

table('ratio 2 : 4 (chem-kit)', two('2; 4', 'right', [trap('t_flip', '4; 2'), trap('t_same', '1; 1')]), [
  ['1; 2', 'right'],
  ['2; 4', 'right'],
  ['3; 6', 'right'],
  ['4; 2', 't_flip'],
  ['2; 1', 't_flip'],
  ['2; 2', 't_same'],
  ['3; 4', 'wrong'],
])

table('counts 2, 3, multiples wrong (chem-kit)', two('2; 3', 'wrong'), [
  ['2; 3', 'right'],
  ['4; 6', 'wrong'],
])

table('boxes as a ratio', coeffs('2; -3; 0', { multiples: 'right' }), [
  ['4; -6; 0', 'right'],
  ['-2; 3; 0', 'right'],
  ['1; -3/2; 0', 'right'],
  ['0; 0; 0', 'wrong'],
  ['2; 3; 0', 'wrong'],
])

// ---------------------------------------------------------------------------
// chemistry: formulas and fractions of powers
// ---------------------------------------------------------------------------

table('species HSO4^- (chem-kit-2 1)', part({ kind: 'formula', answer: 'HSO4^-', ion: true, traps: [trap('t_both', 'SO4^2-')] }), [
  ['HSO4-', 'right'],
  ['HSO₄⁻', 'right'],
  ['HSO4^-', 'right'],
  ['HSO4^1-', 'right'],
  ['HSO4', 'note', /charge/],
  ['H2SO4', 'note', /charge/],
  ['SO4^2-', 't_both'],
  ['SO42-', 't_both'],
  ['HSO4+', 'wrong'],
])

table('species NH4^+ (chem-kit-2 2)', part({ kind: 'formula', answer: 'NH4^+', ion: true }), [
  ['NH4+', 'right'],
  ['NH₄⁺', 'right'],
  ['NH3+', 'wrong'],
])

table('species H2O, not an ion (chem-kit-2 3)', part({ kind: 'formula', answer: 'H2O' }), [
  ['H2O', 'right'],
  ['H₂O', 'right'],
  ['H2O(l)', 'right'],
  ['h2o', 'note', /capital/],
  ['HOH', 'note', /usual way/],
  ['H2O2', 'wrong'],
  ['H2O+', 'note', /charge/],
])

table('species SO4^2- (chem-kit-2 4)', part({ kind: 'formula', answer: 'SO4^2-', ion: true }), [
  ['SO42-', 'right'],
  ['SO4 2-', 'right'],
  ['SO₄²⁻', 'right'],
  ['SO4-', 'wrong'],
])

table('a hydrate', part({ kind: 'formula', answer: 'CuSO4·5H2O' }), [
  ['CuSO4·5H2O', 'right'],
  ['CuSO4*5H2O', 'right'],
  ['CuSO4 5H2O', 'right'],
  ['CuSO4', 'wrong'],
])

table('formula with other spellings', part({ kind: 'formula', answer: 'Ca(OH)2', accept: ['CaO2H2'], traps: [trap('t_paren', 'CaOH2')] }), [
  ['Ca(OH)2', 'right'],
  ['Ca(OH)₂', 'right'],
  ['CaO2H2', 'right'],
  ['CaOH2', 't_paren'],
])

const haber = (answer: string, traps: PartTrap[], solid = false) =>
  part({
    kind: 'fraction',
    answer,
    symbol: 'K',
    species: [{ id: 'N2', text: '[N₂]' }, { id: 'H2', text: '[H₂]' }, { id: 'NH3', text: '[NH₃]' }, ...(solid ? [{ id: 'C', text: '[C]' }] : [])],
    traps,
  })

table('expression N2=b1;H2=b3;NH3=t2 (chem-kit-2 1 to 3)', haber('N2=b1;H2=b3;NH3=t2', [trap('t_mirror', 'N2=t1;H2=t3;NH3=b2'), trap('t_no_power', 'N2=b1;H2=b1;NH3=t1')]), [
  ['N2=b1;H2=b3;NH3=t2', 'right'],
  ['N2=b;H2=b3;NH3=t2', 'right'],
  ['N2=t;H2=t3;NH3=b2', 't_mirror'],
  ['N2=b;H2=b;NH3=t', 't_no_power'],
  ['N2=;H2=b3;NH3=t2', 'note', /N₂/],
  ['N2=b1;H2=bx;NH3=t2', 'note', /exponent/],
  ['N2=o;H2=b3;NH3=t2', 'wrong'],
])

table('expression with a solid (chem-kit-2 4)', haber('N2=b1;H2=b3;NH3=t2;C=o', [trap('t_solid', 'N2=b1;H2=b3;NH3=t2;C=b1')], true), [
  ['N2=b1;H2=b3;NH3=t2;C=o', 'right'],
  ['N2=b1;H2=b3;NH3=t2;C=b1', 't_solid'],
  ['N2=b1;H2=b3;NH3=t2;C=b', 't_solid'],
])

// ---------------------------------------------------------------------------
// custom, and what every kind has in common
// ---------------------------------------------------------------------------

describe('custom parts', () => {
  registerChecker('test.even', {
    grade: (data, text) => (text === (data as { want: string }).want ? { verdict: 'correct', message: 'Yes.' } : { verdict: 'wrong', message: 'No.' }),
  })
  const p = part({ kind: 'custom', checker: 'test.even', data: { want: '12' }, answer: '12', input: 'text' })
  it('go to the checker the lesson registered', () => {
    expect(verdict(p, '12')).toBe('right')
    expect(verdict(p, '13')).toBe('wrong')
    expect(verdict(p, '')).toBe('note')
    expect(() => grade({ ...p, checker: 'test.missing' } as Part, '1')).toThrow(/no checker/)
  })
})

describe('messages', () => {
  it('a plain wrong answer gets the part’s own note, and a slip its witness', () => {
    const p = part({ kind: 'exact', answer: '9', traps: [trap('t_x', '6')] })
    expect(grade(p, '8')).toEqual({ verdict: 'wrong', message: WRONG_NOTE })
    expect(grade(p, '6')).toEqual({ verdict: 'mistake', mistake: 't_x', witness: 'You did t_x.', message: 'You did t_x.' })
  })
  it('a lesson whose own answer cannot be read is a bug, not a wrong answer', () => {
    expect(() => grade(part({ kind: 'exact', answer: 'about 7' }), '7')).toThrow(/parts:/)
    expect(() => grade(part({ kind: 'expression', answer: '2q', vars: ['x'] }), '2x')).toThrow(/parts:/)
  })
  it('nonsense never throws and never counts, whatever the kind', () => {
    const kinds = [grid, polar, measured, part({ kind: 'interval', answer: '(1, 2)' }), part({ kind: 'equation', answer: 'y = x', vars: ['x', 'y'] }), part({ kind: 'complex', answer: ['i'] }), part({ kind: 'values', answer: ['1'], what: 'values' }), part({ kind: 'formula', answer: 'H2O' }), part({ kind: 'decimal', answer: '1.5', value: 1.5, places: 1 })]
    for (const p of kinds)
      for (const junk of ['???', '((((', '))', '√', '^', '=', ',', '⟨⟩', '%', '°', '$', '+-', '|', '∞∞', '🙂', '\u200b', '1/', '.', '--', 'e', '<>'])
        expect(gradePart(p, entriesOf(p, junk)).verdict, `${p.kind} ${junk}`).toBe('invalid')
  })
  it('nonsense in a formula never counts either', () => {
    const p = part({ kind: 'expression', answer: 'x', vars: ['x'] })
    for (const junk of ['???', '((((', '))', '√', '^', '=', ',', '⟨⟩', '%', '°', '$', '+-', '|', '∞∞', '🙂', '1/', '.', '--', '||', 'sin', 'ln()', 'x x2', 'log_', '!']) expect(verdict(p, junk), junk).toBe('note')
  })
  it('answerText is what the entries hold', () => {
    expect(answerText(polar)).toBe('(4, 7π/6)')
    expect(answerText(part({ kind: 'point', answer: ['4', '-3'], as: 'vector' }))).toBe('⟨4, -3⟩')
  })
})
