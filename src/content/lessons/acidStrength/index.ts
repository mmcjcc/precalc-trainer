/** Chemistry Chapter 21, weak acids: Ka from a pH, the pH from Ka, and what a larger Ka means. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { COMPARE } from './compare'
import { FROM_PH } from './fromPh'
import { MISTAKES } from './mistakes'
import { TO_PH } from './toPh'

export const ACID_STRENGTH: LessonDef = {
  id: 'acidStrength',
  subject: 'Chemistry',
  title: 'Weak acids and Ka',
  blurb: 'Ka from a measured pH, pH from Ka, percent ionized, and which of two acids is stronger. Chapter 21.',
  order: 8.9892,
  templates: [FROM_PH, TO_PH, COMPARE],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const acidStrengthModule = defineLesson(ACID_STRENGTH)
