import { describe, expect, it } from 'vitest'
import type { ErrorPatternId } from '@/shared/types'
import type { PlotSpec } from '@/shared/plot'
import { KINDS } from '@/pages/flows/parts/testLesson'
import { makeRng } from '../rng'
import { englishIssue, figureIssues, issuesOf, problemsOf } from './check'
import { assemble, drawLesson } from './define'
import { showAnswer } from './grade'
import { FIXTURE_LESSON as LESSON, QUADRATIC, RATE, VECTOR } from './kit.fixture'
import './testing' // plugs KaTeX in
import type { Part, PartsAnswer, PartsDraft, PartsTemplate } from './types'

const good = (t: PartsTemplate, seed = 5): PartsAnswer => drawLesson(t, LESSON, seed).drawn!.answer

/** A good problem with one thing changed. */
function changed(t: PartsTemplate, change: (a: PartsAnswer) => void): string[] {
  const a = structuredClone(good(t))
  change(a)
  return problemsOf(a, LESSON)
}

const part = <K extends Part['kind']>(a: PartsAnswer, i: number, kind: K): Extract<Part, { kind: K }> => {
  const p = a.parts[i]!
  if (p.kind !== kind) throw new Error(`part ${i} is ${p.kind}`)
  return p as Extract<Part, { kind: K }>
}

describe('the gate lets a good problem through', () => {
  it.each([VECTOR, RATE, QUADRATIC])('$id', (t) => {
    for (const seed of [1, 2, 3, 4, 5]) expect(problemsOf(good(t, seed), LESSON)).toEqual([])
  })
})

