// @vitest-environment jsdom
/** Right answers typed her way, outside the lessons: typed SAT questions, "Check my own problem", the grapher, Study tests. */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { installFakeCanvas, type FakeCanvas } from '@/components/grapher/canvasTesting'
import { resetGraphStoreForTests } from '@/components/grapher/graphStore'
import { buildOwnProblem, partsText } from '@/content/own'
import { setSatGateForTests } from '@/content/sat/gate'
import { loadSatItems, resolveSatItem, satPool } from '@/content/sat/registry'
import { satSkillIds } from '@/content/sat/skills'
import { checkEntry, exactDecimal, gradeTyped, readEntry } from '@/content/sat/typed'
import type { SatSkillId, SatTypedItem } from '@/content/sat/types'
import { buildModel } from '@/grapher/model'
import { clearRun, newRun, saveNewRun } from '@/session/sat/run'
import { resetStoreForTests, useStore } from '@/store'
import { starterDecks } from '@/study/starterDecks'
import { GrapherPage } from '../Grapher'
import { OwnBuilderPage } from '../OwnBuilder'
import SatRunPage from '../sat/SatRun'
import { StudyTestPage } from '../StudyTest'

let canvas: FakeCanvas
beforeAll(() => loadSatItems({ drafts: true }), 120_000)
beforeEach(() => {
  localStorage.clear()
  clearRun()
  resetStoreForTests()
  resetGraphStoreForTests()
  setSatGateForTests(true)
  canvas = installFakeCanvas()
  window.scrollTo = () => {}
})
afterEach(() => {
  cleanup()
  setSatGateForTests(null)
  canvas.restore()
})

const open = (at: string, path: string, page: React.ReactNode) =>
  render(
    <MemoryRouter initialEntries={[at]}>
      <Routes>
        <Route path={path} element={page} />
      </Routes>
    </MemoryRouter>,
  )
const settle = (ms = 25) => act(() => new Promise((r) => setTimeout(r, ms)))

// ---- (a) SAT questions with a typed answer ----------------------------------------------------------------------

function satItem(skill: SatSkillId, id: string, seed: number): SatTypedItem {
  const s = satPool(skill).find((x) => x.id === id)
  if (s?.kind !== 'template') throw new Error(`no ${id}`)
  return resolveSatItem(s.ref(seed, s.levels[0]!, 'typed', 'practice')) as SatTypedItem
}
const typedTypes = () => satSkillIds().flatMap((skill) => satPool(skill).filter((s) => s.kind === 'template' && s.formats.includes('typed')).map((s) => [skill, s.id] as const))

/** What is in the box after these keys, one at a time. */
const keyed = (raw: string) => [...raw].reduce((box, c) => checkEntry(box + c).text, '')

function satForms(accept: string): { right: string[]; wrong: string[] } {
  const v = readEntry(accept)!
  const minus = v.n < 0 ? '-' : ''
  const n = Math.abs(v.n)
  const right = [accept, ` ${accept} `, accept.replace('-', '−'), accept.replace('-', '–'), `x = ${accept}`, `$${accept}`, `${accept} cm²`, `${accept}%`, `${accept}°`, `+${accept}`]
  if (v.d === 1) right.push(`${accept}.`, minus + String(n).replace(/\B(?=(\d{3})+$)/g, ','))
  else {
    const decimal = exactDecimal(v) ?? (v.n / v.d).toFixed(9)
    right.push(decimal, decimal.replace(/^(-?)0\./, '$1.'))
    if (n * 2 < 100 && v.d * 2 < 100) right.push(`${minus}(${n}/${v.d})`, `${minus}${n} / ${v.d}`, `${minus}${2 * n}/${2 * v.d}`)
  }
  const wrong = [`${v.n + v.d}/${v.d}`, `${2 * v.n + v.d}/${2 * v.d}`, '?', 'none', '-', '1/0', '99999999999999999999']
  if (v.n) wrong.push(minus ? accept.slice(1) : `-${accept}`)
  return { right, wrong }
}

