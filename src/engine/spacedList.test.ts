import { describe, expect, it } from 'vitest'
import { eitherReading, isSpacedList, ONE_OR_TWO } from './spacedList'

type Grade = { verdict: 'correct' | 'wrong' | 'invalid'; message?: string }
/** Right only for exactly this list. */
const gradeFor = (right: string) => (text: string): Grade => ({ verdict: text === right ? 'correct' : 'wrong' })
const ask = (message: string): Grade => ({ verdict: 'invalid', message })

describe('numbers with only spaces between them', () => {
  it.each(['-4 -1 -1/2', '3 1', '0 4/3', '1 3/2', '-5 3/2'])('%s is a list', (text) => expect(isSpacedList(text)).toBe(true))
  it.each(['-2 1/2', '-4', '-4, -1', '3 x', ''])('%s is not surely one', (text) => expect(isSpacedList(text)).toBe(false))

  it.each([
    ['-2 1/2', '-2, 1/2'],
    ['-2 1/2', '-2 1/2'],
    ['-3 -2 1/3', '-3, -2, 1/3'],
    ['-1 1/2 5/2', '-1 1/2, 5/2'],
  ])('%s is right where the answer is %s', (text, right) => expect(eitherReading(text, gradeFor(right), ask).verdict).toBe('correct'))

  it('neither reading is right: she is asked which one she means', () => {
    expect(eitherReading('-2 1/3', gradeFor('-2, 1/2'), ask)).toEqual({ verdict: 'invalid', message: ONE_OR_TWO })
  })
  it('no doubt, no question', () => {
    for (const text of ['-5/2', '-2, 1/3', '-2 3/2', '7']) expect(eitherReading(text, gradeFor('-2, 1/2'), ask).verdict, text).toBe('wrong')
  })
})
