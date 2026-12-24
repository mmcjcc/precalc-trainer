/** Chemistry Chapter 19, second part: solids that barely dissolve. Chemical equilibrium is the folder equilibrium. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { KSP_FROM_S } from './ksp'
import { MISTAKES } from './mistakes'
import { PRECIPITATE } from './precipitate'
import { SOLUBILITY } from './solubility'

export const SOLUBILITY_PRODUCT: LessonDef = {
  id: 'solubilityProduct',
  subject: 'Chemistry',
  title: 'Solubility equilibrium',
  blurb: 'Ksp from solubility and back, the common ion, and whether a solid forms when two solutions meet. Chapter 19.',
  order: 8.984,
  templates: [KSP_FROM_S, SOLUBILITY, PRECIPITATE],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const solubilityProductModule = defineLesson(SOLUBILITY_PRODUCT)
