/** The checker says no, and says why. (That it says yes to good items is every item file's test.) */
import { describe, expect, it } from 'vitest'
import { itemFromDraft } from './build'
import { checkSatItem, orderProblems } from './checkItem'
import type { SatDraft, SatMcDraft, SatSkillId, SatTypedDraft } from './types'
import './slips'

const mc: SatMcDraft = {
  format: 'mc',
  stimulus: [],
  question: 'What is $x$ when $2x = 6$?',
  right: { text: '$3$', why: 'Divide by 2.' },
  wrong: [
    { text: '$6$', slip: 'st_stopped_early', why: 'That is $2x$.' },
    { text: '$12$', slip: 'st_wrong_operation', why: 'Divide, do not multiply.' },
    { text: '$-3$', slip: 'st_sign_lost', why: 'Both sides are positive.' },
  ],
  solution: ['Divide both sides by 2.', '$x = 3$.'],
}
const typed: SatTypedDraft = {
  format: 'typed',
  stimulus: [],
  question: mc.question,
  accept: ['3'],
  traps: [{ value: '6', slip: 'st_stopped_early', why: 'That is $2x$.' }],
  solution: mc.solution,
}
const check = (d: SatDraft, skill: SatSkillId = 'alg.linear-eq-1v') => checkSatItem(itemFromDraft(d, { ref: 'r', skill, level: 1, pool: 'practice', sourceId: 's' }, 1))
const wrong = (change: Partial<SatMcDraft['wrong'][0]>): SatMcDraft => ({ ...mc, wrong: [{ ...mc.wrong[0], ...change }, mc.wrong[1], mc.wrong[2]] })
const passage = 'Venus turns on its axis more slowly than any other planet in the solar system, taking about 243 Earth days for one rotation. It needs only 225 to go once around the Sun.'

