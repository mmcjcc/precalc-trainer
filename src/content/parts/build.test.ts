import { describe, expect, it } from 'vitest'
import type { ErrorPatternId } from '@/shared/types'
import { edgeDistance, makePart, planOf, rounded, roundedPoint, roundedPointSlip, roundedSlip, type PartBase } from './build'
import { HINTS, inBrackets, vector } from './format'
import { gradePart } from './grade'

const id = (s: string) => s as ErrorPatternId
const words = { id: 'a', label: 'Answer', nudge: 'Think.', ruleCard: 'card', reveal: ['It is so.'], wrongNote: 'Look again.' }
const slip = (name: string, answer: string) => ({ id: id(name), answer, witness: 'You did that.' })
const ids = (base: PartBase, slips: Parameters<typeof makePart>[1]) => makePart(base, slips).traps.map((t): string => t.id)

describe('makePart', () => {
  const five: PartBase = { ...words, kind: 'exact', answer: '5' }

  it('fills in the kind’s own hint, or keeps the lesson’s', () => {
    expect(makePart(five).hint).toBe(HINTS.exact)
    expect(makePart({ ...five, hint: 'Type a whole number.' }).hint).toBe('Type a whole number.')
  })

  it('keeps the slips these numbers can show, in order, and leaves out the rest', () => {
    expect(ids(five, [slip('one', '7'), slip('right', '5'), slip('also_right', '10/2'), slip('again', '7'), null, false, slip('two', '25')])).toEqual(['one', 'two'])
  })

  it('keeps one slip under two values', () => {
    expect(ids({ ...words, kind: 'exact', answer: '120', angle: 'deg', oneTurn: true }, [slip('raw', '-60'), slip('raw', '300')])).toEqual(['raw', 'raw'])
  })

  it('keeps a slip that would otherwise only get a note', () => {
    // 28.27 rounds 9π, so on its own it is the note "give the exact value"; as a slip it is one.
    expect(ids({ ...words, kind: 'exact', answer: '9π' }, [slip('decimal', '18π')])).toEqual(['decimal'])
  })

  it('leaves out a rounded slip that honest rounding could reach', () => {
    const near = { ...words, ...rounded(12.34, { places: 1 }) }
    expect(ids(near, [{ ...slip('near', ''), ...roundedSlip(12.5, { places: 1 }) }, { ...slip('far', ''), ...roundedSlip(12.7, { places: 1 }) }])).toEqual(['far'])
  })

  it('leaves a slip nobody can make for the gate to report', () => {
    expect(ids(five, [slip('nonsense', 'about there')])).toEqual(['nonsense'])
  })

  it('works on choices, points and boxes too', () => {
    const choices = ['p', 'q', 'r'].map((x) => ({ id: x, text: `The ${x} one` }))
    expect(ids({ ...words, kind: 'choice', answer: 'p', choices }, [slip('is', 'p'), slip('not', 'q')])).toEqual(['not'])
    expect(ids({ ...words, kind: 'point', as: 'vector', answer: ['3', '-4'] }, [slip('is', '⟨3, -4⟩'), slip('not', '⟨-4, 3⟩')])).toEqual(['not'])
    const boxes = ['x', 'y'].map((x) => ({ id: x, label: x }))
    expect(ids({ ...words, kind: 'boxes', layout: 'row', boxes, answer: '1; 2' }, [slip('is', '1; 2'), slip('not', '*; -2')])).toEqual(['not'])
  })
})

it('gives a seed one variant, in the shares asked for', () => {
  const counts = { a: 0, b: 0, c: 0 }
  for (let seed = 1; seed <= 2000; seed++) counts[planOf(seed, { a: 60, b: 30, c: 10 })]++
  expect(counts.a / 2000).toBeCloseTo(0.6, 1)
  expect(counts.b / 2000).toBeCloseTo(0.3, 1)
  expect(counts.c / 2000).toBeCloseTo(0.1, 1)
  expect(planOf(7, { a: 60, b: 30, c: 10 })).toBe(planOf(7, { a: 60, b: 30, c: 10 }))
})

describe('the rounded builders', () => {
  it('write the text beside the full value', () => {
    expect(rounded(337.5, { places: 0 })).toEqual({ kind: 'decimal', answer: '338', value: 337.5, places: 0 })
    expect(rounded(0.0799, { figs: 2 })).toEqual({ kind: 'decimal', answer: '0.080', value: 0.0799, figs: 2 })
    expect(roundedPoint([396.41, 200], 1)).toEqual({ kind: 'point', answer: ['396.4', '200.0'], places: 1, values: [396.41, 200] })
  })

  it('a slip on a rounded point is found at the digits she typed', () => {
    const part = makePart({ ...words, ...roundedPoint([14.1199, 76.3816], 1), as: 'vector' }, [{ ...slip('swapped', ''), ...roundedPointSlip([76.3816, 14.1199], 1) }])
    for (const typed of ['⟨76.4, 14.1⟩', '⟨76.38, 14.12⟩', '⟨76.382, 14.120⟩']) expect(gradePart(part, { a: typed })).toMatchObject({ verdict: 'mistake', mistake: 'swapped' })
    expect(gradePart(part, { a: '⟨76.4, 14.8⟩' }).verdict).toBe('wrong')
  })

  it('say how far a number is from a rounding edge', () => {
    expect(edgeDistance(2.25, 1)).toBeCloseTo(0)
    expect(edgeDistance(-2.3, 1)).toBeCloseTo(0.5)
    expect(edgeDistance(2.27, 1)).toBeCloseTo(0.2)
  })
})

it('writes a vector, and a negative number inside a calculation', () => {
  expect(vector([3, '-4'])).toBe('⟨3, -4⟩')
  expect([inBrackets(-3), inBrackets(4), inBrackets('-√5')]).toEqual(['(-3)', '4', '(-√5)'])
})
