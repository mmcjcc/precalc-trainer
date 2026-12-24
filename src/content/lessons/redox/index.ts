/** Chemistry Chapter 22: oxidation numbers, who loses electrons and who gains them, and half-reactions. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { BALANCE } from './balance'
import { CARDS } from './cards'
import { CHANGE } from './change'
import { HALF } from './half'
import { MISTAKES } from './mistakes'
import { NUMBER } from './number'

export const REDOX: LessonDef = {
  id: 'redox',
  subject: 'Chemistry',
  title: 'Oxidation and reduction',
  blurb: 'Oxidation numbers, what is oxidized and what is reduced, and balancing with half-reactions. Chapter 22.',
  order: 8.99,
  templates: [NUMBER, CHANGE, HALF, BALANCE],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const redoxModule = defineLesson(REDOX)
