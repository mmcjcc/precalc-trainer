/** Geometry Unit 10: solids joined together or hollowed out, and similar solids. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { COMPOSITE } from './composite'
import { MISTAKES } from './mistakes'
import { SIMILAR } from './similar'

export const SIMILAR_SOLIDS: LessonDef = {
  id: 'geoSimilarSolids',
  subject: 'Geometry',
  title: 'Composite and similar solids',
  blurb: 'Volumes and areas of solids joined together or cut out of each other, and the ratios of similar solids.',
  order: 36.5,
  templates: [COMPOSITE, SIMILAR],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const similarSolidsModule = defineLesson(SIMILAR_SOLIDS)