describe('the gate stops', () => {
  it('a right answer that does not grade right', () => {
    expect(changed(VECTOR, (a) => (part(a, 1, 'exact').answer = '√8')).join()).toMatch(/the right answer/)
  })

  it('a slip that gives the right answer, or the same as another slip', () => {
    expect(changed(VECTOR, (a) => (a.parts[1]!.traps[0]!.answer = part(a, 1, 'exact').answer)).join()).toMatch(/fx_no_root gives the right answer/)
    expect(changed(VECTOR, (a) => (a.parts[1]!.traps[1]!.answer = a.parts[1]!.traps[0]!.answer)).join()).toMatch(/fx_added and fx_no_root give the same answer/)
  })

  it('a slip nobody can make, as the lesson’s fault', () => {
    const a = structuredClone(good(VECTOR))
    a.parts[0]!.traps[0]!.answer = 'about there'
    expect(issuesOf(a, LESSON).find((i) => i.text.includes('fx_reversed'))).toBeDefined()
  })

  it('a slip that gives a later part’s answer', () => {
    const out = changed(QUADRATIC, (a) => {
      a.parts = [{ ...part(a, 1, 'values'), id: 'a' }, { ...part(a, 1, 'values'), id: 'b' }]
      const second = part(a, 1, 'values')
      second.answer = a.parts[0]!.traps[0]!.answer.split(', ')
      second.traps = []
    })
    expect(out.join()).toMatch(/the slip fx_root_signs gives the answer of part b/)
  })

  it('a slip that only copies a printed number', () => {
    expect(changed(VECTOR, (a) => (a.prompt += ` The square of its length is ${a.parts[1]!.traps[0]!.answer}.`)).join()).toMatch(/fx_no_root gives a number the problem prints/)
  })

  it('but lets one through that says copying the number is the slip', () => {
    const printed = (a: PartsAnswer) => (a.prompt += ` The square of its length is ${a.parts[1]!.traps[0]!.answer}.`)
    expect(changed(VECTOR, (a) => { printed(a); a.parts[1]!.traps[0]!.given = true })).toEqual([])
  })

  it('a slip on a choice that is also right, or an accepted choice that is not there', () => {
    const other = (a: PartsAnswer) => part(a, 1, 'choice').choices.find((c) => c.id !== part(a, 1, 'choice').answer)!.id
    expect(changed(RATE, (a) => { part(a, 1, 'choice').accept = [other(a)]; part(a, 1, 'choice').traps = [{ id: 'fx_added' as ErrorPatternId, answer: other(a), witness: 'You did that.' }] }).join()).toMatch(/also a right answer/)
    expect(changed(RATE, (a) => (part(a, 1, 'choice').accept = ['nowhere'])).join()).toMatch(/nowhere is not one of the choices/)
  })

  it('a count that waits for a part that is not there', () => {
    expect(changed(VECTOR, (a) => (a.countAfter = 'z')).join()).toMatch(/countAfter names part z/)
    expect(changed(VECTOR, (a) => (a.countAfter = 'a'))).toEqual([])
  })

  it('a coordinate on a rounding edge', () => {
    expect(changed(VECTOR, (a) => Object.assign(part(a, 0, 'point'), { places: 1, answer: ['2.3', '1.0'], values: [2.25, 1], traps: [] })).join()).toMatch(/a coordinate lies on a rounding edge/)
  })

  it.each<[string, (a: PartsAnswer, answer: string) => void]>([
    ['the prompt', (a, t) => (a.prompt += ` It is ${t}.`)],
    ['a displayed line', (a, t) => (a.display = [`$v = ${t}$`])],
    ['the givens', (a, t) => (a.givens = [`Use ${t}.`])],
    ['a figure', (a, t) => ((a.figures![0]!.spec as PlotSpec).ariaLabel += ` The length is ${t}.`)],
    ['a figure', (a, t) => (a.figures = [{ kind: 'table', spec: { head: ['v'], rows: [[t]] } }])],
    ['the hint of part b', (a, t) => (a.parts[1]!.hint = `Type a number like ${t}.`)],
    ['the nudge of part a', (a, t) => (a.parts[0]!.nudge += ` It is ${t} long.`)],
    ['the question of part a', (a, t) => (a.parts[0]!.ask = `Why is it ${t} long?`)],
    ['the note after a wrong answer to part b', (a, t) => (a.parts[1]!.wrongNote = `It is not far from ${t}.`)],
    ['the message for fx_added on part b', (a, t) => (a.parts[1]!.traps[1]!.witness += ` The length is ${t}.`)],
    ['the worked line of part a', (a, t) => a.parts[0]!.reveal.push(`Its length is ${t}.`)],
    ['the figure after part a', (a, t) => ((a.parts[0]!.figureAfter!.spec as PlotSpec).ariaLabel += ` It is ${t} long.`)],
  ])('an answer that can be read in %s', (where, change) => {
    const out = changed(VECTOR, (a) => change(a, part(a, 1, 'exact').answer))
    expect(out.join('\n')).toContain(`can be read in ${where}`)
  })

  it('an answer on a rule card or in the catalog', () => {
    const answer = good(VECTOR)
    const text = (answer.parts[1] as { answer: string }).answer
    const cards = LESSON.cards.map((c) => (c.id === 'fx-reverse' ? { ...c, example: `|v| = ${text}` } : c))
    // fx-reverse is not a part's card: only a slip opens it, and that counts too.
    expect(problemsOf(answer, { ...LESSON, cards }).join()).toMatch(/rule card fx-reverse/)
  })

  it('but not a part’s own worked line, or an earlier part’s answer in a later figure', () => {
    const a = structuredClone(good(VECTOR))
    const own = part(a, 1, 'exact').answer
    a.parts[1]!.reveal.push(`So $|v| = ${own.replace(/√(\d+)/, '\\sqrt{$1}')}$.`)
    a.parts[1]!.figure = { kind: 'table', spec: { caption: 'What you found', head: ['x', 'y'], rows: [part(a, 0, 'point').answer] } }
    expect(problemsOf(a, LESSON)).toEqual([])
  })

  it('a reserved example number', () => {
    const out = changed(VECTOR, (a) => {
      part(a, 1, 'exact').answer = '43'
    })
    expect(out.join()).toMatch(/43 is a reserved example number/)
  })

  it('a rounding two calculators could do two ways, and a slip too near the answer', () => {
    expect(changed(RATE, (a) => Object.assign(part(a, 0, 'decimal'), { value: 31.25, answer: '31.3' })).join()).toMatch(/rounding edge/)
    expect(changed(RATE, (a) => (a.parts[0]!.traps[0]!.value = part(a, 0, 'decimal').value + 0.15)).join()).toMatch(/too near the right answer/)
  })

  it('a card or a mistake that does not exist', () => {
    expect(changed(VECTOR, (a) => (a.parts[0]!.ruleCard = 'fx-lost')).join()).toMatch(/rule card fx-lost is not in this lesson/)
    expect(changed(VECTOR, (a) => (a.parts[0]!.traps[0]!.id = 'fx_lost' as ErrorPatternId)).join()).toMatch(/fx_lost is not a mistake/)
  })

  it('TeX that KaTeX cannot draw', () => {
    expect(changed(VECTOR, (a) => a.parts[1]!.reveal.push('$\\frac{1}{x$')).join()).toMatch(/KaTeX cannot draw/)
  })

  it('a choice with a lost answer or two equal options', () => {
    expect(changed(RATE, (a) => (part(a, 1, 'choice').answer = 'maybe')).join()).toMatch(/not one of the choices/)
    expect(changed(RATE, (a) => (part(a, 1, 'choice').choices[0]!.text = part(a, 1, 'choice').choices[1]!.text)).join()).toMatch(/say the same thing/)
  })

  it('a problem without a slip', () => {
    expect(changed(VECTOR, (a) => a.parts.forEach((p) => (p.traps = []))).join()).toMatch(/no slip on any part/)
  })

  it('parts out of order', () => {
    expect(changed(VECTOR, (a) => a.parts.reverse()).join()).toMatch(/parts are a, b, c/)
  })
})

