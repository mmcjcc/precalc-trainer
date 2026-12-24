/**
 * Classes and units. Home, the module page and Progress group by this file, not by
 * `ModuleDef.subject` (that field stays; other code still reads it).
 *
 * Adding a class is adding one entry to `COURSES`.
 * A course with no registered module in any unit is not shown anywhere.
 * A unit with no modules is still listed in the unit switcher, marked "coming soon",
 * until its `moduleIds` are filled in. Every module id here is one registered in
 * `src/content/modules`, or a parts-kit lesson of shared/lessons.ts that may still be on its way:
 * a lesson that is not registered is not shown, and a unit with nothing else is hidden (`shownUnits`),
 * never "coming soon". Each module belongs to exactly one unit.
 *
 * Home shows a unit's modules in `ModuleDef.order`, not in the order written below.
 */
import { STORE } from '@/edition'
import { isLessonId } from '@/shared/lessons'
import type { ModuleDef } from './types'
import { getModule, hasModule, MODULES, retiredTemplate } from './registry'
import { satOpen } from './sat/gate'
import { getSatSkill, SAT_DOMAINS, SAT_RW_DOMAINS } from './sat/skills'

export interface UnitDef {
  id: string
  /** Short name on the switcher, e.g. "Unit 1" or "Chapter 5". */
  label: string
  /** Rest of the switcher line, e.g. "Functions and their graphs". */
  title: string
  moduleIds: string[]
  /** Mixed review to offer on this unit's Home section, if one is registered. */
  reviewId?: string
}

export interface CourseDef {
  id: string
  /** Class name, e.g. "Honors Precalculus" (the store app, for any class, says "Precalculus"). */
  title: string
  /** Compact name, e.g. the module-page eyebrow. */
  short: string
  units: UnitDef[]
}

/**
 * sigFigs never names a chapter in its module comments (atoms says ch. 4, electrons
 * and quantum numbers say ch. 5, both matching the units below). Chapter 3 / Measurements
 * is the curriculum place for significant figures.
 */
