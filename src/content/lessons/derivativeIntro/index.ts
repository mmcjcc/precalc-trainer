/** Precalculus Unit 11: the slope of a curve, the last step before calculus. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { FUNCTION } from './function'
import { MISTAKES } from './mistakes'
import { RATE } from './rate'
import { SLOPE } from './slope'
import { TANGENT } from './tangent'

export const DERIVATIVE_INTRO: LessonDef = {
  id: 'derivativeIntro',
  title: 'The slope of a curve',
  blurb: 'From secant to tangent: the slope at a point, the derivative as a formula, the tangent line, and speed at an instant.',
  order: 5.99996,
  templates: [SLOPE, FUNCTION, TANGENT, RATE],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const derivativeIntroModule = defineLesson(DERIVATIVE_INTRO)