/** Types into the box of the question on the screen, key by key, and finishes with Enter. */
function answerSat(item: SatTypedItem, raw: string) {
  const slot = { ref: item.ref, sig: item.sig, skill: item.skill, level: item.level, answer: null, struck: [], marked: false, secs: 0 }
  const module = { section: 'math' as const, stage: 0 as const, limitSecs: null, usedSecs: 0, done: false, filled: 0, slots: [slot] }
  clearRun()
  saveNewRun(newRun('quick', { modules: [module], seenBefore: 0 }, { seed: 1, now: Date.now() }))
  open('/sat/run', '/sat/run', <SatRunPage />)
  const box = screen.getByRole<HTMLInputElement>('textbox', { name: 'Your answer' })
  for (const c of raw) fireEvent.change(box, { target: { value: box.value + c } })
  fireEvent.submit(box.closest('form')!)
  return document.querySelector('[data-sat-explain]')?.getAttribute('data-sat-explain') ?? `not counted: ${document.querySelector('[data-sat-actions]')!.textContent}`
}

describe('SAT questions with a typed answer', () => {
  it('every type takes its right answer in each form that fits the box, and no wrong one', () => {
    const bad: string[] = []
    expect(typedTypes().length).toBeGreaterThan(70)
    for (const [skill, id] of typedTypes()) {
      for (const seed of [2, 5]) {
        const item = satItem(skill, id, seed)
        const { right, wrong } = satForms(item.accept[0]!)
        for (const raw of right) if (gradeTyped(keyed(raw), item).verdict !== 'right') bad.push(`${id} ${seed}: ${raw} is ${item.accept[0]}`)
        for (const raw of wrong) if (gradeTyped(keyed(raw), item).verdict === 'right') bad.push(`${id} ${seed}: ${raw} taken for ${item.accept[0]}`)
      }
    }
    expect(bad).toEqual([])
  })

  it.each([
    ['7/4', '1.75', 'right'],
    ['7/4', '7 / 4', 'right'],
    ['7/4', '4/7', 'wrong'],
    ['7/4', '-7/4', 'wrong'],
    ['7/4', '1.75.', 'right'],
    ['7/4', '1.7.5', 'not counted: That is not a number yet. Try something like 12, 3.5 or 7/2.MarkCheck'],
    ['7/4', '?', 'not counted: Type an answer first. A guess costs nothing.MarkCheck'],
  ])('on the screen, %s typed %s: %s', (accept, raw, verdict) => {
    const item = satItem('alg.linear-eq-2v', 'st.l2-slope', 2)
    expect(item.accept).toEqual([accept])
    expect(answerSat(item, raw)).toBe(verdict)
  })

  // The digits on the two sides of a refused character never join (13/4): Check says what to type.
  it.each([
    ['1 3/4', /^not counted: Write 1 3\/4 as 7\/4 or 1\.75\./],
    ['1¾', /^not counted: Write 1 3\/4 as 7\/4 or 1\.75\./],
    ['2√3', /^not counted: One number only/],
    ['1,75', /^not counted: No comma here/],
    ['1,750', /^wrong$/],
    ['7÷4', /^right$/],
    ['7/4.', /^right$/],
    ['4÷7', /^wrong$/],
    ['13/4', /^wrong$/],
  ])('sat-digits-joined: 7/4 typed %s', (raw, verdict) => {
    expect(answerSat(satItem('alg.linear-eq-2v', 'st.l2-slope', 2), raw)).toMatch(verdict)
  })

  it.each<[string, string, string, string]>([
    // accept, typed, in the box, verdict: a comma is a thousands comma only where one can stand
    ['1/8', '0,125', '0,125', 'invalid'],
    ['1/8', '-0,125', '-0,125', 'invalid'],
    ['1/8', '.125', '.125', 'right'],
    ['1125', '1,125', '1125', 'right'],
    ['1125', '01,125', '01 125', 'invalid'],
    ['242/5', '48.4.', '48.4.', 'right'],
    ['242/5', '48.5.', '48.5.', 'wrong'],
    ['242/5', '4.8.4', '4.8.4', 'invalid'],
    ['242/5', '48.4..', '48.4.', 'right'],
  ])('%s typed %s: the box holds %s, %s', (accept, raw, held, verdict) => {
    expect(keyed(raw)).toBe(held)
    expect(gradeTyped(keyed(raw), { accept: [accept], traps: [] }).verdict).toBe(verdict)
  })

  it('a pasted mixed number is not cut to its whole part', () => {
    expect(checkEntry('1 3/4').text).toBe('1 3/4')
    expect(gradeTyped('1 3/4', { accept: ['1'], traps: [] }).verdict).toBe('invalid')
  })
})

