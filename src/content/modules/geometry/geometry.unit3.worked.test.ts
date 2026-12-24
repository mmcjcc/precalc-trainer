/**
 * The worked answers of the unit 3 problems that solve for x: they show the equation and the algebra, not only the
 * answers (a design review found "1. x = 9. 2. m∠B = 34." for a triangle, with no equation).
 */
import { describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import type { GeometryAnswer } from '@/content/types'
import { solveText, lin } from './expr'
import { handConverseX, handEquation, handParallelSolve, handPolygon, handPolygonX, handRelation, handSides, handSlope } from './unit3Make'

function answerOf(module: 'geoParallel' | 'geoPolygonAngles', template: string, seed: number): GeometryAnswer {
  const p = generateProblem(module, template, seed)
  if (p.answer.type !== 'geometry') throw new Error(`${template}/${seed} is ${p.answer.type}`)
  return p.answer
}

describe('solveText', () => {
  it('collects, isolates and solves, keeping the x terms positive', () => {
    expect(solveText(lin(7, 117), lin(0, 180))).toBe('7x + 117 = 180, so 7x = 63 and x = 9')
    expect(solveText(lin(4, 6), lin(6, -14))).toBe('4x + 6 = 6x − 14, so 2x = 20 and x = 10')
    expect(solveText(lin(1, 63), lin(2, 50))).toBe('x + 63 = 2x + 50, so x = 13')
    expect(solveText(lin(9, 0), lin(0, 180))).toBe('9x = 180, so x = 20')
  })
})

describe('unit 3 worked answers show the equation', () => {
  it('a triangle: the angle sum, the algebra, then the measure with x put in', () => {
    const a = answerOf('geoPolygonAngles', 'gpa.triangle', 4)
    expect(a.reveal).toEqual([
      'The three angles of a triangle add to 180°: (2x + 27) + (x + 25) + (4x + 65) = 180. Combine like terms: 7x + 117 = 180, so 7x = 63 and x = 9.',
      'm∠C = 4x + 65 = 4(9) + 65 = 101°.',
    ])
  })

  it('an exterior angle: the remote angles, the algebra, then m∠ACD', () => {
    const a = answerOf('geoPolygonAngles', 'gpa.triangle', 1)
    expect(a.reveal).toEqual([
      'The exterior angle equals the two remote interior angles together: 6x − 5 = (3x + 2) + (2x + 1). Combine like terms: 6x − 5 = 5x + 3, so x = 8.',
      'm∠ACD = 6x − 5 = 6(8) − 5 = 43°.',
    ])
  })

  it('parallel lines: the pair named, its equation, then the measure', () => {
    expect(handParallelSolve({ a: 4, b: 6, left: lin(4, 6), right: lin(6, -14), x: 10, ask: 4 }).answer.reveal).toEqual([
      '∠4 and ∠6 are alternate interior angles, so they are congruent: 4x + 6 = 6x − 14, so 2x = 20 and x = 10.',
      'm∠4 = 4x + 6 = 4(10) + 6 = 46°.',
    ])
    expect(handParallelSolve({ a: 3, b: 6, left: lin(2, 10), right: lin(3, 20), x: 30, ask: 3 }).answer.reveal[0]).toBe(
      '∠3 and ∠6 are same-side interior angles, so they add to 180°: (2x + 10) + (3x + 20) = 180. Combine like terms: 5x + 30 = 180, so 5x = 150 and x = 30.',
    )
  })

  it('polygons: the formula with this problem’s numbers, then the answer', () => {
    expect(handPolygon(13, 'sum').answer.reveal).toEqual(['The sum is (n − 2) · 180 = 11 · 180 = 1980°.'])
    expect(handPolygon(15, 'each-int').answer.reveal).toEqual([
      'The interior angles add to (n − 2) · 180 = 13 · 180 = 2340°. The 15 angles are equal, so each one is 2340 / 15 = 156°.',
    ])
    expect(handPolygon(6, 'each-ext').answer.reveal).toEqual(['The exterior angles add to 360°, and the 6 of them are equal, so each one is 360 / 6 = 60°.'])
    expect(handPolygon(10, 'ext-sum').answer.reveal).toEqual(['One exterior angle at each vertex makes a full turn, however many sides there are, so the sum is 360°.'])
    expect(handSides('int', 140).answer.reveal).toEqual(['Each exterior angle is 180 − 140 = 40°. The exterior angles add to 360°, so there are 360 / 40 = 9 sides.'])
    expect(handSides('ext', 24).answer.reveal).toEqual(['The exterior angles add to 360°, so there are 360 / 24 = 15 sides.'])
    const quad = handPolygonX({ kind: 'interior', names: 'BCDE', exprs: [lin(2, 10), lin(3, -5), lin(1, 40), lin(4, 15)], x: 30 }).answer
    expect(quad.reveal).toEqual([
      'The interior angles of a quadrilateral add to (4 − 2) · 180 = 360°: (2x + 10) + (3x − 5) + (x + 40) + (4x + 15) = 360. Combine like terms: 10x + 60 = 360, so 10x = 300 and x = 30.',
      'm∠E = 4x + 15 = 4(30) + 15 = 135°.',
    ])
  })

  it('slopes: the given slope, the turn, then the line through the point', () => {
    expect(handEquation({ standard: [2, 3, 12] }, [-6, 2], 'perp').answer.reveal).toEqual([
      'Solve 2x + 3y = 12 for y: y = −(2/3)x + 4, so its slope is −2/3.',
      'A perpendicular line flips the fraction and changes the sign: 3/2.',
      'Put (−6, 2) into y = (3/2)x + b: 2 = (3/2)(−6) + b, so b = 11 and the line is y = (3/2)x + 11.',
    ])
    expect(handSlope({ points: [[-3, 4], [5, -2]] }, 'perp').answer.reveal).toEqual([
      'The slope of the line is (−2 − 4) / (5 − (−3)) = −6/8 = −3/4.',
      'A perpendicular line flips the fraction and changes the sign: 4/3.',
    ])
    expect(handSlope({ x: 2 }, 'perp').answer.reveal).toEqual(['The line x = 2 is vertical, so it has no slope number.', 'A perpendicular line is horizontal, so its slope is 0.'])
    expect(handRelation({ standard: [3, -4, 8] }, { standard: [8, 6, 5] }).answer.reveal).toEqual([
      'Solve 3x − 4y = 8 for y: y = (3/4)x − 2, so its slope is 3/4. Solve 8x + 6y = 5 for y: y = −(4/3)x + 5/6, so its slope is −4/3.',
      'The product of the slopes is 3/4 · (−4/3) = −1, so the lines are perpendicular.',
    ])
  })

  it('a converse that finds x: the equation first, without the pair’s name, and the pair second', () => {
    expect(handConverseX({ a: 3, b: 6, left: lin(2, 10), right: lin(3, 20), x: 30, ask: 3 }).answer.reveal).toEqual([
      'When the lines are parallel, these two angles add to 180°: (2x + 10) + (3x + 20) = 180. Combine like terms: 5x + 30 = 180, so 5x = 150 and x = 30.',
      '∠3 and ∠6 sit between the lines on the same side of the transversal, so they are same-side interior angles. With x = 30 they measure 70° and 110°, which add to 180°.',
    ])
  })

  it('every seed: the last worked line states the answer, on the templates that used to stop short of it', () => {
    for (const [module, template] of [
      ['geoPolygonAngles', 'gpa.polygon'],
      ['geoParallel', 'gl3.slopes'],
      ['geoParallel', 'gl3.converse'],
      ['geoParallel', 'gl3.pairs'],
      ['geoCongruence', 'gc.solve'],
      ['geoIsosceles', 'gi.solve'],
    ] as const) {
      for (let seed = 1; seed <= 300; seed++) {
        const p = generateProblem(module, template, seed)
        const a = p.answer as GeometryAnswer
        for (const stage of a.stages) {
          const where = `${template}/${seed} ${stage.id}`
          const last = stage.reveal.at(-1)!
          expect(last, where).not.toMatch(/has one answer|the part the question asks for|one specific pair|has the slope the question/)
          if (stage.kind !== 'choice') {
            const answer = stage.answerText.replace(/-/g, '−').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
            expect(last, where).toMatch(new RegExp(`(?<![\\d/−])${answer}(?![\\d/])`))
          } else if (template === 'gl3.pairs') {
            const text = stage.choices!.find((c) => c.id === stage.answerText)!.text.toLowerCase().replace(' (consecutive)', '')
            expect(last.toLowerCase(), where).toContain(text)
          }
        }
      }
    }
  })

  it('every seed: the x line ends with her x, the measure line with her measure, and each stage reveals its own line', () => {
    for (const [module, template] of [
      ['geoParallel', 'gl3.solve'],
      ['geoPolygonAngles', 'gpa.triangle'],
    ] as const) {
      for (let seed = 1; seed <= 300; seed++) {
        const a = answerOf(module, template, seed)
        const where = `${template}/${seed}`
        const [xStage, result] = a.stages
        expect(a.reveal, where).toHaveLength(2)
        expect(a.reveal[0], where).toContain(' = ')
        expect(a.reveal[0]!.endsWith(`x = ${xStage!.answerText}.`), `${where}: ${a.reveal[0]}`).toBe(true)
        expect(a.reveal[1]!.endsWith(` = ${result!.answerText}°.`), `${where}: ${a.reveal[1]}`).toBe(true)
        expect(xStage!.reveal, where).toEqual([a.reveal[0]])
        expect(result!.reveal, where).toEqual([a.reveal[1]])
      }
    }
  })
})
