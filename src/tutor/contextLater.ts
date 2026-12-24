/**
 * The tutor's context (problem/tutorContext.ts) knows how to read her work in every kind of problem, so it brings the
 * graders of every class. It loads with her first question, or before that while she reads (pages/prefetch.ts).
 */
import { importWithRetry } from '@/lazyRetry'
import type { buildTutorContext } from '@/problem/tutorContext'

type Build = typeof buildTutorContext

let build: Build | null = null

export async function loadTutorContext(): Promise<Build> {
  build ??= (await importWithRetry(() => import('@/problem/tutorContext'), 'tutorContext')).buildTutorContext
  return build
}

/** At once when it is here. */
export const tutorContext = (): Build | Promise<Build> => build ?? loadTutorContext()
