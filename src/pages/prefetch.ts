/**
 * What she is likely to open next, fetched while a page is on the screen and nothing else is going on: the small pages
 * (Study, Progress, Settings), the problem screen, the problems of her class, then those of the other classes she has
 * worked in. An app that has been open for a minute works without a connection.
 */
import { courseOfModule, courseOfSkill, domainTypeRefs, getCourse, getSatDomainByUnit } from '@/content'

import { partsOf } from '@/content/packs'
import { satOpen } from '@/content/sat/gate'
import { fetchWorkedExample } from '@/components/WorkedExampleLater'
import { fetchPage } from '@/lazyRetry'
import { flowFilesOf } from '@/problem/flowFiles'
import { loadProblems } from '@/session/loadContent'
import { knownSkills, useStore } from '@/store'
import { loadLazyPages } from '@/pages/lazyPages'
import { loadTutorContext } from '@/tutor/contextLater'

/** Older Safari has no requestIdleCallback: a wait before the first step, and a breath before each of the others. */
const IDLE_MS = 1_500
const NEXT_MS = 200
/** While she works without a pause, each step still gets its turn. */
const LATEST_MS = 5_000

/** The modules a class practises. The old SAT sets draw on the lessons of other classes. */
export function modulesOfCourse(courseId: string): string[] {
  const units = getCourse(courseId)?.units ?? []
  const sat = satOpen() ? [] : units.flatMap((u) => getSatDomainByUnit(u.id) ?? []).flatMap((d) => domainTypeRefs(d.id).map((r): string => r.moduleId))
  return [...new Set([...units.flatMap((u) => u.moduleIds), ...sat])]
}

/** The classes of the problems in her log and of the one she has open. */
function classesWorkedIn(): string[] {
  const { attempt, events, weekly } = useStore.getState()
  const open = attempt && courseOfModule(attempt.moduleId)
  return [...new Set([open, ...knownSkills(events, weekly).map(courseOfSkill)].flatMap((c) => (c ? [c.course.id] : [])))]
}

let allowed = import.meta.env.MODE !== 'test'
/** Tests: a page of the app must not start loading behind a test that is about something else. */
export function allowPrefetchForTests(on: boolean): void {
  allowed = on
  started.clear()
}

/** By class; '' is a page that has none, for a student who has not chosen one. */
const started = new Set<string>()

/** A file that has arrived still has to run, and that must not fall into the middle of a line she is typing. */
const idle = (ms: number) =>
  new Promise<void>((resolve) => {
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(() => resolve(), { timeout: LATEST_MS })
    else setTimeout(resolve, ms)
  })

/** One step after another, so that a tap is never behind more than one of them. */
async function fetchAhead(courseId: string, onScreen: string | undefined): Promise<void> {
  let steps = 0
  const step = async (load: () => Promise<unknown>) => {
    await idle(steps++ === 0 ? IDLE_MS : NEXT_MS)
    if (allowed) await load()
  }
  /** The rest does not depend on it, and a failure is for the screen that shows this problem to tell. */
  const lessonOf = (moduleId: string) => step(() => loadProblems([moduleId], { ahead: true }).catch(() => {}))
  const extras = async () => {
    await step(fetchWorkedExample)
    await step(loadTutorContext)
  }
  // The problem on the screen waits for the same files.
  if (onScreen !== undefined) await lessonOf(onScreen)
  // What she may ask for in the middle of it.
  if (onScreen !== undefined) await extras()
  await step(loadLazyPages)
  await step(() => fetchPage(() => import('./Problem'), 'Problem'))
  await step(() => fetchPage(() => import('./SetPage'), 'SetPage'))

  const open = useStore.getState().attempt?.moduleId
  if (open !== undefined && open !== onScreen) await lessonOf(open)
  const fetched = new Set<string>()
  for (const course of new Set([courseId, ...classesWorkedIn()])) {
    // The class's pack before its lessons: most problem types are there.
    const modules = modulesOfCourse(course).sort((a, b) => partsOf(a).length - partsOf(b).length)
    for (const id of modules) {
      const files = partsOf(id)
      const parts = [...files, ...flowFilesOf(id)].join(' ')
      // None: a lesson that is planned but not in this build.
      if (files.length === 0 || fetched.has(parts)) continue
      fetched.add(parts)
      await step(() => loadProblems([id], { ahead: true }))
    }
  }
  if (onScreen === undefined) await extras()
  // The same as MonstersPage in App.tsx: the page and the texts of all mistakes.
  await step(() =>
    fetchPage(async () => {
      const [page] = await Promise.all([import('./Monsters'), import('@/content/mistakeTexts').then((m) => m.loadMistakeTexts())])
      return page
    }, 'Monsters'),
  )
}

function start(courseId: string, onScreen?: string): void {
  if (!allowed || started.has(courseId)) return
  // "Save data" is hers to decide.
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return
  started.add(courseId)
  void fetchAhead(courseId, onScreen).catch(() => {
    started.delete(courseId)
  })
}

/** Call it when Home is on the screen. Once for each class; a failure is not hers to see, and nothing is lost by it. */
export function prefetchClass(courseId: string): void {
  start(courseId)
}

/** The same from any other page: she may have come by a link, or reloaded in the middle of a problem. */
export function prefetchAround(moduleId: string | undefined): void {
  const known = moduleId !== undefined ? courseOfModule(moduleId)?.course.id : undefined
  start(known ?? useStore.getState().settings.courseId ?? '', known ? moduleId : undefined)
}
