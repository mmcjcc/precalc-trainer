/** Precalculus Unit 9: parabolas, ellipses, hyperbolas and circles, and their equations. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { ELLIPSE } from './ellipse'
import { WRITE } from './equation'
import { HYPERBOLA } from './hyperbola'
import { MISTAKES } from './mistakes'
import { PARABOLA } from './parabola'
import { STANDARD } from './standard'

export const CONICS: LessonDef = {
  id: 'conics',
  title: 'Conic sections',
  blurb: 'Parabolas, ellipses, hyperbolas and circles: read the vertices, foci, directrix and asymptotes, complete the square to standard form, and write the equation.',
  order: 5.99988,
  templates: [PARABOLA, ELLIPSE, HYPERBOLA, STANDARD, WRITE],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const conicsModule = defineLesson(CONICS)
