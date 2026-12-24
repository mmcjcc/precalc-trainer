/** Geometry Unit 12: symmetry, two reflections in a row, and glide reflections. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { DOUBLE } from './double'
import { FIGURE } from './figure'
import { GLIDE } from './glide'
import { MISTAKES } from './mistakes'

export const SYMMETRY: LessonDef = {
  id: 'geoSymmetry',
  subject: 'Geometry',
  title: 'Symmetry and combined motions',
  blurb: 'Lines of symmetry and turns that leave a figure unchanged, glide reflections, and what two reflections make.',
  order: 38.5,
  templates: [FIGURE, DOUBLE, GLIDE],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const symmetryModule = defineLesson(SYMMETRY)
