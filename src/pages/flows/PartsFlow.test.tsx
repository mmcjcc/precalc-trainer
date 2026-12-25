// @vitest-environment jsdom
/**
 * The parts-kit screen, with hand-written problems (parts/testLesson.ts): every kind of answer entered the way she would,
 * right, wrong with a named slip, and unreadable; three parts in a row with their figure; hints; a reload; the keyboard.
 */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readMath } from '@/components/powers'
import { generateProblem } from '@/content'
import type { Part } from '@/content/parts/types'
import { ERROR_PATTERNS } from '@/engine'
import { mathWords } from '@/shared/mathText'
import { resetStoreForTests, useStore } from '@/store'
import { problemPath } from '@/problem/url'
import ProblemPage from '../Problem'
import { splitMeasured } from './parts/entries'
import { PowerFraction } from './parts/PartInput'
import { KINDS, registerTestLesson, TEST_MODULE, threeParts } from './parts/testLesson'
import { box, check, enter, radio, type } from './parts/testScreen'

registerTestLesson()

const NOT_AN_ATTEMPT = 'This doesn’t count as an attempt'

function open(templateId: string, seed = 1) {
  return render(
    <MemoryRouter initialEntries={[problemPath(TEST_MODULE, templateId, seed)]}>
      <Routes>
        <Route path="/p/:moduleId/:templateId/:seed" element={<ProblemPage />} />
        <Route path="/" element={<p>home page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

const finals = () => useStore.getState().events.flatMap((e) => (e.t === 'final_answer' ? [e] : []))
const doneEvents = () => useStore.getState().events.flatMap((e) => (e.t === 'problem_done' ? [e] : []))

beforeEach(() => {
  resetStoreForTests()
})

describe.each(Object.entries(KINDS))('a part of kind %s', (name, fixture) => {
  const { part } = fixture

  it('takes the right answer and finishes', () => {
    open(`fx.${name}`)
    enter(part, fixture.right)
    check('Answer')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(finals()).toHaveLength(1)
    expect(finals()[0]).toMatchObject({ correct: true, via: 'text' })
    expect(doneEvents()).toHaveLength(1)
    expect(doneEvents()[0]).toMatchObject({ finalCorrect: true })
    expect(screen.getByRole('heading', { name: 'The answer, worked out' })).toBeTruthy()
    // Her answer stays on the page.
    expect(document.querySelector('[data-part-entry="a"]')!.textContent!.trim()).not.toBe('')
  })

  if (fixture.slip) {
    it('names the slip, records it once, and does not say the answer', () => {
      open(`fx.${name}`)
      enter(part, fixture.slip!)
      check('Answer')
      const alert = screen.getByRole('alert')
      expect(alert.textContent).toContain(readMath(ERROR_PATTERNS.no_sign_flip.title))
      expect(alert.textContent).toContain('You kept the sign where it had to change.')
      expect(finals()).toHaveLength(1)
      expect(finals()[0]).toMatchObject({ correct: false, pattern: 'no_sign_flip' })
      // The same answer checked again is the same attempt.
      check('Answer')
      expect(finals()).toHaveLength(1)
      expect(doneEvents()).toHaveLength(0)
      // And she can go on to put it right.
      enter(part, fixture.right)
      check('Answer')
      expect(finals().at(-1)).toMatchObject({ correct: true })
      expect(doneEvents()[0]).toMatchObject({ finalCorrect: false })
    })
  }

  if (fixture.unreadable) {
    it('does not count an entry it cannot read', () => {
      open(`fx.${name}`)
      enter(part, fixture.unreadable!)
      check('Answer')
      const alert = screen.getByRole('alert')
      expect(alert.textContent).toContain(NOT_AN_ATTEMPT)
      expect(alert.textContent!.length).toBeGreaterThan(NOT_AN_ATTEMPT.length + 10)
      expect(finals()).toHaveLength(0)
      // Focus goes back into the part.
      expect(document.querySelector('[data-part="a"]')!.contains(document.activeElement)).toBe(true)
    })
  }

  it('keeps what she entered across a reload', () => {
    open(`fx.${name}`)
    enter(part, fixture.right)
    const before = useStore.getState().attempt?.final?.polyEntries
    expect(before).toMatchObject(Object.fromEntries(Object.entries(fixture.right).filter(([, v]) => v !== '')))
    cleanup()
    open(`fx.${name}`)
    expect(useStore.getState().attempt?.final?.polyEntries).toEqual(before)
    check('Answer')
    expect(finals()).toHaveLength(1)
    expect(finals()[0]).toMatchObject({ correct: true })
  })

  it('gives every control a name and a hint', () => {
    open(`fx.${name}`)
    const card = document.querySelector<HTMLElement>('[data-part="a"]')!
    const controls = [...card.querySelectorAll<HTMLElement>('input, button')]
    expect(controls.length).toBeGreaterThan(1)
    for (const el of controls) {
      const label = el.getAttribute('aria-label') ?? (el as HTMLInputElement).labels?.[0]?.textContent ?? el.textContent
      expect(label?.trim(), el.outerHTML.slice(0, 120)).toBeTruthy()
      // A radio button's own target is the label around it.
      if (el.tagName === 'BUTTON') expect(el.className, label!).toMatch(/min-h-1[12]|h-11/)
    }
    expect(card.textContent).toContain(part.hint)
  })
})

describe('the controls of each kind', () => {
  it('puts a word answer in the box, and takes it out again', () => {
    open('fx.exact')
    const word = screen.getByRole('button', { name: 'does not exist' })
    fireEvent.click(word)
    expect(box('Answer').value).toBe('does not exist')
    expect(word.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(word)
    expect(box('Answer').value).toBe('')
    expect(screen.getByRole('button', { name: 'infinity' })).toBeTruthy()
  })

  it('offers symbol keys that suit the kind', () => {
    const keysOf = (kind: string) => {
      open(`fx.${kind}`)
      const strip = screen.queryByRole('toolbar', { name: 'Math symbols' })
      const names = strip ? within(strip).getAllByRole('button').map((b) => b.getAttribute('aria-label')) : []
      cleanup()
      resetStoreForTests()
      return names
    }
    expect(keysOf('exact')).toEqual(['square root', 'pi'])
    expect(keysOf('decimal')).toEqual([])
    expect(keysOf('reading')).toEqual([])
    expect(keysOf('coefficients')).toEqual([])
    expect(keysOf('point')).toEqual(expect.arrayContaining(['i', 'j', 'vector brackets', 'comma']))
    expect(keysOf('expression')).toEqual(expect.arrayContaining(['x', 'power']))
    expect(keysOf('expression')).not.toContain('sine')
    expect(keysOf('equation')).toEqual(expect.arrayContaining(['x', 'y', 'equals']))
    expect(keysOf('interval')).toEqual(expect.arrayContaining(['infinity', 'union']))
  })

  it('types a symbol where the caret is, in one box and in the box of a matrix she was last in', () => {
    open('fx.exact')
    type(box('Answer'), '3')
    box('Answer').setSelectionRange(1, 1)
    fireEvent.click(screen.getByRole('button', { name: 'square root' }))
    expect(box('Answer').value).toBe('3sqrt()')
    cleanup()
    resetStoreForTests()
    open('fx.matrix')
    fireEvent.focus(box('Answer: row 2, column 1'))
    fireEvent.click(screen.getByRole('button', { name: 'pi' }))
    expect(box('Answer: row 2, column 1').value).toBe('pi')
    expect(box('Answer: row 1, column 1').value).toBe('')
  })

  it('moves between the rows of a matrix with the arrow keys', () => {
    open('fx.matrix')
    const from = box('Answer: row 1, column 2')
    act(() => from.focus())
    fireEvent.keyDown(from, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(box('Answer: row 2, column 2'))
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(box('Answer: row 2, column 2'))
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' })
    expect(document.activeElement).toBe(from)
  })

  it('sends focus to the box she left empty', () => {
    open('fx.boxes')
    enter(KINDS.boxes!.part, { 'a.x': '2' })
    check('Answer')
    expect(document.activeElement).toBe(box('Answer: y'))
  })

  it('marks the box it could not read, names it to a screen reader and goes there', () => {
    open('fx.boxes')
    const part = KINDS.boxes!.part as Extract<Part, { kind: 'boxes' }>
    const last = part.boxes.at(-1)!
    enter(part, { ...KINDS.boxes!.right, [`a.${last.id}`]: '3 +* 5' })
    check('Answer')
    const bad = box(`Answer: ${last.label}`)
    expect(bad.getAttribute('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(bad)
    expect(box(`Answer: ${part.boxes[0]!.label}`).getAttribute('aria-invalid')).toBeNull()
  })

  it('goes to the exponent it could not read', () => {
    open('fx.fraction')
    const part = KINDS.fraction!.part as Extract<Part, { kind: 'fraction' }>
    const placed = part.species.filter((s) => /^[tb]/.test(KINDS.fraction!.right[`a.${s.id}`] ?? '')).at(-1)!
    enter(part, KINDS.fraction!.right)
    const exponent = box(`${mathWords(placed.text)}: exponent`)
    type(exponent, 'two')
    check('Answer')
    expect(exponent.getAttribute('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(exponent)
  })

  it('ties the hint and the unreadable mark to the box of a measured number', () => {
    open('fx.measured')
    const el = box('Answer')
    const says = () => el.getAttribute('aria-describedby')!.split(' ').map((id) => document.getElementById(id)?.textContent)
    expect(says()).toContain(KINDS.measured!.part.hint)
    type(el, 'about ten')
    check('Answer')
    expect(el.getAttribute('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(el)
  })

  it('counts the same wrong answer once, also after a reload', () => {
    const { part, slip } = KINDS.exact!
    open('fx.exact')
    enter(part, slip!)
    check('Answer')
    cleanup()
    open('fx.exact')
    check('Answer')
    expect(finals()).toHaveLength(1)
    expect(screen.getByRole('alert').textContent).toContain(readMath(ERROR_PATTERNS.no_sign_flip.title))
    enter(part, { a: '7' })
    check('Answer')
    expect(finals()).toHaveLength(2)
  })

  it('draws the fraction as she builds it, and a blank exponent is a 1', () => {
    open('fx.fraction')
    const drawn = () => document.querySelector('[data-parts-fraction] .sr-only')!.textContent
    expect(drawn()).toBe('nothing placed yet')
    // No exponent box until the species has a place.
    expect(screen.queryByRole('textbox', { name: '[N₂]: exponent' })).toBeNull()
    enter(KINDS.fraction!.part, { 'a.N2': 'b', 'a.NH3': 't2' })
    expect(drawn()).toBe('[NH₃] to the power 2 over [N₂]')
    fireEvent.click(radio('[N₂]: Not in it'))
    expect(drawn()).toBe('[NH₃] to the power 2')
  })

  it('writes the k of a rate law in front of what she has placed', () => {
    const view = (top: { text: string; power: string }[]) => <PowerFraction symbol="rate" view={{ top, bottom: [] }} fraction={false} />
    const { container, rerender } = render(view([]))
    const read = (what: string) => container.querySelector(what)!.textContent
    expect([read('.sr-only'), read('[aria-hidden]')]).toEqual(['nothing placed yet', '…'])
    rerender(view([{ text: '[A]', power: '2' }, { text: '[B]', power: '' }]))
    expect([read('.sr-only'), read('[aria-hidden]')]).toEqual(['k times [A] to the power 2 times [B]', 'k [A]2 [B]'])
  })

  it('takes a card back out of the order, and the later ones move up', () => {
    open('fx.order')
    enter(KINDS.order!.part, { a: 'l,m,s' })
    const middle = screen.getByRole('button', { name: 'middle, number 2' })
    act(() => middle.focus())
    fireEvent.click(middle)
    // The card stays where it is on the page, so the keyboard does not lose its place.
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'middle, not placed' }))
    expect(screen.getByRole('button', { name: 'smallest, number 2' })).toBeTruthy()
    expect(useStore.getState().attempt?.final?.polyEntries).toEqual({ a: 'l,s' })
  })

  it('offers ± beside a measured number only when the part is signed, and splits a stored power of ten', () => {
    open('fx.measured')
    type(box('Answer'), '24')
    fireEvent.click(screen.getByRole('button', { name: 'Flip the sign of the number' }))
    expect(box('Answer').value).toBe('-24')
    expect(splitMeasured('1.51 x 10^24')).toEqual({ coefficient: '1.51', power: '24' })
    expect(splitMeasured('12.40')).toEqual({ coefficient: '12.40', power: '' })
  })

  it('submits with Enter from a box', () => {
    open('fx.boxes')
    enter(KINDS.boxes!.part, KINDS.boxes!.right)
    fireEvent.submit(box('Answer: y').form!)
    expect(doneEvents()).toHaveLength(1)
  })
})

describe('a problem in three parts', () => {
  const a = threeParts(1)
  const [first, second, third] = a.parts as [Part, Part, Part]

  it('poses the problem, and opens one part at a time with focus moving on', () => {
    open('fx.three')
    expect(screen.getByRole('img', { name: 'A vector from the origin, drawing 3.' })).toBeTruthy()
    expect(document.body.textContent).toContain('A tile costs $9.')
    expect(document.querySelectorAll('[data-parts-display]')).toHaveLength(1)
    expect(screen.getByRole('heading', { name: 'Part 1 of 3: Magnitude' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: /Part 2/ })).toBeNull()

    enter(first, { a: '15' })
    check('Magnitude')
    // The first figure gives way to the one the finished part drew.
    expect(screen.queryByRole('img', { name: 'A vector from the origin, drawing 3.' })).toBeNull()
    expect(screen.getByRole('img', { name: 'The vector with its length marked, drawing 3.' })).toBeTruthy()
    expect(document.activeElement).toBe(radio('Up and right'))
    expect(document.querySelector('[data-part="a"]')!.textContent).toContain('Correct.')
    expect(document.querySelector('[data-part-entry="a"]')!.textContent).toBe('15')

    enter(second, { b: 'q1' })
    check('Direction')
    expect(document.activeElement).toBe(box('Unit vector'))
    expect(doneEvents()).toHaveLength(0)
    enter(third, { c: '⟨3/5, 4/5⟩' })
    check('Unit vector')
    expect(doneEvents()).toHaveLength(1)
    // Every part's worked lines, in order, and the graph only now.
    const worked = screen.getByRole('region', { name: 'The answer, worked out' })
    expect(within(worked).getAllByRole('region').map((r) => r.getAttribute('aria-label'))).toEqual(['Magnitude', 'Direction', 'Unit vector'])
    expect(within(worked).getByRole('button', { name: /Graph it/ })).toBeTruthy()
  })

  it('does not say how many parts there are while that would be a hint', () => {
    open('fx.untold')
    expect(screen.getByRole('heading', { name: 'Part 1: Magnitude' })).toBeTruthy()
    const says = () => document.body.textContent!
    expect(says()).toContain('part 1 · Magnitude')
    expect(says()).not.toMatch(/of 3/)
    enter(first, { a: '15' })
    check('Magnitude')
    expect(screen.getByRole('heading', { name: 'Part 2: Direction' })).toBeTruthy()
    expect(says()).not.toMatch(/of 3/)
    enter(second, { b: 'q1' })
    check('Direction')
    expect(screen.getByRole('heading', { name: 'Part 3 of 3: Unit vector' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Part 1 of 3: Magnitude' })).toBeTruthy()
  })

  it('comes back after a reload on the same part, with the finished figure and her answer', () => {
    open('fx.three')
    expect(screen.queryByRole('button', { name: /^Graph it: open/ })).toBeNull()
    enter(first, { a: '15' })
    check('Magnitude')
    cleanup()
    open('fx.three')
    expect(screen.getByRole('heading', { name: 'Part 2 of 3: Direction' })).toBeTruthy()
    expect(screen.getByRole('img', { name: 'The vector with its length marked, drawing 3.' })).toBeTruthy()
    expect(document.querySelector('[data-part-entry="a"]')!.textContent).toBe('15')
    expect(screen.queryByRole('textbox', { name: 'Magnitude' })).toBeNull()
  })

  it('gives each part its own three hints, and the last one counts as shown', () => {
    open('fx.three')
    const nudge = () => fireEvent.click(screen.getAllByRole('button', { name: /Nudge me|Show the rule|Explain the answer/ })[0]!)
    expect(document.body.textContent).not.toContain(readMath(first.nudge))
    nudge()
    expect(screen.getByText(readMath(first.nudge))).toBeTruthy()
    // The rule cards panel lists the card too; the hint adds it to the hints.
    const cards = () => screen.queryAllByText('The first rule').length
    const before = cards()
    nudge()
    expect(cards()).toBe(before + 1)
    expect(screen.queryByRole('region', { name: 'Worked explanation' })).toBeNull()
    nudge()
    const lines = screen.getByRole('region', { name: 'Worked explanation' })
    expect(lines.textContent).toContain('Worked line for the magnitude')
    expect(useStore.getState().attempt?.final).toMatchObject({ revealed: true, firstCorrect: false })
    enter(first, { a: '15' })
    check('Magnitude')
    // The next part starts with its hints closed.
    expect(screen.getAllByRole('button', { name: 'Nudge me' })[0]).toBeTruthy()
    expect(document.body.textContent).not.toContain(readMath(second.nudge))
  })

  it('has a short Check button, whose name says which part it checks', () => {
    open('fx.three')
    expect(screen.getByRole('button', { name: 'Check Magnitude' }).textContent).toBe('Check')
  })

  it('says a wrong answer that matches no slip is wrong, without the answer', () => {
    open('fx.three')
    enter(first, { a: '16' })
    check('Magnitude')
    const alert = screen.getByRole('alert')
    expect(alert.textContent).toContain(first.wrongNote)
    expect(alert.textContent).not.toContain('15')
    expect(finals()[0]).toMatchObject({ correct: false })
    expect(finals()[0]!.pattern).toBeUndefined()
  })
})

describe('a check without the app’s keypad', () => {
  const scrollIntoView = vi.fn()

  beforeEach(() => {
    scrollIntoView.mockClear()
    Element.prototype.scrollIntoView = scrollIntoView as unknown as Element['scrollIntoView']
  })
  afterEach(() => {
    delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView
  })

  it('brings the note under a tall part into view, and nothing before she checks', () => {
    open('fx.exact')
    enter(KINDS.exact!.part, KINDS.exact!.slip!)
    expect(scrollIntoView).not.toHaveBeenCalled()
    check('Answer')
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
    expect((scrollIntoView.mock.contexts.at(-1) as Element).contains(screen.getByRole('alert'))).toBe(true)
  })
})

it('the fixture problems are drawn from their seed', () => {
  const p = generateProblem(TEST_MODULE, 'fx.three', 1)
  expect(p.answer.type === 'parts' && mathWords(p.answer.prompt)).toBe('Let v = ⟨9, 12⟩. A tile costs $9.')
})
