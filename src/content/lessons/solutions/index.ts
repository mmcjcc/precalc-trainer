/** Chemistry chapter 16, first part: how much dissolves, and the ways to say how strong a solution is. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { CURVE } from './curve'
import { DILUTION } from './dilution'
import { HENRY } from './henry'
import { MISTAKES } from './mistakes'
import { MOLALITY } from './molality'
import { MOLARITY } from './molarity'
import { PERCENT } from './percent'

export const SOLUTIONS: LessonDef = {
  id: 'solutions',
  subject: 'Chemistry',
  title: 'Solubility and concentration',
  blurb: 'Solubility curves, gases under pressure, percent, molarity, dilution and molality. Chapter 16.',
  order: 8.975,
  templates: [CURVE, HENRY, PERCENT, MOLARITY, DILUTION, MOLALITY],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const solutionsModule = defineLesson(SOLUTIONS)
