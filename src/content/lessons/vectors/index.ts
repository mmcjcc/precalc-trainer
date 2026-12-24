/** Precalculus Unit 7: vectors in the plane. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { COMBINE } from './combine'
import { COMPONENT } from './component'
import { DIRECTION } from './direction'
import { DOT } from './dot'
import { MISTAKES } from './mistakes'
import { PROJECT } from './project'
import { RESULTANT } from './resultant'

export const VECTORS: LessonDef = {
  id: 'vectors',
  title: 'Vectors in the plane',
  blurb: 'Component form, magnitude and direction, sums and multiples, forces and wind, the dot product, the angle between two vectors, and projections.',
  order: 5.99955,
  templates: [COMPONENT, COMBINE, DIRECTION, RESULTANT, DOT, PROJECT],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const vectorsModule = defineLesson(VECTORS)
