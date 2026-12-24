/** Precalculus Unit 8: matrices. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { COMBINE } from './combine'
import { DET } from './det'
import { INVERSE } from './inverse'
import { MISTAKES } from './mistakes'
import { MULTIPLY } from './multiply'
import { SOLVE } from './solve'

export const MATRICES: LessonDef = {
  id: 'matrices',
  title: 'Matrices',
  blurb: 'Add, scale and multiply matrices, find determinants and inverses, and solve systems with Cramer’s rule or row reduction on the TI-84.',
  order: 5.99975,
  templates: [COMBINE, MULTIPLY, DET, INVERSE, SOLVE],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const matricesModule = defineLesson(MATRICES)
