/** Chemistry chapter 16, second part: what dissolved particles do to the freezing and the boiling point. */
import { defineLesson } from '@/content/parts/define'
import type { LessonDef } from '@/content/parts/types'
import { CARDS } from './cards'
import { CHANGE } from './change'
import { MISTAKES } from './mistakes'
import { MOLAR_MASS } from './molarMass'
import { RANK } from './rank'

export const COLLIGATIVE: LessonDef = {
  id: 'colligative',
  subject: 'Chemistry',
  title: 'Colligative properties',
  blurb: 'Dissolved particles lower the freezing point and raise the boiling point: how much, for which solute, and what that says about a molar mass. Chapter 16.',
  order: 8.976,
  templates: [RANK, CHANGE, MOLAR_MASS],
  cards: CARDS,
  mistakes: MISTAKES,
  // These two are at home in other lessons; here they are about counting particles.
  cardFor: { aq_polyatomic_split: 'co-count', aq_molecule_splits: 'co-count' },
}

export const colligativeModule = defineLesson(COLLIGATIVE)
