/** Geometry Unit 8: sets of points that fit a rule, points that fit two rules, and constructions. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { CONSTRUCT } from './construct'
import { COORDINATE } from './coordinate'
import { COUNT } from './count'
import { DESCRIBE } from './describe'
import { MISTAKES } from './mistakes'

export const LOCI: LessonDef = {
  id: 'geoLoci',
  subject: 'Geometry',
  title: 'Loci and constructions',
  blurb: 'Describe the set of points that fits a rule, count the points that fit two rules, and work out the steps of a construction.',
  order: 31.5,
  templates: [DESCRIBE, COUNT, COORDINATE, CONSTRUCT],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const lociModule = defineLesson(LOCI)
