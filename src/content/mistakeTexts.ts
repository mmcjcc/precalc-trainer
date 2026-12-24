/**
 * The full text of every mistake, together: the Monsters page can open any card, whatever class it is from. The course
 * mistakes are in the page's own files (engine/matchers/catalog.ts); this fetches the ones that otherwise come with their
 * lesson or with the SAT questions. A lesson's texts are read from its mistakes.ts, without its problems.
 */
import { addLessonTexts, type LessonPatternDef } from '@/engine/matchers/lessonPatterns'
import { ERROR_PATTERNS } from '@/engine/matchers/catalog'
import { LESSON_MISTAKES } from './catalog.generated'
import { hasLesson, importPart } from './packs'

// The store app's build leaves some folders out: packs.ts says how.
const TEXT_FILES =
  import.meta.env.VITE_EDITION === 'store'
    ? import.meta.glob(['./lessons/*/mistakes.ts', '!./lessons/{acidStrength,acidsBases,aqueous,colligative,electrochem,enthalpy,equilibrium,freeEnergy,gasLaws,heatFlow,hydrocarbons,idealGas,limitingReactants,matter,netIonic,nuclear,phScale,phaseChanges,reactionRates,redox,solubilityProduct,solutions,statesOfMatter,stoichiometry,titration,unitConversion}/mistakes.ts'])
    : import.meta.glob('./lessons/*/mistakes.ts')

const missing = (lessonId: string): string[] => (LESSON_MISTAKES[lessonId] ?? []).map((m): string => m.id).filter((id) => !Object.hasOwn(ERROR_PATTERNS, id))

/** The wanted mistakes among whatever the file exports: one list, or one for each module the folder adds to. */
function textsIn(exports: object, wanted: ReadonlySet<string>): Record<string, LessonPatternDef> {
  const out: Record<string, LessonPatternDef> = {}
  for (const value of Object.values(exports)) {
    if (typeof value !== 'object' || value === null) continue
    for (const [id, m] of Object.entries(value as Record<string, LessonPatternDef>)) if (wanted.has(id) && typeof m.lesson === 'string') out[id] = m
  }
  return out
}

async function lessonTexts(lessonId: string): Promise<void> {
  const file = TEXT_FILES[`./lessons/${lessonId}/mistakes.ts`]
  if (file && missing(lessonId).length > 0) addLessonTexts(lessonId, textsIn((await file()) as object, new Set(missing(lessonId))))
  // A folder that keeps some of them elsewhere: the whole lesson then.
  if (missing(lessonId).length > 0) await importPart(`lesson:${lessonId}`)
}

export async function loadMistakeTexts(): Promise<void> {
  await Promise.all([import('./modules/satrw/mistakes'), import('./sat/slips'), ...Object.keys(LESSON_MISTAKES).filter(hasLesson).map(lessonTexts)])
}
