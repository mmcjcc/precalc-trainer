import { describe, expect, it } from 'vitest'
import { rat } from '@/notation/rational'
import { checkEntry, ENTRY_LINES, entryForms, entryHelp, exactDecimal, gradeTyped, readEntry } from './typed'

const verdict = (accept: string, raw: string) => gradeTyped(raw, { accept: [accept], traps: [] }).verdict

describe('gradeTyped', () => {
  const table: [string, string, string][] = [
    ['2/3', '2/3 4/6 .6666 .6667 0.666 0.667', '0.66 .67 0.67 .666'],
    ['-1/3', '-1/3 -.3333 -0.333', '-.33 .3333 1/3'],
    ['7/2', '3.5 3.50 7/2 14/4', '31/2 3.4'],
    ['1/16', '.0625 1/16', '0.062'],
    ['40/3', '13.33 40/3', '13.3'],
    ['-5/3', '-1.666 -1.667 -5/3', '-1.66 1.667'],
    ['81/2', '40.5 81/2', '40 41'],
    ['0.205', '.205 0.205', '0.20'],
    ['-1/2', '-.5 -0.5 -1/2', '.5'],
    ['0', '0 0.0 0/4', '1'],
    ['200/3', '66.66 66.67 200/3', '66.7 67'],
    // 12.345 ends, but it is six characters long: the full box counts, cut off or rounded.
    ['12.345', '12.34 12.35', '12.3 12.36'],
  ]
  for (const [accept, right, wrong] of table) {
    it(`${accept}: takes ${right}; refuses ${wrong}`, () => {
      for (const raw of right.split(' ')) expect(verdict(accept, raw), raw).toBe('right')
      for (const raw of wrong.split(' ')) expect(verdict(accept, raw), raw).toBe('wrong')
    })
  }

  it('an entry that is no number is invalid, and nothing is empty', () => {
    for (const raw of ['5/0', '.', '-', '1/2/3', '+3', '.5/2', '1-2', 'x', '3 1/2']) expect(verdict('3', raw), raw).toBe('invalid')
    expect(verdict('3', '  ')).toBe('empty')
  })

  it('a phone’s minus sign counts as one', () => {
    expect(verdict('-3', '−3')).toBe('right')
  })

  it('a padded zero does not fill the box', () => {
    expect(verdict('2/3', '00.66')).toBe('wrong')
  })

  it('names the slip behind a wrong value, with the same rules for a decimal that does not end', () => {
    const item = { accept: ['4'], traps: [{ value: '4/3', slip: 'st_stopped_early', why: 'w' }] }
    for (const raw of ['4/3', '1.333', '8/6']) expect(gradeTyped(raw, item)).toMatchObject({ verdict: 'wrong', slip: 'st_stopped_early', why: 'w' })
    expect(gradeTyped('1.3', item)).toEqual({ verdict: 'wrong' })
  })

  it('names the slip with exactly this value before one that only rounds to it', () => {
    const traps = [{ value: '2/3', slip: 'st_stopped_early', why: 'w' }, { value: '0.667', slip: 'st_sign_lost', why: 'w' }]
    expect(gradeTyped('0.667', { accept: ['4'], traps })).toMatchObject({ slip: 'st_sign_lost' })
    expect(gradeTyped('.6667', { accept: ['4'], traps })).toMatchObject({ slip: 'st_stopped_early' })
  })

  it('says when a right value was cut too short', () => {
    const note = (accept: string, raw: string) => {
      const g = gradeTyped(raw, { accept: [accept], traps: [] })
      return g.verdict === 'wrong' ? g.note : undefined
    }
    expect(note('2/3', '0.67')).toBe('0.67 stops too early. Fill the box: 0.667 or .6667.')
    expect(note('40/3', '13.3')).toBe('13.3 stops too early. Fill the box: 13.33.')
    expect(note('1/16', '0.062')).toBe('0.062 stops too early. The box has room for all of it: .0625.')
    expect(note('2/3', '0.5')).toBeUndefined()
    // No entry fits (checkItem.ts refuses such an answer), so there is nothing to suggest.
    expect(note('9999/8', '1249.8')).toBeUndefined()
  })
})

