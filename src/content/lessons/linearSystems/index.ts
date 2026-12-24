/** Precalculus Unit 8: systems of equations. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { MISTAKES } from './mistakes'
import { NONLINEAR } from './nonlinear'
import { THREE } from './three'
import { TWO } from './two'
import { WORDS } from './words'

export const SYSTEMS: LessonDef = {
  id: 'linearSystems',
  title: 'Systems of equations',
  blurb: 'Two and three linear equations, a line or a parabola meeting a circle, and word problems that need two unknowns.',
  order: 5.9997,
  templates: [TWO, THREE, NONLINEAR, WORDS],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const systemsModule = defineLesson(SYSTEMS)
