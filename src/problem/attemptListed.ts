/**
 * Should Home offer the saved attempt? Its module and problem type are in this build and its link can be read. That is
 * all Home can know: making the problem needs its lesson's files, and some problems take a phone a second. The problem
 * page makes it (attemptResolves.ts); one that turns out not to open is not offered again.
 */
import { getTemplate, hasModule } from '@/content'
import { hasOwnProblems } from '@/content/own/modules'
import type { Attempt } from '@/store/types'
import { parseSeedParam } from './url'

export type SavedAttempt = Pick<Attempt, 'id' | 'moduleId' | 'templateId' | 'seed' | 'difficulty'> & { own?: string }

export const attemptKey = (a: SavedAttempt): string => `${a.id}|${a.moduleId}|${a.templateId}|${a.seed}|${a.difficulty}|${a.own ?? ''}`

const unopenable = new Set<string>()

export function noteUnopenable(attempt: SavedAttempt): void {
  unopenable.add(attemptKey(attempt))
}

export function attemptListed(attempt: SavedAttempt): boolean {
  const { moduleId, templateId } = attempt
  if (unopenable.has(attemptKey(attempt)) || !hasModule(moduleId)) return false
  try {
    // Also a type that is in no list any more: its saved problems still open.
    getTemplate(moduleId, templateId)
  } catch {
    return false
  }
  return attempt.own !== undefined ? hasOwnProblems(moduleId) : parseSeedParam(attempt.seed) !== null
}
