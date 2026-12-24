/**
 * Which files hold a module, and how to load them. The app goes through session/loadContent.ts, which tries twice and
 * remembers what is on its way; nothing else calls these.
 */
import { lessonMistakesLoaded } from '@/engine/matchers/mistakeNames'
import type { ModuleId } from '@/shared/types'
import { MODULE_OUTLINES } from './catalog.generated'
import type { ModuleOutline, PackId } from './outline'
import { getModule, moduleLoaded } from './registry'

/**
 * The store app has no chemistry and no reading and writing (edition.ts), and its build leaves their files out. For that
 * the edition is tested in these words, which the build replaces; storeFiles.test.ts keeps the lists of folders right.
 */
const store = import.meta.env.VITE_EDITION === 'store'
const leftOut = () => Promise.reject(new Error('This edition does not have it'))

const PACKS: Record<Exclude<PackId, 'lesson'>, () => Promise<unknown>> = {
  math: () => import('./modules/packs/math'),
  geometry: () => import('./modules/packs/geometry'),
  chemistry: store ? leftOut : () => import('./modules/packs/chemistry'),
  readingWriting: store ? leftOut : () => import('./modules/packs/readingWriting'),
}

/** Every lesson folder by itself: a new one is found by its folder. */
const LESSON_FILES = store
  ? import.meta.glob(['./lessons/*/index.ts', '!./lessons/{acidStrength,acidsBases,aqueous,colligative,electrochem,enthalpy,equilibrium,freeEnergy,gasLaws,heatFlow,hydrocarbons,idealGas,limitingReactants,matter,netIonic,nuclear,phScale,phaseChanges,reactionRates,redox,solubilityProduct,solutions,statesOfMatter,stoichiometry,titration,unitConversion}/index.ts'])
  : import.meta.glob('./lessons/*/index.ts')

/** Does this build have the folder? */
export const hasLesson = (id: string): boolean => Object.hasOwn(LESSON_FILES, `./lessons/${id}/index.ts`)

const OUTLINES: ReadonlyMap<string, ModuleOutline> = new Map(MODULE_OUTLINES.map((o) => [o.id, o]))

/** The parts to load for a module ('math', 'lesson:vectors'). None for a module this build does not know. */
export function partsOf(moduleId: string): string[] {
  const o = OUTLINES.get(moduleId)
  if (!o) return []
  return [...(o.pack === 'lesson' ? [] : [o.pack]), ...(o.lessons ?? []).map((id) => `lesson:${id}`)]
}

/** Starts loading one part. Each call asks again. */
export function importPart(part: string): Promise<unknown> {
  if (Object.hasOwn(PACKS, part)) return PACKS[part as keyof typeof PACKS]()
  const file = LESSON_FILES[`./lessons/${part.replace('lesson:', '')}/index.ts`]
  return file ? file() : Promise.reject(new Error(`No such part of the content: ${part}`))
}

/**
 * Can its problems be shown? Asked module by module and never of a pack: the flows import some modules for their
 * graders, which registers those alone. A module this build does not know has nothing to wait for.
 */
export function contentLoaded(moduleId: string): boolean {
  const o = OUTLINES.get(moduleId)
  return !o || (moduleLoaded(moduleId) && (o.lessons ?? []).every(lessonMistakesLoaded))
}

/** How many rule cards the module has, loaded or not. */
export function ruleCardCount(moduleId: string): number {
  if (moduleLoaded(moduleId)) return getModule(moduleId as ModuleId).ruleCards.length
  return OUTLINES.get(moduleId)?.ruleCount ?? 0
}