export const COURSES: readonly CourseDef[] = [
  {
    id: 'precalc',
    title: STORE ? 'Precalculus' : 'Honors Precalculus',
    short: 'Precalculus',
    units: [
      {
        id: 'unit1',
        label: 'Unit 1',
        title: 'Functions and their graphs',
        reviewId: 'unit1',
        moduleIds: [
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
        ],
      },
      {
        id: 'unit2',
        label: 'Unit 2',
        title: 'Polynomial and rational functions',
        moduleIds: ['factoring', 'quadratics', 'optimization', 'polyDivision', 'polyZeros', 'rationalFns', 'signCharts', 'complexNums'],
      },
      {
        id: 'unit3',
        label: 'Unit 3',
        title: 'Exponential and logarithmic functions',
        moduleIds: ['logForms', 'logProperties', 'expLogEquations', 'expLogGraphs', 'expModels'],
      },
      {
        id: 'unit4',
        label: 'Unit 4',
        title: 'Trigonometric functions',
        moduleIds: ['angleMeasure', 'rightTriangle', 'unitCircle'],
      },
      {
        id: 'unit5',
        label: 'Unit 5',
        title: 'Graphs of the trigonometric functions',
        moduleIds: ['sinusoids', 'otherTrigGraphs', 'inverseTrig'],
      },
      {
        id: 'unit6',
        label: 'Unit 6',
        title: 'Analytic trigonometry',
        moduleIds: ['trigIdentities', 'trigFormulas', 'trigEquations'],
      },
      {
        id: 'unit7',
        label: 'Unit 7',
        title: 'Applications of trigonometry',
        moduleIds: ['obliqueTriangles', 'vectors', 'trigComplex'],
      },
      {
        id: 'unit8',
        label: 'Unit 8',
        title: 'Systems of equations and matrices',
        moduleIds: ['linearSystems', 'partialFractions', 'matrices'],
      },
      {
        id: 'unit9',
        label: 'Unit 9',
        title: 'Analytic geometry',
        moduleIds: ['conics', 'parametric', 'polar'],
      },
      {
        id: 'unit10',
        label: 'Unit 10',
        title: 'Sequences and series',
        moduleIds: ['sequences', 'binomialThm'],
      },
      {
        id: 'unit11',
        label: 'Unit 11',
        title: 'Limits and an introduction to calculus',
        moduleIds: ['limits', 'derivativeIntro'],
      },
    ],
  },
  {
    id: 'chemistry',
    title: 'Chemistry',
    short: 'Chemistry',
    units: [
      {
        id: 'ch2',
        label: 'Chapter 2',
        title: 'Matter and change',
        moduleIds: ['matter'],
      },
      {
        id: 'ch3',
        label: 'Chapter 3',
        title: 'Measurements',
        moduleIds: ['sigFigs', 'unitConversion'],
      },
      {
        id: 'ch4',
        label: 'Chapter 4',
        title: 'Atomic structure',
        moduleIds: ['atoms'],
      },
      {
        id: 'ch5',
        label: 'Chapter 5',
        title: 'Electrons in atoms',
        moduleIds: ['electrons', 'quantumNumbers'],
      },
      {
        id: 'ch6',
        label: 'Chapter 6',
        title: 'The periodic table',
        moduleIds: ['periodic'],
      },
      {
        id: 'ch7',
        label: 'Chapter 7',
        title: 'Chemical nomenclature',
        moduleIds: ['ionicNames', 'molecularAcids'],
      },
      {
        id: 'ch8',
        label: 'Chapter 8',
        title: 'Ionic and metallic bonding',
        moduleIds: ['ionicBonding'],
      },
      {
        id: 'ch9',
        label: 'Chapter 9',
        title: 'Covalent bonding',
        moduleIds: ['covalentBonding'],
      },
      {
        id: 'ch10',
        label: 'Chapter 10',
        title: 'The mole',
        moduleIds: ['moles', 'chemFormulas'],
      },
      {
        id: 'ch11',
        label: 'Chapter 11',
        title: 'Chemical reactions',
        moduleIds: ['reactions'],
      },
      {
        id: 'ch12',
        label: 'Chapter 12',
        title: 'Stoichiometry',
        moduleIds: ['stoichiometry', 'limitingReactants'],
      },
      {
        id: 'ch13',
        label: 'Chapter 13',
        title: 'States of matter',
        moduleIds: ['statesOfMatter', 'phaseChanges'],
      },
      {
        id: 'ch14',
        label: 'Chapter 14',
        title: 'The behavior of gases',
        moduleIds: ['gasLaws', 'idealGas'],
      },
      {
        id: 'ch15',
        label: 'Chapter 15',
        title: 'Water',
        moduleIds: ['aqueous'],
      },
      {
        id: 'ch16',
        label: 'Chapter 16',
        title: 'Solutions',
        moduleIds: ['solutions', 'colligative', 'netIonic'],
      },
      {
        id: 'ch17',
        label: 'Chapter 17',
        title: 'Thermochemistry',
        moduleIds: ['heatFlow', 'enthalpy'],
      },
      {
        id: 'ch18',
        label: 'Chapter 18',
        title: 'Kinetics',
        moduleIds: ['reactionRates'],
      },
      {
        id: 'ch19',
        label: 'Chapter 19',
        title: 'Equilibrium',
        moduleIds: ['equilibrium', 'solubilityProduct'],
      },
      {
        id: 'ch20',
        label: 'Chapter 20',
        title: 'Entropy and free energy',
        moduleIds: ['freeEnergy'],
      },
      {
        id: 'ch21',
        label: 'Chapter 21',
        title: 'Acids and bases',
        moduleIds: ['acidsBases', 'phScale', 'acidStrength', 'titration'],
      },
      {
        id: 'ch22',
        label: 'Chapter 22',
        title: 'Oxidation-reduction reactions',
        moduleIds: ['redox'],
      },
      {
        id: 'ch23',
        label: 'Chapter 23',
        title: 'Electrochemistry',
        moduleIds: ['electrochem'],
      },
      {
        id: 'ch24',
        label: 'Chapter 24',
        title: 'Nuclear chemistry',
        moduleIds: ['nuclear'],
      },
      {
        id: 'ch25',
        label: 'Chapter 25',
        title: 'Organic chemistry',
        moduleIds: ['hydrocarbons'],
      },
    ],
  },
  {
    id: 'geometry',
    title: STORE ? 'Geometry' : 'Honors Geometry',
    short: 'Geometry',
    units: [
      {
        id: 'g1',
        label: 'Unit 1',
        title: 'Tools of geometry',
        moduleIds: ['geoSegments', 'geoAngles'],
      },
      {
        id: 'g2',
        label: 'Unit 2',
        title: 'Reasoning and proof',
        moduleIds: ['geoLogic', 'geoProof'],
      },
      {
        id: 'g3',
        label: 'Unit 3',
        title: 'Parallel and perpendicular lines',
        moduleIds: ['geoParallel', 'geoPolygonAngles'],
      },
      {
        id: 'g4',
        label: 'Unit 4',
        title: 'Triangles',
        moduleIds: ['geoCongruence', 'geoIsosceles', 'geoTriangleProofs', 'geoTriangleSegments', 'geoTriangleInequalities'],
      },
      {
        id: 'g5',
        label: 'Unit 5',
        title: 'Quadrilaterals',
        moduleIds: ['geoParallelograms', 'geoSpecialQuads', 'geoTrapezoids', 'geoQuadProofs'],
      },
      {
        id: 'g6',
        label: 'Unit 6',
        title: 'Similarity',
        moduleIds: ['geoRatios', 'geoSimilarTriangles', 'geoProportionalParts', 'geoSimilarProofs'],
      },
      {
        id: 'g7',
        label: 'Unit 7',
        title: 'Right triangles',
        moduleIds: ['geoRightSimilar', 'geoPythagorean', 'geoSpecialRight', 'geoTrigRatios', 'geoElevDepress'],
      },
      {
        id: 'g8',
        label: 'Unit 8',
        title: 'Circles',
        moduleIds: ['geoTangentChords', 'geoCircleAngles', 'geoCircleMeasures', 'geoLoci'],
      },
      {
        id: 'g9',
        label: 'Unit 9',
        title: 'Areas of plane figures',
        moduleIds: ['geoPolygonArea', 'geoCircleArea', 'geoAreaRatios'],
      },
      {
        id: 'g10',
        label: 'Unit 10',
        title: 'Surface area and volume',
        moduleIds: ['geoPrismsPyramids', 'geoRoundSolids', 'geoSimilarSolids'],
      },
      {
        id: 'g11',
        label: 'Unit 11',
        title: 'Coordinate geometry',
        moduleIds: ['geoCoordinate', 'geoCoordProofs'],
      },
      {
        id: 'g12',
        label: 'Unit 12',
        title: 'Transformations',
        moduleIds: ['geoTransform', 'geoSymmetry'],
      },
    ],
  },
  {
    id: 'sat',
    // With the new SAT practice this class has both sections, except in the store app, which is math only.
    get title() {
      return satOpen() && !STORE ? 'SAT Prep' : 'SAT Math Prep'
    },
    short: 'SAT',
    units: [
      {
        id: 'sat-algebra',
        label: 'Domain 1',
        title: 'Algebra',
        reviewId: 'sat-algebra',
        moduleIds: [],
      },
      {
        id: 'sat-advanced-math',
        label: 'Domain 2',
        title: 'Advanced Math',
        reviewId: 'sat-advanced-math',
        moduleIds: [],
      },
      {
        id: 'sat-data-analysis',
        label: 'Domain 3',
        title: 'Problem-Solving and Data Analysis',
        reviewId: 'sat-data-analysis',
        moduleIds: [],
      },
      {
        id: 'sat-geometry-trig',
        label: 'Domain 4',
        title: 'Geometry and Trigonometry',
        reviewId: 'sat-geometry-trig',
        moduleIds: [],
      },
    ],
  },
  {
    id: 'satrw',
    title: 'SAT Reading & Writing',
    short: 'SAT R&W',
    units: [
      {
        id: 'satrw-info',
        label: 'Domain 1',
        title: 'Information and Ideas',
        moduleIds: [],
      },
      {
        id: 'satrw-craft',
        label: 'Domain 2',
        title: 'Craft and Structure',
        moduleIds: [],
      },
      {
        id: 'satrw-expression',
        label: 'Domain 3',
        title: 'Expression of Ideas',
        moduleIds: ['rwTransitions'],
      },
      {
        id: 'satrw-conventions',
        label: 'Domain 4',
        title: 'Standard English Conventions',
        moduleIds: ['rwBoundaries', 'rwFormSense'],
      },
    ],
  },
]

