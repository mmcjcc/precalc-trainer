/** Geometry Unit 11: coordinate proofs, with letters for the coordinates. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { MISTAKES } from './mistakes'
import { PLACE } from './place'
import { PROVE } from './prove'

export const COORD_PROOFS: LessonDef = {
  id: 'geoCoordProofs',
  subject: 'Geometry',
  title: 'Coordinate proofs',
  blurb: 'Place a figure on the axes with letters for its sides, then use midpoints, slopes and distances to prove a fact about every figure of that kind.',
  order: 37.5,
  templates: [PLACE, PROVE],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const coordProofsModule = defineLesson(COORD_PROOFS)
