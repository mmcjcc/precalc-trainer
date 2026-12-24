/** Chemistry chapter 15: what happens to a substance in water, and what kind of mixture comes out. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { IONS } from './ions'
import { MISTAKES } from './mistakes'
import { MIXTURES } from './mixtures'

export const AQUEOUS: LessonDef = {
  id: 'aqueous',
  subject: 'Chemistry',
  title: 'Water, electrolytes and mixtures',
  blurb: 'What dissolves in water, which solutes split into ions and how many, and telling a solution from a colloid or a suspension. Chapter 15.',
  order: 8.974,
  templates: [IONS, MIXTURES],
  cards: CARDS,
  mistakes: MISTAKES,
}

export const aqueousModule = defineLesson(AQUEOUS)
