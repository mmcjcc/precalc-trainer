// @vitest-environment jsdom
/** A parts-kit problem outside its own screen: what the tutor is told, the worked example, the pinned strip. */
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { WorkedExample } from '@/components/WorkedExample'
import { generateProblem } from '@/content'
import type { PartsAnswer } from '@/content/parts/types'
import type { ProblemInstance } from '@/content/types'
import { ERROR_PATTERNS } from '@/engine'
import { graphItFromParts, graphItFromStatement } from '@/grapher/graphIt'
import { problemSummary } from '@/pages/flows/PinnedProblem'
import { fixturePart, KINDS, registerTestLesson, TEST_MODULE, threeParts } from '@/pages/flows/parts/testLesson'
import { TUTOR_LIMITS } from '@/shared/tutor'
import type { Attempt } from '@/store'
import { answerWords, entryWords, figureWords, partsStatement, statementWords } from './parts'
import { buildTutorContext, verdictFromParts } from './tutorContext'
import { buildWorkedExample, offersExample } from './workedExample'

registerTestLesson()

const problem = (name: string, seed = 1): ProblemInstance => generateProblem(TEST_MODULE, `fx.${name}`, seed)
const kit = (p: ProblemInstance): PartsAnswer => {
  if (p.answer.type !== 'parts') throw new Error('expected a parts problem')
  return p.answer
}
const attempt = (polyEntries: Record<string, string>, revealed = false): Attempt =>
  ({ id: 'at-1', steps: [], hintsUsed: {}, final: { polyEntries, polyStage: 1, ...(revealed ? { revealed } : {}) } }) as unknown as Attempt

describe('the tutor’s view of a parts problem', () => {
  it('is all words: the problem, each question, the constants and the figure', () => {
    const ctx = buildTutorContext(problem('three'), attempt({ a: '15', b: 'q3' }), null, false)
    expect(ctx.kind).toBe('parts')
    expect(ctx.statement).toBe(
      'Let v = ⟨9, 12⟩. A tile costs $9. x² + 3. Use g = 9.8 m/s². Part 1, Magnitude: How long is v? Part 2, Direction. Choices: Up and right; Down and left. Part 3, Unit vector. Figure: A vector from the origin, drawing 3.',
    )
    expect(ctx.work).toEqual(['Magnitude: 15', 'Direction: Down and left'])
    expect(ctx.canonical[0]).toBe('Magnitude: Worked line for the magnitude: 3/4.')
    expect(ctx.canonical).toHaveLength(3)
    expect(ctx.answer).toBe('Magnitude: 15; Direction: Up and right; Unit vector: ⟨3/5, 4/5⟩')
    expect(ctx.finished).toBe(false)
    expect(JSON.stringify({ ...ctx, answer: undefined })).not.toMatch(/\\\\|\$\\/)
  })

  it('leaves out the parts still to come while their number is not told', () => {
    const at = (polyStage: number) => ({ ...attempt({ a: '15' }), final: { polyEntries: { a: '15' }, polyStage } }) as Attempt
    const untold = problem('untold')
    const first = buildTutorContext(untold, at(0), null, false).statement
    expect(first).toContain('Part 1, Magnitude: How long is v?')
    expect(first).not.toContain('Part 2')
    expect(first).toContain('She has not been told how many parts there are')
    expect(buildTutorContext(untold, at(1), null, false).statement).toMatch(/Part 2, Direction(?!.*Part 3)/)
    expect(buildTutorContext(untold, at(2), null, false).statement).toContain('Part 3, Unit vector')
    expect(buildTutorContext(untold, at(0), null, true).statement).toContain('Part 3, Unit vector')
  })

  it('says nothing of parts she has not touched, and reports a shown answer', () => {
    expect(buildTutorContext(problem('three'), attempt({ a: '  ' }), null, false).work).toEqual([])
    expect(buildTutorContext(problem('three'), null, null, false).work).toEqual([])
    expect(buildTutorContext(problem('three'), attempt({}, true), null, true)).toMatchObject({ revealed: true, finished: true })
  })

  it('writes her boxes and her fraction the way they look', () => {
    expect(buildTutorContext(problem('boxes'), attempt({ 'a.x': '2', 'a.y': '-3/2' }), null, false).work).toEqual(['Answer: x = 2, y = −3/2'])
    expect(buildTutorContext(problem('fraction'), attempt(KINDS.fraction!.right), null, false).work).toEqual(['Answer: K_c = [NH₃]² / ([N₂][H₂]³)'])
    expect(buildTutorContext(problem('decimal'), attempt({ a: '12.35' }), null, false).work).toEqual(['Answer: 12.35°'])
    expect(buildTutorContext(problem('measured'), attempt({ a: '-2.4 x 10^3' }), null, false).work).toEqual(['Answer: −2.4 × 10³ kJ'])
  })

  it('stays inside the server’s limits', () => {
    const long: PartsAnswer = { ...threeParts(1), prompt: 'word '.repeat(400) }
    const ctx = buildTutorContext({ ...problem('three'), answer: long }, attempt({ a: '1'.repeat(900) }), null, false)
    expect(ctx.statement.length).toBeLessThanOrEqual(TUTOR_LIMITS.field)
    expect(ctx.work[0]!.length).toBeLessThanOrEqual(TUTOR_LIMITS.line)
  })

  it('carries the named slip with its lesson', () => {
    const part = KINDS.exact!.part
    const v = verdictFromParts({ verdict: 'mistake', mistake: 'no_sign_flip', witness: 'You kept the sign.', message: 'No.' }, part, '-3')
    expect(v).toMatchObject({ status: 'wrong', line: '−3 cm', message: 'You kept the sign.', mistake: { id: 'no_sign_flip', title: ERROR_PATTERNS.no_sign_flip.title } })
    expect(verdictFromParts({ verdict: 'invalid', message: 'Type a number.' }, part, '')).toEqual({ status: 'parse_error', message: 'Type a number.' })
    expect(verdictFromParts({ verdict: 'correct', message: 'Correct.' }, part, '3').status).toBe('correct')
    expect(verdictFromParts({ verdict: 'wrong', message: 'Look again.' }, part, '3').status).toBe('wrong')
  })
})

