/**
 * The mistakes the parts-kit lessons add to the catalog.
 *
 * A lesson keeps its own mistakes in its own folder, so `ERROR_PATTERNS` starts without them and `defineLesson`
 * (content/parts/define.ts) registers them here. After that every reader of the catalog (cards, monsters, the tutor)
 * finds them like any other. The monsters' species table listens, because it cannot import the lessons itself.
 */
import { LESSONS, lessonEntry, lessonOrder } from '@/shared/lessons'
import type { ErrorPatternId, ErrorPatternInfo } from '@/shared/types'
import { ERROR_PATTERNS } from './catalog'

/** What a lesson says about one of its mistakes. */
export interface LessonPatternDef {
  title: string
  lesson: string
  example: string
  /** The species (components/monsters/species.ts) its monster belongs to. */
  species: string
}

export interface LessonPattern extends LessonPatternDef {
  id: ErrorPatternId
  lessonId: string
}

const byLesson = new Map<string, LessonPattern[]>()
const listeners = new Set<() => void>()

/**
 * Adds a lesson's mistakes to the catalog. Registering the same lesson again replaces its own entries (tests and hot
 * reload do that); an id that belongs to the existing catalog or to another lesson is a mistake in the lesson and throws.
 */
export function registerLessonPatterns(lessonId: string, mistakes: Readonly<Record<string, LessonPatternDef>>): void {
  const catalog = ERROR_PATTERNS as Record<string, ErrorPatternInfo>
  const prefix = lessonEntry(lessonId)?.prefix
  const mine = new Set<string>((byLesson.get(lessonId) ?? []).map((p) => p.id))
  // Everything is checked before anything changes, so a refused lesson leaves the catalog as it was.
  for (const id of Object.keys(mistakes)) {
    if (prefix !== undefined && !id.startsWith(`${prefix}_`)) throw new Error(`Lesson ${lessonId}: mistake id "${id}" must start with "${prefix}_"`)
    if (Object.hasOwn(catalog, id) && !mine.has(id)) throw new Error(`Lesson ${lessonId}: mistake id "${id}" is already in the catalog`)
  }
  for (const id of mine) delete catalog[id]
  const patterns = Object.entries(mistakes).map(([id, m]): LessonPattern => ({
    id: id as ErrorPatternId,
    lessonId,
    title: m.title,
    lesson: m.lesson,
    example: m.example,
    species: m.species,
  }))
  for (const p of patterns) catalog[p.id] = { id: p.id, title: p.title, lesson: p.lesson, example: p.example }
  byLesson.set(lessonId, patterns)
  for (const listener of listeners) listener()
}

/** Every registered lesson mistake, in LESSONS order (lessons only a test knows come last), then as declared. */
export function lessonPatterns(): LessonPattern[] {
  const place = (id: string): number => {
    const i = lessonOrder(id)
    return i < 0 ? LESSONS.length : i
  }
  return [...byLesson].sort(([a], [b]) => place(a) - place(b)).flatMap(([, patterns]) => patterns)
}

/** Runs `listener` after every registration. Returns the way to stop. */
export function onLessonPatterns(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
