/** Chemistry Chapter 21, first half: who gives the proton, conjugate pairs, and strong against weak. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { CONJUGATE } from './conjugate'
import { MISTAKES } from './mistakes'
import { ROLES } from './roles'
import { STRENGTH } from './strength'

export const ACIDS_BASES: LessonDef = {
  id: 'acidsBases',
  subject: 'Chemistry',
  title: 'Acids, bases and conjugate pairs',
  blurb: 'Who gives the proton and who takes it, conjugate pairs, and strong against weak. Chapter 21.',
  order: 8.988,
  templates: [CONJUGATE, ROLES, STRENGTH],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const acidsBasesModule = defineLesson(ACIDS_BASES)