describe('answers as words', () => {
  it('carry the unit once, a dollar sign for money, and neither on a word', () => {
    const price = fixturePart('a', 'Price', { kind: 'decimal', answer: '-12.50', value: -12.5, places: 2, money: true })
    expect(answerWords(price)).toBe('−$12.50')
    expect(entryWords(price, '$12.50')).toBe('$12.50')
    expect(entryWords(KINDS.exact!.part, 'does not exist')).toBe('does not exist')
    expect(entryWords(KINDS.exact!.part, '')).toBe('')
  })

  it('do not repeat a unit or a name she typed herself', () => {
    const work = fixturePart('a', 'Work', { kind: 'decimal', answer: '5.0', value: 5, places: 1, unit: 'ft·lb' })
    for (const typed of ['5.0', '5.0 ft lb', '5.0 ft-lb', '5.0 foot-pounds']) expect(entryWords(work, typed), typed).toBe('5.0 ft·lb')
    const angle = fixturePart('a', 'Angle', { kind: 'decimal', answer: '40', value: 40, places: 0, unit: '°', angle: 'deg' })
    for (const typed of ['40', '40°', '40 deg', '40 degrees']) expect(entryWords(angle, typed), typed).toBe('40°')
    const force = fixturePart('a', 'Force', { kind: 'point', as: 'vector', answer: ['2', '8'], unit: 'N' })
    for (const typed of ['<2, 8>', '2i + 8j', 'x=2, y=8', '<2 N, 8 N>']) expect(entryWords(force, typed), typed).toBe('⟨2, 8⟩ N')
  })

  it('read a table out, and a drawing by its own words', () => {
    expect(figureWords({ kind: 'table', spec: { caption: 'Sales', head: ['', 'Mon'], rows: [['tea', '4']] } })).toBe('Sales:  | Mon; tea | 4')
    const choice = KINDS.choice!.part
    expect(partsStatement({ ...kit(problem('choice')), parts: [choice] })).toBe('Find the answer. Answer. Choices: It opens up: y = x²; It opens down: y = −x².')
  })
})