describe('every kind of part', () => {
  const def = { cards: [{ id: 'fx.first', title: 'The first rule', body: 'Do one thing at a time.' }], mistakes: {} }
  it.each(Object.entries(KINDS))('%s passes when it is sound, and is stopped when its answer is on screen', (_name, { part: p }) => {
    // Another lesson's catalog example may hold any number, so the slip is one without numbers.
    const own = { ...p, traps: p.traps.map((t) => ({ ...t, id: 'geo_magnitude_no_root' as const })) }
    const draft: PartsDraft = { title: 'One part', prompt: 'Find the answer.', parts: [own] }
    expect(problemsOf(assemble(draft, def, 1), def)).toEqual([])
    const word = p.kind === 'exact' && p.answer === 'does not exist'
    const said = p.kind === 'fraction' ? 'K = [NH₃]²/([N₂][H₂]³)' : p.kind === 'multi' ? 'crimson, not green' : p.kind === 'boxes' && p.layout === 'inline' ? '2 H₂ + O₂ → 2 H₂O' : showAnswer(p)
    const told = problemsOf(assemble({ ...draft, prompt: `Find the answer. It is ${said}.` }, def, 1), def)
    // Very short words ("red") and the word answers every seed offers are not hidden.
    if (!word && p.kind !== 'multi') expect(told.join()).toMatch(/can be read in the prompt/)
  })
})

describe('plain English', () => {
  it.each([
    'A ladder is 5 feet long.',
    'An 8-foot ladder and a 5-foot ladder.',
    'an 11-inch side and a 110-inch side',
    'The slope is undefined.',
    'Say “undefined” if there is none.',
    'It is 1 meter long.',
    'Round to 1 decimal place.',
    'It lasts 0.1 seconds.',
    '2, 5, 8, ...',
    'Add −3: $5 + (-3) = 2$.',
    'It costs \\$5.',
    'The point is $A$, 8 units away.',
    'What is $\\lim_{x \\to -3} f(x)$?',
    '$x = 10^{-3}$',
    'Infinity is not a number.',
    'The table reads 1, 2, 3.',
    '$1s^2$ is full.',
    'The labeled sides are 3 meters and 4 meters.',
    'In four hours we pour an organic liquid.',
    'Put the noble gas in square brackets.',
    'Write [Ne] in the brackets.',
  ])('takes “%s”', (text) => {
    expect(englishIssue(text)).toBeNull()
  })

  it.each([
    'It is a 8-foot ladder.',
    'It is an 5-foot ladder.',
    'a $18$-inch side',
    'It is 1 meters long.',
    'The value is undefinedcm.',
    'Here x = undefined.',
    'The value is NaN.',
    'It is [object Object].',
    'It is Infinity long.',
    'Two  spaces.',
    'Half of $x is here.',
    'Now $5 + -3$.',
    'Now $x - -3$.',
    'So $y = 1x + 2$.',
    'It ends here .',
    'It ends here..',
    'The labelled side is x.',
    'It is 3 metres long.',
    'Find the vapour pressure.',
    'The metal is oxidised.',
    'Put the exponent in brackets.',
    '  ',
  ])('refuses “%s”', (text) => {
    expect(englishIssue(text)).not.toBeNull()
  })
})

