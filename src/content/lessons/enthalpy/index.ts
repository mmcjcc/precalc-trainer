/** Chemistry chapter 17, second part: heat in an equation, Hess's law and heats of formation. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { EQUATION } from './equation'
import { FORMATION_HEATS } from './formation'
import { HESS } from './hess'
import { MISTAKES } from './mistakes'

export const ENTHALPY: LessonDef = {
  id: 'enthalpy',
  subject: 'Chemistry',
  title: 'Enthalpy of reaction',
  blurb: 'Heat as part of a balanced equation, Hess’s law, and heats of formation. Chapter 17.',
  order: 8.979,
  templates: [EQUATION, HESS, FORMATION_HEATS],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const enthalpyModule = defineLesson(ENTHALPY)
