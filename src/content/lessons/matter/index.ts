/** Chemistry Chapter 2: matter and change. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { CHANGE } from './change'
import { CLASSIFY } from './classify'
import { MISTAKES } from './mistakes'

export const MATTER: LessonDef = {
  id: 'matter',
  subject: 'Chemistry',
  title: 'Classifying matter and changes',
  blurb: 'Element, compound or mixture, physical or chemical, and how to pull a mixture apart. Chapter 2.',
  // The first chemistry module: after vectors (5.99955) and before significant figures (6).
  order: 5.9996,
  templates: [CLASSIFY, CHANGE],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const matterModule = defineLesson(MATTER)