describe('figures', () => {
  const plot = (items: PlotSpec['items'], more: Partial<PlotSpec> = {}): PlotSpec => ({ x: [-5, 5], y: [-5, 5], ariaLabel: 'A graph.', items, ...more })

  it('inside their windows pass', () => {
    expect(figureIssues({ kind: 'plot', spec: plot([{ kind: 'vector', from: [0, 0], to: [3, 4] }, { kind: 'line', through: [0, 9], slope: 3 }]) })).toEqual([])
  })

  it.each<[string, PlotSpec]>([
    ['leaves the window', plot([{ kind: 'vector', from: [0, 0], to: [6, 4] }])],
    ['leaves the window', plot([{ kind: 'point', at: [0, -5.1] }])],
    ['leaves the window', plot([{ kind: 'curve', pieces: [[[0, 0], [1, 7]]] }])],
    ['not a number', plot([{ kind: 'point', at: [NaN, 0] }])],
    ['misses the window', plot([{ kind: 'line', through: [0, 9], slope: 0 }])],
    ['screen reader', plot([], { ariaLabel: ' ' })],
    ['empty window', plot([], { x: [2, 2] })],
  ])('that a student could not read: %s', (why, spec) => {
    expect(figureIssues({ kind: 'plot', spec }).join()).toContain(why)
  })

  it('takes an axis without numbers, and a drawing the lesson laid out itself', () => {
    const quiet = { label: 'Reaction progress', min: 0, max: 10, step: 0 }
    const energy = { label: 'Energy (kJ)', min: 0, max: 100, step: 20 }
    expect(figureIssues({ kind: 'chart', spec: { kind: 'line', x: quiet, y: energy, series: [{ points: [[0, 20], [5, 80], [10, 40]] }], ariaLabel: 'An energy diagram.' } })).toEqual([])
    const label = (x: number) => ({ text: 'Zn', x, y: 20, size: 12, ink: 'ink' as const, bold: false, role: 'label' as const, box: { l: x - 8, r: x + 8, t: 14, b: 26 } })
    const drawing = (xs: number[]) => ({ width: 340, height: 100, frame: { l: 0, t: 0, r: 340, b: 100 }, shapes: [], labels: xs.map(label), strokes: [], dots: [], tickGaps: [], notes: [] })
    expect(figureIssues({ kind: 'drawing', spec: { drawing: drawing([50, 200]), ariaLabel: 'Two electrodes.' } })).toEqual([])
    expect(figureIssues({ kind: 'drawing', spec: { drawing: drawing([50, 55]), ariaLabel: 'Two electrodes.' } }).join()).toContain('covers')
    expect(figureIssues({ kind: 'drawing', spec: { drawing: drawing([50]), ariaLabel: '' } }).join()).toContain('screen reader')
  })

  it('checks charts and tables against themselves', () => {
    const axis = { label: 'x', min: 0, max: 10, step: 2 }
    expect(figureIssues({ kind: 'chart', spec: { kind: 'dot', axis, values: [3, 12], ariaLabel: 'Dots.' } }).join()).toContain('leaves its axis')
    expect(figureIssues({ kind: 'chart', spec: { kind: 'box', axis, plots: [{ min: 1, q1: 4, median: 3, q3: 5, max: 6 }], ariaLabel: 'A box.' } }).join()).toContain('out of order')
    expect(figureIssues({ kind: 'table', spec: { head: ['x', 'y'], rows: [['1', '2'], ['3']] } }).join()).toContain('headings')
  })
})

describe('a reading', () => {
  const draft = (figure: string, prompt: string): PartsDraft => ({
    title: 'Read a table',
    prompt,
    figures: [{ kind: 'table', spec: { head: ['Temperature', 'Grams'], rows: [['20', figure]] } }],
    parts: [
      {
        id: 'a',
        label: 'Grams',
        kind: 'reading',
        answer: '64',
        value: 64,
        tol: 2,
        hint: 'Read the row.',
        nudge: 'Find the row first.',
        ruleCard: 'fx-rate',
        reveal: ['The row says 64.'],
        wrongNote: 'Check the row again.',
        traps: [{ id: 'fx_no_root' as ErrorPatternId, answer: '32', value: 32, witness: 'You read half of it.' }],
      },
    ],
  })
  it('may stand in the figure, never in the words', () => {
    expect(problemsOf(assemble(draft('64', 'Read the grams.'), LESSON, 1), LESSON)).toEqual([])
    expect(problemsOf(assemble(draft('64', 'Read the 63 grams.'), LESSON, 1), LESSON).join()).toMatch(/can be read in the prompt/)
  })
})

it('an answer that is meant to be printed may stand in the prompt, never in a hint', () => {
  const median: PartsDraft = {
    title: 'The middle value',
    prompt: 'Five friends caught 4, 9, 12, 13 and 21 fish. Find the median.',
    parts: [
      {
        id: 'a',
        label: 'Median',
        kind: 'exact',
        answer: '12',
        hint: 'Type a number.',
        nudge: 'Put the numbers in order and find the middle one.',
        ruleCard: 'fx-rate',
        reveal: ['The third of the five is 12.'],
        wrongNote: 'Count in from both ends.',
        traps: [{ id: 'fx_added' as ErrorPatternId, answer: '13', witness: 'You went one place too far.' }],
      },
    ],
  }
  const checked = (d: PartsDraft) => problemsOf(assemble(d, LESSON, 1), LESSON).join()
  const printed = 'the median is one of the listed values'
  expect(checked(median)).toMatch(/can be read in the prompt/)
  const allowed = { ...median, parts: [{ ...median.parts[0]!, printed }] }
  expect(checked(allowed)).toBe('')
  expect(checked({ ...allowed, parts: [{ ...allowed.parts[0]!, nudge: 'It is 12, the middle one.' }] })).toMatch(/can be read in the nudge/)
})

