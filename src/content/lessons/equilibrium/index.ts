/** Chemistry Chapter 19: chemical equilibrium. Solubility equilibrium is the folder solubilityProduct. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { CONSTANT } from './constant'
import { EXPRESSION } from './expression'
import { MISTAKES } from './mistakes'
import { QUOTIENT } from './quotient'
import { SHIFT } from './shift'
import { TABLE } from './table'

export const EQUILIBRIUM: LessonDef = {
  id: 'equilibrium',
  subject: 'Chemistry',
  title: 'Chemical equilibrium',
  blurb: 'Write K, find its value, compare it with Q, and predict which way a disturbed mixture shifts. Chapter 19.',
  order: 8.982,
  templates: [EXPRESSION, CONSTANT, TABLE, QUOTIENT, SHIFT],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const equilibriumModule = defineLesson(EQUILIBRIUM)
