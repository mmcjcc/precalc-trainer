/** Chemistry Chapter 21, second half: neutralization, titration, titration curves, and what a salt does to water. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { CURVE } from './curve'
import { MISTAKES } from './mistakes'
import { NEUTRALIZE } from './neutralize'
import { SALT } from './salt'
import { SOLVE } from './solve'

export const TITRATION: LessonDef = {
  id: 'titration',
  subject: 'Chemistry',
  title: 'Neutralization, titration and buffers',
  blurb: 'Balance a neutralization, work a titration from buret readings, read a titration curve, and tell salts and buffers apart. Chapter 21.',
  order: 8.9894,
  templates: [NEUTRALIZE, SOLVE, CURVE, SALT],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const titrationModule = defineLesson(TITRATION)
