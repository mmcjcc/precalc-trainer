/**
 * The lessons built with the parts kit (content/parts), in the order they were added.
 *
 * A lesson is one folder, `content/lessons/<id>/`; this list is what makes its id a ModuleId and its mistakes' ids
 * ErrorPatternIds, and it fixes the order in which its monsters join their species. So: append only, never reorder and
 * never reuse a prefix, or a monster a student has already caught changes its looks.
 *
 * A folder that only adds problem types to modules that exist already lists those modules in `extends`. Its id is then no
 * module and has no place in a class: `{ id: 'precalcGaps', prefix: 'gap', extends: ['polyZeros', 'expModels'] }`.
 */
export const LESSONS = [
  { id: 'vectors', prefix: 'vec' },
  { id: 'trigComplex', prefix: 'zt' },
  { id: 'parametric', prefix: 'pa' },
  { id: 'polar', prefix: 'po' },
  { id: 'conics', prefix: 'cn' },
  { id: 'precalcGaps', prefix: 'gap', extends: ['polyZeros', 'expModels', 'angleMeasure', 'obliqueTriangles'] },
  { id: 'stoichiometry', prefix: 'sto' },
  { id: 'limitingReactants', prefix: 'lr' },
  { id: 'gasLaws', prefix: 'gas' },
  { id: 'idealGas', prefix: 'ig' },
  { id: 'aqueous', prefix: 'aq' },
  { id: 'solutions', prefix: 'sn' },
  { id: 'colligative', prefix: 'co' },
  { id: 'netIonic', prefix: 'ni' },
  { id: 'heatFlow', prefix: 'th' },
  { id: 'enthalpy', prefix: 'he' },
  { id: 'matter', prefix: 'mt' },
  { id: 'unitConversion', prefix: 'ms' },
  { id: 'statesOfMatter', prefix: 'sm' },
  { id: 'phaseChanges', prefix: 'phc' },
  { id: 'reactionRates', prefix: 'kr' },
  { id: 'redox', prefix: 'ox' },
  { id: 'electrochem', prefix: 'vc' },
  { id: 'linearSystems', prefix: 'sy' },
  { id: 'partialFractions', prefix: 'pf' },
  { id: 'matrices', prefix: 'mx' },
  { id: 'sequences', prefix: 'sq' },
  { id: 'binomialThm', prefix: 'bn' },
  { id: 'trigMore', prefix: 'tm', extends: ['trigEquations', 'trigFormulas'] },
  { id: 'limits', prefix: 'lm' },
  { id: 'derivativeIntro', prefix: 'dv' },
  { id: 'geoTriangleSegments', prefix: 'gts' },
  { id: 'geoTriangleInequalities', prefix: 'gti' },
  { id: 'geoLoci', prefix: 'glo' },
  { id: 'geoRoundSolids', prefix: 'grs' },
  { id: 'geoSimilarSolids', prefix: 'gss' },
  { id: 'geoCoordProofs', prefix: 'gcp' },
  { id: 'geoSymmetry', prefix: 'gsy' },
  { id: 'equilibrium', prefix: 'eq' },
  { id: 'solubilityProduct', prefix: 'ks' },
  { id: 'freeEnergy', prefix: 'gb' },
  { id: 'acidsBases', prefix: 'ab' },
  { id: 'phScale', prefix: 'ph' },
  { id: 'acidStrength', prefix: 'ka' },
  { id: 'titration', prefix: 'tn' },
  { id: 'nuclear', prefix: 'nu' },
  { id: 'hydrocarbons', prefix: 'hc' },
] as const satisfies readonly LessonEntry[]

export interface LessonEntry {
  id: string
  /** Starts every template id ("vec.dot") and every new mistake id ("vec_dot_cross") of the folder. */
  prefix: string
  extends?: readonly string[]
}

type Listed = (typeof LESSONS)[number]

/** The lessons that are modules of their own. */
export type LessonId = Exclude<Listed, { extends: readonly string[] }>['id']
export type LessonPrefix = Listed['prefix']
/** A mistake a lesson adds: "<prefix>_<name>". */
export type LessonMistakeId = `${LessonPrefix}_${string}`

/** The folder's line in LESSONS; undefined for a fixture lesson that only a test registers. */
export function lessonEntry(id: string): LessonEntry | undefined {
  return LESSONS.find((l) => l.id === id)
}

/** The lesson's place in LESSONS, or -1 (a fixture lesson that only a test registers). */
export function lessonOrder(id: string): number {
  return LESSONS.findIndex((l) => l.id === id)
}

/** A listed lesson that is a module of its own (not a folder that extends others). */
export function isLessonId(id: string): id is LessonId {
  const entry = lessonEntry(id)
  return entry !== undefined && entry.extends === undefined
}
