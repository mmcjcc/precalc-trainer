/**
 * Input nobody should type, that once stopped a checker with an error (the Check button then did nothing): found by
 * src/pages/flows/oddInput.sweep.tsx, which types such things into every box on the real screens.
 */
import { expect, it } from 'vitest'
import { parseSetBuilder } from '@/notation'
import { polyOf, ratFnOf } from './functions/poly'
import { printNode } from './functions/text'
import { compileExpression } from './math'
import { nameKey, readName } from './nomenclature/names'

it('a factorial is no polynomial, and prints as it stands', () => {
  for (const text of ['3!', 'x!', '2x + 3!', '(x + 1)!/2']) {
    expect(polyOf(compileExpression(text)), text).toBeNull()
    expect(ratFnOf(compileExpression(text)), text).toBeNull()
  }
  expect(printNode(compileExpression('x + 3!')).text).toBe('x + 3!')
})

it('words that every JavaScript object knows are not chemical names', () => {
  for (const word of ['constructor', 'toString', '__proto__', 'valueOf', 'hasOwnProperty']) {
    expect(typeof nameKey(word), word).toBe('string')
    expect(() => readName(word), word).not.toThrow()
  }
})

it('a set that is only a full stop is not written yet', () => {
  for (const text of ['.', ' . ', '']) expect(parseSetBuilder(text), text).toMatchObject({ ok: false, error: { position: 0 } })
})