describe('checkEntry', () => {
  it('keeps what fits and says what it refused', () => {
    expect(checkEntry('7/2')).toEqual({ text: '7/2', reads: '7/2' })
    expect(checkEntry('.5')).toEqual({ text: '.5', reads: '0.5' })
    expect(checkEntry('−3')).toEqual({ text: '-3', reads: '−3' })
    expect(checkEntry('-')).toEqual({ text: '-' })
    expect(checkEntry('12x')).toEqual({ text: '12 ', problem: ENTRY_LINES.chars, reads: '12' })
    expect(checkEntry('$40')).toEqual({ text: '40', problem: ENTRY_LINES.chars, reads: '40' })
    expect(checkEntry('123456')).toEqual({ text: '12345', problem: ENTRY_LINES.length, reads: '12345' })
    expect(checkEntry('-12345')).toEqual({ text: '-12345', reads: '−12345' })
    expect(checkEntry('')).toEqual({ text: '' })
  })

  it('explains a mixed number', () => {
    expect(checkEntry('3 ').problem).toBe('Write 3 1/2 as 7/2 or 3.5.')
    expect(checkEntry('2 1/4').problem).toBe('Write 2 1/4 as 9/4 or 2.25.')
    expect(checkEntry('1 2/3').problem).toBe('Write 1 2/3 as 5/3.')
    expect(checkEntry('2 1/4').text).toBe('2 1/4')
  })

  const keyed = (raw: string) => [...raw].reduce((box, c) => checkEntry(box + c).text, '')
  it.each([
    ['1 3/4', '1 3/4', 'Write 1 3/4 as 7/4 or 1.75.'],
    ['-1 3/4', '-1 3/4', 'Write -1 3/4 as -7/4 or -1.75.'],
    ['1½', '1 1/2', 'Write 1 1/2 as 3/2 or 1.5.'],
    ['2√3', '2 3', ENTRY_LINES.gap],
    ['3x4', '3 4', ENTRY_LINES.gap],
    ['1 200', '1 200', ENTRY_LINES.gap],
    ['3,5', '3,5', ENTRY_LINES.comma],
    ['0,125', '0,125', ENTRY_LINES.comma],
    ['00,125', '00,125', ENTRY_LINES.comma],
  ])('%s never runs together: the box holds %s, and Check sends it back', (raw, box, help) => {
    for (const text of [keyed(raw), checkEntry(raw).text]) {
      expect(text).toBe(box)
      expect(verdict('7/4', text)).toBe('invalid')
      expect(entryHelp(text)).toBe(help)
    }
  })

  it.each([
    ['7÷4', '7/4', '7/4'],
    ['½', '1/2', '0.5'],
    ['7 / 4', '7/4', '7/4'],
    ['1,200', '1200', '1200'],
    ['−1,200', '-1200', '-1200'],
    ['40%', '40', '40'],
    ['12 cm²', '12', '12'],
    ['x = 7/4.', '7/4.', null],
    ['48.4.', '48.4.', '242/5'],
    ['10,125', '10125', '10125'],
  ])('%s goes in as %s', (raw, box, accept) => {
    expect(keyed(raw).trim()).toBe(box)
    if (accept) expect(verdict(accept, keyed(raw))).toBe('right')
  })
})

describe('entryForms and exactDecimal', () => {
  it('lists what can be typed', () => {
    expect(entryForms(rat(2, 3))).toEqual(['2/3', '0.667', '.6667', '0.666', '.6666'])
    expect(entryForms(rat(-1, 8))).toEqual(['-1/8', '-0.125', '-.125'])
    expect(entryForms(rat(12))).toEqual(['12'])
    expect(entryForms(rat(123456))).toEqual([])
    expect(entryForms(rat(24691, 20))).toEqual([])
  })

  it('every form listed is graded right', () => {
    for (let n = -40; n <= 40; n++) {
      for (let d = 1; d <= 24; d++) {
        const v = rat(n, d)
        for (const f of entryForms(v)) expect(verdict(`${v.n}/${v.d}`, f), `${f} for ${n}/${d}`).toBe('right')
      }
    }
  })

  it('writes a decimal that ends in full', () => {
    expect(exactDecimal(rat(1, 16))).toBe('0.0625')
    expect(exactDecimal(rat(-7, 2))).toBe('-3.5')
    expect(exactDecimal(rat(1, 3))).toBeNull()
    expect(readEntry('7.')).toEqual(rat(7))
  })
})
