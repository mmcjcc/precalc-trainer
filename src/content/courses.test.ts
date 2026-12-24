import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getReview } from './reviews'
import { hasModule, MODULES } from './registry'
import { COURSES, courseOfModule, courseOfSkill, getCourse, modulesInUnit, shownUnits, unitsWithModules, type CourseDef, type UnitDef } from './courses'
import { isLessonId } from '@/shared/lessons'

import './modules'
import { setSatGateForTests } from './sat/gate'

// The SAT class's name changes with the new practice (session/sat/around.test.ts).
beforeAll(() => setSatGateForTests(false))
afterAll(() => setSatGateForTests(null))

/**
 * The literal lists below are the classes as they were before the parts kit: these are still here, in this order. The
 * lessons added since are checked by rule (content/lessons/lessons.test.ts), so two new lessons never meet in this file.
 */
function before(course: CourseDef | undefined): UnitDef[] {
  return course!.units
    .map((unit) => ({ ...unit, moduleIds: unit.moduleIds.filter((id) => !isLessonId(id)), all: unit.moduleIds.length }))
    .filter((unit) => unit.moduleIds.length > 0 || unit.all === 0)
    .map(({ all: _all, ...unit }) => unit)
}

describe('course registry', () => {
  it('puts every registered module in exactly one unit of exactly one course', () => {
    const seen = new Map<string, string>()
    for (const course of COURSES) {
      for (const unit of course.units) {
        for (const id of unit.moduleIds) {
          expect(seen.has(id)).toBe(false)
          // A lesson may have its place in a class before it is written.
          if (!hasModule(id)) expect(isLessonId(id), id).toBe(true)
          else seen.set(id, `${course.id}/${unit.id}`)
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
    expect(before(sat).map((u) => [u.id, u.title, u.moduleIds])).toEqual([
      ['sat-algebra', 'Algebra', []],
      ['sat-advanced-math', 'Advanced Math', []],
      ['sat-data-analysis', 'Problem-Solving and Data Analysis', []],
      ['sat-geometry-trig', 'Geometry and Trigonometry', []],
    ])
    for (const unit of before(sat)) {
      expect(modulesInUnit(unit)).toEqual([])
    }
    const satrw = getCourse('satrw')
    expect(satrw?.title).toBe('SAT Reading & Writing')
    expect(satrw?.short).toBe('SAT R&W')
    expect(before(satrw).filter((u) => u.moduleIds.length > 0).map((u) => u.id)).toEqual(['satrw-expression', 'satrw-conventions'])
  })

  it('sorts a unit by module order and skips units that have no modules', () => {
    const precalc = getCourse('precalc')
    const chemistry = getCourse('chemistry')
    expect(precalc).toBeTruthy()
    expect(chemistry).toBeTruthy()
    const precalcUnits = before(precalc)
    const chemistryUnits = before(chemistry)
    expect(modulesInUnit(precalcUnits[0]!).map((m) => m.id)).toEqual([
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
    expect(modulesInUnit(precalcUnits[1]!).map((m) => m.id)).toEqual([
      'factoring',
      'quadratics',
      'optimization',
      'polyDivision',
      'polyZeros',
      'rationalFns',
      'signCharts',
      'complexNums',
    ])
    expect(modulesInUnit(precalcUnits[2]!).map((m) => m.id)).toEqual([
      'logForms',
      'logProperties',
      'expLogEquations',
      'expLogGraphs',
      'expModels',
    ])
    expect(precalcUnits[2]).toMatchObject({ id: 'unit3', label: 'Unit 3', title: 'Exponential and logarithmic functions' })
    expect(modulesInUnit(precalcUnits[3]!).map((m) => m.id)).toEqual(['angleMeasure', 'rightTriangle', 'unitCircle'])
    expect(precalcUnits[3]).toMatchObject({ id: 'unit4', label: 'Unit 4', title: 'Trigonometric functions' })
    expect(modulesInUnit(precalcUnits[4]!).map((m) => m.id)).toEqual(['sinusoids', 'otherTrigGraphs', 'inverseTrig'])
    expect(precalcUnits[4]).toMatchObject({ id: 'unit5', label: 'Unit 5', title: 'Graphs of the trigonometric functions' })
    expect(modulesInUnit(precalcUnits[5]!).map((m) => m.id)).toEqual(['trigIdentities', 'trigFormulas', 'trigEquations'])
    expect(precalcUnits[5]).toMatchObject({ id: 'unit6', label: 'Unit 6', title: 'Analytic trigonometry' })
    expect(modulesInUnit(precalcUnits[6]!).map((m) => m.id)).toEqual(['obliqueTriangles'])
    expect(precalcUnits[6]).toMatchObject({ id: 'unit7', label: 'Unit 7', title: 'Applications of trigonometry' })
    expect(precalcUnits.map((u) => u.id)).toEqual(['unit1', 'unit2', 'unit3', 'unit4', 'unit5', 'unit6', 'unit7'])


    expect(chemistryUnits.map((u) => [u.id, u.moduleIds])).toEqual([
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
    const ch7 = chemistryUnits[4]!
    expect([ch7.label, ch7.title]).toEqual(['Chapter 7', 'Chemical nomenclature'])
    expect(modulesInUnit(ch7).map((m) => m.id)).toEqual(['ionicNames', 'molecularAcids'])
    const ch8 = chemistryUnits[5]!
    expect([ch8.label, ch8.title]).toEqual(['Chapter 8', 'Ionic and metallic bonding'])
    expect(modulesInUnit(ch8).map((m) => m.id)).toEqual(['ionicBonding'])
    const ch9 = chemistryUnits[6]!
    expect([ch9.label, ch9.title]).toEqual(['Chapter 9', 'Covalent bonding'])
    expect(modulesInUnit(ch9).map((m) => m.id)).toEqual(['covalentBonding'])
    const ch10 = chemistryUnits[7]!
    expect([ch10.label, ch10.title]).toEqual(['Chapter 10', 'The mole'])
    expect(modulesInUnit(ch10).map((m) => m.id)).toEqual(['moles', 'chemFormulas'])
    const ch11 = chemistryUnits.find((u) => u.id === 'ch11')!
    expect([ch11.label, ch11.title]).toEqual(['Chapter 11', 'Chemical reactions'])
    expect(modulesInUnit(ch11).map((m) => m.id)).toEqual(['reactions'])
    const geometry = getCourse('geometry')
    const geometryUnits = before(geometry)
    expect(geometryUnits.map((u) => [u.id, u.label, u.title, u.moduleIds])).toEqual([
      ['g1', 'Unit 1', 'Tools of geometry', ['geoSegments', 'geoAngles']],
      ['g2', 'Unit 2', 'Reasoning and proof', ['geoLogic', 'geoProof']],
      ['g3', 'Unit 3', 'Parallel and perpendicular lines', ['geoParallel', 'geoPolygonAngles']],
      ['g4', 'Unit 4', 'Congruent triangles', ['geoCongruence', 'geoIsosceles', 'geoTriangleProofs']],
      ['g5', 'Unit 5', 'Quadrilaterals', ['geoParallelograms', 'geoSpecialQuads', 'geoTrapezoids', 'geoQuadProofs']],
      ['g6', 'Unit 6', 'Similarity', ['geoRatios', 'geoSimilarTriangles', 'geoProportionalParts', 'geoSimilarProofs']],
      ['g7', 'Unit 7', 'Right triangles', ['geoRightSimilar', 'geoPythagorean', 'geoSpecialRight', 'geoTrigRatios', 'geoElevDepress']],
      ['g8', 'Unit 8', 'Circles', ['geoTangentChords', 'geoCircleAngles', 'geoCircleMeasures']],
      ['g9', 'Unit 9', 'Areas of plane figures', ['geoPolygonArea', 'geoCircleArea', 'geoAreaRatios']],
      ['g10', 'Unit 10', 'Surface area and volume', ['geoPrismsPyramids']],
      ['g11', 'Unit 11', 'Coordinate geometry', ['geoCoordinate']],
      ['g12', 'Unit 12', 'Transformations', ['geoTransform']],
    ])
    expect(modulesInUnit(geometryUnits[0]!).map((m) => m.id)).toEqual(['geoSegments', 'geoAngles'])
    expect(modulesInUnit(geometryUnits[1]!).map((m) => m.id)).toEqual(['geoLogic', 'geoProof'])
    expect(modulesInUnit(geometryUnits[2]!).map((m) => m.id)).toEqual(['geoParallel', 'geoPolygonAngles'])
    expect(modulesInUnit(geometryUnits[3]!).map((m) => m.id)).toEqual(['geoCongruence', 'geoIsosceles', 'geoTriangleProofs'])
    expect(modulesInUnit(geometryUnits[4]!).map((m) => m.id)).toEqual(['geoParallelograms', 'geoSpecialQuads', 'geoTrapezoids', 'geoQuadProofs'])
    expect(modulesInUnit(geometryUnits[5]!).map((m) => m.id)).toEqual(['geoRatios', 'geoSimilarTriangles', 'geoProportionalParts', 'geoSimilarProofs'])
    expect(modulesInUnit(geometryUnits[6]!).map((m) => m.id)).toEqual(['geoRightSimilar', 'geoPythagorean', 'geoSpecialRight', 'geoTrigRatios', 'geoElevDepress'])
    expect(modulesInUnit(geometryUnits[7]!).map((m) => m.id)).toEqual(['geoTangentChords', 'geoCircleAngles', 'geoCircleMeasures'])
    expect(modulesInUnit(geometryUnits[8]!).map((m) => m.id)).toEqual(['geoPolygonArea', 'geoCircleArea', 'geoAreaRatios'])
    expect(modulesInUnit(geometryUnits[9]!).map((m) => m.id)).toEqual(['geoPrismsPyramids'])
    expect(modulesInUnit(geometryUnits[10]!).map((m) => m.id)).toEqual(['geoCoordinate'])
    expect(modulesInUnit(geometryUnits[11]!).map((m) => m.id)).toEqual(['geoTransform'])
    expect(precalcUnits[0]!.reviewId).toBe('unit1')
    expect(precalcUnits[1]!.reviewId).toBeUndefined()
    expect(precalcUnits[2]!.reviewId).toBeUndefined()
    expect(precalcUnits[3]!.reviewId).toBeUndefined()
    expect(precalcUnits[4]!.reviewId).toBeUndefined()
  })

  it('lists the units of a class in class order', () => {
    // Two batches of lessons can each bring a new unit, and a merge joins them in either order.
    for (const id of ['precalc', 'chemistry', 'geometry']) {
      const numbers = getCourse(id)!.units.map((u) => Number(/^(?:Unit|Chapter) (\d+)$/.exec(u.label)![1]))
      expect(numbers, id).toEqual([...numbers].sort((a, b) => a - b))
      expect(new Set(numbers).size, id).toBe(numbers.length)
    }
  })

  it('hides a unit whose lessons are still being written, and only that', () => {
    const unit = (id: string, moduleIds: string[]): UnitDef => ({ id, label: id, title: id, moduleIds })
    const written = MODULES[0]!.id
    const lesson = COURSES.flatMap((c) => c.units.flatMap((u) => u.moduleIds)).find((id) => isLessonId(id) && !hasModule(id))
    const units = [unit('empty', []), unit('ready', [written]), ...(lesson ? [unit('coming', [lesson]), unit('partly', [lesson, written])] : [])]
    const course: CourseDef = { id: 'c', title: 'C', short: 'C', units }
    expect(shownUnits(course).map((u) => u.id)).toEqual(lesson ? ['empty', 'ready', 'partly'] : ['empty', 'ready'])
    // No class shows a unit with nothing in it but a promise.
    for (const c of COURSES) for (const u of shownUnits(c)) if (u.moduleIds.length > 0) expect(modulesInUnit(u).length, `${c.id}/${u.id}`).toBeGreaterThan(0)
    expect(unitsWithModules(course).map((u) => u.id)).toEqual(lesson ? ['ready', 'partly'] : ['ready'])
  })
})
