/** Precalculus Unit 9: curves given by a parameter, and the flight of a thrown ball. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { ELIMINATE } from './eliminate'
import { MISTAKES } from './mistakes'
import { MOTION } from './motion'

export const PARAMETRIC: LessonDef = {
  id: 'parametric',
  title: 'Parametric equations',
  blurb: 'Eliminate the parameter, keep the restriction, and follow a thrown ball with one equation for across and one for up.',
  order: 5.99984,
  templates: [ELIMINATE, MOTION],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const parametricModule = defineLesson(PARAMETRIC)
