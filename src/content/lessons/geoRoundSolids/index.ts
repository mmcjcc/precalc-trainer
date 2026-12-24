/** Geometry Unit 10: cylinders, cones and spheres. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { CONE } from './cone'
import { CYLINDER } from './cylinder'
import { MISTAKES } from './mistakes'
import { SPHERE } from './sphere'

export const ROUND_SOLIDS: LessonDef = {
  id: 'geoRoundSolids',
  subject: 'Geometry',
  title: 'Cylinders, cones and spheres',
  blurb: 'Lateral area, total area and volume of cylinders and cones, area and volume of spheres, in terms of π, forwards and backwards.',
  order: 36,
  templates: [CYLINDER, CONE, SPHERE],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const roundSolidsModule = defineLesson(ROUND_SOLIDS)
