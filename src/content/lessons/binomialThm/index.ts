/** Precalculus Unit 10: Pascal's triangle and the binomial theorem. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { EXPAND } from './expand'
import { MISTAKES } from './mistakes'
import { TERM } from './term'

export const BINOMIAL: LessonDef = {
  id: 'binomialThm',
  title: 'The binomial theorem',
  blurb: 'Pascal’s triangle, expanding a power of a binomial, and finding one term without the rest.',
  order: 5.99992,
  templates: [EXPAND, TERM],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const binomialModule = defineLesson(BINOMIAL)
