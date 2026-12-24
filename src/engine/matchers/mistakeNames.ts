/**
 * The names of all mistakes: id and title, and for a lesson's own mistakes the species of its monster. Small enough for
 * the first screen. The texts (what went wrong, an example) are in catalog.ts and in the lessons, and load with the
 * problems that need them (docs/progress/content-on-demand.md). Import nothing heavy here.
 */
import { LESSONS, lessonOrder } from '@/shared/lessons'
import type { ErrorPatternId } from '@/shared/types'
import { MISTAKE_TITLES } from './titles.generated'

/** A mistake a parts-kit lesson adds, as far as Progress and the Monsters need to know it. */
export interface LessonMistakeName {
  id: ErrorPatternId
  title: string
  species: string
}

type OfLesson = LessonMistakeName & { lessonId: string }

/** From the generated catalog: every lesson, whether its files are there yet or not. */
const listed = new Map<string, readonly OfLesson[]>()
/** From the lessons' own files, as they load. They say the same as the catalog and win over it (a lesson being written). */
const registered = new Map<string, readonly OfLesson[]>()
const listeners = new Set<() => void>()

let titles: Map<string, string> | null = null

function changed(): void {
  titles = null
  for (const listener of listeners) listener()
}

const withLesson = (lessonId: string, names: readonly LessonMistakeName[]): OfLesson[] => names.map(({ id, title, species }) => ({ id, title, species, lessonId }))

/** What the generated catalog knows of the lessons' mistakes, by lesson. */
export function listLessonMistakes(byLesson: Readonly<Record<string, readonly LessonMistakeName[]>>): void {
  for (const [lessonId, names] of Object.entries(byLesson)) listed.set(lessonId, withLesson(lessonId, names))
  changed()
}

/** The lesson's files are here (lessonPatterns.ts puts its texts into the catalog as well). */
export function noteLessonMistakes(lessonId: string, names: readonly LessonMistakeName[]): void {
  registered.set(lessonId, withLesson(lessonId, names))
  changed()
}

/** Are this lesson folder's own mistakes, with their texts, in the catalog? */
export function lessonMistakesLoaded(lessonId: string): boolean {
  return registered.has(lessonId)
}

/** Every lesson mistake, loaded or not, in LESSONS order (lessons only a test knows come last), then as the lesson gives them. */
export function lessonMistakeNames(): OfLesson[] {
  const place = (id: string): number => {
    const i = lessonOrder(id)
    return i < 0 ? LESSONS.length : i
  }
  return [...new Map([...listed, ...registered])].sort(([a], [b]) => place(a) - place(b)).flatMap(([, names]) => names)
}

/** Runs `listener` whenever the lessons' mistakes change. Returns the way to stop. */
export function onLessonPatterns(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** A named mistake's title, loaded or not. An id nobody knows any more becomes plain words. */
export function mistakeTitle(id: string): string {
  if (Object.hasOwn(MISTAKE_TITLES, id)) return MISTAKE_TITLES[id]!
  titles ??= new Map(lessonMistakeNames().map((m) => [m.id, m.title]))
  return titles.get(id) ?? id.replace(/_/g, ' ')
}
