/** Geometry Unit 4: medians, altitudes, bisectors and the four centers of a triangle. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { CENTER_KINDS } from './centers'
import { CENTROID } from './centroid'
import { EQUIDISTANT } from './equidistant'
import { LINES } from './lines'
import { MISTAKES } from './mistakes'
import { SEGMENTS } from './segments'

export const TRIANGLE_SEGMENTS: LessonDef = {
  id: 'geoTriangleSegments',
  subject: 'Geometry',
  title: 'Medians, altitudes and centers',
  blurb: 'Use medians, altitudes and bisectors, find lengths with the centroid, circumcenter and incenter, and write the equations of these lines.',
  order: 17.4,
  templates: [SEGMENTS, EQUIDISTANT, CENTROID, CENTER_KINDS, LINES],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const triangleSegmentsModule = defineLesson(TRIANGLE_SEGMENTS)