// ---- (b) her own problem ----------------------------------------------------------------------------------------

type Row = [module: string, kind: string, text: string, last?: string]
const own = (module: string, kind: string, text: string) => {
  const r = buildOwnProblem(module, kind, text)
  return r.ok ? `OK ${r.instance.canonical.at(-1)?.text ?? (r.instance.answer as { vertexForm?: string }).vertexForm}` : partsText(r.reason.parts)
}

/** The builder on the screen: the note under the box, then what "Check it" says. */
async function ownScreen(module: string, text: string, kind?: string) {
  open(`/own/${module}`, '/own/:moduleId', <OwnBuilderPage />)
  if (kind) fireEvent.click(screen.getByRole('radio', { name: kind }))
  const box = screen.getByRole<HTMLInputElement>('textbox', { name: 'Your problem' })
  fireEvent.change(box, { target: { value: text } })
  await settle(110) // the note under the box waits 70 ms
  const note = document.getElementById(`${box.id}-error`)?.textContent ?? ''
  fireEvent.submit(box.closest('form')!)
  const verdict = document.querySelector('[data-own-verdict]')!
  return { note, ok: verdict.getAttribute('data-own-verdict') === 'ok', says: verdict.textContent ?? '' }
}

describe('her own problem', () => {
  it.each<Row>([
    ['inequalities', 'solve', '−13X − 20 ≥ −3(2X − 5)', 'x <= -5'],
    ['inequalities', 'solve', '1/2 x + 3 < 5', 'x < 4'],
    ['inequalities', 'solve', '-3<2x+1≤7', '-2 < x <= 3'],
    ['inequalities', 'solve', '2x > 4 or 3x < -9', 'x > 2 or x < -3'],
    ['inverses', 'inverse', 'F(x)=∛(5x-2)+4', 'y = ((x - 4)^3 + 2)/5'],
    ['inverses', 'inverse', 'Y = .5x − 4', 'y = 2(x + 4)'],
    ['inverses', 'inverse', '6 ÷ (x + 1)', 'y = 6/x - 1'],
    ['expLogEquations', 'solve', 'Log x + log(x - 3) = 1', 'x = 5'],
    ['expLogEquations', 'solve', 'lnx = 2', 'x = e^2'],
    ['expLogEquations', 'solve', '2×3^x = 18', 'x = 2'],
    ['expLogEquations', 'solve', 'log2(x) + log_2(x - 2) = 3', 'x = 4'],
    ['logProperties', 'expand', 'Log (x^2 · y/n)', '2log(x) + log(y) - log(n)'],
    ['logProperties', 'condense', '2 log x + logy − log(n)', 'log(x^2y/n)'],
    ['quadratics', 'form', 'f(x) = 2X^2 − 12x + 13', '2(x - 3)^2 - 5'],
    ['quadratics', 'form', '5 + 6x + x^2.', '(x + 3)^2 - 4'],
    ['diffQuotient', 'dq', 'y = 3x^2 – 2x + 1', '6x + 3h - 2'],
  ])('%s %s reads %s', (module, kind, text, last) => expect(own(module, kind, text)).toBe(`OK ${last}`))

  it.each<Row>([
    ['inequalities', 'solve', '', 'Type your problem'],
    ['inequalities', 'solve', '?', 'can’t read: ?'],
    ['inequalities', 'solve', '2x + 3 = 7', 'This is an equation'],
    ['inequalities', 'solve', '12345678901234567890 > x', 'bigger than I can check'],
    ['inverses', 'inverse', 'g(x) = 2x + 3', 'type it as'],
    ['expLogEquations', 'solve', '2^t = 8', 'in place of'],
    ['logProperties', 'condense', 'log(x) + ln(y)', 'the same base'],
    ['quadratics', 'form', 'x^2 + 6x + 5 = 0', 'type the quadratic itself'],
    ['diffQuotient', 'dq', 'f(x) = 1/2 x^2', 'whole numbers in front'],
  ])('%s %s says why not: %s', (module, kind, text, why) => expect(own(module, kind, text)).toContain(why))

  it.each([
    ['quadratics', '2x² - 12x + 13'],
    ['logProperties', 'log₂(8x)'],
    ['inequalities', '½x + 3 < 5'],
    ['expLogEquations', '2ˣ = 8'],
  ])('own-raised-digits: %s takes %s, or says what to type for it', async (module, text) => {
    const r = await ownScreen(module, text)
    expect(r.ok || /\^|_|\//.test(r.says), r.says).toBe(true)
  })

  it.each([['1 1/2 x > 3', '11/2'], ['1. 2x + 3 > 7', '1.2x']])('digits-joined: %s is not taken for a problem with %s', async (text, other) => {
    const r = await ownScreen('inequalities', text)
    expect(r.ok && r.says.includes(other.replace('11/2', '\\frac{11}{2}')), r.says).toBe(false)
  })

  it.each([['quadratics', 'f(x) = 2x^2 - 12x + 13'], ['diffQuotient', 'f(x) = 3x^2 - 2x + 1']])('own-note-y: %s has no complaint about %s', async (module, text) => {
    const r = await ownScreen(module, text)
    expect(r.ok).toBe(true)
    expect(r.note).toBe('')
  })

  it.each(['2x > 4 OR 3x < -9', '2x > 4, 3x < 9', '2x > 4; 3x < 9'])('own-joiner: %s is read, or she is told to write “and” or “or”', async (text) => {
    const r = await ownScreen('inequalities', text)
    expect(r.ok || /“and”|“or”/.test(r.says), r.says).toBe(true)
  })

  it.each(['2x + 3 => 7', '2x + 3 =< 7'])('sign-turned-round: %s is read, or she is told how to write the sign', async (text) => {
    const r = await ownScreen('inequalities', text)
    expect(r.ok || />=|<=|≥|≤/.test(r.says), r.says).toBe(true)
  })

  it('thousands-comma: 1,000 is read, or she is told to leave the comma out', async () => {
    const r = await ownScreen('expLogEquations', '1,000(1.05)^x = 2,000')
    expect(r.ok || /comma/.test(r.says + r.note), r.says + r.note).toBe(true)
  })

  it.each([['inequalities', '3(x+2 >= 2x'], ['expLogEquations', '2^(x+1 = 8']])('own-open-parenthesis: %s, %s: the parenthesis is what is missing', async (module, text) => {
    expect((await ownScreen(module, text)).says).toMatch(/parenthesis/)
  })

  it('own-root-example: the example for √x has the parentheses it asks for', async () => {
    const r = await ownScreen('inverses', 'f(x) = √x + 3')
    expect(r.ok || /sqrt\(|√\(|square root/.test(r.says), r.says).toBe(true)
  })

  it.each(['e^2x = 5', '2^3x = 16', 'e^2x - 3e^x + 2 = 0'])('own-exponent-parentheses: %s: she is told to put the exponent in parentheses', async (text) => {
    expect((await ownScreen('expLogEquations', text)).says).toMatch(/parenthes/)
  })

  it.each(['log2 x = 3', 'log 2 x = 3'])('own-log-base-space: %s: the note says how to type log base 2, not only log(2x)', async (text) => {
    const r = await ownScreen('expLogEquations', text)
    expect(r.note).toContain('For log base 2 type log_2(x)')
    expect(r.says).toContain('For log base 2 type log_2(x)')
  })

  it.each(['2(log(x) + log(y))', '2(log x + log y) - 3 log n', 'log(x)/2 + log(y)'])('own-condense-factor: %s condenses, or the reason is the true one', async (text) => {
    expect((await ownScreen('logProperties', text, 'Condense to one logarithm')).says).not.toMatch(/they need the same base/)
  })
})

// ---- (c) the grapher --------------------------------------------------------------------------------------------

/** Row 1 as she sees it: its error, the letters that got a slider, and whether the curve is this function. */
async function graph(text: string, f?: (x: number) => number) {
  open('/graph', '/graph', <GrapherPage />)
  fireEvent.change(screen.getByLabelText('Row 1'), { target: { value: text } })
  await settle()
  const error = document.querySelector('[data-row-error]')?.textContent ?? ''
  const sliders = [...document.querySelectorAll('[data-slider]')].map((e) => e.getAttribute('data-slider')).join('')
  return { error, sliders, value: document.querySelector('[data-row-value]')?.textContent ?? '', same: f !== undefined && !error && draws(text, f) }
}
function draws(text: string, f: (x: number) => number): boolean {
  const model = buildModel([{ id: 'r', text }])
  model.setMode('rad')
  const c = model.rows[0]!.error ? null : model.curve(0)
  return c !== null && [2.3, 0.4, -1.5].every((x) => {
    const got = c.allow && !c.allow(x) ? NaN : c.f(x)
    const want = f(x)
    return Number.isNaN(want) ? !Number.isFinite(got) : Math.abs(got - want) < 1e-9
  })
}

describe('the grapher', () => {
  it.each<[string, (x: number) => number]>([
    ['Y = 2X + 1.', (x) => 2 * x + 1],
    ['y=1/2x − 3', (x) => x / 2 - 3],
    ['f(x)=x²-4', (x) => x * x - 4],
    ['2x + 3y = 6', (x) => 2 - (2 * x) / 3],
    ['y = −|x – 2| + 1', (x) => 1 - Math.abs(x - 2)],
    ['y = 2√(x+3)', (x) => 2 * Math.sqrt(x + 3)],
    ['y = 3 Sin(2x - π) + 1', (x) => 3 * Math.sin(2 * x - Math.PI) + 1],
    ['y = 3·2^x', (x) => 3 * 2 ** x],
    ['y = Ln x', (x) => (x > 0 ? Math.log(x) : NaN)],
    ['y = log_2 x', (x) => (x > 0 ? Math.log2(x) : NaN)],
    ['y = 3 ÷ (x - 2)', (x) => 3 / (x - 2)],
    ['y = x^2 {0≤x<2}', (x) => (x >= 0 && x < 2 ? x * x : NaN)],
  ])('draws %s', (text, f) => expect(draws(text, f)).toBe(true))

  it.each([
    ['y = ', /right side is empty/],
    // One letter after the root is under it; more than that is not clear.
    ['y = sqrt 2x', /sqrt needs parentheses/],
    ['y = √2x', /√ needs parentheses/],
    ['y = √x(x + 1)', /√ needs parentheses/],
    ['x^2 + y^2 = 25', /Solve for y first/],
    ['h(t) = -16t^2 + 64t', /Write h in x/],
    // The sign itself is named now: more than "an operator has nothing next to it".
    ['y = ?', /do not understand: \?/],
  ])('says why not: %s', async (text, why) => expect((await graph(text)).error).toMatch(why))

  it.each<[string, (x: number) => number]>([
    ['y = sec(x)', (x) => 1 / Math.cos(x)],
    ['y = cot(x)', (x) => 1 / Math.tan(x)],
    ['y = arctan(x)', Math.atan],
  ])('graph-function-as-letters: %s is that function, or an error, never a line with sliders', async (text, f) => {
    const r = await graph(text, f)
    expect(r.same || r.error !== '', `sliders ${r.sliders}`).toBe(true)
  })

  it.each<[string, (x: number) => number]>([
    ['y = sin²(x)', (x) => Math.sin(x) ** 2],
    ['y = tan^-1(x)', Math.atan],
  ])('graph-trig-power: %s is drawn, or the message is not the one about missing parentheses', async (text, f) => {
    const r = await graph(text, f)
    expect(r.same || !/needs parentheses/.test(r.error), r.error).toBe(true)
  })

  it.each<[string, (x: number) => number]>([
    ['y = x⁴', (x) => x ** 4],
    ['y = ½x + 3', (x) => x / 2 + 3],
    ['y = 2ˣ', (x) => 2 ** x],
    ['y = log₂(x)', (x) => (x > 0 ? Math.log2(x) : NaN)],
    ['y = sin(30°)', () => 0.5],
  ])('graph-raised-digits: %s is drawn, or she is told what cannot be read', async (text, f) => {
    const r = await graph(text, f)
    expect(r.same || !/Could not read that side|log needs an input/.test(r.error), r.error).toBe(true)
  })

  it.each<[string, (x: number) => number]>([
    ['y = ||x| - 1|', (x) => Math.abs(Math.abs(x) - 1)],
    ['y = |2|x| - 3|', (x) => Math.abs(2 * Math.abs(x) - 3)],
  ])('graph-bars-in-bars: %s', async (text, f) => {
    const r = await graph(text, f)
    expect(r.same, r.error).toBe(true)
  })

  it.each<[string, (x: number) => number]>([
    ['y = x + 1 {x < 0 or x > 1}', (x) => (x < 0 || x > 1 ? x + 1 : NaN)],
    ['y = x + 1 {x > 0 and x < 2}', (x) => (x > 0 && x < 2 ? x + 1 : NaN)],
  ])('graph-or-restriction: %s', async (text, f) => {
    const r = await graph(text, f)
    expect(r.same, r.error).toBe(true)
  })

  it.each(['(2,3) (4,5)', 'A(2,3)', '(2,3); (4,5)'])('graph-points: %s: no parenthesis is missing', async (text) => {
    expect((await graph(text)).error).not.toMatch(/closing \) is missing/)
  })

  it.each<[string, (x: number) => number]>([
    ['y = 2[x+1]', (x) => 2 * (x + 1)],
    ['y = 3sin[2(x - π/4)]', (x) => 3 * Math.sin(2 * (x - Math.PI / 4))],
  ])('graph-square-brackets: %s is drawn, or she is told to use ( )', async (text, f) => {
    const r = await graph(text, f)
    expect(r.same || /bracket/.test(r.error), r.error).toBe(true)
  })

  it('graph-plus-minus: y = ±sqrt(25 - x^2) is sent to two rows', async () => {
    expect((await graph('y = ±sqrt(25 - x^2)')).error).toMatch(/two rows|own row/)
  })

  it('digits-joined: y = 1 1/2 x is not drawn as 11/2 x, and 1 1/2 + 1 is not 6.5', async () => {
    const r = await graph('y = 1 1/2 x', (x) => 1.5 * x)
    expect(r.same || r.error !== '').toBe(true)
    cleanup()
    expect((await graph('1 1/2 + 1')).value).not.toContain('6.5')
  })

  it('sign-turned-round: y => 2x + 1 is read, or she is told how to write the sign', async () => {
    const { error } = await graph('y => 2x + 1')
    expect(error === '' || />=|≥/.test(error), error).toBe(true)
  })

  it('thousands-comma: y = 1,000(1.05)^x', async () => {
    const r = await graph('y = 1,000(1.05)^x', (x) => 1000 * 1.05 ** x)
    expect(r.same || /comma/.test(r.error), r.error).toBe(true)
  })

  it('double-star: y = x**2 is x^2, or she is told to write ^', async () => {
    const r = await graph('y = x**2', (x) => x * x)
    expect(r.same || /\^/.test(r.error), r.error).toBe(true)
  })
})

// ---- (d) the written test of a Study set -----------------------------------------------------------------------

/** A test of one card (the definition is asked for), answered on the screen. */
function answerStudy(definition: string, given: string) {
  const made = useStore.getState().createStudySet({ title: 'Forms', cards: [{ term: `The question about ${definition}`, definition }], now: 1 })
  if (!made.ok) throw new Error(made.error)
  open(`/study/${made.set.id}/test`, '/study/:setId/test', <StudyTestPage />)
  fireEvent.change(screen.getByRole('textbox'), { target: { value: given } })
  fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
  return document.querySelector('[data-row]')!.getAttribute('data-row')
}

describe('a Study test', () => {
  it.each([
    ['1/2', ' 1/2. ', 'right'],
    ['√2/2', '√2/2', 'right'],
    ['undefined', 'Undefined', 'right'],
    ['Na', 'na', 'right'],
    ['Hund’s rule', 'hunds rule', 'right'],
    ['1/2', '-1/2', 'wrong'],
    ['1/2', '2', 'wrong'],
    ['π/4', 'π/3', 'wrong'],
    ['NH₄⁺', '', 'wrong'],
    ['NH₄⁺', '99999999999999999999', 'wrong'],
  ])('%s typed %s: %s', (wants, given, verdict) => expect(answerStudy(wants, given)).toBe(verdict))

  const inDeck = (text: string) => expect(starterDecks().some((d) => d.cards.some((c) => c.term === text || c.definition === text)), `${text} is on a card`).toBe(true)

  it.each([['√2/2', 'sqrt(2)/2'], ['π/4', 'pi/4'], ['NH₄⁺', 'NH4+'], ['SO₄²⁻', 'SO4^2-'], ['x⁰', 'x^0'], ['SO₄²⁻', 'SO42-'], ['3π/2', '3pi/2']])('study-symbols: %s typed on a keyboard, %s', (wants, given) => {
    inDeck(wants)
    expect(answerStudy(wants, given)).toBe('right')
  })

  it.each([['1/2', '1 / 2'], ['-1', '−1'], ['3π/2', '3π / 2'], ['c = λν', 'c=λν']])('study-spacing: %s typed %s (the page says spacing does not count)', (wants, given) => {
    inDeck(wants)
    expect(answerStudy(wants, given)).toBe('right')
  })

  it('study-side-note: logₐ(xy) is right for “logₐ(xy) - product rule”', () => {
    inDeck('logₐ(xy) - product rule')
    expect(answerStudy('logₐ(xy) - product rule', 'logₐ(xy)')).toBe('right')
  })

  it.each([['NH₄⁺', 'NH4-'], ['SO₄²⁻', 'SO3^2-'], ['√2/2', 'sqrt(3)/2'], ['1/2', '12'], ['x⁰', 'x0'], ['logₐ(xy) - product rule', 'product rule']])('near miss: %s is not %s', (wants, given) => {
    expect(answerStudy(wants, given)).toBe('wrong')
  })

  it.each([['Alternate interior angles theorem', 'alternate intereor angles theorem'], ['Nitrate', 'nitratte']])('%s takes the slip %s', (wants, given) => {
    expect(answerStudy(wants, given)).toBe('right')
  })

  it.each([['Alternate interior angles theorem', 'alternate exterior angles theorem'], ['Nitrate', 'nitrite'], ['Sulfite', 'sulfate'], ['Sulfate', 'sulfide'], ['Chlorate', 'chlorite'], ['Ammonium', 'ammonia'], ['Complementary angles', 'supplementary angles']])('study-other-word: %s is not %s', (wants, given) => {
    expect(answerStudy(wants, given)).toBe('wrong')
  })
})
