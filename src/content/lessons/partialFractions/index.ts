/** Precalculus Unit 8: partial fractions. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { DECOMPOSE } from './decompose'
import { MISTAKES } from './mistakes'

export const FRACTIONS: LessonDef = {
  id: 'partialFractions',
  title: 'Partial fractions',
  blurb: 'Choose the form of a decomposition and find its constants.',
  order: 5.99972,
  templates: [DECOMPOSE],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const fractionsModule = defineLesson(FRACTIONS)
