/** Precalculus Unit 7: complex numbers in trigonometric form. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { CONVERT } from './convert'
import { MISTAKES } from './mistakes'
import { POWER } from './power'
import { PRODUCT } from './product'
import { ROOTS } from './roots'

export const TRIG_COMPLEX: LessonDef = {
  id: 'trigComplex',
  title: 'Complex numbers in trigonometric form',
  blurb: 'Plot a complex number, find its modulus and argument, multiply and divide in trig form, raise it to a power with De Moivre’s theorem, and find every nth root.',
  order: 5.99965,
  templates: [CONVERT, PRODUCT, POWER, ROOTS],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const trigComplexModule = defineLesson(TRIG_COMPLEX)
