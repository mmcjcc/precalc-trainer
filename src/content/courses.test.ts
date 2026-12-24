import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getReview } from './reviews'
import { hasModule, MODULES } from './registry'
import { COURSES, courseOfModule, courseOfSkill, getCourse, modulesInUnit, unitsWithModules } from './courses'

import './modules'
import { setSatGateForTests } from './sat/gate'

// The SAT class's name changes with the new practice (session/sat/around.test.ts).
beforeAll(() => setSatGateForTests(false))
afterAll(() => setSatGateForTests(null))

describe('course registry', () => {
  it('puts every registered module in exactly one unit of exactly one course', () => {
    const seen = new Map<string, string>()
    for (const course of COURSES) {
      for (const unit of course.units) {
        for (const id of unit.moduleIds) {
          expect(seen.has(id)).toBe(false)
          expect(hasModule(id)).toBe(true)
          seen.set(id, `${course.id}/${unit.id}`)
        }
      }
    }
    expect([...seen.keys()].sort()).toEqual(MODULES.map((m) => m.id).sort())
    for (const mod of MODULES) {
      const hit = courseOfModule(mod.id)
      expect(hit).not.toBeNull()
      expect(`${hit!.course.id}/${hit!.unit.id}`).toBe(seen.get(mod.id))
      for (const template of mod.templates) {
        const bySkill = courseOfSkill(template.id)
        expect(bySkill?.course.id).toBe(hit!.course.id)
        expect(bySkill?.unit.id).toBe(hit!.unit.id)
      }
    }
    expect(courseOfModule('not-a-module')).toBeNull()
    expect(courseOfSkill('not-a-skill')).toBeNull()
  })

  it('uses unique ids, and every review id is a real review', () => {
    const courseIds = COURSES.map((c) => c.id)
    expect(new Set(courseIds).size).toBe(courseIds.length)
    const unitIds = COURSES.flatMap((c) => c.units.map((u) => u.id))
    expect(new Set(unitIds).size).toBe(unitIds.length)
    for (const course of COURSES) {
      expect(getCourse(course.id)).toBe(course)
      for (const unit of course.units) {
        if (unit.reviewId) expect(getReview(unit.reviewId)).toBeTruthy()
      }
    }
    expect(getCourse('geometry')?.title).toBe('Honors Geometry')
    expect(getCourse('geometry')?.short).toBe('Geometry')
    const sat = getCourse('sat')
    expect(sat?.title).toBe('SAT Math Prep')
    expect(sat?.short).toBe('SAT')
    expect(sat?.units.map((u) => [u.id, u.title, u.moduleIds])).toEqual([
      ['sat-algebra', 'Algebra', []],
      ['sat-advanced-math', 'Advanced Math', []],
      ['sat-data-analysis', 'Problem-Solving and Data Analysis', []],
      ['sat-geometry-trig', 'Geometry and Trigonometry', []],
    ])
    expect(unitsWithModules(sat!)).toEqual([])
    for (const unit of sat!.units) {
      expect(modulesInUnit(unit)).toEqual([])
    }
    const satrw = getCourse('satrw')
    expect(satrw?.title).toBe('SAT Reading & Writing')
    expect(satrw?.short).toBe('SAT R&W')
    expect(unitsWithModules(satrw!).map((u) => u.id)).toEqual(['satrw-expression', 'satrw-conventions'])
  })

  it('sorts a unit by module order and skips units that have no modules', () => {
    const precalc = getCourse('precalc')
    const chemistry = getCourse('chemistry')
    expect(precalc).toBeTruthy()
    expect(chemistry).toBeTruthy()
    expect(modulesInUnit(precalc!.units[0]!).map((m) => m.id)).toEqual([
      'numberLine',
      'graphFeatures',
      'domainRange',
      'composition',
      'functionOps',
      'transformations',
      'piecewiseRate',
      'inequalities',
      'evenOdd',
      'inverses',
      'propertiesDrill',
      'diffQuotient',
    ])
    expect(modulesInUnit(precalc!.units[1]!).map((m) => m.id)).toEqual([
      'factoring',
      'quadratics',
      'optimization',
      'polyDivision',
      'polyZeros',
      'rationalFns',
      'signCharts',
      'complexNums',
    ])
    expect(modulesInUnit(precalc!.units[2]!).map((m) => m.id)).toEqual([
      'logForms',
      'logProperties',
      'expLogEquations',
      'expLogGraphs',
      'expModels',
    ])
    expect(precalc!.units[2]).toMatchObject({ id: 'unit3', label: 'Unit 3', title: 'Exponential and logarithmic functions' })
    expect(modulesInUnit(precalc!.units[3]!).map((m) => m.id)).toEqual(['angleMeasure', 'rightTriangle', 'unitCircle'])
    expect(precalc!.units[3]).toMatchObject({ id: 'unit4', label: 'Unit 4', title: 'Trigonometric functions' })
    expect(modulesInUnit(precalc!.units[4]!).map((m) => m.id)).toEqual(['sinusoids', 'otherTrigGraphs', 'inverseTrig'])
    expect(precalc!.units[4]).toMatchObject({ id: 'unit5', label: 'Unit 5', title: 'Graphs of the trigonometric functions' })
    expect(modulesInUnit(precalc!.units[5]!).map((m) => m.id)).toEqual(['trigIdentities', 'trigFormulas', 'trigEquations'])
    expect(precalc!.units[5]).toMatchObject({ id: 'unit6', label: 'Unit 6', title: 'Analytic trigonometry' })
    expect(modulesInUnit(precalc!.units[6]!).map((m) => m.id)).toEqual(['obliqueTriangles'])
    expect(precalc!.units[6]).toMatchObject({ id: 'unit7', label: 'Unit 7', title: 'Applications of trigonometry' })
    expect(unitsWithModules(precalc!).map((u) => u.id)).toEqual(['unit1', 'unit2', 'unit3', 'unit4', 'unit5', 'unit6', 'unit7'])
    expect(precalc!.units.map((u) => u.id)).toEqual(['unit1', 'unit2', 'unit3', 'unit4', 'unit5', 'unit6', 'unit7'])


    expect(unitsWithModules(chemistry!).map((u) => u.id)).toEqual(['ch3', 'ch4', 'ch5', 'ch6', 'ch7', 'ch8', 'ch9', 'ch10', 'ch11'])
    expect(chemistry!.units.map((u) => [u.id, u.moduleIds])).toEqual([
      ['ch3', ['sigFigs']],
      ['ch4', ['atoms']],
      ['ch5', ['electrons', 'quantumNumbers']],
      ['ch6', ['periodic']],
      ['ch7', ['ionicNames', 'molecularAcids']],
      ['ch8', ['ionicBonding']],
      ['ch9', ['covalentBonding']],
      ['ch10', ['moles', 'chemFormulas']],
      ['ch11', ['reactions']],
    ])
    const ch7 = chemistry!.units[4]!
    expect([ch7.label, ch7.title]).toEqual(['Chapter 7', 'Chemical nomenclature'])
    expect(modulesInUnit(ch7).map((m) => m.id)).toEqual(['ionicNames', 'molecularAcids'])
    const ch8 = chemistry!.units[5]!
    expect([ch8.label, ch8.title]).toEqual(['Chapter 8', 'Ionic and metallic bonding'])
    expect(modulesInUnit(ch8).map((m) => m.id)).toEqual(['ionicBonding'])
    const ch9 = chemistry!.units[6]!
    expect([ch9.label, ch9.title]).toEqual(['Chapter 9', 'Covalent bonding'])
    expect(modulesInUnit(ch9).map((m) => m.id)).toEqual(['covalentBonding'])
    const ch10 = chemistry!.units[7]!
    expect([ch10.label, ch10.title]).toEqual(['Chapter 10', 'The mole'])
    expect(modulesInUnit(ch10).map((m) => m.id)).toEqual(['moles', 'chemFormulas'])
    const ch11 = chemistry!.units.find((u) => u.id === 'ch11')!
    expect([ch11.label, ch11.title]).toEqual(['Chapter 11', 'Chemical reactions'])
    expect(modulesInUnit(ch11).map((m) => m.id)).toEqual(['reactions'])
    const geometry = getCourse('geometry')
    expect(geometry?.units.map((u) => [u.id, u.label, u.title, u.moduleIds])).toEqual([
      ['g1', 'Unit 1', 'Tools of geometry', ['geoSegments', 'geoAngles']],
      ['g2', 'Unit 2', 'Reasoning and proof', ['geoLogic', 'geoProof']],
      ['g3', 'Unit 3', 'Parallel and perpendicular lines', ['geoParallel', 'geoPolygonAngles']],
      ['g4', 'Unit 4', 'Congruent triangles', ['geoCongruence', 'geoIsosceles', 'geoTriangleProofs']],
      ['g5', 'Unit 5', 'Quadrilaterals', ['geoParallelograms', 'geoSpecialQuads', 'geoTrapezoids']],
      ['g6', 'Unit 6', 'Similarity', ['geoRatios', 'geoSimilarTriangles', 'geoProportionalParts']],
      ['g7', 'Unit 7', 'Right triangles', ['geoRightSimilar', 'geoPythagorean', 'geoSpecialRight', 'geoTrigRatios', 'geoElevDepress']],
      ['g8', 'Unit 8', 'Circles', ['geoTangentChords', 'geoCircleAngles', 'geoCircleMeasures']],
      ['g9', 'Unit 9', 'Areas of plane figures', ['geoPolygonArea', 'geoCircleArea', 'geoAreaRatios']],
      ['g10', 'Unit 10', 'Surface area and volume', ['geoPrismsPyramids']],
      ['g11', 'Unit 11', 'Coordinate geometry', ['geoCoordinate']],
      ['g12', 'Unit 12', 'Transformations', ['geoTransform']],
    ])
    expect(unitsWithModules(geometry!).map((u) => u.id)).toEqual(['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9', 'g10', 'g11', 'g12'])
    expect(modulesInUnit(geometry!.units[0]!).map((m) => m.id)).toEqual(['geoSegments', 'geoAngles'])
    expect(modulesInUnit(geometry!.units[1]!).map((m) => m.id)).toEqual(['geoLogic', 'geoProof'])
    expect(modulesInUnit(geometry!.units[2]!).map((m) => m.id)).toEqual(['geoParallel', 'geoPolygonAngles'])
    expect(modulesInUnit(geometry!.units[3]!).map((m) => m.id)).toEqual(['geoCongruence', 'geoIsosceles', 'geoTriangleProofs'])
    expect(modulesInUnit(geometry!.units[4]!).map((m) => m.id)).toEqual(['geoParallelograms', 'geoSpecialQuads', 'geoTrapezoids'])
    expect(modulesInUnit(geometry!.units[5]!).map((m) => m.id)).toEqual(['geoRatios', 'geoSimilarTriangles', 'geoProportionalParts'])
    expect(modulesInUnit(geometry!.units[6]!).map((m) => m.id)).toEqual(['geoRightSimilar', 'geoPythagorean', 'geoSpecialRight', 'geoTrigRatios', 'geoElevDepress'])
    expect(modulesInUnit(geometry!.units[7]!).map((m) => m.id)).toEqual(['geoTangentChords', 'geoCircleAngles', 'geoCircleMeasures'])
    expect(modulesInUnit(geometry!.units[8]!).map((m) => m.id)).toEqual(['geoPolygonArea', 'geoCircleArea', 'geoAreaRatios'])
    expect(modulesInUnit(geometry!.units[9]!).map((m) => m.id)).toEqual(['geoPrismsPyramids'])
    expect(modulesInUnit(geometry!.units[10]!).map((m) => m.id)).toEqual(['geoCoordinate'])
    expect(modulesInUnit(geometry!.units[11]!).map((m) => m.id)).toEqual(['geoTransform'])
    expect(precalc!.units[0]!.reviewId).toBe('unit1')
    expect(precalc!.units[1]!.reviewId).toBeUndefined()
    expect(precalc!.units[2]!.reviewId).toBeUndefined()
    expect(precalc!.units[3]!.reviewId).toBeUndefined()
    expect(precalc!.units[4]!.reviewId).toBeUndefined()
  })
})
