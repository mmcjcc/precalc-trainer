/**
 * Wording that was wrong or unclear once, over many seeds. The truth of the arithmetic is arithmetic.test.ts; here
 * are the sentences a rule cannot judge.
 */
import { describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import type { ModuleId } from '@/shared/types'
import { gradeCxStage } from './modules/complexNums/build'
import { showsChoice } from './modules/geometry/unit11Coordinate'

const HEAVY = 240_000
const SEEDS = 200

function answers(moduleId: ModuleId, templateId: string, seeds = SEEDS) {
  return Array.from({ length: seeds }, (_, i) => generateProblem(moduleId, templateId, i + 1))
}

describe('sentences that were repaired', () => {
  it('sg.model: the notes use the story’s own words, not a wheel’s', { timeout: HEAVY }, () => {
    const seen = new Set<string>()
    for (const p of answers('sinusoids', 'sg.model')) {
      if (p.answer.type !== 'sinusoids') throw new Error('not sinusoids')
      const story = /Ferris|harbor|daylight|July|spring day/.exec(p.answer.prompt)![0]
      seen.add(story)
      const time = p.answer.stages.find((s) => s.id === 'time')!
      const notes = [time.nudge, time.wrongNote, ...time.traps.map((t) => t.witness)].join(' ')
      if (story !== 'Ferris') expect(notes, `${p.id} (${story})`).not.toMatch(/\bheight\b/)
      const shift = p.answer.stages[0]!.traps.find((t) => t.id === 'trig_shift_wrong_way')
      if (!shift) continue
      const word = { harbor: /High tide/, daylight: /longest day/, July: /warmest month/, 'spring day': /coldest hour/ }[story]
      expect(shift.witness, p.id).toMatch(word!)
      expect(shift.witness, p.id).not.toMatch(/high point/)
    }
    expect(seen.size).toBe(5)
  })

  it('cx.zeros and cx.quadratic: the factor has its sign, one zero is one zero, and ± is one sign', { timeout: HEAVY }, () => {
    for (const template of ['cx.zeros', 'cx.quadratic']) {
      for (const p of answers('complexNums', template)) {
        if (p.answer.type !== 'complexNums') throw new Error('not complexNums')
        const lines = p.answer.reveal.join('\n')
        expect(lines, p.id).not.toMatch(/\+[−-]|[−-] [−-]|\/\(2\)|zeros −?\d+\./)
        if (template !== 'cx.zeros') continue
        // The printed factor is the one the zero gives: x² − 2ax + (a² + b²).
        const given = /^(−?\d+) [+−] (\d*)i$/.exec(p.answer.givenZero.replace(/-/g, '−'))!
        const [a, b] = [Number(given[1]!.replace('−', '-')), Number(given[2] || 1)]
        const factor = /= x\^2 ([+−]) (\d+)x \+ (\d+)\./.exec(lines)!
        expect([Number(factor[2]) * (factor[1] === '−' ? -1 : 1), Number(factor[3])], p.id).toEqual([-2 * a, a * a + b * b])
      }
    }
  })

  it('cb.forces keeps the capital of London', { timeout: HEAVY }, () => {
    for (const p of answers('covalentBonding', 'cb.forces')) {
      if (p.answer.type !== 'covalentBonding') throw new Error('not covalentBonding')
      for (const line of p.answer.reveal) expect(line, p.id).not.toMatch(/\blondon\b/)
    }
  })

  it('cg.classify says square and square root, and that is not the name of the figure', { timeout: HEAVY }, () => {
    for (const p of answers('geoCoordinate', 'cg.classify')) {
      if (p.answer.type !== 'geometry') throw new Error('not geometry')
      for (const stage of p.answer.stages) {
        const said = [stage.nudge, ...stage.reveal, ...stage.traps.map((t) => t.witness)].join('\n')
        expect(said, p.id).not.toMatch(/second power|take the radical|taking the radical|− \(\d/)
      }
    }
    expect(showsChoice('Square each change, add, and take the square root of the sum.', 'Square')).toBe(false)
    // A planted leak is still a leak.
    expect(showsChoice('It is a square of side 4.', 'Square')).toBe(true)
    expect(showsChoice('Square each change. The figure is a square.', 'Square')).toBe(true)
  })

  it('cg.classify: a saved seed is still the problem it was before the wording changed', () => {
    // Read from the release before this change. All of these draw a square with a slope and a length.
    const before: [number, string, string[]][] = [
      [9, 'A(4, −3), B(1, 2), C(−4, −1), and D(−1, −6). Find the slope and length of side AB', ['-5/3', '√34', 'square']],
      [17, 'A(6, −6), B(1, −8), C(−1, −3), and D(4, −1). Find the slope and length of side AB', ['2/5', '√29', 'square']],
      [19, 'A(6, −3), B(3, −8), C(−2, −5), and D(1, 0). Find the slope and length of side AB', ['5/3', '√34', 'square']],
      [149, 'A(3, 0), B(−2, −4), C(−6, 1), and D(−1, 5). Find the slope and length of side AB', ['4/5', '√41', 'square']],
      [164, 'A(−5, 1), B(0, −1), C(2, 4), and D(−3, 6). Find the slope and length of side AB', ['-2/5', '√29', 'square']],
    ]
    for (const [seed, statement, answer] of before) {
      const p = generateProblem('geoCoordinate', 'cg.classify', seed)
      if (p.answer.type !== 'geometry') throw new Error('not geometry')
      expect(p.answer.prompt, p.id).toContain(statement)
      expect(p.answer.stages.map((stage) => stage.answerText), p.id).toEqual(answer)
    }
  })

  it('prisms: a note on a volume or on a height from a volume is about the base area, not the perimeter', { timeout: HEAVY }, () => {
    const seen = { Volume: 0, Height: 0, 'Lateral area': 0 }
    for (const template of ['sv.prism', 'sv.reverse']) {
      for (const p of answers('geoPrismsPyramids', template, 300)) {
        if (p.answer.type !== 'geometry') throw new Error('not geometry')
        if (!p.answer.prompt.includes('prism')) continue
        for (const stage of p.answer.stages) {
          const half = stage.traps.find((t) => t.id === 'geo_half_applied')
          if (!half) continue
          const label = stage.label as keyof typeof seen
          seen[label]++
          if (label === 'Lateral area') expect(half.witness, p.id).toMatch(/half of the perimeter/)
          else expect(half.witness, p.id).not.toMatch(/perimeter/)
          if (label === 'Volume') expect(half.witness, p.id).toMatch(/half of the base area/)
          if (label === 'Height') expect(half.witness, p.id).toMatch(/twice the height/)
        }
      }
    }
    expect(Math.min(...Object.values(seen)), JSON.stringify(seen)).toBeGreaterThan(5)
  })

  it('cx.powers: the worked lines and the notes write a root as √, not as typed', { timeout: HEAVY }, () => {
    const lines = answers('complexNums', 'cx.powers').map((p) => {
      if (p.answer.type !== 'complexNums') throw new Error('not complexNums')
      const slip = gradeCxStage(p.answer, 'answer', p.answer.trapAnswer)
      const right = gradeCxStage(p.answer, 'answer', p.answer.expectedDisplay)
      expect([slip.verdict, right.verdict], p.id).toEqual(['mistake', 'correct'])
      const said = [...p.answer.reveal, slip.verdict === 'mistake' ? slip.witness : '', right.verdict === 'correct' ? right.message : ''].join('\n')
      expect(said, p.id).not.toMatch(/sqrt|\*/)
      return said
    })
    expect(lines[2]).toContain('The value is 2i√2.')
  })
})
