/**
 * Every lesson built with the parts kit. Each `./<id>/index.ts` calls `defineLesson`, which registers its module, its
 * mistakes and its monsters; the ids themselves are listed in shared/lessons.ts. A new lesson is found by its folder, so
 * nobody edits this file.
 */
import.meta.glob('./*/index.ts', { eager: true })
