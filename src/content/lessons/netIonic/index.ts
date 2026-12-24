/** Chemistry chapter 16, last part: what falls out when two solutions meet, the net ionic equation, and how much. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { EQUATION } from './equation'
import { MASS } from './mass'
import { MISTAKES } from './mistakes'
import { SOLUBLE } from './soluble'

export const NET_IONIC: LessonDef = {
  id: 'netIonic',
  subject: 'Chemistry',
  title: 'Precipitates and net ionic equations',
  blurb: 'What is soluble, what falls out, which ions only watch, and how much forms from milliliters of solution. Chapter 16.',
  order: 8.977,
  templates: [SOLUBLE, EQUATION, MASS],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const netIonicModule = defineLesson(NET_IONIC)