describe('the worked example of a parts problem', () => {
  it('is another problem: other numbers, another figure, another answer', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const p = problem('three', seed)
      expect(offersExample(p)).toBe(true)
      const ex = buildWorkedExample(p)
      if (ex?.kind !== 'parts') throw new Error(`seed ${seed}: no example`)
      const other = kit(ex.sibling)
      expect(other.prompt).not.toBe(kit(p).prompt)
      expect(JSON.stringify(other.figures)).not.toBe(JSON.stringify(kit(p).figures))
      expect(other.expectedDisplay).not.toBe(kit(p).expectedDisplay)
      expect(ex.parts.map((part) => part.label)).toEqual(['Magnitude', 'Direction', 'Unit vector'])
      for (const part of ex.parts) {
        for (const text of [part.ask ?? '', part.answer, part.why, ...(part.details ?? [])]) expect(text).not.toMatch(/\\|\$/)
        expect(part.math!.lines.length).toBeGreaterThan(0)
      }
    }
  })

  it('is the same sort of problem, and never prints an answer she has to type', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const p = problem('variants', seed)
      const ex = buildWorkedExample(p)
      if (ex?.kind !== 'parts') throw new Error(`seed ${seed}: no example`)
      expect(ex.sibling.params?.variant, `seed ${seed}`).toBe(p.params?.variant)
      expect(ex.parts[0]!.answer, `seed ${seed}`).not.toBe(answerWords(kit(p).parts[0]!))
    }
  })

  it('settles for the lesson’s one fixed picture when the numbers are new, and never shows her own numbers', () => {
    const p = problem('sameFigure')
    const ex = buildWorkedExample(p)
    if (ex?.kind !== 'parts') throw new Error('no example')
    expect(kit(ex.sibling).prompt).not.toBe(kit(p).prompt)
    expect(buildWorkedExample(problem('sameNumbers'))).toBeNull()
  })

  it('tells two numbered lists of words apart, and never works out a line of hers', () => {
    const lines = (p: ProblemInstance) => kit(p).prompt.split('\n').slice(1).map((l) => l.slice(3))
    for (let seed = 1; seed <= 40; seed++) {
      const p = problem('list', seed)
      const ex = buildWorkedExample(p)
      if (ex?.kind !== 'parts') throw new Error(`seed ${seed}: no example`)
      // Wherever it stands in the list.
      expect(lines(ex.sibling).filter((l) => lines(p).includes(l)), `seed ${seed}`).toEqual([])
    }
  })

  it('never types out a word she has to type, in whichever part', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const p = problem('words', seed)
      const ex = buildWorkedExample(p)
      if (ex?.kind !== 'parts') throw new Error(`seed ${seed}: no example`)
      const hers = kit(p).parts.map(answerWords)
      expect(ex.parts.map((part) => part.answer).filter((a) => hers.includes(a)), `seed ${seed}`).toEqual([])
    }
  })

  // Lessons whose problems are names and formulas, without a number of their own. A lesson's own test cannot load '@/content'.
  it.each([
    ['hydrocarbons', 'hc.formula'],
    ['hydrocarbons', 'hc.name'],
    ['hydrocarbons', 'hc.groups'],
    ['matter', 'mt.classify'],
    ['matter', 'mt.change'],
    ['redox', 'ox.half'],
    ['electrochem', 'vc.electrolysis'],
  ] as const)('%s, %s: there is always one, about other things than hers', (moduleId, templateId) => {
    const things = (a: PartsAnswer) => [
      ...a.prompt.split('\n').filter((l) => /^\d\. /.test(l)).map((l) => l.slice(3)),
      ...a.prompt.split(/(?=Set-up \d: )/).flatMap((l) => /^Set-up \d: (.*)$/.exec(l.trim())?.[1] ?? []),
      ...(a.display ?? []).map((l) => l.replace(/^Change \d: /, '')),
      ...a.parts.flatMap((p) => (p.kind === 'custom' ? [p.answer] : [])),
    ]
    for (let seed = 1; seed <= 40; seed++) {
      const p = generateProblem(moduleId, templateId, seed)
      const ex = buildWorkedExample(p)
      if (ex?.kind !== 'parts') throw new Error(`seed ${seed}: no example`)
      const hers = things(kit(p))
      expect(hers.length).toBeGreaterThan(1)
      expect(things(kit(ex.sibling)).filter((x) => hers.includes(x)), `seed ${seed}`).toEqual([])
    }
  }, 60_000)

  it('is not offered on her own problem', () => {
    expect(offersExample({ ...problem('three'), own: 'x' })).toBe(false)
  })

  it('draws the sibling’s formulas and figure, and each part’s worked lines', () => {
    const p = problem('three')
    render(<WorkedExample instance={p} />)
    const ex = buildWorkedExample(p)!
    const figure = kit(ex.sibling).figures![0]!
    expect(screen.getByRole('img', { name: figureWords(figure) })).toBeTruthy()
    expect(document.querySelectorAll('[data-example-part]')).toHaveLength(3)
    expect(document.querySelectorAll('[data-example-part-lines]')).toHaveLength(3)
    expect(document.querySelector('[data-example-statement] .katex')).toBeTruthy()
    expect(document.querySelector('[data-example-statement]')!.textContent).toContain('A tile costs $9.')
  })
})

describe('elsewhere', () => {
  it('the pinned strip shows the problem’s own formula, or its first sentence', () => {
    const p = problem('three')
    expect(problemSummary(p)).toEqual({ tex: 'x^2 + 3', text: 'Let v = ⟨9, 12⟩. A tile costs $9. x² + 3' })
    expect(problemSummary(problem('exact'))).toEqual({ tex: null, text: 'Find the answer.' })
    const plain = generateProblem('inequalities', 'ineq.linear', 1)
    expect(statementWords(plain)).toBe(plain.statementText)
  })

  it('Graph it waits for the answers', () => {
    const p = problem('three')
    expect(graphItFromStatement(p)).toBeNull()
    expect(graphItFromParts(kit(p))).toMatchObject({ label: 'f(x) = x^2' })
    expect(graphItFromParts(kit(problem('exact')))).toBeNull()
  })
})
