/**
 * Can the saved attempt still be opened? A saved attempt can outlive its problem: a module or template renamed or
 * retired, a build without the class it was for (the store app has no chemistry), or a generator that no longer
 * builds that seed. Its problem route would send her straight back to Home (pages/Problem.tsx), so an attempt that
 * fails this is never asked about when she opens another problem; the problem she opens replaces it. Home asks the
 * quicker attemptListed.ts. The lesson's files must be loaded (components/ContentGate.tsx). Her events, and so her mastery and progress, are untouched. Her own problem ("Check my own problem")
 * resolves when its constructor still builds her statement as the same problem.
 */
import { generateProblem, hasModule } from '@/content'
import { throwIfNotLoaded } from '@/content/outline'
import { ownProblemFromRoute } from '@/content/own'
import type { ModuleId } from '@/shared/types'
import { goesWithout } from '@/session/loadContent'
import { attemptKey, attemptListed, noteUnopenable, type SavedAttempt } from './attemptListed'
import { knobsFromFlags, parseSeedParam } from './url'

const known = new Map<string, boolean>()

/** The same test the problem route applies: the module is registered and its template builds this seed. Cached. */
export function attemptResolves(attempt: SavedAttempt): boolean {
  const key = attemptKey(attempt)
  const hit = known.get(key)
  if (hit !== undefined) return hit
  let ok = false
  if (attempt.own !== undefined) {
    const r = ownProblemFromRoute(attempt.moduleId, attempt.templateId, attempt.own, attempt.difficulty)
    ok = r.ok && r.instance.templateId === attempt.templateId
  } else {
    const seed = parseSeedParam(attempt.seed)
    if (hasModule(attempt.moduleId) && seed !== null) {
      try {
        generateProblem(attempt.moduleId as ModuleId, attempt.templateId, seed, knobsFromFlags(attempt.difficulty))
        ok = true
      } catch (error) {
        // Its files could not be had: nothing says it is broken, so it is still hers to be asked about.
        if (goesWithout(attempt.moduleId)) return attemptListed(attempt)
        throwIfNotLoaded(error)
        ok = false
      }
    }
  }
  if (known.size > 32) known.clear()
  known.set(key, ok)
  if (!ok) noteUnopenable(attempt)
  return ok
}