it('a draw is a function of its random stream alone', () => {
  expect(VECTOR.draw(makeRng(9), 9)).toEqual(VECTOR.draw(makeRng(9), 9))
})

// --- found by review ----------------------------------------------------------------------------------------

describe('the gate also reads', () => {
  const around = (words: { title?: string; instructions?: string }) => problemsOf(good(VECTOR), LESSON, words).join()
  const size = () => part(good(VECTOR), 1, 'exact').answer

  it('the title and the instructions', () => {
    expect(around({ title: 'A vector', instructions: 'Answer one part at a time.' })).toBe('')
    expect(around({ title: `A vector of length ${size()}` })).toMatch(/can be read in the title/)
    expect(around({ instructions: `The length is ${size()}.` })).toMatch(/can be read in the instructions/)
  })

  it('and stops a draw for them', () => {
    const told: PartsTemplate = { ...VECTOR, id: 'fx.told', draw: (rng, seed) => {
      const d = VECTOR.draw(rng, seed)
      return d && { ...d, title: `A vector of length ${(d.parts[1] as { answer: string }).answer}` }
    } }
    const { drawn, refusals } = drawLesson(told, LESSON, 1)
    expect(drawn).toBeNull()
    expect(refusals.some((r) => r.text.includes('the title'))).toBe(true)
  })

  it('the unit, the boxes and the choices of an earlier part, for the later ones only', () => {
    expect(changed(VECTOR, (a) => (a.parts[0]!.unit = size())).join()).toMatch(/part|can be read in the answer box of part a/)
    expect(changed(VECTOR, (a) => (a.parts[1]!.unit = 'cm'))).toEqual([])
    const picked = (texts: string[]) =>
      changed(VECTOR, (a) => {
        a.parts[0] = { ...part(good(RATE), 1, 'choice'), id: 'a', answer: 'p', ruleCard: 'fx-size', reveal: ['Look.'], choices: texts.map((text, i) => ({ id: 'pqr'[i]!, text })) }
      }).join()
    expect(picked(['Shorter than ten', `Exactly ${size()}`])).toMatch(/can be read in the choices of part a/)
    expect(picked(['Shorter than ten', 'Longer than ten'])).toBe('')
  })
})

describe('the two halves of an answer or a slip', () => {
  it('the value rounds to the text', () => {
    expect(changed(RATE, (a) => (part(a, 0, 'decimal').traps[0]!.value = 7.5)).join()).toMatch(/fx_upside_down shows .* but its value is 7.5/)
    const off = structuredClone(good(RATE))
    const p = part(off, 0, 'decimal')
    p.value += 1
    expect(issuesOf(off, LESSON).filter((i) => i.lesson).map((i) => i.text).join()).toMatch(/is not its value/)
  })

  it('a text with zeros that only hold a place is no fault', () => {
    expect(changed(RATE, (a) => Object.assign(part(a, 0, 'decimal'), { places: undefined, figs: 2, value: 873.2, answer: '870', traps: [{ id: 'fx_upside_down', answer: '120', value: 118.4, witness: 'You did that.' }] })).filter((t) => /value/.test(t))).toEqual([])
  })
})

it('a stored answer that is not in the form its own part asks for is the lesson’s fault', () => {
  const formOf = (form: 'expanded' | 'factored' | 'simplified', answer: string) => {
    const a = structuredClone(good(QUADRATIC))
    Object.assign(part(a, 0, 'expression'), { form, answer, traps: [] })
    return issuesOf(a, LESSON).filter((i) => i.lesson).map((i) => i.text).join()
  }
  expect(formOf('simplified', '(2x + 6)/(2x - 4)')).toMatch(/not in the form asked for/)
  expect(formOf('simplified', '(x^2 - 1)/(x - 1)')).toMatch(/not in the form asked for/)
  expect(formOf('simplified', '(x + 3)/(x - 2)')).toBe('')
  expect(formOf('simplified', '(1 - cos(x))/sin(x)')).toBe('')
  expect(formOf('factored', '(2x + 4)(x - 1)')).toMatch(/not in the form asked for/)
  expect(formOf('factored', '2(x + 2)(x - 1)')).toBe('')
  expect(formOf('expanded', '3(x + 2)')).toMatch(/not in the form asked for/)
})
