/** Chemistry Chapter 13, first half: moving particles, pressure, and the kinds of crystalline solid. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { KINETIC } from './kinetic'
import { MISTAKES } from './mistakes'
import { PRESSURE } from './pressure'
import { SOLID } from './solids'

export const STATES_OF_MATTER: LessonDef = {
  id: 'statesOfMatter',
  subject: 'Chemistry',
  title: 'Particles, pressure and solids',
  blurb: 'What temperature says about moving particles, pressure in atm, mmHg and kPa, and the four kinds of crystal. Chapter 13.',
  order: 8.97,
  templates: [KINETIC, PRESSURE, SOLID],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const statesOfMatterModule = defineLesson(STATES_OF_MATTER)
