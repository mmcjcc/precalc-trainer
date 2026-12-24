// @vitest-environment jsdom
/** The parts-kit screen on a touch screen: boxes finished with the math keypad alone, and the kinds that leave it be. */
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { resetKeypadForTests } from '@/components/keypadStore'
import { installPointer, keypad, queryKeypad, removePointer, tap, tapBox } from '@/components/keypadTesting'
import { MathKeypad } from '@/components/MathKeypad'
import { problemPath } from '@/problem/url'
import { resetStoreForTests, useStore } from '@/store'
import ProblemPage from '../Problem'
import { registerTestLesson, TEST_MODULE } from './parts/testLesson'

registerTestLesson()

function open(kind: string) {
  render(
    <MemoryRouter initialEntries={[problemPath(TEST_MODULE, `fx.${kind}`, 1)]}>
      <MathKeypad />
      <Routes>
        <Route path="/p/:moduleId/:templateId/:seed" element={<ProblemPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

const box = (name: string) => screen.getByRole('textbox', { name }) as HTMLInputElement
const finished = () => useStore.getState().events.some((e) => e.t === 'problem_done')
const keyNames = () => within(keypad()).getAllByRole('button').map((b) => b.getAttribute('aria-label') ?? b.textContent)

beforeEach(() => {
  resetStoreForTests()
  resetKeypadForTests()
  installPointer(true)
})

afterEach(() => {
  removePointer()
})

describe('parts on a touch screen', () => {
  it('a vector in i and j, from the keypad', () => {
    open('point')
    expect(box('Answer').getAttribute('inputmode')).toBe('none')
    expect(screen.queryByRole('toolbar', { name: 'Math symbols' })).toBeNull()
    tapBox(box('Answer'))
    for (const key of ['3', 'i', 'minus', '4', 'j']) tap(key)
    expect(box('Answer').value).toBe('3i-4j')
    tap('check')
    expect(finished()).toBe(true)
  })

  it('a matrix, box by box', () => {
    open('matrix')
    const cells = ['row 1, column 1', 'row 1, column 2', 'row 2, column 1', 'row 2, column 2']
    cells.forEach((cell, i) => {
      tapBox(box(`Answer: ${cell}`))
      tap(String(i + 1))
    })
    tap('check')
    expect(finished()).toBe(true)
  })

  it('offers no symbol a kind cannot use', () => {
    open('reading')
    tapBox(box('Answer'))
    expect(keyNames()).not.toContain('pi')
    expect(keyNames()).not.toContain('square root')
  })

  it('leaves a chemical formula and a measured number to the phone’s own keyboard', () => {
    open('formula')
    tapBox(box('Answer'))
    expect(queryKeypad()).toBeNull()
    expect(box('Answer').getAttribute('inputmode')).toBe('text')
  })
})
