/** Precalculus Unit 9: polar coordinates, polar equations and the curves they draw. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { EQUATION } from './equation'
import { GRAPH } from './graph'
import { MISTAKES } from './mistakes'
import { POINTS } from './points'

export const POLAR: LessonDef = {
  id: 'polar',
  title: 'Polar coordinates and graphs',
  blurb: 'Name a point in polar form, turn equations from polar to rectangular and back, and recognize circles, cardioids, limaçons and roses.',
  order: 5.99986,
  templates: [POINTS, EQUATION, GRAPH],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const polarModule = defineLesson(POLAR)
