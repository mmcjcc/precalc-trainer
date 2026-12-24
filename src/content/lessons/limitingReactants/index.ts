/** Chemistry chapter 12, second part: limiting reactants, what is left over, and percent yield. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { EXCESS } from './excess'
import { LIMITING } from './limiting'
import { MISTAKES } from './mistakes'
import { YIELD } from './yield'

export const LIMITING_REACTANTS: LessonDef = {
  id: 'limitingReactants',
  subject: 'Chemistry',
  title: 'Limiting reactants and percent yield',
  blurb: 'Which reactant runs out first, how much product that allows, what is left over, and how the real yield compares. Chapter 12.',
  order: 8.961,
  templates: [LIMITING, EXCESS, YIELD],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const limitingReactantsModule = defineLesson(LIMITING_REACTANTS)