export function getCourse(id: string): CourseDef | undefined {
  return COURSES.find((course) => course.id === id)
}

/** The class and unit that list this module, or null when none does. */
export function courseOfModule(moduleId: string): { course: CourseDef; unit: UnitDef } | null {
  for (const course of COURSES) {
    for (const unit of course.units) {
      if (unit.moduleIds.includes(moduleId)) return { course, unit }
    }
  }
  return null
}

/**
 * The class and unit that own this problem-type id (a template id). A skill that is
 * not a registered template — a drill family, an id no longer known — returns null. A retired
 * type (`retireTemplate`) keeps its class, so its history stays where it was. A SAT question's skill
 * (`sat:<skill id>`) belongs to its domain's unit in one of the two SAT classes.
 */
export function courseOfSkill(skill: string): { course: CourseDef; unit: UnitDef } | null {
  if (skill.startsWith('sat:')) {
    const def = getSatSkill(skill.slice(4))
    const domain = def && [...SAT_DOMAINS, ...SAT_RW_DOMAINS].find((d) => d.id === def.domainId)
    for (const course of COURSES) {
      const unit = course.units.find((u) => u.id === domain?.unitId)
      if (unit) return { course, unit }
    }
    return null
  }
  const old = retiredTemplate(skill)
  if (old) return courseOfModule(old.moduleId)
  for (const mod of MODULES) {
    if (mod.templates.some((template) => template.id === skill)) return courseOfModule(mod.id)
  }
  return null
}

/** Units that currently have at least one registered module, in registry order. */
export function unitsWithModules(course: CourseDef): UnitDef[] {
  return course.units.filter((unit) => unit.moduleIds.some((id) => hasModule(id)))
}

/**
 * The units the switcher lists: all of them, but not one whose every module is a lesson still being written. Its place in
 * the course is planned here before the lesson arrives, and a student should not see a promise.
 */
export function shownUnits(course: CourseDef): UnitDef[] {
  return course.units.filter((unit) => unit.moduleIds.length === 0 || unit.moduleIds.some((id) => hasModule(id) || !isLessonId(id)))
}

/** Registered modules in a unit, sorted by `ModuleDef.order` (Home's order). */
export function modulesInUnit(unit: UnitDef): ModuleDef[] {
  const mods: ModuleDef[] = []
  for (const id of unit.moduleIds) {
    if (hasModule(id)) mods.push(getModule(id))
  }
  mods.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
  return mods
}
