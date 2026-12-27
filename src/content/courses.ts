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
import { EXAM } from '@/appInfo'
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
 * A chemistry unit. The family's class goes through its textbook, so its units have the book's numbers and titles. The
 * store app belongs to no book: it counts its own units and has its own titles. The ids are the same in both, because
 * saved work is filed under them.
 */
const chem = (chapter: number, title: string, storeTitle: string, moduleIds: string[]): UnitDef => ({
  id: `ch${chapter}`,
  label: STORE ? `Unit ${chapter - 1}` : `Chapter ${chapter}`,
  title: STORE ? storeTitle : title,
  moduleIds,
})

/**
 * A part of the exam, with its name from sat/skills.ts. The family site says "Domain", as the College Board does; the
 * store app has its own words.
 */
const part = (n: number, unitId: string, moduleIds: string[] = []): UnitDef => {
  const math = SAT_DOMAINS.find((d) => d.unitId === unitId)
  const def = math ?? SAT_RW_DOMAINS.find((d) => d.unitId === unitId)
  if (!def) throw new Error(`courses: no part of the exam is called ${unitId}`)
  return { id: unitId, label: STORE ? `Part ${n}` : `Domain ${n}`, title: def.title, ...(math ? { reviewId: math.reviewId } : {}), moduleIds }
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
        title: 'Limits and a first look at calculus',
        moduleIds: ['limits', 'derivativeIntro'],
      },
    ],
  },
  {
    id: 'chemistry',
    title: 'Chemistry',
    short: 'Chemistry',
    units: [
      chem(2, 'Matter and change', 'Matter and how it changes', ['matter']),
      chem(3, 'Measurements', 'Measuring and units', ['sigFigs', 'unitConversion']),
      chem(4, 'Atomic structure', 'Inside the atom', ['atoms']),
      chem(5, 'Electrons in atoms', 'Electrons and light', ['electrons', 'quantumNumbers']),
      chem(6, 'The periodic table', 'Reading the periodic table', ['periodic']),
      chem(7, 'Chemical nomenclature', 'Names and formulas', ['ionicNames', 'molecularAcids']),
      chem(8, 'Ionic and metallic bonding', 'Ionic bonds and metals', ['ionicBonding']),
      chem(9, 'Covalent bonding', 'Covalent bonds and shapes', ['covalentBonding']),
      chem(10, 'The mole', 'Moles and percent composition', ['moles', 'chemFormulas']),
      chem(11, 'Chemical reactions', 'Writing and balancing equations', ['reactions']),
      chem(12, 'Stoichiometry', 'Stoichiometry and limiting reactants', ['stoichiometry', 'limitingReactants']),
      chem(13, 'States of matter', 'Solids, liquids and phase changes', ['statesOfMatter', 'phaseChanges']),
      chem(14, 'The behavior of gases', 'Gas laws', ['gasLaws', 'idealGas']),
      chem(15, 'Water', 'Dissolving in water', ['aqueous']),
      chem(16, 'Solutions', 'Concentration and precipitates', ['solutions', 'colligative', 'netIonic']),
      chem(17, 'Thermochemistry', 'Heat and enthalpy', ['heatFlow', 'enthalpy']),
      chem(18, 'Kinetics', 'Reaction rates', ['reactionRates']),
      chem(19, 'Equilibrium', 'Equilibrium and solubility', ['equilibrium', 'solubilityProduct']),
      chem(20, 'Entropy and free energy', 'Free energy and entropy', ['freeEnergy']),
      chem(21, 'Acids and bases', 'Acids, bases and pH', ['acidsBases', 'phScale', 'acidStrength', 'titration']),
      chem(22, 'Oxidation-reduction reactions', 'Redox reactions', ['redox']),
      chem(23, 'Electrochemistry', 'Electrochemical cells', ['electrochem']),
      chem(24, 'Nuclear chemistry', 'Nuclear reactions and half-life', ['nuclear']),
      chem(25, 'Organic chemistry', 'Carbon compounds', ['hydrocarbons']),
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
    // With the new SAT practice this class has both sections.
    get title() {
      return STORE || satOpen() ? EXAM.prep : 'SAT Math Prep'
    },
    short: EXAM.short,
    units: [
      part(1, 'sat-algebra'),
      part(2, 'sat-advanced-math'),
      part(3, 'sat-data-analysis'),
      part(4, 'sat-geometry-trig'),
    ],
  },
  {
    id: 'satrw',
    title: EXAM.reading,
    short: EXAM.readingShort,
    units: [
      part(1, 'satrw-info'),
      part(2, 'satrw-craft'),
      part(3, 'satrw-expression', ['rwTransitions']),
      part(4, 'satrw-conventions', ['rwBoundaries', 'rwFormSense']),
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
