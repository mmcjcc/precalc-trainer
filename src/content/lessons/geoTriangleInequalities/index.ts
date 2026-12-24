/** Geometry Unit 4: which lengths make a triangle, sides against angles, two triangles compared, and indirect proof. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { HINGE } from './hinge'
import { INDIRECT } from './indirect'
import { MISTAKES } from './mistakes'
import { ORDER } from './order'
import { SIDES } from './sides'

export const TRIANGLE_INEQUALITIES: LessonDef = {
  id: 'geoTriangleInequalities',
  subject: 'Geometry',
  title: 'Inequalities in triangles',
  blurb: 'Decide which lengths make a triangle, order sides and angles, compare two triangles, and start an indirect proof.',
  order: 17.7,
  templates: [SIDES, ORDER, HINGE, INDIRECT],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const triangleInequalitiesModule = defineLesson(TRIANGLE_INEQUALITIES)
