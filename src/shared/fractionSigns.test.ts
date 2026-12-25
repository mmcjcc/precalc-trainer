import { expect, it } from 'vitest'
import { spellFractions } from './fractionSigns'

it.each([
  ['½', '(1/2)'],
  ['-¾x', '-(3/4)x'],
  ['4½', '4 1/2'],
  ['4 ½', '4 1/2'],
  ['14½x + 1', '14 1/2x + 1'],
  ['x ½', 'x (1/2)'],
  ['3⁄4', '3/4'],
  ['3∕4', '3/4'],
  ['1/2', '1/2'],
  ['x²', 'x²'],
])('%s is %s', (text, spelled) => expect(spellFractions(text)).toBe(spelled))
