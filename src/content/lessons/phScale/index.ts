/** Chemistry Chapter 21, first half: [H⁺], [OH⁻], pH and pOH, strong acids and bases, and what a step of pH means. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { CONVERT } from './convert'
import { MISTAKES } from './mistakes'
import { SOLUTION } from './solution'
import { STEPS } from './steps'

export const PH_SCALE: LessonDef = {
  id: 'phScale',
  subject: 'Chemistry',
  title: 'The pH scale',
  blurb: 'Move among [H⁺], [OH⁻], pH and pOH, find the pH of a strong acid or base, and compare two pH values. Chapter 21.',
  order: 8.989,
  templates: [CONVERT, SOLUTION, STEPS],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const phScaleModule = defineLesson(PH_SCALE)
