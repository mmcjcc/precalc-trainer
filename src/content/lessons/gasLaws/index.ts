/** Chemistry chapter 14, first part: how pressure, volume, temperature and moles of one gas change together. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { COMBINED } from './combined'
import { LAW } from './law'
import { MISTAKES } from './mistakes'

export const GAS_LAWS: LessonDef = {
  id: 'gasLaws',
  subject: 'Chemistry',
  title: 'The gas laws',
  blurb: 'Pressure, volume, temperature and moles: which rise together, which trade off, and why every temperature must be in kelvin. Chapter 14.',
  order: 8.972,
  templates: [LAW, COMBINED],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const gasLawsModule = defineLesson(GAS_LAWS)