describe('checkSatItem', () => {
  it('passes a good question', () => {
    expect(check(mc)).toEqual([])
    expect(check(typed)).toEqual([])
  })

  const cases: [string, SatDraft, RegExp, SatSkillId?][] = [
    ['two choices alike', wrong({ text: '$ -3$' }), /two choices read "−3"/],
    ['a slip nobody knows', wrong({ slip: 'st_nope' }), /slip "st_nope" is not in the catalog.*slips\.ts/],
    ['a why that names a letter', wrong({ why: 'Choice B is better.' }), /names a letter or a place \("Choice B"\)/],
    ['a why that is too long', wrong({ why: 'a'.repeat(221) }), /221 characters, 220 at most/],
    ['TeX that KaTeX cannot read', { ...mc, question: '$\\frac{1}{$' }, /KaTeX cannot read/],
    ['a hyphen for a minus sign', { ...mc, question: 'The value -5 is given.' }, /"-5" has a hyphen for its minus sign/],
    ['a value never worked out', { ...mc, question: 'It costs NaN dollars.' }, /never worked out/],
    ['two signs in a row', { ...mc, question: '$x + -3 = 1$' }, /two signs in a row/],
    ['TeX outside dollar signs', { ...mc, question: 'Find \\frac{1}{2}.' }, /TeX outside dollar signs/],
    ['one step only', { ...mc, solution: ['Done.'] }, /1 solution steps/],
    ['a step that names a letter', { ...mc, solution: ['Look.', 'So the answer is option C.'] }, /step 2 names a letter/],
    ['an uneven table', { ...mc, stimulus: [{ kind: 'figure', figure: { kind: 'table', spec: { caption: 'T', head: ['a', 'b'], rows: [['1']] } } }] }, /table row 1 has 1 cells under 2 headings/],
    ['a table without a caption', { ...mc, stimulus: [{ kind: 'figure', figure: { kind: 'table', spec: { head: ['a'], rows: [['1']] } } }] }, /no caption/],
    ['a picture without words', { ...mc, stimulus: [{ kind: 'figure', figure: { kind: 'plot', spec: { x: [0, 1], y: [0, 1], items: [], ariaLabel: '' } } }] }, /no ariaLabel/],
    ['an answer that does not fit', { ...typed, accept: ['123456'] }, /"123456" does not fit the box/],
    ['a decimal of 1000 or more', { ...typed, accept: ['1234.5'] }, /does not fit the box/],
    ['an answer that is no number', { ...typed, accept: ['x = 3'] }, /cannot be read/],
    ['a trap that is right', { ...typed, traps: [{ value: '6/2', slip: 'st_sign_lost', why: 'w' }] }, /trap 6\/2 is graded right/],
    ['a trap nobody can type', { ...typed, traps: [{ value: '126000', slip: 'st_sign_lost', why: 'w' }] }, /nobody can type it/],
    ['no trap', { ...typed, traps: [] }, /0 traps: give 1 to 4/],
    ['reading without a passage', mc, /needs a passage/, 'rw.wic'],
    ['a passage that is too short', { ...mc, stimulus: [{ kind: 'text', text: 'Too short.' }] }, /1\.7 units long.*between 25 and 150/, 'rw.wic'],
    ['two gaps', { ...mc, stimulus: [{ kind: 'text', text: `{blank} ${passage} {blank}` }] }, /more than one \{blank\}/, 'rw.wic'],
    ['a typed reading question', { ...typed, stimulus: [{ kind: 'text', text: passage }] }, /multiple choice only/, 'rw.wic'],
  ]
  for (const [name, d, said, skill] of cases) {
    it(`refuses ${name}`, () => {
      expect(check(d, skill).join('\n')).toMatch(said)
    })
  }

  const venus: SatMcDraft = { ...mc, stimulus: [{ kind: 'text', text: passage }] }
  const choices = (right: string, a: string, b: string, c: string): SatMcDraft => ({
    ...mc,
    right: { ...mc.right, text: right },
    wrong: [{ ...mc.wrong[0], text: a }, { ...mc.wrong[1], text: b }, { ...mc.wrong[2], text: c }],
  })

  it('refuses two choices of equal value, however they are written', () => {
    const same: [string, string][] = [
      ['$0.5$', '$\\frac{1}{2}$'],
      ['$\\frac{1}{2}$', '$\\frac{2}{4}$'],
      ['$3$', '$3.0$'],
      ['$3\\frac{1}{2}$', '$3.5$'],
      ['3 1/2 cups', '3.5 cups'],
      ['50%', '$0.5$'],
      ['{$}1,200', '{$}1200.00'],
      ['$2\\sqrt{3}$', '$\\sqrt{12}$'],
      ['$\\frac{\\sqrt{2}}{2}$', '$\\frac{1}{\\sqrt{2}}$'],
      ['$12\\pi$', '$\\frac{24\\pi}{2}$'],
      ['0.5 hours', '$\\frac{1}{2}$ hours'],
      ['$(0.5, 3)$', '$(\\frac{1}{2}, 3)$'],
      ['$2x + 6$', '$2(x + 3)$'],
      ['$x^2 - 9$', '$(x - 3)(x + 3)$'],
      ['$y = 2x + 3$', '$2x - y = -3$'],
      ['$x > 3$', '$3 < x$'],
      ['$-x < -3$', '$x > 3$'],
      ['$x = 2$ or $x = 5$', '$x = 5$ or $x = 2$'],
      ['$x^{\\frac{1}{3}}$', '$\\sqrt[3]{x}$'],
      ['It’s', "It's"],
    ]
    for (const [a, b] of same) {
      // Right against wrong (two right answers), and wrong against wrong.
      expect(check(choices(a, b, '$901$', '$902$')).join('\n'), `${a} and ${b}`).toMatch(/say the same|two choices read/)
      expect(check(choices('$901$', a, '$902$', b)).join('\n'), `${a} and ${b}`).toMatch(/say the same|two choices read/)
    }
  })

  it('leaves choices alone that only look alike', () => {
    const apart: [string, string, string, string][] = [
      ['$(-4, -5)$', '$(-5, -4)$', '$(4, -5)$', '$(-4, 5)$'],
      ['$x > 3$', '$x \\ge 3$', '$x < 3$', '$x > -3$'],
      ['$|x|$', '$x$', '$-x$', '$x^2$'],
      ['$\\sqrt{x^2}$', '$x$', '$3\\frac{1}{2}$', '$\\frac{31}{2}$'],
      ['5 inches', '5 feet', '50 inches', '0.5 feet'],
      ['$35$', '$0.35$', '$65$', '$350$'],
      ['$y = 3x + 6$', '$y = \\frac{1}{3}x + 6$', '$y = -3x + 6$', '$y = 3x - 2$'],
      ['every day', 'everyday', 'every days', 'everydays'],
      ['listen', 'silent', 'enlist', 'tinsel'],
      ['$f(t) = 600(0.87)^t$', '$f(t) = 600(0.13)^t$', '$f(t) = 600(1.13)^t$', '$f(t) = 600(1 - 0.13t)$'],
      ['$x + y \\le 8$ and $x \\ge 2$', '$x + y \\ge 8$ and $x \\le 2$', '$x + y \\le 8$ or $x \\ge 2$', '$x + y \\le 2$ and $x \\ge 8$'],
    ]
    for (const four of apart) expect(check(choices(...four)), four.join(' / ')).toEqual([])
  })

  it('allows equal values where the question asks for a form', () => {
    expect(check({ ...choices('$(x - 3)(x + 3)$', '$x^2 - 9$', '$901$', '$902$'), forms: true })).toEqual([])
    expect(check({ ...choices('$x^2 - 9$', '$x^2 - 9$', '$901$', '$902$'), forms: true }).join()).toMatch(/two choices read/)
  })

  it('refuses a dollar sign for money that opens math', () => {
    for (const text of ['It costs $5 and then $7.', 'It costs $5 or $7.', 'Pay $5, $7 a day.', 'Pay $5-$7 a day.', 'Pay $12 to $x$ dollars.', 'Pay $5.']) {
      expect(check({ ...mc, question: text }).join('\n'), text).toMatch(/\{\$\}/)
    }
    for (const text of ['Is $V = lwh$ or $abc$ in $\\triangle ABC$, with $5\\text{ and }7$?', 'For {$}5 and {$}7, $\\begin{cases} x = 1 \\\\ y = 2 \\end{cases}$', '$\\sin x + 2 \\cos x = 1$, $x$-axis']) {
      expect(check({ ...mc, question: text }), text).toEqual([])
    }
  })

  it('refuses every way to point at a choice by its place', () => {
    for (const why of ['The answer is B.', 'The correct answer is (C).', 'B is wrong here.', 'So A is the right answer.', 'See options A and C.', 'The first choice is too large.', 'The last option forgets it.', 'Letter D fits.']) {
      expect(check(wrong({ why })).join('\n'), why).toMatch(/names a letter or a place/)
    }
    for (const why of ['Tank A is empty first.', 'Angle B is 40°, not 50°.', 'A is a point on the line.', 'The first step is right.', 'Angle C is right.', 'So $\\angle C$ is right.', 'A line has one slope.']) expect(check(wrong({ why })), why).toEqual([])
  })

  it('reads each formula, also after one that looks like it', () => {
    expect(check({ ...mc, question: 'Is $\\frac12$ a half?' })).toEqual([])
    expect(check({ ...mc, question: 'Is $\\frac1$ a half?' }).join()).toMatch(/KaTeX cannot read/)
  })

  it('refuses a picture with a value that was never worked out', () => {
    const plot = (at: number): SatMcDraft => ({ ...mc, stimulus: [{ kind: 'figure', figure: { kind: 'plot', spec: { x: [0, 9], y: [0, 9], items: [{ kind: 'point', at: [1, at] }], ariaLabel: 'A point' } } }] })
    expect(check(plot(2))).toEqual([])
    expect(check(plot(0 / 0)).join()).toMatch(/plot holds a value that was never worked out/)
    expect(check({ ...mc, stimulus: [{ kind: 'figure', figure: { kind: 'table', spec: { caption: 'T', head: ['a'], rows: [['undefined']] } } }] }).join()).toMatch(/never worked out/)
  })

  it('refuses a passage that is too long, and a slip that is only a word of the language', () => {
    expect(check({ ...venus, stimulus: [{ kind: 'text', text: `${passage} `.repeat(6).trim() }] }, 'rw.wic').join()).toMatch(/units long.*between 25 and 150/)
    expect(check(wrong({ slip: 'toString' })).join()).toMatch(/not in the catalog/)
  })

  it('takes a passage of the right length', () => {
    expect(check({ ...mc, stimulus: [{ kind: 'text', text: passage }] }, 'rw.wic')).toEqual([])
  })

  it('choices in order of size are numbers, each once', () => {
    expect(orderProblems(['$3$', '$x$'])[0]).toMatch(/"x" is not one number/)
    expect(orderProblems(['$\\frac{1}{2}$', '$0.5$'])[0]).toMatch(/same number/)
    expect(orderProblems(['$3$', '$4$'])).toEqual([])
  })
})
